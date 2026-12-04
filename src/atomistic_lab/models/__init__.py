"""Unified Sovereign Model Zoo registry mapping all 260 blueprints to 28 runnable classes."""

from collections import OrderedDict
from typing import Any, Dict, List, Tuple, Type

from atomistic_lab.method_matrix import get_blueprint, load_blueprints
from atomistic_lab.models._base import SovereignModel
from atomistic_lab.models.chem_ai_models import (
    GenerativeRLDrugDesigner,
    MolecularGraphGNN,
    SmilesSequenceQSAR,
)
from atomistic_lab.models.coarse_grained import CoarseGrainedForceNet, FlowMatchingBackmapper
from atomistic_lab.models.enhanced_sampling import NeuralBiasPotential, NeuralCollectiveVar
from atomistic_lab.models.force_fields import (
    AtomisticTransformerFF,
    DescriptorBehlerNet,
    DifferentiableEmpiricalFF,
    EnergyConservingKernelFF,
    EquivariantMPNN,
    UniversalFoundationMLIP,
)
from atomistic_lab.models.ft_quantum import (
    JordanWignerQPENet,
    ResourceParetoEstimator,
    SurfaceCodeDecoderNet,
)
from atomistic_lab.models.qml_models import HybridPQCNet, NoisyVariationalQML, QuantumConvNet
from atomistic_lab.models.qmmm import ElectrochemicalInterfaceNet, PolarizableQMMMNet
from atomistic_lab.models.quantum_chemistry import (
    EquivariantHamiltonianNet,
    NeuralWavefunctionQMC,
    NeuralXCFunctional,
)
from atomistic_lab.models.quantum_physics import NeuralTurbulenceOperator, VariationalQuantumAnsatz
from atomistic_lab.models.semi_empirical import DeltaMLSemiEmpirical, NonAdiabaticVibronicNet

MODEL_ZOO: Dict[str, Type[SovereignModel]] = OrderedDict(
    [
        ("neural_xc", NeuralXCFunctional),
        ("neural_qmc", NeuralWavefunctionQMC),
        ("equivariant_hamiltonian", EquivariantHamiltonianNet),
        ("energy_kernel_ff", EnergyConservingKernelFF),
        ("descriptor_bpnn", DescriptorBehlerNet),
        ("equivariant_mpnn", EquivariantMPNN),
        ("atomistic_transformer", AtomisticTransformerFF),
        ("universal_mlip", UniversalFoundationMLIP),
        ("empirical_ff", DifferentiableEmpiricalFF),
        ("delta_sqm", DeltaMLSemiEmpirical),
        ("vibronic_sqm", NonAdiabaticVibronicNet),
        ("cg_pmf_net", CoarseGrainedForceNet),
        ("flow_backmapper", FlowMatchingBackmapper),
        ("neural_cv", NeuralCollectiveVar),
        ("neural_bias_metad", NeuralBiasPotential),
        ("polarizable_qmmm", PolarizableQMMMNet),
        ("electrochem_edl", ElectrochemicalInterfaceNet),
        ("variational_quantum", VariationalQuantumAnsatz),
        ("turbulence_operator", NeuralTurbulenceOperator),
        ("hybrid_pqc_net", HybridPQCNet),
        ("quantum_conv_net", QuantumConvNet),
        ("noisy_variational_qml", NoisyVariationalQML),
        ("jordan_wigner_qpe", JordanWignerQPENet),
        ("surface_code_decoder", SurfaceCodeDecoderNet),
        ("resource_pareto_qre", ResourceParetoEstimator),
        ("smiles_sequence_qsar", SmilesSequenceQSAR),
        ("molecular_graph_gnn", MolecularGraphGNN),
        ("generative_rl_drug", GenerativeRLDrugDesigner),
    ]
)

ALL_MODULES: Tuple[str, ...] = (
    "quantum_chemistry",
    "force_fields",
    "semi_empirical",
    "coarse_grained",
    "enhanced_sampling",
    "qmmm",
    "quantum_physics",
    "qml_models",
    "ft_quantum",
    "chem_ai_models",
)


def resolve_model_key(rec_or_name: Any) -> str:
    """Deterministically resolve any zoo key or any of the 200 blueprints to its model class."""
    if isinstance(rec_or_name, str):
        key = rec_or_name.strip().lower()
        if key in MODEL_ZOO:
            return key
        for zk, cls in MODEL_ZOO.items():
            if cls.__name__.lower() == key:
                return zk
        rec = get_blueprint(rec_or_name)
    elif isinstance(rec_or_name, dict):
        rec = rec_or_name
    else:
        raise TypeError(f"Unsupported model lookup type: {type(rec_or_name)!r}")

    name = str(rec.get("name", "")).lower()
    sub = str(rec.get("subsection", "")).lower()
    eng = str(rec.get("engine", "")).lower()

    if eng == "quantum_phenomena":
        return "variational_quantum"
    if eng == "quantum_turbulence":
        return "turbulence_operator"
    if eng == "quantum_dft":
        if "monte carlo" in sub or any(
            k in name for k in ("fermi", "pauli", "psi", "qmc", "vmc", "lap", "erwin", "cas")
        ):
            return "neural_qmc"
        if "green" in sub or any(
            k in name for k in ("deeph", "qhnet", "phisnet", "orb", "ham", "green", "fock")
        ):
            return "equivariant_hamiltonian"
        return "neural_xc"
    if eng in ("force_fields", "catalysis_kinetics"):
        if any(k in name for k in ("mace", "nequip", "allegro", "sevennet")):
            return "equivariant_mpnn"
        if "universal" in sub or "recently" in sub or any(
            k in name for k in ("uma", "orb-v3", "mattersim", "chgnet", "m3gnet", "gnome", "pet")
        ):
            return "universal_mlip"
        if "kernel" in sub or any(
            k in name for k in ("gap", "snap", "sgdml", "gdml", "fchl", "ace", "mtp")
        ):
            return "energy_kernel_ff"
        if "not based" in sub or any(
            k in name for k in ("ani", "deepmd", "deep-md", "physnet", "tensormol", "bpnn")
        ):
            return "descriptor_bpnn"
        if "transformer" in sub or any(
            k in name for k in ("equiformer", "torchmd", "graphormer", "spookynet", "visnet")
        ):
            return "atomistic_transformer"
        if "empirical" in sub or "tools" in sub or eng == "catalysis_kinetics":
            return "empirical_ff"
        return "equivariant_mpnn"
    if eng == "sqm_vibronic":
        if "without sqm" in sub or any(k in name for k in ("schnarc", "qd3", "dmd", "spainn", "vibronic")):
            return "vibronic_sqm"
        return "delta_sqm"
    if eng == "coarse_grained":
        if any(k in name for k in ("flow", "thermodynamics", "torchmd-exp", "aicg", "backmap")):
            return "flow_backmapper"
        return "cg_pmf_net"
    if eng == "enhanced_sampling":
        if any(k in name for k in ("ves", "bias", "metad", "opes", "review")):
            return "neural_bias_metad"
        return "neural_cv"
    if eng == "qmmm_bio":
        if any(k in name for k in ("edl", "electr", "double layer", "battery")):
            return "electrochem_edl"
        return "polarizable_qmmm"
    if eng == "qml_hybrid":
        if any(k in name for k in ("qcnn", "rotosolve", "qaoa", "conv", "maxcut")):
            return "quantum_conv_net"
        if any(k in name for k in ("noisy", "kraus", "depolar", "barren", "spsa", "damping", "fidelity")):
            return "noisy_variational_qml"
        return "hybrid_pqc_net"
    if eng == "quantum_ft_qec":
        if any(
            k in name
            for k in ("qpe", "jordan", "bravyi", "fcidump", "hubbard", "ising", "grover", "shor", "chsh")
        ):
            return "jordan_wigner_qpe"
        if any(
            k in name
            for k in ("steane", "surface", "bit-flip", "phase-flip", "bitflip", "syndrome", "qec", "decoder")
        ):
            return "surface_code_decoder"
        return "resource_pareto_qre"
    if eng == "chemai_drug":
        if any(k in name for k in ("graph", "gcn", "dti", "protein", "morgan", "laplacian", "fingerprint")):
            return "molecular_graph_gnn"
        if any(k in name for k in ("rl", "reinforce", "generative", "qed", "lipinski", "admet", "design")):
            return "generative_rl_drug"
        return "smiles_sequence_qsar"
    return "equivariant_mpnn"


def build_model(query: Any, backend: str = "auto", seed: int = 42) -> SovereignModel:
    """Instantiate a runnable ``SovereignModel`` for a zoo key or any blueprint."""
    key = resolve_model_key(query)
    return MODEL_ZOO[key](backend=backend, seed=seed)


def list_models(domain: str = "") -> Dict[str, Any]:
    """List all 19 model architectures and exact 200-blueprint coverage counts."""
    _, records = load_blueprints()
    cov: Dict[str, int] = {k: 0 for k in MODEL_ZOO}
    for rec in records:
        cov[resolve_model_key(rec)] += 1

    dom_l = domain.strip().lower()
    items: List[Dict[str, Any]] = []
    for k, cls in MODEL_ZOO.items():
        if dom_l and dom_l not in cls.domain.lower() and dom_l not in cls.module_key.lower():
            continue
        inst = cls()
        card = inst.architecture_card()
        card["blueprints_covered"] = cov[k]
        items.append(card)

    return {
        "schema": "aql-models/1",
        "total_architectures": len(items),
        "total_modules": len(ALL_MODULES),
        "total_blueprints_covered": sum(it["blueprints_covered"] for it in items),
        "models": items,
    }


def benchmark_model(query: Any, steps: int = 20, backend: str = "auto") -> Dict[str, Any]:
    """Train and invariant-verify a single architecture or any named blueprint."""
    model = build_model(query, backend=backend)
    return model.train_benchmark(steps=steps)


def benchmark_all_models(steps: int = 12, backend: str = "auto") -> Dict[str, Any]:
    """Run training & SE(3) invariance verification across all 19 architectures."""
    results = [cls(backend=backend).train_benchmark(steps=steps) for cls in MODEL_ZOO.values()]
    passed = all(r["passed"] for r in results)
    return {
        "schema": "aql-model-zoo-bench/1",
        "total_architectures": len(results),
        "passed": passed,
        "backend": results[0]["backend"] if results else backend,
        "results": results,
    }
