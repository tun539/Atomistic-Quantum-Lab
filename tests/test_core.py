"""Core unit, 200-model 3D uniqueness, physics invariant, MCP, and zero-external-repo checks."""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from atomistic_lab import cli, copilot, mcp_server, method_matrix, ml_suite, models, registry  # noqa: E402
from atomistic_lab.engines import ENGINES, run_all_engines, run_engine  # noqa: E402


def test_all_nine_engines_and_scene3d():
    results = run_all_engines()
    assert len(results) == 9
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

    for mode in ("tunneling", "chern_hall", "majorana_chain", "floquet_polariton", "transmon_qubit"):
        qp = run_engine("quantum_phenomena", phenomenon=mode, barrier_ev=4.5, energy_ev=4.5)
        assert qp["metrics"]["unitarity_err"] < 1e-11
        assert qp["metrics"]["heisenberg_dx_dp_hbar"] >= 0.249

    for reg in ("vortex_box", "kelvin_reconnection", "dark_soliton"):
        qt_res = run_engine("quantum_turbulence", regime=reg, drive_amp=2.0)
        assert qt_res["metrics"]["vortex_line_density"] > 0.0
        assert qt_res["metrics"]["norm_conservation_err"] < 1e-11


def test_method_blueprints_and_200_unique_3d_models():
    meta, records = method_matrix.load_blueprints(force_reload=True)
    assert meta["owner"] == "tun539"
    assert meta["total"] == 200
    assert len(records) == 200

    # Zero leftover TOC headline entries under Recently updated
    toc_junk = {
        "Quantum Chemistry Method",
        "Force Field Method",
        "Semi-Empirical Method",
        "Coarse-Grained Method",
        "Enhanced Sampling Method",
        "QM/MM Method",
    }
    assert not any(
        r["category"] == "Recently updated" and r["name"] in toc_junk for r in records
    )

    # Every single one of the 200 models must have a unique 3D visual signature & beginner guide
    sigs = set()
    for r in records:
        viz = r.get("viz3d") or {}
        assert viz.get("sys") and viz.get("ov") and viz.get("guide"), f"Missing viz3d on {r['name']}"
        sigs.add((viz["sys"], viz["ov"], tuple(viz["q"]), viz["pal"]))
    assert len(sigs) == 200

    hits = method_matrix.search_blueprints(q="Majorana", limit=5)
    assert hits["total"] >= 1
    mace = method_matrix.get_blueprint("MACE")
    assert mace["viz3d"]["ov"] == "equivariant_ylm"
    tree = method_matrix.taxonomy_tree()
    assert len(tree["categories"]) == 7
    bib = method_matrix.bibtex_text(records[:3])
    assert "tun539/Atomistic-Quantum-Lab" in bib

    rec = copilot.recommend(system="bio", budget="cpu")
    assert rec["schema"] == "aql-copilot/1"
    assert rec["recommended_engine"] in ENGINES

    rec_turb = copilot.recommend(system="superfluid vortex turbulence", budget="cpu")
    assert rec_turb["recommended_engine"] == "quantum_turbulence"


def test_cli_and_mcp_stdio(capsys):
    assert cli.main(["map", "--agent"]) == 0
    out = json.loads(capsys.readouterr().out)
    assert out["schema"] == "aql-taxonomy/1"
    assert out["total"] == 200

    assert cli.main(["engines", "--agent"]) == 0
    eng_out = json.loads(capsys.readouterr().out)
    assert len(eng_out["engines"]) == 9

    assert cli.main(["model", "MACE", "--agent"]) == 0
    m_out = json.loads(capsys.readouterr().out)
    assert m_out["schema"] == "aql-model/1"
    assert m_out["name"] == "MACE"

    assert cli.main(["benchmark", "--agent"]) == 0
    b_out = json.loads(capsys.readouterr().out)
    assert b_out["schema"] == "aql-benchmark/1"
    assert b_out["unique_3d_models"] == 200
    assert b_out["token_reduction_factor"] >= 100.0
    assert b_out["cache_speedup_x"] >= 5.0

    init_resp = mcp_server.handle_message({"jsonrpc": "2.0", "id": 1, "method": "initialize"})
    assert init_resp["result"]["serverInfo"]["name"] == registry.REPO_SLUG

    list_resp = mcp_server.handle_message({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
    assert len(list_resp["result"]["tools"]) == 9

    inspect_resp = mcp_server.handle_message({
        "jsonrpc": "2.0",
        "id": 3,
        "method": "tools/call",
        "params": {"name": "inspect_3d_model", "arguments": {"query": "MACE"}},
    })
    inspect_body = json.loads(inspect_resp["result"]["content"][0]["text"])
    assert inspect_body["viz3d"]["ov"] == "equivariant_ylm"
    assert inspect_body["model_class"] == "EquivariantMPNN"

    zoo_meta = models.list_models()
    assert zoo_meta["total_architectures"] == 19
    assert zoo_meta["total_modules"] == 7
    assert zoo_meta["total_blueprints_covered"] == 200
    assert all(m["blueprints_covered"] >= 1 for m in zoo_meta["models"])

    zoo_bench = models.benchmark_all_models(steps=8)
    assert zoo_bench["passed"] is True
    for r in zoo_bench["results"]:
        assert r["rot_energy_err"] < 1e-10 and r["rot_force_err"] < 1e-8

    assert cli.main(["models", "--agent"]) == 0
    models_cli = json.loads(capsys.readouterr().out)
    assert models_cli["total_architectures"] == 19

    assert cli.main(["train", "MACE", "--steps", "8", "--agent"]) == 0
    train_cli = json.loads(capsys.readouterr().out)
    assert train_cli["passed"] is True

    mcp_train = mcp_server.handle_message({
        "jsonrpc": "2.0",
        "id": 5,
        "method": "tools/call",
        "params": {"name": "train_model", "arguments": {"query": "FermiNet", "steps": 6}},
    })
    assert json.loads(mcp_train["result"]["content"][0]["text"])["passed"] is True

    audit_resp = mcp_server.handle_message({
        "jsonrpc": "2.0",
        "id": 4,
        "method": "tools/call",
        "params": {"name": "audit_suite", "arguments": {}},
    })
    audit_body = json.loads(audit_resp["result"]["content"][0]["text"])
    assert audit_body["passed"] is True

    opt_res = ml_suite.run_optimizer("all")
    assert opt_res["schema"] == "aql-ml/1"
    assert opt_res["passed"] is True
    assert opt_res["tasks"]["vqe_h2"]["metrics"]["vqe_fci_err_ha"] < 1e-4
    assert opt_res["tasks"]["active_ff"]["metrics"]["dft_calls_saved_pct"] >= 45.0


def test_zero_external_repo_links_and_agent_size():
    agents_lf = len((ROOT / "AGENTS.md").read_bytes().replace(b"\r\n", b"\n"))
    assert agents_lf < 900, f"AGENTS.md exceeds 900 B ({agents_lf} B)"

    disallowed = re.compile(
        r"https?://(?:github\.com|gitlab\.com|huggingface\.co)/"
        r"(?!tun539/(?:Atomistic-Quantum-Lab|Atomistic-Machine-Learning-for-Computational-Chemistry)\b)",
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
