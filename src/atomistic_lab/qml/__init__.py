"""Sovereign Hybrid Quantum Machine Learning suite (PQC, Adjoint, Rotosolve, Kraus Noise, QCNN)."""

import math
from typing import Any, Dict

from atomistic_lab.qml.circuits import NoisyQuantumSimulator, ParameterizedCircuit, QuantumCircuit
from atomistic_lab.qml.differentiators import (
    AdjointDifferentiator,
    FiniteDifferenceDifferentiator,
    ParameterShiftDifferentiator,
    diagnose_barren_plateau,
)
from atomistic_lab.qml.layers import ControlledPQCLayer, NoisyPQCLayer, PQCLayer, QAOAMaxCut, QCNNModel
from atomistic_lab.qml.optimizers import RotosolveOptimizer, SPSAOptimizer

__all__ = [
    "QuantumCircuit",
    "ParameterizedCircuit",
    "NoisyQuantumSimulator",
    "ParameterShiftDifferentiator",
    "AdjointDifferentiator",
    "FiniteDifferenceDifferentiator",
    "diagnose_barren_plateau",
    "RotosolveOptimizer",
    "SPSAOptimizer",
    "PQCLayer",
    "ControlledPQCLayer",
    "NoisyPQCLayer",
    "QCNNModel",
    "QAOAMaxCut",
    "run_qml_suite",
]


def run_qml_suite(task: str = "all") -> Dict[str, Any]:
    """Run deterministic QML benchmarks validating gradients, noise channels, QCNN, and optimizers."""

    def _build_pqc(c: QuantumCircuit, th) -> None:
        c.ry(0, th[0], param_idx=0)
        c.rx(1, th[1], param_idx=1)
        c.cnot(0, 1)
        c.rz(1, th[2], param_idx=2)

    pqc = ParameterizedCircuit(2, 3, _build_pqc)
    layer = PQCLayer(pqc, observable="ZZ", theta_init=[0.8, -0.5, 0.6])
    g_shift = layer.gradients(method="parameter_shift")
    g_adj = layer.gradients(method="adjoint")
    grad_parity_err = max(abs(a - b) for a, b in zip(g_shift, g_adj))

    roto = RotosolveOptimizer().minimize(lambda th: pqc.expectation(th, "ZZ"), [0.9, -0.7, 0.4], cycles=2)
    spsa = SPSAOptimizer().minimize(lambda th: pqc.expectation(th, "ZZ"), [0.9, -0.7, 0.4], steps=20)
    noisy = NoisyPQCLayer(pqc, noise_p=0.06, gamma_amp=0.03).evaluate([0.4, 0.5, -0.3], "ZZ")
    kraus_trace_err = abs(noisy["trace"] - 1.0)
    qcnn = QCNNModel().fit_and_eval(steps=16, lr=0.25)
    qaoa = QAOAMaxCut(p_layers=2).solve()
    plateau = diagnose_barren_plateau(n_qubits_list=(2, 3, 4), depth=3, n_samples=8)

    torch_verified = False
    try:
        import torch  # type: ignore

        mod = layer.to_torch_layer()
        val = mod(0.0)
        val.backward()
        torch_verified = bool(mod.theta.grad is not None and math.isfinite(float(val.detach())))
    except ImportError:
        pass

    passed = (
        grad_parity_err < 1e-10
        and kraus_trace_err < 1e-11
        and roto["improved"]
        and qcnn["final_accuracy"] >= 0.85
        and qaoa["approx_ratio"] >= 0.85
    )

    out: Dict[str, Any] = {
        "schema": "aql-qml/1",
        "task": task,
        "passed": passed,
        "grad_parity_err": grad_parity_err,
        "kraus_trace_err": kraus_trace_err,
        "torch_autograd_verified": torch_verified,
        "rotosolve": roto,
        "spsa": {"initial_loss": spsa["initial_loss"], "final_loss": spsa["final_loss"]},
        "noisy_pqc": noisy,
        "qcnn": qcnn,
        "qaoa": qaoa,
        "barren_plateau": plateau,
    }
    return out
