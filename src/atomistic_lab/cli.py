"""Command-line interface (``aql``) for Atomistic Quantum Lab."""

import argparse
import json
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

from atomistic_lab.chem_ai import compute_descriptors, run_chemai_suite, run_ms2_benchmark
from atomistic_lab.copilot import recommend
from atomistic_lab.engines import _cached_engine_payload, run_all_engines, run_engine
from atomistic_lab.method_matrix import (
    agent_card,
    bibtex_text,
    csv_text,
    get_blueprint,
    load_blueprints,
    search_blueprints,
    taxonomy_tree,
)
from atomistic_lab.ml_suite import OPTIMIZERS, run_optimizer
from atomistic_lab.models import benchmark_all_models, benchmark_model, list_models
from atomistic_lab.qml import run_qml_suite
from atomistic_lab.qstack import estimate_resources, run_qstack_suite
from atomistic_lab.registry import PILLAR_MAP, PILLARS, VERSION
from atomistic_lab.tutorials import list_tutorials, verify_all_tutorials, verify_tutorial


def _cast_param(engine_id: str, key: str, raw: str) -> Any:
    """Cast CLI ``key=value`` parameter using pillar control type metadata."""
    pillar = PILLAR_MAP.get(engine_id, {})
    ctrl_map = {c["name"]: c for c in pillar.get("controls", ())}
    ctrl = ctrl_map.get(key)
    if ctrl is not None:
        ctype = ctrl.get("type")
        if ctype == "int":
            return int(float(raw))
        if ctype == "float":
            return float(raw)
        return raw
    low = raw.lower()
    if low in ("true", "false"):
        return low == "true"
    try:
        if "." in raw or "e" in low:
            return float(raw)
        return int(raw)
    except ValueError:
        return raw


def _parse_params(engine_id: str, pairs: List[str]) -> Dict[str, Any]:
    """Parse repeatable ``--param key=value`` CLI arguments."""
    parsed: Dict[str, Any] = {}
    for item in pairs:
        if "=" not in item:
            raise ValueError(f"Expected key=value for --param, got: {item!r}")
        key, raw_val = item.split("=", 1)
        key = key.strip()
        parsed[key] = _cast_param(engine_id, key, raw_val.strip())
    return parsed


def _emit(payload: Any, as_json: bool, as_agent: bool) -> None:
    """Write formatted JSON or human-readable output to stdout."""
    if as_agent:
        print(json.dumps(payload, separators=(",", ":"), ensure_ascii=False))
    elif as_json:
        print(json.dumps(payload, indent=2, ensure_ascii=False))
    elif isinstance(payload, str):
        print(payload, end="" if payload.endswith("\n") else "\n")
    else:
        print(json.dumps(payload, indent=2, ensure_ascii=False))


def _build_parser() -> argparse.ArgumentParser:
    """Build top-level ``aql`` argument parser."""
    shared = argparse.ArgumentParser(add_help=False)
    shared.add_argument("--json", action="store_true", dest="json_flag", help="Emit JSON output")
    shared.add_argument(
        "--agent",
        action="store_true",
        dest="agent_flag",
        help="Emit compact JSON for agents",
    )

    parser = argparse.ArgumentParser(
        prog="aql",
        description=f"Atomistic Quantum Lab v{VERSION} sovereign computational CLI",
        parents=[shared],
    )
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("map", parents=[shared], help="Show repository taxonomy (7 categories, 16 subsections)")
    sub.add_parser("engines", parents=[shared], help="List all 9 sovereign physics engines")

    p_run = sub.add_parser("run", parents=[shared], help="Execute one of the 9 sovereign physics engines")
    p_run.add_argument("engine", choices=[p["id"] for p in PILLARS], help="Engine identifier")
    p_run.add_argument(
        "--param",
        action="append",
        default=[],
        help="Parameter override in key=val form (repeatable)",
    )
    p_run.add_argument("--out", default="", help="Optional path to save output JSON")

    p_search = sub.add_parser("search", parents=[shared], help="Search all sovereign method blueprints")
    p_search.add_argument("q", nargs="?", default="", help="Search query keywords")
    p_search.add_argument("--cat", default="", help="Filter by category")
    p_search.add_argument("--sec", default="", help="Filter by subsection")
    p_search.add_argument("--engine", default="", help="Filter by sovereign engine ID")
    p_search.add_argument("--tag", default="", help="Filter by tag")
    p_search.add_argument("--limit", type=int, default=20, help="Max results to return")
    p_search.add_argument(
        "--format",
        choices=("json", "csv", "bibtex"),
        default="json",
        help="Output format (default: json)",
    )

    p_rec = sub.add_parser("recommend", parents=[shared], help="Recommend engine and params for a system")
    p_rec.add_argument("system", nargs="?", default="battery", help="Target system or domain")
    p_rec.add_argument("--budget", default="cpu", help="Compute budget (cpu, fast, accurate, gpu, quantum)")
    p_rec.add_argument("--query", default="", help="Extra workflow query context")
    p_rec.add_argument("--limit", type=int, default=6, help="Max matching blueprints to include")

    p_opt = sub.add_parser("optimize", parents=[shared], help="Run AI/ML/DL/RL & Quantum optimizers")
    p_opt.add_argument(
        "task",
        nargs="?",
        default="all",
        choices=["all"] + sorted(OPTIMIZERS),
        help="Optimizer task (default: all)",
    )

    p_model = sub.add_parser("model", parents=[shared], help="Inspect one of 200 3D models cleanly")
    p_model.add_argument("query", help="Model ID or name (e.g. MACE, FermiNet, qt_chern_13)")

    sub.add_parser(
        "benchmark",
        parents=[shared],
        help="Measure 100x token reduction and 5-10x engine cache speedup",
    )

    p_models = sub.add_parser(
        "models", parents=[shared], help="List all 28 runnable architectures across 10 domains"
    )
    p_models.add_argument("--domain", default="", help="Optional domain/module filter")

    p_train = sub.add_parser(
        "train", parents=[shared], help="Train & SE(3)-verify any model architecture or 'all'"
    )
    p_train.add_argument("query", help="Model name, blueprint ID, zoo key, or 'all'")
    p_train.add_argument("--steps", type=int, default=20, help="Optimization steps (default: 20)")

    p_qml = sub.add_parser("qml", parents=[shared], help="Run Sovereign Hybrid QML & Kraus Noise suite")
    p_qml.add_argument("--mode", default="all", help="QML task mode (all, pqc, qcnn, barren)")

    p_qs = sub.add_parser("qstack", parents=[shared], help="Run FT-Quantum QEC, QPE & QRE estimator")
    p_qs.add_argument("--molecule", default="FeMoco", help="Target molecule (H2, LiH, FeMoco...)")
    p_qs.add_argument("--mode", default="all", help="Suite mode (all, qre, qec, algo, qpe)")

    p_ch = sub.add_parser("chemai", parents=[shared], help="Run OpenChem SMILES/Graph QSAR, DTI & RL")
    p_ch.add_argument("--smiles", default="CC(=O)Oc1ccccc1C(=O)O", help="Input SMILES string")
    p_ch.add_argument("--mode", default="all", help="Mode (all, descriptors, qsar, dti, rl, ms2)")

    p_ms2 = sub.add_parser("ms2", parents=[shared], help="Run GNPS-aligned MS2 spectral benchmark")
    p_ms2.add_argument("--analog", action="store_true", help="Include shifted mass-analog hits")

    p_tut = sub.add_parser("tutorial", parents=[shared], help="List or verify beginner katas (1..12)")
    p_tut.add_argument("action", nargs="?", default="list", help="'list' or 'run'")
    p_tut.add_argument("lesson", nargs="?", default="all", help="Lesson ID, number, or 'all'")

    return parser


def main(argv: Optional[List[str]] = None) -> int:
    """Entrypoint for the ``aql`` CLI."""
    parser = _build_parser()
    args = parser.parse_args(argv)
    as_json = bool(getattr(args, "json_flag", False))
    as_agent = bool(getattr(args, "agent_flag", False))

    if args.command == "map":
        tree = taxonomy_tree()
        if as_json or as_agent:
            _emit(tree, as_json, as_agent)
        else:
            print(f"{tree['repo']} v{VERSION} | {tree['total']} blueprints across "
                  f"{tree['n_categories']} categories / {tree['n_subsections']} subsections")
            for cat in tree["categories"]:
                subs = ", ".join(f"{s['name']} ({s['count']})" for s in cat["subsections"])
                print(f"- {cat['name']} [{cat['count']}]: {subs}")
        return 0

    if args.command == "engines":
        payload = {"schema": "aql-engines/1", "total": len(PILLARS), "engines": list(PILLARS)}
        if as_json or as_agent:
            _emit(payload, as_json, as_agent)
        else:
            for p in PILLARS:
                oracles = ",".join(p["oracles"])
                print(f"[{p['index']}] {p['id']} ({p['scene3d']} | oracles={oracles}): {p['title']}")
        return 0

    if args.command == "run":
        params = _parse_params(args.engine, args.param)
        result = run_engine(args.engine, **params)
        if args.out:
            out_path = Path(args.out)
            out_path.parent.mkdir(parents=True, exist_ok=True)
            out_path.write_text(json.dumps(result, indent=2), encoding="utf-8")
        if as_json or as_agent:
            _emit(result, as_json, as_agent)
        else:
            print(f"Engine={result['engine']} elapsed={result['elapsed_ms']} ms")
            print(f"Metrics: {json.dumps(result['metrics'])}")
        return 0

    if args.command == "search":
        res = search_blueprints(
            q=args.q,
            cat=args.cat,
            sec=args.sec,
            engine=args.engine,
            tag=args.tag,
            limit=args.limit,
        )
        if args.format == "csv" and not (as_json or as_agent):
            _emit(csv_text(res["items"]), False, False)
        elif args.format == "bibtex" and not (as_json or as_agent):
            _emit(bibtex_text(res["items"]), False, False)
        elif as_json or as_agent:
            _emit(res, as_json, as_agent)
        else:
            print(f"Matched {res['total']} blueprints (showing {res['returned']}):")
            for b in res["items"]:
                print(f"- {b['name']} [{b['category']} / {b['subsection']}] -> {b['engine']}")
        return 0

    if args.command == "recommend":
        rec = recommend(system=args.system, budget=args.budget, query=args.query, limit=args.limit)
        _emit(rec, True if not as_agent else False, as_agent)
        return 0

    if args.command == "optimize":
        res = run_optimizer(args.task)
        _emit(res, True if not as_agent else False, as_agent)
        return 0

    if args.command == "model":
        card = agent_card(get_blueprint(args.query))
        _emit(card, not as_agent, as_agent)
        return 0

    if args.command == "benchmark":
        meta, records = load_blueprints()
        root = Path(__file__).resolve().parents[2]
        raw_bytes = sum(
            p.stat().st_size
            for folder in ("src", "studio", "data", "notebooks")
            if (root / folder).is_dir()
            for p in (root / folder).rglob("*")
            if p.is_file()
        )
        map_tokens = max(1, len(json.dumps(taxonomy_tree(), separators=(",", ":"))) // 4)
        card_tokens = max(1, len(json.dumps(agent_card(records[0]), separators=(",", ":"))) // 4)
        raw_tokens = max(map_tokens, raw_bytes // 4)

        _cached_engine_payload.cache_clear()
        t0 = time.perf_counter()
        run_all_engines()
        cold_ms = (time.perf_counter() - t0) * 1000.0
        t1 = time.perf_counter()
        run_all_engines()
        warm_ms = max(0.001, (time.perf_counter() - t1) * 1000.0)

        bench = {
            "schema": "aql-benchmark/1",
            "total_blueprints": meta["total"],
            "unique_3d_models": meta["unique_3d_models"],
            "raw_repo_tokens": raw_tokens,
            "agent_map_tokens": map_tokens,
            "agent_model_tokens": card_tokens,
            "token_reduction_factor": round(raw_tokens / card_tokens, 1),
            "all_9_engines_cold_ms": round(cold_ms, 3),
            "all_9_engines_warm_ms": round(warm_ms, 3),
            "cache_speedup_x": round(cold_ms / warm_ms, 1),
        }
        _emit(bench, not as_agent, as_agent)
        return 0

    if args.command == "models":
        res = list_models(domain=args.domain)
        if as_json or as_agent:
            _emit(res, as_json, as_agent)
        else:
            print(
                f"Model Zoo: {res['total_architectures']} architectures / "
                f"{res['total_modules']} modules / {res['total_blueprints_covered']} blueprints"
            )
            for m in res["models"]:
                print(
                    f"- {m['model_key']} ({m['class_name']}) "
                    f"[{m['blueprints_covered']}] -> {m['module_path']}"
                )
        return 0

    if args.command == "train":
        if str(args.query).strip().lower() == "all":
            res = benchmark_all_models(steps=args.steps)
        else:
            res = benchmark_model(args.query, steps=args.steps)
        _emit(res, not as_agent, as_agent)
        return 0

    if args.command == "qml":
        res = run_qml_suite(task=args.mode)
        _emit(res, not as_agent, as_agent)
        return 0

    if args.command == "qstack":
        if str(args.mode).strip().lower() == "qre":
            res = estimate_resources(molecule=args.molecule)
        else:
            res = run_qstack_suite(task=args.mode, molecule=args.molecule)
        _emit(res, not as_agent, as_agent)
        return 0

    if args.command == "chemai":
        if str(args.mode).strip().lower() == "descriptors":
            res = compute_descriptors(args.smiles)
        else:
            res = run_chemai_suite(task=args.mode, smiles=args.smiles)
        _emit(res, not as_agent, as_agent)
        return 0

    if args.command == "ms2":
        _emit(run_ms2_benchmark(analog=bool(args.analog)), not as_agent, as_agent)
        return 0

    if args.command == "tutorial":
        act = str(args.action).strip().lower()
        if act == "run":
            les = str(args.lesson).strip()
            res = verify_all_tutorials() if les.lower() == "all" else verify_tutorial(les)
        else:
            res = list_tutorials()
        _emit(res, not as_agent, as_agent)
        return 0

    return 1


if __name__ == "__main__":
    sys.exit(main())
