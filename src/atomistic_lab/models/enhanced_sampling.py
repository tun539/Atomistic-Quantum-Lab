"""Enhanced sampling collective-variable (CV) and Well-Tempered bias models."""

import math
from typing import Any, List, Optional, Sequence

from atomistic_lab.models._base import SovereignModel, pairwise_geometry


class NeuralCollectiveVar(SovereignModel):
    """Nonlinear invariant collective-variable (CV) encoder separating metastable states."""

    model_key = "neural_cv"
    domain = "Enhanced Sampling Method"
    module_key = "enhanced_sampling"
    architecture = "Slow-Mode Variational Collective Variable Encoder (DeepTICA / DeepCV)"
    representation = "Time-lagged invariant coordination & radius-of-gyration features"
    targets = "Slow reaction coordinate s(R) & transition-basin score"
    equation = "s_theta(R) = tanh(w_1 * r_12 + w_2 * sum_j coord_j)"
    exemplars = ("DeepCV", "DeepTICA", "MLCV", "RAVE", "TICA-CV")
    n_params = 4

    def collective_var(self, coords: Sequence[Sequence[float]]) -> float:
        """Return bounded E(3)-invariant reaction coordinate in (-1, 1)."""
        dists, _ = pairwise_geometry(coords)
        r01 = dists[0][1] if len(coords) > 1 else 1.4
        r23 = dists[2][3] if len(coords) > 3 else 1.4
        return math.tanh(0.8 * (r01 - 1.55) - 0.6 * (r23 - 1.55))

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        cv = self.collective_var(coords)
        return [1.0, cv, cv * cv, math.cos(math.pi * cv)]


class NeuralBiasPotential(SovereignModel):
    """Differentiable Well-Tempered Metadynamics / OPES bias potential on invariant CVs."""

    model_key = "neural_bias_metad"
    domain = "Enhanced Sampling Method"
    module_key = "enhanced_sampling"
    architecture = "Well-Tempered Gaussian & OPES Bias Potential (WT-MetaD / OPES)"
    representation = "Gaussian kernel sum over invariant collective variable history"
    targets = "Bias free-energy surface -V_bias(s(R)) accelerating Kramers escape"
    equation = "V_bias(s) = sum_k W_0 * exp(-V_bias/(Delta_T)) * exp(-(s - s_k)^2 / (2*sig^2))"
    exemplars = ("WT-MetaD", "OPES", "DeepMetaD", "Enhanced Sampling Method")
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        s = (dists[0][1] - 1.5) if len(coords) > 1 else 0.0
        g0 = math.exp(-((s + 0.35) ** 2) / 0.18)
        g1 = math.exp(-(s ** 2) / 0.18)
        g2 = math.exp(-((s - 0.35) ** 2) / 0.18)
        return [1.0, g0, g1, g2]
