# Fault-Tolerant Quantum Chemistry, QEC & Resource Estimation (`atomistic_lab.qstack`)

Integrates fermionic mappings, fault-tolerant quantum algorithms, active error correction codes, and physical-qubit Azure-grade resource sizing:

- **Fermionic Chemistry**: `parse_fcidump_text`, `jordan_wigner_hamiltonian`, `bravyi_kitaev_parity_map` ($O(\log N)$ Pauli weights), `hubbard_hamiltonian`, `run_qpe_eigenphase` (7-ancilla H2 QPE).
- **Error Correction**: `simulate_bitflip_code` (`fidelity == 1.0`), `simulate_phaseflip_code`, `steane_713_syndrome_check` (`[[7,1,3]]` Hamming CSS decoding), and `surface_code_threshold_curve`.
- **Resource Estimator (`estimate_resources`)**: Calculates logical qubits, odd surface-code distance $d$ under 1% logical budget, 15-to-1 T-factory footprint, total physical qubits, and runtime across `H2`, `LiH`, `H2O`, `Cr2`, `LiPF6_EC`, `Ru_Catalyst`, and `FeMoco`.

```bash
aql qstack --molecule FeMoco --agent
```
