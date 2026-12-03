"""Core unit, physics invariant, MCP, and zero-external-repo checks."""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from atomistic_lab import cli, copilot, mcp_server, method_matrix, registry  # noqa: E402
from atomistic_lab.engines import ENGINES, run_all_engines, run_engine  # noqa: E402


def test_all_seven_engines_and_scene3d():
    results = run_all_engines()
    assert len(results) == 7
    assert set(results) == {p["id"] for p in registry.PILLARS}
    for eid, payload in results.items():
        assert payload["schema"] == "aql-sim/1"
        assert payload["engine"] == eid
        assert isinstance(payload["metrics"], dict) and payload["metrics"]
        scene = payload["scene3d"]
        assert scene["kind"]
        assert len(scene["atoms"]) >= 2
        assert isinstance(payload["series"], dict) and payload["series"]


def test_physics_invariants():
    q = run_engine("quantum_dft", r_ang=1.4)
    assert q["metrics"]["vqe_err_mha"] < 0.05
    assert q["metrics"]["fci_eh"] < q["metrics"]["rhf_eh"]

    ff = run_engine("force_fields")
    assert ff["metrics"]["rot_equivariance_err"] < 1e-11
    assert ff["metrics"]["dft_calls_saved_pct"] > 40.0

    vb = run_engine("sqm_vibronic")
    total_pop = vb["metrics"]["p_donor_final"] + vb["metrics"]["p_acceptor_final"]
    assert abs(total_pop - 1.0) < 1e-6
    assert vb["metrics"]["trace_drift"] < 1e-8

    qm = run_engine("qmmm_bio")
    assert qm["metrics"]["n_ca_residues"] == 153
    assert 1.6 <= qm["metrics"]["fe_o1_ang"] <= 2.1


def test_method_blueprints_and_copilot():
    meta, records = method_matrix.load_blueprints()
    assert meta["owner"] == "tun539"
    assert len(records) >= 180
    hits = method_matrix.search_blueprints(q="equivariant", limit=10)
    assert hits["total"] >= 1
    tree = method_matrix.taxonomy_tree()
    assert len(tree["categories"]) == 7
    bib = method_matrix.bibtex_text(records[:3])
    assert "tun539/Atomistic-Quantum-Lab" in bib

    rec = copilot.recommend(system="bio", budget="cpu")
    assert rec["schema"] == "aql-copilot/1"
    assert rec["recommended_engine"] in ENGINES


def test_cli_and_mcp_stdio(capsys):
    assert cli.main(["map", "--agent"]) == 0
    out = json.loads(capsys.readouterr().out)
    assert out["schema"] == "aql-taxonomy/1"

    assert cli.main(["engines", "--agent"]) == 0
    eng_out = json.loads(capsys.readouterr().out)
    assert len(eng_out["engines"]) == 7

    init_resp = mcp_server.handle_message({"jsonrpc": "2.0", "id": 1, "method": "initialize"})
    assert init_resp["result"]["serverInfo"]["name"] == registry.REPO_SLUG

    list_resp = mcp_server.handle_message({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
    assert len(list_resp["result"]["tools"]) == 6

    call_resp = mcp_server.handle_message({
        "jsonrpc": "2.0",
        "id": 3,
        "method": "tools/call",
        "params": {"name": "run_engine", "arguments": {"engine": "quantum_dft"}},
    })
    body = json.loads(call_resp["result"]["content"][0]["text"])
    assert body["engine"] == "quantum_dft"

    audit_resp = mcp_server.handle_message({
        "jsonrpc": "2.0",
        "id": 4,
        "method": "tools/call",
        "params": {"name": "audit_suite", "arguments": {}},
    })
    audit_body = json.loads(audit_resp["result"]["content"][0]["text"])
    assert audit_body["passed"] is True


def test_zero_external_repo_links_and_agent_size():
    agents_lf = len((ROOT / "AGENTS.md").read_bytes().replace(b"\r\n", b"\n"))
    assert agents_lf < 900, f"AGENTS.md exceeds 900 B ({agents_lf} B)"

    disallowed = re.compile(
        r"https?://(?:github\.com|gitlab\.com|huggingface\.co)/(?!tun539/Atomistic-Quantum-Lab\b)",
        re.IGNORECASE,
    )
    skip_parts = {"_site", "__pycache__", ".git", ".pytest_cache", ".ruff_cache", "fixtures"}
    exts = {".py", ".js", ".cjs", ".html", ".css", ".json", ".md", ".txt", ".yml", ".yaml", ".ipynb", ".toml"}
    offenders = []
    for fp in sorted(ROOT.rglob("*")):
        if not fp.is_file() or any(p in skip_parts for p in fp.parts) or fp.suffix.lower() not in exts:
            continue
        if fp.name == "test_core.py":
            continue
        txt = fp.read_text(encoding="utf-8", errors="replace")
        for m in disallowed.finditer(txt):
            offenders.append(f"{fp.relative_to(ROOT)}: {m.group(0)}")
    assert not offenders, f"External repo links detected: {offenders}"
