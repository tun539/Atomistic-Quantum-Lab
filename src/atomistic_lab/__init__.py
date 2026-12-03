"""Atomistic Quantum Lab: sovereign pure-Python scientific engines and CLI/MCP platform."""

from atomistic_lab.engines import ENGINES, run_engine
from atomistic_lab.registry import CATEGORIES, LIVE_URL, PILLARS, REPO_SLUG, REPO_URL, VERSION

__version__ = VERSION

__all__ = [
    "CATEGORIES",
    "ENGINES",
    "LIVE_URL",
    "PILLARS",
    "REPO_SLUG",
    "REPO_URL",
    "VERSION",
    "__version__",
    "run_engine",
]
