# Atomistic Quantum Lab — Agent Map (<900 B)
Do NOT grep `data/`, `studio/`, or `evidence/fixtures/`. Use MCP or `--agent` JSON (100x fewer tokens).
- MCP: `aql-mcp` (`python -m atomistic_lab.mcp_server`) -> `repo_map`, `engines`, `run_engine`, `search_blueprints`, `recommend_workflow`, `audit_suite`.
- CLI: `aql map --agent`, `aql engines --agent`, `aql run <engine> --agent`, `aql optimize all --agent`.
- 9 Engines (`src/atomistic_lab/engines/`): `quantum_dft`, `force_fields`, `sqm_vibronic`, `coarse_grained`, `enhanced_sampling`, `qmmm_bio`, `catalysis_kinetics`, `quantum_phenomena`, `quantum_turbulence`.
- ML & Notebooks: `src/atomistic_lab/ml_suite.py`, `notebooks/01..05_*.ipynb` + `notebooks/verify_notebooks.py`.
- Verify: `ruff check . && pytest -q && python notebooks/verify_notebooks.py && node tests/test_web.cjs`
