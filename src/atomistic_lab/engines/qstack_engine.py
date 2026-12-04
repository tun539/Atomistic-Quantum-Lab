"""Sovereign Engine #11: Fault-Tolerant Quantum Chemistry, QEC & Resource Estimation."""

from typing import Any, Dict, List

from atomistic_lab.qstack import (
    estimate_resources,
    run_qstack_suite,
    surface_code_threshold_curve,
)


def run_quantum_ft_qec(
    molecule: str = "FeMoco",
    p_phys: float = 1e-4,
    code_dist: int = 9,
    mode: str = "resource_est",
) -> Dict[str, Any]:
    """Run fault-tolerant QPE, 3-qubit/Steane QEC, Shor/Grover & Azure-grade QRE."""
    suite = run_qstack_suite(task=mode, molecule=molecule)
    qre = estimate_resources(molecule=molecule, hw_profile="superconducting_1e-4", p_phys=p_phys)
    curve = surface_code_threshold_curve(p_phys=max(1e-5, float(p_phys)))

    # 3x3 stabilizer lattice 3D visualization
    atoms: List[Dict[str, Any]] = []
    bonds: List[List[int]] = []
    for r in range(3):
        for c in range(3):
            idx = len(atoms)
            is_anc = (r + c) % 2 == 1
            atoms.append(
                {
                    "elem": "N" if is_anc else "C",
                    "r": [round((c - 1) * 1.4, 3), round((r - 1) * 1.4, 3), 0.35 if is_anc else 0.0],
                    "q": -0.5 if is_anc else 0.5,
                    "label": f"{'Anc' if is_anc else 'Data'}_{r}{c}",
                }
            )
            if c > 0:
                bonds.append([idx - 1, idx])
            if r > 0:
                bonds.append([idx - 3, idx])

    return {
        "params": {
            "molecule": qre["molecule"],
            "p_phys": float(p_phys),
            "code_dist": int(code_dist),
            "mode": mode,
        },
        "metrics": {
            "n_logical_qubits": qre["n_logical_qubits"],
            "code_distance": qre["code_distance"],
            "total_physical_qubits": qre["total_physical_qubits"],
            "t_count": qre["t_count"],
            "runtime_seconds": qre["runtime_seconds"],
            "qpe_err_ha": suite["qpe_h2"]["qpe_err_ha"],
            "bitflip_fidelity": suite["qec"]["bitflip"]["fidelity"],
            "chsh_win_prob": suite["algorithms"]["chsh"]["quantum_win_prob"],
            "grover_target_prob": suite["algorithms"]["grover"]["target_prob"],
        },
        "series": {
            "primary": [{"x": row["distance"], "y": row["p_logical"]} for row in curve],
            "bars": [
                {"label": "Algo Phys", "value": qre["algo_physical_qubits"]},
                {"label": "T-Factories", "value": qre["t_factory_physical_qubits"]},
                {"label": "Total Phys", "value": qre["total_physical_qubits"]},
            ],
        },
        "scene3d": {
            "kind": "surface_code_lattice",
            "title": f"Surface Code d={qre['code_distance']} ({qre['molecule']})",
            "atoms": atoms,
            "bonds": bonds,
            "arrows": [{"from": [0.0, 0.0, 0.0], "to": [0.0, 0.0, 1.2], "label": "Z_Syndrome"}],
        },
    }
