"""Verify nbformat v4 structure, Python cell AST syntax, zero third-party repos & ML optimizers."""

import ast
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NB_DIR = ROOT / "notebooks"
SRC_DIR = ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

DISALLOWED_URL = re.compile(
    r"https?://(?:github\.com|gitlab\.com|huggingface\.co)/"
    r"(?!tun539/(?:Atomistic-Quantum-Lab|Atomistic-Machine-Learning-for-Computational-Chemistry)\b)",
    re.IGNORECASE,
)


def check_notebook(path: Path) -> int:
    """Validate nbformat schema, cell Python syntax, and sovereign URL policy."""
    raw = path.read_text(encoding="utf-8")
    m = DISALLOWED_URL.search(raw)
    assert m is None, f"{path.name}: disallowed external repo URL {m.group(0)}"

    nb = json.loads(raw)
    assert nb.get("nbformat") == 4, f"{path.name}: expected nbformat == 4"
    cells = nb.get("cells")
    assert isinstance(cells, list) and len(cells) >= 3, f"{path.name}: expected >= 3 cells"

    code_cells = 0
    for idx, cell in enumerate(cells):
        ctype = cell.get("cell_type")
        assert ctype in {"markdown", "code", "raw"}, f"{path.name} cell {idx}: invalid {ctype}"
        src = cell.get("source", "")
        text = "".join(src) if isinstance(src, list) else str(src)
        assert text.strip(), f"{path.name} cell {idx}: empty source"
        if ctype == "code":
            code_cells += 1
            clean = [
                line if not line.lstrip().startswith(("!", "%")) else "pass"
                for line in text.splitlines()
            ]
            ast.parse("\n".join(clean), filename=f"{path.name}[cell_{idx}]")
    assert code_cells >= 2, f"{path.name}: expected >= 2 code cells"
    return code_cells


def main() -> int:
    """Validate all notebooks/*.ipynb and replay core ML/DL/Quantum optimizer baselines."""
    notebooks = sorted(NB_DIR.glob("*.ipynb"))
    assert len(notebooks) >= 6, f"Expected >= 6 notebooks in {NB_DIR}, found {len(notebooks)}"

    summary = {}
    for nb_path in notebooks:
        summary[nb_path.name] = check_notebook(nb_path)

    from atomistic_lab.ml_suite import run_optimizer

    opt = run_optimizer("all")
    assert opt["passed"] is True
    assert opt["tasks"]["vqe_h2"]["metrics"]["vqe_fci_err_ha"] < 1e-4
    assert opt["tasks"]["active_ff"]["metrics"]["dft_calls_saved_pct"] >= 45.0
    assert opt["tasks"]["quantum_control"]["metrics"]["resonant_transmission"] > 0.99
    assert opt["tasks"]["turbulence_cascade"]["metrics"]["steady_vortex_density"] > 0.0
    assert opt["tasks"]["rl_sabatier"]["metrics"]["peak_log10_tof"] > -5.0

    try:
        import torch  # type: ignore

        torch_ver = torch.__version__
    except ImportError:
        torch_ver = "optional-not-installed"

    print(
        json.dumps(
            {
                "schema": "aql-notebooks/1",
                "passed": True,
                "notebooks": summary,
                "torch_backend": torch_ver,
                "vqe_fci_err_ha": opt["tasks"]["vqe_h2"]["metrics"]["vqe_fci_err_ha"],
                "dft_saved_pct": opt["tasks"]["active_ff"]["metrics"]["dft_calls_saved_pct"],
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
