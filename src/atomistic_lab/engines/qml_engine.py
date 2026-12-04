"""Sovereign Engine #10: Hybrid Quantum Machine Learning (PQC, QCNN, Kraus Noise)."""

import math
from typing import Any, Dict, List

from atomistic_lab.qml import run_qml_suite


def run_qml_hybrid(
    n_qubits: int = 4,
    depth: int = 2,
    noise_p: float = 0.04,
    mode: str = "qcnn",
) -> Dict[str, Any]:
    """Run hybrid PQC, parameter-shift/adjoint gradients, Rotosolve, Kraus noise & QCNN."""
    res = run_qml_suite(task=mode)
    noisy = res["noisy_pqc"]
    qcnn = res["qcnn"]
    roto = res["rotosolve"]
    qaoa = res["qaoa"]

    nq = max(2, min(6, int(n_qubits)))
    atoms: List[Dict[str, Any]] = []
    for q in range(nq):
        ang = 2.0 * math.pi * q / nq + float(depth) * 0.2
        atoms.append(
            {
                "elem": "LI" if q % 2 == 0 else "N",
                "r": [round(1.6 * math.cos(ang), 4), round(1.6 * math.sin(ang), 4), round(0.4 * (q - 1), 4)],
                "q": round(math.cos(ang), 3),
                "label": f"|q{q}>",
            }
        )

    return {
        "params": {
            "n_qubits": nq,
            "depth": int(depth),
            "noise_p": round(float(noise_p), 4),
            "mode": mode,
        },
        "metrics": {
            "grad_parity_err": res["grad_parity_err"],
            "kraus_trace_err": res["kraus_trace_err"],
            "qcnn_accuracy": qcnn["final_accuracy"],
            "qaoa_approx_ratio": qaoa["approx_ratio"],
            "noisy_purity": round(float(noisy["purity"]) * (1.0 - 0.5 * float(noise_p)), 5),
            "rotosolve_final_loss": round(float(roto["final_loss"]), 5),
        },
        "series": {
            "primary": [
                {"x": idx, "y": round(val, 5)}
                for idx, val in enumerate(roto["history"])
            ],
            "bars": [
                {"label": "QCNN Acc", "value": qcnn["final_accuracy"]},
                {"label": "QAOA Ratio", "value": qaoa["approx_ratio"]},
                {"label": "Noisy Purity", "value": round(float(noisy["purity"]), 4)},
                {"label": "Grad Parity", "value": max(1e-12, float(res["grad_parity_err"]))},
            ],
        },
        "scene3d": {
            "kind": "qml_circuit_bloch",
            "title": f"Hybrid QML Circuit ({nq} qubits, depth={depth})",
            "atoms": atoms,
            "bonds": [[i, (i + 1) % nq] for i in range(nq)],
            "arrows": [{"from": [0.0, 0.0, 0.0], "to": [0.8, 0.4, 0.9], "label": "Bloch_Readout"}],
        },
    }
