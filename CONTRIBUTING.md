# Contributing & GSoC 2027 Guide — Atomistic Quantum Lab

**Repository:** https://github.com/tun539/Atomistic-Quantum-Lab
**Setup Prerequisites:** [`ENVIRONMENT_SETUP.md`](./ENVIRONMENT_SETUP.md)

This repository is engineered for zero dead-time onboarding and reproducible scientific computation across computational chemistry, quantum mechanics, superfluid turbulence, materials science, and biophysics.

## 60-Second Onboarding

```sh
git clone https://github.com/tun539/Atomistic-Quantum-Lab.git
cd Atomistic-Quantum-Lab
pip install -e ".[dev]"
ruff check .
pytest -q
aql map --agent
aql run quantum_phenomena --agent
```

## Sovereign Design Rules

1. **In-House Ownership & Bug Fixes**: Adapted methods and fixes belong directly inside `tun539/Atomistic-Quantum-Lab` with zero outbound links to third-party git repos. Link only official runtime/tool setup documentation (`ENVIRONMENT_SETUP.md`) and `tun539` repositories.
2. **Physics First & Oracle Parity**: New methods belong in `src/atomistic_lab/engines/` and must add an independent numerical check in `evidence/verify_science.py`.
3. **Agent Token Discipline (`100x` Lean Context)**: Keep `AGENTS.md` `< 900 B`, keep `.aiignore` up to date, and route coding agents through `aql-mcp` or `aql <cmd> --agent`.
4. **3D Studio & WebGL2 Fidelity**: Every engine must stream continuous time-dependent scenes cleanly via `studio/mol3d_webgl.js`.

## GSoC 2027 & Research Project Tracks

1. Differentiable Neural-XC DFT & Periodic Slater–Jastrow VMC Solvers (`quantum_dft`)
2. Uncertainty-Guided uMLIP Distillation & Anharmonic Phonon Dispersion (`force_fields`)
3. Open-Quantum Conical Intersection & 9-Phenomena Variational Solvers (`sqm_vibronic`, `quantum_phenomena`)
4. 3D Gross-Pitaevskii Split-Step Vortex Tangle & Driven BEC Turbulence (`quantum_turbulence`)
5. Polarizable Electrostatic QM/MM Protein–Ligand Binding (`1MBO` / mmCIF pipelines)
