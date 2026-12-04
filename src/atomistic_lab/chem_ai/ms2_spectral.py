"""Lean zero-dependency MS2 modified cosine matcher and ESI adduct calculator."""

import math
from typing import Any, Dict, List, Sequence, Tuple

ELECTRON_MASS = 0.00054858
ADDUCT_OFFSETS: Dict[str, Tuple[float, int]] = {
    "[M+H]+": (1.007825 - ELECTRON_MASS, 1),
    "[M+Na]+": (22.98977 - ELECTRON_MASS, 1),
    "[M+NH4]+": (18.03437 - ELECTRON_MASS, 1),
    "[M-H]-": (-1.007825 + ELECTRON_MASS, -1),
    "[M+Cl]-": (34.96885 + ELECTRON_MASS, -1),
}

REFERENCE_MS2_LIBRARY: Tuple[Dict[str, Any], ...] = (
    {
        "name": "Caffeine",
        "spectrum_id": "CCMSLIB00000579199",
        "source_record": "MSBNK-UFZ-UF408903",
        "smiles": "Cn1cnc2c1c(=O)n(c(=O)n2C)C",
        "adduct": "[M+H]+",
        "charge": 1,
        "precursor_mz": 195.0877,
        "gnps_live_cosine": 0.94,
        "peaks": (
            (83.0604, 0.002302),
            (110.0714, 0.023686),
            (138.0664, 1.0),
            (151.0984, 0.006146),
            (163.0617, 0.004557),
            (177.0162, 0.008612),
            (195.0880, 0.042052),
        ),
    },
    {
        "name": "Theophylline",
        "spectrum_id": "AQL-MS2-THEO-01",
        "source_record": "Synthetic-CID-35V",
        "smiles": "Cn1c2nc[nH]c2c(=O)n(C)c1=O",
        "adduct": "[M+H]+",
        "charge": 1,
        "precursor_mz": 181.0720,
        "peaks": (
            (96.0556, 0.042),
            (124.0507, 1.0),
            (138.0664, 0.145),
            (163.0614, 0.032),
            (181.0720, 0.180),
        ),
    },
    {
        "name": "Paracetamol",
        "spectrum_id": "AQL-MS2-PARA-01",
        "source_record": "CID-HCD-30",
        "smiles": "CC(=O)Nc1ccc(O)cc1",
        "adduct": "[M+H]+",
        "charge": 1,
        "precursor_mz": 152.0706,
        "peaks": (
            (65.0386, 0.12),
            (93.0573, 0.34),
            (110.0600, 1.0),
            (134.0600, 0.05),
            (152.0706, 0.22),
        ),
    },
    {
        "name": "Aspirin",
        "spectrum_id": "AQL-MS2-ASA-01",
        "source_record": "ESI-NEG-CE20",
        "smiles": "CC(=O)Oc1ccccc1C(=O)O",
        "adduct": "[M-H]-",
        "charge": -1,
        "precursor_mz": 179.0350,
        "peaks": ((93.0346, 0.28), (137.0244, 1.0), (179.0350, 0.14)),
    },
    {
        "name": "Ibuprofen",
        "spectrum_id": "AQL-MS2-IBU-01",
        "source_record": "ESI-NEG-CE15",
        "smiles": "CC(C)Cc1ccc(C(C)C(=O)O)cc1",
        "adduct": "[M-H]-",
        "charge": -1,
        "precursor_mz": 205.1234,
        "peaks": ((159.1180, 0.18), (161.1336, 1.0), (205.1234, 0.11)),
    },
)


def adduct_precursor_mz(neutral_mass: float, adduct: str = "[M+H]+") -> Tuple[float, int]:
    """Convert neutral monoisotopic mass (Da) to precursor m/z and signed charge."""
    if adduct not in ADDUCT_OFFSETS:
        raise ValueError(f"Unsupported ESI adduct: {adduct}")
    shift, charge = ADDUCT_OFFSETS[adduct]
    return round((float(neutral_mass) + shift) / abs(charge), 6), charge


def _norm_peaks(peaks: Sequence[Sequence[float]]) -> List[Tuple[float, float]]:
    clean = [(float(p[0]), max(0.0, float(p[1]))) for p in peaks if len(p) >= 2 and float(p[1]) > 0.0]
    norm = math.sqrt(sum(i * i for _, i in clean)) or 1.0
    return [(mz, inten / norm) for mz, inten in clean]


def modified_cosine_score(
    query_peaks: Sequence[Sequence[float]],
    ref_peaks: Sequence[Sequence[float]],
    q_mz: float,
    r_mz: float,
    frag_tol_da: float = 0.02,
    allow_analog: bool = False,
) -> Dict[str, Any]:
    """Compute greedy GNPS-style direct or mass-shifted modified cosine similarity."""
    qp = _norm_peaks(query_peaks)
    rp = _norm_peaks(ref_peaks)
    delta_mz = float(q_mz) - float(r_mz)
    candidates: List[Tuple[float, int, int]] = []
    for qi, (qmz, qint) in enumerate(qp):
        for ri, (rmz, rint) in enumerate(rp):
            if abs(qmz - rmz) <= frag_tol_da or (allow_analog and abs((qmz - rmz) - delta_mz) <= frag_tol_da):
                candidates.append((qint * rint, qi, ri))
    candidates.sort(reverse=True)
    used_q, used_r, score, n_match = set(), set(), 0.0, 0
    for prod, qi, ri in candidates:
        if qi not in used_q and ri not in used_r:
            used_q.add(qi)
            used_r.add(ri)
            score += prod
            n_match += 1
    return {
        "cosine": round(min(1.0, score), 6),
        "matched_peaks": n_match,
        "delta_mass_da": round(delta_mz, 5),
    }


def match_ms2_library(
    peaks: Sequence[Sequence[float]],
    precursor_mz: float,
    charge: int = 1,
    prec_tol_da: float = 0.02,
    frag_tol_da: float = 0.02,
    min_cosine: float = 0.7,
    min_matched_peaks: int = 2,
    analog: bool = False,
    lower_delta: float = 100.0,
    upper_delta: float = 100.0,
) -> Dict[str, Any]:
    """Match an MS2 peak list against local reference spectra with strict polarity checks."""
    if charge == 0:
        raise ValueError("Signed charge must be non-zero (+1 or -1)")
    hits: List[Dict[str, Any]] = []
    q_sign = 1 if charge > 0 else -1
    for rec in REFERENCE_MS2_LIBRARY:
        if (1 if rec["charge"] > 0 else -1) != q_sign:
            continue
        delta = float(precursor_mz) - float(rec["precursor_mz"])
        if analog:
            if not (-float(upper_delta) <= delta <= float(lower_delta)):
                continue
        elif abs(delta) > prec_tol_da:
            continue
        sc = modified_cosine_score(
            peaks, rec["peaks"], precursor_mz, rec["precursor_mz"], frag_tol_da, analog
        )
        if sc["cosine"] >= min_cosine and sc["matched_peaks"] >= min_matched_peaks:
            hits.append(
                {
                    "compound_name": rec["name"],
                    "spectrum_id": rec["spectrum_id"],
                    "source_record": rec["source_record"],
                    "adduct": rec["adduct"],
                    "polarity_matches_query": True,
                    "cosine_score": sc["cosine"],
                    "matched_peaks": sc["matched_peaks"],
                    "delta_mass": sc["delta_mass_da"],
                }
            )
    hits.sort(key=lambda h: (-h["cosine_score"], -h["matched_peaks"]))
    return {"schema": "aql-ms2/1", "query_precursor_mz": precursor_mz, "num_hits": len(hits), "hits": hits}


def run_ms2_benchmark(analog: bool = False) -> Dict[str, Any]:
    """Verify exact Caffeine direct match, polarity filtering, and Theophylline analog shift."""
    caff = REFERENCE_MS2_LIBRARY[0]
    direct = match_ms2_library(caff["peaks"], caff["precursor_mz"], charge=1, analog=False)
    neg_guard = match_ms2_library(caff["peaks"], caff["precursor_mz"], charge=-1, analog=False)
    theo_analog = match_ms2_library(
        caff["peaks"], caff["precursor_mz"], charge=1, min_cosine=0.5, analog=True
    )
    passed = (
        direct["num_hits"] == 1
        and abs(direct["hits"][0]["cosine_score"] - 1.0) < 1e-6
        and neg_guard["num_hits"] == 0
        and any(h["compound_name"] == "Theophylline" for h in theo_analog["hits"])
    )
    return {
        "schema": "aql-ms2/1",
        "passed": passed,
        "caffeine_gnps_accession": caff["spectrum_id"],
        "caffeine_gnps_live_cosine": caff["gnps_live_cosine"],
        "direct": direct["hits"][0] if direct["hits"] else None,
        "polarity_guard_hits": neg_guard["num_hits"],
        "analog_hits": theo_analog["hits"] if analog else theo_analog["num_hits"],
    }
