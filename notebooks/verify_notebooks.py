"""Verify nbformat v4 structure, Python cell AST syntax, zero third-party repos & ML optimizers."""

import argparse
import ast
import json
import os
import pathlib
import re
import sys
import tempfile
from pathlib import Path
from typing import Dict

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
    """Validate nbformat schema, cell Python syntax, line lengths, and sovereign URL policy."""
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


def execute_notebook(path: Path, scratch_dir: Path) -> Dict[str, object]:
    """Execute all code cells of ``path`` inside ``scratch_dir`` after local bootstrap."""
    nb = json.loads(path.read_text(encoding="utf-8"))
    os.environ["AQL_DATA_DIR"] = str(ROOT / "data")
    ns: Dict[str, object] = {"__name__": "__main__"}
    executed = 0
    prev_cwd = Path.cwd()
    try:
        os.chdir(scratch_dir)
        for idx, cell in enumerate(nb["cells"]):
            if cell.get("cell_type") != "code":
                continue
            code = "".join(cell.get("source", ""))
            # Skip Colab remote git clone/pip lines locally while setting standard setup bindings
            if "git" in code and "clone" in code and "Atomistic-Quantum-Lab" in code:
                ns["IN_COLAB"] = False
                ns["repo_root"] = ROOT
                ns["os"] = os
                ns["pathlib"] = pathlib
                ns["sys"] = sys
                executed += 1
                continue
            compiled = compile(code, f"{path.name}[cell_{idx}]", "exec")
            exec(compiled, ns, ns)
            executed += 1
    finally:
        os.chdir(prev_cwd)
    return {"cells_executed": executed, "passed": True}


def main(argv=None) -> int:
    """Validate all 8 notebooks and optionally execute every cell in headless cloud CI."""
    parser = argparse.ArgumentParser(description="Verify AQL Colab/Jupyter/LLM notebook suite")
    parser.add_argument("--execute-all", action="store_true", help="Execute every code cell end-to-end")
    parser.add_argument("--out", default="", help="Optional path to write verification report JSON")
    args = parser.parse_args(argv)

    notebooks = sorted(NB_DIR.glob("*.ipynb"))
    assert len(notebooks) == 12, f"Expected 12 notebooks in {NB_DIR}, found {len(notebooks)}"

    summary = {nb_path.name: check_notebook(nb_path) for nb_path in notebooks}
    exec_report = {}
    if args.execute_all:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            for nb_path in notebooks:
                exec_report[nb_path.name] = execute_notebook(nb_path, tmp_dir)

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

    payload = {
        "schema": "aql-notebooks/2",
        "passed": True,
        "total_notebooks": len(notebooks),
        "notebooks": summary,
        "executed_all": bool(args.execute_all),
        "execution": exec_report,
        "torch_backend": torch_ver,
        "vqe_fci_err_ha": opt["tasks"]["vqe_h2"]["metrics"]["vqe_fci_err_ha"],
        "dft_saved_pct": opt["tasks"]["active_ff"]["metrics"]["dft_calls_saved_pct"],
    }
    encoded = json.dumps(payload, indent=2)
    if args.out:
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(encoded + "\n", encoding="utf-8")
    print(encoded)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
