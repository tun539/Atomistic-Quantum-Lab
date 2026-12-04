"""Deterministic AI workflow copilot mapping physical systems and budgets to AQL engines."""

from typing import Any, Dict, List, Tuple

from atomistic_lab.method_matrix import search_blueprints
from atomistic_lab.registry import PILLAR_MAP, PILLARS

_SYSTEM_RULES: Tuple[Tuple[str, Tuple[str, ...]], ...] = (
    (
        "qmmm_bio",
        (
            "battery",
            "electrochem",
            "electrolyte",
            "dfn",
            "spm",
            "chen2020",
            "heme",
            "myoglobin",
            "1mbo",
            "qmmm",
            "qm/mm",
            "metalloprotein",
            "polarizable",
            "pocket",
            "oxygen",
        ),
    ),
    (
        "quantum_dft",
        (
            "h2",
            "dft",
            "xc",
            "fci",
            "rhf",
            "vqe",
            "uccsd",
            "wavefunction",
            "orbital",
            "vmc",
            "jastrow",
            "dissociation",
            "electronic",
            "fractional",
            "sto-3g",
        ),
    ),
    (
        "force_fields",
        (
            "crystal",
            "fcc",
            "cu",
            "copper",
            "alloy",
            "lattice",
            "strain",
            "phonon",
            "mlff",
            "umlip",
            "equivariant",
            "force",
            "hessian",
            "active",
            "argon",
            "lj",
            "solid",
        ),
    ),
    (
        "sqm_vibronic",
        (
            "vibronic",
            "conical",
            "pyrazine",
            "mqb",
            "lindblad",
            "excited",
            "photochem",
            "decoherence",
            "smm",
            "magnet",
            "zeeman",
            "spin",
            "tight-binding",
            "sqm",
        ),
    ),
    (
        "coarse_grained",
        (
            "protein",
            "peptide",
            "folding",
            "cg",
            "coarse",
            "ubiquitin",
            "1ubq",
            "ramachandran",
            "backmap",
            "backbone",
        ),
    ),
    (
        "enhanced_sampling",
        (
            "rare",
            "sampling",
            "metadynamics",
            "wt-metad",
            "muller",
            "barrier",
            "fes",
            "free_energy",
            "kramers",
            "baoab",
            "langevin",
            "enhanced",
        ),
    ),
    (
        "catalysis_kinetics",
        (
            "catalysis",
            "catalyst",
            "sabatier",
            "volcano",
            "tof",
            "bep",
            "adsorption",
            "slab",
            "pt",
            "platinum",
            "surface",
            "microkinetic",
            "co",
        ),
    ),
    (
        "quantum_phenomena",
        (
            "superposition",
            "entanglement",
            "bell",
            "duality",
            "tunneling",
            "uncertainty",
            "heisenberg",
            "quantization",
            "hilbert",
            "bloch",
            "casimir",
            "virtual",
            "qubit",
            "wavepacket",
        ),
    ),
    (
        "quantum_turbulence",
        (
            "turbulence",
            "vortex",
            "vortices",
            "superfluid",
            "bec",
            "condensate",
            "gpe",
            "gross-pitaevskii",
            "kelvin",
            "kolmogorov",
            "biot-savart",
            "tangle",
            "vinen",
        ),
    ),
    (
        "qml_hybrid",
        (
            "qml",
            "pqc",
            "qcnn",
            "rotosolve",
            "spsa",
            "kraus",
            "barren",
            "parameter-shift",
            "adjoint",
            "qaoa",
            "noisy",
        ),
    ),
    (
        "quantum_ft_qec",
        (
            "femoco",
            "qre",
            "resource",
            "surface code",
            "steane",
            "bit-flip",
            "syndrome",
            "qec",
            "jordan-wigner",
            "bravyi-kitaev",
            "fcidump",
            "qpe",
            "shor",
            "grover",
            "chsh",
        ),
    ),
    (
        "chemai_drug",
        (
            "smiles",
            "qsar",
            "drug",
            "dti",
            "lipinski",
            "qed",
            "tanimoto",
            "morgan",
            "reinforce",
            "aspirin",
            "caffeine",
            "admet",
            "gcn",
            "kinase",
        ),
    ),
)


def _score_engine(text: str) -> str:
    """Pick the highest-scoring sovereign engine for a system/query string."""
    lower = text.lower()
    if lower.strip() in PILLAR_MAP:
        return lower.strip()
    best_id = "force_fields"
    best_score = -1
    for engine_id, keywords in _SYSTEM_RULES:
        score = sum(1 for kw in keywords if kw in lower)
        if score > best_score:
            best_score = score
            best_id = engine_id
    return best_id


def _tuned_params(engine_id: str, budget: str, text: str) -> Dict[str, Any]:
    """Produce default parameters tuned for budget and domain context."""
    pillar = PILLAR_MAP[engine_id]
    params: Dict[str, Any] = {c["name"]: c["default"] for c in pillar["controls"]}
    b = budget.strip().lower()
    lower = text.lower()

    if b in ("fast", "light"):
        if "vqe_steps" in params:
            params["vqe_steps"] = 10
        if "budget" in params:
            params["budget"] = 8
        if "flow_steps" in params:
            params["flow_steps"] = 8
        if "n_steps" in params:
            params["n_steps"] = 400
    elif b in ("accurate", "gpu", "quantum", "hpc"):
        if "vqe_steps" in params:
            params["vqe_steps"] = 40
        if "budget" in params:
            params["budget"] = 20
        if "flow_steps" in params:
            params["flow_steps"] = 28
        if "n_steps" in params:
            params["n_steps"] = 1600

    if engine_id == "qmmm_bio":
        if "2c" in lower or "fast_charge" in lower or "high_rate" in lower:
            params["c_rate"] = 2.0
        elif "battery" in lower and "0.2c" in lower:
            params["c_rate"] = 0.2
        if "deoxy" in lower:
            params["ligand_state"] = "deoxy"
        elif "co" in lower.split():
            params["ligand_state"] = "co"

    return params


def recommend(
    system: str = "battery",
    budget: str = "cpu",
    query: str = "",
    limit: int = 6,
) -> Dict[str, Any]:
    """Recommend engine, parameters, blueprints, CLI command, and verifier."""
    combined = f"{system} {query}".strip()
    engine_id = _score_engine(combined)
    pillar = PILLAR_MAP[engine_id]
    params = _tuned_params(engine_id, budget, combined)

    lim = max(1, int(limit))
    search_res = search_blueprints(q=query or system, engine=engine_id, limit=lim)
    items = search_res["items"]
    if not items:
        items = search_blueprints(engine=engine_id, limit=lim)["items"]

    compact_bps: List[Dict[str, Any]] = [
        {
            "id": b["id"],
            "name": b["name"],
            "category": b["category"],
            "subsection": b["subsection"],
            "tags": b.get("tags", []),
        }
        for b in items
    ]

    param_flags = " ".join(f"--param {k}={v}" for k, v in params.items())
    cli_cmd = f"aql run {engine_id} {param_flags} --json".strip()
    primary_oracle = pillar["oracles"][0] if pillar.get("oracles") else "ase"
    verifier_cmd = f"python evidence/verify_science.py --oracle {primary_oracle}"

    return {
        "schema": "aql-copilot/1",
        "system": system,
        "budget": budget,
        "query": query,
        "recommended_engine": engine_id,
        "title": pillar["title"],
        "scene3d_kind": pillar["scene3d"],
        "oracles": list(pillar["oracles"]),
        "default_params": params,
        "legacy_gap": pillar["legacy_gap"],
        "sovereign_upgrade": pillar["sovereign_upgrade"],
        "blueprints": compact_bps,
        "cli_command": cli_cmd,
        "verifier": verifier_cmd,
        "available_engines": [p["id"] for p in PILLARS],
    }
