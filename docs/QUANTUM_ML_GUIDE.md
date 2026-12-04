# Hybrid Quantum Machine Learning Guide (`atomistic_lab.qml`)

Zero-dependency pure-Python 2^n statevector and density-matrix Kraus QML framework with optional PyTorch `torch.autograd.Function` integration (`PQCLayer.to_torch_layer()`).

- **Simulators**: `QuantumCircuit` (Clifford + Rx/Ry/Rz/Rzz/CRX/Toffoli), `ParameterizedCircuit`, and `NoisyQuantumSimulator` (depolarizing, amplitude damping, phase damping, bit-flip Kraus operators conserving `Tr(rho) == 1.0`).
- **Differentiators**: `ParameterShiftDifferentiator` (`+/- pi/2`), `AdjointDifferentiator` (reverse-mode `O(depth * 2^n)`, parity `< 1e-10`), `FiniteDifferenceDifferentiator`, and `diagnose_barren_plateau`.
- **Optimizers & Architectures**: `RotosolveOptimizer` (analytical coordinate cosine minimum), `SPSAOptimizer` (2 evals/step), `QCNNModel` (4-qubit conv + pooling phase classifier), `QAOAMaxCut`.

```bash
aql qml --mode all --agent
```
