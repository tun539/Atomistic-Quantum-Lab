"""Canonical quantum algorithms: CHSH Bell game, Grover search, Shor order-finding, Ising Trotter."""

import math
from typing import Any, Dict, List

from atomistic_lab.qml.circuits import QuantumCircuit


def chsh_bell_game() -> Dict[str, Any]:
    """Compute exact CHSH Bell nonlocality win probability vs 75% classical bound."""
    bell = QuantumCircuit(2).h(0).cnot(0, 1)
    # Alice measurements A0=Z, A1=X; Bob B0=(Z+X)/sqrt(2), B1=(Z-X)/sqrt(2)
    s_inv = 1.0 / math.sqrt(2.0)
    a0_b0 = s_inv * (bell.expectation("ZZ") + bell.expectation("ZX"))
    a0_b1 = s_inv * (bell.expectation("ZZ") - bell.expectation("ZX"))
    a1_b0 = s_inv * (bell.expectation("XZ") + bell.expectation("XX"))
    a1_b1 = s_inv * (bell.expectation("XZ") - bell.expectation("XX"))
    chsh_s = abs(a0_b0 + a0_b1 + a1_b0 - a1_b1)
    win_prob = 0.5 + chsh_s / 8.0
    return {
        "classical_bound": 0.75,
        "quantum_win_prob": round(win_prob, 6),
        "chsh_s": round(chsh_s, 6),
        "tsirelson_bound": round(2.0 * math.sqrt(2.0), 6),
        "violates_bell": chsh_s > 2.0,
    }


def grover_search(n_qubits: int = 4, target: int = 11) -> Dict[str, Any]:
    """Exact statevector Grover amplitude amplification finding marked bitstring."""
    dim = 1 << n_qubits
    t_idx = int(target) % dim
    st = [1.0 / math.sqrt(dim) + 0j] * dim
    opt_iters = max(1, int(round((math.pi / 4.0) * math.sqrt(dim))))
    trace: List[float] = []
    for _ in range(opt_iters):
        st[t_idx] = -st[t_idx]
        mean = sum(st) / dim
        st = [2.0 * mean - a for a in st]
        p_target = (st[t_idx].real ** 2) + (st[t_idx].imag ** 2)
        trace.append(round(p_target, 5))
    return {
        "n_qubits": n_qubits,
        "target_index": t_idx,
        "target_bitstring": format(t_idx, f"0{n_qubits}b"),
        "optimal_iters": opt_iters,
        "target_prob": trace[-1],
        "prob_trace": trace,
    }


def quantum_order_finding(a: int = 7, n_mod: int = 15, n_ancilla: int = 4) -> Dict[str, Any]:
    """Simulate QPE period finding for modular exponentiation f(x) = a^x mod N -> factors."""
    period = 1
    cur = a % n_mod
    while cur != 1 and period <= n_mod:
        cur = (cur * a) % n_mod
        period += 1

    levels = 1 << n_ancilla
    # Construct uniform QPE peak distribution on multiples k/period in 0..levels-1
    peaks = sorted({int(round(j * levels / period)) % levels for j in range(period)})
    probs = [1.0 / len(peaks) if idx in peaks else 0.0 for idx in range(levels)]

    half = pow(a, period // 2, n_mod)
    f1 = math.gcd(half - 1, n_mod)
    f2 = math.gcd(half + 1, n_mod)
    factors = sorted(f for f in (f1, f2) if 1 < f < n_mod)
    return {
        "a": a,
        "n_mod": n_mod,
        "period": period,
        "factors": factors,
        "qpe_peaks": peaks,
        "ancilla_probs": [round(p, 5) for p in probs],
        "factored": len(factors) >= 2 and factors[0] * factors[1] == n_mod,
    }


def ising_trotter_dynamics(
    n_spins: int = 4,
    j_coupling: float = 1.0,
    h_field: float = 0.8,
    dt: float = 0.12,
    steps: int = 10,
) -> Dict[str, Any]:
    """Trotterized 1D transverse-field Ising spin-chain magnetization trajectory."""
    dim = 1 << n_spins
    st = [0j] * dim
    st[0] = 1.0 + 0j
    z0_obs = "Z" + "I" * (n_spins - 1)
    times: List[float] = []
    mag_z0: List[float] = []
    c = QuantumCircuit(n_spins)

    for s in range(steps + 1):
        times.append(round(s * dt, 3))
        mag_z0.append(round(c.expectation(z0_obs, initial_state=st), 5))
        if s < steps:
            step_c = QuantumCircuit(n_spins)
            for q in range(n_spins - 1):
                step_c.rzz(q, q + 1, 2.0 * j_coupling * dt)
            for q in range(n_spins):
                step_c.rx(q, 2.0 * h_field * dt)
            st = step_c.statevector(initial_state=st)

    return {
        "n_spins": n_spins,
        "times": times,
        "magnetization_z0": mag_z0,
        "final_z0": mag_z0[-1],
    }
