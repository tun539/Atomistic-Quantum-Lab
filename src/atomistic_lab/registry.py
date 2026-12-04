"""Central registry for Atomistic Quantum Lab taxonomy, pillars, and parameter specs."""

from typing import Any, Dict, List, Tuple

VERSION = "2.0.0"
REPO_SLUG = "tun539/Atomistic-Quantum-Lab"
REPO_URL = "https://github.com/tun539/Atomistic-Quantum-Lab"
LIVE_URL = "https://tun539.github.io/Atomistic-Quantum-Lab/"

CATEGORIES: Dict[str, Tuple[str, ...]] = {
    "Recently updated": ("Recently Added or Updated",),
    "Quantum Chemistry Method": ("Core", "Quantum Monte Carlo", "Green Function"),
    "Force Field Method": (
        "Kernel Methods",
        "Not based on Graph Models",
        "Graph Domain Models",
        "Transformer Domain Models",
        "Universal Models",
        "Empirical Force Fields",
        "Tools & Potentials",
    ),
    "Semi-Empirical Quantum Mechanical Method": ("With SQM Feature", "Without SQM Feature"),
    "Coarse-Grained Method": ("Core",),
    "Enhanced Sampling Method": ("Core",),
    "QM/MM Model": ("Core",),
    "Hybrid Quantum Machine Learning": ("PQC & Gradients", "QCNN & Noise Channels"),
    "Fault-Tolerant Quantum & QEC": ("FT Algorithms & QPE", "Error Correction & QRE"),
    "Molecular AI & Drug Discovery": ("SMILES & Graph Layers", "DTI & Generative RL"),
}

PILLARS: List[Dict[str, Any]] = [
    {
        "id": "quantum_dft",
        "index": 1,
        "title": "Neural Wavefunction, Differentiable XC-DFT & UCCSD VQE",
        "short_title": "Quantum & Neural-XC",
        "category": "Quantum Chemistry Method",
        "legacy_gap": (
            "Isolated SCF/VMC loops lack unified fractional-spin diagnostics "
            "& browser 3D nodal orbital preview"
        ),
        "sovereign_upgrade": (
            "Couples exact STO-3G FCI, Slater-Jastrow VMC cusp, Neural-XC mixing "
            "& 2-qubit UCCSD VQE with live 3D lobes"
        ),
        "oracles": ("pyscf",),
        "scene3d": "orbital",
        "controls": (
            {
                "name": "r_ang",
                "label": "H2 Bond Length (A)",
                "type": "float",
                "default": 1.4,
                "min": 0.5,
                "max": 3.0,
                "step": 0.05,
            },
            {
                "name": "frac_xc",
                "label": "Fractional-Spin XC Mix",
                "type": "float",
                "default": 0.35,
                "min": 0.0,
                "max": 1.0,
                "step": 0.05,
            },
            {
                "name": "vqe_steps",
                "label": "UCCSD VQE Steps",
                "type": "int",
                "default": 20,
                "min": 2,
                "max": 60,
                "step": 1,
            },
            {
                "name": "jastrow_cusp",
                "label": "Slater-Jastrow Cusp",
                "type": "float",
                "default": 0.6,
                "min": 0.0,
                "max": 1.0,
                "step": 0.05,
            },
        ),
    },
    {
        "id": "force_fields",
        "index": 2,
        "title": "Equivariant SO(3) Force Fields, Active Uncertainty & Phonon MD",
        "short_title": "Equivariant MLFF",
        "category": "Force Field Method",
        "legacy_gap": (
            "Static RMSE fails on OOD strained lattices without uncertainty quantification "
            "or Hessian checks"
        ),
        "sovereign_upgrade": (
            "Combines SO(3) radial/angular kernel + finite-diff phonon Hessian "
            "+ committee uncertainty + D-optimal active selection"
        ),
        "oracles": ("ase", "pymatgen"),
        "scene3d": "crystal",
        "controls": (
            {
                "name": "temp_k",
                "label": "Temperature (K)",
                "type": "float",
                "default": 600.0,
                "min": 100.0,
                "max": 1400.0,
                "step": 25.0,
            },
            {
                "name": "budget",
                "label": "Active DFT Budget",
                "type": "int",
                "default": 12,
                "min": 4,
                "max": 32,
                "step": 1,
            },
            {
                "name": "strain_pct",
                "label": "Lattice Strain (%)",
                "type": "float",
                "default": 0.0,
                "min": -8.0,
                "max": 10.0,
                "step": 0.5,
            },
            {
                "name": "cut_ang",
                "label": "Cutoff Radius (A)",
                "type": "float",
                "default": 5.5,
                "min": 4.0,
                "max": 7.0,
                "step": 0.25,
            },
        ),
    },
    {
        "id": "sqm_vibronic",
        "index": 3,
        "title": "SCC Tight-Binding & Driven MQB Vibronic + SMM Quantum Dynamics",
        "short_title": "SQM & Vibronic MQB",
        "category": "Semi-Empirical Quantum Mechanical Method",
        "legacy_gap": (
            "Adiabatic SQM misses excited-state conical intersection branching "
            "& Lindblad decoherence"
        ),
        "sovereign_upgrade": (
            "Couples SCC tight-binding gap with 2-state MQB Lindblad propagation "
            "(QuTiP parity <1e-4) + SMM Zeeman spin crossover"
        ),
        "oracles": ("qutip",),
        "scene3d": "vibronic_pes",
        "controls": (
            {
                "name": "coupling",
                "label": "Vibronic Coupling (fs^-1)",
                "type": "float",
                "default": 0.11,
                "min": 0.01,
                "max": 0.25,
                "step": 0.01,
            },
            {
                "name": "dephasing",
                "label": "Lindblad Dephasing (fs^-1)",
                "type": "float",
                "default": 0.018,
                "min": 0.001,
                "max": 0.08,
                "step": 0.002,
            },
            {
                "name": "field_amp",
                "label": "Laser Drive Amp (fs^-1)",
                "type": "float",
                "default": 0.04,
                "min": 0.0,
                "max": 0.15,
                "step": 0.005,
            },
            {
                "name": "j_mev",
                "label": "Heisenberg J (meV)",
                "type": "float",
                "default": -4.5,
                "min": -10.0,
                "max": -0.2,
                "step": 0.1,
            },
        ),
    },
    {
        "id": "coarse_grained",
        "index": 4,
        "title": "Boltzmann Flow-Matching Coarse-Grained & 1UBQ Backmapper",
        "short_title": "Coarse-Grained Flow",
        "category": "Coarse-Grained Method",
        "legacy_gap": (
            "Unconstrained CG potentials lose Boltzmann basin populations "
            "& backbone reconstruction fidelity"
        ),
        "sovereign_upgrade": (
            "Temperature-steerable flow-matching score field over (phi,psi) wells "
            "synced with all-atom backmapping & 1UBQ contacts"
        ),
        "oracles": ("biopython",),
        "scene3d": "peptide_cg",
        "controls": (
            {
                "name": "temp_k",
                "label": "Temperature (K)",
                "type": "float",
                "default": 310.0,
                "min": 260.0,
                "max": 420.0,
                "step": 5.0,
            },
            {
                "name": "n_beads",
                "label": "CG Backbone Beads",
                "type": "int",
                "default": 18,
                "min": 8,
                "max": 76,
                "step": 2,
            },
            {
                "name": "flow_steps",
                "label": "Flow-Matching Steps",
                "type": "int",
                "default": 16,
                "min": 4,
                "max": 40,
                "step": 2,
            },
            {
                "name": "friction",
                "label": "Langevin Friction (ps^-1)",
                "type": "float",
                "default": 1.5,
                "min": 0.2,
                "max": 5.0,
                "step": 0.1,
            },
        ),
    },
    {
        "id": "enhanced_sampling",
        "index": 5,
        "title": "Well-Tempered Metadynamics & Symplectic BAOAB Rare-Event Sampler",
        "short_title": "Enhanced Sampling",
        "category": "Enhanced Sampling Method",
        "legacy_gap": (
            "Brute-force MD remains kinetically trapped inside single basins for microseconds"
        ),
        "sovereign_upgrade": (
            "Side-by-side unbiased MD vs 2D Muller-Brown Well-Tempered Metadynamics "
            "+ BAOAB Langevin & Kramers rate recovery"
        ),
        "oracles": ("ase",),
        "scene3d": "metadynamics_fes",
        "controls": (
            {
                "name": "temp_k",
                "label": "Temperature (K)",
                "type": "float",
                "default": 300.0,
                "min": 150.0,
                "max": 600.0,
                "step": 10.0,
            },
            {
                "name": "bias_factor",
                "label": "WT-MetaD Bias Factor",
                "type": "float",
                "default": 6.0,
                "min": 1.5,
                "max": 15.0,
                "step": 0.5,
            },
            {
                "name": "hill_ev",
                "label": "Gaussian Hill Height (eV)",
                "type": "float",
                "default": 0.035,
                "min": 0.01,
                "max": 0.08,
                "step": 0.005,
            },
            {
                "name": "n_steps",
                "label": "BAOAB MD Steps",
                "type": "int",
                "default": 1000,
                "min": 200,
                "max": 2500,
                "step": 100,
            },
            {
                "name": "seed",
                "label": "PRNG Seed",
                "type": "int",
                "default": 7,
                "min": 1,
                "max": 999,
                "step": 1,
            },
        ),
    },
    {
        "id": "qmmm_bio",
        "index": 6,
        "title": "Polarizable Electrostatic 1MBO Fe-Heme-O2 QM/MM & Battery DFN",
        "short_title": "Polarizable QM/MM & Cell",
        "category": "QM/MM Model",
        "legacy_gap": (
            "Mechanical embedding ignores protein pocket polarization "
            "& electron density redistribution at active site"
        ),
        "sovereign_upgrade": (
            "Induced-dipole polarizable QM/MM boundary on real 1MBO Fe-Heme-O2 "
            "+ Chen2020 SPM vs DFN electrochemistry"
        ),
        "oracles": ("biopython", "pybamm"),
        "scene3d": "qmmm_pocket",
        "controls": (
            {
                "name": "qm_radius_ang",
                "label": "QM Pocket Radius (A)",
                "type": "float",
                "default": 5.5,
                "min": 3.0,
                "max": 9.0,
                "step": 0.25,
            },
            {
                "name": "alpha_pol",
                "label": "Dipole Polarizability (A^3)",
                "type": "float",
                "default": 1.2,
                "min": 0.0,
                "max": 3.0,
                "step": 0.1,
            },
            {
                "name": "c_rate",
                "label": "Battery Discharge C-Rate",
                "type": "float",
                "default": 1.0,
                "min": 0.2,
                "max": 3.0,
                "step": 0.1,
            },
            {
                "name": "ligand_state",
                "label": "Heme Axial State",
                "type": "choice",
                "default": "oxy",
                "choices": ("oxy", "deoxy", "co"),
            },
        ),
    },
    {
        "id": "catalysis_kinetics",
        "index": 7,
        "title": "Sabatier Volcano Microkinetics & Surface Adsorption Screening",
        "short_title": "Catalysis & Volcano",
        "category": "Force Field Method",
        "legacy_gap": (
            "Static adsorption tables ignore coverage-dependent microkinetic volcano shifts"
        ),
        "sovereign_upgrade": (
            "Sabatier TOF microkinetic solver + BEP scaling "
            "+ 3D slab adsorption sites & RDKit validation"
        ),
        "oracles": ("rdkit", "ase", "pymatgen"),
        "scene3d": "slab_catalysis",
        "controls": (
            {
                "name": "e_adsorb_ev",
                "label": "CO Adsorption Energy (eV)",
                "type": "float",
                "default": -0.95,
                "min": -2.2,
                "max": 0.4,
                "step": 0.05,
            },
            {
                "name": "temp_k",
                "label": "Reactor Temp (K)",
                "type": "float",
                "default": 600.0,
                "min": 350.0,
                "max": 900.0,
                "step": 25.0,
            },
            {
                "name": "bep_alpha",
                "label": "BEP Slope alpha",
                "type": "float",
                "default": 0.55,
                "min": 0.2,
                "max": 0.85,
                "step": 0.05,
            },
            {
                "name": "pressure_bar",
                "label": "Partial Pressure (bar)",
                "type": "float",
                "default": 2.0,
                "min": 0.1,
                "max": 10.0,
                "step": 0.2,
            },
        ),
    },
    {
        "id": "quantum_phenomena",
        "index": 8,
        "title": "Quantum Theory 9-Lab (Superposition, Entanglement, Tunneling & Casimir)",
        "short_title": "Quantum Theory (9-Lab)",
        "category": "Quantum Chemistry Method",
        "legacy_gap": (
            "Static textbook diagrams hide interference phases, barrier tunneling "
            "evanescent decay, and unitary Bloch state evolution"
        ),
        "sovereign_upgrade": (
            "Unifies all 9 live quantum phenomena in 60 FPS WebGL2 with exact transfer-matrix "
            "T(E), Bell concurrence, and Heisenberg invariance"
        ),
        "oracles": ("qutip",),
        "scene3d": "quantum_phenomena",
        "controls": (
            {
                "name": "phenomenon",
                "label": "Quantum Phenomenon Mode",
                "type": "choice",
                "default": "superposition",
                "choices": (
                    "superposition",
                    "entanglement",
                    "wave_particle",
                    "tunneling",
                    "uncertainty",
                    "quantization",
                    "spin",
                    "hilbert",
                    "virtual_particles",
                    "chern_hall",
                    "majorana_chain",
                    "floquet_polariton",
                    "transmon_qubit",
                ),
            },
            {
                "name": "barrier_ev",
                "label": "Barrier / Potential V0 (eV)",
                "type": "float",
                "default": 4.5,
                "min": 1.0,
                "max": 10.0,
                "step": 0.25,
            },
            {
                "name": "energy_ev",
                "label": "Wavepacket Energy E (eV)",
                "type": "float",
                "default": 3.1,
                "min": 0.4,
                "max": 9.5,
                "step": 0.1,
            },
            {
                "name": "coupling_theta",
                "label": "Mixing / Squeezing Angle (rad)",
                "type": "float",
                "default": 0.7854,
                "min": 0.05,
                "max": 1.57,
                "step": 0.05,
            },
        ),
    },
    {
        "id": "quantum_turbulence",
        "index": 9,
        "title": "Quantum Turbulence, Driven BEC & 3D Quantized Vortex Tangles",
        "short_title": "Quantum Turbulence",
        "category": "Enhanced Sampling Method",
        "legacy_gap": (
            "Classical Navier-Stokes solvers omit quantized circulation kappa=h/m, "
            "Kelvin-wave cascades, and topological vortex reconnections"
        ),
        "sovereign_upgrade": (
            "Models Biot-Savart vortex tangle boxes, 5-stage driven BEC cylinders, "
            "and Kolmogorov k^(-5/3) to Kelvin k^(-3) spectra"
        ),
        "oracles": ("quantum_fields",),
        "scene3d": "quantum_turbulence",
        "controls": (
            {
                "name": "regime",
                "label": "Turbulence Visualization Regime",
                "type": "choice",
                "default": "vortex_box",
                "choices": (
                    "vortex_box",
                    "bec_cylinder",
                    "vortex_funnel",
                    "kelvin_reconnection",
                    "dark_soliton",
                ),
            },
            {
                "name": "drive_amp",
                "label": "Oscillatory Drive Force",
                "type": "float",
                "default": 1.8,
                "min": 0.2,
                "max": 4.0,
                "step": 0.1,
            },
            {
                "name": "temp_ratio",
                "label": "Temperature Ratio T / Tc",
                "type": "float",
                "default": 0.35,
                "min": 0.05,
                "max": 0.9,
                "step": 0.05,
            },
            {
                "name": "vortex_count",
                "label": "Quantized Vortex Filaments",
                "type": "int",
                "default": 12,
                "min": 4,
                "max": 28,
                "step": 2,
            },
        ),
    },
    {
        "id": "qml_hybrid",
        "index": 10,
        "title": "Hybrid Quantum ML, Parameter-Shift PQC, Kraus Noise & QCNN",
        "short_title": "Hybrid QML & QCNN",
        "category": "Hybrid Quantum Machine Learning",
        "legacy_gap": (
            "Tensor-flow/Cirq QML pipelines require heavy legacy stacks and lack built-in "
            "Kraus purity tracking + zero-LR Rotosolve + 3D Bloch views"
        ),
        "sovereign_upgrade": (
            "Unifies Parameter-Shift & exact Adjoint grads, Kraus NoisyPQC, QCNN, QAOA "
            "and Barren-Plateau diagnosis in pure Python + PyTorch autograd"
        ),
        "oracles": ("qml_hybrid",),
        "scene3d": "qml_circuit_bloch",
        "controls": (
            {
                "name": "mode",
                "label": "QML Benchmark Mode",
                "type": "choice",
                "default": "qcnn",
                "choices": ("qcnn", "pqc", "noisy_kraus", "barren", "qaoa"),
            },
            {
                "name": "n_qubits",
                "label": "Circuit Qubits",
                "type": "int",
                "default": 4,
                "min": 2,
                "max": 6,
                "step": 1,
            },
            {
                "name": "depth",
                "label": "Ansatz Depth L",
                "type": "int",
                "default": 2,
                "min": 1,
                "max": 5,
                "step": 1,
            },
            {
                "name": "noise_p",
                "label": "Kraus Depolarizing Noise p",
                "type": "float",
                "default": 0.04,
                "min": 0.0,
                "max": 0.25,
                "step": 0.01,
            },
        ),
    },
    {
        "id": "quantum_ft_qec",
        "index": 11,
        "title": "Fault-Tolerant Quantum Chemistry, Steane/Surface QEC & Resource Estimator",
        "short_title": "FT-Quantum & QRE",
        "category": "Fault-Tolerant Quantum & QEC",
        "legacy_gap": (
            "Fragmented Q# katas, FCIDUMP parsers & Azure calculators omit interactive QEC "
            "syndrome recovery and instant physical-qubit FeMoco Pareto sizing"
        ),
        "sovereign_upgrade": (
            "Integrates Jordan-Wigner/BK Hamiltonians, QPE, CHSH/Grover/Shor, Steane [[7,1,3]] "
            "QEC & FeMoco Surface-Code physical resource estimation"
        ),
        "oracles": ("quantum_ft_qec",),
        "scene3d": "surface_code_lattice",
        "controls": (
            {
                "name": "molecule",
                "label": "Target Quantum Molecule",
                "type": "choice",
                "default": "FeMoco",
                "choices": ("H2", "LiH", "H2O", "Cr2", "LiPF6_EC", "Ru_Catalyst", "FeMoco"),
            },
            {
                "name": "p_phys",
                "label": "Physical Gate Error p",
                "type": "float",
                "default": 0.0001,
                "min": 0.00005,
                "max": 0.003,
                "step": 0.0001,
            },
            {
                "name": "code_dist",
                "label": "Surface Code Distance d",
                "type": "int",
                "default": 9,
                "min": 3,
                "max": 21,
                "step": 2,
            },
            {
                "name": "mode",
                "label": "Stack Mode",
                "type": "choice",
                "default": "resource_est",
                "choices": ("resource_est", "qec", "qpe", "algo"),
            },
        ),
    },
    {
        "id": "chemai_drug",
        "index": 12,
        "title": "OpenChem SMILES/Graph Data Layers, Kinase DTI & Generative Drug RL",
        "short_title": "Molecular Drug AI",
        "category": "Molecular AI & Drug Discovery",
        "legacy_gap": (
            "Legacy PyTorch chemistry scripts crash without RDKit/GPU and lack unified "
            "SMILES/Graph data loaders, Siamese cliffs & RL drug optimization"
        ),
        "sovereign_upgrade": (
            "Provides zero-dependency SmilesTokenizer, DFS Enumerator, 2-Layer Graph2Label GCN, "
            "Kinase DTI predictor, Lipinski/QED & REINFORCE Drug RL"
        ),
        "oracles": ("rdkit",),
        "scene3d": "drug_smiles_pocket",
        "controls": (
            {
                "name": "mode",
                "label": "Drug AI Workflow",
                "type": "choice",
                "default": "qsar_rl",
                "choices": ("qsar_rl", "descriptors", "qsar", "dti", "rl"),
            },
            {
                "name": "target_logp",
                "label": "Target LogP",
                "type": "float",
                "default": 2.2,
                "min": -0.5,
                "max": 4.5,
                "step": 0.1,
            },
            {
                "name": "rl_steps",
                "label": "REINFORCE Policy Steps",
                "type": "int",
                "default": 18,
                "min": 5,
                "max": 40,
                "step": 1,
            },
        ),
    },
]

PILLAR_MAP: Dict[str, Dict[str, Any]] = {p["id"]: p for p in PILLARS}
