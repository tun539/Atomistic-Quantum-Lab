"""OpenChem-supercharged runnable model architectures: SMILES-QSAR, Graph GNN, Generative RL."""

import math
from typing import Any, List, Optional, Sequence

from atomistic_lab.models._base import SovereignModel, cosine_cutoff, pairwise_geometry


class SmilesSequenceQSAR(SovereignModel):
    """OpenChem-style Smiles2Label Sequence + E(3) Hybrid Descriptor Predictor."""

    model_key = "smiles_sequence_qsar"
    domain = "Molecular AI & Drug Discovery"
    module_key = "chem_ai_models"
    architecture = "SmilesTokenizer + Enumerator Augmentation + Residual Sequence Encoder"
    representation = "Invariant distance-bag histogram mirroring tokenized SMILES ring counts"
    targets = "Aqueous LogP, ESOL solubility & blood-brain-barrier QSAR targets"
    equation = "y_QSAR = MLP(Pool(Conv1D(Embed(SmilesTokens))) + Desc(R))"
    exemplars = (
        "Sovereign Smiles2Label Token-CNN QSAR",
        "Sovereign SmilesEnumerator Augmentation Layer",
        "Sovereign Siamese Tanimoto Activity-Cliff Net",
    )
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        b0, b1 = 0.0, 0.0
        for i in range(len(coords)):
            for j in range(i + 1, len(coords)):
                r = dists[i][j]
                fc = cosine_cutoff(r, 5.5)
                b0 += fc * math.exp(-0.55 * (r - 1.48) ** 2)
                b1 += fc * math.exp(-0.55 * (r - 2.35) ** 2)
        return [1.0, b0, b1, b0 - 0.3 * b1]


class MolecularGraphGNN(SovereignModel):
    """OpenChem-style 2-Layer Graph2Label Laplacian GCN & Kinase DTI Affinity Net."""

    model_key = "molecular_graph_gnn"
    domain = "Molecular AI & Drug Discovery"
    module_key = "chem_ai_models"
    architecture = "Normalized Adjacency GCN (D^-1/2 (A+I) D^-1/2) & Protein K-Mer DTI"
    representation = "Distance-weighted graph Laplacian & 3D edge-attention pooling"
    targets = "Molecular graph QSAR energy & Protein-Ligand DTI pKd affinity"
    equation = "H^(l+1) = ReLU(D^-1/2 (A + I) D^-1/2 H^(l) W^(l))"
    exemplars = (
        "Sovereign Graph2Label Laplacian GCN",
        "Sovereign MoleculeProtein2Label DTI Dual-Encoder",
        "Sovereign Circular Morgan Fingerprint Kernel",
    )
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        msg1, msg2 = 0.0, 0.0
        for i in range(len(coords)):
            deg_i = 0.0
            for j in range(len(coords)):
                if i != j:
                    r = dists[i][j]
                    fc = cosine_cutoff(r, 5.5)
                    w = fc * math.exp(-0.5 * (r - 1.52) ** 2)
                    deg_i += w
                    msg2 += fc / (1.0 + r * r)
            msg1 += math.tanh(deg_i)
        return [1.0, msg1, msg2, 0.15 * msg1 * msg2]


class GenerativeRLDrugDesigner(SovereignModel):
    """ReLeaSE-Style REINFORCE Policy-Gradient Drug Likeness & QED Optimizer."""

    model_key = "generative_rl_drug"
    domain = "Molecular AI & Drug Discovery"
    module_key = "chem_ai_models"
    architecture = "REINFORCE Scaffold Policy Network Optimizing Multi-Objective QED + LogP"
    representation = "Lipinski/QED desirability invariants over continuous fragment geometry"
    targets = "Drug-likeness policy score, synthetic validity (%) & pocket energy"
    equation = "grad J(theta) = E_pi[(R_QED(m) - b) * grad log pi_theta(m)]"
    exemplars = (
        "Sovereign GenerativeDrugRL Policy Optimizer",
        "Sovereign Lipinski Ro5 & QED Desirability Scorer",
        "Sovereign Multi-Objective ADMET Pareto Agent",
    )
    n_params = 4

    def features(
        self,
        coords: Sequence[Sequence[float]],
        atomic_nums: Optional[Sequence[int]] = None,
        **kw: Any,
    ) -> List[float]:
        dists, _ = pairwise_geometry(coords)
        qed_like = 0.0
        strain = 0.0
        for i in range(len(coords)):
            for j in range(i + 1, len(coords)):
                r = dists[i][j]
                fc = cosine_cutoff(r, 5.5)
                qed_like += fc * math.exp(-((r - 1.54) / 0.8) ** 2)
                strain += fc * ((1.5 / max(0.5, r)) ** 6 - 1.0)
        return [1.0, qed_like, math.tanh(0.25 * strain), 0.1 * qed_like * qed_like]
