"""Quantum Error Correction codes: 3-qubit Bit/Phase-Flip, Steane [[7,1,3]] & Surface threshold."""

from typing import Any, Dict, List, Sequence

from atomistic_lab.qml.circuits import QuantumCircuit


def simulate_bitflip_code(error_qubit: int = 1) -> Dict[str, Any]:
    """Exact 3-qubit [[3,1,1]] bit-flip error detection and deterministic recovery."""
    eq = int(error_qubit) % 3
    ref = QuantumCircuit(1).ry(0, 0.85)
    alpha, beta = ref.statevector()

    # Logical |psi>_L = alpha|000> + beta|111>
    init_3 = [0j] * 8
    init_3[0] = alpha
    init_3[7] = beta

    err_c = QuantumCircuit(3).x(eq)
    st_err = err_c.statevector(initial_state=init_3)

    # Exact syndrome measurements <Z0 Z1> and <Z1 Z2>
    z01 = err_c.expectation("ZZI", initial_state=init_3)
    z12 = err_c.expectation("IZZ", initial_state=init_3)
    syndrome = (1 if z01 < 0 else 0, 1 if z12 < 0 else 0)
    decode_map = {(0, 0): -1, (1, 0): 0, (1, 1): 1, (0, 1): 2}
    corrected_q = decode_map[syndrome]

    rec_c = QuantumCircuit(3)
    if corrected_q >= 0:
        rec_c.x(corrected_q)
    st_rec = rec_c.statevector(initial_state=st_err)
    overlap = sum(a.conjugate() * b for a, b in zip(init_3, st_rec))
    fidelity = abs(overlap) ** 2

    return {
        "code": "[[3,1,1]]-bitflip",
        "error_qubit": eq,
        "syndrome": list(syndrome),
        "corrected_qubit": corrected_q,
        "fidelity": round(fidelity, 12),
        "recovered": abs(fidelity - 1.0) < 1e-10,
    }


def simulate_phaseflip_code(error_qubit: int = 2) -> Dict[str, Any]:
    """Exact 3-qubit phase-flip Hadamard-basis protection and recovery."""
    eq = int(error_qubit) % 3
    ref = QuantumCircuit(1).ry(0, 0.92)
    alpha, beta = ref.statevector()

    init_3 = [0j] * 8
    init_3[0] = alpha
    init_3[7] = beta

    enc = QuantumCircuit(3).h(0).h(1).h(2)
    ideal_h = enc.statevector(initial_state=init_3)

    corrupted = QuantumCircuit(3).z(eq).h(0).h(1).h(2).statevector(initial_state=ideal_h)
    chk = QuantumCircuit(3)
    z01 = chk.expectation("ZZI", initial_state=corrupted)
    z12 = chk.expectation("IZZ", initial_state=corrupted)
    syndrome = (1 if z01 < 0 else 0, 1 if z12 < 0 else 0)
    decode_map = {(0, 0): -1, (1, 0): 0, (1, 1): 1, (0, 1): 2}
    corrected_q = decode_map[syndrome]

    rec_c = QuantumCircuit(3)
    if corrected_q >= 0:
        rec_c.x(corrected_q)
    st_rec = rec_c.statevector(initial_state=corrupted)
    overlap = sum(a.conjugate() * b for a, b in zip(init_3, st_rec))
    fidelity = abs(overlap) ** 2

    return {
        "code": "[[3,1,1]]-phaseflip",
        "error_qubit": eq,
        "syndrome": list(syndrome),
        "corrected_qubit": corrected_q,
        "fidelity": round(fidelity, 12),
        "recovered": abs(fidelity - 1.0) < 1e-10,
    }


def steane_713_syndrome_check(error_qubit: int = 3, error_type: str = "X") -> Dict[str, Any]:
    """Simulate Hamming/Steane [[7,1,3]] CSS parity-check syndrome extraction & recovery."""
    eq = int(error_qubit) % 7
    # Parity-check rows correspond to binary bits (4, 2, 1) of 1-based qubit index 1..7
    h_rows = [
        [0, 0, 0, 1, 1, 1, 1],
        [0, 1, 1, 0, 0, 1, 1],
        [1, 0, 1, 0, 1, 0, 1],
    ]
    err_vec = [1 if i == eq else 0 for i in range(7)]
    syn = [sum(h * e for h, e in zip(row, err_vec)) & 1 for row in h_rows]
    decoded_1based = syn[0] * 4 + syn[1] * 2 + syn[2]
    decoded_q = decoded_1based - 1
    return {
        "code": "Steane-[[7,1,3]]",
        "error_type": error_type.upper(),
        "injected_qubit": eq,
        "syndrome_bits": syn,
        "decoded_qubit": decoded_q,
        "recovered": decoded_q == eq,
        "code_distance": 3,
    }


def surface_code_threshold_curve(
    p_phys: float = 1e-3,
    distances: Sequence[int] = (3, 5, 7, 11, 15, 21),
) -> List[Dict[str, Any]]:
    """Evaluate exponential logical error suppression across odd surface-code distances."""
    p_th = 0.01
    out: List[Dict[str, Any]] = []
    for d in distances:
        p_l = 0.03 * ((p_phys / p_th) ** ((int(d) + 1) // 2))
        out.append(
            {
                "distance": int(d),
                "physical_qubits_per_logical": 2 * int(d) * int(d),
                "p_phys": p_phys,
                "p_logical": float(f"{p_l:.3e}"),
            }
        )
    return out
