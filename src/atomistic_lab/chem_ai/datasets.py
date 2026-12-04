"""Curated offline benchmark chemistry & Drug-Target Interaction (DTI) datasets."""

from typing import Any, Dict, List, Tuple

# (name, smiles, exp_logp)
LOGP_BENCH: List[Tuple[str, str, float]] = [
    ("Methanol", "CO", -0.77),
    ("Ethanol", "CCO", -0.31),
    ("Acetone", "CC(=O)C", -0.24),
    ("Metformin", "CN(C)C(=N)NC(=N)N", -1.43),
    ("Caffeine", "Cn1cnc2c1c(=O)n(C)c(=O)n2C", -0.07),
    ("Dopamine", "NCCc1ccc(O)c(O)c1", -0.98),
    ("Paracetamol", "CC(=O)Nc1ccc(O)cc1", 0.46),
    ("Pyridine", "c1ccncc1", 0.65),
    ("Phenol", "Oc1ccccc1", 1.46),
    ("Aspirin", "CC(=O)Oc1ccccc1C(=O)O", 1.19),
    ("Salicylic acid", "O=C(O)c1ccccc1O", 2.26),
    ("Benzene", "c1ccccc1", 2.13),
    ("Toluene", "Cc1ccccc1", 2.73),
    ("Chlorobenzene", "Clc1ccccc1", 2.84),
    ("Naphthalene", "c1ccc2ccccc2c1", 3.30),
    ("Ibuprofen", "CC(C)Cc1ccc(C(C)C(=O)O)cc1", 3.97),
    ("Naproxen", "COc1ccc2cc(C(C)C(=O)O)ccc2c1", 3.18),
    ("Diclofenac", "O=C(O)Cc1ccccc1Nc1c(Cl)cccc1Cl", 4.51),
]

# (name, smiles, binary_activity)
HIV_TOX_BENCH: List[Tuple[str, str, float]] = [
    ("Azidothymidine-core", "Cc1cn(C2CC(N=[N+]=[N-])C(CO)O2)c(=O)[nH]c1=O", 1.0),
    ("Caffeine", "Cn1cnc2c1c(=O)n(C)c(=O)n2C", 0.0),
    ("Aspirin", "CC(=O)Oc1ccccc1C(=O)O", 0.0),
    ("Chloroquine-core", "CCN(CC)CCCC(C)Nc1ccnc2cc(Cl)ccc12", 1.0),
    ("Sulfamethoxazole", "Cc1cc(NS(=O)(=O)c2ccc(N)cc2)no1", 1.0),
    ("Paracetamol", "CC(=O)Nc1ccc(O)cc1", 0.0),
    ("Ibuprofen", "CC(C)Cc1ccc(C(C)C(=O)O)cc1", 0.0),
    ("Rilpivirine-frag", "Cc1cc(Nc2ncnc3ccccc23)cc(C)c1", 1.0),
    ("Dopamine", "NCCc1ccc(O)c(O)c1", 0.0),
    ("Imatinib-frag", "Cc1ccc(NC(=O)c2ccccc2)cc1Nc1nccc(-c2cccnc2)n1", 1.0),
]

# (ligand_name, smiles, kinase_target, fasta_motif, pKd)
DTI_KINASE_BENCH: List[Tuple[str, str, str, str, float]] = [
    ("Imatinib-motif", "Cc1ccc(NC(=O)c2ccccc2)cc1Nc1nccc(-c2cccnc2)n1", "ABL1", "MDPKDFGKLGAGGQYVEVAVK", 8.4),
    ("Gefitinib-motif", "COc1cc2ncnc(Nc3ccc(F)c(Cl)c3)c2cc1O", "EGFR", "MRPSGTAGAALLKVKIPVAIK", 8.9),
    ("Erlotinib-motif", "C#Cc1cccc(Nc2ncnc3cc(OCC)c(OCC)cc23)c1", "EGFR", "MRPSGTAGAALLKVKIPVAIK", 8.6),
    ("Aspirin-ctrl", "CC(=O)Oc1ccccc1C(=O)O", "COX1", "MSRSLLLWFLLFLLLLPPLPV", 5.2),
    ("Caffeine-ctrl", "Cn1cnc2c1c(=O)n(C)c(=O)n2C", "ADORA2A", "MPIMGSSVYITVELAIAVLAI", 6.1),
    ("Roscovitine-motif", "CCc1nc(NCc2ccccc2)c2ncn(C(C)C)c2n1", "CDK2", "MENFQKVEKIGEGTYGVVYKA", 7.8),
]


def load_dataset(name: str = "logp") -> Dict[str, Any]:
    """Load built-in offline chemistry or DTI benchmark dataset."""
    key = str(name).strip().lower()
    if key == "hiv":
        return {
            "name": "hiv_tox",
            "names": [r[0] for r in HIV_TOX_BENCH],
            "smiles": [r[1] for r in HIV_TOX_BENCH],
            "targets": [r[2] for r in HIV_TOX_BENCH],
        }
    if key == "dti":
        return {
            "name": "dti_kinase",
            "names": [r[0] for r in DTI_KINASE_BENCH],
            "smiles": [r[1] for r in DTI_KINASE_BENCH],
            "proteins": [r[3] for r in DTI_KINASE_BENCH],
            "targets": [r[4] for r in DTI_KINASE_BENCH],
        }
    return {
        "name": "logp",
        "names": [r[0] for r in LOGP_BENCH],
        "smiles": [r[1] for r in LOGP_BENCH],
        "targets": [r[2] for r in LOGP_BENCH],
    }
