# Contributing & GSoC 2027 Guide — Atomistic Quantum Lab

This repository is engineered for zero dead-time onboarding and reproducible scientific computation across computational chemistry, materials science, biophysics, and quantum dynamics.

## 60-Second Onboarding

```sh
pip install -e ".[dev]"
ruff check .
pytest -q
aql map --agent
aql run quantum_dft --agent
```

## Sovereign Design Rules

1. **Zero External Repo Dependencies/Links**: Every simulation kernel, benchmark, 3D scene, and documentation asset lives and executes inside `tun539/Atomistic-Quantum-Lab`.
2. **Physics First & Oracle Parity**: New methods belong in `src/atomistic_lab/engines/` and must add an independent numerical check in `evidence/verify_science.py`.
3. **Agent Token Discipline (`100x` Lean Context)**: Keep `AGENTS.md` `< 900 B`, keep `.aiignore` up to date, and route coding agents through `aql-mcp` or `aql <cmd> --agent`.
4. **3D Studio & WebGL2 Fidelity**: Every new engine must export `scene3d` coordinates cleanly rendered in `studio/mol3d_webgl.js`.

## GSoC 2027 & Research Project Tracks

1. Differentiable Neural-XC DFT & Periodic Slater–Jastrow VMC Solvers
2. Uncertainty-Guided uMLIP Distillation & Anharmonic Phonon Dispersion
3. Open-Quantum Conical Intersection Tensor Networks & Driven Vibronic Spectra
4. Polarizable Electrostatic QM/MM Protein–Ligand Binding (`1MBO` / mmCIF pipelines)
