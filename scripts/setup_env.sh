#!/usr/bin/env bash
set -euo pipefail

# One-command zero-dead-time setup for Atomistic Quantum Lab (Linux / macOS / WSL2)
WITH_SCIENCE=0
if [[ "${1:-}" == "--science" ]]; then
  WITH_SCIENCE=1
fi

PYTHON_BIN="${PYTHON_BIN:-python3}"
if ! command -v "$PYTHON_BIN" >/dev/null 2>&1; then
  PYTHON_BIN="python"
fi

echo "[AQL] Using $($PYTHON_BIN --version)"
if command -v uv >/dev/null 2>&1; then
  echo "[AQL] Creating .venv with uv..."
  uv venv .venv --python "$PYTHON_BIN"
  # shellcheck disable=SC1091
  source .venv/bin/activate
  if [[ "$WITH_SCIENCE" -eq 1 ]]; then
    uv pip install -e ".[dev,science]"
  else
    uv pip install -e ".[dev]"
  fi
else
  echo "[AQL] Creating .venv with venv + pip..."
  "$PYTHON_BIN" -m venv .venv
  # shellcheck disable=SC1091
  source .venv/bin/activate
  python -m pip install --upgrade pip
  if [[ "$WITH_SCIENCE" -eq 1 ]]; then
    pip install -e ".[dev,science]"
  else
    pip install -e ".[dev]"
  fi
fi

echo "[AQL] Running core lint, pytest, and CLI sanity..."
ruff check .
pytest -q
aql engines --agent >/dev/null
python scripts/build_site.py --out _site

if command -v node >/dev/null 2>&1; then
  node tests/test_web.cjs
fi

if [[ "$WITH_SCIENCE" -eq 1 ]]; then
  echo "[AQL] Verifying all scientific CI oracles..."
  python evidence/verify_science.py
fi

echo "[AQL] Setup complete. Activate with: source .venv/bin/activate"
