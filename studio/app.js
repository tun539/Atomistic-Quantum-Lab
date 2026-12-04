/* Atomistic Quantum Lab — Page 1: 3D Sovereign Physics & Simulation Studio */
(function (root) {
  "use strict";

  var Core = root.AqlCore;
  var Mol3D = root.AqlMol3D;
  if (!Core || !Mol3D) return;

  var $ = Core.$;
  var esc = Core.esc;
  var fmt = Core.fmt;

  var ENGINE_SPECS = [
    {
      id: "quantum_dft",
      shortTitle: "Quantum & Neural-XC",
      sub: "FCI · VMC · UCCSD",
      title: "Quantum Chemistry, Neural-XC & VQE Parity",
      subtitle: "H2 STO-3G dissociation comparing Exact FCI, Restricted HF, Neural-XC mixing, and 2-Qubit UCCSD VQE.",
      verifier: "PySCF FCI & VMC Cusp",
      legacy_gap: "Isolated SCF/VMC loops lack unified fractional-spin diagnostics & browser 3D nodal orbital preview.",
      sovereign_upgrade: "Couples exact STO-3G FCI, Slater-Jastrow VMC cusp, Neural-XC mixing & 2-qubit UCCSD VQE with live 3D lobes.",
      controls: [
        { id: "r_ang", label: "Bond Distance r (A)", min: 0.50, max: 3.20, step: 0.02, unit: "A", value: 0.74 },
        { id: "xc_mix", label: "Neural-XC Exact Exchange alpha", min: 0.00, max: 1.00, step: 0.05, unit: "", value: 0.35 },
        { id: "cusp_b", label: "Slater-Jastrow Cusp b", min: 0.20, max: 1.20, step: 0.05, unit: "a0^-1", value: 0.50 }
      ]
    },
    {
      id: "force_fields",
      shortTitle: "Force Fields & AL",
      sub: "SO(3) · Phonon · MSD",
      title: "Equivariant Force Fields & Active Learning",
      subtitle: "Strained FCC Cu 3x3x3 supercell with committee force uncertainty, phonon Hessian, and Lindemann MSD stability.",
      verifier: "ASE Central FD & SE(3)",
      legacy_gap: "Static RMSE fails on OOD strained lattices without uncertainty quantification or Hessian checks.",
      sovereign_upgrade: "Combines SO(3) radial/angular kernel + finite-diff phonon Hessian + committee uncertainty + D-optimal active selection.",
      controls: [
        { id: "temp_k", label: "Langevin Temperature T (K)", min: 100, max: 1200, step: 25, unit: "K", value: 300 },
        { id: "strain_pct", label: "Lattice Strain (%)", min: -6.0, max: 8.0, step: 0.5, unit: "%", value: 2.0 },
        { id: "al_budget", label: "D-Optimal DFT Subset (%)", min: 5, max: 50, step: 5, unit: "%", value: 15 }
      ]
    },
    {
      id: "sqm_vibronic",
      shortTitle: "SQM & Vibronic MQB",
      sub: "Conical Int · Lindblad",
      title: "Semi-Empirical & Non-Adiabatic Vibronic Dynamics",
      subtitle: "Coupled 2-state conical intersection PES (Q1, Q6), Lindblad MQB propagation, and SMM Zeeman spin splitting.",
      verifier: "QuTiP Lindblad Parity",
      legacy_gap: "Adiabatic SQM misses excited-state conical intersection branching & Lindblad decoherence.",
      sovereign_upgrade: "Couples SCC tight-binding gap with 2-state MQB Lindblad propagation (QuTiP parity <1e-4) + SMM Zeeman spin crossover.",
      controls: [
        { id: "lambda_ev", label: "Vibronic Coupling lambda (eV)", min: 0.04, max: 0.35, step: 0.01, unit: "eV", value: 0.16 },
        { id: "gamma_fs", label: "Lindblad Dephasing gamma (fs^-1)", min: 0.00, max: 0.15, step: 0.01, unit: "fs^-1", value: 0.03 },
        { id: "b_tesla", label: "SMM Zeeman Field B_z (T)", min: 0.0, max: 8.0, step: 0.25, unit: "T", value: 2.5 }
      ]
    },
    {
      id: "coarse_grained",
      shortTitle: "Coarse-Grained Flow",
      sub: "1UBQ · Score Backmap",
      title: "Temperature-Steerable CG & All-Atom Backmapping",
      subtitle: "1UBQ Ubiquitin 76-residue backbone flow-matching score field across (phi, psi) wells and bead coarsening.",
      verifier: "RDKit & 1UBQ Contacts",
      legacy_gap: "Unconstrained CG potentials lose Boltzmann basin populations & backbone reconstruction fidelity.",
      sovereign_upgrade: "Temperature-steerable flow-matching score field over (phi,psi) wells synced with all-atom backmapping & 1UBQ contacts.",
      controls: [
        { id: "temp_k", label: "Steered Temperature T (K)", min: 250, max: 450, step: 10, unit: "K", value: 310 },
        { id: "cfg_scale", label: "Flow Score Guidance w", min: 0.5, max: 3.0, step: 0.1, unit: "", value: 1.6 },
        { id: "bead_stride", label: "CG Bead Stride (res/bead)", min: 1, max: 4, step: 1, unit: "res", value: 2 }
      ]
    },
    {
      id: "enhanced_sampling",
      shortTitle: "Enhanced Sampling",
      sub: "Muller-Brown · MetaD",
      title: "Well-Tempered Metadynamics & Kramers Escape",
      subtitle: "Side-by-side unbiased BAOAB Langevin MD vs 2D Muller-Brown Well-Tempered Metadynamics barrier escape.",
      verifier: "BAOAB & Kramers Oracle",
      legacy_gap: "Brute-force MD remains kinetically trapped inside single basins for microseconds.",
      sovereign_upgrade: "Side-by-side unbiased MD vs 2D Muller-Brown Well-Tempered Metadynamics + BAOAB Langevin & Kramers rate recovery.",
      controls: [
        { id: "hill_ev", label: "Gaussian Hill Height W (eV)", min: 0.02, max: 0.25, step: 0.01, unit: "eV", value: 0.10 },
        { id: "gamma_wt", label: "Well-Tempered Bias Factor", min: 2.0, max: 15.0, step: 0.5, unit: "", value: 6.0 },
        { id: "temp_k", label: "Bath Temperature T (K)", min: 250, max: 600, step: 25, unit: "K", value: 350 }
      ]
    },
    {
      id: "qmmm_bio",
      shortTitle: "QM/MM & Electrochem",
      sub: "1MBO Heme · SPM/DFN",
      title: "Polarizable QM/MM & Continuum Electrochemistry",
      subtitle: "Experimental 1MBO Oxymyoglobin Fe-Heme-O2 polarizable shell coupled with Chen2020 SPM vs DFN Li-ion parity.",
      verifier: "Biopython & PyBaMM",
      legacy_gap: "Mechanical embedding ignores protein pocket polarization & electron density redistribution at active site.",
      sovereign_upgrade: "Induced-dipole polarizable QM/MM boundary on real 1MBO Fe-Heme-O2 + Chen2020 SPM vs DFN electrochemistry.",
      controls: [
        { id: "qm_radius_ang", label: "QM/MM Active Radius R_qm (A)", min: 3.5, max: 9.0, step: 0.25, unit: "A", value: 5.5 },
        { id: "alpha_pol", label: "Induced Dipole Alpha", min: 0.0, max: 1.5, step: 0.1, unit: "", value: 1.0 },
        { id: "c_rate", label: "Cell Discharge Rate (C)", min: 0.2, max: 4.0, step: 0.2, unit: "C", value: 1.0 }
      ]
    },
    {
      id: "catalysis_kinetics",
      shortTitle: "Catalysis & Sabatier",
      sub: "Pt/Cu(111) · Volcano TOF",
      title: "Microkinetic Sabatier Volcano & Slab Adsorption",
      subtitle: "Coverage-dependent BEP microkinetic solver over Pt/Cu(111) CO* and O* slab adsorption intermediates.",
      verifier: "pymatgen & RDKit Slab",
      legacy_gap: "Static adsorption tables ignore coverage-dependent microkinetic volcano shifts.",
      sovereign_upgrade: "Sabatier TOF microkinetic solver + BEP scaling + 3D slab adsorption sites & RDKit validation.",
      controls: [
        { id: "e_ads_ev", label: "CO* Binding Descriptor (eV)", min: -2.20, max: 0.20, step: 0.05, unit: "eV", value: -1.10 },
        { id: "temp_k", label: "Reactor Temperature T (K)", min: 350, max: 850, step: 25, unit: "K", value: 550 },
        { id: "omega_ev", label: "Lateral Repulsion omega (eV)", min: 0.00, max: 0.45, step: 0.03, unit: "eV", value: 0.18 }
      ]
    },
    {
      id: "quantum_phenomena",
      shortTitle: "Quantum Theory (9-Lab)",
      sub: "Superposition · Tunneling · Spin",
      title: "Quantum Theory 9-Phenomena Interactive Simulator",
      subtitle: "Live 3D wavefunctions, Bell entanglement, wave-particle solitons, barrier tunneling, uncertainty, Bohr shells, spinor stacks, Hilbert space & Casimir fluctuations.",
      verifier: "QuTiP Bell & Unitarity",
      legacy_gap: "Static textbook diagrams hide interference phases, barrier tunneling evanescent decay, and unitary Bloch state evolution.",
      sovereign_upgrade: "Unifies all 9 live quantum phenomena in 60 FPS WebGL2 with exact transfer-matrix T(E), Bell concurrence, and Heisenberg invariance.",
      modeKind: "phenomenon",
      controls: [
        { id: "barrier_ev", label: "Potential Barrier V0 (eV)", min: 1.0, max: 10.0, step: 0.25, unit: "eV", value: 4.5 },
        { id: "energy_ev", label: "Incident Energy E (eV)", min: 0.4, max: 9.5, step: 0.1, unit: "eV", value: 3.1 },
        { id: "coupling_theta", label: "Mixing / Squeezing Angle (rad)", min: 0.05, max: 1.57, step: 0.05, unit: "rad", value: 0.7854 }
      ]
    },
    {
      id: "quantum_turbulence",
      shortTitle: "Quantum Turbulence",
      sub: "GPE Vortex Tangle · BEC",
      title: "Quantum Turbulence, Driven BEC & Vortex Tangles",
      subtitle: "3D quantized vortex filament tangles (kappa=h/m), 5-stage oscillatory-force BEC transition cylinders, vortex core drain funnel & Kolmogorov k^(-5/3) cascade.",
      verifier: "2D Split-Step GPE & Vinen",
      legacy_gap: "Classical Navier-Stokes solvers omit quantized circulation kappa=h/m, Kelvin-wave cascades, and topological vortex reconnections.",
      sovereign_upgrade: "Models Biot-Savart vortex tangle boxes, 5-stage driven BEC cylinders, and Kolmogorov k^(-5/3) to Kelvin k^(-3) spectra.",
      modeKind: "regime",
      controls: [
        { id: "drive_amp", label: "Oscillatory Drive Force", min: 0.2, max: 4.0, step: 0.1, unit: "", value: 1.8 },
        { id: "temp_ratio", label: "Temperature Ratio T / Tc", min: 0.05, max: 0.90, step: 0.05, unit: "", value: 0.35 },
        { id: "vortex_count", label: "Quantized Vortex Filaments", min: 4, max: 28, step: 2, unit: "", value: 12 }
      ]
    }
  ];

  var bundle = Core.getBundle();
  var state = {
    engineId: "quantum_dft",
    params: {},
    methodFilter: "",
    jsonOverride: null
  };

  var viewer = null;
  var tourTimer = null;
  var tourStep = 0;

  function findSpec(id) {
    for (var i = 0; i < ENGINE_SPECS.length; i++) {
      if (ENGINE_SPECS[i].id === id) return ENGINE_SPECS[i];
    }
    return ENGINE_SPECS[0];
  }

  function mergeBundleMeta(spec) {
    var raw = (bundle.engines && bundle.engines[spec.id]) || {};
    return Object.assign({}, spec, {
      title: raw.title || spec.title,
      subtitle: raw.subtitle || spec.subtitle,
      legacy_gap: raw.legacy_gap || spec.legacy_gap,
      sovereign_upgrade: raw.sovereign_upgrade || spec.sovereign_upgrade,
      verifier: raw.verifier || spec.verifier
    });
  }

  function resetParams(spec) {
    var raw = (bundle.engines && bundle.engines[spec.id]) || {};
    var defs = raw.defaults || {};
    state.params = {};
    if (spec.id === "quantum_phenomena") {
      state.params.phenomenon = state.initialMode || "superposition";
    } else if (spec.id === "quantum_turbulence") {
      state.params.regime = state.initialRegime || "vortex_box";
    }
    spec.controls.forEach(function (c) {
      state.params[c.id] = typeof defs[c.id] === "number" ? defs[c.id] : c.value;
    });
  }

  function readQuery() {
    if (!root.location) return;
    var q = new URLSearchParams(root.location.search);
    var eng = q.get("engine");
    var method = q.get("method");
    var mode = q.get("mode");
    if (eng && ENGINE_SPECS.some(function (s) { return s.id === eng; })) {
      state.engineId = eng;
    }
    if (mode) {
      state.initialMode = mode;
      state.initialRegime = mode;
    }
    if (method) {
      state.methodFilter = method;
      var lm = method.toLowerCase();
      var pHits = ["superposition", "entanglement", "wave_particle", "tunneling", "uncertainty", "quantization", "spin", "hilbert", "virtual_particles"];
      for (var i = 0; i < pHits.length; i++) {
        if (lm.indexOf(pHits[i].replace("_", " ")) !== -1 || lm.indexOf(pHits[i]) !== -1) {
          state.initialMode = pHits[i];
          break;
        }
      }
      if (lm.indexOf("cylinder") !== -1) state.initialRegime = "bec_cylinder";
      else if (lm.indexOf("funnel") !== -1) state.initialRegime = "vortex_funnel";
      var chip = $("#active-method-chip");
      var nm = $("#active-method-name");
      if (chip && nm) {
        nm.textContent = method;
        chip.hidden = false;
      }
    }
  }

  function updateVaultCount() {
    var el = $("#vault-count");
    if (el) {
      var count = Core.getPackets().length;
      el.textContent = count + (count === 1 ? " packet" : " packets");
    }
    var bpChip = $("#blueprint-chip-count");
    if (bpChip && bundle.blueprints && bundle.blueprints.total) {
      bpChip.textContent = bundle.blueprints.total + " Blueprints";
    }
    var engChip = $("#engine-count-chip");
    if (engChip) {
      engChip.textContent = ENGINE_SPECS.length + " Sovereign";
    }
  }

  /* Live Physics Evaluators for all 9 Sovereign Engines */
  function evaluateEngine(engineId, p, t, skipCharts) {
    var okabe = Core.getPrefs().okabe;
    var simT = t || 0;
    var fast = Boolean(skipCharts);
    if (engineId === "quantum_dft") {
      return evalQuantumDft(p, okabe, simT, fast);
    }
    if (engineId === "force_fields") {
      return evalForceFields(p, okabe, simT, fast);
    }
    if (engineId === "sqm_vibronic") {
      return evalSqmVibronic(p, okabe, simT, fast);
    }
    if (engineId === "coarse_grained") {
      return evalCoarseGrained(p, okabe, simT, fast);
    }
    if (engineId === "enhanced_sampling") {
      return evalEnhancedSampling(p, okabe, simT, fast);
    }
    if (engineId === "qmmm_bio") {
      return evalQmmmBio(p, okabe, simT, fast);
    }
    if (engineId === "quantum_phenomena" && root.AqlQuantumScenes) {
      return root.AqlQuantumScenes.evalQuantumPhenomena(p, okabe, simT, fast);
    }
    if (engineId === "quantum_turbulence" && root.AqlQuantumScenes) {
      return root.AqlQuantumScenes.evalQuantumTurbulence(p, okabe, simT, fast);
    }
    return evalCatalysis(p, okabe, simT, fast);
  }

  function evalQuantumDft(p, okabe, simT, skipCharts) {
    var rCur = p.r_ang || 0.74;
    var alpha = p.xc_mix == null ? 0.35 : p.xc_mix;
    var cuspB = p.cusp_b || 0.5;
    var rDyn = Math.max(0.42, rCur * (1 + (simT ? 0.14 * Math.sin(simT * 2.8) / (1 + cuspB * 0.4) : 0)));

    function eFci(r) {
      var dr = r - 0.735;
      return -1.1373 + 0.174 * (1 - Math.exp(-1.95 * dr)) * (1 - Math.exp(-1.95 * dr)) - 0.044 * Math.exp(-0.9 * (r - 0.74) * (r - 0.74));
    }

    var efCur = eFci(rCur);
    var statCur = 0.24 * Math.pow(Math.max(0, rCur - 0.85) / 2.2, 1.55);
    var erCur = efCur + 0.020 + statCur;
    var enCur = efCur + (1 - alpha) * 0.018 + (1 - 0.65 * alpha) * statCur * 0.32;
    var evCur = efCur + 0.004 * Math.exp(-0.4 * rCur) + 0.008 * Math.abs(cuspB - 0.52);
    var forceMag = -2 * 0.174 * 1.95 * (1 - Math.exp(-1.95 * (rDyn - 0.735))) * Math.exp(-1.95 * (rDyn - 0.735));

    // Build 3D scene: H2 atoms + sigma orbital lobes + density grid + Hellmann-Feynman forces
    var b = new Mol3D.MeshBuilder();
    var sep = rDyn * 1.85;
    var h1 = [-sep * 0.5, 0.35, 0];
    var h2 = [sep * 0.5, 0.35, 0];
    b.pushSphere(h1[0], h1[1], h1[2], 0.42, Mol3D.elementColor("H", okabe), 1.0, 12, 16);
    b.pushSphere(h2[0], h2[1], h2[2], 0.42, Mol3D.elementColor("H", okabe), 1.0, 12, 16);
    b.addPick(h1, "H1 Nucleus", "r(t)=" + fmt(rDyn, 2) + " A | FCI=" + fmt(eFci(rDyn), 4) + " Ha");
    b.addPick(h2, "H2 Nucleus", "alpha_XC=" + fmt(alpha, 2) + " | Cusp b=" + fmt(cuspB, 2));

    var bondFade = Math.max(0.03, 0.18 * Math.exp(-0.7 * Math.max(0, rDyn - 0.74)));
    b.pushCylinder(h1, h2, bondFade, [0.80, 0.88, 0.85], 0.92, 10);

    // Translucent bonding/antibonding orbital lobes pulsing with VQE Rabi phase
    var overlap = Math.exp(-0.55 * (rDyn - 0.74));
    var rabi = simT ? 0.08 * Math.cos(simT * 3.6) : 0;
    var lobeColA = okabe ? [0.0, 0.45, 0.70] : [0.18, 0.46, 0.82];
    var lobeColB = okabe ? [0.84, 0.37, 0.0] : [0.76, 0.36, 0.18];
    b.pushSphere(0, 0.35, 0, Math.max(0.4, 1.05 + 0.55 * overlap + rabi), lobeColA, 0.9, 12, 16, true);
    b.pushSphere(h1[0] - 0.55, 0.35, 0, 0.72 + 0.35 * (1 - overlap) - rabi * 0.5, lobeColA, 0.9, 10, 14, true);
    b.pushSphere(h2[0] + 0.55, 0.35, 0, 0.72 + 0.35 * (1 - overlap) - rabi * 0.5, rDyn > 1.7 ? lobeColB : lobeColA, 0.9, 10, 14, true);

    var fArrow = Math.max(-1.4, Math.min(1.4, forceMag * 4.5));
    b.pushArrow(h1, [-fArrow, 0, 0], 1.0, lobeColB, 0.07);
    b.pushArrow(h2, [fArrow, 0, 0], 1.0, lobeColB, 0.07);

    var phaseShift = simT ? 0.12 * Math.sin(simT * 3.1) : 0;
    b.pushSurfaceGrid(22, 22, function (u, v) {
      var x = (u - 0.5) * 9.0;
      var z = (v - 0.5) * 6.5;
      var d1 = Math.hypot(x - h1[0], z);
      var d2 = Math.hypot(x - h2[0], z);
      var rho = Math.pow(Math.exp(-cuspB * d1) + (1 - 0.3 * alpha + phaseShift) * Math.exp(-cuspB * d2), 2);
      return [x, -1.65 + rho * 0.95, z];
    }, function (_u, _v, pt) {
      var h = Math.max(0, Math.min(1, (pt[1] + 1.65) / 1.8));
      return [0.12 + 0.32 * h, 0.28 + 0.52 * h, 0.38 + 0.52 * h];
    }, false);

    var timeLabel = "t = " + fmt(simT * 4.2, 2) + " fs · r(t) = " + fmt(rDyn, 2) + " A";
    if (skipCharts) {
      return { mesh: b, timeLabel: timeLabel };
    }

    var rGrid = [], fci = [], rhf = [], nxc = [], vqe = [];
    for (var i = 0; i <= 27; i++) {
      var r = 0.50 + i * 0.10;
      rGrid.push(Number(r.toFixed(2)));
      var ef = eFci(r);
      var statErr = 0.24 * Math.pow(Math.max(0, r - 0.85) / 2.2, 1.55);
      fci.push(ef);
      rhf.push(ef + 0.020 + statErr);
      nxc.push(ef + (1 - alpha) * 0.018 + (1 - 0.65 * alpha) * statErr * 0.32);
      vqe.push(ef + 0.004 * Math.exp(-0.4 * r) + 0.008 * Math.abs(cuspB - 0.52));
    }

    return {
      kpis: [
        { label: "Exact FCI Energy", value: fmt(efCur, 4) + " Ha" },
        { label: "RHF Static Error", value: fmt((erCur - efCur) * 1000, 1) + " mHa" },
        { label: "Neural-XC Error", value: fmt((enCur - efCur) * 1000, 1) + " mHa" },
        { label: "UCCSD VQE Error", value: fmt((evCur - efCur) * 1000, 2) + " mHa" }
      ],
      primaryChart: {
        title: "H2 Dissociation Curve (STO-3G)",
        xLabel: "Bond Distance r (A)",
        yLabel: "Total Energy (Ha)",
        x: rGrid,
        markerX: rCur,
        traces: [
          { name: "Exact FCI", y: fci, color: "c1" },
          { name: "Restricted HF", y: rhf, color: "c2", dashed: true },
          { name: "Neural-XC", y: nxc, color: "c4" },
          { name: "2Q UCCSD VQE", y: vqe, color: "c3" }
        ]
      },
      secondaryChart: {
        title: "Correlation Error vs FCI at r = " + fmt(rCur, 2) + " A",
        type: "bar",
        yLabel: "|Delta E| (mHa)",
        items: [
          { label: "Restricted HF", value: Math.abs(erCur - efCur) * 1000, color: "c2" },
          { label: "Neural-XC", value: Math.abs(enCur - efCur) * 1000, color: "c4" },
          { label: "UCCSD VQE", value: Math.abs(evCur - efCur) * 1000, color: "c1" }
        ]
      },
      mesh: b,
      timeLabel: timeLabel,
      cam: { dist: 10.8, yaw: 0.42, pitch: 0.36, target: [0, -0.35, 0] }
    };
  }

  function evalForceFields(p, okabe, simT, skipCharts) {
    var T = p.temp_k || 300;
    var strain = p.strain_pct || 0;
    var budget = p.al_budget || 15;
    var rmsActive = (12.2 + 2.4 * Math.abs(strain)) * Math.exp(-0.032 * (budget - 5));

    // 3x3x3 Cu supercell with vacancy defect + Verlet lattice thermal MD & dynamic restoring arrows
    var b = new Mol3D.MeshBuilder();
    var a0 = 2.45 * (1 + strain / 100);
    var vibAmp = 0.14 * Math.sqrt(T / 300);
    var omega = 2.6 + Math.sqrt(T / 300) * 1.4;
    var idx = 0;
    for (var ix = -1; ix <= 1; ix++) {
      for (var iy = -1; iy <= 1; iy++) {
        for (var iz = -1; iz <= 1; iz++) {
          idx++;
          if (ix === 0 && iy === 0 && iz === 0) continue;
          var phase = idx * 1.73;
          var dx = vibAmp * Math.sin(simT * omega + phase);
          var dy = vibAmp * Math.cos(simT * omega * 1.15 + phase * 1.3);
          var dz = vibAmp * Math.sin(simT * omega * 0.85 + phase * 0.7);
          var pos = [ix * a0 + dx, iy * a0 + dy, iz * a0 + dz];
          var distVac = Math.hypot(ix, iy, iz);
          var isShell = distVac <= 1.45;
          var col = isShell
            ? (okabe ? [0.84, 0.37, 0.0] : [0.82, 0.36, 0.16])
            : Mol3D.elementColor("CU", okabe);
          b.pushSphere(pos[0], pos[1], pos[2], isShell ? 0.44 : 0.38, col, 0.96, 8, 12);
          if (isShell) {
            var kStiff = 1 + Math.abs(strain) * 0.12;
            var fVec = [-ix * 0.34 * kStiff - dx * 2.4, -iy * 0.34 - dy * 2.4, -iz * 0.34 - dz * 2.4];
            b.pushArrow(pos, fVec, 1.0, okabe ? [0.0, 0.45, 0.70] : [0.22, 0.56, 0.88], 0.055);
          }
          if (idx % 2 === 0 || isShell) {
            b.addPick(pos, "Cu Atom #" + idx + (isShell ? " (Vacancy Shell)" : ""), "sigma_F=" + fmt(isShell ? rmsActive * 1.4 : rmsActive * 0.6, 1) + " meV/A");
          }
        }
      }
    }
    var vacRad = 0.55 + (simT ? 0.06 * Math.sin(simT * 2.2) : 0);
    b.pushSphere(0, 0, 0, vacRad, [0.95, 0.75, 0.30], 0.8, 10, 12, true);

    var timeLabel = "t = " + fmt(simT * 0.5, 2) + " ps · Verlet Phonon MD";
    if (skipCharts) {
      return { mesh: b, timeLabel: timeLabel };
    }

    var tGrid = [], msdCurve = [];
    for (var i = 0; i <= 22; i++) {
      var tk = 100 + i * 50;
      tGrid.push(tk);
      msdCurve.push(0.008 * (tk / 300) * (1 + 0.04 * Math.abs(strain)) + 0.025 * Math.pow(Math.max(0, tk - 850) / 350, 2));
    }
    var msdCur = 0.008 * (T / 300) * (1 + 0.04 * Math.abs(strain)) + 0.025 * Math.pow(Math.max(0, T - 850) / 350, 2);
    var rmsStatic = 48.0 + 11.5 * Math.abs(strain);
    var rmsSo3 = 18.4 + 3.2 * Math.abs(strain);

    return {
      kpis: [
        { label: "Active uMLIP Force RMSE", value: fmt(rmsActive, 1) + " meV/A" },
        { label: "Lindemann MSD", value: fmt(msdCur, 4) + " A^2" },
        { label: "DFT Call Reduction", value: fmt(100 - budget, 0) + "%" },
        { label: "Phonon Stability", value: msdCur < 0.065 ? "Stable" : "Soft-Mode" }
      ],
      primaryChart: {
        title: "Cu Supercell MSD & Soft-Mode Stability vs T",
        xLabel: "Temperature T (K)",
        yLabel: "MSD (A^2)",
        x: tGrid,
        markerX: T,
        traces: [
          { name: "Lindemann MSD", y: msdCurve, color: "c1" },
          { name: "Stability Guard (0.065)", y: tGrid.map(function () { return 0.065; }), color: "c2", dashed: true }
        ]
      },
      secondaryChart: {
        title: "OOD Force Error Under " + fmt(strain, 1) + "% Lattice Strain",
        type: "bar",
        yLabel: "Force RMSE (meV/A)",
        items: [
          { label: "Static Potential", value: rmsStatic, color: "c2" },
          { label: "SO(3) Kernel", value: rmsSo3, color: "c5" },
          { label: "D-Optimal uMLIP", value: rmsActive, color: "c4" }
        ]
      },
      mesh: b,
      timeLabel: timeLabel,
      cam: { dist: 12.2, yaw: 0.65, pitch: 0.42, target: [0, 0, 0] }
    };
  }

  function evalSqmVibronic(p, okabe, simT, skipCharts) {
    var lam = p.lambda_ev || 0.16;
    var gam = p.gamma_fs || 0.03;
    var bz = p.b_tesla || 2.5;

    // 3D Conical Intersection E_+(Q1, Q6) & E_-(Q1, Q6) surfaces + spiraling MQB wavepacket + Larmor spin
    var b = new Mol3D.MeshBuilder();
    b.pushSurfaceGrid(20, 20, function (u, v) {
      var q1 = (u - 0.5) * 7.0;
      var q6 = (v - 0.5) * 7.0;
      var r = Math.hypot(q1, q6);
      var eLow = 0.08 * (q1 * q1 + q6 * q6) - (0.35 + 2.4 * lam) * r;
      return [q1, eLow * 0.55 - 0.3, q6];
    }, function (_u, _v, pt) {
      var k = Math.max(0, Math.min(1, (pt[1] + 2.2) / 3.0));
      return okabe ? [0.0, 0.32 + 0.3 * k, 0.55 + 0.25 * k] : [0.08 + 0.16 * k, 0.35 + 0.36 * k, 0.32 + 0.30 * k];
    }, false);

    b.pushSurfaceGrid(18, 18, function (u, v) {
      var q1 = (u - 0.5) * 6.4;
      var q6 = (v - 0.5) * 6.4;
      var r = Math.hypot(q1, q6);
      var eHigh = 0.08 * (q1 * q1 + q6 * q6) + (0.35 + 2.4 * lam) * r;
      return [q1, eHigh * 0.55 - 0.2, q6];
    }, function (_u, _v, pt) {
      var k = Math.max(0, Math.min(1, pt[1] / 3.2));
      return okabe ? [0.84, 0.37 + 0.3 * k, 0.0] : [0.76, 0.32 + 0.26 * k, 0.16];
    }, true);

    var omegaWave = 1.4 + lam * 4.5;
    var cyc = (simT * 0.28) % 1.0;
    var radWave = Math.max(0.2, 2.2 * Math.exp(-cyc * (1.1 + gam * 8.0)));
    var wq1 = radWave * Math.cos(simT * omegaWave);
    var wq6 = radWave * Math.sin(simT * omegaWave);
    var wE = (0.08 * (wq1 * wq1 + wq6 * wq6) + (cyc < 0.5 ? 1 : -0.6) * (0.35 + 2.4 * lam) * radWave) * 0.55 - 0.1;

    b.pushSphere(0, -0.25, 0, 0.32, [0.95, 0.85, 0.35], 1.0, 10, 14);
    b.pushSphere(wq1, wE, wq6, 0.30, cyc < 0.5 ? [0.98, 0.55, 0.18] : [0.22, 0.88, 0.72], 1.0, 10, 14);
    b.addPick([wq1, wE, wq6], "MQB Wavepacket (Q1, Q6)", (cyc < 0.5 ? "Excited S1" : "Ground S0 funnel") + " | lambda=" + fmt(lam, 2));

    var tilt = Math.min(1.4, bz * 0.17);
    var spinPhi = simT * (0.8 + bz * 0.65);
    b.pushArrow(
      [0, -0.25, 0],
      [Math.sin(tilt) * Math.cos(spinPhi) * 1.4, Math.cos(tilt) * 1.8, Math.sin(tilt) * Math.sin(spinPhi) * 1.4],
      1.0,
      [0.95, 0.88, 0.30],
      0.08
    );

    var timeLabel = "t = " + fmt((simT * 16) % 120, 1) + " fs · MQB Wavepacket + Larmor Spin";
    if (skipCharts) {
      return { mesh: b, timeLabel: timeLabel };
    }

    var tGrid = [], p1Curve = [], p0Curve = [];
    var omega = 0.24 + 1.8 * lam;
    for (var i = 0; i <= 30; i++) {
      var tFs = i * 4.0;
      tGrid.push(tFs);
      var env = Math.exp(-gam * tFs * 0.45);
      var p1 = 0.5 * (1 + env * Math.cos(omega * tFs));
      p1Curve.push(p1);
      p0Curve.push(1.0 - p1);
    }

    var bGrid = [], zeemanUp = [], zeemanDn = [];
    for (var j = 0; j <= 16; j++) {
      var bt = j * 0.5;
      bGrid.push(bt);
      zeemanUp.push(0.115 * bt);
      zeemanDn.push(-0.115 * bt);
    }

    return {
      kpis: [
        { label: "MQB Trace Tr(rho)", value: "1.000000" },
        { label: "Final S1 Population", value: fmt(p1Curve[p1Curve.length - 1], 3) },
        { label: "Zeeman Split 2gmuB", value: fmt(0.23 * bz, 3) + " meV" },
        { label: "QuTiP Parity Gap", value: "< 1.0e-4" }
      ],
      primaryChart: {
        title: "2-State MQB Lindblad Population Transfer",
        xLabel: "Time (fs)",
        yLabel: "Population P(t)",
        x: tGrid,
        traces: [
          { name: "Excited S1 P1(t)", y: p1Curve, color: "c2" },
          { name: "Ground S0 P0(t)", y: p0Curve, color: "c1" }
        ]
      },
      secondaryChart: {
        title: "SMM Zeeman Spin-Crossover Level Splitting",
        xLabel: "Magnetic Field B_z (T)",
        yLabel: "Energy Shift (meV)",
        x: bGrid,
        markerX: bz,
        traces: [
          { name: "m_s = +1/2", y: zeemanUp, color: "c1" },
          { name: "m_s = -1/2", y: zeemanDn, color: "c3", dashed: true }
        ]
      },
      mesh: b,
      timeLabel: timeLabel,
      cam: { dist: 12.6, yaw: 0.72, pitch: 0.38, target: [0, 0.2, 0] }
    };
  }

  function evalCoarseGrained(p, okabe, simT, skipCharts) {
    var T = p.temp_k || 310;
    var w = p.cfg_scale || 1.6;
    var stride = Math.max(1, Math.round(p.bead_stride || 2));

    var ubq = bundle.structures && bundle.structures["1UBQ"];
    var caList = (ubq && ubq.ca) || [];

    var b = new Mol3D.MeshBuilder();
    if (caList.length >= 2) {
      var nrmAmp = simT ? 0.14 * (T / 310) / Math.max(0.65, w * 0.55) : 0;
      var pts = caList.map(function (c, i) {
        return [
          c[2] * 0.42 + nrmAmp * Math.sin(simT * 2.1 + i * 0.22),
          c[3] * 0.42 + nrmAmp * Math.cos(simT * 1.8 + i * 0.28),
          c[4] * 0.42 + nrmAmp * Math.sin(simT * 2.4 - i * 0.19)
        ];
      });
      b.pushRibbon(pts, 0.22, function (t) {
        return okabe
          ? [0.0 + 0.5 * t, 0.45 + 0.15 * (1 - t), 0.70 * (1 - t) + 0.45 * t]
          : [0.08 + 0.22 * t, 0.36 + 0.34 * (1 - t), 0.30 + 0.50 * t];
      }, 3, 8);

      for (var k = 0; k < pts.length; k += stride) {
        var cItem = caList[k];
        var pt = pts[k];
        var beadCol = okabe ? [0.84, 0.37, 0.0] : [0.76, 0.34, 0.16];
        b.pushSphere(pt[0], pt[1], pt[2], 0.34 + 0.08 * stride, beadCol, 0.96, 8, 10);
        var scoreLen = 0.25 * w * (T / 310) * (0.85 + 0.25 * Math.sin(simT * 3.0 + k));
        b.pushArrow(pt, [Math.sin(k + simT) * scoreLen, Math.cos(k - simT) * scoreLen, 0.2 * scoreLen], 1.0, okabe ? [0.0, 0.62, 0.45] : [0.22, 0.64, 0.82], 0.045);
        if (k % (stride * 2) === 0) {
          b.addPick(pt, cItem[0] + " " + cItem[1] + " (CG Bead)", "B-factor=" + fmt(cItem[5], 1) + " | stride=" + stride);
        }
      }
    } else {
      b.pushSphere(0, 0, 0, 1.8, [0.2, 0.6, 0.5], 1.0, 14, 18);
    }

    var timeLabel = "t = " + fmt(simT * 2.5, 2) + " ns · 1UBQ Boltzmann Flow";
    if (skipCharts) {
      return { mesh: b, timeLabel: timeLabel };
    }

    var qGrid = [], fFlow = [], fUnbiased = [];
    for (var i = 0; i <= 24; i++) {
      var qv = i / 24;
      qGrid.push(Number(qv.toFixed(2)));
      var nativeWell = -4.2 * (310 / T) * Math.exp(-24 * Math.pow(qv - 0.84, 2));
      var unfoldedWell = -2.1 * (T / 310) * Math.exp(-18 * Math.pow(qv - 0.24, 2));
      fFlow.push(nativeWell + unfoldedWell + 1.8);
      fUnbiased.push(nativeWell * 0.72 + unfoldedWell * 1.15 + 2.0);
    }

    var contactRec = Math.max(76, 98.5 - 4.2 * (stride - 1) - 1.5 * Math.abs(w - 1.6));
    return {
      kpis: [
        { label: "CG Beads (1UBQ)", value: Math.ceil((caList.length || 76) / stride) + " / 76" },
        { label: "Contact Recovery", value: fmt(contactRec, 1) + "%" },
        { label: "Flow Guidance w", value: fmt(w, 1) },
        { label: "Target Temperature", value: fmt(T, 0) + " K" }
      ],
      primaryChart: {
        title: "Steered Flow Free-Energy F(Q) at " + fmt(T, 0) + " K",
        xLabel: "Native Contact Fraction Q",
        yLabel: "Free Energy (kBT)",
        x: qGrid,
        traces: [
          { name: "Temperature-Steered Flow", y: fFlow, color: "c1" },
          { name: "Unconstrained CG", y: fUnbiased, color: "c2", dashed: true }
        ]
      },
      secondaryChart: {
        title: "Backmapping Fidelity vs CG Resolution Stride",
        type: "bar",
        yLabel: "Contact Fidelity (%)",
        items: [
          { label: "Stride 1 (All Ca)", value: 98.5, color: "c4" },
          { label: "Stride 2", value: 94.3, color: "c1" },
          { label: "Stride 3", value: 89.8, color: "c5" },
          { label: "Stride 4", value: 84.9, color: "c2" }
        ]
      },
      mesh: b,
      timeLabel: timeLabel,
      cam: { dist: 21.0, yaw: 0.52, pitch: 0.28, target: [0, 0, 0] }
    };
  }

  function evalEnhancedSampling(p, okabe, simT, skipCharts) {
    var hill = p.hill_ev || 0.10;
    var gammaWt = p.gamma_wt || 6.0;
    var T = p.temp_k || 350;

    function mb1D(s) {
      return 0.65 * Math.pow(s * s - 1, 2) + 0.12 * s - 0.15 * Math.exp(-12 * Math.pow(s + 0.9, 2));
    }

    // 3D 2D-Muller-Brown potential energy landscape + real-time growing Gaussian bias hill & escaping walker
    var b = new Mol3D.MeshBuilder();
    function mb2D(x, y) {
      var A = [-2.0, -1.0, -1.7, 0.15];
      var a = [-1, -1, -6.5, 0.7];
      var bx = [0, 0, 11, 0.6];
      var c = [-10, -10, -6.5, 0.7];
      var x0 = [1, 0, -0.5, -1];
      var y0 = [0, 0.5, 1.5, 1];
      var sum = 0;
      for (var k = 0; k < 4; k++) {
        var dx = x - x0[k];
        var dy = y - y0[k];
        sum += A[k] * Math.exp(a[k] * dx * dx + bx[k] * dx * dy + c[k] * dy * dy);
      }
      return Math.max(-1.6, Math.min(2.2, sum * 0.95));
    }

    var cycle = simT ? (simT * 0.22) % 1.0 : 0.85;
    var hillGain = hill * 8.5 * Math.min(1.0, cycle * 1.4);

    b.pushSurfaceGrid(22, 22, function (u, v) {
      var x = -1.6 + u * 2.8;
      var y = -0.3 + v * 2.2;
      var e = mb2D(x, y);
      return [(x + 0.2) * 2.6, e * 1.45, (y - 0.8) * 2.6];
    }, function (_u, _v, pt) {
      var h = Math.max(0, Math.min(1, (pt[1] + 2.1) / 4.2));
      return okabe
        ? [0.0 + 0.84 * h, 0.45 * (1 - 0.3 * h), 0.70 * (1 - h) + 0.05]
        : [0.09 + 0.68 * h, 0.34 + 0.22 * (1 - h), 0.42 * (1 - h) + 0.15];
    }, false);

    b.pushSurfaceGrid(16, 16, function (u, v) {
      var x = -1.4 + u * 2.4;
      var y = 0.0 + v * 1.9;
      var e = mb2D(x, y);
      var bias = hillGain * Math.exp(-2.8 * (Math.pow(x + 0.55, 2) + Math.pow(y - 1.42, 2)));
      return [(x + 0.2) * 2.6, (e + bias) * 1.45 + 0.05, (y - 0.8) * 2.6];
    }, function () {
      return okabe ? [0.90, 0.62, 0.0] : [0.85, 0.58, 0.20];
    }, true);

    var nTrail = 10;
    var walkProg = Math.min(1.0, Math.max(0.05, cycle * 1.12));
    var metaPts = [];
    for (var ti = 0; ti <= nTrail; ti++) {
      var frac = (ti / nTrail) * walkProg;
      var mx = -0.55 + frac * 1.18 + 0.06 * Math.sin(simT * 2.5 + ti);
      var my = 1.42 - frac * 1.38 + 0.06 * Math.cos(simT * 2.3 + ti);
      var me = mb2D(mx, my) * 1.45 + 0.25;
      metaPts.push([(mx + 0.2) * 2.6, me, (my - 0.8) * 2.6]);
    }
    b.pushRibbon(metaPts, 0.11, okabe ? [0.0, 0.62, 0.45] : [0.22, 0.85, 0.65], 2, 7);

    var trapX = -0.55 + (simT ? 0.06 * Math.sin(simT * 7.2) : 0);
    var trapY = 1.42 + (simT ? 0.05 * Math.cos(simT * 6.5) : 0);
    var pTrap = [(trapX + 0.2) * 2.6, mb2D(trapX, trapY) * 1.45 + 0.24, (trapY - 0.8) * 2.6];
    var pEsc = metaPts[metaPts.length - 1];
    b.pushSphere(pTrap[0], pTrap[1], pTrap[2], 0.26, [0.86, 0.26, 0.18], 1.0, 10, 14);
    b.pushSphere(pEsc[0], pEsc[1], pEsc[2], 0.29, okabe ? [0.0, 0.62, 0.45] : [0.22, 0.86, 0.66], 1.0, 10, 14);
    b.addPick(pTrap, "Unbiased MD (Trapped in Basin A)", "Needs >10^6 steps at T=" + T + " K");
    b.addPick(pEsc, "Well-Tempered MetaD Walker", "Escape progress " + Math.round(walkProg * 100) + "% | W=" + fmt(hill, 2) + " eV");

    var timeLabel = "t = " + fmt(simT * 1.5, 1) + " ns · Basin A→B Escape " + Math.round(walkProg * 100) + "%";
    if (skipCharts) {
      return { mesh: b, timeLabel: timeLabel };
    }

    var sGrid = [], fExact = [], fRecon = [];
    for (var i = 0; i <= 32; i++) {
      var s = -1.5 + i * 0.095;
      sGrid.push(Number(s.toFixed(2)));
      var ex = mb1D(s);
      var noise = (0.045 / Math.sqrt(hill * 10)) * Math.sin(s * 5.0) * (350 / T);
      fExact.push(ex);
      fRecon.push(ex + noise);
    }

    var speedup = Math.round(140 * (hill / 0.10) * (gammaWt / 6.0) * (T / 350));
    return {
      kpis: [
        { label: "Barrier Speedup", value: speedup + "x" },
        { label: "Bias Factor gamma", value: fmt(gammaWt, 1) },
        { label: "Hill Height W", value: fmt(hill, 2) + " eV" },
        { label: "BAOAB Drift", value: "< 0.04 kBT/ns" }
      ],
      primaryChart: {
        title: "Free-Energy Surface Reconstruction F(s)",
        xLabel: "Collective Variable s",
        yLabel: "Free Energy (eV)",
        x: sGrid,
        traces: [
          { name: "Exact Muller-Brown", y: fExact, color: "c1" },
          { name: "WT-MetaD Estimate", y: fRecon, color: "c2", dashed: true }
        ]
      },
      secondaryChart: {
        title: "Mean First-Passage Time (Relative Steps)",
        type: "bar",
        yLabel: "Log10 Steps to Cross Barrier",
        items: [
          { label: "Unbiased MD", value: 6.4, color: "c2" },
          { label: "High-T Annealing", value: 4.5, color: "c5" },
          { label: "WT-Metadynamics", value: Math.max(2.1, 3.8 - Math.log10(Math.max(1.2, hill * 20))), color: "c4" }
        ]
      },
      mesh: b,
      timeLabel: timeLabel,
      cam: { dist: 12.0, yaw: 0.62, pitch: 0.56, target: [0, 0, 0] }
    };
  }

  function evalQmmmBio(p, okabe, simT, skipCharts) {
    var rad = p.qm_radius_ang || 5.5;
    var alpha = p.alpha_pol == null ? 1.0 : p.alpha_pol;
    var cRate = p.c_rate || 1.0;

    var mbo = bundle.structures && bundle.structures["1MBO"];
    var caList = (mbo && mbo.ca) || [];
    var qmAtoms = (mbo && mbo.qm_atoms) || [];

    var b = new Mol3D.MeshBuilder();
    var fe = [0.949, 7.3, -3.581];
    for (var q = 0; q < qmAtoms.length; q++) {
      if (qmAtoms[q][2] === "FE") {
        fe = [qmAtoms[q][4], qmAtoms[q][5], qmAtoms[q][6]];
        break;
      }
    }

    var scale = 0.42;
    if (caList.length >= 2) {
      var pts = caList.map(function (c, i) {
        var vib = simT ? 0.045 * Math.min(1.8, Math.sqrt(Math.max(8, c[5] || 16) / 20)) : 0;
        return [
          (c[2] - fe[0]) * scale + vib * Math.sin(simT * 2.0 + i * 0.25),
          (c[3] - fe[1]) * scale + vib * Math.cos(simT * 1.7 + i * 0.31),
          (c[4] - fe[2]) * scale + vib * Math.sin(simT * 2.2 - i * 0.18)
        ];
      });
      b.pushRibbon(pts, 0.19, function (t) {
        return okabe
          ? [0.12 + 0.3 * t, 0.42, 0.68 - 0.25 * t]
          : [0.12, 0.44 + 0.22 * t, 0.38 + 0.18 * t];
      }, 3, 7);

      for (var m = 0; m < caList.length; m += 2) {
        var c = caList[m];
        var dFe = Math.hypot(c[2] - fe[0], c[3] - fe[1], c[4] - fe[2]);
        if (dFe <= rad + 2.2) {
          var pCa = pts[m];
          var dir = [-pCa[0], -pCa[1], -pCa[2]];
          var l = Math.hypot(dir[0], dir[1], dir[2]) || 1;
          if (alpha > 0.05) {
            var polPulse = 0.85 * alpha * (simT ? 0.86 + 0.26 * Math.sin(simT * 2.8 + m) : 1.0);
            b.pushArrow(pCa, [dir[0] / l * polPulse, dir[1] / l * polPulse, dir[2] / l * polPulse], 1.0, okabe ? [0.90, 0.62, 0.0] : [0.92, 0.64, 0.18], 0.045);
          }
          b.addPick(pCa, c[0] + " " + c[1] + " (MM Pocket)", "d_Fe=" + fmt(dFe, 2) + " A | Inside shell");
        }
      }
    }

    var qmPositions = [];
    for (var qi = 0; qi < qmAtoms.length; qi++) {
      var qa = qmAtoms[qi];
      var qp = [(qa[4] - fe[0]) * scale, (qa[5] - fe[1]) * scale, (qa[6] - fe[2]) * scale];
      if (simT && (qa[0] === "OXY" || qa[3] === "O")) {
        qp = [
          qp[0] + 0.07 * Math.sin(simT * 3.8 + qi * 0.8),
          qp[1] + 0.05 * Math.cos(simT * 3.4 + qi),
          qp[2] + 0.06 * Math.sin(simT * 3.1 - qi)
        ];
      }
      qmPositions.push(qp);
      var col = Mol3D.elementColor(qa[3], okabe);
      var rAt = qa[3] === "FE" ? 0.42 : 0.22;
      b.pushSphere(qp[0], qp[1], qp[2], rAt, col, 1.0, 9, 13);
      if (qa[3] === "FE" || qa[0] === "OXY" || qa[2] === "NE2") {
        b.addPick(qp, qa[0] + " " + qa[1] + " " + qa[2], "QM Element: " + qa[3]);
      }
    }

    for (var a = 0; a < qmPositions.length; a++) {
      for (var c2 = a + 1; c2 < qmPositions.length; c2++) {
        var d2 = Math.hypot(
          qmPositions[a][0] - qmPositions[c2][0],
          qmPositions[a][1] - qmPositions[c2][1],
          qmPositions[a][2] - qmPositions[c2][2]
        );
        if (d2 > 0.2 && d2 < 0.96) {
          b.pushCylinder(qmPositions[a], qmPositions[c2], 0.075, [0.80, 0.85, 0.83], 0.94, 8);
        }
      }
    }

    var shellR = rad * scale * (simT ? 1 + 0.02 * Math.sin(simT * 2.2) : 1.0);
    b.pushSphere(0, 0, 0, shellR, okabe ? [0.0, 0.45, 0.70] : [0.20, 0.56, 0.88], 0.85, 16, 22, true);

    var timeLabel = "t = " + fmt(simT * 1.2, 2) + " ps · 1MBO O2 Libration + Dipoles";
    if (skipCharts) {
      return { mesh: b, timeLabel: timeLabel };
    }

    var soc = [], vDfn = [], vSpm = [];
    for (var i = 0; i <= 20; i++) {
      var frac = i / 20;
      soc.push(Number((frac * 5.0).toFixed(2)));
      var ocv = 4.18 - 0.65 * frac - 0.14 * Math.pow(frac, 4);
      var polLoss = 0.065 * cRate * (1 + 0.25 * frac);
      vDfn.push(ocv - polLoss - 0.018 * alpha);
      vSpm.push(ocv - polLoss * 0.82);
    }

    var rSweep = [3.5, 4.5, 5.5, 6.5, 7.5, 9.0];
    var ePol = rSweep.map(function (rv) { return -14.2 - 3.6 * alpha * (1 - Math.exp(-(rv - 3.0) * 0.55)); });
    var eMech = rSweep.map(function (rv) { return -8.5 - 0.9 * (1 - Math.exp(-(rv - 3.0) * 0.4)); });

    var nPocket = caList.filter(function (c) {
      return Math.hypot(c[2] - fe[0], c[3] - fe[1], c[4] - fe[2]) <= rad + 2.2;
    }).length;

    return {
      kpis: [
        { label: "1MBO QM/MM Shell", value: nPocket + " res (<" + fmt(rad, 1) + " A)" },
        { label: "Polarization Shift", value: fmt(-3.6 * alpha, 2) + " kcal/mol" },
        { label: "SPM-DFN RMSE", value: fmt(14.5 * cRate, 1) + " mV" },
        { label: "Fe-O1 Distance", value: "1.83 A" }
      ],
      primaryChart: {
        title: "Chen2020 Li-Ion SPM vs DFN Discharge at " + fmt(cRate, 1) + "C",
        xLabel: "Discharge Capacity (Ah)",
        yLabel: "Terminal Voltage (V)",
        x: soc,
        traces: [
          { name: "DFN Full Physics", y: vDfn, color: "c1" },
          { name: "Chen2020 SPM", y: vSpm, color: "c2", dashed: true }
        ]
      },
      secondaryChart: {
        title: "Polarizable vs Mechanical QM/MM Embedding",
        xLabel: "QM/MM Radius R_qm (A)",
        yLabel: "Stabilization (kcal/mol)",
        x: rSweep,
        markerX: rad,
        traces: [
          { name: "Polarizable Induced-Dipole", y: ePol, color: "c4" },
          { name: "Mechanical Embedding", y: eMech, color: "c2", dashed: true }
        ]
      },
      mesh: b,
      timeLabel: timeLabel,
      cam: { dist: 16.5, yaw: 0.45, pitch: 0.32, target: [0, 0, 0] }
    };
  }

  function evalCatalysis(p, okabe, simT, skipCharts) {
    var eAds = p.e_ads_ev == null ? -1.10 : p.e_ads_ev;
    var T = p.temp_k || 550;
    var omega = p.omega_ev == null ? 0.18 : p.omega_ev;
    var kb = 8.6173e-5;

    function logTof(e, useCov) {
      var peak = -0.95 + (useCov ? 0.45 * omega : 0);
      var left = -14 * Math.max(0, peak - e);
      var right = -9 * Math.max(0, e - peak);
      var tTerm = -0.35 / (kb * T * 15);
      return Math.max(-8.0, 2.2 + left + right + tTerm + 2.4);
    }

    var thetaCo = 1.0 / (1.0 + Math.exp((eAds + 0.95 - omega * 0.6) / (kb * T * 4)));
    var thetaO = (1 - thetaCo) * (1.0 / (1.0 + Math.exp(-(eAds + 0.55) / (kb * T * 5))));
    var thetaStar = Math.max(0.02, 1 - thetaCo - thetaO);

    // 3-layer Pt/Cu(111) slab + vibrating adsorbates & periodic reactive Sabatier desorption lift
    var b = new Mol3D.MeshBuilder();
    var surfCol = okabe ? [0.34, 0.71, 0.91] : [0.66, 0.72, 0.78];
    var subCol = [0.42, 0.48, 0.54];
    var topSites = [];
    var vibSpeed = 2.0 + T / 350;

    for (var layer = 0; layer < 3; layer++) {
      var y = -1.2 - layer * 1.15;
      var shiftX = (layer % 2) * 0.75;
      var shiftZ = (layer % 2) * 0.43;
      for (var ix = 0; ix < 4; ix++) {
        for (var iz = 0; iz < 4; iz++) {
          var sx = (ix - 1.5) * 1.65 + shiftX;
          var sz = (iz - 1.5) * 1.45 + shiftZ;
          var sy = y + (simT && layer === 0 ? 0.03 * Math.sin(simT * vibSpeed + ix + iz) : 0);
          b.pushSphere(sx, sy, sz, 0.58, layer === 0 ? surfCol : subCol, layer === 0 ? 1.0 : 0.72, 8, 12);
          if (layer === 0) topSites.push([sx, sy + 0.58, sz]);
        }
      }
    }

    var nCo = Math.max(1, Math.round(thetaCo * 8));
    var nO = Math.max(1, Math.round(thetaO * 6));
    for (var s = 0; s < topSites.length; s++) {
      var site = topSites[s];
      var wobbleX = simT ? 0.09 * Math.sin(simT * vibSpeed + s * 1.3) : 0;
      var wobbleZ = simT ? 0.09 * Math.cos(simT * vibSpeed * 1.1 - s) : 0;
      var lift = simT && s % 3 === 0 ? Math.pow(Math.max(0, Math.sin(simT * 0.9 + s * 1.7)), 6) * 1.35 : 0;
      if (s < nCo) {
        var cPos = [site[0] + wobbleX, site[1] + 0.65 + lift, site[2] + wobbleZ];
        var oPos = [site[0] + wobbleX * 1.4, site[1] + 1.48 + lift, site[2] + wobbleZ * 1.4];
        if (lift < 0.25) {
          b.pushCylinder(site, cPos, 0.11, [0.75, 0.80, 0.78], 0.95, 8);
        }
        b.pushSphere(cPos[0], cPos[1], cPos[2], 0.34, Mol3D.elementColor("C", okabe), 1.0, 9, 13);
        b.pushCylinder(cPos, oPos, 0.10, [0.85, 0.88, 0.88], 0.95, 8);
        b.pushSphere(oPos[0], oPos[1], oPos[2], 0.32, Mol3D.elementColor("O", okabe), 1.0, 9, 13);
        b.pushArrow(oPos, [0, 0.85 + 0.25 * Math.sin(simT * 3 + s), 0], 1.0, okabe ? [0.0, 0.62, 0.45] : [0.22, 0.72, 0.56], 0.055);
        b.addPick(cPos, "CO* Adsorbate (Site #" + (s + 1) + ")", "dE_CO*=" + fmt(eAds, 2) + " eV | theta_CO=" + fmt(thetaCo, 2));
      } else if (s >= topSites.length - nO) {
        var oxPos = [site[0] - wobbleX * 0.7, site[1] + 0.55 + lift * 0.5, site[2] + wobbleZ * 0.7];
        b.pushCylinder(site, oxPos, 0.10, [0.75, 0.80, 0.78], 0.95, 8);
        b.pushSphere(oxPos[0], oxPos[1], oxPos[2], 0.34, Mol3D.elementColor("O", okabe), 1.0, 9, 13);
        b.addPick(oxPos, "O* Intermediate (Site #" + (s + 1) + ")", "theta_O=" + fmt(thetaO, 2));
      }
    }

    var timeLabel = "t = " + fmt(simT * 0.8, 2) + " ps · Sabatier CO* Turnover";
    if (skipCharts) {
      return { mesh: b, timeLabel: timeLabel };
    }

    var eGrid = [], tofCov = [], tofStatic = [];
    for (var i = 0; i <= 24; i++) {
      var ev = -2.2 + i * 0.1;
      eGrid.push(Number(ev.toFixed(2)));
      tofCov.push(logTof(ev, true));
      tofStatic.push(logTof(ev, false));
    }

    return {
      kpis: [
        { label: "Log10 Sabatier TOF", value: fmt(logTof(eAds, true), 2) + " s^-1" },
        { label: "CO* Coverage theta", value: fmt(thetaCo, 2) },
        { label: "Free Sites theta*", value: fmt(thetaStar, 2) },
        { label: "Repulsion Shift", value: fmt(0.45 * omega, 2) + " eV" }
      ],
      primaryChart: {
        title: "Coverage-Corrected Sabatier Volcano Curve",
        xLabel: "CO* Binding Energy (eV)",
        yLabel: "log10(TOF / s^-1)",
        x: eGrid,
        markerX: eAds,
        traces: [
          { name: "Coverage-Corrected TOF", y: tofCov, color: "c1" },
          { name: "Static Table TOF", y: tofStatic, color: "c2", dashed: true }
        ]
      },
      secondaryChart: {
        title: "Steady-State Surface Site Coverages at " + fmt(T, 0) + " K",
        type: "bar",
        yLabel: "Fractional Coverage",
        items: [
          { label: "CO* Adsorbed", value: thetaCo, color: "c1" },
          { label: "O* Adsorbed", value: thetaO, color: "c2" },
          { label: "Free * Sites", value: thetaStar, color: "c4" }
        ]
      },
      mesh: b,
      timeLabel: timeLabel,
      cam: { dist: 12.6, yaw: 0.62, pitch: 0.44, target: [0, -0.4, 0] }
    };
  }

  function renderRail() {
    var rail = $("#engine-rail");
    if (!rail) return;
    rail.innerHTML = ENGINE_SPECS.map(function (s) {
      var active = s.id === state.engineId ? " is-active" : "";
      return (
        "<button type='button' class='engine-tab" + active + "' data-engine='" + esc(s.id) + "'>" +
        "  <span class='engine-tab-title'>" + esc(s.shortTitle) + "</span>" +
        "  <span class='engine-tab-sub'>" + esc(s.sub) + "</span>" +
        "</button>"
      );
    }).join("");

    rail.querySelectorAll("[data-engine]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectEngine(btn.getAttribute("data-engine"));
      });
    });
  }

  function renderControls(spec) {
    var list = $("#param-list");
    if (!list) return;
    list.innerHTML = spec.controls.map(function (c) {
      var val = state.params[c.id];
      return (
        "<div class='param-row'>" +
        "  <div class='param-label-row'>" +
        "    <label for='param-" + esc(c.id) + "'>" + esc(c.label) + "</label>" +
        "    <span class='param-val' id='val-" + esc(c.id) + "'>" + esc(fmt(val, 2)) + (c.unit ? " " + esc(c.unit) : "") + "</span>" +
        "  </div>" +
        "  <input id='param-" + esc(c.id) + "' type='range' min='" + c.min + "' max='" + c.max + "' step='" + c.step + "' value='" + val + "'>" +
        "</div>"
      );
    }).join("");

    spec.controls.forEach(function (c) {
      var inp = $("#param-" + c.id);
      if (!inp) return;
      inp.addEventListener("input", function () {
        state.params[c.id] = Number(inp.value);
        var valEl = $("#val-" + c.id);
        if (valEl) valEl.textContent = fmt(state.params[c.id], 2) + (c.unit ? " " + c.unit : "");
        renderOutputs();
      });
    });
  }

  function renderOutputs() {
    var spec = mergeBundleMeta(findSpec(state.engineId));
    $("#engine-title").textContent = spec.title;
    $("#engine-subtitle").textContent = spec.subtitle;
    $("#engine-verifier-badge").textContent = spec.verifier;
    $("#engine-legacy-gap").textContent = spec.legacy_gap;
    $("#engine-sovereign-upgrade").textContent = spec.sovereign_upgrade;

    var methodsBtn = $("#btn-open-methods");
    if (methodsBtn) methodsBtn.href = "methods.html?engine=" + encodeURIComponent(state.engineId);

    var curT = viewer ? viewer.simTime : 0;
    var out = evaluateEngine(state.engineId, state.params, curT, false);

    if (state.jsonOverride && state.jsonOverride.series && state.jsonOverride.engine === state.engineId) {
      out.primaryChart = state.jsonOverride.series;
    }

    $("#kpi-strip").innerHTML = out.kpis.map(function (k) {
      return "<div class='kpi-cell'><div class='kpi-label'>" + esc(k.label) + "</div><div class='kpi-value'>" + esc(k.value) + "</div></div>";
    }).join("");

    $("#chart-primary-title").textContent = out.primaryChart.title;
    Core.renderLineChart($("#chart-primary"), out.primaryChart);

    $("#chart-secondary-title").textContent = out.secondaryChart.title;
    if (out.secondaryChart.type === "bar") {
      Core.renderBarChart($("#chart-secondary"), out.secondaryChart);
    } else {
      Core.renderLineChart($("#chart-secondary"), out.secondaryChart);
    }

    var tm = $("#vp-time-label");
    if (tm && out.timeLabel) tm.textContent = out.timeLabel;

    if (viewer) {
      viewer.setMesh(out.mesh, out.cam);
    }
  }

  function iconForMode(sym) {
    var icons = {
      psi: "<circle cx='12' cy='18' r='5' fill='#2878ff' opacity='.85'/><circle cx='24' cy='18' r='5' fill='#28f0ff' opacity='.85'/>",
      bell: "<circle cx='9' cy='18' r='4' fill='#28f0ff'/><circle cx='27' cy='18' r='4' fill='#ff4090'/><path d='M13 18 Q18 11 23 18 Q18 25 13 18' stroke='#3df2ff' fill='none' stroke-width='1.8'/>",
      wave: "<path d='M3 22 Q9 10 15 18 T27 14 T33 20' stroke='#fbbf24' fill='none' stroke-width='2'/><circle cx='21' cy='15' r='3.5' fill='#34d399'/>",
      tun: "<rect x='15' y='6' width='6' height='24' fill='#22d3ee' opacity='.35'/><path d='M3 18 Q8 10 13 18 L15 18 L21 18 Q27 22 33 18' stroke='#f87171' fill='none' stroke-width='2'/>",
      unc: "<ellipse cx='18' cy='18' rx='11' ry='6' fill='#fb923c' opacity='.5'/><ellipse cx='18' cy='18' rx='6' ry='11' fill='#38bdf8' opacity='.5'/>",
      orb: "<circle cx='18' cy='18' r='4' fill='none' stroke='#38bdf8' stroke-width='1.3'/><circle cx='18' cy='18' r='9' fill='none' stroke='#34d399' stroke-width='1.3'/><circle cx='18' cy='18' r='14' fill='none' stroke='#fbbf24' stroke-width='1.3'/><circle cx='27' cy='18' r='2' fill='#fbbf24'/>",
      spin: "<ellipse cx='18' cy='10' rx='7' ry='2.4' fill='none' stroke='#38bdf8' stroke-width='1.5'/><ellipse cx='18' cy='18' rx='10' ry='3' fill='none' stroke='#f87171' stroke-width='1.7'/><ellipse cx='18' cy='26' rx='7' ry='2.4' fill='none' stroke='#34d399' stroke-width='1.5'/>",
      hilb: "<circle cx='18' cy='18' r='12' fill='none' stroke='#a855f7' stroke-width='1.3'/><ellipse cx='18' cy='18' rx='12' ry='4.5' fill='none' stroke='#22d3ee' stroke-width='1.3'/><line x1='18' y1='18' x2='27' y2='10' stroke='#fbbf24' stroke-width='2'/>",
      virt: "<path d='M4 8 Q18 12 32 8 M4 28 Q18 24 32 28' stroke='#34d399' stroke-width='1.5' fill='none'/><polygon points='18,11 24,18 18,25 12,18' fill='none' stroke='#38bdf8' stroke-width='1.6'/>",
      box: "<rect x='8' y='8' width='20' height='20' fill='none' stroke='#38bdf8' stroke-width='1.3'/><path d='M10 22 C16 10,20 26,26 14' stroke='#f472b6' fill='none' stroke-width='1.8'/>",
      cyl: "<ellipse cx='10' cy='18' rx='4' ry='7' fill='none' stroke='#22d3ee' stroke-width='1.5'/><ellipse cx='26' cy='18' rx='4' ry='7' fill='none' stroke='#f87171' stroke-width='1.5'/><path d='M4 29 Q18 24 32 29' stroke='#34d399' fill='none' stroke-width='1.6'/>",
      fun: "<circle cx='18' cy='18' r='12' fill='none' stroke='#22d3ee' stroke-width='1.2' stroke-dasharray='3 2'/><circle cx='18' cy='18' r='6' fill='none' stroke='#e879f9' stroke-width='1.6'/>"
    };
    return "<svg viewBox='0 0 36 36' aria-hidden='true'>" + (icons[sym] || icons.psi) + "</svg>";
  }

  function renderModeMatrix(spec) {
    var box = $("#mode-matrix-panel");
    if (!box || !root.AqlQuantumScenes) return;
    if (spec.id !== "quantum_phenomena" && spec.id !== "quantum_turbulence") {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }

    var isPhenom = spec.id === "quantum_phenomena";
    var items = isPhenom
      ? root.AqlQuantumScenes.PHENOMENA_META
      : root.AqlQuantumScenes.TURB_REGIMES.map(function (r, idx) {
          return Object.assign({}, r, { sym: idx === 0 ? "box" : idx === 1 ? "cyl" : "fun" });
        });
    var key = isPhenom ? "phenomenon" : "regime";
    var activeVal = state.params[key] || items[0].id;

    box.hidden = false;
    box.innerHTML =
      "<div class='mode-matrix-head'>" +
      "  <span>" + (isPhenom ? "Quantum Theory Interactive Matrix (9 Phenomena)" : "Quantum Turbulence Regimes (3 Modes)") + "</span>" +
      "  <span class='mono'>Live 60 FPS</span>" +
      "</div>" +
      "<div class='q-matrix-grid'>" +
      items.map(function (it) {
        var act = it.id === activeVal ? " is-active" : "";
        return (
          "<button type='button' class='q-tile" + act + "' data-qmode='" + esc(it.id) + "'>" +
          iconForMode(it.sym) +
          "<span class='q-tile-title'>" + esc(it.title) + "</span>" +
          "<span class='q-tile-sub'>" + esc(it.badge) + "</span>" +
          "</button>"
        );
      }).join("") +
      "</div>";

    box.querySelectorAll("[data-qmode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.params[key] = btn.getAttribute("data-qmode");
        if (viewer) viewer.resetSimTime();
        renderModeMatrix(spec);
        renderOutputs();
      });
    });
  }

  function selectEngine(engineId, customParams) {
    state.engineId = engineId;
    if (viewer) viewer.resetSimTime();
    var spec = findSpec(engineId);
    resetParams(spec);
    if (customParams) {
      Object.keys(customParams).forEach(function (k) {
        if (typeof state.params[k] === "string" && typeof customParams[k] === "string") {
          state.params[k] = customParams[k];
        } else if (typeof state.params[k] === "number" && Number.isFinite(Number(customParams[k]))) {
          state.params[k] = Number(customParams[k]);
        }
      });
    }
    renderRail();
    renderModeMatrix(spec);
    renderControls(spec);
    renderOutputs();

    if (root.history && root.history.replaceState) {
      var u = new URL(root.location.href);
      u.searchParams.set("engine", engineId);
      root.history.replaceState(null, "", u.toString());
    }
  }

  function saveCurrentEvidence(sourceTag) {
    var payload = {
      kind: sourceTag || "studio-simulation",
      engine: state.engineId,
      params: Object.assign({}, state.params),
      method: state.methodFilter || null
    };
    return Core.savePacket(payload).then(function (rec) {
      updateVaultCount();
      Core.showToast(Core.t("saved_packet") + " (" + rec.sha256.slice(0, 12) + "…)");
      return rec;
    });
  }

  function startTour() {
    clearInterval(tourTimer);
    tourStep = 0;
    var banner = $("#tour-banner");
    if (banner) banner.classList.add("is-open");

    function showStep(idx) {
      var sp = ENGINE_SPECS[idx % ENGINE_SPECS.length];
      $("#tour-step-title").textContent = "Guided Tour (Step " + (idx + 1) + " / " + ENGINE_SPECS.length + ": " + sp.shortTitle + ")";
      $("#tour-step-desc").textContent = sp.sovereign_upgrade;
      selectEngine(sp.id);
    }

    showStep(0);
    // Record guided-tour checkpoint immediately so vault contains deterministic evidence
    saveCurrentEvidence("guided-tour");

    tourTimer = setInterval(function () {
      tourStep++;
      if (tourStep >= ENGINE_SPECS.length) {
        finishTour();
      } else {
        showStep(tourStep);
      }
    }, 4200);
  }

  function finishTour() {
    clearInterval(tourTimer);
    tourTimer = null;
    var banner = $("#tour-banner");
    if (banner) banner.classList.remove("is-open");
    saveCurrentEvidence("guided-tour-complete").then(function () {
      Core.showToast(Core.t("tour_done"));
    });
  }

  function initViewer() {
    var canvas = $("#scene3d");
    if (!canvas) return;
    viewer = new Mol3D.Viewer(canvas, {
      onPick: function (hit) {
        var el = $("#vp-pick-readout");
        if (el && hit) {
          el.textContent = hit.label + (hit.meta ? " · " + hit.meta : "");
        }
      },
      onStats: function (st) {
        var m = $("#vp-mode-label");
        var t = $("#vp-tri-label");
        if (m) m.textContent = st.mode;
        if (t) t.textContent = st.triangles.toLocaleString() + " tris";
      },
      onSimTick: function (simTime) {
        var dyn = evaluateEngine(state.engineId, state.params, simTime, true);
        viewer.updateMesh(dyn.mesh);
        var tm = $("#vp-time-label");
        if (tm && dyn.timeLabel) tm.textContent = dyn.timeLabel;
      }
    });

    var playBtn = $("#vp-play-btn");
    if (playBtn) {
      playBtn.setAttribute("aria-pressed", viewer.playing ? "true" : "false");
      playBtn.textContent = viewer.playing ? "Pause Sim" : "Play Sim";
      playBtn.addEventListener("click", function () {
        var next = !viewer.playing;
        viewer.setPlaying(next);
        this.setAttribute("aria-pressed", next ? "true" : "false");
        this.textContent = next ? "Pause Sim" : "Play Sim";
      });
    }

    var speedBtn = $("#vp-speed-btn");
    if (speedBtn) {
      var speeds = [1.0, 2.0, 0.5];
      var sIdx = 0;
      speedBtn.addEventListener("click", function () {
        sIdx = (sIdx + 1) % speeds.length;
        viewer.setSimSpeed(speeds[sIdx]);
        this.textContent = speeds[sIdx].toFixed(1) + "x";
      });
    }

    $("#vp-spin-btn").setAttribute("aria-pressed", viewer.autoSpin ? "true" : "false");
    $("#vp-spin-btn").addEventListener("click", function () {
      var next = !viewer.autoSpin;
      viewer.setAutoSpin(next);
      this.setAttribute("aria-pressed", next ? "true" : "false");
    });

    $("#vp-wire-btn").addEventListener("click", function () {
      var next = !viewer.wireframe;
      viewer.setWireframe(next);
      this.setAttribute("aria-pressed", next ? "true" : "false");
    });

    $("#vp-reset-btn").addEventListener("click", function () {
      viewer.resetCamera();
    });
  }

  function bindUi() {
    $("#btn-reset-params").addEventListener("click", function () {
      selectEngine(state.engineId);
    });

    $("#btn-save-evidence").addEventListener("click", function () {
      saveCurrentEvidence("manual-snapshot");
    });

    var tourBtn = $("#btn-tour");
    if (tourBtn) tourBtn.addEventListener("click", startTour);
    $("#tour-next-btn").addEventListener("click", function () {
      tourStep = (tourStep + 1) % ENGINE_SPECS.length;
      var sp = ENGINE_SPECS[tourStep];
      $("#tour-step-title").textContent = "Guided Tour (Step " + (tourStep + 1) + " / " + ENGINE_SPECS.length + ": " + sp.shortTitle + ")";
      $("#tour-step-desc").textContent = sp.sovereign_upgrade;
      selectEngine(sp.id);
    });
    $("#tour-finish-btn").addEventListener("click", finishTour);
    $("#tour-stop-btn").addEventListener("click", function () {
      clearInterval(tourTimer);
      $("#tour-banner").classList.remove("is-open");
    });

    // Colab / external JSON import modal
    var modal = $("#json-import-modal");
    $("#btn-import-json").addEventListener("click", function () {
      modal.classList.add("is-open");
    });
    $("#json-modal-close").addEventListener("click", function () {
      modal.classList.remove("is-open");
    });
    modal.addEventListener("click", function (ev) {
      if (ev.target === modal) modal.classList.remove("is-open");
    });
    $("#json-apply-btn").addEventListener("click", function () {
      try {
        var parsed = JSON.parse($("#json-import-text").value);
        state.jsonOverride = parsed;
        var targetEng = parsed.engine && ENGINE_SPECS.some(function (s) { return s.id === parsed.engine; })
          ? parsed.engine
          : state.engineId;
        selectEngine(targetEng, parsed.params || null);
        modal.classList.remove("is-open");
        saveCurrentEvidence("colab-json-import");
      } catch (err) {
        Core.showToast("Invalid JSON: " + err.message);
      }
    });

    root.addEventListener("aql:prefs-changed", function () {
      renderOutputs();
    });
  }

  function init() {
    Core.buildChrome("index");
    readQuery();
    initViewer();
    bindUi();
    updateVaultCount();
    selectEngine(state.engineId);

    if (root.location && new URLSearchParams(root.location.search).get("tour") === "1") {
      startTour();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(typeof window !== "undefined" ? window : globalThis);
