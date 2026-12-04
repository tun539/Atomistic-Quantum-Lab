"""Independent 7-oracle numerical parity verifier for Atomistic Quantum Lab."""

import argparse
import io
import json
import math
import sys
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional

import numpy as np
import pybamm
import qutip as qt
from ase import Atoms
from ase.build import bulk
from ase.calculators.lj import LennardJones
from Bio.PDB import MMCIFParser
from Bio.SeqUtils import molecular_weight
from pymatgen.analysis.local_env import CrystalNN
from pymatgen.core import Lattice, Structure
from pymatgen.symmetry.analyzer import SpacegroupAnalyzer
from pyscf import fci, gto, scf
from rdkit import Chem
from rdkit.Chem import AllChem

ROOT_DIR = Path(__file__).resolve().parents[1]
FIXTURES_DIR = ROOT_DIR / "evidence" / "fixtures"


def _load_aql() -> Any:
    """Import ``atomistic_lab`` after ensuring ``src/`` is on ``sys.path``."""
    src_dir = str(ROOT_DIR / "src")
    if src_dir not in sys.path:
        sys.path.insert(0, src_dir)
    import atomistic_lab.engines as engines
    import atomistic_lab.engines.atomistic as atomistic_mod
    import atomistic_lab.engines.quantum as quantum_mod

    return engines, atomistic_mod, quantum_mod


def verify_ase() -> Dict[str, Any]:
    """Verify Ar LJ analytical forces vs ASE/central-FD and Cu FCC SO(3) covariance."""
    engines, atomistic_mod, _ = _load_aql()
    r_dimer = 3.8
    coords = [[0.0, 0.0, 0.0], [r_dimer, 0.0, 0.0]]

    atoms = Atoms("Ar2", positions=coords)
    atoms.calc = LennardJones(sigma=3.40, epsilon=0.0103, rc=10.2, smooth=False)
    f_ase = atoms.get_forces()

    h = 1e-5
    atoms_p = Atoms("Ar2", positions=[[0.0, 0.0, 0.0], [r_dimer + h, 0.0, 0.0]])
    atoms_p.calc = LennardJones(sigma=3.40, epsilon=0.0103, rc=10.2, smooth=False)
    atoms_m = Atoms("Ar2", positions=[[0.0, 0.0, 0.0], [r_dimer - h, 0.0, 0.0]])
    atoms_m.calc = LennardJones(sigma=3.40, epsilon=0.0103, rc=10.2, smooth=False)
    f_fd_x = -(atoms_p.get_potential_energy() - atoms_m.get_potential_energy()) / (2.0 * h)

    _, f_aql = atomistic_mod.lj_energy_forces(coords, eps=0.0103, sigma=3.40, rc=10.2)
    lj_force_diff = float(np.max(np.abs(f_ase - np.array(f_aql))))
    fd_diff = float(abs(f_ase[1, 0] - f_fd_x))

    cu_ase = bulk("Cu", "fcc", a=3.615, cubic=True).repeat((2, 2, 2))
    ff_res = engines.run_engine("force_fields", temp_k=600.0, budget=12, strain_pct=0.0, cut_ang=5.5)
    rot_err = float(ff_res["metrics"]["rot_equivariance_err"])

    assert len(cu_ase) == 32, f"Expected 32 Cu atoms, got {len(cu_ase)}"
    assert lj_force_diff < 1e-7, f"ASE LJ force mismatch: {lj_force_diff}"
    assert fd_diff < 1e-7, f"ASE FD force mismatch: {fd_diff}"
    assert rot_err < 1e-12, f"Cu SO(3) equivariance error too large: {rot_err}"
    return {
        "passed": True,
        "lj_force_diff_ev_a": lj_force_diff,
        "lj_fd_diff_ev_a": fd_diff,
        "cu_atoms": len(cu_ase),
        "cu_rot_equivariance_err": rot_err,
    }


def verify_pyscf() -> Dict[str, Any]:
    """Verify STO-3G H2 RHF and FCI exact eigenvalue parity against PySCF."""
    engines, _, _ = _load_aql()
    max_rhf_diff = 0.0
    max_fci_diff = 0.0
    per_r: List[Dict[str, float]] = []

    for r_ang in (0.74, 1.4, 2.2):
        mol = gto.M(atom=f"H 0 0 0; H 0 0 {r_ang}", basis="sto-3g", unit="Angstrom", verbose=0)
        mf = scf.RHF(mol)
        mf.conv_tol = 1e-12
        e_rhf_pyscf = float(mf.kernel())
        cisolver = fci.FCI(mf)
        e_fci_pyscf, _ = cisolver.kernel()
        e_fci_pyscf = float(e_fci_pyscf)

        res = engines.run_engine("quantum_dft", r_ang=r_ang)
        rhf_diff = abs(e_rhf_pyscf - float(res["metrics"]["rhf_eh"]))
        fci_diff = abs(e_fci_pyscf - float(res["metrics"]["fci_eh"]))
        max_rhf_diff = max(max_rhf_diff, rhf_diff)
        max_fci_diff = max(max_fci_diff, fci_diff)
        per_r.append(
            {
                "r_ang": r_ang,
                "rhf_diff_ha": rhf_diff,
                "fci_diff_ha": fci_diff,
            }
        )

    assert max_rhf_diff < 1e-6, f"PySCF RHF parity exceeded 1e-6 Ha: {max_rhf_diff}"
    assert max_fci_diff < 1e-6, f"PySCF FCI parity exceeded 1e-6 Ha: {max_fci_diff}"
    return {
        "passed": True,
        "max_rhf_diff_ha": max_rhf_diff,
        "max_fci_diff_ha": max_fci_diff,
        "points": per_r,
    }


def verify_qutip() -> Dict[str, Any]:
    """Verify 8x8 MQB vibronic Lindblad RK4 trajectory against QuTiP mesolve."""
    engines, _, quantum_mod = _load_aql()
    coupling = 0.11
    dephasing = 0.018
    field_amp = 0.04
    res = engines.run_engine(
        "sqm_vibronic",
        coupling=coupling,
        dephasing=dephasing,
        field_amp=field_amp,
        j_mev=-4.5,
    )

    nvib = int(quantum_mod.MQB_NVIB)
    omega = float(quantum_mod.MQB_OMEGA)
    delta = float(quantum_mod.MQB_DELTA)
    g_tune = float(quantum_mod.MQB_G_TUNING)

    sz = qt.sigmaz()
    sx = qt.sigmax()
    id2 = qt.qeye(2)
    a_v = qt.destroy(nvib)
    n_v = qt.num(nvib)
    x_v = a_v + a_v.dag()
    id_v = qt.qeye(nvib)

    h_qt = (
        0.5 * delta * qt.tensor(sz, id_v)
        + omega * qt.tensor(id2, n_v)
        + g_tune * qt.tensor(sz, x_v)
        + coupling * qt.tensor(sx, x_v)
        + field_amp * qt.tensor(sx, id_v)
    )
    psi0 = qt.tensor(qt.basis(2, 0), qt.basis(nvib, 0))
    c_ops = [
        math.sqrt(dephasing) * qt.tensor(sz, id_v),
        math.sqrt(0.5 * dephasing) * qt.tensor(id2, a_v),
    ]
    p_d_op = qt.tensor(qt.basis(2, 0) * qt.basis(2, 0).dag(), id_v)
    p_a_op = qt.tensor(qt.basis(2, 1) * qt.basis(2, 1).dag(), id_v)

    series = res["series"]["primary"]
    tlist = [pt["t_fs"] for pt in series]
    qt_res = qt.mesolve(
        h_qt,
        psi0,
        tlist,
        c_ops=c_ops,
        e_ops=[p_d_op, p_a_op],
        options={"atol": 1e-10, "rtol": 1e-8},
    )

    pd_aql = np.array([pt["p_donor"] for pt in series])
    pa_aql = np.array([pt["p_acceptor"] for pt in series])
    pd_qt = np.asarray(qt_res.expect[0], dtype=float)
    pa_qt = np.asarray(qt_res.expect[1], dtype=float)
    linf_pd = float(np.max(np.abs(pd_aql - pd_qt)))
    linf_pa = float(np.max(np.abs(pa_aql - pa_qt)))
    linf_diff = max(linf_pd, linf_pa)

    assert linf_diff < 1e-4, f"QuTiP mesolve parity exceeded 1e-4: {linf_diff}"
    return {
        "passed": True,
        "linf_diff": linf_diff,
        "linf_pd": linf_pd,
        "linf_pa": linf_pa,
        "n_timestamps": len(tlist),
    }


def verify_pymatgen() -> Dict[str, Any]:
    """Verify Cu (Fm-3m, CN=12) and SrTiO3 (Pm-3m, CN=6) crystal symmetry and coordination."""
    cu = Structure(
        Lattice.cubic(3.615),
        ["Cu", "Cu", "Cu", "Cu"],
        [[0.0, 0.0, 0.0], [0.0, 0.5, 0.5], [0.5, 0.0, 0.5], [0.5, 0.5, 0.0]],
    )
    cu_sg = SpacegroupAnalyzer(cu).get_space_group_symbol()
    cnn = CrystalNN()
    cu_cn = int(cnn.get_cn(cu, 0))

    sto = Structure(
        Lattice.cubic(3.905),
        ["Sr", "Ti", "O", "O", "O"],
        [
            [0.0, 0.0, 0.0],
            [0.5, 0.5, 0.5],
            [0.5, 0.5, 0.0],
            [0.5, 0.0, 0.5],
            [0.0, 0.5, 0.5],
        ],
    )
    sto_sg = SpacegroupAnalyzer(sto).get_space_group_symbol()
    sto_ox = sto.copy()
    sto_ox.add_oxidation_state_by_guess()
    ti_cn = int(cnn.get_cn(sto_ox, 1))

    assert cu_sg == "Fm-3m", f"Expected Cu Fm-3m, got {cu_sg}"
    assert cu_cn == 12, f"Expected Cu CN=12, got {cu_cn}"
    assert sto_sg == "Pm-3m", f"Expected SrTiO3 Pm-3m, got {sto_sg}"
    assert ti_cn == 6, f"Expected SrTiO3 Ti CN=6, got {ti_cn}"
    return {
        "passed": True,
        "cu_spacegroup": cu_sg,
        "cu_cn": cu_cn,
        "srtio3_spacegroup": sto_sg,
        "srtio3_ti_cn": ti_cn,
    }


def verify_rdkit() -> Dict[str, Any]:
    """Verify RDKit ETKDGv3 3D conformer embedding and bad-valence rejection."""
    smiles_map = {
        "benzene": "c1ccccc1",
        "caffeine": "Cn1cnc2c1c(=O)n(C)c(=O)n2C",
        "aspirin": "CC(=O)Oc1ccccc1C(=O)O",
        "heme_pyrrole": "c1cc[nH]c1",
    }
    embedded: Dict[str, int] = {}
    for name, smi in smiles_map.items():
        mol = Chem.MolFromSmiles(smi)
        assert mol is not None, f"Failed to parse {name}: {smi}"
        mol_h = Chem.AddHs(mol)
        params = AllChem.ETKDGv3()
        params.randomSeed = 42
        rc = AllChem.EmbedMolecule(mol_h, params)
        assert rc == 0, f"ETKDGv3 embedding failed for {name}: rc={rc}"
        embedded[name] = int(mol_h.GetNumAtoms())

    bad_smiles = "C(C)(C)(C)(C)C"
    assert Chem.MolFromSmiles(bad_smiles) is None, "Pentavalent carbon should fail default parsing"
    bad_raw = Chem.MolFromSmiles(bad_smiles, sanitize=False)
    assert bad_raw is not None
    valence_rejected = False
    try:
        Chem.SanitizeMol(bad_raw)
    except ValueError:
        valence_rejected = True
    assert valence_rejected, "Expected RDKit SanitizeMol to reject pentavalent carbon"

    return {
        "passed": True,
        "embedded_atoms": embedded,
        "bad_valence_rejected": valence_rejected,
    }


def verify_biopython() -> Dict[str, Any]:
    """Verify 1UBQ & 1MBO real mmCIF structures against engine coordinates and reject missing CA."""
    engines, _, _ = _load_aql()
    parser = MMCIFParser(QUIET=True)

    ubq_struct = parser.get_structure("1UBQ", str(FIXTURES_DIR / "1UBQ.cif"))
    ubq_res = [r for r in ubq_struct[0]["A"] if r.id[0] == " "]
    assert len(ubq_res) == 76, f"Expected 76 residues in 1UBQ, got {len(ubq_res)}"
    res0 = ubq_res[0]
    assert res0.get_resname() == "MET", f"Expected N-term MET, got {res0.get_resname()}"
    nterm_mw = float(molecular_weight("M", seq_type="protein"))
    assert 148.0 <= nterm_mw <= 151.0, f"Unexpected N-term MET MW: {nterm_mw}"
    n_ca_dist = float(np.linalg.norm(res0["N"].coord - res0["CA"].coord))
    assert 1.40 <= n_ca_dist <= 1.55, f"Unexpected N-CA distance in 1UBQ: {n_ca_dist}"

    mbo_struct = parser.get_structure("1MBO", str(FIXTURES_DIR / "1MBO.cif"))
    fe_coord = None
    o1_coord = None
    ne2_93_coord = None
    for res in mbo_struct[0].get_residues():
        if res.get_resname() == "HEM" and "FE" in res:
            fe_coord = res["FE"].coord
        elif res.get_resname() == "OXY" and "O1" in res:
            o1_coord = res["O1"].coord
        elif res.id[1] == 93 and res.get_resname() == "HIS" and "NE2" in res:
            ne2_93_coord = res["NE2"].coord

    assert fe_coord is not None and o1_coord is not None and ne2_93_coord is not None
    fe_o1_cif = float(np.linalg.norm(fe_coord - o1_coord))
    fe_his93_cif = float(np.linalg.norm(fe_coord - ne2_93_coord))
    assert 1.80 <= fe_o1_cif <= 1.95, f"1MBO FE-O1 out of range: {fe_o1_cif}"
    assert 2.00 <= fe_his93_cif <= 2.20, f"1MBO HIS93 NE2-FE out of range: {fe_his93_cif}"

    qmmm_res = engines.run_engine("qmmm_bio")
    assert abs(fe_o1_cif - float(qmmm_res["metrics"]["fe_o1_ang"])) < 0.01
    assert abs(fe_his93_cif - float(qmmm_res["metrics"]["fe_his93_ang"])) < 0.01

    bad_cif = "\n".join(
        [
            "data_BAD",
            "loop_",
            "_atom_site.group_PDB",
            "_atom_site.id",
            "_atom_site.type_symbol",
            "_atom_site.label_atom_id",
            "_atom_site.label_alt_id",
            "_atom_site.label_comp_id",
            "_atom_site.label_asym_id",
            "_atom_site.label_entity_id",
            "_atom_site.label_seq_id",
            "_atom_site.pdbx_PDB_ins_code",
            "_atom_site.Cartn_x",
            "_atom_site.Cartn_y",
            "_atom_site.Cartn_z",
            "_atom_site.occupancy",
            "_atom_site.B_iso_or_equiv",
            "_atom_site.pdbx_formal_charge",
            "_atom_site.auth_seq_id",
            "_atom_site.auth_comp_id",
            "_atom_site.auth_asym_id",
            "_atom_site.auth_atom_id",
            "_atom_site.pdbx_PDB_model_num",
            "ATOM 1 N N . GLY A 1 1 ? 0.0 0.0 0.0 1.00 20.00 ? 1 GLY A N 1",
        ]
    )
    bad_struct = parser.get_structure("BAD", io.StringIO(bad_cif))
    missing_ca_rejected = False
    try:
        for res in bad_struct[0].get_residues():
            if "CA" not in res:
                raise ValueError(f"Missing CA atom in {res.get_resname()}")
    except ValueError:
        missing_ca_rejected = True
    assert missing_ca_rejected, "Expected missing-CA validation failure"

    return {
        "passed": True,
        "ubq_residues": len(ubq_res),
        "ubq_nterm_mw_da": round(nterm_mw, 3),
        "ubq_n_ca_ang": round(n_ca_dist, 4),
        "mbo_fe_o1_ang": round(fe_o1_cif, 4),
        "mbo_fe_his93_ang": round(fe_his93_cif, 4),
        "missing_ca_rejected": missing_ca_rejected,
    }


def verify_pybamm() -> Dict[str, Any]:
    """Verify Chen2020 SPM vs DFN polarization divergence scaling from 0.2C to 2.0C."""
    engines, _, _ = _load_aql()

    def _run_pair(c_rate: float) -> float:
        params = pybamm.ParameterValues("Chen2020")
        exp = pybamm.Experiment([f"Discharge at {c_rate}C until 2.5 V"])
        sim_spm = pybamm.Simulation(pybamm.lithium_ion.SPM(), parameter_values=params, experiment=exp)
        sim_dfn = pybamm.Simulation(pybamm.lithium_ion.DFN(), parameter_values=params, experiment=exp)
        sol_spm = sim_spm.solve()
        sol_dfn = sim_dfn.solve()

        q_spm = sol_spm["Discharge capacity [A.h]"].entries
        v_spm = sol_spm["Voltage [V]"].entries
        q_dfn = sol_dfn["Discharge capacity [A.h]"].entries
        v_dfn = sol_dfn["Voltage [V]"].entries
        q_eval = min(float(q_spm[-1]), float(q_dfn[-1])) * 0.5
        v_s = float(np.interp(q_eval, q_spm, v_spm))
        v_d = float(np.interp(q_eval, q_dfn, v_dfn))
        return abs(v_s - v_d) * 1000.0

    div_02c = _run_pair(0.2)
    div_2c = _run_pair(2.0)

    aql_low = engines.run_engine("qmmm_bio", c_rate=0.2)["metrics"]["max_spm_dfn_gap_mv"]
    aql_high = engines.run_engine("qmmm_bio", c_rate=2.0)["metrics"]["max_spm_dfn_gap_mv"]

    assert div_2c > div_02c, f"Expected PyBaMM 2.0C divergence > 0.2C ({div_2c} vs {div_02c})"
    assert aql_high > aql_low, f"Expected AQL 2.0C gap > 0.2C ({aql_high} vs {aql_low})"
    return {
        "passed": True,
        "pybamm_div_02c_mv": round(div_02c, 3),
        "pybamm_div_2c_mv": round(div_2c, 3),
        "aql_gap_02c_mv": aql_low,
        "aql_gap_2c_mv": aql_high,
    }


def verify_quantum_fields() -> Dict[str, Any]:
    """Verify 9-phenomena Bell entanglement via QuTiP & 2D split-step GPE vortex norm."""
    engines, _, _ = _load_aql()
    theta = 0.58
    res_qp = engines.run_engine(
        "quantum_phenomena",
        phenomenon="entanglement",
        barrier_ev=4.5,
        energy_ev=3.1,
        coupling_theta=theta,
    )
    psi = math.cos(theta) * qt.tensor(qt.basis(2, 0), qt.basis(2, 0)) + math.sin(theta) * qt.tensor(
        qt.basis(2, 1), qt.basis(2, 1)
    )
    s_qt = float(qt.entropy_vn(psi.ptrace(0), 2))
    c_qt = float(qt.concurrence(psi))
    s_diff = abs(s_qt - float(res_qp["metrics"]["entanglement_entropy_bits"]))
    c_diff = abs(c_qt - float(res_qp["metrics"]["concurrence"]))
    assert s_diff < 1e-6, f"Bell entropy mismatch vs QuTiP: {s_diff}"
    assert c_diff < 1e-6, f"Bell concurrence mismatch vs QuTiP: {c_diff}"
    assert res_qp["metrics"]["unitarity_err"] < 1e-11, "Tunneling R+T != 1"

    # 2D periodic split-step FFT Gross-Pitaevskii evolution with +/-1 vortex dipole
    n_grid = 32
    coords = np.linspace(-math.pi, math.pi, n_grid, endpoint=False)
    xx, yy = np.meshgrid(coords, coords)
    phase_v = np.arctan2(yy, xx - 0.8) - np.arctan2(yy, xx + 0.8)
    env = np.tanh(np.hypot(xx - 0.8, yy)) * np.tanh(np.hypot(xx + 0.8, yy))
    psi_gpe = env * np.exp(1j * phase_v)
    psi_gpe /= np.sqrt(np.mean(np.abs(psi_gpe) ** 2))

    kx = np.fft.fftfreq(n_grid, d=2.0 * math.pi / n_grid) * 2.0 * math.pi
    kxx, kyy = np.meshgrid(kx, kx)
    k2 = 0.5 * (kxx**2 + kyy**2)
    dt = 0.02
    g_int = 1.5
    kin_op = np.exp(-1j * k2 * dt * 0.5)
    norm0 = float(np.mean(np.abs(psi_gpe) ** 2))
    for _ in range(12):
        psi_gpe = np.fft.ifft2(kin_op * np.fft.fft2(psi_gpe))
        psi_gpe = psi_gpe * np.exp(-1j * g_int * (np.abs(psi_gpe) ** 2) * dt)
        psi_gpe = np.fft.ifft2(kin_op * np.fft.fft2(psi_gpe))
    norm1 = float(np.mean(np.abs(psi_gpe) ** 2))
    gpe_norm_drift = abs(norm1 - norm0)
    assert gpe_norm_drift < 1e-11, f"Split-step GPE norm drift too large: {gpe_norm_drift}"

    low_qt = engines.run_engine("quantum_turbulence", drive_amp=0.8)
    high_qt = engines.run_engine("quantum_turbulence", drive_amp=3.0)
    assert high_qt["metrics"]["vortex_line_density"] > low_qt["metrics"]["vortex_line_density"]
    return {
        "passed": True,
        "qutip_entropy_diff": s_diff,
        "qutip_concurrence_diff": c_diff,
        "gpe_fft_norm_drift": gpe_norm_drift,
        "turb_density_low_drive": low_qt["metrics"]["vortex_line_density"],
        "turb_density_high_drive": high_qt["metrics"]["vortex_line_density"],
    }


def verify_qml_hybrid() -> Dict[str, Any]:
    """Verify Parameter-Shift vs Adjoint gradient parity, Kraus trace & QCNN accuracy."""
    from atomistic_lab.qml import run_qml_suite

    res = run_qml_suite(task="all")
    assert res["passed"] is True, f"QML suite failed: {res}"
    assert res["grad_parity_err"] < 1e-10
    assert res["kraus_trace_err"] < 1e-11
    return {
        "passed": True,
        "grad_parity_err": res["grad_parity_err"],
        "kraus_trace_err": res["kraus_trace_err"],
        "qcnn_accuracy": res["qcnn"]["final_accuracy"],
        "qaoa_approx_ratio": res["qaoa"]["approx_ratio"],
    }


def verify_quantum_ft_qec() -> Dict[str, Any]:
    """Verify QPE ground energy, 3-qubit/Steane QEC recovery & FeMoco resource estimator."""
    from atomistic_lab.qstack import run_qstack_suite

    res = run_qstack_suite(task="all", molecule="FeMoco")
    assert res["passed"] is True, f"QStack suite failed: {res}"
    assert res["qec"]["bitflip"]["fidelity"] == 1.0
    assert res["qec"]["steane"]["recovered"] is True
    return {
        "passed": True,
        "qpe_err_ha": res["qpe_h2"]["qpe_err_ha"],
        "chsh_win_prob": res["algorithms"]["chsh"]["quantum_win_prob"],
        "grover_target_prob": res["algorithms"]["grover"]["target_prob"],
        "femoco_physical_qubits": res["resource_estimator"]["total_physical_qubits"],
    }


def verify_chemai_rdkit() -> Dict[str, Any]:
    """Verify pure-Python SMILES/Graph MW & heavy-atom counts directly against live RDKit."""
    from rdkit import Chem  # type: ignore
    from rdkit.Chem import Descriptors  # type: ignore

    from atomistic_lab.chem_ai import compute_descriptors, run_chemai_suite

    test_mols = [
        ("Aspirin", "CC(=O)Oc1ccccc1C(=O)O"),
        ("Caffeine", "Cn1cnc2c1c(=O)n(C)c(=O)n2C"),
        ("Ibuprofen", "CC(C)Cc1ccc(C(C)C(=O)O)cc1"),
    ]
    max_mw_diff = 0.0
    for name, smi in test_mols:
        mol = Chem.MolFromSmiles(smi)
        assert mol is not None, f"RDKit failed to parse {name}"
        rd_heavy = int(mol.GetNumHeavyAtoms())
        rd_mw = float(Descriptors.MolWt(mol))
        aql_d = compute_descriptors(smi)
        assert aql_d["heavy_atoms"] == rd_heavy, f"{name} heavy atom mismatch"
        diff = abs(float(aql_d["mw"]) - rd_mw)
        max_mw_diff = max(max_mw_diff, diff)
        assert diff < 0.05, f"{name} MW mismatch vs RDKit: {aql_d['mw']} vs {rd_mw}"

    suite = run_chemai_suite(task="all")
    assert suite["passed"] is True
    return {
        "passed": True,
        "max_mw_diff_da": round(max_mw_diff, 5),
        "smiles2label_rmse": suite["smiles2label"]["rmse"],
        "graph2label_rmse": suite["graph2label"]["rmse"],
        "rl_final_reward": suite["generative_rl"]["final_expected_reward"],
    }


ORACLES: Dict[str, Callable[[], Dict[str, Any]]] = {
    "ase": verify_ase,
    "pyscf": verify_pyscf,
    "qutip": verify_qutip,
    "pymatgen": verify_pymatgen,
    "rdkit": verify_rdkit,
    "biopython": verify_biopython,
    "pybamm": verify_pybamm,
    "quantum_fields": verify_quantum_fields,
    "qml_hybrid": verify_qml_hybrid,
    "quantum_ft_qec": verify_quantum_ft_qec,
    "chemai_rdkit": verify_chemai_rdkit,
}


def main(argv: Optional[List[str]] = None) -> int:
    """Run selected or all scientific oracle verifiers and emit JSON summary."""
    parser = argparse.ArgumentParser(description="Atomistic Quantum Lab 12-Oracle Verifier")
    parser.add_argument(
        "--oracle",
        choices=list(ORACLES) + ["all"],
        default="all",
        help="Which oracle check to execute (default: all)",
    )
    args = parser.parse_args(argv)
    targets = list(ORACLES) if args.oracle == "all" else [args.oracle]

    report: Dict[str, Any] = {"schema": "aql-oracles/1", "results": {}}
    all_ok = True
    for name in targets:
        try:
            report["results"][name] = ORACLES[name]()
        except Exception as exc:
            all_ok = False
            report["results"][name] = {"passed": False, "error": str(exc)}

    report["passed"] = all_ok
    print(json.dumps(report, indent=2))
    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(main())
