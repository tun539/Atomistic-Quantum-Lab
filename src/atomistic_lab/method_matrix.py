"""Method blueprint loader, inverted keyword index, search, taxonomy tree, and exports."""

import csv
import io
import json
import os
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Set, Tuple
from urllib.parse import quote

from atomistic_lab.registry import CATEGORIES, LIVE_URL, REPO_SLUG, REPO_URL

_BLUEPRINTS_CACHE: Optional[Tuple[Dict[str, Any], List[Dict[str, Any]]]] = None
_INDEX_CACHE: Optional[Dict[str, Set[int]]] = None


def _resolve_blueprints_file() -> Path:
    """Locate ``data/method_blueprints.json`` from env, package tree, or cwd."""
    env_dir = os.environ.get("AQL_DATA_DIR")
    candidates = []
    if env_dir:
        candidates.append(Path(env_dir) / "method_blueprints.json")
    here = Path(__file__).resolve()
    candidates.append(here.parents[2] / "data" / "method_blueprints.json")
    candidates.append(Path.cwd() / "data" / "method_blueprints.json")
    for path in candidates:
        if path.is_file():
            return path
    raise FileNotFoundError(f"Could not locate method_blueprints.json in: {candidates}")


def _tokenize(text: str) -> List[str]:
    """Extract lowercase alphanumeric search tokens."""
    return re.findall(r"[a-z0-9]+", text.lower())


def load_blueprints(force_reload: bool = False) -> Tuple[Dict[str, Any], List[Dict[str, Any]]]:
    """Load and cache metadata and records from ``data/method_blueprints.json``."""
    global _BLUEPRINTS_CACHE, _INDEX_CACHE
    if _BLUEPRINTS_CACHE is None or force_reload:
        path = _resolve_blueprints_file()
        with path.open("r", encoding="utf-8") as handle:
            raw = json.load(handle)
        engine_defaults = raw.get("engine_defaults", {})
        records: List[Dict[str, Any]] = []
        for entry in raw.get("blueprints", []):
            rec = dict(entry)
            edef = engine_defaults.get(rec.get("engine", ""), {})
            rec.setdefault("legacy_gap", edef.get("legacy_gap", ""))
            rec.setdefault("sovereign_upgrade", edef.get("sovereign_upgrade", ""))
            rec.setdefault("sovereign_repo", edef.get("sovereign_repo", REPO_SLUG))
            rec.setdefault(
                "notebook_track", edef.get("notebook_track", "Atomistic_Quantum_Lab_Quickstart.ipynb")
            )
            rec.setdefault("categories", [rec.get("category", "")])
            rec.setdefault("sections", [rec.get("subsection", "")])
            records.append(rec)
        from atomistic_lab.models import MODEL_ZOO, resolve_model_key

        for rec in records:
            mkey = resolve_model_key(rec)
            mcls = MODEL_ZOO[mkey]
            rec["model_key"] = mkey
            rec["model_class"] = mcls.__name__
            rec["model_module"] = f"src/atomistic_lab/models/{mcls.module_key}.py"
        meta = {
            "schema": raw.get("schema", "aql-blueprints/2"),
            "owner": raw.get("owner", "tun539"),
            "total": len(records),
            "unique_3d_models": raw.get("unique_3d_models", len(records)),
            "engine_defaults": engine_defaults,
        }
        _BLUEPRINTS_CACHE = (meta, records)
        _INDEX_CACHE = build_index(records)
    return _BLUEPRINTS_CACHE


def build_index(records: Sequence[Dict[str, Any]]) -> Dict[str, Set[int]]:
    """Build an inverted token-to-record-index map across all blueprint fields."""
    index: Dict[str, Set[int]] = {}
    for idx, rec in enumerate(records):
        viz = rec.get("viz3d") or {}
        chunks = [
            rec.get("id", ""),
            rec.get("name", ""),
            rec.get("category", ""),
            rec.get("subsection", ""),
            rec.get("engine", ""),
            rec.get("focus", ""),
            rec.get("legacy_gap", ""),
            rec.get("sovereign_upgrade", ""),
            viz.get("sys", ""),
            viz.get("ov", ""),
            viz.get("guide", ""),
            " ".join(rec.get("tags", [])),
        ]
        for tok in _tokenize(" ".join(chunks)):
            if tok not in index:
                index[tok] = set()
            index[tok].add(idx)
    return index


def _match_token(tok: str, index: Dict[str, Set[int]]) -> Set[int]:
    """Return record indices matching exact token or token prefix."""
    if tok in index:
        hits = set(index[tok])
    else:
        hits = set()
    if len(tok) >= 2:
        for key, vals in index.items():
            if key.startswith(tok) or tok in key:
                hits.update(vals)
    return hits


def search_blueprints(
    q: str = "",
    cat: str = "",
    sec: str = "",
    engine: str = "",
    tag: str = "",
    limit: int = 50,
) -> Dict[str, Any]:
    """Filter method blueprints using inverted index search and facet constraints."""
    _, records = load_blueprints()
    index = _INDEX_CACHE if _INDEX_CACHE is not None else build_index(records)

    q_tokens = _tokenize(q) if q else []
    if q_tokens:
        cand_ids: Optional[Set[int]] = None
        for tok in q_tokens:
            hits = _match_token(tok, index)
            cand_ids = hits if cand_ids is None else (cand_ids & hits)
        candidate_indices = sorted(cand_ids) if cand_ids else []
    else:
        candidate_indices = list(range(len(records)))

    cat_l = cat.strip().lower()
    sec_l = sec.strip().lower()
    eng_l = engine.strip().lower()
    tag_l = tag.strip().lower()

    matched: List[Dict[str, Any]] = []
    for idx in candidate_indices:
        rec = records[idx]
        if cat_l:
            cats = [c.lower() for c in ([rec.get("category", "")] + rec.get("categories", []))]
            if cat_l not in cats:
                continue
        if sec_l:
            secs = [s.lower() for s in ([rec.get("subsection", "")] + rec.get("sections", []))]
            if sec_l not in secs:
                continue
        if eng_l and rec.get("engine", "").lower() != eng_l:
            continue
        if tag_l:
            tags = [t.lower() for t in rec.get("tags", [])]
            if tag_l not in tags:
                continue
        matched.append(rec)

    lim = max(1, int(limit)) if limit is not None else len(matched)
    sliced = matched[:lim]
    return {
        "schema": "aql-search/1",
        "total": len(matched),
        "returned": len(sliced),
        "items": sliced,
    }


def agent_card(rec: Dict[str, Any]) -> Dict[str, Any]:
    """Return a compact (<250-token) JSON card for LLM agents and CLI ``aql model``."""
    nb = rec.get("notebook_track", "Atomistic_Quantum_Lab_Quickstart.ipynb")
    colab_base = f"https://colab.research.google.com/github/{REPO_SLUG}/blob/main/notebooks/"
    return {
        "schema": "aql-model/1",
        "id": rec["id"],
        "name": rec["name"],
        "engine": rec["engine"],
        "category": rec["category"],
        "subsection": rec["subsection"],
        "focus": rec["focus"],
        "viz3d": rec.get("viz3d", {}),
        "model_key": rec.get("model_key", ""),
        "model_class": rec.get("model_class", ""),
        "model_module": rec.get("model_module", ""),
        "code_url": f"{REPO_URL}/blob/main/{rec.get('model_module', 'src/atomistic_lab/models/__init__.py')}",
        "notebook_track": nb,
        "colab_url": f"{colab_base}{quote(nb)}",
        "explorer_3d_colab": f"{colab_base}07_200_3D_Quantum_Models_Visual_Explorer.ipynb",
        "live_3d_url": f"{LIVE_URL}?model={quote(rec['id'])}",
        "cli_cmd": f"aql run {rec['engine']} --agent",
        "train_cmd": f"aql train \"{rec['name']}\" --steps 20 --agent",
    }


def get_blueprint(query_or_id: str) -> Dict[str, Any]:
    """Resolve one blueprint by exact ID, exact name, or best keyword match."""
    _, records = load_blueprints()
    key = str(query_or_id).strip().lower()
    if not key:
        raise ValueError("Model identifier or name cannot be empty.")
    for rec in records:
        if rec["id"].lower() == key or rec["name"].lower() == key:
            return rec
    hits = search_blueprints(q=query_or_id, limit=1)["items"]
    if hits:
        return hits[0]
    raise KeyError(f"No method blueprint matched '{query_or_id}'.")


def taxonomy_tree(records: Optional[Sequence[Dict[str, Any]]] = None) -> Dict[str, Any]:
    """Group blueprint counts under the canonical 7 categories and 16 subsections."""
    if records is None:
        _, records = load_blueprints()

    categories_out: List[Dict[str, Any]] = []
    for cat_name, subsecs in CATEGORIES.items():
        cat_recs = [r for r in records if r.get("category") == cat_name]
        sub_list = []
        for sub in subsecs:
            sub_recs = [r for r in cat_recs if r.get("subsection") == sub]
            sub_list.append(
                {
                    "name": sub,
                    "count": len(sub_recs),
                    "engines": sorted({r.get("engine", "") for r in sub_recs if r.get("engine")}),
                }
            )
        categories_out.append(
            {
                "name": cat_name,
                "count": len(cat_recs),
                "subsections": sub_list,
            }
        )

    return {
        "schema": "aql-taxonomy/1",
        "repo": REPO_SLUG,
        "repo_url": REPO_URL,
        "live_url": LIVE_URL,
        "total": len(records),
        "n_categories": len(categories_out),
        "n_subsections": sum(len(c["subsections"]) for c in categories_out),
        "categories": categories_out,
    }


def csv_text(records: Sequence[Dict[str, Any]]) -> str:
    """Serialize blueprint records to RFC 4180 CSV text."""
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\n")
    writer.writerow(
        [
            "id",
            "name",
            "category",
            "subsection",
            "engine",
            "tags",
            "legacy_gap",
            "sovereign_upgrade",
            "focus",
        ]
    )
    for rec in records:
        writer.writerow(
            [
                rec.get("id", ""),
                rec.get("name", ""),
                rec.get("category", ""),
                rec.get("subsection", ""),
                rec.get("engine", ""),
                "; ".join(rec.get("tags", [])),
                rec.get("legacy_gap", ""),
                rec.get("sovereign_upgrade", ""),
                rec.get("focus", ""),
            ]
        )
    return buf.getvalue()


def bibtex_text(records: Sequence[Dict[str, Any]]) -> str:
    """Serialize blueprint records to BibTeX citing solely Atomistic Quantum Lab."""
    entries: List[str] = []
    for rec in records:
        cite_id = re.sub(r"[^a-zA-Z0-9_]", "_", rec.get("id", "entry"))
        name = str(rec.get("name", "Method")).replace("{", "").replace("}", "")
        cat = str(rec.get("category", "Atomistic ML")).replace("{", "").replace("}", "")
        sub = str(rec.get("subsection", "Core")).replace("{", "").replace("}", "")
        engine = str(rec.get("engine", "atomistic")).replace("{", "").replace("}", "")
        entries.append(
            "\n".join(
                [
                    f"@misc{{aql_{cite_id},",
                    f"  title = {{{name} ({cat} / {sub}) -- Sovereign {engine} Benchmark}},",
                    f"  author = {{Atomistic Quantum Lab ({REPO_SLUG})}},",
                    "  year = {2026},",
                    f"  howpublished = {{\\url{{{REPO_URL}}}}},",
                    f"  note = {{Live Workbench: {LIVE_URL}}}",
                    "}",
                ]
            )
        )
    return "\n\n".join(entries) + ("\n" if entries else "")
