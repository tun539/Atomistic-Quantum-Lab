"""Sovereign OpenChem-Supercharged Molecular AI & Drug Discovery Suite."""

from typing import Any, Dict

from atomistic_lab.chem_ai.datasets import (
    DTI_KINASE_BENCH,
    HIV_TOX_BENCH,
    LOGP_BENCH,
    load_dataset,
)
from atomistic_lab.chem_ai.graph_data_layer import (
    GraphDataset,
    MolecularGraph,
    SiameseDataset,
    SmilesProteinDataset,
    circular_fingerprint,
    compute_descriptors,
    encode_protein_kmer,
    smiles_to_graph,
    tanimoto_similarity,
)
from atomistic_lab.chem_ai.models import (
    GenerativeDrugRL,
    Graph2Label,
    MoleculeProtein2Label,
    SiameseDrugNet,
    Smiles2Label,
)
from atomistic_lab.chem_ai.ms2_spectral import (
    adduct_precursor_mz,
    match_ms2_library,
    modified_cosine_score,
    run_ms2_benchmark,
)
from atomistic_lab.chem_ai.smiles_data_layer import (
    SmilesDataset,
    SmilesEnumerator,
    SmilesTokenizer,
    tokenize_smiles,
)

__all__ = [
    "LOGP_BENCH",
    "HIV_TOX_BENCH",
    "DTI_KINASE_BENCH",
    "load_dataset",
    "tokenize_smiles",
    "SmilesTokenizer",
    "SmilesEnumerator",
    "SmilesDataset",
    "MolecularGraph",
    "smiles_to_graph",
    "compute_descriptors",
    "circular_fingerprint",
    "tanimoto_similarity",
    "encode_protein_kmer",
    "GraphDataset",
    "SmilesProteinDataset",
    "SiameseDataset",
    "Smiles2Label",
    "Graph2Label",
    "MoleculeProtein2Label",
    "SiameseDrugNet",
    "GenerativeDrugRL",
    "adduct_precursor_mz",
    "modified_cosine_score",
    "match_ms2_library",
    "run_ms2_benchmark",
    "run_chemai_suite",
]


def run_chemai_suite(
    task: str = "all",
    smiles: str = "CC(=O)Oc1ccccc1C(=O)O",
    target_logp: float = 2.2,
    rl_steps: int = 18,
) -> Dict[str, Any]:
    """Run OpenChem SMILES/Graph data layers, QSAR/DTI training, Siamese & Generative RL."""
    if str(task).strip().lower() == "ms2":
        return run_ms2_benchmark()
    desc = compute_descriptors(smiles)
    aug = SmilesEnumerator().enumerate_many(smiles, n=3, seed=42)
    logp_raw = load_dataset("logp")
    smi_ds = SmilesDataset(logp_raw["smiles"], logp_raw["targets"], max_len=48, augment=False)
    s2l = Smiles2Label()
    s2l_metrics = s2l.fit_dataset(smi_ds, steps=55)

    g_ds = GraphDataset(logp_raw["smiles"], logp_raw["targets"])
    g2l = Graph2Label()
    g2l_metrics = g2l.fit_dataset(g_ds, steps=65)

    dti_raw = load_dataset("dti")
    dti_ds = SmilesProteinDataset(dti_raw["smiles"], dti_raw["proteins"], dti_raw["targets"])
    dti_metrics = MoleculeProtein2Label().fit_dataset(dti_ds, steps=60)

    siamese = SiameseDrugNet().score_pair(smiles, "O=C(O)c1ccccc1O")
    rl_res = GenerativeDrugRL(target_logp=target_logp).optimize(steps=rl_steps)

    passed = (
        bool(desc.get("valid"))
        and len(aug) >= 1
        and s2l_metrics["improved"]
        and g2l_metrics["improved"]
        and dti_metrics["improved"]
        and rl_res["reward_improved"]
        and rl_res["validity_pct"] >= 90.0
    )

    return {
        "schema": "aql-chemai/1",
        "task": task,
        "smiles": smiles,
        "passed": passed,
        "descriptors": desc,
        "augmented_smiles": aug,
        "smiles2label": s2l_metrics,
        "graph2label": g2l_metrics,
        "dti_model": dti_metrics,
        "siamese_aspirin_salicylic": siamese,
        "generative_rl": rl_res,
    }
