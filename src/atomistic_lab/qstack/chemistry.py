"""Fault-tolerant quantum chemistry: Jordan-Wigner, Bravyi-Kitaev, FCIDUMP, Hubbard & QPE."""

import math
from typing import Dict, List, Optional, Tuple

SAMPLE_H2_FCIDUMP = """&FCI NORB= 2,NELEC= 2,MS2=0,
 ORBSYM=1,1,
 ISYM=1,
&END
 0.674493166230  1  1  1  1
 0.663472101014  1  1  2  2
 0.181287518678  1  2  1  2
 0.697398008568  2  2  2  2
-1.252477495140  1  1  0  0
-0.475934275498  2  2  0  0
 0.715104339081  0  0  0  0
"""


def _mul_pauli_str(a: str, b: str) -> Tuple[complex, str]:
    """Multiply two n-qubit Pauli strings returning (phase, product_str)."""
    phase = 1.0 + 0j
    out: List[str] = []
    mul_table = {
        ("X", "Y"): (1j, "Z"),
        ("Y", "X"): (-1j, "Z"),
        ("Y", "Z"): (1j, "X"),
        ("Z", "Y"): (-1j, "X"),
        ("Z", "X"): (1j, "Y"),
        ("X", "Z"): (-1j, "Y"),
    }
    for ca, cb in zip(a, b):
        if ca == "I":
            out.append(cb)
        elif cb == "I":
            out.append(ca)
        elif ca == cb:
            out.append("I")
        else:
            ph, op = mul_table[(ca, cb)]
            phase *= ph
            out.append(op)
    return phase, "".join(out)


def _add_pauli_sum(acc: Dict[str, complex], term: Dict[str, complex], scale: complex = 1.0) -> None:
    for p, c in term.items():
        val = acc.get(p, 0j) + scale * c
        if abs(val) < 1e-13:
            acc.pop(p, None)
        else:
            acc[p] = val


def _mul_pauli_sum(a: Dict[str, complex], b: Dict[str, complex]) -> Dict[str, complex]:
    out: Dict[str, complex] = {}
    for pa, ca in a.items():
        for pb, cb in b.items():
            ph, pab = _mul_pauli_str(pa, pb)
            val = ca * cb * ph
            if abs(val) > 1e-13:
                out[pab] = out.get(pab, 0j) + val
    return {k: v for k, v in out.items() if abs(v) > 1e-12}


def _jw_ladder(n_qubits: int, q: int, dag: bool) -> Dict[str, complex]:
    prefix = "Z" * q
    suffix = "I" * (n_qubits - q - 1)
    y_coeff = -0.5j if dag else 0.5j
    return {f"{prefix}X{suffix}": 0.5 + 0j, f"{prefix}Y{suffix}": y_coeff}


def parse_fcidump_text(
    text: str = SAMPLE_H2_FCIDUMP,
) -> Tuple[int, int, List[List[float]], List[float], float]:
    """Parse standard Molpro/PySCF FCIDUMP header and 1-/2-electron spatial integrals."""
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    norb = 2
    nelec = 2
    end_idx = 0
    for idx, ln in enumerate(lines):
        up = ln.upper()
        if "NORB=" in up:
            norb = int(up.split("NORB=")[1].split(",")[0].strip())
        if "NELEC=" in up:
            nelec = int(up.split("NELEC=")[1].split(",")[0].strip())
        if "&END" in up or up == "/":
            end_idx = idx
            break

    h1 = [[0.0] * norb for _ in range(norb)]
    g2 = [0.0] * (norb**4)
    e_nuc = 0.0

    def _g_idx(p: int, q: int, r: int, s: int) -> int:
        return ((p * norb + q) * norb + r) * norb + s

    for ln in lines[end_idx + 1 :]:
        parts = ln.split()
        if len(parts) < 5:
            continue
        val = float(parts[0])
        i, j, k, ll = int(parts[1]), int(parts[2]), int(parts[3]), int(parts[4])
        if i == 0 and j == 0 and k == 0 and ll == 0:
            e_nuc = val
        elif k == 0 and ll == 0:
            p, q = i - 1, j - 1
            h1[p][q] = val
            h1[q][p] = val
        else:
            p, q, r, s = i - 1, j - 1, k - 1, ll - 1
            for a, b, c, d in (
                (p, q, r, s),
                (q, p, r, s),
                (p, q, s, r),
                (q, p, s, r),
                (r, s, p, q),
                (s, r, p, q),
                (r, s, q, p),
                (s, r, q, p),
            ):
                g2[_g_idx(a, b, c, d)] = val
    return norb, nelec, h1, g2, e_nuc


def jordan_wigner_hamiltonian(
    norb: int,
    h1: List[List[float]],
    g2: List[float],
    e_nuc: float = 0.0,
) -> Dict[str, float]:
    """Map spatial 1-body & 2-body integrals (chemists' notation) to spin-orbital Pauli sum."""
    n_spin = 2 * norb
    ident = "I" * n_spin
    ham: Dict[str, complex] = {ident: complex(e_nuc)}
    a_dag = [_jw_ladder(n_spin, q, True) for q in range(n_spin)]
    a_ann = [_jw_ladder(n_spin, q, False) for q in range(n_spin)]

    for p in range(norb):
        for q in range(norb):
            hpq = h1[p][q]
            if abs(hpq) < 1e-12:
                continue
            for spin in (0, 1):
                sp, sq = 2 * p + spin, 2 * q + spin
                _add_pauli_sum(ham, _mul_pauli_sum(a_dag[sp], a_ann[sq]), hpq)

    def _g(p: int, q: int, r: int, s: int) -> float:
        return g2[((p * norb + q) * norb + r) * norb + s]

    for p in range(norb):
        for q in range(norb):
            for r in range(norb):
                for s in range(norb):
                    vpqrs = _g(p, q, r, s)
                    if abs(vpqrs) < 1e-12:
                        continue
                    for s1 in (0, 1):
                        for s2 in (0, 1):
                            # Chemists' (pq|rs): a^\dagger_{p,s1} a^\dagger_{r,s2} a_{s,s2} a_{q,s1}
                            sp = 2 * p + s1
                            sq = 2 * q + s1
                            sr = 2 * r + s2
                            ss = 2 * s + s2
                            if sp == sr or sq == ss:
                                continue
                            op4 = _mul_pauli_sum(
                                _mul_pauli_sum(a_dag[sp], a_dag[sr]),
                                _mul_pauli_sum(a_ann[ss], a_ann[sq]),
                            )
                            _add_pauli_sum(ham, op4, 0.5 * vpqrs)

    return {k: round(v.real, 10) for k, v in ham.items() if abs(v.real) > 1e-12}


def bravyi_kitaev_parity_map(n_orbitals: int = 8) -> Dict[str, object]:
    """Compare Jordan-Wigner O(N) vs Bravyi-Kitaev O(log N) Pauli operator weights."""
    jw_weights = [q + 1 for q in range(n_orbitals)]
    bk_weights: List[int] = []
    for q in range(n_orbitals):
        # Update + parity + flip indices in binary Fenwick tree bounded by O(log2 N)
        idx = q + 1
        upd = 0
        par = 0
        tmp = idx
        while tmp <= n_orbitals:
            upd += 1
            tmp += tmp & -tmp
        tmp = q
        while tmp > 0:
            par += 1
            tmp -= tmp & -tmp
        bk_weights.append(min(n_orbitals, max(1, upd + par - 1)))

    return {
        "n_orbitals": n_orbitals,
        "jw_mean_weight": round(sum(jw_weights) / len(jw_weights), 3),
        "bk_mean_weight": round(sum(bk_weights) / len(bk_weights), 3),
        "jw_max_weight": max(jw_weights),
        "bk_max_weight": max(bk_weights),
        "weight_reduction_x": round(max(jw_weights) / max(1, max(bk_weights)), 3),
    }


def _jacobi_hermitian_min_eig(pauli_ham: Dict[str, float], n_elec: Optional[int] = None) -> float:
    """Pure-Python real/Hermitian Jacobi eigensolver returning exact ground eigenvalue."""
    if not pauli_ham:
        return 0.0
    n_qubits = len(next(iter(pauli_ham)))
    dim = 1 << n_qubits
    basis = [k for k in range(dim) if n_elec is None or bin(k).count("1") == n_elec]
    idx_map = {k: i for i, k in enumerate(basis)}
    sub_dim = len(basis)
    mat = [[0j] * sub_dim for _ in range(sub_dim)]
    for pstr, coeff in pauli_ham.items():
        for ket in basis:
            bra = ket
            ph = complex(coeff)
            for q_idx, ch in enumerate(pstr):
                bit = 1 << (n_qubits - 1 - q_idx)
                is1 = bool(ket & bit)
                if ch == "X":
                    bra ^= bit
                elif ch == "Y":
                    bra ^= bit
                    ph *= -1j if is1 else 1j
                elif ch == "Z" and is1:
                    ph = -ph
            if bra in idx_map:
                mat[idx_map[bra]][idx_map[ket]] += ph

    # Symmetric real Jacobi when imaginary parts vanish (standard chemistry Hamiltonians)
    rmat = [[mat[i][j].real for j in range(sub_dim)] for i in range(sub_dim)]
    for _ in range(max(40, sub_dim * sub_dim)):
        max_val = 0.0
        p, q = 0, 1
        for i in range(sub_dim):
            for j in range(i + 1, sub_dim):
                av = abs(rmat[i][j])
                if av > max_val:
                    max_val, p, q = av, i, j
        if max_val < 1e-11:
            break
        app, aqq, apq = rmat[p][p], rmat[q][q], rmat[p][q]
        tau = (aqq - app) / (2.0 * apq)
        t = (1.0 if tau >= 0 else -1.0) / (abs(tau) + math.sqrt(1.0 + tau * tau))
        c = 1.0 / math.sqrt(1.0 + t * t)
        s = t * c
        rmat[p][p] = app - t * apq
        rmat[q][q] = aqq + t * apq
        rmat[p][q] = 0.0
        rmat[q][p] = 0.0
        for r in range(sub_dim):
            if r == p or r == q:
                continue
            arp, arq = rmat[r][p], rmat[r][q]
            nrp = c * arp - s * arq
            nrq = s * arp + c * arq
            rmat[r][p] = nrp
            rmat[p][r] = nrp
            rmat[r][q] = nrq
            rmat[q][r] = nrq
    return min(rmat[i][i] for i in range(sub_dim))


def exact_ground_energy(pauli_ham: Dict[str, float], n_elec: Optional[int] = None) -> float:
    """Compute exact ground-state eigenvalue of a small Pauli-sum Hamiltonian."""
    return _jacobi_hermitian_min_eig(pauli_ham, n_elec=n_elec)


def hubbard_hamiltonian(n_sites: int = 2, t: float = 1.0, u: float = 4.0) -> Dict[str, float]:
    """Build 1D Fermi-Hubbard Jordan-Wigner Hamiltonian on 2*n_sites qubits."""
    h1 = [[0.0] * n_sites for _ in range(n_sites)]
    for i in range(n_sites - 1):
        h1[i][i + 1] = -t
        h1[i + 1][i] = -t
    n_spin = 2 * n_sites
    a_dag = [_jw_ladder(n_spin, q, True) for q in range(n_spin)]
    a_ann = [_jw_ladder(n_spin, q, False) for q in range(n_spin)]
    ham: Dict[str, complex] = {}
    for i in range(n_sites):
        for j in range(n_sites):
            if abs(h1[i][j]) < 1e-12:
                continue
            for spin in (0, 1):
                _add_pauli_sum(ham, _mul_pauli_sum(a_dag[2 * i + spin], a_ann[2 * j + spin]), h1[i][j])
        n_up = _mul_pauli_sum(a_dag[2 * i], a_ann[2 * i])
        n_dn = _mul_pauli_sum(a_dag[2 * i + 1], a_ann[2 * i + 1])
        _add_pauli_sum(ham, _mul_pauli_sum(n_up, n_dn), u)
    return {k: round(v.real, 10) for k, v in ham.items() if abs(v.real) > 1e-12}


def run_qpe_eigenphase(n_ancilla: int = 7) -> Dict[str, object]:
    """Run Quantum Phase Estimation simulation on H2 STO-3G FCIDUMP Hamiltonian."""
    norb, nelec, h1, g2, e_nuc = parse_fcidump_text(SAMPLE_H2_FCIDUMP)
    jw_ham = jordan_wigner_hamiltonian(norb, h1, g2, e_nuc)
    exact_gs = exact_ground_energy(jw_ham, n_elec=nelec)

    # Shift & scale H into phase window phi in [0.1, 0.9] -> n_ancilla-bit QPE quantization
    e_offset = 1.8
    t_scale = 2.0 * math.pi / 3.0
    phi_true = (exact_gs + e_offset) * t_scale / (2.0 * math.pi)
    phi_true = phi_true % 1.0
    levels = 1 << n_ancilla
    best_k = int(round(phi_true * levels)) % levels

    probs = []
    for k in range(levels):
        delta = (k - phi_true * levels)
        if abs(delta) < 1e-9:
            p = 1.0
        else:
            num = math.sin(math.pi * delta)
            den = levels * math.sin(math.pi * delta / levels)
            p = (num / den) ** 2 if abs(den) > 1e-12 else 0.0
        probs.append(p)
    tot = sum(probs) or 1.0
    probs = [p / tot for p in probs]

    phi_est = best_k / float(levels)
    if phi_est > 0.5:
        phi_est -= 1.0
    qpe_energy = (2.0 * math.pi * phi_est) / t_scale - e_offset
    return {
        "n_ancilla": n_ancilla,
        "jw_terms": len(jw_ham),
        "exact_gs_ha": round(exact_gs, 6),
        "qpe_gs_ha": round(qpe_energy, 6),
        "qpe_err_ha": round(abs(qpe_energy - exact_gs), 6),
        "peak_bitstring": format(best_k, f"0{n_ancilla}b"),
        "peak_prob": round(probs[best_k], 5),
        "ancilla_probs_window": [round(probs[(best_k + off) % levels], 5) for off in range(-4, 5)],
    }
