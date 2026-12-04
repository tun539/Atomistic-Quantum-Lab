# Atomistic Quantum Lab — Agent Map (<900 B)
Do NOT grep `data/`, `studio/`, or `evidence/fixtures/`. Use MCP or `--agent` JSON (>500x fewer tokens).
- MCP: `aql-mcp` (`repo_map`, `engines`, `run_engine`, `search_blueprints`, `inspect_3d_model`, `recommend_workflow`, `audit_suite`).
- CLI: `aql map --agent`, `aql model MACE --agent`, `aql benchmark --agent`, `aql optimize all --agent`.
- 9 Engines: `quantum_dft`, `force_fields`, `sqm_vibronic`, `coarse_grained`, `enhanced_sampling`, `qmmm_bio`, `catalysis_kinetics`, `quantum_phenomena`, `quantum_turbulence`.
- 200 Unique 3D Models + 8 Cloud Colab/Jupyter/LLM Notebooks: `notebooks/01..07_*.ipynb` + `notebooks/verify_notebooks.py`.
- Verify: `ruff check . && pytest -q && python notebooks/verify_notebooks.py && node tests/test_web.cjs`
