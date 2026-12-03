# MCP Server & 100× Token Reduction Protocol (`aql-mcp`)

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

1. `repo_map` — Returns live studio URLs, engine IDs, oracle list, and exact source entrypoints.
2. `engines` — Lists all 7 Sovereign Engines with parameter controls, legacy limitations, and upgrades.
3. `run_engine` — Executes any physics/ML solver (`quantum_dft`, `force_fields`, `sqm_vibronic`, `coarse_grained`, `enhanced_sampling`, `qmmm_bio`, `catalysis_kinetics`) returning KPIs, metrics, and compact telemetry.
4. `search_blueprints` — Instant inverted-index search across all 186 method blueprints by keyword, family, subsection, engine, or tag.
5. `recommend_workflow` — Recommends optimal sovereign engine, compute budget, CLI command, and verifier oracle for a physical system (`battery`, `bio`, `crystal`, `quantum`, `catalysis`).
6. `audit_suite` — Reports live codebase self-checks and external oracle coverage.
