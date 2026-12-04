"""Quantum chemistry ML architectures (Neural-XC, QMC Wavefunction, Equivariant H)."""

import math
from typing import Any, List, Optional, Sequence, Tuple

from atomistic_lab.engines._common import jacobi_eigh
from atomistic_lab.engines.quantum import solve_h2_sto3g
from atomistic_lab.models._base import SovereignModel, cosine_cutoff, pairwise_geometry


class NeuralXCFunctional(SovereignModel):
    """Semilocal + exact-exchange mixing Neural-XC density functional correction."""

    model_key = "neural_xc"
    domain = "Quantum Chemistry Method"
    module_key = "quantum_chemistry"
    architecture = "Neural-XC Meta-GGA + Exact-Exchange Gate"
    representation = "Semilocal density (rho, |grad rho|, tau) & bond overlap invariants"
    targets = "Exchange-correlation residual dE_xc = E_FCI - E_RHF (Ha)"
    equation = "E_xc[rho] = E_RHF + sum_k w_k * phi_metaGGA(rho, s, alpha_exact)"
    exemplars = ("DeePKS, DeePHF", "NeuralXC", "DM21", "Skala", "NN-GGA, NN-NRA, NN-meta-GGA, NN-LSDA")
    n_params = 5

    def default_coords(self) -> List[List[float]]:
        return [[0.0, 0.0, 0.0], [1.4, 0.0, 0.0]]

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        r = max(0.5, dists[0][1] if len(coords) > 1 else 1.4)
        rho = math.exp(-0.9 * (r - 0.74))
        # Smooth C^inf density gradient magnitude avoids finite-diff kink at r=1.4 A
        grad_rho = math.sqrt((r - 1.4) ** 2 + 1e-4) * rho
        tau = 0.5 * rho * (1.0 + 0.4 * r)
        alpha_mix = 1.0 / (1.0 + math.exp(-1.5 * (r - 1.6)))
        return [1.0, rho, grad_rho, tau, alpha_mix]

    def _default_dataset(self) -> List[Tuple[List[List[float]], float]]:
        samples: List[Tuple[List[List[float]], float]] = []
        for idx in range(8):
            r = 0.6 + 0.3 * idx
            sol = solve_h2_sto3g(r)
            samples.append(([[0.0, 0.0, 0.0], [r, 0.0, 0.0]], sol["fci_eh"] - sol["rhf_eh"]))
        return samples


class NeuralWavefunctionQMC(SovereignModel):
    """Antisymmetric Slater-Jastrow neural wavefunction ansatz for VMC/DMC."""

    model_key = "neural_qmc"
    domain = "Quantum Chemistry Method"
    module_key = "quantum_chemistry"
    architecture = "Antisymmetric Slater-Jastrow Determinant + Kato Cusp Network"
    representation = "Electron-nuclear separations r_{iI} and electron-electron r_{12}"
    targets = "Variational local energy E_L = (H Psi) / Psi (Ha)"
    equation = "Psi_theta(r1,r2) = det[phi_i(r_j)] * exp(b*r12 / (1 + a*r12) + NN(r))"
    exemplars = ("FermiNet (FemiNet)", "PauliNet", "Psiformer", "LapNet", "DeepErwin", "QMCNet")
    n_params = 4

    def default_coords(self) -> List[List[float]]:
        return [[0.0, 0.0, 0.0], [1.2, 0.0, 0.0], [0.4, 0.65, 0.25], [0.8, -0.55, 0.3]]

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        r_12 = max(0.25, dists[0][1] if len(coords) > 1 else 1.1)
        cusp = 0.5 * r_12 / (1.0 + 0.55 * r_12)
        slater = math.exp(-0.5 * r_12)
        correl = 0.0
        for i in range(len(coords)):
            for j in range(i + 1, len(coords)):
                correl += cosine_cutoff(dists[i][j], 5.0) * math.exp(-dists[i][j])
        return [1.0, cusp, slater, correl]


class EquivariantHamiltonianNet(SovereignModel):
    """Predicts E(3)-invariant tight-binding Hamiltonian blocks and eigenvalues."""

    model_key = "equivariant_hamiltonian"
    domain = "Quantum Chemistry Method"
    module_key = "quantum_chemistry"
    architecture = "Tight-Binding Onsite/Offsite Hamiltonian & Spectral Solver"
    representation = "Slater-Koster exponential overlap matrix H_{ij}(r_{ij})"
    targets = "Occupied electronic eigenvalue sum & HOMO-LUMO gap (eV)"
    equation = "H_{ij} = -t_0 * exp(-alpha * r_{ij}) * f_c(r_{ij}),  H C = E C"
    exemplars = ("DeepH", "DeepH-E3", "QHNet", "PhiSNet", "OrbNet", "Green Function")
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        n = len(coords)
        dists, _ = pairwise_geometry(coords)
        h_mat = [[-1.5 if i == j else 0.0 for j in range(n)] for i in range(n)]
        for i in range(n):
            for j in range(i + 1, n):
                r = dists[i][j]
                t_ij = -0.85 * math.exp(-0.7 * max(0.0, r - 1.2)) * cosine_cutoff(r, 5.5)
                h_mat[i][j] = t_ij
                h_mat[j][i] = t_ij
        evals, _ = jacobi_eigh(h_mat)
        e_occ = sum(evals[: max(1, n // 2)])
        gap = (evals[min(n - 1, max(1, n // 2))] - evals[0]) if n > 1 else 0.0
        return [1.0, e_occ, gap, sum(e * e for e in evals) * 0.05]
