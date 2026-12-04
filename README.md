# Atomistic Quantum Lab

**A sovereign, browser-native WebGL2 3D scientific workbench and unified 9-engine computational chemistry, quantum theory, vortex turbulence, and biomolecular ML platform — built, repaired, and hosted under `tun539`.**

[![GitHub Repository](https://img.shields.io/badge/GITHUB-tun539%2FAtomistic--Quantum--Lab-181717?style=for-the-badge&logo=github)](https://github.com/tun539/Atomistic-Quantum-Lab)
[![Live 3D Studio](https://img.shields.io/badge/OPEN-3D%20WEBGL2%20STUDIO-113b31?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/)
[![198 Sovereign Methods](https://img.shields.io/badge/METHODS-198%20BLUEPRINTS-1e4d92?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/methods.html)
[![3D Protein QM/MM](https://img.shields.io/badge/3D%20QM%2FMM-1MBO%20%2B%201UBQ-0f766e?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/structure.html)
[![9-Oracle CI & Evidence](https://img.shields.io/badge/ORACLES-VERIFIED%20IN%20CI-b85627?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/evidence.html)
[![Open Quickstart in Colab](https://img.shields.io/badge/COLAB-GPU%20QUICKSTART-f59e0b?style=for-the-badge)](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/Atomistic_Quantum_Lab_Quickstart.ipynb)
[![Offline Studio ZIP](https://img.shields.io/badge/OFFLINE-STANDALONE%20ZIP-334155?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/atomistic-quantum-lab-offline.zip)

[GitHub Repository (`tun539/Atomistic-Quantum-Lab`)](https://github.com/tun539/Atomistic-Quantum-Lab) · [CompChem Hub Mirror](https://github.com/tun539/Atomistic-Machine-Learning-for-Computational-Chemistry) · [Environment & Tool Setup (`ENVIRONMENT_SETUP.md`)](ENVIRONMENT_SETUP.md) · [Quick Start (`PLAY.md`)](PLAY.md) · [MCP & Agent Protocol (`docs/COPILOT_MCP.md`)](docs/COPILOT_MCP.md) · [GSoC 2027 Track (`CONTRIBUTING.md`)](CONTRIBUTING.md)

---

## Why This Platform Replaces Fragmented Upstream Repos

Traditional computational chemistry & quantum codebases scatter fragile scripts across incompatible third-party repos with broken installations, diverging integrators, and zero real-time 3D visualization. **Atomistic Quantum Lab** takes every domain cleanly in-house — fixing numerical bugs (RHF dissociation collapse, tunneling `E = V0` singularities, explicit GPE vortex blowups, symplectic MD drift, 21-column mmCIF failures) and unifying **9 live 60 FPS WebGL2 engines** + **198 runnable method blueprints** directly inside **`tun539/Atomistic-Quantum-Lab`**:

```mermaid
flowchart LR
  P[PDB 1MBO / 1UBQ & Quantum Fields] --> E[9 Sovereign Engines: 7 Atomistic-ML + 9-Lab Quantum Theory + Quantum Turbulence]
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

## 2. Interactive Controls & Real-Time WebGL2 Studio

- **3D Simulation Studio** (`https://tun539.github.io/Atomistic-Quantum-Lab/`): Additive neon WebGL2 glow shader + Phong lighting + cavity AO + 2D software fallback, independent **Auto-Spin** (60 FPS camera orbit), **Pause/Play Sim** (30 Hz real-time physics ticks), **Speed** (`1.0x`/`2.0x`/`0.5x`), pointer atom picking, Okabe–Ito colorblind switch, `EN/VI`, `Ctrl+K`, 30s guided tour, and SHA-256 tamper-evident packets.
- **198 Method Blueprints (`methods.html`)**: Side-by-side upstream bug/gap vs sovereign fix hosted inside [`tun539/Atomistic-Quantum-Lab`](https://github.com/tun539/Atomistic-Quantum-Lab) with CLI runner flags & direct WebGL2 launch.
- **3D Structure & QM/MM (`structure.html`)**: Real `1MBO` (`153` residues) & `1UBQ` (`76` residues) with B-factor elastic breathing, local `.pdb`/`.cif` dropzone, `R_qm` slider, and `8 Å` Cα contact maps.
- **Oracle Evidence & Copilot (`evidence.html`)**: Live CI verification ledger, deterministic workflow recommender, Colab JSON bridge, and SHA-256 vault.

---

## 3. Environment Setup, Official Tools & Quickstart

Detailed OS installers (`scripts/setup_env.sh`, `scripts/setup_env.ps1`), Windows/Linux wheel notes, and links to official runtimes (**[Python](https://www.python.org/downloads/)**, **[uv](https://docs.astral.sh/uv/)**, **[Node.js](https://nodejs.org/)**, **[Chrome](https://www.google.com/chrome/)**, **[PySCF](https://pyscf.org/)**, **[QuTiP](https://qutip.org/)**, **[ASE](https://wiki.fysik.dtu.dk/ase/)**, **[pymatgen](https://pymatgen.org/)**, **[RDKit](https://www.rdkit.org/)**, **[Biopython](https://biopython.org/)**, **[PyBaMM](https://www.pybamm.org/)**) are documented in **[`ENVIRONMENT_SETUP.md`](./ENVIRONMENT_SETUP.md)**.

### 60-Second Local Run (`pip install -e ".[dev]"`)
```sh
git clone https://github.com/tun539/Atomistic-Quantum-Lab.git
cd Atomistic-Quantum-Lab
pip install -e ".[dev]"
ruff check . && pytest -q
aql map --agent
aql run quantum_phenomena --param phenomenon=tunneling --agent
aql run quantum_turbulence --param regime=vortex_box --agent
```

### AI Coding Agents (`aql-mcp` — 100x Token Reduction)
Connect any MCP client (`stdio` JSON-RPC 2.0) to `aql-mcp` (`python -m atomistic_lab.mcp_server`) with [`AGENTS.md`](./AGENTS.md) (`< 900 B`), [`.aiignore`](./.aiignore), and [`llms.txt`](https://tun539.github.io/Atomistic-Quantum-Lab/llms.txt).

<!-- AQL_CATALOG_START -->
- **Sovereign Engines:** 9 (`quantum_dft`, `force_fields`, `sqm_vibronic`, `coarse_grained`, `enhanced_sampling`, `qmmm_bio`, `catalysis_kinetics`, `quantum_phenomena`, `quantum_turbulence`)
- **Method Blueprints:** 198 sovereign blueprints in `data/method_blueprints.json`
- **Verification Oracles:** 9 gates in `studio/prds/benchmarks.prd.json`
- **Live Studio:** https://tun539.github.io/Atomistic-Quantum-Lab/
<!-- AQL_CATALOG_END -->

---

[Environment Setup](./ENVIRONMENT_SETUP.md) · [Architecture](./docs/ARCHITECTURE.md) · [MCP & Token Guide](./docs/COPILOT_MCP.md) · [Playbook](./PLAY.md) · [GSoC 2027 & Contributing](./CONTRIBUTING.md) · [CITATION.cff](./CITATION.cff)
