# Quickstart Playbook — Zero Dead-Time Workflows

- **Source Repo:** https://github.com/tun539/Atomistic-Quantum-Lab
- **Environment Setup:** [`ENVIRONMENT_SETUP.md`](./ENVIRONMENT_SETUP.md) (`./scripts/setup_env.sh` or `.\scripts\setup_env.ps1`)

## 1. Browser 3D Lab (Zero Install)
Open **https://tun539.github.io/Atomistic-Quantum-Lab/**:
- Explore **9 Sovereign Physics Engines** and all **200 Unique 3D Models** continuously animated in WebGL2 (`index.html`), including **13 Quantum & Topological modes** and **5 Quantum Turbulence regimes**.
- Pause/Play physics (`Pause Sim`), toggle overlays, or switch render quality (`Ultra PBR` / `HD` / `Eco`) independently of **Auto-Spin**.
- Inspect **1MBO Oxymyoglobin Fe-Heme-O2** & **1UBQ** QM/MM active pockets (`structure.html`).
- Filter, compare & launch Colab/LLM notebooks across all **200 Sovereign 3D Models** (`methods.html`) and audit **9 CI Oracles + 8 Cloud Notebooks** (`evidence.html`).

## 2. Python CLI, Agent Mode & ML/Quantum Optimizers
```sh
pip install -e ".[dev,ml]"
aql map --agent
aql model MACE --agent
aql benchmark --agent
aql optimize all --agent
jupyter lab notebooks/
```

## 3. Colab & Official Runtime Prerequisites
See [`ENVIRONMENT_SETUP.md`](./ENVIRONMENT_SETUP.md) for official install docs (`Python`, `uv`, `Node.js`, `PySCF`, `QuTiP`, `ASE`, `pymatgen`, `RDKit`, `Biopython`, `PyBaMM`) and Colab GPU JSON bridging.
