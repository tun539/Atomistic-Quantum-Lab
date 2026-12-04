"""Pure-Python statevector and Kraus density-matrix quantum circuit simulators."""

import cmath
import math
import random
from typing import Callable, Dict, List, Optional, Sequence, Tuple, Union

_SQRT2_INV = 1.0 / math.sqrt(2.0)


def _apply_1q_state(
    state: List[complex],
    n_qubits: int,
    q: int,
    u00: complex,
    u01: complex,
    u10: complex,
    u11: complex,
) -> None:
    bit = 1 << (n_qubits - 1 - q)
    dim = len(state)
    for base in range(0, dim, bit << 1):
        for off in range(bit):
            i0 = base + off
            i1 = i0 + bit
            a0 = state[i0]
            a1 = state[i1]
            state[i0] = u00 * a0 + u01 * a1
            state[i1] = u10 * a0 + u11 * a1


def _rot_matrix(axis: str, theta: float) -> Tuple[complex, complex, complex, complex]:
    c = math.cos(0.5 * theta)
    s = math.sin(0.5 * theta)
    if axis == "x":
        return (complex(c, 0.0), complex(0.0, -s), complex(0.0, -s), complex(c, 0.0))
    if axis == "y":
        return (complex(c, 0.0), complex(-s, 0.0), complex(s, 0.0), complex(c, 0.0))
    if axis == "z":
        return (cmath.exp(complex(0.0, -0.5 * theta)), 0j, 0j, cmath.exp(complex(0.0, 0.5 * theta)))
    raise ValueError(f"Unknown rotation axis: {axis}")


def _pauli_expectation_state(state: Sequence[complex], n_qubits: int, pauli: str) -> float:
    if len(pauli) != n_qubits:
        raise ValueError(f"Pauli string '{pauli}' length must match n_qubits={n_qubits}")
    z_mask = 0
    x_mask = 0
    n_y = 0
    y_mask = 0
    for idx, ch in enumerate(pauli.upper()):
        bit = 1 << (n_qubits - 1 - idx)
        if ch == "Z":
            z_mask |= bit
        elif ch == "X":
            x_mask |= bit
        elif ch == "Y":
            x_mask |= bit
            z_mask |= bit
            y_mask |= bit
            n_y += 1
        elif ch != "I":
            raise ValueError(f"Invalid Pauli char '{ch}' in '{pauli}'")

    acc = 0j
    i_pow = 1j ** (n_y % 4)
    for ket, amp in enumerate(state):
        if amp == 0j:
            continue
        bra = ket ^ x_mask
        neg = bin(ket & z_mask).count("1") & 1
        sgn = -1.0 if neg else 1.0
        acc += state[bra].conjugate() * amp * sgn
    return (acc * i_pow).real if n_y == 0 else _pauli_y_exact(state, x_mask, z_mask, y_mask)


def _pauli_y_exact(state: Sequence[complex], x_mask: int, z_mask: int, y_mask: int) -> float:
    acc = 0j
    for ket, amp in enumerate(state):
        if amp == 0j:
            continue
        bra = ket ^ x_mask
        phase = 1j ** (bin(y_mask).count("1"))
        if bin(ket & z_mask).count("1") & 1:
            phase = -phase
        acc += state[bra].conjugate() * amp * phase
    return acc.real


class QuantumCircuit:
    """Exact pure-Python 2^n statevector simulator supporting common Clifford + PQC gates."""

    def __init__(self, n_qubits: int) -> None:
        if n_qubits < 1 or n_qubits > 10:
            raise ValueError("n_qubits must be between 1 and 10 for fast interactive simulation")
        self.n_qubits = int(n_qubits)
        self.ops: List[Tuple[str, Tuple[int, ...], float, int]] = []

    def clone(self) -> "QuantumCircuit":
        c = QuantumCircuit(self.n_qubits)
        c.ops = list(self.ops)
        return c

    def h(self, q: int) -> "QuantumCircuit":
        self.ops.append(("h", (q,), 0.0, -1))
        return self

    def x(self, q: int) -> "QuantumCircuit":
        self.ops.append(("x", (q,), 0.0, -1))
        return self

    def y(self, q: int) -> "QuantumCircuit":
        self.ops.append(("y", (q,), 0.0, -1))
        return self

    def z(self, q: int) -> "QuantumCircuit":
        self.ops.append(("z", (q,), 0.0, -1))
        return self

    def s(self, q: int) -> "QuantumCircuit":
        self.ops.append(("s", (q,), 0.0, -1))
        return self

    def t(self, q: int) -> "QuantumCircuit":
        self.ops.append(("t", (q,), 0.0, -1))
        return self

    def rx(self, q: int, theta: float, param_idx: int = -1) -> "QuantumCircuit":
        self.ops.append(("rx", (q,), float(theta), param_idx))
        return self

    def ry(self, q: int, theta: float, param_idx: int = -1) -> "QuantumCircuit":
        self.ops.append(("ry", (q,), float(theta), param_idx))
        return self

    def rz(self, q: int, theta: float, param_idx: int = -1) -> "QuantumCircuit":
        self.ops.append(("rz", (q,), float(theta), param_idx))
        return self

    def cnot(self, control: int, target: int) -> "QuantumCircuit":
        self.ops.append(("cnot", (control, target), 0.0, -1))
        return self

    def cz(self, control: int, target: int) -> "QuantumCircuit":
        self.ops.append(("cz", (control, target), 0.0, -1))
        return self

    def swap(self, q1: int, q2: int) -> "QuantumCircuit":
        self.ops.append(("swap", (q1, q2), 0.0, -1))
        return self

    def rzz(self, q1: int, q2: int, theta: float, param_idx: int = -1) -> "QuantumCircuit":
        self.ops.append(("rzz", (q1, q2), float(theta), param_idx))
        return self

    def crx(self, control: int, target: int, theta: float) -> "QuantumCircuit":
        self.ops.append(("crx", (control, target), float(theta), -1))
        return self

    def toffoli(self, c1: int, c2: int, target: int) -> "QuantumCircuit":
        self.ops.append(("toffoli", (c1, c2, target), 0.0, -1))
        return self

    def apply_op(
        self, state: List[complex], op: Tuple[str, Tuple[int, ...], float, int], inv: bool = False
    ) -> None:
        name, qubits, theta, _ = op
        ang = -theta if inv else theta
        n = self.n_qubits
        if name == "h":
            _apply_1q_state(state, n, qubits[0], _SQRT2_INV, _SQRT2_INV, _SQRT2_INV, -_SQRT2_INV)
        elif name == "x":
            _apply_1q_state(state, n, qubits[0], 0j, 1 + 0j, 1 + 0j, 0j)
        elif name == "y":
            _apply_1q_state(state, n, qubits[0], 0j, -1j, 1j, 0j)
        elif name == "z":
            _apply_1q_state(state, n, qubits[0], 1 + 0j, 0j, 0j, -1 + 0j)
        elif name == "s":
            p = -1j if inv else 1j
            _apply_1q_state(state, n, qubits[0], 1 + 0j, 0j, 0j, p)
        elif name == "t":
            p = cmath.exp(complex(0.0, (-0.25 if inv else 0.25) * math.pi))
            _apply_1q_state(state, n, qubits[0], 1 + 0j, 0j, 0j, p)
        elif name in ("rx", "ry", "rz"):
            u00, u01, u10, u11 = _rot_matrix(name[1], ang)
            _apply_1q_state(state, n, qubits[0], u00, u01, u10, u11)
        elif name == "cnot":
            cb = 1 << (n - 1 - qubits[0])
            tb = 1 << (n - 1 - qubits[1])
            for idx in range(len(state)):
                if (idx & cb) and not (idx & tb):
                    j = idx | tb
                    state[idx], state[j] = state[j], state[idx]
        elif name == "cz":
            cb = 1 << (n - 1 - qubits[0])
            tb = 1 << (n - 1 - qubits[1])
            for idx in range(len(state)):
                if (idx & cb) and (idx & tb):
                    state[idx] = -state[idx]
        elif name == "swap":
            b1 = 1 << (n - 1 - qubits[0])
            b2 = 1 << (n - 1 - qubits[1])
            for idx in range(len(state)):
                if (idx & b1) and not (idx & b2):
                    j = (idx ^ b1) | b2
                    state[idx], state[j] = state[j], state[idx]
        elif name == "rzz":
            b1 = 1 << (n - 1 - qubits[0])
            b2 = 1 << (n - 1 - qubits[1])
            ep = cmath.exp(complex(0.0, -0.5 * ang))
            em = cmath.exp(complex(0.0, 0.5 * ang))
            for idx in range(len(state)):
                same = bool(idx & b1) == bool(idx & b2)
                state[idx] *= ep if same else em
        elif name == "crx":
            cb = 1 << (n - 1 - qubits[0])
            tb = 1 << (n - 1 - qubits[1])
            u00, u01, u10, u11 = _rot_matrix("x", ang)
            for idx in range(len(state)):
                if (idx & cb) and not (idx & tb):
                    j = idx | tb
                    a0, a1 = state[idx], state[j]
                    state[idx] = u00 * a0 + u01 * a1
                    state[j] = u10 * a0 + u11 * a1
        elif name == "toffoli":
            c1 = 1 << (n - 1 - qubits[0])
            c2 = 1 << (n - 1 - qubits[1])
            tb = 1 << (n - 1 - qubits[2])
            for idx in range(len(state)):
                if (idx & c1) and (idx & c2) and not (idx & tb):
                    j = idx | tb
                    state[idx], state[j] = state[j], state[idx]
        else:
            raise ValueError(f"Unsupported gate: {name}")

    def statevector(self, initial_state: Optional[Sequence[complex]] = None) -> List[complex]:
        dim = 1 << self.n_qubits
        if initial_state is None:
            st = [0j] * dim
            st[0] = 1.0 + 0j
        else:
            st = [complex(v) for v in initial_state]
            if len(st) != dim:
                raise ValueError(f"Expected statevector of len {dim}, got {len(st)}")
        for op in self.ops:
            self.apply_op(st, op, inv=False)
        return st

    def probabilities(self, initial_state: Optional[Sequence[complex]] = None) -> List[float]:
        st = self.statevector(initial_state=initial_state)
        return [a.real * a.real + a.imag * a.imag for a in st]

    def expectation(
        self,
        pauli_or_ham: Union[str, Dict[str, float]],
        initial_state: Optional[Sequence[complex]] = None,
    ) -> float:
        st = self.statevector(initial_state=initial_state)
        if isinstance(pauli_or_ham, str):
            return _pauli_expectation_state(st, self.n_qubits, pauli_or_ham)
        total = 0.0
        for pstr, coeff in pauli_or_ham.items():
            if pstr == "I" * self.n_qubits:
                total += float(coeff)
            else:
                total += float(coeff) * _pauli_expectation_state(st, self.n_qubits, pstr)
        return total

    def sample_bitstrings(
        self,
        shots: int = 256,
        seed: int = 42,
        initial_state: Optional[Sequence[complex]] = None,
    ) -> Dict[str, int]:
        probs = self.probabilities(initial_state=initial_state)
        rng = random.Random(seed)
        cdf: List[float] = []
        acc = 0.0
        for p in probs:
            acc += p
            cdf.append(acc)
        counts: Dict[str, int] = {}
        for _ in range(shots):
            r = rng.random() * acc
            chosen = len(cdf) - 1
            for idx, bound in enumerate(cdf):
                if r <= bound:
                    chosen = idx
                    break
            key = format(chosen, f"0{self.n_qubits}b")
            counts[key] = counts.get(key, 0) + 1
        return counts


class ParameterizedCircuit:
    """Parameterized circuit ansatz factory binding real parameters to indexed quantum ops."""

    def __init__(
        self, n_qubits: int, n_params: int, builder: Callable[[QuantumCircuit, Sequence[float]], None]
    ) -> None:
        self.n_qubits = int(n_qubits)
        self.n_params = int(n_params)
        self.builder = builder

    def bind(self, theta: Sequence[float]) -> QuantumCircuit:
        if len(theta) != self.n_params:
            raise ValueError(f"Expected {self.n_params} parameters, got {len(theta)}")
        circ = QuantumCircuit(self.n_qubits)
        self.builder(circ, theta)
        return circ

    def expectation(
        self,
        theta: Sequence[float],
        observable: Union[str, Dict[str, float]],
        initial_state: Optional[Sequence[complex]] = None,
    ) -> float:
        return self.bind(theta).expectation(observable, initial_state=initial_state)


class NoisyQuantumSimulator:
    """Exact density-matrix quantum simulator with depolarizing, damping & bit-flip Kraus channels."""

    def __init__(self, n_qubits: int) -> None:
        if n_qubits < 1 or n_qubits > 5:
            raise ValueError("Density-matrix simulator supports 1..5 qubits (up to 32x32 rho)")
        self.n_qubits = int(n_qubits)
        self.dim = 1 << self.n_qubits
        self.rho: List[List[complex]] = [[0j] * self.dim for _ in range(self.dim)]
        self.rho[0][0] = 1.0 + 0j

    def _apply_1q_kraus(self, q: int, kraus_ops: Sequence[Tuple[complex, complex, complex, complex]]) -> None:
        bit = 1 << (self.n_qubits - 1 - q)
        d = self.dim
        next_rho = [[0j] * d for _ in range(d)]
        for k00, k01, k10, k11 in kraus_ops:
            # Left multiply: tmp = K * rho
            tmp = [[0j] * d for _ in range(d)]
            for r in range(d):
                r_is1 = bool(r & bit)
                r_pair = r ^ bit
                r0 = r_pair if r_is1 else r
                r1 = r if r_is1 else r_pair
                a0, a1 = (k10, k11) if r_is1 else (k00, k01)
                for c in range(d):
                    tmp[r][c] = a0 * self.rho[r0][c] + a1 * self.rho[r1][c]
            # Right multiply: next_rho += tmp * K^\dagger
            for r in range(d):
                for c in range(d):
                    c_is1 = bool(c & bit)
                    c_pair = c ^ bit
                    c0 = c_pair if c_is1 else c
                    c1 = c if c_is1 else c_pair
                    b0, b1 = (
                        (k10.conjugate(), k11.conjugate())
                        if c_is1
                        else (k00.conjugate(), k01.conjugate())
                    )
                    next_rho[r][c] += tmp[r][c0] * b0 + tmp[r][c1] * b1
        self.rho = next_rho

    def _apply_unitary_vec(self, vec_fn: Callable[[List[complex]], None]) -> None:
        d = self.dim
        cols = []
        for c in range(d):
            col = [self.rho[r][c] for r in range(d)]
            vec_fn(col)
            cols.append(col)
        rho_left = [[cols[c][r] for c in range(d)] for r in range(d)]
        # Right multiply by U^\dagger => apply U to conjugate rows
        out = [[0j] * d for _ in range(d)]
        for r in range(d):
            row_conj = [rho_left[r][c].conjugate() for c in range(d)]
            vec_fn(row_conj)
            for c in range(d):
                out[r][c] = row_conj[c].conjugate()
        self.rho = out

    def run_circuit(self, circ: QuantumCircuit) -> "NoisyQuantumSimulator":
        if circ.n_qubits != self.n_qubits:
            raise ValueError("Circuit qubit count mismatch")
        for op in circ.ops:
            self._apply_unitary_vec(lambda st, _op=op: circ.apply_op(st, _op, inv=False))
        return self

    def depolarizing(self, q: int, p: float) -> "NoisyQuantumSimulator":
        p = max(0.0, min(1.0, float(p)))
        s0 = math.sqrt(max(0.0, 1.0 - p))
        sp = math.sqrt(p / 3.0)
        ops = [
            (complex(s0), 0j, 0j, complex(s0)),
            (0j, complex(sp), complex(sp), 0j),
            (0j, complex(0.0, -sp), complex(0.0, sp), 0j),
            (complex(sp), 0j, 0j, complex(-sp)),
        ]
        self._apply_1q_kraus(q, ops)
        return self

    def amplitude_damping(self, q: int, gamma: float) -> "NoisyQuantumSimulator":
        g = max(0.0, min(1.0, float(gamma)))
        ops = [
            (1 + 0j, 0j, 0j, complex(math.sqrt(1.0 - g))),
            (0j, complex(math.sqrt(g)), 0j, 0j),
        ]
        self._apply_1q_kraus(q, ops)
        return self

    def phase_damping(self, q: int, lam: float) -> "NoisyQuantumSimulator":
        lam = max(0.0, min(1.0, float(lam)))
        ops = [
            (1 + 0j, 0j, 0j, complex(math.sqrt(1.0 - lam))),
            (0j, 0j, 0j, complex(math.sqrt(lam))),
        ]
        self._apply_1q_kraus(q, ops)
        return self

    def bit_flip(self, q: int, p: float) -> "NoisyQuantumSimulator":
        p = max(0.0, min(1.0, float(p)))
        s0, s1 = math.sqrt(1.0 - p), math.sqrt(p)
        self._apply_1q_kraus(q, [(complex(s0), 0j, 0j, complex(s0)), (0j, complex(s1), complex(s1), 0j)])
        return self

    def trace(self) -> float:
        return sum(self.rho[i][i].real for i in range(self.dim))

    def purity(self) -> float:
        acc = 0.0
        for i in range(self.dim):
            for j in range(self.dim):
                acc += (self.rho[i][j] * self.rho[j][i]).real
        return acc

    def expectation(self, pauli: str) -> float:
        if len(pauli) != self.n_qubits:
            raise ValueError("Pauli length mismatch")
        acc = 0j
        for i in range(self.dim):
            for j in range(self.dim):
                val = 0j
                bra, coeff = _pauli_action(j, self.n_qubits, pauli)
                if bra == i:
                    val = coeff
                acc += self.rho[j][i] * val
        return acc.real

    def fidelity(self, pure_state: Sequence[complex]) -> float:
        acc = 0j
        for i in range(self.dim):
            ci = pure_state[i].conjugate()
            for j in range(self.dim):
                acc += ci * self.rho[i][j] * pure_state[j]
        return max(0.0, min(1.0, acc.real))


def _pauli_action(ket: int, n_qubits: int, pauli: str) -> Tuple[int, complex]:
    bra = ket
    coeff = 1.0 + 0j
    for idx, ch in enumerate(pauli.upper()):
        bit = 1 << (n_qubits - 1 - idx)
        is1 = bool(ket & bit)
        if ch == "X":
            bra ^= bit
        elif ch == "Y":
            bra ^= bit
            coeff *= -1j if is1 else 1j
        elif ch == "Z" and is1:
            coeff = -coeff
    return bra, coeff
