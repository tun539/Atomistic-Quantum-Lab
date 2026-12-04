# Atomistic Quantum Lab v2 — Agent Map (<900 B)
Do NOT grep `data/`, `studio/`, or `evidence/fixtures/`. Use MCP or `--agent` JSON (>500x fewer tokens).
- MCP (`aql-mcp`, 14 tools): `repo_map`, `engines`, `run_engine`, `search_blueprints`, `inspect_3d_model`, `list_model_zoo`, `train_model`, `recommend_workflow`, `audit_suite`, `run_qml_lab`, `estimate_quantum_resources`, `run_qec_or_algorithm`, `run_chemai_smiles_graph`, `run_beginner_tutorial`.
- CLI: `aql models`, `aql train MACE`, `aql qml`, `aql qstack`, `aql chemai`, `aql tutorial run all`.
- Code: `models/` (28 classes/10 modules, 260/260), `qml/`, `qstack/`, `chem_ai/`, `tutorials/` (12 katas).
- Verify: `ruff check . && pytest -q && python notebooks/verify_notebooks.py && node tests/test_web.cjs`
