# Sovereign Scientific Model Zoo (`src/atomistic_lab/models/`)

All **200 blueprints** across the atomistic ML, computational chemistry, biomolecular, catalysis, quantum phenomena, and quantum turbulence landscape are implemented as **19 runnable, SE(3)-verified architectures** grouped scientifically into **7 clean domain modules**.

## Architecture & Module Map (`19 Classes / 7 Modules / 200 Blueprints`)

| Domain Module | Model Classes | Covered Blueprints | Physical Guarantees |
|---|---|---|---|
| [`quantum_chemistry.py`](../src/atomistic_lab/models/quantum_chemistry.py) | `NeuralXCFunctional`, `NeuralWavefunctionQMC`, `EquivariantHamiltonianNet` | 40 | STO-3G FCI/RHF parity, Kato cusp, Jacobi diagonalization |
| [`force_fields.py`](../src/atomistic_lab/models/force_fields.py) | `EnergyConservingKernelFF`, `DescriptorBehlerNet`, `EquivariantMPNN`, `AtomisticTransformerFF`, `UniversalFoundationMLIP`, `DifferentiableEmpiricalFF` | 109 | $E(3)$ invariant energy (`<1e-15`), conservative $SO(3)$ forces (`<1e-9`) |
| [`semi_empirical.py`](../src/atomistic_lab/models/semi_empirical.py) | `DeltaMLSemiEmpirical`, `NonAdiabaticVibronicNet` | 15 | Tight-binding Delta-ML & 2-state conical intersection PES |
| [`coarse_grained.py`](../src/atomistic_lab/models/coarse_grained.py) | `CoarseGrainedForceNet`, `FlowMatchingBackmapper` | 6 | Harmonic CG PMF + Boltzmann flow score velocity |
| [`enhanced_sampling.py`](../src/atomistic_lab/models/enhanced_sampling.py) | `NeuralCollectiveVar`, `NeuralBiasPotential` | 4 | Bounded slow-mode CVs + Well-Tempered Gaussian bias |
| [`qmmm.py`](../src/atomistic_lab/models/qmmm.py) | `PolarizableQMMMNet`, `ElectrochemicalInterfaceNet` | 8 | Induced-dipole $-\frac{1}{2}\alpha\|\mathbf{E}_{\text{MM}}\|^2$ & Helmholtz EDL |
| [`quantum_physics.py`](../src/atomistic_lab/models/quantum_physics.py) | `VariationalQuantumAnsatz`, `NeuralTurbulenceOperator` | 18 | Parameterized UCCSD/Floquet ansatz & Kolmogorov-Kelvin spectrum |

## Quick Usage (Python, PyTorch, CLI & MCP)

```python
from atomistic_lab.models import build_model, benchmark_all_models

mace_net = build_model("MACE")        # -> EquivariantMPNN (SO(3) Bessel x Y_lm)
report = mace_net.train_benchmark(steps=20)
assert report["passed"] is True and report["rot_force_err"] < 1e-8
```

```sh
aql models --agent                    # List all 19 architectures + 200-blueprint counts
aql train MACE --steps 20 --agent     # Train & SE(3)-verify any model architecture
aql train all --steps 12 --agent      # Full 19-architecture comparative benchmark
```
