# MCP Server & 100× Token Reduction Protocol (`aql-mcp`)

- **Source Repo:** https://github.com/tun539/Atomistic-Quantum-Lab
- **Install Guide:** [`ENVIRONMENT_SETUP.md`](../ENVIRONMENT_SETUP.md)

## Quick Connect (`stdio` JSON-RPC 2.0)

```json
{
  "mcpServers": {
    "atomistic-quantum-lab": {
      "command": "aql-mcp"
    }
  }
}
```

## 6 Compact MCP Tools

1. `repo_map` — Returns live studio URLs, engine IDs, and the 7-category / 16-subsection taxonomy.
2. `engines` — Lists all **9 Sovereign Engines** (`quantum_dft`, `force_fields`, `sqm_vibronic`, `coarse_grained`, `enhanced_sampling`, `qmmm_bio`, `catalysis_kinetics`, `quantum_phenomena`, `quantum_turbulence`) with control schemas.
3. `run_engine` — Executes any physics/quantum solver returning KPIs, metrics, and compact telemetry.
4. `search_blueprints` — Instant inverted-index search across all **198 method blueprints** by keyword, family, subsection, engine, or tag.
5. `recommend_workflow` — Recommends optimal sovereign engine, tuned parameters, CLI command, and verifier oracle.
6. `audit_suite` — Runs all 9 engines and verifies physical & quantum conservation invariants.
