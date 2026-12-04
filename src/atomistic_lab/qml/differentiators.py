"""Exact quantum circuit differentiators: Parameter-Shift, Adjoint, Finite-Diff & Barren Plateaus."""

import math
import random
from typing import Dict, List, Optional, Sequence, Union

from atomistic_lab.qml.circuits import ParameterizedCircuit, QuantumCircuit, _apply_1q_state


class ParameterShiftDifferentiator:
    """Exact analytic gradients via the two-shift parameter-shift rule."""

    def __init__(self, shift: float = 0.5 * math.pi) -> None:
        self.shift = float(shift)
        self.scale = 1.0 / (2.0 * math.sin(self.shift))

    def differentiate(
        self,
        pqc: ParameterizedCircuit,
        theta: Sequence[float],
        observable: Union[str, Dict[str, float]],
        initial_state: Optional[Sequence[complex]] = None,
    ) -> List[float]:
        grads: List[float] = []
        base = list(theta)
        for idx in range(len(base)):
            tp = list(base)
            tm = list(base)
            tp[idx] += self.shift
            tm[idx] -= self.shift
            fp = pqc.expectation(tp, observable, initial_state=initial_state)
            fm = pqc.expectation(tm, observable, initial_state=initial_state)
            grads.append((fp - fm) * self.scale)
        return grads


class FiniteDifferenceDifferentiator:
    """Central finite-difference baseline differentiator."""

    def __init__(self, eps: float = 1e-5) -> None:
        self.eps = float(eps)

    def differentiate(
        self,
        pqc: ParameterizedCircuit,
        theta: Sequence[float],
        observable: Union[str, Dict[str, float]],
        initial_state: Optional[Sequence[complex]] = None,
    ) -> List[float]:
        grads: List[float] = []
        base = list(theta)
        for idx in range(len(base)):
            tp = list(base)
            tm = list(base)
            tp[idx] += self.eps
            tm[idx] -= self.eps
            fp = pqc.expectation(tp, observable, initial_state=initial_state)
            fm = pqc.expectation(tm, observable, initial_state=initial_state)
            grads.append((fp - fm) / (2.0 * self.eps))
        return grads


def _apply_observable(
    state: Sequence[complex], n_qubits: int, observable: Union[str, Dict[str, float]]
) -> List[complex]:
    terms: Dict[str, float] = {observable: 1.0} if isinstance(observable, str) else observable
    out = [0j] * len(state)
    for pstr, coeff in terms.items():
        w = float(coeff)
        for ket, amp in enumerate(state):
            if amp == 0j:
                continue
            bra = ket
            ph = 1.0 + 0j
            for q_idx, ch in enumerate(pstr.upper()):
                bit = 1 << (n_qubits - 1 - q_idx)
                is1 = bool(ket & bit)
                if ch == "X":
                    bra ^= bit
                elif ch == "Y":
                    bra ^= bit
                    ph *= -1j if is1 else 1j
                elif ch == "Z" and is1:
                    ph = -ph
            out[bra] += w * ph * amp
    return out


class AdjointDifferentiator:
    """O(depth * 2^n) exact reverse-mode statevector adjoint differentiator."""

    def differentiate(
        self,
        pqc: ParameterizedCircuit,
        theta: Sequence[float],
        observable: Union[str, Dict[str, float]],
        initial_state: Optional[Sequence[complex]] = None,
    ) -> List[float]:
        circ = pqc.bind(theta)
        phi = circ.statevector(initial_state=initial_state)
        lam = _apply_observable(phi, circ.n_qubits, observable)
        grads = [0.0] * len(theta)

        for op in reversed(circ.ops):
            name, qubits, _ang, p_idx = op
            if p_idx >= 0:
                if name == "rx":
                    tmp = list(phi)
                    _apply_1q_state(tmp, circ.n_qubits, qubits[0], 0j, 1 + 0j, 1 + 0j, 0j)
                    ov = sum(a.conjugate() * b for a, b in zip(lam, tmp))
                    grads[p_idx] += ov.imag
                elif name == "ry":
                    tmp = list(phi)
                    _apply_1q_state(tmp, circ.n_qubits, qubits[0], 0j, -1j, 1j, 0j)
                    ov = sum(a.conjugate() * b for a, b in zip(lam, tmp))
                    grads[p_idx] += ov.imag
                elif name == "rz":
                    tmp = list(phi)
                    _apply_1q_state(tmp, circ.n_qubits, qubits[0], 1 + 0j, 0j, 0j, -1 + 0j)
                    ov = sum(a.conjugate() * b for a, b in zip(lam, tmp))
                    grads[p_idx] += ov.imag
                elif name == "rzz":
                    b1 = 1 << (circ.n_qubits - 1 - qubits[0])
                    b2 = 1 << (circ.n_qubits - 1 - qubits[1])
                    ov = 0j
                    for idx, (al, ap) in enumerate(zip(lam, phi)):
                        sgn = 1.0 if (bool(idx & b1) == bool(idx & b2)) else -1.0
                        ov += al.conjugate() * (sgn * ap)
                    grads[p_idx] += ov.imag
            circ.apply_op(phi, op, inv=True)
            circ.apply_op(lam, op, inv=True)
        return grads


def diagnose_barren_plateau(
    n_qubits_list: Sequence[int] = (2, 3, 4, 5),
    depth: int = 3,
    n_samples: int = 12,
    seed: int = 42,
) -> Dict[str, object]:
    """Compare global deep-ansatz gradient variance vs shallow local-cost variance across qubit counts."""
    rng = random.Random(seed)
    diff = AdjointDifferentiator()
    global_vars: List[float] = []
    local_vars: List[float] = []

    for n_q in n_qubits_list:
        n_params_g = n_q * depth
        n_params_l = n_q

        def _global_builder(c: QuantumCircuit, th: Sequence[float], _nq=n_q, _d=depth) -> None:
            k = 0
            for _ in range(_d):
                for q in range(_nq):
                    c.ry(q, th[k], param_idx=k)
                    k += 1
                for q in range(_nq - 1):
                    c.cnot(q, q + 1)

        def _local_builder(c: QuantumCircuit, th: Sequence[float], _nq=n_q) -> None:
            for q in range(_nq):
                c.ry(q, th[q], param_idx=q)

        pqc_g = ParameterizedCircuit(n_q, n_params_g, _global_builder)
        pqc_l = ParameterizedCircuit(n_q, n_params_l, _local_builder)
        obs_g = "Z" * n_q
        obs_l = "Z" + "I" * (n_q - 1)

        gs_g = [
            diff.differentiate(pqc_g, [rng.uniform(-math.pi, math.pi) for _ in range(n_params_g)], obs_g)[0]
            for _ in range(n_samples)
        ]
        gs_l = [
            diff.differentiate(pqc_l, [rng.uniform(-math.pi, math.pi) for _ in range(n_params_l)], obs_l)[0]
            for _ in range(n_samples)
        ]
        mg = sum(gs_g) / len(gs_g)
        ml = sum(gs_l) / len(gs_l)
        global_vars.append(round(sum((v - mg) ** 2 for v in gs_g) / len(gs_g), 6))
        local_vars.append(round(sum((v - ml) ** 2 for v in gs_l) / len(gs_l), 6))

    return {
        "n_qubits": list(n_qubits_list),
        "global_grad_variance": global_vars,
        "local_grad_variance": local_vars,
        "plateau_detected": bool(global_vars[-1] < local_vars[-1]),
    }
