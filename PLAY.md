# Quickstart Playbook — Zero Dead-Time Workflows

- **Source Repo:** https://github.com/tun539/Atomistic-Quantum-Lab
- **Environment Setup:** [`ENVIRONMENT_SETUP.md`](./ENVIRONMENT_SETUP.md) (`./scripts/setup_env.sh` or `.\scripts\setup_env.ps1`)

## 1. Browser 3D Lab (Zero Install)
Open **https://tun539.github.io/Atomistic-Quantum-Lab/**:
- Explore **9 Sovereign Physics Engines** continuously animated in WebGL2 (`index.html`), including **Quantum Theory (9 live phenomena)** and **Quantum Turbulence (3 vortex/BEC regimes)**.
- Pause/Play physics (`Pause Sim`) or change speed (`1.0x`/`2.0x`/`0.5x`) independently of 60 FPS **Auto-Spin**.
- Inspect **1MBO Oxymyoglobin Fe-Heme-O₂** & **1UBQ** QM/MM active pockets (`structure.html`).
- Filter, compare & export all **199 Sovereign Method Blueprints** (`methods.html`) and audit **9 CI Oracles** (`evidence.html`).

## 2. Python CLI, Agent Mode & ML/Quantum Optimizers
```sh
pip install -e ".[dev,ml]"
aql map --agent
aql engines --agent
aql optimize all --agent
aql run quantum_phenomena --param phenomenon=entanglement --agent
aql run quantum_turbulence --param regime=bec_cylinder --agent
jupyter lab notebooks/
```

## 3. Colab & Official Runtime Prerequisites
See [`ENVIRONMENT_SETUP.md`](./ENVIRONMENT_SETUP.md) for official install docs (`Python`, `uv`, `Node.js`, `PySCF`, `QuTiP`, `ASE`, `pymatgen`, `RDKit`, `Biopython`, `PyBaMM`) and Colab GPU JSON bridging.
