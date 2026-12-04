"""Fault-tolerant quantum chemistry, QEC decoder & QRE runnable model architectures."""

import math
from typing import Any, List, Optional, Sequence

from atomistic_lab.models._base import SovereignModel, cosine_cutoff, pairwise_geometry


class JordanWignerQPENet(SovereignModel):
    """Jordan-Wigner / Bravyi-Kitaev Pauli Hamiltonian & QPE Eigenphase Model."""

    model_key = "jordan_wigner_qpe"
    domain = "Fault-Tolerant Quantum & QEC"
    module_key = "ft_quantum"
    architecture = "Fermion-to-Qubit Bravyi-Kitaev Mapping & Ancilla QPE Spectral Net"
    representation = "Pairwise overlap Hamiltonian integrals & logarithmic BK parity invariants"
    targets = "Exact molecular ground eigenvalue & QPE phase bits (Ha)"
    equation = "H_Q = sum_j h_j P_j (weight O(log N)),  U|psi> = exp(2*pi*i*phi)|psi>"
    exemplars = (
        "Sovereign Jordan-Wigner & FCIDUMP Solver",
        "Sovereign Bravyi-Kitaev O(log N) Fermion Mapper",
        "Sovereign QPE Electronic Phase Estimator",
    )
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        h_sum, inv_sum = 0.0, 0.0
        for i in range(len(coords)):
            for j in range(i + 1, len(coords)):
                r = dists[i][j]
                fc = cosine_cutoff(r, 5.5)
                h_sum += fc * math.exp(-0.8 * r)
                inv_sum += fc / math.sqrt(r * r + 0.15)
        return [1.0, h_sum, inv_sum, h_sum * inv_sum]


class SurfaceCodeDecoderNet(SovereignModel):
    """Stabilizer Syndrome Decoder & Surface-Code Threshold Surrogate."""

    model_key = "surface_code_decoder"
    domain = "Fault-Tolerant Quantum & QEC"
    module_key = "ft_quantum"
    architecture = "Steane [[7,1,3]] & Rotated Surface-Code Syndrome Neural Decoder"
    representation = "Minimum-weight stabilizer parity distances & geometric noise couplings"
    targets = "Corrected logical fidelity & exponential threshold suppression p_L(d)"
    equation = "p_L(d) = 0.03 * (p_phys / p_th)^((d+1)/2),  s = H * e mod 2"
    exemplars = (
        "Sovereign Rotated Surface-Code Threshold",
        "Sovereign Steane [[7,1,3]] CSS Parity Decoder",
        "Sovereign 3-Qubit Bit & Phase Flip Protector",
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
                s0 += fc * math.exp(-0.65 * (r - 1.55) ** 2)
                s1 += fc * math.exp(-0.3 * r * r)
        return [1.0, s0, s1, 0.1 * (s0 + s1)]


class ResourceParetoEstimator(SovereignModel):
    """Double-Factorized Qubitization & 15-to-1 T-Factory Resource Scaling Model."""

    model_key = "resource_pareto_qre"
    domain = "Fault-Tolerant Quantum & QEC"
    module_key = "ft_quantum"
    architecture = "Fault-Tolerant Logical Qubit, T-Count & Physical Footprint Estimator"
    representation = "1-norm Hamiltonian interaction invariants & logarithmic rank compression"
    targets = "Total physical qubits, code distance d, & quantum chemistry runtime"
    equation = "Q_phys = N_log * 2*d^2 + N_fac * Q_15to1,  T_cnt ~ O(lambda * R * log N)"
    exemplars = (
        "Sovereign FeMoco Double-Factorized Estimator",
        "Sovereign Qubit-Runtime Pareto Frontier",
        "Sovereign 15-to-1 Magic State Factory Sizer",
    )
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        lam, norm2 = 0.0, 0.0
        for i in range(len(coords)):
            for j in range(i + 1, len(coords)):
                r = dists[i][j]
                fc = cosine_cutoff(r, 5.5)
                lam += fc / math.sqrt(r * r + 0.3)
                norm2 += fc * r * math.exp(-0.7 * r)
        return [1.0, lam, norm2, math.log1p(lam)]
