# Architecture — Atomistic Quantum Lab

## 1. Seven Unified Sovereign Engines (`src/atomistic_lab/engines/`)

| Engine | Replaces & Upgrades | 3D WebGL2 Scene | Independent Oracle |
|---|---|---|---|
| `quantum_dft` | Isolated RHF/VMC/DFT/VQE loops | 3D orbital lobes (`+ψ/-ψ`), Mulliken spin vectors | **PySCF** STO-3G RHF & FCI |
| `force_fields` | Static black-box MLIPs lacking OOD error bars | 32-atom FCC crystal, uncertainty glow, force vectors | **ASE** central-diff forces & Hessian |
| `sqm_vibronic` | Adiabatic SQM missing conical intersections | Pyrazine 3D ring + `(Q1,Q6,E)` PES conical mesh | **QuTiP** `mesolve` Lindblad parity |
| `coarse_grained` | Unconstrained CG potentials lacking backmapping | Synchronized `1UBQ` Cα backbone &CG flow chain | **Biopython** `1UBQ` contact parity |
| `enhanced_sampling` | Kinetically trapped equilibrium MD | 3D Müller–Brown terrain + WT-MetaD bias hills | Analytical Kramers & Boltzmann parity |
| `qmmm_bio` | Fixed-charge mechanical QM/MM embeddings | `1MBO` protein ribbon + Fe–Heme–O₂ QM shell + dipoles | **Biopython** (`1MBO` Fe–O₁) & **PyBaMM** |
| `catalysis_kinetics` | Static binding tables without coverage kinetics | 3×3 FCC slab + adsorbed CO*/O* complex | **ASE** & **RDKit** ETKDG conformers |

## 2. Browser WebGL2 & Static Bundle Pipeline (`studio/` + `scripts/build_site.py`)
- `studio/mol3d_webgl.js`: `#version 300 es` Z-buffered sphere, cylinder, vector cone, smooth biological ribbon, and translucent 3D potential/orbital surface mesh renderer with pointer orbit, picking, and graceful 2D fallback.
- `scripts/build_site.py`: Builds all 4 standalone Studio pages (`index.html`, `methods.html`, `structure.html`, `evidence.html`) plus machine-readable endpoints (`llms.txt`, `llms-full.txt`, `catalog.json`, `catalog.csv`, `catalog.bib`, `sitemap.xml`, `robots.txt`, `atomistic-quantum-lab-offline.zip`).
