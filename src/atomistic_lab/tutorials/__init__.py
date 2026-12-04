"""Interactive Beginner Tutorials & Self-Verifying Katas across 4 Sovereign Tracks."""

from typing import Any, Dict, List

TUTORIAL_TRACKS: List[Dict[str, str]] = [
    {
        "id": "track_atomistic",
        "title": "Track 1: Atomistic & 3D Studio Fundamentals",
        "vi_title": "Lo trinh 1: Nen tang Hoa hoc Luong tu & Studio 3D",
        "summary": "From zero to running H2 FCI/VQE, SO(3) force fields & cryptographic evidence.",
    },
    {
        "id": "track_qml",
        "title": "Track 2: Hybrid Quantum Machine Learning (PQC & QCNN)",
        "vi_title": "Lo trinh 2: Hoc may Luong tu Lai (PQC, Kraus & QCNN)",
        "summary": "Train Parameterized Quantum Circuits with Parameter-Shift, Adjoint, Rotosolve & Noise.",
    },
    {
        "id": "track_ft_qec",
        "title": "Track 3: Fault-Tolerant Quantum Algorithms, QEC & Resource Estimator",
        "vi_title": "Lo trinh 3: Sua loi Luong tu (QEC), Shor/Grover & Uoc tinh Tai nguyen",
        "summary": "Verify CHSH, Grover, Shor, 3-qubit/Steane QEC, and FeMoco physical-qubit budgets.",
    },
    {
        "id": "track_chemai",
        "title": "Track 4: OpenChem-Supercharged Molecular AI & Drug Design",
        "vi_title": "Lo trinh 4: AI Phan tu SMILES/Graph, DTI & Thiet ke Thuoc RL",
        "summary": "Master SmilesDataset, MolecularGraph, GCN QSAR, Protein-Ligand DTI & RL Generation.",
    },
]

TUTORIALS: List[Dict[str, Any]] = [
    {
        "id": "tut_01_first_h2_quantum",
        "index": 1,
        "track": "track_atomistic",
        "level": "Beginner",
        "est_minutes": 3,
        "title": "1. First Quantum Chemistry Simulation (H2 FCI vs VQE)",
        "vi_title": "1. Mo phong Hoa luong tu dau tien (H2 FCI & VQE)",
        "goal": "Compute exact H2 dissociation energy, electron correlation, and 2-qubit UCCSD VQE.",
        "vi_goal": "Tinh nang luong phan ly H2 chinh xac va chay VQE trong vai giay.",
        "concept": (
            "Electronic structure captures both mean-field repulsion (RHF) and instantaneous "
            "electron correlation (FCI - RHF). Sovereign VQE matches exact FCI to < 0.05 mHa."
        ),
        "code_snippet": (
            "from atomistic_lab.engines import run_engine\n"
            "res = run_engine('quantum_dft', r_ang=1.4, frac_xc=0.35)\n"
            "print(res['metrics']['fci_eh'], res['metrics']['vqe_err_mha'])"
        ),
        "cli_cmd": "aql run quantum_dft --agent",
        "studio_href": "index.html?engine=quantum_dft&tour=1",
        "colab_notebook": "Atomistic_Quantum_Lab_Quickstart.ipynb",
    },
    {
        "id": "tut_02_equivariant_mlip",
        "index": 2,
        "track": "track_atomistic",
        "level": "Beginner",
        "est_minutes": 4,
        "title": "2. Training an SO(3)-Equivariant Force Field (MACE)",
        "vi_title": "2. Huan luyen Truong luc Bat bien Xoay SO(3) (MACE)",
        "goal": "Train EquivariantMPNN and verify rotational energy/force invariance < 1e-8.",
        "vi_goal": "Huan luyen MACE/MPNN va kiem tra bat bien khi xoay phan tu 3D.",
        "concept": (
            "Rotating a molecule in 3D must never change its scalar energy and must rotate forces "
            "equivalently: F(Q*R) = Q * F(R)."
        ),
        "code_snippet": (
            "from atomistic_lab.models import benchmark_model\n"
            "res = benchmark_model('MACE', steps=12)\n"
            "print(res['final_loss'], res['rot_force_err'])"
        ),
        "cli_cmd": "aql train MACE --steps 12 --agent",
        "studio_href": "index.html?engine=force_fields&method=MACE",
        "colab_notebook": "02_Equivariant_MLIP_ActiveLearning_Suite.ipynb",
    },
    {
        "id": "tut_03_3d_studio_evidence",
        "index": 3,
        "track": "track_atomistic",
        "level": "Beginner",
        "est_minutes": 3,
        "title": "3. Navigating 260 3D Models & Cryptographic Evidence Vault",
        "vi_title": "3. Kham pha 260 Mo hinh 3D & Kho Bang chung SHA-256",
        "goal": "Resolve any blueprint card to its runnable class, 3D scene & MCP workflow.",
        "vi_goal": "Tra cuu nhanh bat ky mo hinh nao va xuat goi kiem chung SHA-256.",
        "concept": (
            "Instead of grepping raw files, AI agents and researchers use one compact agent card "
            "or the SHA-256 Evidence Vault for instant 100% reproducible dry-lab provenance."
        ),
        "code_snippet": (
            "from atomistic_lab.method_matrix import agent_card, get_blueprint\n"
            "card = agent_card(get_blueprint('FermiNet'))\n"
            "print(card['model_class'], card['live_3d_url'])"
        ),
        "cli_cmd": "aql model FermiNet --agent",
        "studio_href": "methods.html",
        "colab_notebook": "06_LLM_Agent_Autonomous_DryLab_Workflow.ipynb",
    },
    {
        "id": "tut_04_hello_many_worlds",
        "index": 4,
        "track": "track_qml",
        "level": "Beginner",
        "est_minutes": 5,
        "title": "4. Hello Many Worlds: Parameterized Quantum Circuits (PQC)",
        "vi_title": "4. Mach Luong tu Tham so hoa PQC & Dao ham Parameter-Shift",
        "goal": "Build a 2-qubit PQC and verify exact parity between Parameter-Shift & Adjoint grads.",
        "vi_goal": "Tao mach PQC va doi chieu gradient Parameter-Shift voi Adjoint chinh xac < 1e-10.",
        "concept": (
            "Parameter-Shift evaluates exact quantum gradients on real hardware using shifts "
            "+pi/2 and -pi/2: d<Z>/dtheta = (f(theta+pi/2) - f(theta-pi/2)) / 2."
        ),
        "code_snippet": (
            "from atomistic_lab.qml import PQCLayer, ParameterizedCircuit, QuantumCircuit\n"
            "pqc = ParameterizedCircuit(2, 2, lambda c, th: (c.ry(0, th[0], 0), c.cnot(0, 1)))\n"
            "layer = PQCLayer(pqc, 'ZZ'); print(layer.gradients(method='adjoint'))"
        ),
        "cli_cmd": "aql qml --mode pqc --agent",
        "studio_href": "index.html?engine=qml_hybrid",
        "colab_notebook": "09_Hybrid_Quantum_ML_PQC_QCNN_Noise.ipynb",
    },
    {
        "id": "tut_05_noisy_qcnn",
        "index": 5,
        "track": "track_qml",
        "level": "Intermediate",
        "est_minutes": 6,
        "title": "5. Quantum Convolutional Neural Networks (QCNN) & Kraus Noise",
        "vi_title": "5. Mang No-ron Tich chap Luong tu QCNN & Kenh Nhieu Kraus",
        "goal": "Classify entangled quantum phases vs product states & inspect NISQ purity decay.",
        "vi_goal": "Phan loai pha luong tu bang QCNN 4-qubit va mo phong nhieu Kraus.",
        "concept": (
            "QCNN alternates translation-invariant 2-qubit convolutions with pooling, achieving "
            "O(log N) depth while Kraus channels track realistic decoherence Tr(rho^2) < 1."
        ),
        "code_snippet": (
            "from atomistic_lab.qml import QCNNModel\n"
            "res = QCNNModel().fit_and_eval(steps=16)\n"
            "print(res['final_accuracy'], res['final_loss'])"
        ),
        "cli_cmd": "aql qml --mode qcnn --agent",
        "studio_href": "index.html?engine=qml_hybrid",
        "colab_notebook": "09_Hybrid_Quantum_ML_PQC_QCNN_Noise.ipynb",
    },
    {
        "id": "tut_06_barren_plateaus_rotosolve",
        "index": 6,
        "track": "track_qml",
        "level": "Intermediate",
        "est_minutes": 5,
        "title": "6. Fixing Barren Plateaus with Local Cost & Rotosolve",
        "vi_title": "6. Khac phuc Barren Plateau bang Ham chi phi Cuc bo & Rotosolve",
        "goal": "Observe exponential gradient decay in global PQCs and escape via Rotosolve.",
        "vi_goal": "Quan sat gradient suy giam theo so qubit va toi uu khong can learning rate.",
        "concept": (
            "Deep global observables vanish exponentially with qubit count (Barren Plateaus). "
            "Rotosolve jumps straight to the analytical cosine minimum along every gate angle."
        ),
        "code_snippet": (
            "from atomistic_lab.qml import diagnose_barren_plateau\n"
            "bp = diagnose_barren_plateau((2, 3, 4))\n"
            "print(bp['global_grad_variance'], bp['plateau_detected'])"
        ),
        "cli_cmd": "aql qml --mode barren --agent",
        "studio_href": "index.html?engine=qml_hybrid",
        "colab_notebook": "09_Hybrid_Quantum_ML_PQC_QCNN_Noise.ipynb",
    },
    {
        "id": "tut_07_chsh_grover_shor",
        "index": 7,
        "track": "track_ft_qec",
        "level": "Beginner",
        "est_minutes": 5,
        "title": "7. Quantum Algorithms Kata: CHSH Bell, Grover Search & Shor-15",
        "vi_title": "7. Thuat toan Luong tu: Tro choi Bell CHSH, Tim kiem Grover & Shor",
        "goal": "Beat the 75% classical CHSH limit (85.36%) and factor 15 = 3 x 5 via QPE.",
        "vi_goal": "Vuot nguong co dien CHSH (85.36%), tim trang thai Grover & phan tich thua so Shor.",
        "concept": (
            "Quantum entanglement achieves CHSH S = 2*sqrt(2), Grover yields quadratic O(sqrt(N)) "
            "speedup, and Shor QPE extracts modular period r=4 to factor composite integers."
        ),
        "code_snippet": (
            "from atomistic_lab.qstack import chsh_bell_game, quantum_order_finding\n"
            "print(chsh_bell_game()['quantum_win_prob'], quantum_order_finding(7, 15)['factors'])"
        ),
        "cli_cmd": "aql qstack --mode algo --agent",
        "studio_href": "index.html?engine=quantum_ft_qec",
        "colab_notebook": "10_Fault_Tolerant_Quantum_QEC_Resource_Estimation.ipynb",
    },
    {
        "id": "tut_08_qec_bitflip_surface",
        "index": 8,
        "track": "track_ft_qec",
        "level": "Intermediate",
        "est_minutes": 6,
        "title": "8. Quantum Error Correction Kata: Bit-Flip, Steane & Surface Code",
        "vi_title": "8. Sua loi Luong tu QEC: Ma 3-Qubit, Steane [[7,1,3]] & Surface Code",
        "goal": "Extract stabilizer syndromes without collapsing superposition & recover fidelity=1.0.",
        "vi_goal": "Do hoi chung loi (syndrome) va phuc hoi trang thai luong tu nguyen ven 100%.",
        "concept": (
            "Stabilizer parity checks (Z0Z1, Z1Z2) reveal WHICH qubit flipped without learning "
            "the encoded quantum state |psi>, enabling active recovery to fidelity 1.0."
        ),
        "code_snippet": (
            "from atomistic_lab.qstack import simulate_bitflip_code, steane_713_syndrome_check\n"
            "print(simulate_bitflip_code(1)['fidelity'], steane_713_syndrome_check(4)['recovered'])"
        ),
        "cli_cmd": "aql qstack --mode qec --agent",
        "studio_href": "index.html?engine=quantum_ft_qec",
        "colab_notebook": "10_Fault_Tolerant_Quantum_QEC_Resource_Estimation.ipynb",
    },
    {
        "id": "tut_09_resource_estimator_femoco",
        "index": 9,
        "track": "track_ft_qec",
        "level": "Advanced",
        "est_minutes": 5,
        "title": "9. Fault-Tolerant Resource Estimator (H2 -> LiPF6 Battery -> FeMoco)",
        "vi_title": "9. Uoc tinh Tai nguyen Qubit Vat ly & Thoi gian cho FeMoco",
        "goal": "Calculate logical qubits, surface-code distance d, T-count & physical runtime.",
        "vi_goal": "Tinh chinh xac so qubit vat ly va thoi gian giai bai toan xuc tac FeMoco.",
        "concept": (
            "Double-factorized qubitization lowers T-gate counts by orders of magnitude while "
            "Surface Code + 15-to-1 T-factories size real fault-tolerant supercomputers."
        ),
        "code_snippet": (
            "from atomistic_lab.qstack import estimate_resources\n"
            "qre = estimate_resources('FeMoco', hw_profile='superconducting_1e-4')\n"
            "print(qre['code_distance'], qre['total_physical_qubits'], qre['runtime_human'])"
        ),
        "cli_cmd": "aql qstack --molecule FeMoco --agent",
        "studio_href": "index.html?engine=quantum_ft_qec",
        "colab_notebook": "10_Fault_Tolerant_Quantum_QEC_Resource_Estimation.ipynb",
    },
    {
        "id": "tut_10_smiles_data_layer",
        "index": 10,
        "track": "track_chemai",
        "level": "Beginner",
        "est_minutes": 4,
        "title": "10. OpenChem SMILES Data Layer, Augmentation & Lipinski Ro5",
        "vi_title": "10. Lop du lieu SMILES Data Layer, Tang cuong & Quy tac Lipinski",
        "goal": "Tokenize Aspirin SMILES, augment via DFS randomization & compute MW/LogP/QED.",
        "vi_goal": "Tach token SMILES, sinh bien the ngau nhien va tinh MW/LogP/TPSA/QED.",
        "concept": (
            "SmilesTokenizer preserves 2-char halogens and rings; SmilesEnumerator acts as free "
            "data augmentation by re-rooting molecular traversal without altering the molecule."
        ),
        "code_snippet": (
            "from atomistic_lab.chem_ai import SmilesEnumerator, compute_descriptors\n"
            "d = compute_descriptors('CC(=O)Oc1ccccc1C(=O)O')\n"
            "print(d['formula'], d['mw'], d['qed'], SmilesEnumerator().enumerate_many(d['smiles'], 3))"
        ),
        "cli_cmd": "aql chemai --mode descriptors --agent",
        "studio_href": "index.html?engine=chemai_drug",
        "colab_notebook": "11_OpenChem_SMILES_Graph_DTI_RL_DrugDesign.ipynb",
    },
    {
        "id": "tut_11_graph_qsar_dti",
        "index": 11,
        "track": "track_chemai",
        "level": "Intermediate",
        "est_minutes": 5,
        "title": "11. Graph2Label GCN & Protein-Ligand DTI Affinity Prediction",
        "vi_title": "11. Mang Do thi Phan tu Graph2Label GCN & Tuong tac Thuoc-Protein DTI",
        "goal": "Build normalized molecular Laplacians and train Graph2Label & MoleculeProtein2Label.",
        "vi_goal": "Xay dung do thi phan tu va huan luyen mo hinh du doan LogP va ai luc DTI.",
        "concept": (
            "Graph2Label propagates atom features along normalized adjacency D^(-1/2)(A+I)D^(-1/2), "
            "while MoleculeProtein2Label fuses graph embeddings with kinase amino-acid frequencies."
        ),
        "code_snippet": (
            "from atomistic_lab.chem_ai import Graph2Label, GraphDataset, load_dataset\n"
            "raw = load_dataset('logp')\n"
            "print(Graph2Label().fit_dataset(GraphDataset(raw['smiles'], raw['targets'])))"
        ),
        "cli_cmd": "aql chemai --mode qsar --agent",
        "studio_href": "index.html?engine=chemai_drug",
        "colab_notebook": "11_OpenChem_SMILES_Graph_DTI_RL_DrugDesign.ipynb",
    },
    {
        "id": "tut_12_generative_rl_drugs",
        "index": 12,
        "track": "track_chemai",
        "level": "Advanced",
        "est_minutes": 5,
        "title": "12. Generative Drug Design with REINFORCE Policy Gradient",
        "vi_title": "12. Thiet ke Thuoc Tao sinh bang Hoc tang cuong Policy Gradient RL",
        "goal": "Steer candidate molecules toward target LogP=2.2 and high QED drug-likeness.",
        "vi_goal": "Toi uu chinh sach sinh phan tu thuoc dat chuan QED cao & LogP muc tieu.",
        "concept": (
            "REINFORCE updates molecular policy logits with R(m) combining QED desirability and "
            "Lipinski rule-of-five compliance, maximizing expected reward over valid scaffolds."
        ),
        "code_snippet": (
            "from atomistic_lab.chem_ai import GenerativeDrugRL\n"
            "rl = GenerativeDrugRL(target_logp=2.2).optimize(steps=18)\n"
            "print(rl['final_expected_reward'], rl['top_candidates'][0]['name'])"
        ),
        "cli_cmd": "aql chemai --mode rl --agent",
        "studio_href": "index.html?engine=chemai_drug",
        "colab_notebook": "11_OpenChem_SMILES_Graph_DTI_RL_DrugDesign.ipynb",
    },
]


def list_tutorials(track: str = "") -> Dict[str, Any]:
    """Return structured tracks and interactive beginner tutorials."""
    tr_key = track.strip().lower()
    items = [
        t for t in TUTORIALS if not tr_key or tr_key in t["track"].lower() or tr_key in t["id"].lower()
    ]
    return {
        "schema": "aql-tutorials/1",
        "total_tracks": len(TUTORIAL_TRACKS),
        "total_tutorials": len(items),
        "tracks": TUTORIAL_TRACKS,
        "tutorials": items,
    }


def get_tutorial(lesson_id: str) -> Dict[str, Any]:
    """Look up a single tutorial lesson by ID, index number, or keyword."""
    q = str(lesson_id).strip().lower()
    for t in TUTORIALS:
        if t["id"].lower() == q or str(t["index"]) == q or q in t["title"].lower():
            return t
    raise KeyError(f"Unknown tutorial '{lesson_id}'. Valid IDs: {[t['id'] for t in TUTORIALS]}")


def verify_tutorial(lesson_id: str) -> Dict[str, Any]:
    """Execute the live scientific verification check for one beginner tutorial lesson."""
    t = get_tutorial(lesson_id)
    tid = t["id"]
    metrics: Dict[str, Any] = {}
    passed = False

    if tid == "tut_01_first_h2_quantum":
        from atomistic_lab.engines import run_engine

        r = run_engine("quantum_dft", r_ang=1.4)
        metrics = r["metrics"]
        passed = metrics["vqe_err_mha"] < 0.05
    elif tid == "tut_02_equivariant_mlip":
        from atomistic_lab.models import benchmark_model

        r = benchmark_model("MACE", steps=10)
        metrics = {"final_loss": r["final_loss"], "rot_force_err": r["rot_force_err"]}
        passed = bool(r["passed"])
    elif tid == "tut_03_3d_studio_evidence":
        from atomistic_lab.method_matrix import agent_card, get_blueprint

        c = agent_card(get_blueprint("FermiNet"))
        metrics = {"model_class": c["model_class"], "id": c["id"]}
        passed = bool(c["model_class"] and c["code_url"])
    elif tid in ("tut_04_hello_many_worlds", "tut_05_noisy_qcnn", "tut_06_barren_plateaus_rotosolve"):
        from atomistic_lab.qml import run_qml_suite

        r = run_qml_suite(task=tid)
        metrics = {
            "grad_parity_err": r["grad_parity_err"],
            "qcnn_accuracy": r["qcnn"]["final_accuracy"],
            "plateau_detected": r["barren_plateau"]["plateau_detected"],
        }
        passed = bool(r["passed"])
    elif tid in ("tut_07_chsh_grover_shor", "tut_08_qec_bitflip_surface", "tut_09_resource_estimator_femoco"):
        from atomistic_lab.qstack import run_qstack_suite

        r = run_qstack_suite(task=tid, molecule="FeMoco")
        metrics = {
            "chsh_win": r["algorithms"]["chsh"]["quantum_win_prob"],
            "steane_recovered": r["qec"]["steane"]["recovered"],
            "femoco_physical_qubits": r["resource_estimator"]["total_physical_qubits"],
        }
        passed = bool(r["passed"])
    else:
        from atomistic_lab.chem_ai import run_chemai_suite

        r = run_chemai_suite(task=tid)
        metrics = {
            "aspirin_mw": r["descriptors"]["mw"],
            "graph_rmse": r["graph2label"]["rmse"],
            "rl_reward": r["generative_rl"]["final_expected_reward"],
        }
        passed = bool(r["passed"])

    return {
        "schema": "aql-tutorial-run/1",
        "id": tid,
        "title": t["title"],
        "passed": passed,
        "metrics": metrics,
        "studio_href": t["studio_href"],
    }


def verify_all_tutorials() -> Dict[str, Any]:
    """Run and verify all 12 beginner-to-research katas end-to-end."""
    results = [verify_tutorial(t["id"]) for t in TUTORIALS]
    return {
        "schema": "aql-tutorials-bench/1",
        "total_tutorials": len(results),
        "passed": all(r["passed"] for r in results),
        "results": results,
    }
