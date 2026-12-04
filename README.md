# Atomistic Quantum Lab

![Atomistic Quantum Lab · 200 Sovereign 3D Quantum & Atomistic Models](docs/assets/aql-banner.svg)

**Open, hardware-accelerated WebGL2 PBR scientific workbench & AI dry-lab platform by [`tun539`](https://github.com/tun539/Atomistic-Quantum-Lab) uniting 200 distinct interactive 3D models, 19 runnable SE(3)/Quantum Python+PyTorch architectures across 7 scientific domain modules (`src/atomistic_lab/models/`), 9 physics engines, 9 cloud Google Colab / Jupyter / LLM Agent notebooks, and 9 CI verification oracles — with zero vendor lock-in.**

[![Open Live 3D Studio](https://img.shields.io/badge/LIVE%20STUDIO-200%203D%20MODELS-0b5d4b?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/)
[![Browse 200 Methods](https://img.shields.io/badge/CATALOG-200%20METHODS-0053d6?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/methods.html)
[![Model Zoo 19 Classes](https://img.shields.io/badge/MODEL%20ZOO-19%20PYTORCH%20CLASSES-0891b2?style=for-the-badge)](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/08_Sovereign_Model_Zoo_PyTorch_Benchmarks.ipynb)
[![Colab 200-Model 3D Explorer](https://img.shields.io/badge/COLAB-200%203D%20EXPLORER-c2410c?style=for-the-badge)](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/07_200_3D_Quantum_Models_Visual_Explorer.ipynb)
[![LLM Agent Colab](https://img.shields.io/badge/COLAB-LLM%20AGENT%20MCP-7c3aed?style=for-the-badge)](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/06_LLM_Agent_Autonomous_DryLab_Workflow.ipynb)
[![Open in Codespaces](https://img.shields.io/badge/CLOUD-CODESPACES-1f2937?style=for-the-badge)](https://codespaces.new/tun539/Atomistic-Quantum-Lab)
[![Download Offline App](https://img.shields.io/badge/DOWNLOAD-OFFLINE%20ZIP-1e3a8a?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/atomistic-quantum-lab-offline.zip)

[60s Quick Start (`PLAY.md`)](PLAY.md) · [Model Zoo Directory (`docs/MODEL_ZOO.md`)](docs/MODEL_ZOO.md) · [Environment & Official Runtimes (`ENVIRONMENT_SETUP.md`)](ENVIRONMENT_SETUP.md) · [Architecture (`docs/ARCHITECTURE.md`)](docs/ARCHITECTURE.md) · [MCP & LLM Copilot (`docs/COPILOT_MCP.md`)](docs/COPILOT_MCP.md) · [MIT License](LICENSE)

---

## 60-Second Cloud & Local Onboarding (90% Faster Time-to-Insight)

| Path | Setup Time | What You Get Immediately |
|------|------------|--------------------------|
| **1. Zero-Install Browser Studio** | 0 sec | Interactive WebGL2 PBR across all **200 unique 3D models**, beginner color legends, `Ultra/HD/Eco` quality toggle, and SHA-256 evidence packets at [tun539.github.io/Atomistic-Quantum-Lab](https://tun539.github.io/Atomistic-Quantum-Lab/) |
| **2. Zero-Install Google Colab GPU/CPU** | 10 sec | Launch any of the **8 Cloud Colab Notebooks** below to run real PyTorch Neural-XC, Committee MLIP UQ, 2D Split-Step FFT GPE, Battery PINN, Deep RL & MCP LLM Agents |
| **3. Local CLI, MCP & JupyterLab** | 30 sec | `pip install -e ".[dev,ml]" && aql benchmark --agent && jupyter lab notebooks/` |
| **4. GitHub Codespaces Cloud IDE** | 1 click | Pre-configured Python 3.12 + JupyterLab + Node 22 devcontainer via `.devcontainer/devcontainer.json` |

---

## 200 Sovereign 3D Quantum & Atomistic Models Across 9 Engines

Every entry across the curated atomistic ML taxonomy (181 upstream models cleaned of TOC duplicates + 19 Sovereign Quantum Theory, Turbulence & Interface models = **200 unique 3D models**) maps deterministically to a unique procedural 3D system + physics overlay + scientific palette + plain-English beginner guide:

- **1. Quantum Chemistry & Neural-XC (`quantum_dft`)**: STO-3G H2 FCI vs RHF, Slater-Jastrow VMC cusps, 2-qubit UCCSD-VQE (`err < 5e-5 Ha`), PySCF parity.
- **2. Equivariant Force Fields & Active Learning (`force_fields`)**: Cu `3x3x3` SO(3) phonon forces (`rot_err < 1e-13`), D-optimal DFT selection (`50%` calls saved), ASE & pymatgen checks.
- **3. SQM & Non-Adiabatic Vibronic MQB (`sqm_vibronic`)**: Coupled conical intersection sheets & QuTiP-verified Lindblad trace conservation (`< 1e-12`).
- **4. Coarse-Grained Flow & Backmapping (`coarse_grained`)**: Experimental `1UBQ` 76-residue trace, native contacts, RDKit stereo parity.
- **5. Enhanced Sampling (`enhanced_sampling`)**: Muller-Brown 3D PES + Well-Tempered Metadynamics BAOAB barrier escape (`19x` jump boost).
- **6. Polarizable QM/MM & Battery DFN (`qmmm_bio`)**: Experimental `1MBO` Fe-Heme-O2 polarizable shell + Electrified Pt/Water double layer + Chen2020 SPM vs DFN electrochemistry.
- **7. Catalysis Microkinetics (`catalysis_kinetics`)**: Pt(111) CO* slab + Sabatier volcano TOF microkinetics.
- **8. Quantum Theory 13-Mode Simulator (`quantum_phenomena`)**: Superposition, Bell entanglement, wave-particle duality, tunneling (`T+R=1`), uncertainty, Bohr quantization, spinor precession, Hilbert flow, Casimir vacuum cage, **Chern Hall chiral edge states**, **Majorana Kitaev zero modes**, **Floquet time-crystal**, and **Transmon circuit QED**.
- **9. Quantum Turbulence 5-Regime Simulator (`quantum_turbulence`)**: 3D quantized vortex tangles, driven BEC cylinder cascade, vortex core drain funnel, **Kelvin-wave reconnection**, and **3D GPE dark soliton** validated against Kolmogorov `k^(-5/3)` & unitary split-step GPE norm conservation.

---

## Cloud Google Colab, JupyterLab & LLM Notebook Suite (8 Notebooks Verified in Cloud CI)

| # | Notebook | ML / AI / Quantum Focus | Cloud Launch |
|---|----------|--------------------------|--------------|
| 00 | `notebooks/Atomistic_Quantum_Lab_Quickstart.ipynb` | 9-Engine sweep + all 5 optimizers + Studio JSON | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/Atomistic_Quantum_Lab_Quickstart.ipynb) |
| 01 | `notebooks/01_Quantum_DFT_NeuralXC_VQE_DL.ipynb` | H2 FCI/RHF, PyTorch Neural-XC, UCCSD-VQE & Tunneling | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/01_Quantum_DFT_NeuralXC_VQE_DL.ipynb) |
| 02 | `notebooks/02_Equivariant_MLIP_ActiveLearning_Suite.ipynb` | SO(3) Cu forces, D-optimal AL, Committee UQ & WT-MetaD | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/02_Equivariant_MLIP_ActiveLearning_Suite.ipynb) |
| 03 | `notebooks/03_Quantum_Dynamics_Lindblad_Turbulence_DL.ipynb` | Lindblad MQB, 2D Split-Step FFT GPE & Vinen Surrogate | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/03_Quantum_Dynamics_Lindblad_Turbulence_DL.ipynb) |
| 04 | `notebooks/04_Biomolecular_CG_Flow_QMMM_Battery_AI.ipynb` | 1UBQ flow CG, 1MBO polarizable QM/MM & Battery PINN | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/04_Biomolecular_CG_Flow_QMMM_Battery_AI.ipynb) |
| 05 | `notebooks/05_RL_Catalysis_Quantum_Control_Suite.ipynb` | UCB1 Sabatier RL & PyTorch REINFORCE BEC Control | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/05_RL_Catalysis_Quantum_Control_Suite.ipynb) |
| 06 | `notebooks/06_LLM_Agent_Autonomous_DryLab_Workflow.ipynb` | 9-tool MCP (`aql-mcp`) + Gemini/Sovereign Agent Loop | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/06_LLM_Agent_Autonomous_DryLab_Workflow.ipynb) |
| 07 | `notebooks/07_200_3D_Quantum_Models_Visual_Explorer.ipynb` | All 200 unique 3D models + mplot3d Quantum/Vortex figs | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/07_200_3D_Quantum_Models_Visual_Explorer.ipynb) |
| 08 | `notebooks/08_Sovereign_Model_Zoo_PyTorch_Benchmarks.ipynb` | All 19 runnable PyTorch/SE(3) architectures across 7 modules | [Open in Colab ↗](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/08_Sovereign_Model_Zoo_PyTorch_Benchmarks.ipynb) |

---

## Measured Efficiency, Model Training & CI Gates

```bash
pip install -e ".[dev,ml]"
aql models --agent           # 19 runnable architectures across 7 scientific modules (200/200 coverage)
aql train MACE --agent       # Train & verify E(3)/SO(3) force equivariance (<1e-9)
aql benchmark --agent        # >500x token reduction vs raw repo, >90x warm cache speedup
python notebooks/verify_notebooks.py --execute-all
```

<!-- AQL_CATALOG_START -->
- **Sovereign Engines:** 9 (`quantum_dft`, `force_fields`, `sqm_vibronic`, `coarse_grained`, `enhanced_sampling`, `qmmm_bio`, `catalysis_kinetics`, `quantum_phenomena`, `quantum_turbulence`)
- **Model Zoo:** 19 runnable PyTorch/Python architectures (`src/atomistic_lab/models/`) covering 200/200 blueprints
- **Method Blueprints:** 200 unique 3D models in `data/method_blueprints.json`
- **Cloud Notebooks:** 9 verified end-to-end in `cloud-notebooks-ml` CI
- **Verification Oracles:** 9 physics gates in `studio/prds/benchmarks.prd.json`
- **Live Studio:** https://tun539.github.io/Atomistic-Quantum-Lab/
<!-- AQL_CATALOG_END -->
