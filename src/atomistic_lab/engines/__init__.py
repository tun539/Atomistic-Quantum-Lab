"""Unified dispatcher for all 12 sovereign computational physics, quantum & molecular AI engines."""

import copy
import functools
import time
from typing import Any, Callable, Dict, Tuple

from atomistic_lab.engines.atomistic import (
    run_catalysis_kinetics,
    run_enhanced_sampling,
    run_force_fields,
)
from atomistic_lab.engines.biomolecular import run_coarse_grained, run_qmmm_bio
from atomistic_lab.engines.chemai_engine import run_chemai_drug
from atomistic_lab.engines.qml_engine import run_qml_hybrid
from atomistic_lab.engines.qstack_engine import run_quantum_ft_qec
from atomistic_lab.engines.quantum import run_quantum_dft, run_sqm_vibronic
from atomistic_lab.engines.quantum_fields import run_quantum_phenomena, run_quantum_turbulence

ENGINES: Dict[str, Callable[..., Dict[str, Any]]] = {
    "quantum_dft": run_quantum_dft,
    "force_fields": run_force_fields,
    "sqm_vibronic": run_sqm_vibronic,
    "coarse_grained": run_coarse_grained,
    "enhanced_sampling": run_enhanced_sampling,
    "qmmm_bio": run_qmmm_bio,
    "catalysis_kinetics": run_catalysis_kinetics,
    "quantum_phenomena": run_quantum_phenomena,
    "quantum_turbulence": run_quantum_turbulence,
    "qml_hybrid": run_qml_hybrid,
    "quantum_ft_qec": run_quantum_ft_qec,
    "chemai_drug": run_chemai_drug,
}


@functools.lru_cache(maxsize=128)
def _cached_engine_payload(engine_id: str, frozen_params: Tuple[Tuple[str, Any], ...]) -> Dict[str, Any]:
    """Memoize deterministic engine outputs by sorted parameter items."""
    fn = ENGINES[engine_id]
    return fn(**dict(frozen_params))


def run_engine(engine_id: str, **kwargs: Any) -> Dict[str, Any]:
    """Execute a registered engine and wrap output with schema and elapsed timing."""
    if engine_id not in ENGINES:
        valid = ", ".join(sorted(ENGINES))
        raise KeyError(f"Unknown engine '{engine_id}'. Valid engines: {valid}")
    t0 = time.perf_counter()
    frozen = tuple(sorted((k, v) for k, v in kwargs.items()))
    payload = _cached_engine_payload(engine_id, frozen)
    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    result = copy.deepcopy(payload)
    result["schema"] = "aql-sim/1"
    result["engine"] = engine_id
    result["elapsed_ms"] = round(elapsed_ms, 3)
    return result


def run_all_engines() -> Dict[str, Dict[str, Any]]:
    """Run all 9 registered sovereign engines with default parameters."""
    return {eid: run_engine(eid) for eid in ENGINES}
