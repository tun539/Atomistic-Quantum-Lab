# Architecture — Atomistic Quantum Lab v2.0.0

## 1. Twelve Unified Sovereign Engines (`src/atomistic_lab/engines/`)

| Engine | Replaces & Upgrades | 3D WebGL2 Scene | Independent Oracle |
|---|---|---|---|
| `quantum_dft` | Isolated RHF/VMC/DFT/VQE loops | 3D orbital lobes (`+psi/-psi`), Mulliken spin | **PySCF** STO-3G RHF & FCI |
| `force_fields` | Static MLIPs lacking OOD error bars | 32-atom FCC crystal, Hessian forces | **ASE** central-diff forces |
| `sqm_vibronic` | Adiabatic SQM missing conical intersections | Pyrazine 3D ring + PES conical mesh | **QuTiP** Lindblad parity |
| `coarse_grained` | Unconstrained CG lacking backmapping | `1UBQ` C-alpha backbone & CG flow chain | **Biopython** `1UBQ` parity |
| `enhanced_sampling` | Kinetically trapped equilibrium MD | 3D Muller-Brown terrain + WT-MetaD hills | Kramers & Boltzmann parity |
| `qmmm_bio` | Fixed-charge QM/MM embeddings | `1MBO` Fe-Heme-O2 QM shell + Pt/H2O EDL | **Biopython** & **PyBaMM** |
| `catalysis_kinetics` | Static binding tables without coverage | 3x3 FCC slab + adsorbed CO*/O* complex | **pymatgen** & **RDKit** |
| `quantum_phenomena` | Static quantum phase diagrams | 13 live quantum modes (Chern, Majorana, Floquet) | **QuTiP** Bell & `R+T=1` |
| `quantum_turbulence` | Classical Navier-Stokes missing `kappa=h/m` | 3D vortex tangle, driven BEC, soliton | **2D Split-Step FFT GPE** |
| `qml_hybrid` | Heavy external PQC/Cirq stacks | Multi-qubit PQC gates + Bloch readout | Parameter-Shift vs Adjoint + Kraus |
| `quantum_ft_qec` | Disjoint Q# samples without live QEC/QRE | 3x3 rotated surface-code stabilizer lattice | Steane QEC + QPE + FeMoco QRE |
| `chemai_drug` | Fragile legacy SMILES/RDKit-only scripts | Parsed 3D drug ring + H-bond pocket | **RDKit** MW (`<0.05 Da`) parity |

## 2. Core Domain Packages (`src/atomistic_lab/`)
- `models/`: **28 runnable PyTorch/Python architectures** across **10 domain modules** covering **260/260 blueprints** (`docs/MODEL_ZOO.md`).
- `qml/`: Statevector + Kraus density-matrix simulator, `ParameterShiftDifferentiator`, `AdjointDifferentiator`, `RotosolveOptimizer`, `SPSAOptimizer`, `QCNNModel`, `QAOAMaxCut`, `diagnose_barren_plateau` (`docs/QUANTUM_ML_GUIDE.md`).
- `qstack/`: `parse_fcidump_text`, `jordan_wigner_hamiltonian`, `bravyi_kitaev_parity_map`, `run_qpe_eigenphase`, `simulate_bitflip_code`, `steane_713_syndrome_check`, `estimate_resources`, CHSH/Grover/Shor (`docs/FT_QUANTUM_QEC_GUIDE.md`).
- `chem_ai/`: `SmilesTokenizer`, `SmilesEnumerator`, `SmilesDataset`, `MolecularGraph`, `compute_descriptors`, `circular_fingerprint`, `Smiles2Label`, `Graph2Label`, `MoleculeProtein2Label`, `SiameseDrugNet`, `GenerativeDrugRL` (`docs/CHEM_AI_DATA_LAYERS.md`).
- `tutorials/`: **12 self-verifying interactive Katas** (`docs/BEGINNER_TUTORIALS.md`) backing `studio/tutorials.html`.

## 3. WebGL2 3D Studio & Static Pipeline (`studio/` + `scripts/build_site.py`)
- `studio/scene3d_200.js`: Maps **260 blueprints** across **27 3D systems** + overlays + palettes.
- `scripts/build_site.py`: Stamps all **5 Studio pages** (`index.html`, `methods.html`, `structure.html`, `evidence.html`, `tutorials.html`) plus machine-readable endpoints (`llms.txt`, `llms-full.txt`, `catalog.json`, `catalog.csv`, `catalog.bib`, `sitemap.xml`, `robots.txt`, `build-info.json`, `atomistic-quantum-lab-offline.zip`).
