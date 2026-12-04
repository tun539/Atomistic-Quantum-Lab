/* Atomistic Quantum Lab — Lean 200-Model Interactive Studio Controller */
(function (root) {
  "use strict";

  var Core = root.AqlCore;
  var Mol3D = root.AqlMol3D;
  var Scene200 = root.AqlScene200;
  if (!Core || !Mol3D || !Scene200) return;

  var $ = Core.$, esc = Core.esc, fmt = Core.fmt;

  var ENGINE_SPECS = [
    {
      id: "quantum_dft", shortTitle: "Quantum & Neural-XC", sub: "FCI · VMC · UCCSD",
      title: "Quantum Chemistry, Neural-XC & VQE Parity",
      subtitle: "H2 STO-3G FCI/RHF dissociation, Slater-Jastrow VMC cusps & 2-Qubit UCCSD VQE.",
      verifier: "PySCF FCI & VMC", legacy_gap: "Isolated SCF/VMC loops lack fractional-spin diagnostics.",
      sovereign_upgrade: "Couples STO-3G FCI, VMC cusps, Neural-XC & UCCSD VQE in 3D.",
      controls: [
        { id: "r_ang", label: "Bond Distance r (A)", min: 0.50, max: 3.20, step: 0.02, unit: "A", value: 1.40 },
        { id: "frac_xc", label: "Neural-XC Exact Exchange", min: 0.00, max: 1.00, step: 0.05, unit: "", value: 0.35 },
        { id: "jastrow_cusp", label: "Slater-Jastrow Cusp b", min: 0.00, max: 1.00, step: 0.05, unit: "a0^-1", value: 0.60 }
      ]
    },
    {
      id: "force_fields", shortTitle: "Equivariant MLFF", sub: "SO(3) · Phonon · AL",
      title: "Equivariant Force Fields & Active Learning",
      subtitle: "Strained FCC Cu 3x3x3 phonon Hessian, SE(3) equivariance & D-optimal active learning.",
      verifier: "ASE & pymatgen", legacy_gap: "Static RMSE fails on strained OOD crystals.",
      sovereign_upgrade: "SO(3) kernel + Hessian phonon audit + D-optimal active DFT pruning.",
      controls: [
        { id: "temp_k", label: "Temperature T (K)", min: 100, max: 1200, step: 25, unit: "K", value: 600 },
        { id: "strain_pct", label: "Lattice Strain (%)", min: -8.0, max: 10.0, step: 0.5, unit: "%", value: 2.0 },
        { id: "budget", label: "Active DFT Budget", min: 4, max: 32, step: 1, unit: "pts", value: 12 }
      ]
    },
    {
      id: "sqm_vibronic", shortTitle: "SQM & Vibronic MQB", sub: "Conical · Lindblad",
      title: "Semi-Empirical & Non-Adiabatic Vibronic Dynamics",
      subtitle: "Coupled conical intersection PES & QuTiP-verified Lindblad decoherence.",
      verifier: "QuTiP Lindblad", legacy_gap: "Adiabatic SQM misses conical intersection branching.",
      sovereign_upgrade: "SCC tight-binding + 2-state MQB Lindblad trace conservation.",
      controls: [
        { id: "coupling", label: "Vibronic Coupling J (eV)", min: 0.04, max: 0.35, step: 0.01, unit: "eV", value: 0.14 },
        { id: "dephasing", label: "Dephasing Gamma (fs^-1)", min: 0.00, max: 0.15, step: 0.01, unit: "fs^-1", value: 0.02 },
        { id: "field_amp", label: "Laser / Zeeman Drive", min: 0.0, max: 0.25, step: 0.01, unit: "a.u.", value: 0.05 }
      ]
    },
    {
      id: "coarse_grained", shortTitle: "Coarse-Grained Flow", sub: "1UBQ · Backmap",
      title: "Coarse-Grained Flow Matching & Backmapping",
      subtitle: "Experimental 1UBQ 76-residue trace with score backmapping and native contacts.",
      verifier: "RDKit & 1UBQ", legacy_gap: "Unconstrained CG loses Boltzmann basin fidelity.",
      sovereign_upgrade: "Temperature-steerable flow backmapping over experimental 1UBQ.",
      controls: [
        { id: "temp_k", label: "Temperature T (K)", min: 250, max: 450, step: 10, unit: "K", value: 310 },
        { id: "n_beads", label: "CG Bead Count", min: 8, max: 38, step: 1, unit: "beads", value: 19 },
        { id: "flow_steps", label: "Flow Denoise Steps", min: 5, max: 40, step: 1, unit: "steps", value: 20 }
      ]
    },
    {
      id: "enhanced_sampling", shortTitle: "Enhanced Sampling", sub: "Muller-Brown · MetaD",
      title: "Well-Tempered Metadynamics & Kramers Escape",
      subtitle: "BAOAB Langevin dynamics escaping kinetic traps over 2D Muller-Brown FES.",
      verifier: "BAOAB & Kramers", legacy_gap: "Brute-force MD traps inside local minima.",
      sovereign_upgrade: "Well-tempered Gaussian bias hills + Kramers transition speedup.",
      controls: [
        { id: "hill_ev", label: "Gaussian Hill Height (eV)", min: 0.01, max: 0.25, step: 0.01, unit: "eV", value: 0.04 },
        { id: "bias_factor", label: "WT-MetaD Bias Factor", min: 1.5, max: 15.0, step: 0.5, unit: "", value: 6.0 },
        { id: "temp_k", label: "Bath Temp T (K)", min: 200, max: 600, step: 25, unit: "K", value: 350 }
      ]
    },
    {
      id: "qmmm_bio", shortTitle: "QM/MM & Battery", sub: "1MBO · SPM/DFN",
      title: "Polarizable 1MBO QM/MM & Battery DFN",
      subtitle: "Experimental 1MBO Fe-Heme-O2 polarizable shell + Chen2020 SPM vs DFN electrochemistry.",
      verifier: "Biopython & PyBaMM", legacy_gap: "Mechanical embedding omits pocket polarization.",
      sovereign_upgrade: "Induced-dipole QM/MM + real 1MBO pocket + PyBaMM DFN cell parity.",
      controls: [
        { id: "qm_radius_ang", label: "QM Radius R_qm (A)", min: 3.0, max: 9.0, step: 0.25, unit: "A", value: 5.5 },
        { id: "alpha_pol", label: "Polarizability Alpha", min: 0.0, max: 2.5, step: 0.1, unit: "", value: 1.2 },
        { id: "c_rate", label: "Discharge C-Rate", min: 0.2, max: 3.0, step: 0.1, unit: "C", value: 1.0 }
      ]
    },
    {
      id: "catalysis_kinetics", shortTitle: "Catalysis Volcano", sub: "Pt(111) · Sabatier",
      title: "Sabatier Volcano Microkinetics & Surface Slab",
      subtitle: "BEP transition-state scaling and coverage-dependent CO* oxidation kinetics.",
      verifier: "pymatgen & RDKit", legacy_gap: "Static adsorption ignores coverage-driven shifts.",
      sovereign_upgrade: "Coupled Sabatier TOF solver + interactive 3D Pt(111) CO* slab.",
      controls: [
        { id: "e_adsorb_ev", label: "CO* Binding E_ads (eV)", min: -2.20, max: 0.40, step: 0.05, unit: "eV", value: -0.95 },
        { id: "temp_k", label: "Reactor Temp T (K)", min: 350, max: 900, step: 25, unit: "K", value: 600 },
        { id: "bep_alpha", label: "BEP Slope alpha", min: 0.20, max: 0.85, step: 0.05, unit: "", value: 0.55 }
      ]
    },
    {
      id: "quantum_phenomena", shortTitle: "Quantum Theory", sub: "13 Quantum Modes",
      title: "Quantum Theory & Topological Simulator (13 Modes)",
      subtitle: "Superposition, Bell entanglement, tunneling, Bohr shells, Chern edge states, Majorana & Transmon.",
      verifier: "QuTiP Unitarity", legacy_gap: "Static diagrams hide phase interference & evanescent tunneling.",
      sovereign_upgrade: "Unifies 13 live 3D quantum & topological phenomena with T+R=1 invariants.",
      modeKind: "phenomenon",
      controls: [
        { id: "barrier_ev", label: "Barrier V0 (eV)", min: 1.0, max: 10.0, step: 0.25, unit: "eV", value: 4.5 },
        { id: "energy_ev", label: "Energy E (eV)", min: 0.4, max: 9.5, step: 0.1, unit: "eV", value: 3.1 },
        { id: "coupling_theta", label: "Bell Angle theta (rad)", min: 0.05, max: 1.57, step: 0.05, unit: "rad", value: 0.7854 }
      ]
    },
    {
      id: "quantum_turbulence", shortTitle: "Quantum Turbulence", sub: "Vortex · BEC · Soliton",
      title: "Quantum Turbulence, Driven BEC & Vortex Reconnection",
      subtitle: "Biot-Savart quantized vortex tangles, 5-stage driven BEC, Kelvin reconnection & GPE solitons.",
      verifier: "Split-Step GPE", legacy_gap: "Classical Navier-Stokes misses quantized circulation kappa=h/m.",
      sovereign_upgrade: "Unitary FFT GPE + 3D vortex tangles, Kelvin cascades & Kolmogorov E(k).",
      modeKind: "regime",
      controls: [
        { id: "drive_amp", label: "Oscillatory Drive", min: 0.2, max: 4.0, step: 0.1, unit: "", value: 1.8 },
        { id: "temp_ratio", label: "Temp Ratio T / Tc", min: 0.05, max: 0.90, step: 0.05, unit: "", value: 0.35 },
        { id: "vortex_count", label: "Quantized Vortices", min: 4, max: 28, step: 2, unit: "", value: 12 }
      ]
    },
    {
      id: "qml_hybrid", shortTitle: "Hybrid QML", sub: "PQC · QCNN · Kraus",
      title: "Hybrid Quantum ML, Parameter-Shift & Kraus Noise",
      subtitle: "Parameter-Shift vs Adjoint exact grads, Rotosolve, Kraus density matrices & 4-qubit QCNN.",
      verifier: "QML Parity Oracle", legacy_gap: "Heavy QML stacks lack native Kraus purity & zero-LR Rotosolve.",
      sovereign_upgrade: "Pure-Python + PyTorch PQC gradients (<1e-15), Kraus channels & Barren Plateau guard.",
      controls: [
        { id: "n_qubits", label: "Circuit Qubits", min: 2, max: 6, step: 1, unit: "q", value: 4 },
        { id: "depth", label: "Ansatz Depth L", min: 1, max: 5, step: 1, unit: "", value: 2 },
        { id: "noise_p", label: "Depolarizing Noise p", min: 0.0, max: 0.25, step: 0.01, unit: "", value: 0.04 }
      ]
    },
    {
      id: "quantum_ft_qec", shortTitle: "FT-Quantum & QRE", sub: "QEC · FeMoco · Shor",
      title: "Fault-Tolerant Quantum Chemistry, Steane QEC & QRE",
      subtitle: "Jordan-Wigner/BK Hamiltonians, H2 QPE, Steane [[7,1,3]] recovery & FeMoco resource sizing.",
      verifier: "FT-QEC & QRE Gate", legacy_gap: "Isolated Q# samples lack live syndrome decoding & Pareto QRE.",
      sovereign_upgrade: "Exact 3-qubit/Steane QEC fidelity=1.0, CHSH/Grover/Shor & FeMoco Surface Code sizing.",
      controls: [
        { id: "code_dist", label: "Surface Code Dist d", min: 3, max: 21, step: 2, unit: "", value: 9 },
        { id: "p_phys", label: "Physical Error Rate", min: 0.0001, max: 0.003, step: 0.0001, unit: "", value: 0.0001 }
      ]
    },
    {
      id: "chemai_drug", shortTitle: "Molecular Drug AI", sub: "SMILES · GCN · RL",
      title: "OpenChem SMILES/Graph Data Layers, DTI & Drug RL",
      subtitle: "SmilesTokenizer, DFS Enumerator, Graph2Label GCN, Kinase DTI & REINFORCE QED optimization.",
      verifier: "RDKit MW Parity", legacy_gap: "Legacy scripts break without RDKit/GPU or unified DTI + RL scoring.",
      sovereign_upgrade: "Zero-dep SMILES/Graph parser (RDKit parity <0.05 Da), DTI pKd & policy-gradient RL.",
      controls: [
        { id: "target_logp", label: "Target LogP", min: -0.5, max: 4.5, step: 0.1, unit: "", value: 2.2 },
        { id: "rl_steps", label: "REINFORCE Steps", min: 5, max: 40, step: 1, unit: "", value: 18 }
      ]
    }
  ];

  var PHEN_LIST = [
    ["superposition", "Superposition", "0"], ["entanglement", "Entanglement", "1"], ["wave_particle", "Wave-Particle", "2"],
    ["tunneling", "Tunneling", "3"], ["uncertainty", "Uncertainty", "4"], ["quantization", "Quantization", "5"],
    ["spin", "Spin Larmor", "6"], ["hilbert", "Hilbert Flow", "7"], ["virtual_particles", "Casimir", "8"],
    ["chern_hall", "Chern Edge", "9"], ["majorana_chain", "Majorana Chain", "10"], ["floquet_polariton", "Floquet Crystal", "11"],
    ["transmon_qubit", "Transmon QED", "12"]
  ];
  var TURB_LIST = [
    ["vortex_box", "3D Vortex Box", "0"], ["bec_cylinder", "Driven BEC", "1"], ["vortex_funnel", "Drain Funnel", "2"],
    ["kelvin_reconnection", "Kelvin Recon", "3"], ["dark_soliton", "Dark Soliton", "4"]
  ];

  var bundle = Core.getBundle();
  var records = (bundle.blueprints && bundle.blueprints.records) || [];
  var state = { engineId: "quantum_dft", params: {}, modelIndex: 0, showOverlay: true, quality: "hd", jsonOverride: null };
  var viewer = null, tourTimer = null, tourStep = 0;

  function findSpec(id) {
    for (var i = 0; i < ENGINE_SPECS.length; i++) if (ENGINE_SPECS[i].id === id) return ENGINE_SPECS[i];
    return ENGINE_SPECS[0];
  }
  function findModelIdx(q) {
    if (!records.length || !q) return -1;
    var low = String(q).trim().toLowerCase();
    for (var i = 0; i < records.length; i++) {
      if (records[i].id.toLowerCase() === low || records[i].name.toLowerCase() === low) return i;
    }
    for (var j = 0; j < records.length; j++) if (records[j].name.toLowerCase().indexOf(low) >= 0) return j;
    return -1;
  }
  function currentModel() {
    if (!records.length) return null;
    return records[(state.modelIndex + records.length) % records.length];
  }
  function resetParams(spec) {
    state.params = {};
    spec.controls.forEach(function (c) { state.params[c.id] = c.value; });
    if (spec.id === "quantum_phenomena") state.params.phenomenon = "superposition";
    if (spec.id === "quantum_turbulence") state.params.regime = "vortex_box";
  }

  function evaluate(simT, skipCharts) {
    var spec = findSpec(state.engineId), mod = currentModel(), prefs = Core.getPrefs();
    var b = viewer ? viewer.acquireBuilder() : null;
    var out = Scene200.evaluateScene(state.engineId, state.params, mod, prefs.okabe, simT || 0, skipCharts, {
      builder: b, quality: state.quality, showOverlay: state.showOverlay, bundle: bundle
    });
    if (state.jsonOverride && state.jsonOverride.metrics) {
      out.kpis = Object.keys(state.jsonOverride.metrics).slice(0, 4).map(function (k) {
        return { label: k, value: String(state.jsonOverride.metrics[k]), note: "Imported JSON" };
      });
    }
    return out;
  }

  function renderOutputs(resetCam) {
    var ev = evaluate(viewer ? viewer.simTime : 0, false);
    if (viewer && ev.mesh) {
      if (resetCam) viewer.setMesh(ev.mesh, ev.cameraHint, ev.buildMs);
      else viewer.updateMesh(ev.mesh, ev.buildMs);
    }
    if ($("#kpi-strip")) {
      $("#kpi-strip").innerHTML = ev.kpis.map(function (k) {
        return "<div class='kpi-card'><div class='kpi-label'>" + esc(k.label) + "</div><div class='kpi-value'>" +
          esc(k.value) + "</div><div class='kpi-note'>" + esc(k.note) + "</div></div>";
      }).join("");
    }
    if ($("#viz-guide-text")) $("#viz-guide-text").textContent = ev.guide;
    if ($("#vp-scale-label")) $("#vp-scale-label").textContent = "Scale: " + ev.scale;
    if ($("#vp-perf-label")) $("#vp-perf-label").textContent = fmt(ev.buildMs, 2) + " ms";
    if ($("#viz-legend-strip")) {
      $("#viz-legend-strip").innerHTML = ev.legend.map(function (it) {
        return "<span class='legend-item'><span class='legend-dot' style='background:" + esc(it.color) + "'></span>" + esc(it.label) + "</span>";
      }).join("");
    }
    if ($("#chart-primary") && ev.series1) Core.renderLineChart($("#chart-primary"), ev.series1);
    if ($("#chart-secondary") && ev.bars) Core.renderBarChart($("#chart-secondary"), ev.bars);
  }

  function syncModelPanel() {
    var mod = currentModel();
    var repoSlug = "tun539/Atomistic-Quantum-Lab";
    var nbBase = "https://colab.research.google.com/github/" + repoSlug + "/blob/main/notebooks/";
    if ($("#model-badge-counter")) $("#model-badge-counter").textContent = (state.modelIndex + 1) + " / " + Math.max(1, records.length);
    if ($("#model-select") && mod) $("#model-select").value = mod.id;
    if (!mod) return;
    if ($("#active-model-title")) $("#active-model-title").textContent = mod.name;
    if ($("#active-model-cat")) $("#active-model-cat").textContent = mod.category + " / " + mod.subsection;
    if ($("#active-model-focus")) $("#active-model-focus").textContent = mod.focus;
    var pSpec = (bundle.engines && bundle.engines[mod.engine]) || findSpec(mod.engine);
    if ($("#engine-legacy-gap")) $("#engine-legacy-gap").textContent = mod.legacy_gap || pSpec.legacy_gap;
    if ($("#engine-sovereign-upgrade")) $("#engine-sovereign-upgrade").textContent = mod.sovereign_upgrade || pSpec.sovereign_upgrade;
    var repoUrl = (bundle.repo && bundle.repo.url) || "https://github.com/tun539/Atomistic-Quantum-Lab";
    var nbTrack = mod.notebook_track || "Atomistic_Quantum_Lab_Quickstart.ipynb";
    if ($("#btn-model-colab")) $("#btn-model-colab").href = nbBase + encodeURIComponent(nbTrack);
    if ($("#btn-model-code")) $("#btn-model-code").href = repoUrl + "/blob/main/" + (mod.model_module || "src/atomistic_lab/models/__init__.py");
    if ($("#btn-model-3d-colab")) $("#btn-model-3d-colab").href = nbBase + "07_200_3D_Quantum_Models_Visual_Explorer.ipynb";
    if ($("#btn-model-llm-colab")) $("#btn-model-llm-colab").href = nbBase + "06_LLM_Agent_Autonomous_DryLab_Workflow.ipynb";
  }

  function renderRail() {
    var rail = $("#engine-rail");
    if (!rail) return;
    rail.innerHTML = ENGINE_SPECS.map(function (s, idx) {
      var active = s.id === state.engineId ? " is-active" : "";
      return "<button type='button' class='engine-pill" + active + "' data-engine='" + esc(s.id) + "'>" +
        "<span class='ep-title'>" + (idx + 1) + ". " + esc(s.shortTitle) + "</span>" +
        "<span class='ep-sub'>" + esc(s.sub) + "</span></button>";
    }).join("");
    rail.querySelectorAll("[data-engine]").forEach(function (btn) {
      btn.addEventListener("click", function () { selectEngine(btn.getAttribute("data-engine")); });
    });
  }

  function renderControls(spec) {
    var host = $("#param-list");
    if (!host) return;
    host.innerHTML = spec.controls.map(function (c) {
      var val = state.params[c.id] != null ? state.params[c.id] : c.value;
      return "<div class='param-row'><div class='param-label-row'><span>" + esc(c.label) + "</span><span class='param-val' id='val-" +
        esc(c.id) + "'>" + fmt(val, c.step < 0.1 ? 2 : 1) + (c.unit ? " " + esc(c.unit) : "") + "</span></div>" +
        "<input class='range' type='range' min='" + c.min + "' max='" + c.max + "' step='" + c.step + "' value='" + val + "' data-ctrl='" + esc(c.id) + "'></div>";
    }).join("");
    host.querySelectorAll("input[data-ctrl]").forEach(function (inp) {
      inp.addEventListener("input", function () {
        var cid = inp.getAttribute("data-ctrl"), v = Number(inp.value);
        state.params[cid] = v;
        var sp = findSpec(state.engineId).controls.filter(function (x) { return x.id === cid; })[0];
        if ($("#val-" + cid)) $("#val-" + cid).textContent = fmt(v, sp && sp.step < 0.1 ? 2 : 1) + (sp && sp.unit ? " " + sp.unit : "");
        renderOutputs(false);
      });
    });
  }

  function renderModeMatrix(spec) {
    var wrap = $("#mode-matrix-panel");
    if (!wrap) return;
    if (!spec.modeKind) { wrap.innerHTML = ""; wrap.hidden = true; return; }
    wrap.hidden = false;
    var list = spec.modeKind === "phenomenon" ? PHEN_LIST : TURB_LIST;
    var active = state.params[spec.modeKind] || list[0][0];
    wrap.innerHTML = "<div class='mode-matrix-head'><strong>" + (spec.modeKind === "phenomenon" ? "13 Quantum & Topological Modes" : "5 Quantum Turbulence Regimes") +
      "</strong></div><div class='mode-matrix-grid'>" + list.map(function (it) {
        return "<button type='button' class='mode-tile" + (it[0] === active ? " is-active" : "") + "' data-qmode='" + esc(it[0]) + "'>" + esc(it[1]) + "</button>";
      }).join("") + "</div>";
    wrap.querySelectorAll("[data-qmode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.params[spec.modeKind] = btn.getAttribute("data-qmode");
        renderModeMatrix(spec);
        renderOutputs(true);
      });
    });
  }

  function populateModelSelector(filterText) {
    var sel = $("#model-select");
    if (!sel) return;
    var q = (filterText || "").trim().toLowerCase();
    var filtered = records.filter(function (r) {
      return !q || r.name.toLowerCase().indexOf(q) >= 0 || r.focus.toLowerCase().indexOf(q) >= 0 || r.category.toLowerCase().indexOf(q) >= 0;
    });
    sel.innerHTML = filtered.map(function (r) {
      var origIdx = records.indexOf(r) + 1;
      return "<option value='" + esc(r.id) + "'>#" + String(origIdx).padStart(3, "0") + " " + esc(r.name) + " (" + esc(r.viz3d ? r.viz3d.sys : r.engine) + ")</option>";
    }).join("");
    if (filtered.length && q) {
      selectModel(records.indexOf(filtered[0]), false);
    } else if (currentModel()) {
      sel.value = currentModel().id;
    }
  }

  function selectEngine(engineId, skipModelAlign) {
    var spec = findSpec(engineId);
    state.engineId = spec.id;
    state.jsonOverride = null;
    resetParams(spec);
    if (!skipModelAlign && records.length && (!currentModel() || currentModel().engine !== spec.id)) {
      for (var i = 0; i < records.length; i++) if (records[i].engine === spec.id) { state.modelIndex = i; break; }
    }
    if ($("#engine-title")) $("#engine-title").textContent = spec.title;
    if ($("#engine-subtitle")) $("#engine-subtitle").textContent = spec.subtitle;
    if ($("#engine-verifier-badge")) $("#engine-verifier-badge").textContent = spec.verifier;
    renderRail();
    renderControls(spec);
    renderModeMatrix(spec);
    syncModelPanel();
    renderOutputs(true);
  }

  function selectModel(idx, syncUrl) {
    if (!records.length) return;
    state.modelIndex = (idx + records.length) % records.length;
    var mod = currentModel();
    if (mod.engine !== state.engineId) selectEngine(mod.engine, true);
    if (mod.viz3d && mod.viz3d.sys === "quantum_phenomena_lab") {
      state.params.phenomenon = PHEN_LIST[(mod.viz3d.q[0] || 0) % PHEN_LIST.length][0];
      renderModeMatrix(findSpec(state.engineId));
    } else if (mod.viz3d && mod.viz3d.sys === "quantum_turbulence_lab") {
      state.params.regime = TURB_LIST[(mod.viz3d.q[0] || 0) % TURB_LIST.length][0];
      renderModeMatrix(findSpec(state.engineId));
    }
    syncModelPanel();
    renderOutputs(true);
    if (syncUrl && root.history && root.history.replaceState) {
      root.history.replaceState(null, "", "?model=" + encodeURIComponent(mod.id));
    }
  }

  function bindUi() {
    if ($("#model-search-input")) $("#model-search-input").addEventListener("input", function (e) { populateModelSelector(e.target.value); });
    if ($("#model-select")) $("#model-select").addEventListener("change", function (e) {
      var idx = findModelIdx(e.target.value); if (idx >= 0) selectModel(idx, true);
    });
    if ($("#model-prev-btn")) $("#model-prev-btn").addEventListener("click", function () { selectModel(state.modelIndex - 1, true); });
    if ($("#model-next-btn")) $("#model-next-btn").addEventListener("click", function () { selectModel(state.modelIndex + 1, true); });
    if ($("#model-rand-btn")) $("#model-rand-btn").addEventListener("click", function () {
      selectModel(Math.floor(Math.random() * records.length), true);
    });

    if ($("#vp-quality-select")) $("#vp-quality-select").addEventListener("change", function (e) {
      state.quality = e.target.value;
      if (viewer) viewer.setQuality(state.quality);
      renderOutputs(false);
    });
    if ($("#vp-overlay-btn")) $("#vp-overlay-btn").addEventListener("click", function (e) {
      state.showOverlay = !state.showOverlay;
      e.target.setAttribute("aria-pressed", String(state.showOverlay));
      e.target.textContent = state.showOverlay ? "Overlay On" : "Overlay Off";
      renderOutputs(false);
    });
    if ($("#vp-play-btn")) $("#vp-play-btn").addEventListener("click", function (e) {
      if (!viewer) return;
      viewer.setPlaying(!viewer.playing);
      e.target.setAttribute("aria-pressed", String(viewer.playing));
      e.target.textContent = viewer.playing ? "Pause Sim" : "Play Sim";
    });
    if ($("#vp-speed-btn")) $("#vp-speed-btn").addEventListener("click", function (e) {
      if (!viewer) return;
      var next = viewer.simSpeed >= 1.9 ? 0.5 : (viewer.simSpeed < 0.9 ? 1.0 : 2.0);
      viewer.setSimSpeed(next);
      e.target.textContent = next.toFixed(1) + "x";
    });
    if ($("#vp-spin-btn")) $("#vp-spin-btn").addEventListener("click", function (e) {
      if (!viewer) return;
      viewer.setAutoSpin(!viewer.autoSpin);
      e.target.setAttribute("aria-pressed", String(viewer.autoSpin));
    });
    if ($("#vp-wire-btn")) $("#vp-wire-btn").addEventListener("click", function (e) {
      if (!viewer) return;
      viewer.setWireframe(!viewer.wireframe);
      e.target.setAttribute("aria-pressed", String(viewer.wireframe));
    });
    if ($("#vp-reset-btn")) $("#vp-reset-btn").addEventListener("click", function () { if (viewer) viewer.resetCamera(); });

    if ($("#btn-save-evidence")) $("#btn-save-evidence").addEventListener("click", function () {
      var mod = currentModel(), ev = evaluate(viewer ? viewer.simTime : 0, true);
      Core.savePacket({
        kind: "studio-simulation",
        engine: state.engineId,
        model: mod ? mod.name : state.engineId,
        params: state.params,
        kpis: ev.kpis
      }).then(function () {
        if ($("#vault-count")) $("#vault-count").textContent = Core.getPackets().length + " packets";
        Core.showToast("Saved SHA-256 verification packet for " + (mod ? mod.name : state.engineId));
      });
    });
    if ($("#btn-copy-cli")) $("#btn-copy-cli").addEventListener("click", function () {
      var mod = currentModel();
      var cmd = mod ? ("aql model \"" + mod.name + "\" --agent && aql run " + mod.engine + " --agent") : ("aql run " + state.engineId + " --agent");
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(cmd);
      Core.showToast("Copied CLI command: " + cmd);
    });
    if ($("#btn-reset-params")) $("#btn-reset-params").addEventListener("click", function () {
      selectEngine(state.engineId, true);
    });
    if ($("#btn-tour")) $("#btn-tour").addEventListener("click", function () {
      tourStep = 0; $("#tour-banner").classList.add("is-visible", "is-open");
      if (tourTimer) clearInterval(tourTimer);
      selectEngine(ENGINE_SPECS[0].id);
      if ($("#btn-save-evidence")) $("#btn-save-evidence").click();
      tourTimer = setInterval(function () {
        tourStep = (tourStep + 1) % ENGINE_SPECS.length;
        selectEngine(ENGINE_SPECS[tourStep].id);
      }, 4200);
    });
    if ($("#tour-next-btn")) $("#tour-next-btn").addEventListener("click", function () {
      tourStep = (tourStep + 1) % ENGINE_SPECS.length; selectEngine(ENGINE_SPECS[tourStep].id);
    });
    if ($("#tour-stop-btn")) $("#tour-stop-btn").addEventListener("click", function () {
      if (tourTimer) clearInterval(tourTimer); $("#tour-banner").classList.remove("is-visible", "is-open");
    });
    if ($("#tour-finish-btn")) $("#tour-finish-btn").addEventListener("click", function () {
      if (tourTimer) clearInterval(tourTimer); $("#tour-banner").classList.remove("is-visible", "is-open");
      if ($("#btn-save-evidence")) $("#btn-save-evidence").click();
    });
    if ($("#btn-export-json")) $("#btn-export-json").addEventListener("click", function () {
      var blob = new Blob([JSON.stringify({ model: currentModel(), engine: state.engineId, params: state.params }, null, 2)], { type: "application/json" });
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "aql-scene-packet.json"; a.click();
    });
    if ($("#btn-import-json") && $("#json-import-modal")) $("#btn-import-json").addEventListener("click", function () {
      $("#json-import-modal").classList.add("is-open");
    });
    if ($("#json-modal-close") && $("#json-import-modal")) $("#json-modal-close").addEventListener("click", function () {
      $("#json-import-modal").classList.remove("is-open");
    });
    if ($("#json-apply-btn")) $("#json-apply-btn").addEventListener("click", function () {
      try {
        var data = JSON.parse($("#json-import-text").value || "{}");
        state.jsonOverride = data;
        if ($("#json-import-modal")) $("#json-import-modal").classList.remove("is-open");
        if (data.engine) selectEngine(data.engine, true);
        else renderOutputs(false);
        Core.showToast("Applied Colab/Notebook JSON payload to live Studio");
      } catch (_e) { Core.showToast("Invalid JSON payload"); }
    });
  }

  function initQuantumShowcase() {
    var QShow = root.AqlQuantumShowcase;
    var sec = $("#quantum-showcase-section");
    var canvas = $("#qshow-canvas");
    if (!QShow || !sec || !canvas) return;

    var THEORY_CTRLS = [
      { id: "barrier_ev", label: "Barrier Height V₀ (eV)", min: 1.0, max: 10.0, step: 0.25, unit: "eV", value: 4.5 },
      { id: "energy_ev", label: "Particle Energy E (eV)", min: 0.4, max: 9.5, step: 0.1, unit: "eV", value: 3.1 },
      { id: "coupling_theta", label: "Bell / Phase Angle θ (rad)", min: 0.05, max: 1.57, step: 0.05, unit: "rad", value: 0.7854 }
    ];
    var TURB_CTRLS = [
      { id: "drive_amp", label: "Oscillatory Drive F₀", min: 0.2, max: 4.0, step: 0.1, unit: "", value: 1.8 },
      { id: "temp_ratio", label: "Temp Ratio T / Tc", min: 0.05, max: 0.90, step: 0.05, unit: "", value: 0.35 },
      { id: "vortex_count", label: "Quantized Vortices N_v", min: 4, max: 28, step: 2, unit: "", value: 12 }
    ];

    var qState = {
      deck: "theory", id: "tunneling", filter: "all", quality: "hd",
      theoryParams: { barrier_ev: 4.5, energy_ev: 3.1, coupling_theta: 0.7854 },
      turbParams: { drive_amp: 1.8, temp_ratio: 0.35, vortex_count: 12 }
    };
    var qViewer = null, lastHudT = -1;

    function activeParams() {
      return qState.deck === "turbulence" ? qState.turbParams : qState.theoryParams;
    }

    function renderCardGrids() {
      var thGrid = $("#qshow-theory-grid"), tbGrid = $("#qshow-turb-grid");
      if (thGrid) {
        thGrid.innerHTML = QShow.THEORY_EXHIBITS.map(function (ex) {
          var act = (qState.deck === "theory" && qState.id === ex.id) ? " is-active" : "";
          return "<button type='button' class='qshow-card" + act + "' style='--q-accent:" + esc(ex.accentHex) +
            "' data-qshow-deck='theory' data-qshow-id='" + esc(ex.id) + "'>" +
            ex.svgIcon + "<span class='qshow-card-title'>" + esc(ex.shortTitle) + "</span>" +
            "<span class='qshow-card-chip'>" + esc(ex.badge) + "</span></button>";
        }).join("");
      }
      if (tbGrid) {
        tbGrid.innerHTML = QShow.TURBULENCE_EXHIBITS.map(function (ex) {
          var act = (qState.deck === "turbulence" && qState.id === ex.id) ? " is-active" : "";
          return "<button type='button' class='qshow-card" + act + "' style='--q-accent:" + esc(ex.accentHex) +
            "' data-qshow-deck='turbulence' data-qshow-id='" + esc(ex.id) + "'>" +
            ex.svgIcon + "<span class='qshow-card-title'>" + esc(ex.shortTitle) + "</span>" +
            "<span class='qshow-card-chip'>" + esc(ex.badge) + "</span></button>";
        }).join("");
      }
      sec.querySelectorAll("[data-qshow-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (qViewer) qViewer.setActive(true);
          selectExhibit(btn.getAttribute("data-qshow-deck"), btn.getAttribute("data-qshow-id"), true);
        });
      });
    }

    function renderShowParams() {
      var listEl = $("#qshow-params-list");
      if (!listEl) return;
      var ctrls = qState.deck === "turbulence" ? TURB_CTRLS : THEORY_CTRLS;
      var pm = activeParams();
      if ($("#qshow-params-title")) {
        $("#qshow-params-title").textContent = qState.deck === "turbulence" ? "Superfluid Turbulence Parameters" : "Quantum Law Parameters";
      }
      listEl.innerHTML = ctrls.map(function (c) {
        var val = pm[c.id] != null ? pm[c.id] : c.value;
        return "<div class='param-row'><div class='param-label-row'><span>" + esc(c.label) + "</span><span class='param-val' id='qval-" +
          esc(c.id) + "'>" + fmt(val, c.step < 0.1 ? 2 : 1) + (c.unit ? " " + esc(c.unit) : "") + "</span></div>" +
          "<input class='range' type='range' min='" + c.min + "' max='" + c.max + "' step='" + c.step + "' value='" + val + "' data-qctrl='" + esc(c.id) + "'></div>";
      }).join("");
      listEl.querySelectorAll("input[data-qctrl]").forEach(function (inp) {
        inp.addEventListener("input", function () {
          if (qViewer) qViewer.setActive(true);
          var cid = inp.getAttribute("data-qctrl"), v = Number(inp.value);
          activeParams()[cid] = v;
          var sp = ctrls.filter(function (x) { return x.id === cid; })[0];
          if ($("#qval-" + cid)) $("#qval-" + cid).textContent = fmt(v, sp && sp.step < 0.1 ? 2 : 1) + (sp && sp.unit ? " " + sp.unit : "");
          evalAndDraw(false);
        });
      });
    }

    function updateLawHud(res, ex) {
      if ($("#qshow-law-title")) $("#qshow-law-title").textContent = res.title;
      if ($("#qshow-law-badge") && ex) {
        $("#qshow-law-badge").textContent = ex.badge;
        $("#qshow-law-badge").style.borderColor = ex.accentHex;
      }
      if ($("#qshow-law-formula")) $("#qshow-law-formula").textContent = res.formula;
      if ($("#qshow-guide")) $("#qshow-guide").textContent = res.guide;
      if ($("#qshow-invariants")) {
        $("#qshow-invariants").innerHTML = (res.invariants || []).map(function (iv) {
          return "<div class='qshow-inv-cell' style='--q-accent:" + esc(ex ? ex.accentHex : "#38bdf8") + "'>" +
            "<div class='qshow-inv-label'>" + esc(iv.label) + "</div>" +
            "<div class='qshow-inv-val'>" + esc(iv.value) + "</div>" +
            "<div class='qshow-inv-unit'>" + esc(iv.unit) + "</div></div>";
        }).join("");
      }
      if ($("#qshow-legend")) {
        $("#qshow-legend").innerHTML = (res.legend || []).map(function (it) {
          return "<span class='legend-item'><span class='legend-dot' style='background:" + esc(it.color) + "'></span>" + esc(it.label) + "</span>";
        }).join("");
      }
    }

    function evalAndDraw(resetCam, simT, hudOnly) {
      if (!qViewer) return;
      var t0 = typeof performance !== "undefined" ? performance.now() : 0;
      var prefs = Core.getPrefs();
      var b = qViewer.acquireBuilder();
      var tm = simT == null ? qViewer.simTime : simT;
      var res = QShow.buildShowcaseScene(b, qState.deck, qState.id, activeParams(), tm, prefs.okabe, qState.quality);
      var buildMs = (typeof performance !== "undefined" ? performance.now() : 0) - t0;
      if (resetCam) qViewer.setMesh(b, res.cameraHint, buildMs);
      else qViewer.updateMesh(b, buildMs);
      if ($("#qshow-perf-label")) $("#qshow-perf-label").textContent = fmt(buildMs, 2) + " ms";
      if (!hudOnly || Math.abs(tm - lastHudT) >= 0.16) {
        lastHudT = tm;
        updateLawHud(res, QShow.findExhibit(qState.id));
      }
    }

    function selectExhibit(deck, id, resetCam) {
      var prevDeck = qState.deck;
      qState.deck = deck || "theory";
      qState.id = id || (qState.deck === "turbulence" ? "bec_cylinder" : "superposition");
      lastHudT = -1;
      renderCardGrids();
      if (prevDeck !== qState.deck || !$("#qshow-params-list").children.length) renderShowParams();
      evalAndDraw(resetCam !== false);
    }

    qViewer = new Mol3D.Viewer(canvas, {
      clearColor: [0.014, 0.022, 0.052, 1.0],
      quality: qState.quality,
      onPick: function (hit) { if ($("#qshow-pick-readout")) $("#qshow-pick-readout").textContent = hit.label + (hit.meta ? " · " + hit.meta : ""); },
      onStats: function (st) {
        if ($("#qshow-mode-label")) $("#qshow-mode-label").textContent = st.mode;
        if ($("#qshow-tri-label")) $("#qshow-tri-label").textContent = Number(st.triangles).toLocaleString() + " tris";
      },
      onSimTick: function (simT) {
        if ($("#qshow-time-label")) $("#qshow-time-label").textContent = "t = " + simT.toFixed(2) + " fs";
        evalAndDraw(false, simT, true);
      }
    });

    if (typeof IntersectionObserver !== "undefined") {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0]) qViewer.setActive(entries[0].isIntersecting);
      }, { threshold: 0.05 });
      io.observe(sec);
    }

    sec.querySelectorAll("[data-qshow-filter]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        var f = tab.getAttribute("data-qshow-filter");
        qState.filter = f;
        sec.querySelectorAll("[data-qshow-filter]").forEach(function (el) {
          var on = el.getAttribute("data-qshow-filter") === f;
          el.classList.toggle("is-active", on);
          el.setAttribute("aria-selected", String(on));
        });
        if ($("#qshow-deck-theory")) $("#qshow-deck-theory").hidden = (f === "turbulence");
        if ($("#qshow-deck-turbulence")) $("#qshow-deck-turbulence").hidden = (f === "theory");
        if (f === "theory" && qState.deck !== "theory") selectExhibit("theory", "tunneling", true);
        else if (f === "turbulence" && qState.deck !== "turbulence") selectExhibit("turbulence", "bec_cylinder", true);
      });
    });

    if ($("#qshow-quality-select")) $("#qshow-quality-select").addEventListener("change", function (e) {
      qState.quality = e.target.value;
      qViewer.setQuality(qState.quality);
      evalAndDraw(false);
    });
    if ($("#qshow-play-btn")) $("#qshow-play-btn").addEventListener("click", function (e) {
      qViewer.setActive(true);
      qViewer.setPlaying(!qViewer.playing);
      e.target.setAttribute("aria-pressed", String(qViewer.playing));
      e.target.textContent = qViewer.playing ? "Pause Sim" : "Play Sim";
    });
    if ($("#qshow-speed-btn")) $("#qshow-speed-btn").addEventListener("click", function (e) {
      var next = qViewer.simSpeed >= 1.9 ? 0.5 : (qViewer.simSpeed < 0.9 ? 1.0 : 2.0);
      qViewer.setSimSpeed(next);
      e.target.textContent = next.toFixed(1) + "x";
    });
    if ($("#qshow-spin-btn")) $("#qshow-spin-btn").addEventListener("click", function (e) {
      qViewer.setAutoSpin(!qViewer.autoSpin);
      e.target.setAttribute("aria-pressed", String(qViewer.autoSpin));
    });
    if ($("#qshow-wire-btn")) $("#qshow-wire-btn").addEventListener("click", function (e) {
      qViewer.setWireframe(!qViewer.wireframe);
      e.target.setAttribute("aria-pressed", String(qViewer.wireframe));
    });
    if ($("#qshow-reset-btn")) $("#qshow-reset-btn").addEventListener("click", function () { qViewer.resetCamera(); });
    if ($("#qshow-reset-params")) $("#qshow-reset-params").addEventListener("click", function () {
      qState.theoryParams = { barrier_ev: 4.5, energy_ev: 3.1, coupling_theta: 0.7854 };
      qState.turbParams = { drive_amp: 1.8, temp_ratio: 0.35, vortex_count: 12 };
      renderShowParams();
      evalAndDraw(false);
    });

    renderShowParams();
    selectExhibit("theory", "tunneling", true);
    root.addEventListener("aql:prefs-changed", function () { evalAndDraw(false); });
  }

  function init() {
    Core.buildChrome("index");
    if ($("#vault-count")) $("#vault-count").textContent = Core.getPackets().length + " packets";
    if ($("#blueprint-chip-count")) $("#blueprint-chip-count").textContent = records.length + " 3D Models";
    populateModelSelector("");

    var canvas = $("#scene3d");
    if (canvas) {
      viewer = new Mol3D.Viewer(canvas, {
        quality: state.quality,
        onPick: function (hit) { if ($("#vp-pick-readout")) $("#vp-pick-readout").textContent = hit.label + (hit.meta ? " · " + hit.meta : ""); },
        onStats: function (st) {
          if ($("#vp-mode-label")) $("#vp-mode-label").textContent = st.mode;
          if ($("#vp-tri-label")) $("#vp-tri-label").textContent = Number(st.triangles).toLocaleString() + " tris";
          if ($("#vp-perf-label")) $("#vp-perf-label").textContent = fmt(st.buildMs, 2) + " ms";
        },
        onSimTick: function (simT) {
          if ($("#vp-time-label")) $("#vp-time-label").textContent = "t = " + simT.toFixed(2) + " fs";
          var ev = evaluate(simT, true);
          if (viewer && ev.mesh) viewer.updateMesh(ev.mesh, ev.buildMs);
        }
      });
    }

    var sp = new URLSearchParams(root.location.search || "");
    var mIdx = findModelIdx(sp.get("model") || sp.get("method"));
    if (mIdx >= 0) selectModel(mIdx, false);
    else selectEngine(sp.get("engine") || "quantum_dft", false);

    bindUi();
    initQuantumShowcase();
    if (sp.get("tour") === "1" && $("#btn-tour")) $("#btn-tour").click();
    root.addEventListener("aql:prefs-changed", function () { renderOutputs(false); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(typeof window !== "undefined" ? window : globalThis);
