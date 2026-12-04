"""Sovereign Engine #12: OpenChem-Supercharged Molecular AI & Generative Drug RL."""

from typing import Any, Dict, List

from atomistic_lab.chem_ai import compute_descriptors, run_chemai_suite, smiles_to_graph


def run_chemai_drug(
    smiles: str = "CC(=O)Oc1ccccc1C(=O)O",
    target_logp: float = 2.2,
    rl_steps: int = 18,
    mode: str = "qsar_rl",
) -> Dict[str, Any]:
    """Run SMILES/Graph QSAR, Protein-Ligand DTI & REINFORCE generative drug optimization."""
    res = run_chemai_suite(task=mode, smiles=smiles, target_logp=target_logp, rl_steps=rl_steps)
    desc = compute_descriptors(smiles)
    graph = smiles_to_graph(smiles)

    atoms: List[Dict[str, Any]] = []
    for idx, a in enumerate(graph.atoms):
        atoms.append(
            {
                "elem": a["symbol"],
                "r": [a["x"], a["y"], a["z"]],
                "q": round(float(a["formal_charge"]), 3),
                "label": f"{a['symbol']}{idx + 1}",
            }
        )
    if len(atoms) < 2:
        atoms = [
            {"elem": "C", "r": [0.0, 0.0, 0.0], "q": 0.0, "label": "C1"},
            {"elem": "O", "r": [1.4, 0.0, 0.0], "q": -0.2, "label": "O2"},
        ]
    bonds = [[u, v] for u, v, _, _ in graph.bonds]

    rl = res["generative_rl"]
    return {
        "params": {
            "smiles": smiles,
            "target_logp": round(float(target_logp), 3),
            "rl_steps": int(rl_steps),
            "mode": mode,
        },
        "metrics": {
            "mw_da": desc["mw"],
            "logp": desc["logp"],
            "qed": desc["qed"],
            "tpsa": desc["tpsa"],
            "lipinski_pass": 1.0 if desc["lipinski_pass"] else 0.0,
            "smiles2label_rmse": res["smiles2label"]["rmse"],
            "graph2label_rmse": res["graph2label"]["rmse"],
            "dti_rmse_pkd": res["dti_model"]["rmse_pkd"],
            "rl_final_reward": rl["final_expected_reward"],
            "rl_validity_pct": rl["validity_pct"],
        },
        "series": {
            "primary": [{"x": idx, "y": val} for idx, val in enumerate(rl["reward_history"])],
            "bars": [
                {"label": c["name"][:14], "value": c["reward"]}
                for c in rl["top_candidates"]
            ],
        },
        "scene3d": {
            "kind": "drug_smiles_pocket",
            "title": f"Drug Graph {desc.get('formula', 'Mol')} (QED={desc.get('qed', 0)})",
            "atoms": atoms,
            "bonds": bonds,
            "arrows": [{"from": [0.0, 0.0, 0.0], "to": [1.5, 0.8, 0.6], "label": "HBond_Vector"}],
        },
    }
