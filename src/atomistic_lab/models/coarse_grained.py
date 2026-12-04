"""Coarse-grained PMF force-matching and generative flow-backmapping models."""

import math
from typing import Any, List, Optional, Sequence

from atomistic_lab.models._base import SovereignModel, cosine_cutoff, pairwise_geometry


class CoarseGrainedForceNet(SovereignModel):
    """Harmonic CG bead baseline + many-body potential of mean force (PMF)."""

    model_key = "cg_pmf_net"
    domain = "Coarse-Grained Method"
    module_key = "coarse_grained"
    architecture = "Bottom-Up Variational Force-Matching CGNet / CGSchNet"
    representation = "Coarse-grained Calpha bead distances & excluded-volume terms"
    targets = "Effective potential of mean force U_PMF(R_CG) matching all-atom forces"
    equation = "U_PMF(R_CG) = U_harm(R_CG) + sum_{ij} NN(r_{ij})"
    exemplars = ("CGnet", "CGSchNet", "DeePCG", "Coarse-Grained Method")
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        harm, nonbond, rg = 0.0, 0.0, 0.0
        for i in range(len(coords)):
            for j in range(i + 1, len(coords)):
                r = dists[i][j]
                if j == i + 1:
                    harm += 0.5 * (r - 1.55) ** 2
                else:
                    nonbond += cosine_cutoff(r, 5.5) * math.exp(-0.5 * (r - 2.1) ** 2)
                rg += r * r
        return [1.0, harm, nonbond, math.sqrt(rg / max(1, len(coords)))]


class FlowMatchingBackmapper(SovereignModel):
    """Temperature-steerable continuous normalizing flow energy & backmapper."""

    model_key = "flow_backmapper"
    domain = "Coarse-Grained Method"
    module_key = "coarse_grained"
    architecture = "Equivariant Flow-Matching Backmapping Velocity Field"
    representation = "Pairwise inter-bead score divergence invariant"
    targets = "Boltzmann log-density energy F(R_CG) & denoised reconstruction"
    equation = "dR_t / dt = v_theta(R_t, t) ~ -grad U_Boltzmann(R_t) / k_B T"
    exemplars = ("FlowCG", "BioEmu", "AlphaFlow", "BackmapNet")
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        f_score, contact = 0.0, 0.0
        for i in range(len(coords)):
            for j in range(i + 1, len(coords)):
                r = dists[i][j]
                fc = cosine_cutoff(r, 5.5)
                f_score += fc * math.cos(1.8 * (r - 1.55))
                contact += fc * math.exp(-((r - 1.65) ** 2))
        return [1.0, f_score, contact, f_score * contact * 0.1]
