"""Zero-dependency stdio JSON-RPC 2.0 MCP server for Atomistic Quantum Lab."""

import json
import sys
from typing import Any, Dict, Optional, Tuple

from atomistic_lab.chem_ai import compute_descriptors, run_chemai_suite
from atomistic_lab.copilot import recommend
from atomistic_lab.engines import run_engine
from atomistic_lab.method_matrix import agent_card, get_blueprint, search_blueprints, taxonomy_tree
from atomistic_lab.models import benchmark_all_models, benchmark_model, list_models
from atomistic_lab.qml import run_qml_suite
from atomistic_lab.qstack import estimate_resources, run_qstack_suite
from atomistic_lab.registry import PILLARS, REPO_SLUG, VERSION
from atomistic_lab.tutorials import list_tutorials, verify_all_tutorials, verify_tutorial

TOOLS: Tuple[Dict[str, Any], ...] = (
    {
        "name": "repo_map",
        "description": "Return repository metadata and the 10-category taxonomy.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
    },
    {
        "name": "engines",
        "description": "List all 12 sovereign computational physics, quantum & drug AI engines.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
    },
    {
        "name": "run_engine",
        "description": "Execute one of the 12 sovereign engines with optional parameter overrides.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "engine": {"type": "string", "enum": [p["id"] for p in PILLARS]},
                "params": {"type": "object"},
            },
            "required": ["engine"],
        },
    },
    {
        "name": "search_blueprints",
        "description": "Search all 200 sovereign 3D method blueprints via inverted token index.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "q": {"type": "string"},
                "cat": {"type": "string"},
                "sec": {"type": "string"},
                "engine": {"type": "string"},
                "tag": {"type": "string"},
                "limit": {"type": "integer", "default": 20},
            },
        },
    },
    {
        "name": "inspect_3d_model",
        "description": "Return a <350-token 3D architecture, Colab link, and CLI card for one of 200 models.",
        "inputSchema": {
            "type": "object",
            "properties": {"query": {"type": "string"}},
            "required": ["query"],
        },
    },
    {
        "name": "list_model_zoo",
        "description": "List all 28 runnable model architectures across 10 scientific domain modules.",
        "inputSchema": {
            "type": "object",
            "properties": {"domain": {"type": "string", "default": ""}},
        },
    },
    {
        "name": "train_model",
        "description": "Train and verify SE(3) rotation invariance for any model class, blueprint, or 'all'.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string"},
                "steps": {"type": "integer", "default": 15},
            },
            "required": ["query"],
        },
    },
    {
        "name": "recommend_workflow",
        "description": "Recommend optimal engine, tuned parameters, blueprints, and oracle verifier.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "system": {"type": "string", "default": "battery"},
                "budget": {"type": "string", "default": "cpu"},
                "query": {"type": "string", "default": ""},
                "limit": {"type": "integer", "default": 6},
            },
        },
    },
    {
        "name": "audit_suite",
        "description": "Execute all 12 sovereign engines at defaults and audit physical invariants.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
    },
    {
        "name": "run_qml_lab",
        "description": "Run hybrid PQC gradients, Kraus noise channels, QCNN, Rotosolve & barren plateaus.",
        "inputSchema": {
            "type": "object",
            "properties": {"mode": {"type": "string", "default": "all"}},
        },
    },
    {
        "name": "estimate_quantum_resources",
        "description": "Compute logical/physical qubits, distance d, T-count & runtime for FeMoco..H2.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "molecule": {"type": "string", "default": "FeMoco"},
                "algorithm": {"type": "string", "default": "double_factorized"},
                "hw_profile": {"type": "string", "default": "superconducting_1e-4"},
            },
        },
    },
    {
        "name": "run_qec_or_algorithm",
        "description": "Run 3-qubit/Steane QEC syndrome recovery or CHSH/Grover/Shor/QPE algorithms.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "task": {"type": "string", "default": "all"},
                "molecule": {"type": "string", "default": "FeMoco"},
            },
        },
    },
    {
        "name": "run_chemai_smiles_graph",
        "description": "Run SMILES/Graph QSAR, Kinase DTI, Lipinski/QED or REINFORCE generative RL.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "smiles": {"type": "string", "default": "CC(=O)Oc1ccccc1C(=O)O"},
                "task": {"type": "string", "default": "all"},
            },
        },
    },
    {
        "name": "run_beginner_tutorial",
        "description": "List or run-and-verify any of the 12 interactive beginner katas.",
        "inputSchema": {
            "type": "object",
            "properties": {"lesson_id": {"type": "string", "default": "all"}},
        },
    },
)


def _audit_suite() -> Dict[str, Any]:
    """Run all 12 sovereign engines and verify physical invariants."""
    results: Dict[str, Dict[str, Any]] = {}
    for p in PILLARS:
        eid = p["id"]
        results[eid] = run_engine(eid)

    qd = results["quantum_dft"]["metrics"]
    ff = results["force_fields"]["metrics"]
    sq = results["sqm_vibronic"]["metrics"]
    cg = results["coarse_grained"]["metrics"]
    es = results["enhanced_sampling"]["metrics"]
    qm = results["qmmm_bio"]["metrics"]
    ck = results["catalysis_kinetics"]["metrics"]
    qp = results["quantum_phenomena"]["metrics"]
    qt_m = results["quantum_turbulence"]["metrics"]
    qml_m = results["qml_hybrid"]["metrics"]
    qre_m = results["quantum_ft_qec"]["metrics"]
    ch_m = results["chemai_drug"]["metrics"]

    checks = {
        "quantum_fci_below_rhf": qd["fci_eh"] < qd["rhf_eh"],
        "force_field_rot_equivariant": ff["rot_equivariance_err"] < 1e-12,
        "mqb_trace_conserved": sq["trace_drift"] < 1e-7,
        "cg_1ubq_76_contacts": cg["native_contacts_8a"] > 100,
        "wtmd_beats_unbiased": es["wtmd_transitions"] > es["unbiased_transitions"],
        "qmmm_1mbo_fe_o1_bond": 1.75 <= qm["fe_o1_ang"] <= 1.95,
        "catalysis_sabatier_positive": ck["max_tof_s_inv"] > 0.0,
        "quantum_unitarity_and_heisenberg": (
            qp["unitarity_err"] < 1e-11 and qp["heisenberg_dx_dp_hbar"] >= 0.249
        ),
        "turbulence_kolmogorov_and_norm": (
            qt_m["vortex_line_density"] > 0.0 and qt_m["norm_conservation_err"] < 1e-11
        ),
        "qml_grad_parity_and_qcnn": (
            qml_m["grad_parity_err"] < 1e-10 and qml_m["qcnn_accuracy"] >= 0.85
        ),
        "ft_qec_fidelity_and_chsh": (
            qre_m["bitflip_fidelity"] == 1.0 and qre_m["chsh_win_prob"] > 0.8
        ),
        "chemai_rl_validity": ch_m["rl_validity_pct"] >= 90.0,
    }
    return {
        "schema": "aql-audit/1",
        "passed": all(checks.values()),
        "checks": checks,
        "timings_ms": {eid: res["elapsed_ms"] for eid, res in results.items()},
    }


def _call_tool(name: str, args: Dict[str, Any]) -> Any:
    """Dispatch a single MCP tool call."""
    if name == "repo_map":
        return taxonomy_tree()
    if name == "engines":
        return {"schema": "aql-engines/1", "total": len(PILLARS), "engines": list(PILLARS)}
    if name == "run_engine":
        engine_id = str(args.get("engine", ""))
        params = args.get("params") or {}
        if not isinstance(params, dict):
            raise ValueError("'params' must be an object")
        return run_engine(engine_id, **params)
    if name == "search_blueprints":
        return search_blueprints(
            q=str(args.get("q", "")),
            cat=str(args.get("cat", "")),
            sec=str(args.get("sec", "")),
            engine=str(args.get("engine", "")),
            tag=str(args.get("tag", "")),
            limit=int(args.get("limit", 20)),
        )
    if name == "inspect_3d_model":
        return agent_card(get_blueprint(str(args.get("query", ""))))
    if name == "list_model_zoo":
        return list_models(domain=str(args.get("domain", "")))
    if name == "train_model":
        q = str(args.get("query", ""))
        steps = int(args.get("steps", 15))
        if q.strip().lower() == "all":
            return benchmark_all_models(steps=steps)
        return benchmark_model(q, steps=steps)
    if name == "recommend_workflow":
        return recommend(
            system=str(args.get("system", "battery")),
            budget=str(args.get("budget", "cpu")),
            query=str(args.get("query", "")),
            limit=int(args.get("limit", 6)),
        )
    if name == "audit_suite":
        return _audit_suite()
    if name == "run_qml_lab":
        return run_qml_suite(task=str(args.get("mode", "all")))
    if name == "estimate_quantum_resources":
        return estimate_resources(
            molecule=str(args.get("molecule", "FeMoco")),
            algorithm=str(args.get("algorithm", "double_factorized")),
            hw_profile=str(args.get("hw_profile", "superconducting_1e-4")),
        )
    if name == "run_qec_or_algorithm":
        return run_qstack_suite(
            task=str(args.get("task", "all")),
            molecule=str(args.get("molecule", "FeMoco")),
        )
    if name == "run_chemai_smiles_graph":
        task = str(args.get("task", "all"))
        smi = str(args.get("smiles", "CC(=O)Oc1ccccc1C(=O)O"))
        return compute_descriptors(smi) if task == "descriptors" else run_chemai_suite(task=task, smiles=smi)
    if name == "run_beginner_tutorial":
        les = str(args.get("lesson_id", "all")).strip()
        if les == "list":
            return list_tutorials()
        return verify_all_tutorials() if les.lower() == "all" else verify_tutorial(les)
    raise KeyError(f"Unknown tool: {name}")


def handle_message(msg: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """Handle one parsed JSON-RPC 2.0 request or notification."""
    method = msg.get("method", "")
    req_id = msg.get("id")
    params = msg.get("params") or {}

    if method == "initialize":
        result = {
            "protocolVersion": "2024-11-05",
            "capabilities": {"tools": {}},
            "serverInfo": {"name": REPO_SLUG, "version": VERSION},
        }
        return {"jsonrpc": "2.0", "id": req_id, "result": result}

    if method == "notifications/initialized" or req_id is None:
        return None

    if method == "ping":
        return {"jsonrpc": "2.0", "id": req_id, "result": {}}

    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": req_id, "result": {"tools": list(TOOLS)}}

    if method == "tools/call":
        tool_name = str(params.get("name", ""))
        tool_args = params.get("arguments") or {}
        try:
            out = _call_tool(tool_name, tool_args)
            res = {"content": [{"type": "text", "text": json.dumps(out)}], "isError": False}
        except Exception as exc:
            res = {"content": [{"type": "text", "text": str(exc)}], "isError": True}
        return {"jsonrpc": "2.0", "id": req_id, "result": res}

    return {
        "jsonrpc": "2.0",
        "id": req_id,
        "error": {"code": -32601, "message": f"Method not found: {method}"},
    }


def _read_message() -> Optional[Tuple[Dict[str, Any], bool]]:
    """Read one newline-delimited or Content-Length-framed JSON-RPC message from stdin."""
    buf = sys.stdin.buffer
    while True:
        raw_line = buf.readline()
        if not raw_line:
            return None
        stripped = raw_line.strip()
        if not stripped:
            continue
        if stripped.lower().startswith(b"content-length:"):
            length = int(stripped.split(b":", 1)[1].strip())
            while True:
                hdr = buf.readline()
                if not hdr or hdr.strip() == b"":
                    break
            body = buf.read(length)
            return json.loads(body.decode("utf-8")), True
        return json.loads(stripped.decode("utf-8")), False


def _write_message(payload: Dict[str, Any], framed: bool) -> None:
    """Write a JSON-RPC response in either framed or newline-delimited stdio mode."""
    encoded = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    out = sys.stdout.buffer
    if framed:
        header = f"Content-Length: {len(encoded)}\r\n\r\n".encode("ascii")
        out.write(header + encoded)
    else:
        out.write(encoded + b"\n")
    out.flush()


def main() -> int:
    """Run the stdio MCP JSON-RPC 2.0 server loop."""
    while True:
        parsed = _read_message()
        if parsed is None:
            return 0
        msg, framed = parsed
        reply = handle_message(msg)
        if reply is not None:
            _write_message(reply, framed)


if __name__ == "__main__":
    sys.exit(main())
