"""Fault-tolerant Quantum Resource Estimator inspired by Azure Quantum QRE (H2..FeMoco)."""

import math
from typing import Any, Dict, List, Optional

MOLECULE_PROFILES: Dict[str, Dict[str, Any]] = {
    "H2": {
        "name": "Molecular Hydrogen (STO-3G / cc-pVDZ)",
        "spin_orbitals": 8,
        "lambda_ha": 1.65,
        "cholesky_rank": 6,
        "eps_ha": 0.0016,
        "domain": "Quantum Benchmark",
    },
    "LiH": {
        "name": "Lithium Hydride Active Space",
        "spin_orbitals": 12,
        "lambda_ha": 4.20,
        "cholesky_rank": 10,
        "eps_ha": 0.0016,
        "domain": "Alkali Hydride",
    },
    "H2O": {
        "name": "Water Molecule (cc-pVDZ)",
        "spin_orbitals": 48,
        "lambda_ha": 36.4,
        "cholesky_rank": 28,
        "eps_ha": 0.0016,
        "domain": "Solvent Chemistry",
    },
    "Cr2": {
        "name": "Chromium Dimer Strong Correlation",
        "spin_orbitals": 84,
        "lambda_ha": 98.5,
        "cholesky_rank": 46,
        "eps_ha": 0.0016,
        "domain": "Multireference Transition Metal",
    },
    "LiPF6_EC": {
        "name": "LiPF6-Ethylene Carbonate Battery Electrolyte SEI",
        "spin_orbitals": 96,
        "lambda_ha": 118.0,
        "cholesky_rank": 54,
        "eps_ha": 0.0016,
        "domain": "Solid-Electrolyte Interphase",
    },
    "Ru_Catalyst": {
        "name": "Ruthenium CO2-Capture Organometallic Complex",
        "spin_orbitals": 108,
        "lambda_ha": 142.0,
        "cholesky_rank": 64,
        "eps_ha": 0.0016,
        "domain": "Homogeneous Catalysis",
    },
    "FeMoco": {
        "name": "Nitrogenase FeMo-Cofactor (Fe7MoS9C)",
        "spin_orbitals": 152,
        "lambda_ha": 318.0,
        "cholesky_rank": 115,
        "eps_ha": 0.0016,
        "domain": "Biological Nitrogen Fixation",
    },
}

HW_PROFILES: Dict[str, Dict[str, Any]] = {
    "superconducting_1e-3": {"label": "Superconducting Gate (p=1e-3)", "p_phys": 1e-3, "cycle_ns": 200.0},
    "superconducting_1e-4": {
        "label": "Superconducting High-Fidelity (p=1e-4)",
        "p_phys": 1e-4,
        "cycle_ns": 150.0,
    },
    "majorana_1e-4": {"label": "Topological Majorana Floquet (p=1e-4)", "p_phys": 1e-4, "cycle_ns": 100.0},
    "trapped_ion_1e-4": {"label": "Trapped-Ion QCCD (p=1e-4)", "p_phys": 1e-4, "cycle_ns": 8000.0},
}


def _fmt_duration(sec: float) -> str:
    if sec < 1e-3:
        return f"{sec * 1e6:.1f} us"
    if sec < 1.0:
        return f"{sec * 1e3:.2f} ms"
    if sec < 60.0:
        return f"{sec:.2f} s"
    if sec < 3600.0:
        return f"{sec / 60.0:.2f} min"
    if sec < 86400.0:
        return f"{sec / 3600.0:.2f} hr"
    return f"{sec / 86400.0:.2f} days"


def estimate_resources(
    molecule: str = "FeMoco",
    algorithm: str = "double_factorized",
    hw_profile: str = "superconducting_1e-4",
    p_phys: Optional[float] = None,
) -> Dict[str, Any]:
    """Compute fault-tolerant logical qubits, surface-code distance d, T-count & physical runtime."""
    prof_key = molecule if molecule in MOLECULE_PROFILES else "FeMoco"
    mol = MOLECULE_PROFILES[prof_key]
    hw = HW_PROFILES.get(hw_profile, HW_PROFILES["superconducting_1e-4"])
    p_err = float(p_phys if p_phys is not None else hw["p_phys"])
    p_err = max(1e-6, min(0.005, p_err))

    n_so = int(mol["spin_orbitals"])
    lam = float(mol["lambda_ha"])
    rank = int(mol["cholesky_rank"])
    eps = float(mol["eps_ha"])

    # Double-factorized qubitization scaling vs standard Trotterization
    if algorithm == "trotter":
        n_logical = n_so + 16
        t_count = int((n_so**2.5) * lam * 35.0)
    else:
        algorithm = "double_factorized"
        n_logical = int(n_so + 2 * math.ceil(math.log2(max(2, n_so))) + 44)
        qpe_iters = math.ceil(math.pi * lam / (2.0 * eps))
        walk_cost = int(28.0 * rank * math.log2(max(4, n_so)))
        t_count = int(4 * qpe_iters * walk_cost)

    # Select odd surface-code distance d meeting total failure budget <= 0.01
    budget_total = 0.01
    code_dist = 3
    for d in range(3, 45, 2):
        p_log_step = 0.03 * ((p_err / 0.01) ** ((d + 1) // 2))
        n_steps = max(1, t_count // 12 + n_logical * 20)
        if p_log_step * n_steps <= budget_total:
            code_dist = d
            break

    p_logical = 0.03 * ((p_err / 0.01) ** ((code_dist + 1) // 2))
    phys_per_logical = 2 * code_dist * code_dist
    n_algo_physical = n_logical * phys_per_logical

    # 15-to-1 T-state distillation factory physical footprint (kept parallel with execution depth)
    factory_qubits = max(1200, int(14 * phys_per_logical))
    n_factories = max(2, min(16, int(math.ceil(n_logical / 120.0)) + 2))
    t_distillation_qubits = n_factories * factory_qubits
    total_physical = n_algo_physical + t_distillation_qubits

    cycle_sec = float(hw["cycle_ns"]) * 1e-9
    logical_step_sec = code_dist * 6.0 * cycle_sec
    runtime_sec = (t_count / max(1, n_factories)) * logical_step_sec

    return {
        "schema": "aql-qre/1",
        "molecule": prof_key,
        "molecule_name": mol["name"],
        "domain": mol["domain"],
        "algorithm": algorithm,
        "hw_profile": hw_profile,
        "hw_label": hw["label"],
        "p_phys": p_err,
        "spin_orbitals": n_so,
        "code_distance": code_dist,
        "logical_error_per_cycle": float(f"{p_logical:.3e}"),
        "n_logical_qubits": n_logical,
        "t_count": t_count,
        "n_t_factories": n_factories,
        "algo_physical_qubits": n_algo_physical,
        "t_factory_physical_qubits": t_distillation_qubits,
        "total_physical_qubits": total_physical,
        "runtime_seconds": round(runtime_sec, 4),
        "runtime_human": _fmt_duration(runtime_sec),
    }


def qubit_runtime_frontier(molecule: str = "FeMoco") -> List[Dict[str, Any]]:
    """Evaluate physical qubit vs runtime Pareto frontier across 4 quantum hardware stacks."""
    return [estimate_resources(molecule=molecule, hw_profile=hw_k) for hw_k in HW_PROFILES]
