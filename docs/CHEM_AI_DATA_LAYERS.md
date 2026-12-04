# OpenChem-Supercharged Molecular AI & Data Layers (`atomistic_lab.chem_ai`)

Implements OpenChem-compatible SMILES sequence, molecular graph, protein-ligand DTI, and generative RL drug-design pipelines running in pure Python 3.10+ (dynamically accelerated with RDKit and PyTorch when installed):

- **SMILES Data Layer (`smiles_data_layer.py`)**: `tokenize_smiles`, `SmilesTokenizer`, `SmilesEnumerator` (DFS graph randomization), `SmilesDataset` (split, padding, batches).
- **Graph & Descriptor Layer (`graph_data_layer.py`)**: `smiles_to_graph`, `MolecularGraph` (`D^-1/2(A+I)D^-1/2` normalized Laplacian & 10-dim node attributes), `compute_descriptors` (MW matching RDKit `< 0.05 Da`, LogP, TPSA, HBD/HBA, Lipinski Ro5, QED), `circular_fingerprint`, `tanimoto_similarity`, `GraphDataset`, `SmilesProteinDataset`, `SiameseDataset`.
- **Models (`models.py`)**: `Smiles2Label`, `Graph2Label` (2-layer GCN), `MoleculeProtein2Label` (Kinase DTI), `SiameseDrugNet`, and `GenerativeDrugRL` (REINFORCE policy gradient).

```bash
aql chemai --smiles "CC(=O)Oc1ccccc1C(=O)O" --agent
```
