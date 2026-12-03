# Atomistic Quantum Lab — Agent Map (<900 B)
Do NOT grep `data/`, `studio/`, or `evidence/fixtures/` first. Use MCP or `--agent` JSON (100x fewer tokens).
- MCP: `aql-mcp` (`python -m atomistic_lab.mcp_server`) -> `repo_map`, `engines`, `run_engine`, `search_blueprints`, `recommend_workflow`, `audit_suite`.
- CLI: `aql map --agent`, `aql engines --agent`, `aql run quantum_dft --agent`, `aql search equivariant --agent`, `aql recommend battery --agent`.
- 7 Engines (`src/atomistic_lab/engines/`): `quantum_dft`, `force_fields`, `sqm_vibronic`, `coarse_grained`, `enhanced_sampling`, `qmmm_bio`, `catalysis_kinetics`.
- 7 Oracles (`evidence/verify_science.py`): ASE, PySCF, QuTiP, pymatgen, RDKit, Biopython (`1MBO`+`1UBQ`), PyBaMM.
- Verify: `ruff check . && pytest -q && node tests/test_web.cjs && python scripts/build_site.py --out _site`
