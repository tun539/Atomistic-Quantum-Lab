# Architecture — Atomistic Quantum Lab

## 1. Nine Unified Sovereign Engines (`src/atomistic_lab/engines/`)

| Engine | Replaces & Upgrades | 3D WebGL2 Scene | Independent Oracle |
|---|---|---|---|
| `quantum_dft` | Isolated RHF/VMC/DFT/VQE loops | 3D orbital lobes (`+psi/-psi`), Mulliken spin vectors | **PySCF** STO-3G RHF & FCI |
| `force_fields` | Static black-box MLIPs lacking OOD error bars | 32-atom FCC crystal, uncertainty glow, force vectors | **ASE** central-diff forces & Hessian |
| `sqm_vibronic` | Adiabatic SQM missing conical intersections | Pyrazine 3D ring + `(Q1,Q6,E)` PES conical mesh | **QuTiP** `mesolve` Lindblad parity |
| `coarse_grained` | Unconstrained CG potentials lacking backmapping | Synchronized `1UBQ` C-alpha backbone & CG flow chain | **Biopython** `1UBQ` contact parity |
| `enhanced_sampling` | Kinetically trapped equilibrium MD | 3D Muller-Brown terrain + WT-MetaD bias hills | Analytical Kramers & Boltzmann parity |
| `qmmm_bio` | Fixed-charge mechanical QM/MM embeddings | `1MBO` protein ribbon + Fe-Heme-O2 QM shell + Pt/H2O EDL | **Biopython** (`1MBO` Fe-O1) & **PyBaMM** |
| `catalysis_kinetics` | Static binding tables without coverage kinetics | 3x3 FCC slab + adsorbed CO*/O* complex | **ASE** & **RDKit** ETKDG conformers |
| `quantum_phenomena` | Static diagrams hiding quantum phase dynamics | 13 live quantum modes (incl. Chern Hall, Majorana, Floquet, Transmon) | **QuTiP** Bell & transfer-matrix T+R=1 |
| `quantum_turbulence` | Classical Navier-Stokes missing quantized circulation | 5 regimes: 3D vortex tangle, driven BEC, drain, Kelvin reconnection, soliton | **2D Split-Step FFT GPE** & Vinen ODE |

## 7. Sovereign Model Zoo (`src/atomistic_lab/models/`)
- 19 runnable PyTorch / pure-Python E(3)-invariant & SO(3)-equivariant architectures organized in 7 modules (`quantum_chemistry.py`, `force_fields.py`, `semi_empirical.py`, `coarse_grained.py`, `enhanced_sampling.py`, `qmmm.py`, `quantum_physics.py`) covering 200/200 blueprints (`docs/MODEL_ZOO.md`).

## 8. Pooled WebGL2 Engine, 200-Model 3D Compiler & Static Pipeline (`studio/` + `scripts/build_site.py`)
- `studio/mol3d_webgl.js`: Pooled typed-array WebGL2 PBR renderer (`bufferSubData`, sphere LUTs, Fresnel clouds, ACES tone mapping, `Ultra`/`HD`/`Eco` quality modes) + 2D fallback.
- `studio/scene3d_200.js`: Data-driven procedural 3D compiler mapping all **200 blueprints** across **24 physical/quantum systems** + **10 overlays** + **8 palettes** with unique visual signatures and beginner guides.
- `scripts/build_site.py`: Builds all 4 standalone Studio pages (`index.html`, `methods.html`, `structure.html`, `evidence.html`) plus machine-readable endpoints (`llms.txt`, `llms-full.txt`, `catalog.json`, `catalog.csv`, `catalog.bib`, `sitemap.xml`, `robots.txt`, `build-info.json`, `atomistic-quantum-lab-offline.zip`).
