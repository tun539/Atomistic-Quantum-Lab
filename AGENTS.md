# Atomistic Quantum Lab — Agent Map (<900 B)
Do NOT grep `data/`, `studio/`, or `evidence/fixtures/`. Use MCP or `--agent` JSON (>500x fewer tokens).
- MCP (`aql-mcp`, 9 tools): `repo_map`, `engines`, `run_engine`, `search_blueprints`, `inspect_3d_model`, `list_model_zoo`, `train_model`, `recommend_workflow`, `audit_suite`.
- CLI: `aql models --agent`, `aql train MACE --agent`, `aql model MACE --agent`, `aql benchmark --agent`.
- Model Zoo (`src/atomistic_lab/models/`): 19 architectures across 7 scientific modules covering 200/200 blueprints.
- 9 Engines (`src/atomistic_lab/engines/`) + 9 Cloud Notebooks (`notebooks/01..08_*.ipynb`).
- Verify: `ruff check . && pytest -q && python notebooks/verify_notebooks.py && node tests/test_web.cjs`
