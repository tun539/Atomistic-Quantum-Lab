"""Sovereign Fault-Tolerant Quantum Chemistry, QEC & Resource Estimation suite."""

from typing import Any, Dict

from atomistic_lab.qstack.algorithms import (
    chsh_bell_game,
    grover_search,
    ising_trotter_dynamics,
    quantum_order_finding,
)
from atomistic_lab.qstack.chemistry import (
    SAMPLE_H2_FCIDUMP,
    bravyi_kitaev_parity_map,
    exact_ground_energy,
    hubbard_hamiltonian,
    jordan_wigner_hamiltonian,
    parse_fcidump_text,
    run_qpe_eigenphase,
)
from atomistic_lab.qstack.error_correction import (
    simulate_bitflip_code,
    simulate_phaseflip_code,
    steane_713_syndrome_check,
    surface_code_threshold_curve,
)
from atomistic_lab.qstack.resource_estimator import (
    MOLECULE_PROFILES,
    estimate_resources,
    qubit_runtime_frontier,
)

__all__ = [
    "SAMPLE_H2_FCIDUMP",
    "MOLECULE_PROFILES",
    "parse_fcidump_text",
    "jordan_wigner_hamiltonian",
    "bravyi_kitaev_parity_map",
    "exact_ground_energy",
    "hubbard_hamiltonian",
    "run_qpe_eigenphase",
    "estimate_resources",
    "qubit_runtime_frontier",
    "simulate_bitflip_code",
    "simulate_phaseflip_code",
    "steane_713_syndrome_check",
    "surface_code_threshold_curve",
    "chsh_bell_game",
    "grover_search",
    "quantum_order_finding",
    "ising_trotter_dynamics",
    "run_qstack_suite",
]


def run_qstack_suite(task: str = "all", molecule: str = "FeMoco") -> Dict[str, Any]:
    """Execute integrated fault-tolerant chemistry, QEC, algorithms & QRE verification."""
    qpe = run_qpe_eigenphase(n_ancilla=7)
    bk = bravyi_kitaev_parity_map(n_orbitals=16)
    hub_ham = hubbard_hamiltonian(n_sites=2, t=1.0, u=4.0)
    hub_e = exact_ground_energy(hub_ham, n_elec=2)
    qre = estimate_resources(
        molecule=molecule, algorithm="double_factorized", hw_profile="superconducting_1e-4"
    )
    frontier = qubit_runtime_frontier(molecule=molecule)
    bf = simulate_bitflip_code(error_qubit=1)
    pf = simulate_phaseflip_code(error_qubit=2)
    steane = steane_713_syndrome_check(error_qubit=4, error_type="X")
    surf = surface_code_threshold_curve(p_phys=1e-3)
    chsh = chsh_bell_game()
    grover = grover_search(n_qubits=4, target=11)
    shor = quantum_order_finding(a=7, n_mod=15)
    ising = ising_trotter_dynamics(n_spins=4, steps=10)

    passed = (
        qpe["qpe_err_ha"] < 0.03
        and bk["bk_max_weight"] < bk["jw_max_weight"]
        and bf["recovered"]
        and pf["recovered"]
        and steane["recovered"]
        and chsh["violates_bell"]
        and grover["target_prob"] > 0.94
        and shor["factored"]
        and qre["total_physical_qubits"] > 0
    )

    return {
        "schema": "aql-qstack/1",
        "task": task,
        "molecule": molecule,
        "passed": passed,
        "qpe_h2": qpe,
        "bravyi_kitaev": bk,
        "hubbard_2site_gs": round(hub_e, 6),
        "resource_estimator": qre,
        "hardware_frontier": frontier,
        "qec": {"bitflip": bf, "phaseflip": pf, "steane": steane, "surface_curve": surf},
        "algorithms": {"chsh": chsh, "grover": grover, "shor_15": shor, "ising": ising},
    }
