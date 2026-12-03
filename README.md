# Atomistic Quantum Lab

**A sovereign, browser-native WebGL2 3D scientific workbench and unified 7-engine computational chemistry, quantum dynamics, and biomolecular ML platform — engineered from first principles with zero external repo dependencies.**

[![Live 3D Studio](https://img.shields.io/badge/OPEN-3D%20WEBGL2%20STUDIO-113b31?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/)
[![186 Sovereign Methods](https://img.shields.io/badge/METHODS-186%20BLUEPRINTS-1e4d92?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/methods.html)
[![3D Protein QM/MM](https://img.shields.io/badge/3D%20QM%2FMM-1MBO%20%2B%201UBQ-0f766e?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/structure.html)
[![7-Oracle CI & Evidence](https://img.shields.io/badge/ORACLES-7%2F7%20VERIFIED-b85627?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/evidence.html)
[![Open Quickstart in Colab](https://img.shields.io/badge/COLAB-GPU%20QUICKSTART-f59e0b?style=for-the-badge)](https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/Atomistic_Quantum_Lab_Quickstart.ipynb)
[![Offline Studio ZIP](https://img.shields.io/badge/OFFLINE-STANDALONE%20ZIP-334155?style=for-the-badge)](https://tun539.github.io/Atomistic-Quantum-Lab/atomistic-quantum-lab-offline.zip)

---

## Why This Platform Replaces Fragmented External Repos

Traditional computational chemistry tooling forces scientists to clone dozens of isolated, incompatible repositories that lack cross-scale coupling, out-of-distribution (OOD) uncertainty quantification, or interactive 3D inspection. **Atomistic Quantum Lab** re-architects **all 7 major computational domains** and **186 sovereign method blueprints** under one unified, oracle-verified codebase hosted and executed natively inside this repository:

```mermaid
flowchart LR
  P[PDB 1MBO / 1UBQ & Custom CIF] --> E[7 Sovereign Engines: Quantum DFT / E3 MLIP / SQM MQB / FlowCG / WT-MetaD / Polarizable QMMM / Sabatier]
  E --> W[Hardware WebGL2 3D Viewport & 4 Workbenches]
  E --> V[7 Independent CI Oracles: ASE PySCF QuTiP pymatgen RDKit Biopython PyBaMM]
  E --> M[aql-mcp + AGENTS.md + .aiignore: 100x Fewer Agent Tokens]
```

---

## 1. Seven Sovereign Physics & ML Engines

| # | Engine (`aql run <id>`) | What Legacy Approaches Missed | Our Sovereign Upgrade & 3D Scene | CI Oracle Gate |
|---|---|---|---|---|
| 1 | `quantum_dft` | Isolated RHF/VMC loops break at bond dissociation without fractional-spin feedback or orbital visuals | Exact contracted STO-3G H₂ FCI + Slater–Jastrow VMC cusp + Neural-XC mixing + 2-qubit UCCSD VQE + **3D orbital lobes (`+ψ/-ψ`)** | **PySCF** `scf.RHF` & `fci.FCI` |
| 2 | `force_fields` | Static RMSE fails catastrophically on strained OOD lattices with no epistemic warning | 32-atom Cu `2×2×2` FCC analytic forces + rotational covariance (`<1e-12`) + dynamical Hessian phonon DOS + D-optimal active DFT filter + **3D force vectors** | **ASE** central finite-diff & covariance |
| 3 | `sqm_vibronic` | Adiabatic tight-binding overlooks non-adiabatic conical intersection wavepacket branching | SCC tight-binding gap + 2-state × 4-mode MQB Lindblad propagation + 2-spin Heisenberg–Zeeman entanglement + **3D `(Q1, Q6, E)` conical PES mesh** | **QuTiP** `mesolve` parity |
| 4 | `coarse_grained` | Unconstrained CG potentials lose Boltzmann population weights and all-atom backbone geometry | Temperature-steerable flow-matching over `(φ, ψ)` wells + divergence-free force matching synced with **`1UBQ` 8 Å Cα contacts** | **RDKit** & **Biopython** (`1UBQ`) |
| 5 | `enhanced_sampling` | Standard equilibrium MD remains trapped inside one free-energy basin | Side-by-side trapped BAOAB Langevin vs **2D Müller–Brown Well-Tempered Metadynamics** + Kramers escape + **3D Gaussian hill terrain** | Boltzmann & Kramers barrier check |
| 6 | `qmmm_bio` | Mechanical embedding misses enzyme pocket polarization around transition metals | Induced-dipole polarizable QM/MM shell on real **`1MBO` Oxymyoglobin (`Fe-Heme-O₂-His64-His93`)** + `Chen2020` SPM/DFN battery model | **Biopython** (`1MBO`) & **PyBaMM** |
| 7 | `catalysis_kinetics` | Static adsorption energy tables ignore coverage-dependent BEP volcano shifts | Self-consistent Sabatier microkinetic TOF solver + BEP scaling + **3D Pt/Cu(111)–CO\* slab** geometry | **pymatgen** `CN` & **ASE** |

---

## 2. Four Interactive WebGL2 3D Workbenches

- **[3D Simulation Studio](https://tun539.github.io/Atomistic-Quantum-Lab/index.html)**: Hardware-accelerated Z-buffered **WebGL2** renderer (`#version 300 es`, Phong specular lighting, cavity AO, translucent 3D potential/orbital surfaces, pointer orbit, atom picking, automatic 2D depth-sorted fallback), synchronized SVG parity plots, Okabe–Ito colorblind switch, `EN/VI` toggle, `Ctrl+K` quick jump, 30s guided tour, and SHA-256 tamper-evident packets.
- **[186 Sovereign Method Blueprints](https://tun539.github.io/Atomistic-Quantum-Lab/methods.html)**: Searchable matrix covering all `7` categories and `16` method families — each documenting the legacy failure mode, sovereign architectural fix, side-by-side comparisons, internal launcher into the 3D simulator, and BibTeX/JSON exports pointing solely to this repo.
- **[3D Protein–Ligand QM/MM Lab](https://tun539.github.io/Atomistic-Quantum-Lab/structure.html)**: Interactive 3D Catmull–Rom protein ribbons and stick ligands for experimental **`1MBO`** (`153` residues, `65` QM pocket atoms) and **`1UBQ`** (`76` residues), local `.pdb`/`.cif` drag-and-drop parser, interactive `R_qm` boundary sphere slider (`3.5–9.0 Å`), `8 Å` Cα contact matrix, and CSV/PDB export.
- **[7-Oracle CI & SHA-256 Vault](https://tun539.github.io/Atomistic-Quantum-Lab/evidence.html)**: Live oracle verification ledger (`ASE`, `PySCF`, `QuTiP`, `pymatgen`, `RDKit`, `Biopython`, `PyBaMM`), deterministic AI workflow recommender, Colab JSON overlay, and cryptographically hashed SHA-256 reproducibility packets.

---

## 3. 60-Second Quickstart, AI Agent MCP & GSoC 2027

### Local Python CLI (Zero Heavy Build Lag)
```sh
pip install -e ".[dev]"
ruff check .
pytest -q
aql map --agent
aql run qmmm_bio --param qm_radius_ang=6.5 --agent
aql recommend bio --agent
```

### AI Coding Agents (`aql-mcp`, 100× Fewer Tokens)
Connect any MCP client (`stdio` JSON-RPC 2.0) to `aql-mcp` (`python -m atomistic_lab.mcp_server`):
- Exposes `6` structured tools: `repo_map`, `engines`, `run_engine`, `search_blueprints`, `recommend_workflow`, `audit_suite`.
- Controlled context surface via [`AGENTS.md`](./AGENTS.md) (`< 900 B`), [`.aiignore`](./.aiignore), [`llms.txt`](https://tun539.github.io/Atomistic-Quantum-Lab/llms.txt), and [`llms-full.txt`](https://tun539.github.io/Atomistic-Quantum-Lab/llms-full.txt).

### Full 7-Oracle Scientific Verification Suite
```sh
pip install -e ".[science]"
python evidence/verify_science.py
python scripts/build_site.py --out _site
node scripts/verify_live_chrome.cjs _site
```

<!-- AQL_CATALOG_START -->
- **Sovereign Engines:** 7 (`quantum_dft`, `force_fields`, `sqm_vibronic`, `coarse_grained`, `enhanced_sampling`, `qmmm_bio`, `catalysis_kinetics`)
- **Method Blueprints:** 186 sovereign blueprints in `data/method_blueprints.json`
- **Verification Oracles:** 8 gates in `studio/prds/benchmarks.prd.json`
- **Live Studio:** https://tun539.github.io/Atomistic-Quantum-Lab/
<!-- AQL_CATALOG_END -->

---

[Architecture](./docs/ARCHITECTURE.md) · [MCP & Token Guide](./docs/COPILOT_MCP.md) · [Playbook](./PLAY.md) · [GSoC 2027 & Contributing](./CONTRIBUTING.md) · [CITATION.cff](./CITATION.cff)
