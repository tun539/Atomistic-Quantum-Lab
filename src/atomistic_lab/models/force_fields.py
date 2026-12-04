"""Force-field architectures across all 6 Eipgen MLFF & empirical families."""

import math
from typing import Any, List, Optional, Sequence

from atomistic_lab.models._base import (
    SovereignModel,
    cosine_cutoff,
    pairwise_geometry,
    radial_bessel_basis,
    spherical_harmonics_l1_l2,
)


class EnergyConservingKernelFF(SovereignModel):
    """E(3)-invariant Gaussian descriptor kernel potential (sGDML / GAP / SOAP / ACE)."""

    model_key = "energy_kernel_ff"
    domain = "Force Field Method"
    module_key = "force_fields"
    architecture = "Gaussian Radial Kernel Machine (SOAP / sGDML / ACE)"
    representation = "Sorted reciprocal pairwise distance descriptors 1/r_{ij}"
    targets = "Total potential energy & conservative kernel forces"
    equation = "E(R) = sum_m alpha_m * exp(-gamma * ||d(R) - d_m||^2)"
    exemplars = ("sGDML", "GDML", "GAP", "SNAP", "ACE", "MTP", "FCHL")
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        inv_d = sorted(
            cosine_cutoff(dists[i][j], 5.5) / max(0.6, dists[i][j])
            for i in range(len(coords))
            for j in range(i + 1, len(coords))
        )
        mean_inv = sum(inv_d) / max(1, len(inv_d))
        anchors = (0.35, 0.65, 0.95)
        k_vals = [math.exp(-4.0 * (mean_inv - a) ** 2) for a in anchors]
        return [1.0] + k_vals


class DescriptorBehlerNet(SovereignModel):
    """Behler-Parrinello G2 radial + G4 angular symmetry function neural network."""

    model_key = "descriptor_bpnn"
    domain = "Force Field Method"
    module_key = "force_fields"
    architecture = "Behler-Parrinello Radial G2 + Angular G4 Atomic MLP"
    representation = "Atom-centered radial G2 & three-body cosine G4 symmetry functions"
    targets = "Sum of atomic energies E = sum_i NN(G2_i, G4_i)"
    equation = "G4_i = 2^(1-z) sum_{j,k!=i} (1+lam*cos theta)^z * exp(-eta*r^2)*fc"
    exemplars = ("ANI", "BPNN", "DeePMD", "DeepMD", "PhysNet", "TensorMol", "KREG")
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        n = len(coords)
        dists, units = pairwise_geometry(coords)
        g2_a, g2_b, g4 = 0.0, 0.0, 0.0
        for i in range(n):
            for j in range(n):
                if i == j:
                    continue
                rij = dists[i][j]
                fc_ij = cosine_cutoff(rij, 5.5)
                if fc_ij == 0.0:
                    continue
                g2_a += math.exp(-0.8 * (rij - 1.5) ** 2) * fc_ij
                g2_b += math.exp(-0.5 * (rij - 2.4) ** 2) * fc_ij
                uij = units[i][j]
                for k in range(j + 1, n):
                    if k == i:
                        continue
                    rik = dists[i][k]
                    fc_ik = cosine_cutoff(rik, 5.5)
                    if fc_ik == 0.0:
                        continue
                    uik = units[i][k]
                    cos_th = uij[0] * uik[0] + uij[1] * uik[1] + uij[2] * uik[2]
                    g4 += ((1.0 + cos_th) ** 2) * math.exp(-0.2 * (rij * rij + rik * rik)) * fc_ij * fc_ik
        return [1.0, math.tanh(0.25 * g2_a), math.tanh(0.25 * g2_b), math.tanh(0.2 * g4)]


class EquivariantMPNN(SovereignModel):
    """SO(3)/SE(3) spherical-harmonic tensor contraction message-passing network."""

    model_key = "equivariant_mpnn"
    domain = "Force Field Method"
    module_key = "force_fields"
    architecture = "Higher-Order SO(3) Tensor-Product Message Passing (MACE / NequIP)"
    representation = "Radial Bessel basis B_k(r_{ij}) x spherical harmonics Y_{lm}(r_hat)"
    targets = "E(3)-invariant atomic energy & SO(3)-equivariant vector forces"
    equation = "m_i^(l) = sum_j R_k(r_ij) Y_lm(u_ij),  E = sum_i w_l * ||m_i^(l)||^2"
    exemplars = ("MACE", "NequIP", "Nequip", "Allegro", "SevenNet", "PaiNN", "GemNet", "DimeNet", "SchNet")
    n_params = 5

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        n = len(coords)
        dists, units = pairwise_geometry(coords)
        l0_sum, l1_norm2, l2_norm2, bessel_sum = 0.0, 0.0, 0.0, 0.0
        for i in range(n):
            m1 = [0.0, 0.0, 0.0]
            m2 = [0.0, 0.0, 0.0, 0.0, 0.0]
            for j in range(n):
                if i == j:
                    continue
                r = dists[i][j]
                fc = cosine_cutoff(r, 5.5)
                if fc == 0.0:
                    continue
                bess = radial_bessel_basis(r, 5.5, n_basis=4)
                l0_sum += bess[0] + 0.5 * bess[1]
                bessel_sum += bess[2] + bess[3]
                y1, y2 = spherical_harmonics_l1_l2(units[i][j])
                for a in range(3):
                    m1[a] += bess[0] * y1[a]
                for a in range(5):
                    m2[a] += bess[1] * y2[a]
            l1_norm2 += sum(v * v for v in m1)
            l2_norm2 += sum(v * v for v in m2)
        return [1.0, l0_sum, l1_norm2, l2_norm2, bessel_sum]


class AtomisticTransformerFF(SovereignModel):
    """Distance-biased SE(3) multi-head self-attention atomistic transformer."""

    model_key = "atomistic_transformer"
    domain = "Force Field Method"
    module_key = "force_fields"
    architecture = "Radial-Biased Scaled Dot-Product Atomistic Transformer"
    representation = "Pairwise attention weights softmax(-alpha * r_{ij}) over nodes"
    targets = "Global invariant total energy via attention-weighted message readout"
    equation = "A_{ij} = softmax_j(q_i^T k_j / sqrt(d) - b * r_{ij})"
    exemplars = ("Equiformer", "EquiformerV2", "TorchMD-NET", "Graphormer", "SpookyNet", "ViSNet")
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        n = len(coords)
        dists, _ = pairwise_geometry(coords)
        attn_e0, attn_e1, attn_entropy = 0.0, 0.0, 0.0
        for i in range(n):
            logits = [-0.9 * dists[i][j] for j in range(n) if j != i]
            mx = max(logits) if logits else 0.0
            exps = [math.exp(lg - mx) for lg in logits]
            z = max(1e-12, sum(exps))
            probs = [e / z for e in exps]
            for pr, j in zip(probs, [jj for jj in range(n) if jj != i]):
                r = dists[i][j]
                attn_e0 += pr * math.exp(-0.5 * (r - 1.5) ** 2)
                attn_e1 += pr * cosine_cutoff(r, 5.5) / max(0.7, r)
                if pr > 1e-12:
                    attn_entropy -= pr * math.log(pr)
        return [1.0, attn_e0, attn_e1, attn_entropy]


class UniversalFoundationMLIP(SovereignModel):
    """Periodic-table universal interatomic potential with species Z embeddings."""

    model_key = "universal_mlip"
    domain = "Force Field Method"
    module_key = "force_fields"
    architecture = "Multi-Element Universal Foundation MLIP (UMA / Orb-V3 / MatterSim)"
    representation = "Periodic atomic number Z_i embedding x radial Bessel graph"
    targets = "Transferable across-chemistry energy, forces & virial stress"
    equation = "E(R, Z) = sum_i e_Z(Z_i) + sum_{ij} g(Z_i, Z_j) * B_k(r_{ij})"
    exemplars = ("UMA", "UNA / UMA", "Orb-V3", "MatterSim", "CHGNet", "M3GNet", "GNoME", "PET-MAD")
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        n = len(coords)
        z_list = list(atomic_nums) if atomic_nums is not None else [6, 8, 29, 1][:n]
        while len(z_list) < n:
            z_list.append(6)
        dists, _ = pairwise_geometry(coords)
        z_norm = sum(math.sqrt(z / 29.0) for z in z_list[:n])
        pair_z, virial = 0.0, 0.0
        for i in range(n):
            for j in range(i + 1, n):
                r = dists[i][j]
                fc = cosine_cutoff(r, 5.8)
                g_zz = math.sqrt((z_list[i] * z_list[j]) / 36.0)
                pair_z += fc * g_zz * math.exp(-0.55 * (r - 1.55) ** 2)
                virial += fc * r * g_zz * 0.1
        return [1.0, z_norm * 0.25, pair_z, virial]


class DifferentiableEmpiricalFF(SovereignModel):
    """Differentiable classical bond-angle-LJ-Coulomb empirical potential."""

    model_key = "empirical_ff"
    domain = "Force Field Method"
    module_key = "force_fields"
    architecture = "Differentiable Bond + Angle + Damped LJ Empirical Potential"
    representation = "Covalent stretch (r - r0)^2 + Lennard-Jones 12-6 + shifted Coulomb"
    targets = "Parametric MM energy & fast microsecond MD forces"
    equation = "E = sum_b k_b(r-r0)^2 + sum_{ij} 4*eps*((sig/r)^12 - (sig/r)^6)"
    exemplars = ("Espaloma", "OpenFF", "ReaxFF", "Tersoff", "AMBER", "CHARMM", "Tools & Potentials")
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        n = len(coords)
        dists, _ = pairwise_geometry(coords)
        bond_term, lj_attr, coul = 0.0, 0.0, 0.0
        for i in range(n):
            for j in range(i + 1, n):
                r = max(0.75, dists[i][j])
                fc = cosine_cutoff(r, 5.5)
                if r < 2.2:
                    bond_term += fc * (r - 1.52) ** 2
                sr = 1.48 / r
                lj_attr += fc * (-(sr ** 6) + 0.08 * (sr ** 12))
                coul += fc / r
        return [1.0, bond_term, lj_attr, coul]
