param(
  [switch]$Science
)

$ErrorActionPreference = "Stop"
Write-Host "[AQL] Checking Python runtime..."
python --version

if (Get-Command uv -ErrorAction SilentlyContinue) {
  Write-Host "[AQL] Creating .venv via uv..."
  uv venv .venv
  . .\.venv\Scripts\Activate.ps1
  if ($Science) {
    uv pip install -e ".[dev,science]"
  } else {
    uv pip install -e ".[dev]"
  }
} else {
  Write-Host "[AQL] Creating .venv via python -m venv..."
  python -m venv .venv
  . .\.venv\Scripts\Activate.ps1
  python -m pip install --upgrade pip setuptools
  if ($Science) {
    pip install -e ".[dev,science]"
  } else {
    pip install -e ".[dev]"
  }
}

Write-Host "[AQL] Verifying lint, pytest, 9 engines & static WebGL2 build..."
ruff check .
pytest -q
aql engines --agent | Out-Null
python scripts/build_site.py --out _site

if (Get-Command node -ErrorAction SilentlyContinue) {
  node tests/test_web.cjs
}

if ($Science) {
  python evidence/verify_science.py
}

Write-Host "[AQL] Setup complete! Open _site/index.html or run: node scripts/verify_live_chrome.cjs _site"
