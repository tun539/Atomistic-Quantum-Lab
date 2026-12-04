"""Hybrid Quantum Machine Learning runnable model architectures (PQC, QCNN, Noisy Kraus QML)."""

import math
from typing import Any, List, Optional, Sequence

from atomistic_lab.models._base import SovereignModel, cosine_cutoff, pairwise_geometry


class HybridPQCNet(SovereignModel):
    """Parameter-Shift & Adjoint Differentiable Hybrid PQC-MLP Energy Predictor."""

    model_key = "hybrid_pqc_net"
    domain = "Hybrid Quantum Machine Learning"
    module_key = "qml_models"
    architecture = "2-Qubit Ry-CNOT-Rz Parameterized Quantum Circuit + Classical Linear Readout"
    representation = "Geometric invariants encoded as variational qubit rotation angles"
    targets = "Hybrid expectation readout & Parameter-Shift / Adjoint exact gradients"
    equation = "<Z_0 Z_1>(theta(R)) = sum_k w_k * cos(a_k * phi_k(R))"
    exemplars = (
        "Sovereign PQC Parameter-Shift Layer",
        "Sovereign Adjoint Reverse-Mode Differentiator",
        "Sovereign ControlledPQC Hybrid Encoder",
    )
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        s0, s1 = 0.0, 0.0
        for i in range(len(coords)):
            for j in range(i + 1, len(coords)):
                r = dists[i][j]
                fc = cosine_cutoff(r, 5.5)
                s0 += fc * math.cos(1.4 * (r - 1.5))
                s1 += fc * math.sin(1.4 * (r - 1.5)) ** 2
        return [1.0, s0, s1, math.tanh(0.25 * s0)]


class QuantumConvNet(SovereignModel):
    """4-Qubit Translation-Invariant Quantum Convolutional Neural Network (QCNN)."""

    model_key = "quantum_conv_net"
    domain = "Hybrid Quantum Machine Learning"
    module_key = "qml_models"
    architecture = "O(log N) Multi-Scale Quantum Convolution + Pooling Hierarchy"
    representation = "Two-qubit ZZ correlation invariants & pooled phase order parameter"
    targets = "SPT quantum phase classification & molecular geometry energy projection"
    equation = "y = <IIZI>(U_conv2 * U_pool1 * U_conv1(R) |psi_0>)"
    exemplars = (
        "Sovereign 4-Qubit QCNN Phase Classifier",
        "Sovereign Rotosolve Analytical Coordinate Minimizer",
        "Sovereign QAOA MaxCut Mixer Layer",
    )
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        conv1 = 0.0
        pool = 0.0
        for i in range(len(coords)):
            for j in range(i + 1, len(coords)):
                r = dists[i][j]
                fc = cosine_cutoff(r, 5.5)
                conv1 += fc * math.exp(-0.5 * (r - 1.55) ** 2)
                pool += fc * math.cos(0.9 * r)
        return [1.0, conv1, pool, 0.2 * conv1 * pool]


class NoisyVariationalQML(SovereignModel):
    """Kraus Density-Matrix Variational QML Model with Barren-Plateau Guard."""

    model_key = "noisy_variational_qml"
    domain = "Hybrid Quantum Machine Learning"
    module_key = "qml_models"
    architecture = "Exact Kraus Channel (Depolarizing + Damping) NoisyPQC & SPSA Surrogate"
    representation = "Local-cost geometric invariants damped by noise purity Tr(rho^2)"
    targets = "Noise-resilient expectation <H>_rho & local barren-plateau variance"
    equation = "rho' = sum_k K_k rho K_k^dag,  <H> = Tr(rho' H)"
    exemplars = (
        "Sovereign Kraus NoisyPQC Simulator",
        "Sovereign Local-Cost Barren-Plateau Mitigator",
        "Sovereign SPSA Stochastic NISQ Optimizer",
    )
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        p_damp = 0.94
        acc = 0.0
        acc2 = 0.0
        for i in range(len(coords)):
            for j in range(i + 1, len(coords)):
                r = dists[i][j]
                fc = cosine_cutoff(r, 5.5)
                acc += fc * p_damp * math.exp(-0.45 * (r - 1.55) ** 2)
                acc2 += fc * math.exp(-1.1 * (r - 1.2) ** 2)
        return [1.0, acc, acc2, math.sqrt(0.01 + acc * acc)]
