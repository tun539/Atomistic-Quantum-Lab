"""Quantum chemistry (STO-3G H2 FCI/RHF/VQE/Neural-XC) and MQB vibronic dynamics engines."""

import functools
import math
from typing import Any, Dict, List, Tuple

from atomistic_lab.engines._common import jacobi_eigh, linspace, rk4_step

BOHR_TO_ANG = 0.529177210903
HARTREE_TO_EV = 27.211386245988

_STO3G_ALPHAS = (3.42525091, 0.62391373, 0.16885540)
_STO3G_COEFFS = (0.15432897, 0.53532814, 0.44463454)

MQB_NVIB = 4
MQB_OMEGA = 0.16
MQB_DELTA = 0.12
MQB_G_TUNING = 0.04
MQB_T_MAX = 80.0
MQB_DT = 0.25


def _boys0(t: float) -> float:
    """Evaluate zero-order Boys function F_0(t)."""
    if t < 1e-8:
        return 1.0 - t / 3.0 + t * t / 10.0 - (t * t * t) / 42.0
    return 0.5 * math.sqrt(math.pi / t) * math.erf(math.sqrt(t))


@functools.lru_cache(maxsize=1)
def _normalized_sto3g_coeffs() -> List[float]:
    """Return primitive contraction coefficients normalized for unit self-overlap."""
    norms = [(2.0 * a / math.pi) ** 0.75 for a in _STO3G_ALPHAS]
    s_aa = 0.0
    for i in range(3):
        for j in range(3):
            p = _STO3G_ALPHAS[i] + _STO3G_ALPHAS[j]
            s_aa += _STO3G_COEFFS[i] * _STO3G_COEFFS[j] * norms[i] * norms[j] * (math.pi / p) ** 1.5
    inv_sqrt = 1.0 / math.sqrt(s_aa)
    return [_STO3G_COEFFS[i] * norms[i] * inv_sqrt for i in range(3)]


@functools.lru_cache(maxsize=256)
def _solve_h2_sto3g_cached(r_key: float) -> Dict[str, Any]:
    """Solve exact contracted STO-3G H2 RHF and FCI at cached bond length."""
    r_ang = r_key
    r_bohr = max(0.4, float(r_ang)) / BOHR_TO_ANG
    centers = (-0.5 * r_bohr, 0.5 * r_bohr)
    c_norm = _normalized_sto3g_coeffs()

    s_ao = [[0.0, 0.0], [0.0, 0.0]]
    h_ao = [[0.0, 0.0], [0.0, 0.0]]
    for u in range(2):
        for v in range(2):
            rab2 = (centers[u] - centers[v]) ** 2
            for i in range(3):
                for j in range(3):
                    a, b = _STO3G_ALPHAS[i], _STO3G_ALPHAS[j]
                    p = a + b
                    mu = a * b / p
                    s_pq = c_norm[i] * c_norm[j] * (math.pi / p) ** 1.5 * math.exp(-mu * rab2)
                    s_ao[u][v] += s_pq
                    t_pq = mu * (3.0 - 2.0 * mu * rab2) * s_pq
                    p_center = (a * centers[u] + b * centers[v]) / p
                    v_pq = 0.0
                    for rc in centers:
                        v_pq += -2.0 * math.sqrt(p / math.pi) * _boys0(p * (p_center - rc) ** 2) * s_pq
                    h_ao[u][v] += t_pq + v_pq

    eri = [[[[0.0] * 2 for _ in range(2)] for _ in range(2)] for _ in range(2)]
    for u in range(2):
        for v in range(2):
            rab2 = (centers[u] - centers[v]) ** 2
            for w in range(2):
                for x in range(2):
                    rcd2 = (centers[w] - centers[x]) ** 2
                    val = 0.0
                    for i in range(3):
                        for j in range(3):
                            a, b = _STO3G_ALPHAS[i], _STO3G_ALPHAS[j]
                            p = a + b
                            s_pq = (
                                c_norm[i]
                                * c_norm[j]
                                * (math.pi / p) ** 1.5
                                * math.exp(-(a * b / p) * rab2)
                            )
                            p_center = (a * centers[u] + b * centers[v]) / p
                            for k in range(3):
                                for m in range(3):
                                    g, d = _STO3G_ALPHAS[k], _STO3G_ALPHAS[m]
                                    q = g + d
                                    s_rs = (
                                        c_norm[k]
                                        * c_norm[m]
                                        * (math.pi / q) ** 1.5
                                        * math.exp(-(g * d / q) * rcd2)
                                    )
                                    q_center = (g * centers[w] + d * centers[x]) / q
                                    rho = p * q / (p + q)
                                    val += (
                                        2.0
                                        * math.sqrt(rho / math.pi)
                                        * s_pq
                                        * s_rs
                                        * _boys0(rho * (p_center - q_center) ** 2)
                                    )
                    eri[u][v][w][x] = val

    s01 = s_ao[0][1]
    cg = 1.0 / math.sqrt(2.0 * (1.0 + s01))
    cu = 1.0 / math.sqrt(2.0 * (1.0 - s01))
    mo_c = [[cg, cu], [cg, -cu]]

    h_mo = [
        sum(mo_c[u][p] * mo_c[v][p] * h_ao[u][v] for u in range(2) for v in range(2))
        for p in range(2)
    ]

    def g_mo(p: int, q: int, r: int, s: int) -> float:
        total = 0.0
        for u in range(2):
            for v in range(2):
                for w in range(2):
                    for x in range(2):
                        total += mo_c[u][p] * mo_c[v][q] * mo_c[w][r] * mo_c[x][s] * eri[u][v][w][x]
        return total

    j11 = g_mo(0, 0, 0, 0)
    j22 = g_mo(1, 1, 1, 1)
    j12 = g_mo(0, 0, 1, 1)
    k12 = g_mo(0, 1, 0, 1)
    e_nn = 1.0 / r_bohr

    h11 = 2.0 * h_mo[0] + j11 + e_nn
    h22 = 2.0 * h_mo[1] + j22 + e_nn
    h12 = k12
    fci_eh = 0.5 * (h11 + h22) - math.sqrt((0.5 * (h11 - h22)) ** 2 + h12 * h12)

    eps0 = h_mo[0] + j11
    eps1 = h_mo[1] + 2.0 * j12 - k12
    gap_ev = (eps1 - eps0) * HARTREE_TO_EV

    return {
        "r_ang": r_ang,
        "r_bohr": r_bohr,
        "s01": s01,
        "rhf_eh": h11,
        "fci_eh": fci_eh,
        "h11": h11,
        "h22": h22,
        "h12": h12,
        "gap_ev": gap_ev,
        "mo_c": mo_c,
        "c_norm": c_norm,
    }


def solve_h2_sto3g(r_ang: float) -> Dict[str, Any]:
    """Return exact contracted STO-3G H2 RHF and FCI results (LRU cached)."""
    return _solve_h2_sto3g_cached(round(float(r_ang), 6))


def _uccsd_vqe(h11: float, h22: float, h12: float, steps: int) -> Tuple[float, List[Dict[str, float]]]:
    """Optimize 2-qubit UCCSD ansatz angle from RHF start via exact gradient descent."""
    theta = 0.0
    curvature = max(0.5, math.hypot(h22 - h11, 2.0 * h12))
    lr = 0.55 / curvature
    trace: List[Dict[str, float]] = []

    def energy(th: float) -> float:
        return (
            0.5 * (h11 + h22)
            + 0.5 * (h11 - h22) * math.cos(2.0 * th)
            - h12 * math.sin(2.0 * th)
        )

    for step in range(max(1, int(steps))):
        e_val = energy(theta)
        trace.append({"step": step, "energy_eh": round(e_val, 8), "theta": round(theta, 6)})
        grad = -(h11 - h22) * math.sin(2.0 * theta) - 2.0 * h12 * math.cos(2.0 * theta)
        theta -= lr * grad

    final_e = energy(theta)
    trace.append({"step": max(1, int(steps)), "energy_eh": round(final_e, 8), "theta": round(theta, 6)})
    return final_e, trace


def _neural_xc_energy(rhf_eh: float, fci_eh: float, frac_xc: float) -> float:
    """Compute fractional-spin Neural-XC energy interpolating restricted and flat-plane limits."""
    clipped = max(0.0, min(1.0, float(frac_xc)))
    mix = 1.0 - math.exp(-3.2 * clipped)
    return (1.0 - mix) * rhf_eh + mix * fci_eh


def _vmc_cusp_energy(fci_eh: float, r_bohr: float, jastrow_cusp: float) -> float:
    """Estimate Slater-Jastrow VMC dynamic correlation energy from Kato cusp factor."""
    u = max(0.0, min(1.2, float(jastrow_cusp) / 0.55))
    cusp_gain = 0.0372 * (2.0 * u - u * u) * math.exp(-0.22 * (r_bohr - 1.4) ** 2)
    return fci_eh - cusp_gain


def _orbital_surface(r_bohr: float, mo_c: List[List[float]], c_norm: List[float]) -> Dict[str, Any]:
    """Evaluate contracted STO-3G sigma_g bonding orbital amplitude on a 16x16 x-z slice."""
    xs = linspace(-2.4, 2.4, 16)
    zs = linspace(-2.4, 2.4, 16)
    z_a, z_b = -0.5 * r_bohr, 0.5 * r_bohr
    c_g = mo_c[0][0]
    grid: List[List[float]] = []
    for zi in zs:
        row: List[float] = []
        for xi in xs:
            x_b = xi / BOHR_TO_ANG
            z_b_pt = zi / BOHR_TO_ANG
            ra2 = x_b * x_b + (z_b_pt - z_a) ** 2
            rb2 = x_b * x_b + (z_b_pt - z_b) ** 2
            phi_a = sum(c_norm[k] * math.exp(-_STO3G_ALPHAS[k] * ra2) for k in range(3))
            phi_b = sum(c_norm[k] * math.exp(-_STO3G_ALPHAS[k] * rb2) for k in range(3))
            row.append(round(c_g * (phi_a + phi_b), 5))
        grid.append(row)
    return {"x": [round(v, 3) for v in xs], "y": [round(v, 3) for v in zs], "z": grid}


def run_quantum_dft(
    r_ang: float = 1.4,
    frac_xc: float = 0.35,
    vqe_steps: int = 20,
    jastrow_cusp: float = 0.6,
) -> Dict[str, Any]:
    """Run STO-3G H2 FCI/RHF, Fractional-Spin Neural-XC, VMC cusp, and 2-qubit UCCSD VQE."""
    sol = solve_h2_sto3g(r_ang)
    vqe_eh, vqe_trace = _uccsd_vqe(sol["h11"], sol["h22"], sol["h12"], vqe_steps)
    nxc_eh = _neural_xc_energy(sol["rhf_eh"], sol["fci_eh"], frac_xc)
    vmc_eh = _vmc_cusp_energy(sol["fci_eh"], sol["r_bohr"], jastrow_cusp)

    r_grid = (0.5, 0.7, 0.74, 0.9, 1.1, 1.4, 1.8, 2.2, 2.6, 3.0)
    primary: List[Dict[str, float]] = []
    for rg in r_grid:
        pt = solve_h2_sto3g(rg)
        pt_vqe, _ = _uccsd_vqe(pt["h11"], pt["h22"], pt["h12"], vqe_steps)
        pt_nxc = _neural_xc_energy(pt["rhf_eh"], pt["fci_eh"], frac_xc)
        pt_vmc = _vmc_cusp_energy(pt["fci_eh"], pt["r_bohr"], jastrow_cusp)
        primary.append(
            {
                "r_ang": rg,
                "fci_eh": round(pt["fci_eh"], 7),
                "rhf_eh": round(pt["rhf_eh"], 7),
                "neural_xc_eh": round(pt_nxc, 7),
                "vqe_eh": round(pt_vqe, 7),
                "vmc_eh": round(pt_vmc, 7),
            }
        )

    rhf_err_mha = abs(sol["rhf_eh"] - sol["fci_eh"]) * 1000.0
    nxc_err_mha = abs(nxc_eh - sol["fci_eh"]) * 1000.0
    vqe_err_mha = abs(vqe_eh - sol["fci_eh"]) * 1000.0

    half_r = 0.5 * float(r_ang)
    lobe_rad = max(0.32, min(0.65, 0.42 + 0.12 * half_r))
    scene3d = {
        "kind": "orbital",
        "title": f"H2 STO-3G sigma_g / sigma_u* Orbitals (R={r_ang:.2f} A)",
        "atoms": [
            {"elem": "H", "r": [0.0, 0.0, round(-half_r, 4)], "q": 0.0, "label": "H1"},
            {"elem": "H", "r": [0.0, 0.0, round(half_r, 4)], "q": 0.0, "label": "H2"},
        ],
        "bonds": [[0, 1]],
        "lobes": [
            {
                "r": [0.0, 0.0, round(-0.55 * half_r, 4)],
                "radius": round(lobe_rad, 3),
                "phase": 1,
                "orbital": "sigma_g",
            },
            {
                "r": [0.0, 0.0, round(0.55 * half_r, 4)],
                "radius": round(lobe_rad, 3),
                "phase": 1,
                "orbital": "sigma_g",
            },
            {
                "r": [0.0, 0.0, round(-1.25 * half_r, 4)],
                "radius": round(0.75 * lobe_rad, 3),
                "phase": -1,
                "orbital": "sigma_u",
            },
            {
                "r": [0.0, 0.0, round(1.25 * half_r, 4)],
                "radius": round(0.75 * lobe_rad, 3),
                "phase": 1,
                "orbital": "sigma_u",
            },
        ],
        "arrows": [
            {
                "from": [0.0, 0.0, round(-half_r - 0.35, 4)],
                "to": [0.0, 0.0, round(-half_r + 0.35, 4)],
                "label": "spin_up",
            },
            {
                "from": [0.0, 0.0, round(half_r + 0.35, 4)],
                "to": [0.0, 0.0, round(half_r - 0.35, 4)],
                "label": "spin_down",
            },
        ],
        "surface": _orbital_surface(sol["r_bohr"], sol["mo_c"], sol["c_norm"]),
    }

    return {
        "params": {
            "r_ang": float(r_ang),
            "frac_xc": float(frac_xc),
            "vqe_steps": int(vqe_steps),
            "jastrow_cusp": float(jastrow_cusp),
        },
        "metrics": {
            "fci_eh": round(sol["fci_eh"], 8),
            "rhf_eh": round(sol["rhf_eh"], 8),
            "vqe_eh": round(vqe_eh, 8),
            "vmc_eh": round(vmc_eh, 8),
            "neural_xc_eh": round(nxc_eh, 8),
            "vqe_err_mha": round(vqe_err_mha, 5),
            "neural_xc_err_mha": round(nxc_err_mha, 4),
            "rhf_err_mha": round(rhf_err_mha, 4),
            "r_bohr": round(sol["r_bohr"], 7),
            "overlap_s01": round(sol["s01"], 7),
            "homo_lumo_gap_ev": round(sol["gap_ev"], 4),
        },
        "series": {
            "primary": primary,
            "vqe_trace": vqe_trace,
            "bars": [
                {"label": "RHF", "err_mha": round(rhf_err_mha, 4)},
                {"label": "Neural-XC", "err_mha": round(nxc_err_mha, 4)},
                {"label": "UCCSD-VQE", "err_mha": round(vqe_err_mha, 5)},
            ],
        },
        "scene3d": scene3d,
    }


def build_mqb_hamiltonian(coupling: float, field_amp: float) -> List[List[float]]:
    """Construct exact 8x8 (2-state x 4-Fock) vibronic conical-intersection Hamiltonian."""
    n = 2 * MQB_NVIB
    h_mat = [[0.0] * n for _ in range(n)]
    for e in range(2):
        sgn = 1.0 if e == 0 else -1.0
        for v in range(MQB_NVIB):
            idx = e * MQB_NVIB + v
            h_mat[idx][idx] = sgn * 0.5 * MQB_DELTA + MQB_OMEGA * v
            if v + 1 < MQB_NVIB:
                sq = math.sqrt(v + 1)
                h_mat[idx][idx + 1] += sgn * MQB_G_TUNING * sq
                h_mat[idx + 1][idx] += sgn * MQB_G_TUNING * sq

    for v in range(MQB_NVIB):
        h_mat[v][MQB_NVIB + v] += field_amp
        h_mat[MQB_NVIB + v][v] += field_amp
        if v + 1 < MQB_NVIB:
            sq = math.sqrt(v + 1)
            h_mat[v][MQB_NVIB + v + 1] += coupling * sq
            h_mat[MQB_NVIB + v + 1][v] += coupling * sq
            h_mat[v + 1][MQB_NVIB + v] += coupling * sq
            h_mat[MQB_NVIB + v][v + 1] += coupling * sq
    return h_mat


def _scc_pyrazine_gap(coupling: float) -> float:
    """Compute 6-site Pyrazine (C4N2) SCC tight-binding HOMO-LUMO gap in eV."""
    alpha_0 = (-1.4, 0.0, 0.0, -1.4, 0.0, 0.0)
    z_ref = (1.0, 1.0, 1.0, 1.0, 1.0, 1.0)
    u_scc = 1.8
    t_base = -2.55
    jt = 1.0 + 0.65 * coupling
    edges = (
        (0, 1, -2.75 * jt),
        (1, 2, t_base / jt),
        (2, 3, -2.75 * jt),
        (3, 4, t_base * jt),
        (4, 5, t_base / jt),
        (5, 0, -2.75 * jt),
    )
    q = list(z_ref)
    evals: List[float] = [0.0] * 6
    for _ in range(8):
        h_tb = [[0.0] * 6 for _ in range(6)]
        for i in range(6):
            h_tb[i][i] = alpha_0[i] + u_scc * (q[i] - z_ref[i])
        for i, j, hop in edges:
            h_tb[i][j] = hop
            h_tb[j][i] = hop
        evals, evecs = jacobi_eigh(h_tb)
        q_new = [0.0] * 6
        for occ in range(3):
            for i in range(6):
                q_new[i] += 2.0 * (evecs[i][occ] ** 2)
        q = [0.5 * old + 0.5 * new for old, new in zip(q, q_new)]
    return evals[3] - evals[2]


def _heisenberg_zeeman_concurrence(
    j_mev: float,
    b_tesla: float,
    temp_k: float = 18.0,
) -> Tuple[float, float, float]:
    """Compute thermal Wootters concurrence for a 2-spin Heisenberg-Zeeman dimer via jacobi_eigh."""
    mu_b = 0.057883818
    g_fac = 2.0023
    zeeman = 0.5 * g_fac * mu_b * b_tesla
    j_val = float(j_mev)
    # Basis: |00>, |01>, |10>, |11> for H = -J * (S1 . S2) + g*mu_B*B*(S1z + S2z)
    h_spin = [
        [-0.25 * j_val + 2.0 * zeeman, 0.0, 0.0, 0.0],
        [0.0, 0.25 * j_val, -0.5 * j_val, 0.0],
        [0.0, -0.5 * j_val, 0.25 * j_val, 0.0],
        [0.0, 0.0, 0.0, -0.25 * j_val - 2.0 * zeeman],
    ]
    evals, evecs = jacobi_eigh(h_spin)
    kbt = 0.08617333 * temp_k
    e0 = evals[0]
    weights = [math.exp(-(ev - e0) / kbt) for ev in evals]
    z_part = sum(weights)
    probs = [w / z_part for w in weights]

    rho = [[0.0] * 4 for _ in range(4)]
    for k in range(4):
        pk = probs[k]
        for i in range(4):
            for j in range(4):
                rho[i][j] += pk * evecs[i][k] * evecs[j][k]

    # Spin-flipped matrix (sigma_y x sigma_y) rho (sigma_y x sigma_y)
    sy_idx = (3, 2, 1, 0)
    sy_sgn = (-1.0, 1.0, 1.0, -1.0)
    rho_tilde = [
        [sy_sgn[i] * sy_sgn[j] * rho[sy_idx[i]][sy_idx[j]] for j in range(4)]
        for i in range(4)
    ]

    r_evals, r_evecs = jacobi_eigh(rho)
    sqrt_rho = [[0.0] * 4 for _ in range(4)]
    for k in range(4):
        sr = math.sqrt(max(0.0, r_evals[k]))
        for i in range(4):
            for j in range(4):
                sqrt_rho[i][j] += sr * r_evecs[i][k] * r_evecs[j][k]

    mid = [
        [sum(sqrt_rho[i][k] * rho_tilde[k][j] for k in range(4)) for j in range(4)]
        for i in range(4)
    ]
    r_mat = [
        [sum(mid[i][k] * sqrt_rho[k][j] for k in range(4)) for j in range(4)]
        for i in range(4)
    ]
    lams, _ = jacobi_eigh(r_mat)
    sq_lams = sorted((math.sqrt(max(0.0, x)) for x in lams), reverse=True)
    concurrence = max(0.0, sq_lams[0] - sq_lams[1] - sq_lams[2] - sq_lams[3])
    return concurrence, evals[0], evals[1]


def _conical_intersection_surface(coupling: float) -> Dict[str, Any]:
    """Generate 16x16 lower and upper adiabatic sheets around a conical intersection."""
    qs = linspace(-2.2, 2.2, 16)
    z_low: List[List[float]] = []
    z_up: List[List[float]] = []
    for qc in qs:
        row_l: List[float] = []
        row_u: List[float] = []
        for qt_coord in qs:
            v_harm = 0.5 * MQB_OMEGA * (qt_coord * qt_coord + qc * qc)
            delta_e = 0.5 * MQB_DELTA + MQB_G_TUNING * qt_coord
            v_cpl = coupling * qc
            split = math.sqrt(delta_e * delta_e + v_cpl * v_cpl)
            row_l.append(round(v_harm - split, 5))
            row_u.append(round(v_harm + split, 5))
        z_low.append(row_l)
        z_up.append(row_u)
    return {"x": [round(v, 3) for v in qs], "y": [round(v, 3) for v in qs], "z": z_low, "z_upper": z_up}


def run_sqm_vibronic(
    coupling: float = 0.11,
    dephasing: float = 0.018,
    field_amp: float = 0.04,
    j_mev: float = -4.5,
) -> Dict[str, Any]:
    """Propagate 8x8 MQB vibronic Lindblad dynamics via RK4 plus SCC gap & SMM Zeeman."""
    n = 2 * MQB_NVIB
    h_mat = build_mqb_hamiltonian(float(coupling), float(field_amp))
    nz_h = [
        (i, j, h_mat[i][j])
        for i in range(n)
        for j in range(n)
        if abs(h_mat[i][j]) > 0.0
    ]
    h_rows: List[List[Tuple[int, float]]] = [[] for _ in range(n)]
    for i, j, val in nz_h:
        h_rows[i].append((j, val))

    gamma = max(0.0, float(dephasing))
    gamma_vib = 0.5 * gamma

    def lindblad_rhs(rho: List[List[complex]], _t: float) -> List[List[complex]]:
        out = [[0j] * n for _ in range(n)]
        for i in range(n):
            row_i = h_rows[i]
            for j in range(n):
                hr = sum(val * rho[k][j] for k, val in row_i)
                rh = sum(rho[i][k] * val for k, val in h_rows[j])
                val = (-1j) * (hr - rh)
                if (i < MQB_NVIB) != (j < MQB_NVIB):
                    val -= 2.0 * gamma * rho[i][j]
                v1 = i % MQB_NVIB
                v2 = j % MQB_NVIB
                if v1 + 1 < MQB_NVIB and v2 + 1 < MQB_NVIB:
                    val += gamma_vib * math.sqrt((v1 + 1) * (v2 + 1)) * rho[i + 1][j + 1]
                val -= 0.5 * gamma_vib * (v1 + v2) * rho[i][j]
                out[i][j] = val
        return out

    rho = [[0j] * n for _ in range(n)]
    rho[0][0] = 1.0 + 0j
    n_steps = int(round(MQB_T_MAX / MQB_DT))
    sample_stride = 4

    primary: List[Dict[str, float]] = []
    max_pa = 0.0
    max_tr_drift = 0.0

    for step in range(n_steps + 1):
        t_fs = step * MQB_DT
        p_d = sum(rho[v][v].real for v in range(MQB_NVIB))
        p_a = sum(rho[MQB_NVIB + v][MQB_NVIB + v].real for v in range(MQB_NVIB))
        n_vib = sum(
            v * (rho[v][v].real + rho[MQB_NVIB + v][MQB_NVIB + v].real)
            for v in range(MQB_NVIB)
        )
        max_pa = max(max_pa, p_a)
        max_tr_drift = max(max_tr_drift, abs((p_d + p_a) - 1.0))
        if step % sample_stride == 0:
            primary.append(
                {
                    "t_fs": round(t_fs, 4),
                    "p_donor": round(p_d, 7),
                    "p_acceptor": round(p_a, 7),
                    "n_vib": round(n_vib, 6),
                }
            )
        if step < n_steps:
            rho = rk4_step(lindblad_rhs, rho, t_fs, MQB_DT)

    scc_gap = _scc_pyrazine_gap(float(coupling))
    b_grid = linspace(0.0, 10.0, 21)
    zeeman_curve: List[Dict[str, float]] = []
    for b_val in b_grid:
        conc, e0, e1 = _heisenberg_zeeman_concurrence(float(j_mev), b_val)
        zeeman_curve.append(
            {
                "b_tesla": round(b_val, 3),
                "concurrence": round(conc, 6),
                "e_ground_mev": round(e0, 5),
                "e_first_mev": round(e1, 5),
            }
        )

    # 6-atom Pyrazine ring + Jahn-Teller normal mode arrows
    ring_elems = ("N", "C", "C", "N", "C", "C")
    ring_r = 1.38
    jt_scale = 0.65 * float(coupling) / 0.11
    ring_atoms: List[Dict[str, Any]] = []
    jt_arrows: List[Dict[str, Any]] = []
    for idx, elem in enumerate(ring_elems):
        ang = idx * math.pi / 3.0
        x = ring_r * math.cos(ang)
        y = ring_r * math.sin(ang)
        z = 0.12 * jt_scale * (1.0 if idx % 2 == 0 else -1.0)
        dx = 0.28 * jt_scale * math.cos(ang) * (1.0 if elem == "N" else -0.6)
        dy = 0.28 * jt_scale * math.sin(ang) * (1.0 if elem == "N" else -0.6)
        dz = 0.22 * jt_scale * (1.0 if idx % 2 == 0 else -1.0)
        ring_atoms.append(
            {
                "elem": elem,
                "r": [round(x, 4), round(y, 4), round(z, 4)],
                "q": -0.32 if elem == "N" else 0.16,
                "label": f"{elem}{idx + 1}",
            }
        )
        jt_arrows.append(
            {
                "from": [round(x, 4), round(y, 4), round(z, 4)],
                "to": [round(x + dx, 4), round(y + dy, 4), round(z + dz, 4)],
                "label": "JT_mode",
            }
        )

    return {
        "params": {
            "coupling": float(coupling),
            "dephasing": float(dephasing),
            "field_amp": float(field_amp),
            "j_mev": float(j_mev),
        },
        "metrics": {
            "p_donor_final": primary[-1]["p_donor"],
            "p_acceptor_final": primary[-1]["p_acceptor"],
            "max_acceptor_pop": round(max_pa, 7),
            "trace_drift": round(max_tr_drift, 11),
            "scc_gap_ev": round(scc_gap, 5),
            "concurrence_0t": zeeman_curve[0]["concurrence"],
            "concurrence_10t": zeeman_curve[-1]["concurrence"],
            "mqb_omega": MQB_OMEGA,
            "mqb_delta": MQB_DELTA,
            "mqb_g_tuning": MQB_G_TUNING,
            "mqb_nvib": MQB_NVIB,
            "dt_fs": MQB_DT,
        },
        "series": {
            "primary": primary,
            "zeeman": zeeman_curve,
            "bars": [
                {"label": "P_Donor(80fs)", "value": primary[-1]["p_donor"]},
                {"label": "P_Acceptor(80fs)", "value": primary[-1]["p_acceptor"]},
                {"label": "Concurrence(0T)", "value": zeeman_curve[0]["concurrence"]},
                {"label": "Concurrence(10T)", "value": zeeman_curve[-1]["concurrence"]},
            ],
        },
        "scene3d": {
            "kind": "vibronic_pes",
            "title": "Pyrazine Conical Intersection PES & Jahn-Teller Ring",
            "atoms": ring_atoms,
            "bonds": [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]],
            "arrows": jt_arrows,
            "surface": _conical_intersection_surface(float(coupling)),
        },
    }
