# MCP Server & 500× Token Reduction Protocol (`aql-mcp`)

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

## 14 Compact MCP Tools

1. `repo_map` — Returns live studio URLs, engine IDs, and the 10-category taxonomy.
2. `engines` — Lists all **12 Sovereign Engines** with control schemas.
3. `run_engine` — Executes any physics, QML, QEC, or Drug AI engine returning compact telemetry.
4. `search_blueprints` — Inverted-index search across all **260 3D method blueprints**.
5. `inspect_3d_model` — Compact `<350`-token 3D visual spec, code URL, Colab link & CLI command.
6. `list_model_zoo` — Lists all **28 runnable model architectures** across 10 modules (260/260 covered).
7. `train_model` — Trains & SE(3)-verifies any model class, blueprint name, or `all` (28 classes).
8. `recommend_workflow` — Recommends optimal sovereign engine, tuned parameters & oracle verifier.
9. `audit_suite` — Runs all 12 engines and verifies physical, quantum & chemical invariants.
10. `run_qml_lab` — Runs Parameter-Shift/Adjoint gradients, Kraus noise, QCNN, Rotosolve & barren plateaus.
11. `estimate_quantum_resources` — Computes logical/physical qubits, surface-code distance `d` & runtime for `H2`..`FeMoco`.
12. `run_qec_or_algorithm` — Runs 3-qubit/Steane `[[7,1,3]]` QEC or CHSH/Grover/Shor/QPE algorithms.
13. `run_chemai_smiles_graph` — Runs SMILES/Graph QSAR, Kinase DTI, Lipinski/QED & REINFORCE Drug RL.
14. `run_beginner_tutorial` — Lists or runs-and-verifies any of the **12 Beginner Katas**.
