"""Polarizable QM/MM embedding and electrified electrochemical interface models."""

import math
from typing import Any, List, Optional, Sequence

from atomistic_lab.models._base import SovereignModel, cosine_cutoff, pairwise_geometry


class PolarizableQMMMNet(SovereignModel):
    """Induced-dipole polarizable QM/MM coupling model (FieldMACE / DeeP-HP / PairF-Net)."""

    model_key = "polarizable_qmmm"
    domain = "QM/MM Model"
    module_key = "qmmm"
    architecture = "Induced-Dipole Polarizable Electrostatic QM/MM (FieldMACE / DeeP-HP)"
    representation = "QM core invariant distances coupled to Thole-damped MM electric field"
    targets = "QM/MM energy including polarization stabilization -0.5 * alpha * ||E_MM||^2"
    equation = "E_QMMM = E_QM(R_qm) + q_eff * phi_MM(R) - 0.5 * alpha * ||E_MM||^2"
    exemplars = ("FieldMACE", "field_schnet", "DeeP-HP", "PairF-Net", "AIMNet2", "QM/MM Method")
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, units = pairwise_geometry(coords)
        e_vec = [0.0, 0.0, 0.0]
        qm_core = 0.0
        for j in range(1, len(coords)):
            r = max(0.7, dists[0][j])
            fc = cosine_cutoff(r, 6.0)
            q_mm = 0.45 if j % 2 else -0.45
            e_mag = fc * q_mm / (r * r)
            e_vec[0] += e_mag * units[0][j][0]
            e_vec[1] += e_mag * units[0][j][1]
            e_vec[2] += e_mag * units[0][j][2]
            qm_core += fc * math.exp(-0.7 * (r - 1.55) ** 2)
        e2 = e_vec[0] ** 2 + e_vec[1] ** 2 + e_vec[2] ** 2
        return [1.0, qm_core, -0.5 * e2, math.sqrt(e2)]


class ElectrochemicalInterfaceNet(SovereignModel):
    """Electrified Pt/electrolyte double-layer capacitance & battery C-rate PINN."""

    model_key = "electrochem_edl"
    domain = "QM/MM Model"
    module_key = "qmmm"
    architecture = "Helmholtz Double-Layer & Chen2020 Electrolyte PINN (Pt/H2O EDL)"
    representation = "Electrode-ion separation z & induced interfacial dipole polarization"
    targets = "Double-layer capacitive stabilization & SPM/DFN voltage overpotential"
    equation = "E_EDL(z, U) = 0.5*C_H*(U - U_pzc)^2 + sum_i mu_z(z_i) * E_z"
    exemplars = ("Sovereign Electrified Pt/Water QM/MM Interface", "Chen2020 DFN PINN")
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        r_edl = max(0.7, dists[0][1] if len(coords) > 1 else 1.5)
        cap = math.exp(-0.5 * (r_edl - 1.55) ** 2)
        bv = math.sinh(0.4 * (r_edl - 1.2))
        diff_lim = cosine_cutoff(r_edl, 5.5) / r_edl
        return [1.0, cap, bv, diff_lim]
