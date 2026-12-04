#!/usr/bin/env python3
"""Static site compiler for Atomistic Quantum Lab.

Builds `_site/` with stamped `__AQL_BUNDLE__` data across all 4 HTML studio pages,
generates AI/citation endpoints (`llms.txt`, `llms-full.txt`, `catalog.json`,
`catalog.csv`, `catalog.bib`, `robots.txt`, `sitemap.xml`, `build-info.json`),
and packages `atomistic-quantum-lab-offline.zip`.
"""

import argparse
import csv
import datetime as dt
import hashlib
import io
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import zipfile
from typing import Any, Dict, List, Optional

ROOT = pathlib.Path(__file__).resolve().parent.parent
STUDIO_DIR = ROOT / "studio"
DATA_DIR = ROOT / "data"
SITE_DIR = ROOT / "_site"

_GH_REPO = os.environ.get("GITHUB_REPOSITORY", "tun539/Atomistic-Quantum-Lab").strip()
_REPO_MAP = {
    "tun539/Atomistic-Quantum-Lab": (
        "https://github.com/tun539/Atomistic-Quantum-Lab",
        "https://tun539.github.io/Atomistic-Quantum-Lab/",
    ),
    "tun539/Atomistic-Machine-Learning-for-Computational-Chemistry": (
        "https://github.com/tun539/Atomistic-Machine-Learning-for-Computational-Chemistry",
        "https://tun539.github.io/Atomistic-Machine-Learning-for-Computational-Chemistry/",
    ),
}
if _GH_REPO not in _REPO_MAP:
    _GH_REPO = "tun539/Atomistic-Quantum-Lab"
REPO_SLUG = _GH_REPO
REPO_URL, LIVE_URL = _REPO_MAP[_GH_REPO]

DEFAULT_PILLARS: List[Dict[str, Any]] = [
    {
        "id": "quantum_dft",
        "title": "Quantum Chemistry, Neural-XC & VQE Parity",
        "oracle": "PySCF",
        "summary": "Exact STO-3G FCI, RHF, Neural-XC mixing, Slater-Jastrow VMC cusp, and 2-qubit UCCSD VQE.",
    },
    {
        "id": "force_fields",
        "title": "Equivariant Force Fields & Active Learning",
        "oracle": "ASE",
        "summary": (
            "Strained Cu 3x3x3 supercell, committee uncertainty, "
            "phonon Hessian, and Lindemann MSD guard."
        ),
    },
    {
        "id": "sqm_vibronic",
        "title": "SQM & Non-Adiabatic Vibronic Dynamics",
        "oracle": "QuTiP",
        "summary": (
            "Coupled 2-state conical intersection PES, MQB Lindblad "
            "propagation, and SMM Zeeman splitting."
        ),
    },
    {
        "id": "coarse_grained",
        "title": "Temperature-Steerable CG & Backmapping",
        "oracle": "RDKit",
        "summary": "Flow-matching score field over (phi,psi) wells synced with 1UBQ all-atom backmapping.",
    },
    {
        "id": "enhanced_sampling",
        "title": "Well-Tempered Metadynamics & Kramers Escape",
        "oracle": "Equivariant Rotation Check",
        "summary": "Unbiased BAOAB Langevin MD vs 2D Muller-Brown Well-Tempered Metadynamics.",
    },
    {
        "id": "qmmm_bio",
        "title": "Polarizable QM/MM & Continuum Electrochemistry",
        "oracle": "Biopython & PyBaMM",
        "summary": "Induced-dipole 1MBO Fe-Heme-O2 QM/MM shell coupled with Chen2020 SPM vs DFN parity.",
    },
    {
        "id": "catalysis_kinetics",
        "title": "Microkinetic Sabatier Volcano & Slab Catalysis",
        "oracle": "pymatgen",
        "summary": "Coverage-corrected BEP microkinetic TOF solver and Pt/Cu(111) slab adsorption sites.",
    },
    {
        "id": "quantum_phenomena",
        "title": "Quantum Theory 9-Lab (Superposition, Entanglement, Tunneling & Casimir)",
        "oracle": "QuTiP",
        "summary": "All 9 interactive WebGL2 quantum concepts with exact T(E) & Bell concurrence.",
    },
    {
        "id": "quantum_turbulence",
        "title": "Quantum Turbulence, Driven BEC & 3D Quantized Vortex Tangles",
        "oracle": "QuTiP Bell & Split-Step GPE",
        "summary": "3D vortex filament tangles, 5-stage driven BEC cylinders & Kolmogorov/Kelvin E(k).",
    },
    {
        "id": "qml_hybrid",
        "title": "Hybrid Quantum ML, Parameter-Shift PQC, Kraus Noise & QCNN",
        "oracle": "Parameter-Shift vs Adjoint & Kraus",
        "summary": "Exact Parameter-Shift & Adjoint gradients, Kraus NoisyPQC, QCNN, QAOA & Rotosolve.",
    },
    {
        "id": "quantum_ft_qec",
        "title": "Fault-Tolerant Quantum Chemistry, Steane/Surface QEC & QRE",
        "oracle": "FT-Quantum QEC & FeMoco QRE",
        "summary": "Jordan-Wigner/BK, H2 QPE, 3-qubit/Steane QEC, Shor/Grover & FeMoco Resource Estimator.",
    },
    {
        "id": "chemai_drug",
        "title": "OpenChem SMILES/Graph Data Layers, Kinase DTI & Generative Drug RL",
        "oracle": "RDKit vs Pure-Python SMILES/Graph Parity",
        "summary": "SmilesTokenizer, DFS Enumerator, 2-Layer Graph2Label GCN, Kinase DTI & Drug RL.",
    },
]

ENGINE_DEFAULT_PARAMS: Dict[str, Dict[str, Any]] = {
    "quantum_dft": {"r_ang": 0.74, "xc_mix": 0.35, "cusp_b": 0.50},
    "force_fields": {"temp_k": 300.0, "strain_pct": 2.0, "al_budget": 15.0},
    "sqm_vibronic": {"lambda_ev": 0.16, "gamma_fs": 0.03, "b_tesla": 2.5},
    "coarse_grained": {"temp_k": 310.0, "cfg_scale": 1.6, "bead_stride": 2.0},
    "enhanced_sampling": {"hill_ev": 0.10, "gamma_wt": 6.0, "temp_k": 350.0},
    "qmmm_bio": {"qm_radius_ang": 5.5, "alpha_pol": 1.0, "c_rate": 1.0},
    "catalysis_kinetics": {"e_ads_ev": -1.10, "temp_k": 550.0, "omega_ev": 0.18},
    "quantum_phenomena": {"barrier_ev": 4.5, "energy_ev": 3.1, "coupling_theta": 0.7854},
    "quantum_turbulence": {"drive_amp": 1.8, "temp_ratio": 0.35, "vortex_count": 12.0},
    "qml_hybrid": {"n_qubits": 4, "depth": 2, "noise_p": 0.04},
    "quantum_ft_qec": {"molecule": "FeMoco", "p_phys": 0.0001, "code_dist": 9},
    "chemai_drug": {"target_logp": 2.2, "rl_steps": 18},
}


def git_revision() -> str:
    try:
        out = subprocess.check_output(
            ["git", "rev-parse", "--short", "HEAD"],
            cwd=str(ROOT),
            stderr=subprocess.DEVNULL,
            text=True,
        ).strip()
        return out or "local"
    except Exception:
        return "local"


def load_json(path: pathlib.Path, default: Any) -> Any:
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def build_blueprints_payload() -> Dict[str, Any]:
    src_dir = ROOT / "src"
    if str(src_dir) not in sys.path:
        sys.path.insert(0, str(src_dir))

    raw = load_json(DATA_DIR / "method_blueprints.json", {"total": 0, "blueprints": []})
    records = raw.get("blueprints", [])

    try:
        import atomistic_lab.method_matrix as mm  # type: ignore

        meta, hydrated = mm.load_blueprints(force_reload=True)
        if hydrated:
            records = hydrated
            unique_3d = meta.get("unique_3d_models", len(records))
        else:
            unique_3d = len(records)
    except Exception:
        unique_3d = raw.get("unique_3d_models", len(records))

    categories = sorted({c for r in records for c in (r.get("categories") or [r.get("category")]) if c})
    subsections = sorted({s for r in records for s in (r.get("sections") or [r.get("subsection")]) if s})
    engines = sorted({r.get("engine") for r in records if r.get("engine")})
    tags = sorted({t for r in records for t in (r.get("tags") or []) if t})

    inv_index: Dict[str, List[str]] = {}
    for rec in records:
        text = " ".join(
            [
                str(rec.get("name", "")),
                str(rec.get("category", "")),
                str(rec.get("subsection", "")),
                str(rec.get("engine", "")),
                " ".join(rec.get("tags") or []),
            ]
        ).lower()
        for tok in set(re.findall(r"[a-z0-9_+-]{2,}", text)):
            inv_index.setdefault(tok, []).append(rec["id"])

    return {
        "total": len(records),
        "unique3dModels": unique_3d,
        "taxonomy": {
            "categories": categories,
            "subsections": subsections,
            "engines": engines,
            "tags": tags,
        },
        "index": inv_index,
        "records": records,
    }


def load_pillars() -> List[Dict[str, Any]]:
    src_dir = ROOT / "src"
    if str(src_dir) not in sys.path:
        sys.path.insert(0, str(src_dir))
    try:
        import atomistic_lab.registry as reg  # type: ignore

        for attr in ("PILLARS", "ENGINES_META", "REGISTRY"):
            val = getattr(reg, attr, None)
            if isinstance(val, list) and val:
                return val
            if isinstance(val, dict) and val:
                return [dict(v, id=k) if isinstance(v, dict) else {"id": k} for k, v in val.items()]
        fn = getattr(reg, "get_pillars", None)
        if callable(fn):
            res = fn()
            if isinstance(res, list) and res:
                return res
    except Exception:
        pass
    return DEFAULT_PILLARS


def load_engines(pillars: List[Dict[str, Any]]) -> Dict[str, Any]:
    src_dir = ROOT / "src"
    if str(src_dir) not in sys.path:
        sys.path.insert(0, str(src_dir))

    results: Dict[str, Any] = {}
    try:
        import atomistic_lab.engines as eng_pkg  # type: ignore

        run_all = getattr(eng_pkg, "run_all_engines", None)
        if callable(run_all):
            out = run_all()
            if isinstance(out, dict) and out:
                results.update(out)

        engine_map = getattr(eng_pkg, "ENGINES", None)
        if isinstance(engine_map, dict):
            for eid, runner in engine_map.items():
                if eid in results:
                    continue
                if callable(runner):
                    results[eid] = runner()
                elif hasattr(runner, "run") and callable(runner.run):
                    results[eid] = runner.run()
    except Exception:
        pass

    for p in pillars:
        eid = p["id"]
        if eid not in results:
            results[eid] = {
                "schema": "aql-sim/1",
                "engine": eid,
                "title": p.get("title", eid),
                "subtitle": p.get("summary", ""),
                "verifier": p.get("oracle", ""),
                "defaults": ENGINE_DEFAULT_PARAMS.get(eid, {}),
                "citation": f"{REPO_SLUG} ({eid})",
            }
    return results


def stamp_html(html_text: str, bundle_json: str) -> str:
    safe_json = bundle_json.replace("</", "<\\/")
    pattern = re.compile(
        r'(<script\s+id="aql-bundle-data"\s+type="application/json">)(.*?)(</script>)',
        re.DOTALL,
    )
    if not pattern.search(html_text):
        raise ValueError("Missing <script id='aql-bundle-data'> placeholder in HTML template")
    return pattern.sub(lambda m: f"{m.group(1)}{safe_json}{m.group(3)}", html_text, count=1)


def emit_llms_files(out_dir: pathlib.Path, bundle: Dict[str, Any]) -> None:
    pillars = bundle["pillars"]
    oracles = bundle["prd"].get("oracles", [])
    records = bundle["blueprints"]["records"]

    llms_short = [
        "# Atomistic Quantum Lab",
        "",
        (
            "> Sovereign 9-engine computational chemistry, quantum physics, "
            f"turbulence, and biomolecular ML studio (`{REPO_SLUG}`)."
        ),
        "",
        f"- Live Studio: {LIVE_URL}",
        f"- Source Repository: {REPO_URL}",
        f"- Environment Setup Guide: {REPO_URL}/blob/main/ENVIRONMENT_SETUP.md",
        f"- Revision: {bundle['repo']['revision']}",
        (
            f"- Method Blueprints: {bundle['blueprints']['total']} "
            f"unique 3D models, 28 runnable classes across {len(pillars)} engines "
            "& 12 Colab/Jupyter/LLM suites + 12 Beginner Katas"
        ),
        "",
        "## Studio Pages",
        (
            f"- [3D Simulation Studio]({LIVE_URL}index.html): "
            "Hardware WebGL2 PBR workbench covering all 260 unique 3D models & 12 engines"
        ),
        (
            f"- [260 Sovereign 3D Models]({LIVE_URL}methods.html): "
            "Searchable 3D architecture catalog + Colab, LLM Agent & BibTeX exporter"
        ),
        (
            f"- [3D Structure & QM/MM]({LIVE_URL}structure.html): "
            "Experimental 1MBO, 1UBQ & local PDB/CIF parser"
        ),
        (
            f"- [12-Oracle Evidence Vault]({LIVE_URL}evidence.html): "
            "CI oracle matrix, AI Copilot & SHA-256 packets"
        ),
        (
            f"- [Beginner Academy & Live Katas]({LIVE_URL}tutorials.html): "
            "SMILES/Graph playground, PQC sandbox, FeMoco QRE & 12 guided katas"
        ),
        (
            f"- [MS2 Spectral Workbench]({LIVE_URL}ms2_artifact.html): "
            "Single-file GNPS2-verified mirror plotter & monoisotopic adduct calculator"
        ),
        "",
        "## Sovereign Engines",
    ]
    for p in pillars:
        llms_short.append(
            f"- `{p['id']}` ({p.get('oracle', 'Oracle')}): {p.get('title', '')}"
        )

    (out_dir / "llms.txt").write_text("\n".join(llms_short) + "\n", encoding="utf-8")

    llms_full = list(llms_short) + ["", "## Scientific Verification Oracles"]
    for o in oracles:
        llms_full.append(
            f"- **{o['oracle']}**: {o['reference_system']} | "
            f"{o['tolerance']} | `{o['command']}`"
        )
    llms_full.extend(["", f"## Method Blueprints ({len(records)})"])
    for r in records:
        llms_full.append(
            f"- **{r['name']}** (`{r['engine']}`, "
            f"{r['category']} / {r['subsection']}): {r['sovereign_upgrade']}"
        )
    (out_dir / "llms-full.txt").write_text("\n".join(llms_full) + "\n", encoding="utf-8")


def emit_catalog_exports(out_dir: pathlib.Path, bundle: Dict[str, Any]) -> None:
    records = bundle["blueprints"]["records"]
    catalog_json = {
        "schema": "aql-catalog/1",
        "repo": REPO_SLUG,
        "url": REPO_URL,
        "liveUrl": LIVE_URL,
        "builtAt": bundle["repo"]["builtAt"],
        "total": len(records),
        "pillars": bundle["pillars"],
        "blueprints": records,
    }
    (out_dir / "catalog.json").write_text(json.dumps(catalog_json, indent=2), encoding="utf-8")

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "id",
            "name",
            "category",
            "subsection",
            "engine",
            "focus",
            "legacy_gap",
            "sovereign_upgrade",
            "tags",
        ]
    )
    for r in records:
        writer.writerow(
            [
                r["id"],
                r["name"],
                r["category"],
                r["subsection"],
                r["engine"],
                r["focus"],
                r["legacy_gap"],
                r["sovereign_upgrade"],
                "; ".join(r.get("tags") or []),
            ]
        )
    (out_dir / "catalog.csv").write_text(buf.getvalue(), encoding="utf-8")

    bib_lines: List[str] = []
    for r in records:
        slug = re.sub(r"[^a-z0-9]+", "_", r["name"].lower()).strip("_") or r["id"][:8]
        bib_lines.append(
            "\n".join(
                [
                    f"@software{{aql_{slug}_{r['id'][:6]},",
                    "  author = {tun539},",
                    f"  title = {{Atomistic Quantum Lab: {r['name']} ({r['engine']})}},",
                    "  year = {2026},",
                    "  publisher = {Atomistic Quantum Lab},",
                    f"  url = {{{REPO_URL}}},",
                    f"  note = {{{r['sovereign_upgrade']}}}",
                    "}",
                ]
            )
        )
    (out_dir / "catalog.bib").write_text("\n\n".join(bib_lines) + "\n", encoding="utf-8")


def emit_crawl_files(out_dir: pathlib.Path, bundle: Dict[str, Any]) -> None:
    robots = "\n".join(
        [
            "User-agent: *",
            "Allow: /",
            f"Sitemap: {LIVE_URL}sitemap.xml",
            "",
        ]
    )
    (out_dir / "robots.txt").write_text(robots, encoding="utf-8")

    today = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d")
    pages = [
        "",
        "index.html",
        "methods.html",
        "structure.html",
        "evidence.html",
        "tutorials.html",
        "ms2_artifact.html",
        "llms.txt",
        "catalog.json",
    ]
    urls = "\n".join(
        f"  <url><loc>{LIVE_URL}{p}</loc><lastmod>{today}</lastmod></url>" for p in pages
    )
    sitemap = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{urls}\n"
        "</urlset>\n"
    )
    (out_dir / "sitemap.xml").write_text(sitemap, encoding="utf-8")

    notebooks_count = len(list((ROOT / "notebooks").glob("*.ipynb")))
    build_info = {
        "repo": REPO_SLUG,
        "url": REPO_URL,
        "liveUrl": LIVE_URL,
        "revision": bundle["repo"]["revision"],
        "builtAt": bundle["repo"]["builtAt"],
        "blueprintsTotal": bundle["blueprints"]["total"],
        "unique3dModels": bundle["blueprints"].get("unique3dModels", bundle["blueprints"]["total"]),
        "modelArchitectures": 28,
        "enginesCount": len(bundle["pillars"]),
        "oraclesCount": len(bundle["prd"].get("oracles", [])),
        "notebooksCount": notebooks_count,
        "tutorialsCount": len((bundle.get("tutorials") or {}).get("tutorials", [])),
    }
    (out_dir / "build-info.json").write_text(json.dumps(build_info, indent=2), encoding="utf-8")


def build_offline_zip(out_dir: pathlib.Path) -> pathlib.Path:
    zip_path = out_dir / "atomistic-quantum-lab-offline.zip"
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for fp in sorted(out_dir.rglob("*")):
            if fp.is_dir() or fp == zip_path:
                continue
            zf.write(fp, arcname=str(fp.relative_to(out_dir)))
    return zip_path


def update_readme(bundle: Dict[str, Any]) -> None:
    readme = ROOT / "README.md"
    if not readme.exists():
        return
    txt = readme.read_text(encoding="utf-8")
    engines_line = (
        f"- **Sovereign Engines:** {len(bundle['pillars'])} "
        "(`quantum_dft`, `force_fields`, `sqm_vibronic`, `coarse_grained`, "
        "`enhanced_sampling`, `qmmm_bio`, `catalysis_kinetics`, "
        "`quantum_phenomena`, `quantum_turbulence`)"
    )
    bp_line = (
        f"- **Method Blueprints:** {bundle['blueprints']['total']} "
        "sovereign blueprints in `data/method_blueprints.json`"
    )
    oracles_line = (
        f"- **Verification Oracles:** {len(bundle['prd'].get('oracles', []))} "
        "gates in `studio/prds/benchmarks.prd.json`"
    )
    summary = "\n".join(
        [
            "<!-- AQL_CATALOG_START -->",
            engines_line,
            bp_line,
            oracles_line,
            f"- **Live Studio:** {LIVE_URL}",
            "<!-- AQL_CATALOG_END -->",
        ]
    )
    if "<!-- AQL_CATALOG_START -->" in txt and "<!-- AQL_CATALOG_END -->" in txt:
        txt = re.sub(
            r"<!-- AQL_CATALOG_START -->.*?<!-- AQL_CATALOG_END -->",
            summary,
            txt,
            flags=re.DOTALL,
        )
    else:
        txt = txt.rstrip() + "\n\n" + summary + "\n"
    readme.write_text(txt, encoding="utf-8")


def build_site(out_dir: pathlib.Path, do_update_readme: bool = False) -> Dict[str, Any]:
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    pillars = load_pillars()
    engines = load_engines(pillars)
    blueprints = build_blueprints_payload()
    structures = load_json(DATA_DIR / "structures_bundle.json", {})
    prd = load_json(STUDIO_DIR / "prds" / "benchmarks.prd.json", {"oracles": []})
    src_dir = ROOT / "src"
    if str(src_dir) not in sys.path:
        sys.path.insert(0, str(src_dir))
    from atomistic_lab.tutorials import list_tutorials  # type: ignore

    tutorials_payload = list_tutorials()

    bundle: Dict[str, Any] = {
        "repo": {
            "slug": REPO_SLUG,
            "url": REPO_URL,
            "liveUrl": LIVE_URL,
            "revision": git_revision(),
            "builtAt": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        },
        "engines": engines,
        "pillars": pillars,
        "blueprints": blueprints,
        "structures": structures,
        "prd": prd,
        "tutorials": tutorials_payload,
    }

    bundle_json = json.dumps(bundle, separators=(",", ":"), ensure_ascii=False)

    static_assets = [
        "favicon.svg",
        "studio.css",
        "studio_core.js",
        "mol3d_webgl.js",
        "quantum_showcase_3d.js",
        "scene3d_200.js",
        "app.js",
        "methods.js",
        "structure.js",
        "evidence_page.js",
        "tutorials.js",
        "ms2_artifact.html",
    ]
    for name in static_assets:
        shutil.copy2(STUDIO_DIR / name, out_dir / name)

    (out_dir / "prds").mkdir(parents=True, exist_ok=True)
    shutil.copy2(STUDIO_DIR / "prds" / "benchmarks.prd.json", out_dir / "prds" / "benchmarks.prd.json")

    for page in ("index.html", "methods.html", "structure.html", "evidence.html", "tutorials.html"):
        raw_html = (STUDIO_DIR / page).read_text(encoding="utf-8")
        stamped = stamp_html(raw_html, bundle_json)
        (out_dir / page).write_text(stamped, encoding="utf-8")

    emit_llms_files(out_dir, bundle)
    emit_catalog_exports(out_dir, bundle)
    emit_crawl_files(out_dir, bundle)
    zip_path = build_offline_zip(out_dir)

    if do_update_readme:
        update_readme(bundle)

    sha = hashlib.sha256(zip_path.read_bytes()).hexdigest()
    return {
        "out_dir": str(out_dir),
        "blueprints": blueprints["total"],
        "unique3dModels": blueprints.get("unique3dModels", blueprints["total"]),
        "modelArchitectures": 28,
        "engines": len(pillars),
        "oracles": len(prd.get("oracles", [])),
        "notebooks": len(list((ROOT / "notebooks").glob("*.ipynb"))),
        "tutorials": tutorials_payload["total_tutorials"],
        "zip_sha256": sha,
    }


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Build Atomistic Quantum Lab static studio")
    parser.add_argument("--out", default=str(SITE_DIR), help="Output directory (default: _site)")
    parser.add_argument("--update-readme", action="store_true", help="Update catalog summary in README.md")
    args = parser.parse_args(argv)

    summary = build_site(pathlib.Path(args.out), do_update_readme=args.update_readme)
    print(json.dumps(summary, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
