# Atomistic Quantum Lab

![Atomistic Quantum Lab · 260 Sovereign 3D Quantum, ML & Drug AI Models](docs/assets/aql-banner.svg)

**Open, hardware-accelerated WebGL2 PBR scientific workbench & AI dry-lab platform by [`tun539`](https://github.com/tun539/Atomistic-Quantum-Lab) uniting 260 distinct interactive 3D models, 28 runnable SE(3)/Quantum Python+PyTorch architectures across 10 modules (`src/atomistic_lab/models/`), 12 physics & AI engines (including Hybrid QML, Fault-Tolerant Quantum/QEC & OpenChem SMILES/Graph Drug AI), 12 Interactive Beginner Katas, 12 cloud Google Colab / Jupyter notebooks, and 12 CI verification oracles.**

[![Open Live 3D Studio](https://img.shields.io/badge/LIVE%20STUDIO-260%203D%20MODELS-0b5d4b?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/)
[![Beginner Katas](https://img.shields.io/badge/TUTORIALS-12%20INTERACTIVE%20KATAS-16a34a?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/tutorials.html)
[![Browse 260 Methods](https://img.shields.io/badge/CATALOG-260%20METHODS-0053d6?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/methods.html)
[![Model Zoo 28 Classes](https://img.shields.io/badge/MODEL%20ZOO-28%20PYTORCH%20CLASSES-0891b2?style=for-the-badge)](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/08_Sovereign_Model_Zoo_PyTorch_Benchmarks.ipynb)
[![Open in Codespaces](https://img.shields.io/badge/CLOUD-CODESPACES-1f2937?style=for-the-badge)](https://codespaces.new/tun539/Atomistic-Quantum-Lab)
[![Download Offline App](https://img.shields.io/badge/DOWNLOAD-OFFLINE%20ZIP-1e3a8a?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/atomistic-quantum-lab-offline.zip)

[Beginner Academy (`docs/BEGINNER_TUTORIALS.md`)](docs/BEGINNER_TUTORIALS.md) · [Model Zoo (`docs/MODEL_ZOO.md`)](docs/MODEL_ZOO.md) · [Hybrid QML (`docs/QUANTUM_ML_GUIDE.md`)](docs/QUANTUM_ML_GUIDE.md) · [FT-Quantum & QEC (`docs/FT_QUANTUM_QEC_GUIDE.md`)](docs/FT_QUANTUM_QEC_GUIDE.md) · [OpenChem Drug AI (`docs/CHEM_AI_DATA_LAYERS.md`)](docs/CHEM_AI_DATA_LAYERS.md) · [Architecture (`docs/ARCHITECTURE.md`)](docs/ARCHITECTURE.md) · [MCP (`docs/COPILOT_MCP.md`)](docs/COPILOT_MCP.md)

---

## 60-Second Beginner & Cloud Onboarding (90% Faster Time-to-Insight)

| Path | Setup Time | What You Get Immediately |
|---|---|---|
| **1. Beginner Academy & Live Sandboxes** | 0 sec | [tutorials.html](https://tun539.github.io/Atomistic-Quantum-Lab/tutorials.html): Live SMILES/Graph playground, PQC Parameter-Shift & Kraus sandbox, FeMoco QRE calculator & **12 Interactive Katas** |
| **2. Zero-Install 3D Studio** | 0 sec | WebGL2 PBR workbench across all **260 unique 3D models**, Beginner Mode banner, Okabe-Ito palette & SHA-256 packets at [tun539.github.io/Atomistic-Quantum-Lab](https://tun539.github.io/Atomistic-Quantum-Lab/) |
| **3. Zero-Install Google Colab GPU/CPU** | 10 sec | Launch any of the **12 Cloud Colab Notebooks** below to run real PyTorch Neural-XC, PQC/QCNN, Steane QEC/FeMoco QRE, and SMILES/Graph DTI & RL |
| **4. Local CLI, MCP & Katas** | 30 sec | `pip install -e ".[dev,ml]" && aql tutorial run all --agent && aql models --agent` |

---

## 12 Sovereign Computational Chemistry, Quantum & Molecular AI Engines (260 Models)

- **1–7. Core Atomistic & Bio Stack**: `quantum_dft` (STO-3G FCI/RHF/VMC/UCCSD-VQE), `force_fields` (SO(3) Cu phonon & D-optimal AL), `sqm_vibronic` (conical intersection MQB Lindblad), `coarse_grained` (1UBQ flow backmapping), `enhanced_sampling` (WT-MetaD Kramers escape), `qmmm_bio` (1MBO polarizable QM/MM + Chen2020 SPM/DFN), `catalysis_kinetics` (Pt(111) Sabatier volcano).
- **8–9. Quantum Theory & Turbulence**: `quantum_phenomena` (13 live quantum/topological modes) & `quantum_turbulence` (3D vortex tangles, driven BEC, Kelvin reconnection, GPE dark soliton).
- **10. Hybrid Quantum ML (`qml_hybrid`, `atomistic_lab.qml`)**: Parameter-Shift & reverse-mode Adjoint differentiators (`parity < 1e-15`), exact Kraus density-matrix channels (`Tr(rho)=1`), `RotosolveOptimizer`, `SPSAOptimizer`, `QCNNModel`, `QAOAMaxCut`, Barren-Plateau mitigation & PyTorch `to_torch_layer()`.
- **11. Fault-Tolerant Quantum Chemistry, QEC & QRE (`quantum_ft_qec`, `atomistic_lab.qstack`)**: `FCIDUMP` ingestion, Jordan-Wigner & Bravyi-Kitaev $O(\log N)$ fermions, 7-ancilla H2 QPE, Fermi-Hubbard, CHSH/Grover/Shor-15, 3-qubit & Steane `[[7,1,3]]` QEC recovery (`fidelity = 1.0`), Surface Code thresholds, and Azure-grade physical-qubit QRE (`H2`..`FeMoco`).
- **12. OpenChem Molecular AI & Drug Discovery (`chemai_drug`, `atomistic_lab.chem_ai`)**: Pure-Python `SmilesTokenizer`, `SmilesEnumerator` DFS augmentation, `MolecularGraph` normalized Laplacian, exact RDKit-parity descriptors (`MW`, `LogP`, `TPSA`, `Lipinski Ro5`, `QED`), `Smiles2Label`, 2-layer `Graph2Label` GCN, `MoleculeProtein2Label` Kinase DTI, `SiameseDrugNet`, and `GenerativeDrugRL`.

---

## Cloud Google Colab, JupyterLab & LLM Notebook Suite (12 Notebooks Verified in Cloud CI)

| # | Notebook | Focus | Cloud Launch |
|---|---|---|---|
| 00 | `notebooks/Atomistic_Quantum_Lab_Quickstart.ipynb` | Master sweep + all optimizers | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/Atomistic_Quantum_Lab_Quickstart.ipynb) |
| 01 | `notebooks/01_Quantum_DFT_NeuralXC_VQE_DL.ipynb` | H2 FCI/RHF, PyTorch Neural-XC, UCCSD-VQE | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/01_Quantum_DFT_NeuralXC_VQE_DL.ipynb) |
| 02 | `notebooks/02_Equivariant_MLIP_ActiveLearning_Suite.ipynb` | SO(3) Cu forces, D-optimal AL & WT-MetaD | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/02_Equivariant_MLIP_ActiveLearning_Suite.ipynb) |
| 03 | `notebooks/03_Quantum_Dynamics_Lindblad_Turbulence_DL.ipynb` | Lindblad MQB & 2D Split-Step FFT GPE | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/03_Quantum_Dynamics_Lindblad_Turbulence_DL.ipynb) |
| 04 | `notebooks/04_Biomolecular_CG_Flow_QMMM_Battery_AI.ipynb` | 1UBQ flow CG, 1MBO QM/MM & Battery PINN | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/04_Biomolecular_CG_Flow_QMMM_Battery_AI.ipynb) |
| 05 | `notebooks/05_RL_Catalysis_Quantum_Control_Suite.ipynb` | UCB1 Sabatier RL & REINFORCE BEC Control | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/05_RL_Catalysis_Quantum_Control_Suite.ipynb) |
| 06 | `notebooks/06_LLM_Agent_Autonomous_DryLab_Workflow.ipynb` | 14-tool MCP (`aql-mcp`) + Sovereign Agent Loop | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/06_LLM_Agent_Autonomous_DryLab_Workflow.ipynb) |
| 07 | `notebooks/07_200_3D_Quantum_Models_Visual_Explorer.ipynb` | All 260 unique 3D models + gallery export | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/07_200_3D_Quantum_Models_Visual_Explorer.ipynb) |
| 08 | `notebooks/08_Sovereign_Model_Zoo_PyTorch_Benchmarks.ipynb` | All 28 runnable PyTorch/SE(3) classes across 10 modules | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/08_Sovereign_Model_Zoo_PyTorch_Benchmarks.ipynb) |
| 09 | `notebooks/09_Hybrid_Quantum_ML_PQC_QCNN_Noise.ipynb` | Parameter-Shift/Adjoint PQC, Kraus Noise, QCNN & QAOA | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/09_Hybrid_Quantum_ML_PQC_QCNN_Noise.ipynb) |
| 10 | `notebooks/10_Fault_Tolerant_Quantum_QEC_Resource_Estimation.ipynb` | FCIDUMP JW/QPE, Steane QEC, Shor & FeMoco QRE | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/10_Fault_Tolerant_Quantum_QEC_Resource_Estimation.ipynb) |
| 11 | `notebooks/11_OpenChem_SMILES_Graph_DTI_RL_DrugDesign.ipynb` | SmilesTokenizer, Enumerator, Graph2Label, DTI & RL | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/11_OpenChem_SMILES_Graph_DTI_RL_DrugDesign.ipynb) |

<!-- AQL_CATALOG_START -->
- **Sovereign Engines:** 12 (`quantum_dft`, `force_fields`, `sqm_vibronic`, `coarse_grained`, `enhanced_sampling`, `qmmm_bio`, `catalysis_kinetics`, `quantum_phenomena`, `quantum_turbulence`, `qml_hybrid`, `quantum_ft_qec`, `chemai_drug`)
- **Method Blueprints:** 260 sovereign blueprints in `data/method_blueprints.json`
- **Verification Oracles:** 12 gates in `studio/prds/benchmarks.prd.json`
- **Live Studio:** https://tun539.github.io/Atomistic-Quantum-Lab/
<!-- AQL_CATALOG_END -->
