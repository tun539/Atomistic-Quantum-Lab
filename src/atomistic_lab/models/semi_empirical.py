"""Semi-empirical Delta-ML and non-adiabatic conical intersection SQM models."""

import math
from typing import Any, List, Optional, Sequence

from atomistic_lab.models._base import SovereignModel, cosine_cutoff, pairwise_geometry


class DeltaMLSemiEmpirical(SovereignModel):
    """Tight-binding SQM baseline + neural Delta-ML correlation correction."""

    model_key = "delta_sqm"
    domain = "Semi-Empirical Quantum Mechanical Method"
    module_key = "semi_empirical"
    architecture = "SCC-Tight-Binding + Neural Delta-ML Residual (AIQM1 / xTB)"
    representation = "Mulliken overlap baseline + pairwise short-range Delta-ML kernel"
    targets = "Corrected semi-empirical heat of formation & barriers"
    equation = "E = E_SQM(R) + sum_k w_k * phi_Delta(R)"
    exemplars = ("AIQM1", "ANI-1xnr", "D-SQM", "xTB", "DFTBA", "With SQM Feature")
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        sqm_base, delta_corr, disp = 0.0, 0.0, 0.0
        for i in range(len(coords)):
            for j in range(i + 1, len(coords)):
                r = max(0.6, dists[i][j])
                fc = cosine_cutoff(r, 5.5)
                sqm_base += -0.9 * math.exp(-0.85 * (r - 1.45)) * fc
                delta_corr += math.tanh(r - 1.55) * fc
                disp += fc / ((r ** 6) + 1.0)
        return [1.0, sqm_base, delta_corr, disp]


class NonAdiabaticVibronicNet(SovereignModel):
    """2-state diabatic-to-adiabatic vibronic PES & conical intersection model."""

    model_key = "vibronic_sqm"
    domain = "Semi-Empirical Quantum Mechanical Method"
    module_key = "semi_empirical"
    architecture = "2-State Diabatic Matrix & Conical Intersection PES (SchNarc / QD3SET)"
    representation = "Coupled diabatic matrix blocks H_00, H_11, H_01(R)"
    targets = "Adiabatic excited energy E_+ and S0/S1 branching gap"
    equation = "E_{+-} = 0.5*(H00+H11) +- 0.5*sqrt((H00-H11)^2 + 4*H01^2)"
    exemplars = ("SchNarc", "QD3SET", "DMD", "SPaiNN", "Without SQM Feature")
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        q1 = (dists[0][1] - 1.45) if len(coords) > 1 else 0.0
        q6 = (dists[0][2] - 1.48) if len(coords) > 2 else 0.0
        h00 = -0.8 + 0.55 * (q1 * q1 + q6 * q6) - 0.14 * q6
        h11 = -0.35 + 0.50 * (q1 * q1 + q6 * q6) + 0.14 * q6
        h01 = 0.14 * q1
        gap = math.sqrt((h00 - h11) ** 2 + 4.0 * h01 * h01)
        e_low = 0.5 * (h00 + h11) - 0.5 * gap
        return [1.0, e_low, gap, q1 * q1 + q6 * q6]
