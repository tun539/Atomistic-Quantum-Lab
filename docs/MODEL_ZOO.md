# Sovereign Scientific Model Zoo (`src/atomistic_lab/models/`)

All **260 blueprints** across atomistic ML, computational chemistry, biomolecular QM/MM, hybrid quantum ML, fault-tolerant quantum & QEC, and SMILES/Graph drug discovery are implemented as **28 runnable, SE(3)-verified architectures** grouped into **10 domain modules**.

## Architecture & Module Map (`28 Classes / 10 Modules / 260 Blueprints`)

| Domain Module | Model Classes | Covered | Physical Guarantees |
|---|---|---|---|
| [`quantum_chemistry.py`](../src/atomistic_lab/models/quantum_chemistry.py) | `NeuralXCFunctional`, `NeuralWavefunctionQMC`, `EquivariantHamiltonianNet` | 40 | STO-3G FCI/RHF parity, Kato cusp, Jacobi solver |
| [`force_fields.py`](../src/atomistic_lab/models/force_fields.py) | `EnergyConservingKernelFF`, `DescriptorBehlerNet`, `EquivariantMPNN`, `AtomisticTransformerFF`, `UniversalFoundationMLIP`, `DifferentiableEmpiricalFF` | 109 | $E(3)$ invariant energy (`<1e-15`), conservative $SO(3)$ forces (`<1e-9`) |
| [`semi_empirical.py`](../src/atomistic_lab/models/semi_empirical.py) | `DeltaMLSemiEmpirical`, `NonAdiabaticVibronicNet` | 15 | Tight-binding Delta-ML & conical intersection PES |
| [`coarse_grained.py`](../src/atomistic_lab/models/coarse_grained.py) | `CoarseGrainedForceNet`, `FlowMatchingBackmapper` | 6 | Harmonic CG PMF + Boltzmann flow score velocity |
| [`enhanced_sampling.py`](../src/atomistic_lab/models/enhanced_sampling.py) | `NeuralCollectiveVar`, `NeuralBiasPotential` | 4 | Bounded slow-mode CVs + Well-Tempered Gaussian bias |
| [`qmmm.py`](../src/atomistic_lab/models/qmmm.py) | `PolarizableQMMMNet`, `ElectrochemicalInterfaceNet` | 8 | Induced-dipole & Helmholtz EDL polarization |
| [`quantum_physics.py`](../src/atomistic_lab/models/quantum_physics.py) | `VariationalQuantumAnsatz`, `NeuralTurbulenceOperator` | 18 | Parameterized UCCSD/Floquet & Kolmogorov-Kelvin E(k) |
| [`qml_models.py`](../src/atomistic_lab/models/qml_models.py) | `HybridPQCNet`, `QuantumConvNet`, `NoisyVariationalQML` | 20 | Parameter-shift/Adjoint PQC, O(log N) QCNN, Kraus noise |
| [`ft_quantum.py`](../src/atomistic_lab/models/ft_quantum.py) | `JordanWignerQPENet`, `SurfaceCodeDecoderNet`, `ResourceParetoEstimator` | 20 | Jordan-Wigner/BK QPE, Steane/Surface QEC & FeMoco QRE |
| [`chem_ai_models.py`](../src/atomistic_lab/models/chem_ai_models.py) | `SmilesSequenceQSAR`, `MolecularGraphGNN`, `GenerativeRLDrugDesigner` | 20 | SMILES/Graph GCN QSAR, DTI pKd & REINFORCE QED |

## Quick Usage (Python, PyTorch, CLI & MCP)

```python
from atomistic_lab.models import build_model

mace_net = build_model("MACE")        # -> EquivariantMPNN (SO(3) Bessel x Y_lm)
report = mace_net.train_benchmark(steps=20)
assert report["passed"] is True and report["rot_force_err"] < 1e-8
```

```sh
aql models --agent                    # List all 28 architectures + 260-blueprint counts
aql train MACE --steps 20 --agent     # Train & SE(3)-verify any model architecture
aql train all --steps 12 --agent      # Full 28-architecture comparative benchmark
```
