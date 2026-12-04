"""Variational quantum mechanics and spectral quantum turbulence neural operators."""

import math
from typing import Any, List, Optional, Sequence

from atomistic_lab.models._base import SovereignModel, pairwise_geometry


class VariationalQuantumAnsatz(SovereignModel):
    """Parameterized 2-qubit UCCSD / Floquet / Transmon expectation ansatz."""

    model_key = "variational_quantum"
    domain = "Quantum Chemistry Method"
    module_key = "quantum_physics"
    architecture = "Parameterized UCCSD / Topological Floquet Quantum Circuit Ansatz"
    representation = "Rotation angle theta from geometric separation r -> <psi(theta)|H|psi(theta)>"
    targets = "Variational quantum energy <H> & Bell entanglement concurrence"
    equation = "<H(theta)> = g0 + g1*cos(2*theta) - g2*sin(2*theta)"
    exemplars = (
        "Sovereign Quantum Hall & Chern Edge States",
        "Sovereign Topological Majorana Kitaev Chain",
        "Sovereign Driven Floquet Polariton Time-Crystal",
        "Sovereign Superconducting Transmon Qubit Cavity",
    )
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        theta = 0.5 * (dists[0][1] if len(coords) > 1 else 1.4)
        return [1.0, math.cos(2.0 * theta), math.sin(2.0 * theta), math.sin(2.0 * theta) ** 2]


class NeuralTurbulenceOperator(SovereignModel):
    """Spectral Fourier-Vinen operator mapping drive amplitude & T/Tc to E(k)."""

    model_key = "turbulence_operator"
    domain = "Enhanced Sampling Method"
    module_key = "quantum_physics"
    architecture = "Spectral Kolmogorov-Kelvin Neural Operator & Vinen ODE Surrogate"
    representation = "Wavenumber k & dimensionless vortex core curvature invariants"
    targets = "Steady vortex-line density L & inertial E(k) ~ k^(-5/3) cascade"
    equation = "E(k) = L_steady * k^(-5/3) / (1 + (k / k_ell)^2)^(2/3)"
    exemplars = (
        "3D Quantized Vortex Filament Tangle",
        "Sovereign 3D Kelvin-Wave Vortex Reconnection",
        "Sovereign 3D GPE Dark Soliton & Bogoliubov Phonon",
    )
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        k_wave = max(0.4, dists[0][1] if len(coords) > 1 else 1.5)
        kolm = k_wave ** (-5.0 / 3.0)
        kelv = (1.0 + (k_wave / 1.8) ** 2) ** (-2.0 / 3.0)
        return [1.0, kolm * kelv, math.log1p(k_wave), 1.0 / (k_wave * k_wave)]
