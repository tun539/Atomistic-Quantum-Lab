# Atomistic Quantum Lab

**A sovereign, browser-native WebGL2 3D scientific workbench and unified 9-engine computational chemistry, quantum theory, vortex turbulence, and biomolecular ML platform — built, repaired, and hosted under `tun539`.**

[![GitHub Repository](https://img.shields.io/badge/GITHUB-tun539%2FAtomistic--Quantum--Lab-181717?style=for-the-badge&logo=github)](https://github.com/tun539/Atomistic-Quantum-Lab)
[![Live 3D Studio](https://img.shields.io/badge/OPEN-3D%20WEBGL2%20STUDIO-113b31?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/)
[![199 Sovereign Methods](https://img.shields.io/badge/METHODS-199%20BLUEPRINTS-1e4d92?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/methods.html)
[![3D Protein QM/MM](https://img.shields.io/badge/3D%20QM%2FMM-1MBO%20%2B%201UBQ-0f766e?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/structure.html)
[![9-Oracle CI & Evidence](https://img.shields.io/badge/ORACLES-VERIFIED%20IN%20CI-b85627?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/evidence.html)
[![Open Quickstart in Colab](https://img.shields.io/badge/COLAB-6%20ML%2FQUANTUM%20SUITES-f59e0b?style=for-the-badge)](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/Atomistic_Quantum_Lab_Quickstart.ipynb)
[![Offline Studio ZIP](https://img.shields.io/badge/OFFLINE-STANDALONE%20ZIP-334155?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/atomistic-quantum-lab-offline.zip)

[GitHub Repository (`tun539/Atomistic-Quantum-Lab`)](https://github.com/tun539/Atomistic-Quantum-Lab) · [CompChem Hub Mirror](https://github.com/tun539/Atomistic-Machine-Learning-for-Computational-Chemistry) · [Environment & Tool Setup (`ENVIRONMENT_SETUP.md`)](ENVIRONMENT_SETUP.md) · [Quick Start (`PLAY.md`)](PLAY.md) · [MCP & Agent Protocol (`docs/COPILOT_MCP.md`)](docs/COPILOT_MCP.md) · [GSoC 2027 Track (`CONTRIBUTING.md`)](CONTRIBUTING.md)

---

## Why This Platform Replaces Fragmented Upstream Repos

Traditional computational chemistry & quantum codebases scatter fragile scripts across incompatible third-party repos with broken installations, typos, diverging integrators, and zero real-time 3D visualization. **Atomistic Quantum Lab** captures **all 187 curated atomistic ML/DFT/Force-Field/SQM/CG/Sampling/QMMM architectures** plus **Quantum Theory 9-Lab & 3D Quantum Turbulence** (`199` blueprints total), enriches every entry with its authentic scientific representation & target, fixes numerical & documentation bugs in-house, and runs **9 live 60 FPS WebGL2 engines** + **6 dual Colab/Jupyter ML/DL/RL notebooks** natively under **`tun539/Atomistic-Quantum-Lab`**:

```mermaid
flowchart LR
  P[PDB 1MBO / 1UBQ & Quantum Fields] --> E[9 Sovereign Engines: 7 Atomistic-ML + 9-Lab Quantum Theory + Quantum Turbulence]
  N[6 Colab & Jupyter ML/DL/RL Notebooks] <-->|"PyTorch / VQE / Active-FF / GPE JSON"| E
  E --> W[Hardware WebGL2 Additive Glow Viewport & 4 Workbenches]
  E --> V[Independent CI Oracles: ASE PySCF QuTiP pymatgen RDKit Biopython PyBaMM Split-Step GPE]
  E --> M[aql-mcp + AGENTS.md + .aiignore: 100x Fewer Agent Tokens]
```

---

## 1. Nine Sovereign Physics, Chemistry & Quantum Engines

| # | Engine (`aql run <id>`) | Upstream Bug Fixed In-House | Live Animated 3D Scene & Upgrade | CI Oracle Gate |
|---|---|---|---|---|
| 1 | `quantum_dft` | RHF spin-symmetry collapse at stretched H₂ | Dynamic H₂ vibration + STO-3G FCI + Slater–Jastrow VMC + VQE Rabi lobes | **PySCF** `scf.RHF` & `fci.FCI` |
| 2 | `force_fields` | OOD lattice blowup & zero Hessian safety | 32-atom Cu `3×3×3` phonon normal-mode Verlet dynamics + force vectors | **ASE** central FD & SE(3) |
| 3 | `sqm_vibronic` | Adiabatic PES misses conical branching | Animated MQB wavepacket descending `S1→S0` cone + Larmor SMM precession | **QuTiP** `mesolve` parity |
| 4 | `coarse_grained` | Unconstrained CG loses Boltzmann populations | Live `1UBQ` Cα elastic breathing + score-guided flow backmapping | **RDKit** & **Biopython** |
| 5 | `enhanced_sampling` | Trapped equilibrium MD misses barriers | Live Gaussian bias growth in Basin A; WT-MetaD escaping over saddle | **BAOAB** & Kramers check |
| 6 | `qmmm_bio` | Mechanical embedding ignores pocket polarization | Real `1MBO` (`153` res, `Fe-Heme-O₂`) breathing + induced dipoles + battery DFN | **Biopython** & **PyBaMM** |
| 7 | `catalysis_kinetics` | Static binding tables ignore coverage shifts | Coverage-dependent Sabatier volcano + reactive `Pt/Cu(111)` CO\* desorption | **pymatgen** `CN` & **ASE** |
| 8 | `quantum_phenomena` | Static diagrams hide phase interference & `E=V0` singularities | Interactive **3×3 Quantum Theory Lab**: Superposition, Entanglement, Wave-Particle, Tunneling, Uncertainty, Quantization, Spin, Hilbert Space & Virtual Particles | **QuTiP** Bell & `R+T=1` unitarity |
| 9 | `quantum_turbulence` | Navier-Stokes lacks `κ=h/m` & explicit GPE explodes at cores | **3 Live Turbulence Regimes**: `3D Vortex Tangle Box`, `5-Stage Driven BEC Cylinder`, `Vortex Funnel` + Kolmogorov `k^(-5/3)→k^(-3)` | **Split-Step FFT GPE** & Vinen ODE |

---

## 2. Google Colab & Local Jupyter ML / AI / DL / Quantum Suite (6 Notebooks)

Every notebook detects whether it is running on **Google Colab** (GPU/CPU auto-bootstrap) or locally in **JupyterLab** (`pip install -e ".[dev,ml]" && jupyter lab notebooks/`), executes shared optimizers in `src/atomistic_lab/ml_suite.py` + PyTorch neural networks, exports `aql-colab-*.json` for 3D WebGL2 Studio import, and is verified continuously by `python notebooks/verify_notebooks.py`:

| Notebook | Models, ML/DL/RL & Quantum Workflows | Launch in Google Colab | Local Jupyter File |
|---|---|---|---|
| **00. Master Quickstart** | All 9 Sovereign Engines + all 5 optimizers + Studio JSON bridge | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/Atomistic_Quantum_Lab_Quickstart.ipynb) | [`Atomistic_Quantum_Lab_Quickstart.ipynb`](./notebooks/Atomistic_Quantum_Lab_Quickstart.ipynb) |
| **01. Quantum DFT & VQE** | PyTorch Neural-XC residual net (`0.5..3.0 Å`), UCCSD-VQE optimizer (`<1e-4 Ha`) & Tunneling `R+T=1` | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/01_Quantum_DFT_NeuralXC_VQE_DL.ipynb) | [`01_Quantum_DFT_NeuralXC_VQE_DL.ipynb`](./notebooks/01_Quantum_DFT_NeuralXC_VQE_DL.ipynb) |
| **02. Equivariant MLIP & Sampling** | SO(3) force committee ensemble UQ, D-optimal active DFT reduction (`50-75%`) & WT-MetaD | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/02_Equivariant_MLIP_ActiveLearning_Suite.ipynb) | [`02_Equivariant_MLIP_ActiveLearning_Suite.ipynb`](./notebooks/02_Equivariant_MLIP_ActiveLearning_Suite.ipynb) |
| **03. Quantum Dynamics & Turbulence DL** | MQB Lindblad trace conservation, Bell concurrence opt, 2D Split-Step GPE vortices & cascade net | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/03_Quantum_Dynamics_Lindblad_Turbulence_DL.ipynb) | [`03_Quantum_Dynamics_Lindblad_Turbulence_DL.ipynb`](./notebooks/03_Quantum_Dynamics_Lindblad_Turbulence_DL.ipynb) |
| **04. Bio CG Flow & QM/MM Battery** | `1UBQ` flow-matching contacts, `1MBO` polarizable Fe-Heme QM/MM & Chen2020 DFN PINN | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/04_Biomolecular_CG_Flow_QMMM_Battery_AI.ipynb) | [`04_Biomolecular_CG_Flow_QMMM_Battery_AI.ipynb`](./notebooks/04_Biomolecular_CG_Flow_QMMM_Battery_AI.ipynb) |
| **05. Deep RL Catalysis & BEC Control** | UCB1 Sabatier volcano search (`Pt/Cu(111)`) & REINFORCE policy gradient BEC vortex control | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/05_RL_Catalysis_Quantum_Control_Suite.ipynb) | [`05_RL_Catalysis_Quantum_Control_Suite.ipynb`](./notebooks/05_RL_Catalysis_Quantum_Control_Suite.ipynb) |

---

## 3. Environment Setup, Official Tools & Quickstart

Full OS setup scripts (`scripts/setup_env.sh`, `scripts/setup_env.ps1`), Jupyter/PyTorch instructions, Windows vs Linux notes, and links to official runtimes (**[Python](https://www.python.org/downloads/)**, **[uv](https://docs.astral.sh/uv/)**, **[PyTorch](https://pytorch.org/)**, **[JupyterLab](https://jupyter.org/)**, **[Node.js](https://nodejs.org/)**, **[Chrome](https://www.google.com/chrome/)**, **[PySCF](https://pyscf.org/)**, **[QuTiP](https://qutip.org/)**, **[ASE](https://wiki.fysik.dtu.dk/ase/)**, **[pymatgen](https://pymatgen.org/)**, **[RDKit](https://www.rdkit.org/)**, **[Biopython](https://biopython.org/)**, **[PyBaMM](https://www.pybamm.org/)**) live in **[`ENVIRONMENT_SETUP.md`](./ENVIRONMENT_SETUP.md)**.

### 60-Second Local Run (`CLI`, `MCP` & `ML Suite`)
```sh
git clone https://github.com/tun539/Atomistic-Quantum-Lab.git
cd Atomistic-Quantum-Lab
pip install -e ".[dev,ml]"
ruff check . && pytest -q
aql optimize all --agent
python notebooks/verify_notebooks.py
jupyter lab notebooks/
```

<!-- AQL_CATALOG_START -->
- **Sovereign Engines:** 9 (`quantum_dft`, `force_fields`, `sqm_vibronic`, `coarse_grained`, `enhanced_sampling`, `qmmm_bio`, `catalysis_kinetics`, `quantum_phenomena`, `quantum_turbulence`)
- **Method Blueprints:** 199 sovereign blueprints in `data/method_blueprints.json`
- **Verification Oracles:** 9 gates in `studio/prds/benchmarks.prd.json`
- **Live Studio:** https://tun539.github.io/Atomistic-Quantum-Lab/
<!-- AQL_CATALOG_END -->

---

[Environment Setup](./ENVIRONMENT_SETUP.md) · [Architecture](./docs/ARCHITECTURE.md) · [MCP & Token Guide](./docs/COPILOT_MCP.md) · [Playbook](./PLAY.md) · [GSoC 2027 & Contributing](./CONTRIBUTING.md) · [CITATION.cff](./CITATION.cff)
