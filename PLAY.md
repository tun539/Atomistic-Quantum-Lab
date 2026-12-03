# Quickstart Playbook — Zero Dead-Time Workflows

## 1. Browser 3D Lab (Zero Install)
Open **https://tun539.github.io/Atomistic-Quantum-Lab/**:
- Explore **7 Sovereign Physics Engines** in interactive WebGL2 3D (`index.html`).
- Inspect **1MBO Oxymyoglobin Fe-Heme-O₂** & **1UBQ** QM/MM active pockets or drag-and-drop any `.pdb`/`.cif` (`structure.html`).
- Filter & compare all **186 Sovereign Method Blueprints** (`methods.html`).
- Audit all **7 Independent CI Oracles** and export SHA-256 Evidence Packets (`evidence.html`).

## 2. Python CLI & Agent Mode
```sh
pip install -e ".[dev]"
aql map --agent
aql engines --agent
aql run quantum_dft --param r_ang=2.2 --agent
aql run qmmm_bio --param qm_radius_ang=6.5 --agent
aql recommend bio --agent
```

## 3. Colab, Databricks & GPU Scaling
- Export any `aql run <engine> --out sim.json` payload or execute `notebooks/Atomistic_Quantum_Lab_Quickstart.ipynb` on Colab GPU/TPU or Databricks Serverless Compute, then drop the resulting JSON directly into the Studio importer to render interactive 3D curves and SHA-256 packets.
- In Antigravity / Mol* structural workflows, pair local `.cif` structures (`evidence/fixtures/1MBO.cif`, `1UBQ.cif`) with `load_structure`, `highlight_region`, and `annotate_region`.
