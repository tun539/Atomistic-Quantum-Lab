# Environment Setup & Runtime Installation Guide

All simulation source code, bug fixes, CLI commands (`aql`), MCP server (`aql-mcp`), and browser WebGL2 studio files live directly inside our owned repositories:

- **Primary Repository:** https://github.com/tun539/Atomistic-Quantum-Lab
- **Mirror Hub:** https://github.com/tun539/Atomistic-Machine-Learning-for-Computational-Chemistry
- **Live 3D Studio (Zero Install):** https://tun539.github.io/Atomistic-Quantum-Lab/
- **Colab GPU/CPU Quickstart:** https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/Atomistic_Quantum_Lab_Quickstart.ipynb

---

## 1. Prerequisites & Official Tool Setup Links

Install these standard runtime tools first before setting up local execution or verification:

| Component | Recommended Version | Official Installation & Documentation | Purpose |
|---|---|---|---|
| **Python** | `3.10`, `3.11`, or `3.12` | https://www.python.org/downloads/ | Runs all 12 engines, CLI (`aql`), MS2 matcher & MCP (`aql-mcp`) |
| **uv** *(fast installer)* | Latest | https://docs.astral.sh/uv/ | 10x faster `.venv` creation & reproducible dependency sync |
| **PyTorch** | `>=2.2` | https://pytorch.org/ | Runs GPU/CPU Neural-XC, VQE autograd, Committee UQ & REINFORCE notebooks |
| **JupyterLab** | `>=4.0` | https://jupyter.org/ | Runs all 12 local/interactive `.ipynb` notebooks under `notebooks/` |
| **Node.js** | `20+ LTS` | https://nodejs.org/ | Runs Web bundle checks (`tests/test_web.cjs`) and Chrome CDP E2E tests |
| **Google Chrome** | Latest | https://www.google.com/chrome/ | Verifies WebGL2 hardware shaders and 2D software canvas fallback |
| **Git** | Latest | https://git-scm.com/downloads | Clone & sync from `tun539/Atomistic-Quantum-Lab` |

---

## 2. One-Command Quick Setup Scripts (Included in This Repo)

### Linux / macOS / WSL2 (Bash)
```sh
git clone https://github.com/tun539/Atomistic-Quantum-Lab.git
cd Atomistic-Quantum-Lab
chmod +x scripts/setup_env.sh
./scripts/setup_env.sh --science
```

### Windows (PowerShell 5.1+)
```powershell
git clone https://github.com/tun539/Atomistic-Quantum-Lab.git
cd Atomistic-Quantum-Lab
.\scripts\setup_env.ps1
```

> **Windows Note:** `pip install -e ".[dev]"` works natively on Windows in ~5 seconds (zero C++ compiler needed) and runs all **12 engines**, MS2 spectral matcher (`aql ms2`), **CLI**, **MCP server**, `ruff`, `pytest`, static site build (`_site/`), and Chrome CDP WebGL2 E2E tests. The heavy C/Fortran scientific verification suite (`pip install -e ".[science]"`) has prebuilt manylinux wheels for Linux/WSL2/CI (or Conda-Forge on Windows).

---

## 3. Scientific Verification Packages (Official PyPI & Docs)

When running `pip install -e ".[science]"` or `pip install -r evidence/requirements.txt` (used by `python evidence/verify_science.py`), the following upstream scientific engines are installed:

| Scientific Oracle | PyPI Package | Official Documentation | Verified Engines |
|---|---|---|---|
| **PySCF** (`>=2.6`) | https://pypi.org/project/pyscf/ | https://pyscf.org/ | `quantum_dft` (STO-3G RHF/FCI) |
| **QuTiP** (`>=5.0`) | https://pypi.org/project/qutip/ | https://qutip.org/ | `sqm_vibronic`, `quantum_phenomena` |
| **ASE** (`>=3.23`) | https://pypi.org/project/ase/ | https://wiki.fysik.dtu.dk/ase/ | `force_fields`, `enhanced_sampling`, `catalysis_kinetics` |
| **pymatgen** (`>=2024.8.9`) | https://pypi.org/project/pymatgen/ | https://pymatgen.org/ | `force_fields`, `catalysis_kinetics` |
| **RDKit** (`>=2024.3`) | https://pypi.org/project/rdkit/ | https://www.rdkit.org/ | `coarse_grained`, `catalysis_kinetics` |
| **Biopython** (`>=1.83`) | https://pypi.org/project/biopython/ | https://biopython.org/ | `qmmm_bio` (`1MBO`), `coarse_grained` (`1UBQ`) |
| **PyBaMM** (`>=25.6.0`) | https://pypi.org/project/pybamm/ | https://www.pybamm.org/ | `qmmm_bio` (`Chen2020` SPM vs DFN) |
| **NumPy / SciPy** | https://pypi.org/project/numpy/ | https://numpy.org/doc/ | All 12 engines & 2D FFT split-step GPE vortex verifier |

---

## 4. Upstream Bugs Fixed & Maintained Inside `tun539/Atomistic-Quantum-Lab`

Instead of cloning dozens of broken upstream research repos, all fixes are unified and regression-tested inside `src/atomistic_lab/` & `studio/`:
1. **RHF Dissociation Collapse (`quantum_dft`)**: Fixed restricted spin degeneracy failures by coupling exact contracted STO-3G FCI and Neural-XC exchange mixing.
2. **Transfer-Matrix Barrier Divergence (`quantum_phenomena`)**: Fixed `E == V0` `0/0` NaN singularity in textbook rectangular barrier tunneling scripts with analytical limit continuation ensuring `R + T = 1.0`.
3. **Split-Step GPE Norm Blowup (`quantum_turbulence`)**: Fixed explicit Euler amplitude blowup near quantized vortex cores using unitary spectral FFT split-step propagation (`norm drift < 1e-11`).
4. **21-Column mmCIF Parsing Failures (`qmmm_bio` / `structure.html`)**: Fixed `label_alt_id` & heterogeneous ligand frame mismatches on real PDB `1MBO` (`153` residues) and `1UBQ` (`76` residues).
5. **Symplectic Energy Drift (`enhanced_sampling` / `force_fields`)**: Replaced dissipative naive Euler integrators with symplectic Velocity Verlet + BAOAB Langevin sampling (`OOD SO(3) err < 1e-12`).

---

## 5. Google Antigravity (`agy`) IDE, CLI & MCP Agent Integration

Install ML/DL/Jupyter extras (`torch`, `scikit-learn`, `scipy`, `matplotlib`, `jupyterlab`, `nbformat`):
```sh
pip install -e ".[dev,ml]"
python notebooks/verify_notebooks.py
aql optimize all --agent
aql ms2 --analog --agent
jupyter lab notebooks/
```

Register `aql-mcp` (14 tools, stdio JSON-RPC 2.0) in `~/.gemini/config/mcp_config.json` for Google Antigravity (`agy` IDE/App/CLI — see https://antigravity.google/docs/mcp.md and https://antigravity.google/docs/skills.md):

```json
{
  "mcpServers": {
    "atomistic-quantum-lab": {
      "command": "aql-mcp"
    }
  }
}
```

Use compact `--agent` JSON flags (`aql map --agent`, `aql model MACE --agent`, `aql ms2 --agent`) guided by the sub-900 B `AGENTS.md` map to cut agent token overhead by >100x while keeping tool discovery automatic.

Verify locally at any time:
```sh
ruff check .
pytest -q
python scripts/build_site.py --out _site
node tests/test_web.cjs
node scripts/verify_live_chrome.cjs _site
```
