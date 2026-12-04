/* Atomistic Quantum Lab — Dedicated 3D Quantum Theory & Turbulence Showcase */
(function (root) {
  "use strict";

  var HBAR2_OVER_2ME = 3.80998212;
  var fmt = function (n, d) { return Number(n || 0).toFixed(d == null ? 3 : d); };
  function clamp01(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }

  function lerp3(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function multiStop(stops, u) {
    var t = clamp01(u) * (stops.length - 1);
    var idx = Math.min(stops.length - 2, Math.floor(t));
    return lerp3(stops[idx], stops[idx + 1], t - idx);
  }

  function spectralCol(u, okabe) {
    if (okabe) {
      return multiStop([[0.22, 0.28, 0.78], [0.02, 0.45, 0.72], [0.34, 0.72, 0.92], [0.02, 0.64, 0.48], [0.92, 0.64, 0.05], [0.85, 0.36, 0.04]], u);
    }
    return multiStop([[0.42, 0.16, 0.98], [0.12, 0.46, 1.00], [0.08, 0.92, 0.98], [0.20, 0.96, 0.44], [1.00, 0.92, 0.18], [1.00, 0.52, 0.12], [1.00, 0.18, 0.30]], u);
  }

  function plasmaCol(u, okabe) {
    if (okabe) {
      return multiStop([[0.10, 0.24, 0.64], [0.05, 0.58, 0.78], [0.80, 0.48, 0.66], [0.92, 0.62, 0.08], [0.34, 0.80, 0.95]], u);
    }
    return multiStop([[0.16, 0.14, 0.86], [0.58, 0.18, 0.98], [0.98, 0.18, 0.76], [1.00, 0.46, 0.58], [0.22, 0.88, 1.00]], u);
  }

  function becCol(u, okabe) {
    if (okabe) {
      return multiStop([[0.04, 0.36, 0.74], [0.18, 0.68, 0.92], [0.05, 0.68, 0.52], [0.92, 0.64, 0.08], [0.86, 0.34, 0.05]], u);
    }
    return multiStop([[0.08, 0.34, 0.96], [0.08, 0.82, 0.98], [0.18, 0.95, 0.48], [0.98, 0.84, 0.16], [1.00, 0.22, 0.18]], u);
  }

  function qScale(quality) {
    return quality === "ultra" ? 1.35 : (quality === "eco" ? 0.55 : 1.0);
  }

  function T_tunnel(E, V0) {
    var e = Math.max(0.05, Number(E || 3.1)), v = Math.max(0.2, Number(V0 || 4.5)), a = 2.4;
    if (Math.abs(e - v) < 1e-4) return 1 / (1 + (v * a * a) / (4 * HBAR2_OVER_2ME));
    if (e < v) {
      var ka = Math.min(12, Math.sqrt((v - e) / HBAR2_OVER_2ME) * a);
      return 1 / (1 + (v * v * Math.sinh(ka) * Math.sinh(ka)) / (4 * e * (v - e)));
    }
    var qa = Math.sqrt((e - v) / HBAR2_OVER_2ME) * a;
    return 1 / (1 + (v * v * Math.sin(qa) * Math.sin(qa)) / (4 * e * (e - v)));
  }

  function bellMetrics(theta) {
    var th = Number(theta == null ? 0.7854 : theta);
    var c2 = Math.pow(Math.cos(th), 2), s2 = clamp01(1 - c2);
    var S = 0;
    if (c2 > 1e-12) S -= c2 * Math.log2(c2);
    if (s2 > 1e-12) S -= s2 * Math.log2(s2);
    var C = Math.abs(Math.sin(2 * th));
    return { concurrence: C, entropy: S, chsh: 2 * Math.sqrt(1 + C * C) };
  }

  function uncertaintyMetrics(theta, simT) {
    var th = Number(theta == null ? 0.7854 : theta);
    var r = 0.55 * Math.cos((simT || 0) * 1.45 + th);
    var dx = Math.SQRT1_2 * Math.exp(-r);
    var dp = Math.SQRT1_2 * Math.exp(r) * Math.sqrt(1 + 0.25 * Math.pow(Math.sin(th), 2));
    return { dx: dx, dp: dp, product: dx * dp, sq: Math.exp(-r) };
  }

  function vinenMetrics(driveAmp, tempRatio, nVortex) {
    var f = Math.max(0.2, Number(driveAmp || 1.8));
    var tt = Math.max(0.05, Math.min(0.95, Number(tempRatio || 0.35)));
    var nv = Math.max(2, Number(nVortex || 12));
    var alpha = 0.28 * (0.4 + f), beta = 0.045 * (0.5 + 1.4 * tt);
    var lSteady = Math.pow(alpha / beta, 2);
    var kEll = Math.max(0.8, Math.sqrt(lSteady) * 0.48);
    var reconn = 0.14 * lSteady * lSteady * (0.5 + 0.35 * f);
    return { lSteady: lSteady, kEll: kEll, reconn: reconn, spacing: 1 / Math.sqrt(Math.max(0.1, lSteady)), nVortex: nv };
  }

  function makeIcon(svgInner) {
    return "<svg viewBox='0 0 64 48' aria-hidden='true'>" + svgInner + "</svg>";
  }

  var THEORY_EXHIBITS = [
    {
      id: "superposition", deck: "theory", title: "Quantum Superposition & Two-Slit Interference", shortTitle: "Superposition",
      badge: "Coherent Phase", accentHex: "#38bdf8",
      formulaText: "ψ(r, t) = [ ψ_L(r) + e^{i(φ₀ + ωt)} ψ_R(r) ] / √2   ·   ⟨ψ|ψ⟩ = 1",
      lawSummary: "Two stationary-state wavepackets coexist in coherent linear combination; phase drift Δφ(t) modulates constructive vs. destructive interference fringes.",
      svgIcon: makeIcon("<defs><radialGradient id='gS1'><stop offset='0%' stop-color='#60a5fa'/><stop offset='100%' stop-color='#1e3a8a' stop-opacity='0'/></radialGradient><radialGradient id='gS2'><stop offset='0%' stop-color='#67e8f9'/><stop offset='100%' stop-color='#0e7490' stop-opacity='0'/></radialGradient></defs><circle cx='20' cy='24' r='15' fill='url(#gS1)'/><circle cx='44' cy='24' r='15' fill='url(#gS2)'/><path d='M8 38 Q32 22 56 38' stroke='#38bdf8' stroke-width='2' fill='none'/>"),
      defaultCam: { yaw: 0.48, pitch: 0.36, dist: 8.8, target: [0, 0, 0] }
    },
    {
      id: "entanglement", deck: "theory", title: "Bell State Entanglement & CHSH Nonlocality", shortTitle: "Entanglement",
      badge: "Bell Nonlocal", accentHex: "#ec4899",
      formulaText: "|Ψ(θ)⟩ = cosθ |00⟩ + e^{iωt} sinθ |11⟩   ·   C = |sin 2θ|   ·   S_CHSH ≤ 2√2",
      lawSummary: "Bipartite spinor shells share inseparable correlations over arbitrary separation: measuring qubit A instantaneously fixes qubit B's anti-correlated axis.",
      svgIcon: makeIcon("<circle cx='18' cy='24' r='10' fill='none' stroke='#ec4899' stroke-width='2'/><circle cx='18' cy='24' r='4' fill='#ef4444'/><circle cx='46' cy='24' r='10' fill='none' stroke='#22d3ee' stroke-width='2'/><circle cx='46' cy='24' r='4' fill='#34d399'/><path d='M8 20 Q20 10 32 20 T56 20' stroke='#f472b6' stroke-width='2' fill='none'/><path d='M8 28 Q20 38 32 28 T56 28' stroke='#38bdf8' stroke-width='2' fill='none'/>"),
      defaultCam: { yaw: 0.32, pitch: 0.34, dist: 9.2, target: [0, -0.1, 0] }
    },
    {
      id: "wave_particle", deck: "theory", title: "De Broglie Wave-Particle Duality", shortTitle: "Wave-particle duality",
      badge: "λ = h / p", accentHex: "#22c55e",
      formulaText: "λ_dB = h / √(2 m_e E)   ·   V² + D² = 1   ·   ψ(x,t) = G(x - v_g t) e^{i(kx - ωt)}",
      lawSummary: "A localized Gaussian quantum particle rides the group-velocity crest of an extended de Broglie spectral dispersion surface.",
      svgIcon: makeIcon("<path d='M4 34 C16 14, 28 42, 42 16 S54 24, 60 18' stroke='#f59e0b' stroke-width='3' fill='none'/><path d='M4 26 Q18 18 30 28 T60 22' stroke='#ef4444' stroke-width='2' fill='none'/><circle cx='35' cy='24' r='6' fill='#22c55e' stroke='#bbf7d0' stroke-width='1.5'/>"),
      defaultCam: { yaw: 0.62, pitch: 0.42, dist: 9.2, target: [0, 0, 0] }
    },
    {
      id: "tunneling", deck: "theory", title: "Quantum Barrier Tunneling (Hexagonal Lattice)", shortTitle: "Tunneling",
      badge: "T + R = 1", accentHex: "#14b8a6",
      formulaText: "T(E) = [ 1 + V₀² sinh²(κa) / (4E(V₀ - E)) ]⁻¹   ·   κ = √(2m(V₀ - E))/ℏ",
      lawSummary: "Incident waves reflect partially at a finite atomic lattice wall, decay exponentially as evanescent waves inside V₀ > E, and re-emerge with finite transmission T(E).",
      svgIcon: makeIcon("<rect x='25' y='6' width='14' height='36' fill='#0f766e' fill-opacity='0.35' stroke='#2dd4bf' stroke-width='1.5'/><path d='M4 16 Q10 8 16 16 T25 16' stroke='#fbbf24' stroke-width='2' fill='none'/><path d='M25 16 Q32 22 39 20' stroke='#ef4444' stroke-width='2.5' fill='none'/><path d='M39 20 Q46 16 52 20 T60 20' stroke='#38bdf8' stroke-width='1.6' fill='none'/>"),
      defaultCam: { yaw: 0.42, pitch: 0.28, dist: 9.6, target: [0, 0, 0] }
    },
    {
      id: "uncertainty", deck: "theory", title: "Heisenberg Uncertainty & Squeezed Phase Space", shortTitle: "Uncertainty principle",
      badge: "Δx·Δp ≥ ℏ/2", accentHex: "#f59e0b",
      formulaText: "Δx · Δp = (ℏ/2) √(1 + γ²) ≥ ℏ/2   ·   Δx(t) = σ₀ e^{-r(t)},  Δp(t) = (ℏ/2σ₀) e^{+r(t)}",
      lawSummary: "Compressing spatial uncertainty Δx inevitably expands conjugate momentum dispersion Δp along orthogonal phase-space axes.",
      svgIcon: makeIcon("<ellipse cx='22' cy='16' rx='10' ry='6' fill='#38bdf8' fill-opacity='0.7'/><ellipse cx='42' cy='32' rx='10' ry='6' fill='#fb923c' fill-opacity='0.75'/><circle cx='32' cy='24' r='5' fill='#fde047'/><line x1='10' y1='24' x2='54' y2='24' stroke='#f8fafc' stroke-width='1'/><line x1='32' y1='6' x2='32' y2='42' stroke='#f8fafc' stroke-width='1'/>"),
      defaultCam: { yaw: 0.54, pitch: 0.38, dist: 8.6, target: [0, 0, 0] }
    },
    {
      id: "quantization", deck: "theory", title: "Discrete Energy Quantization & Rydberg Transitions", shortTitle: "Quantization",
      badge: "E_n ∝ -1/n²", accentHex: "#eab308",
      formulaText: "E_n = -13.6057 / n² eV   ·   2π r_n = n λ_n   ·   ΔE = hc/λ_γ",
      lawSummary: "Only integer standing-wave orbitals satisfy destructive interference closure, emitting quantized Balmer/Lyman photons during jumps.",
      svgIcon: makeIcon("<circle cx='32' cy='24' r='3' fill='#fbbf24'/><circle cx='32' cy='24' r='8' fill='none' stroke='#38bdf8' stroke-width='1'/><circle cx='32' cy='24' r='14' fill='none' stroke='#34d399' stroke-width='1'/><circle cx='32' cy='24' r='20' fill='none' stroke='#f59e0b' stroke-width='1'/><circle cx='40' cy='24' r='2.5' fill='#22d3ee'/><circle cx='22' cy='13' r='2.5' fill='#34d399'/><circle cx='49' cy='34' r='2.5' fill='#fbbf24'/>"),
      defaultCam: { yaw: 0.35, pitch: 0.72, dist: 9.2, target: [0, 0, 0] }
    },
    {
      id: "spin", deck: "theory", title: "Quantum Spinor Larmor Precession (SU(2))", shortTitle: "Spin",
      badge: "SU(2) 4π", accentHex: "#06b6d4",
      formulaText: "H = -½ ℏ ω_L σ_z   ·   ‖S‖ = (√3/2) ℏ   ·   U(2π) = -I,  U(4π) = +I",
      lawSummary: "Intrinsic spin magnetic moments precess coherently around B_z while spinor ring harmonics encode SU(2) 4π rotational periodicity.",
      svgIcon: makeIcon("<ellipse cx='32' cy='12' rx='10' ry='4' fill='#34d399'/><ellipse cx='32' cy='20' rx='15' ry='5' fill='none' stroke='#38bdf8' stroke-width='2'/><ellipse cx='32' cy='28' rx='17' ry='5.5' fill='none' stroke='#f59e0b' stroke-width='2'/><ellipse cx='32' cy='36' rx='11' ry='4' fill='#ef4444'/>"),
      defaultCam: { yaw: 0.50, pitch: 0.44, dist: 8.6, target: [0, 0, 0] }
    },
    {
      id: "hilbert", deck: "theory", title: "Projective Hilbert Space & Unitary State Flow", shortTitle: "Hilbert space",
      badge: "Unitary U(t)", accentHex: "#a855f7",
      formulaText: "|ψ(t)⟩ = exp(-i H t / ℏ) |ψ(0)⟩   ·   ∑ |c_k(t)|² = 1   ·   Tr(ρ²) = 1",
      lawSummary: "Pure quantum states traverse a geodesic wireframe manifold ℂP^N of fixed unit norm, redistributing amplitude across colorful orthogonal basis projectors.",
      svgIcon: makeIcon("<circle cx='32' cy='24' r='18' fill='none' stroke='#8b5cf6' stroke-width='1.5'/><ellipse cx='32' cy='24' rx='18' ry='7' fill='none' stroke='#6366f1' stroke-width='1.2'/><rect x='20' y='12' width='8' height='8' fill='#ec4899'/><rect x='39' y='15' width='7' height='7' fill='#facc15'/><rect x='24' y='28' width='8' height='8' fill='#ef4444'/><line x1='32' y1='24' x2='44' y2='14' stroke='#fde047' stroke-width='1.5'/>"),
      defaultCam: { yaw: 0.56, pitch: 0.34, dist: 8.8, target: [0, 0, 0] }
    },
    {
      id: "virtual_particles", deck: "theory", title: "Vacuum Zero-Point Fluctuations & Casimir Cage", shortTitle: "Virtual particles",
      badge: "u_C ∝ -d⁻⁴", accentHex: "#10b981",
      formulaText: "ΔE · Δt ≥ ℏ / 2   ·   u_C(d) = -π² ℏ c / (720 d³)   ·   P_C ∝ -d⁻⁴",
      lawSummary: "Transient particle-antiparticle loops dress the bare particle inside fluctuating zero-point quantum vacuum membranes.",
      svgIcon: makeIcon("<path d='M6 10 Q32 16 58 10' stroke='#2dd4bf' stroke-width='1.5' fill='none'/><path d='M6 38 Q32 32 58 38' stroke='#2dd4bf' stroke-width='1.5' fill='none'/><polygon points='32,14 42,20 42,28 32,34 22,28 22,20' fill='none' stroke='#38bdf8' stroke-width='1.8'/><circle cx='32' cy='24' r='5' fill='#a3e635'/>"),
      defaultCam: { yaw: 0.46, pitch: 0.32, dist: 8.9, target: [0, 0, 0] }
    }
  ];

  var TURBULENCE_EXHIBITS = [
    {
      id: "bec_cylinder", deck: "turbulence", title: "5-Stage Oscillatory Driven BEC Cylinder Cascade", shortTitle: "5-Stage Driven BEC",
      badge: "Driven GPE", accentHex: "#22d3ee",
      formulaText: "iℏ ∂_t ψ = [ -ℏ²∇²/(2m) + V_trap + F₀ sin(ωt) z + g|ψ|² ] ψ",
      lawSummary: "Periodic external forcing drives a trapped Bose-Einstein condensate across 5 dynamical stages: quiescent ground state -> Faraday waves -> ring instabilities -> vortex nucleation -> full 3D quantum tangle.",
      svgIcon: makeIcon("<ellipse cx='16' cy='16' rx='7' ry='5' fill='#38bdf8' fill-opacity='0.5' stroke='#94a3b8'/><ellipse cx='32' cy='20' rx='7' ry='5' fill='#22c55e' fill-opacity='0.55' stroke='#94a3b8'/><ellipse cx='48' cy='24' rx='7' ry='5' fill='#ef4444' fill-opacity='0.65' stroke='#94a3b8'/><path d='M6 38 Q16 30 26 38 T46 38 T60 38' stroke='#4ade80' stroke-width='2.2' fill='none'/>"),
      defaultCam: { yaw: 0.28, pitch: 0.32, dist: 12.6, target: [0, -0.2, 0] }
    },
    {
      id: "vortex_box", deck: "turbulence", title: "3D Biot-Savart Quantized Vortex Filament Box", shortTitle: "3D Vortex Box",
      badge: "Kolmogorov k^-5/3", accentHex: "#f43f97",
      formulaText: "κ = ∮ v_s · dl = h / m   ·   E(k) ~ ε^{2/3} k^{-5/3}   ·   ℓ = L^{-1/2}",
      lawSummary: "Dense three-dimensional tangle of discrete quantized circulation tubes evolves under nonlocal Biot-Savart induction, exhibiting classical-like Kolmogorov energy cascade above inter-vortex spacing ℓ.",
      svgIcon: makeIcon("<rect x='14' y='6' width='36' height='36' fill='none' stroke='#64748b' stroke-width='1.4'/><path d='M18 14 C30 28, 38 10, 46 32 M18 34 C28 18, 40 36, 46 14 M22 10 C18 26, 44 22, 34 38' stroke='#ec4899' stroke-width='1.8' fill='none'/>"),
      defaultCam: { yaw: 0.58, pitch: 0.34, dist: 10.6, target: [0, 0, 0] }
    },
    {
      id: "kelvin_reconnection", deck: "turbulence", title: "Vortex Reconnection & Kelvin-Wave Glass Cube", shortTitle: "Kelvin Reconnection",
      badge: "Kelvin k^-3", accentHex: "#3b82f6",
      formulaText: "δ(t) = A √(κ |t - t₀|)   ·   ω_K(k) ≈ (κ k² / 4π) ln(1 / k a₀)   ·   E_K(k) ∝ k^{-3}",
      lawSummary: "Approaching vortex cores exchange topology at white singularity cusps (δ ∝ |t-t₀|^{1/2}), ejecting localized crimson fluid velocity bursts and helical Kelvin waves along filaments.",
      svgIcon: makeIcon("<rect x='14' y='6' width='36' height='36' fill='#334155' fill-opacity='0.4' stroke='#94a3b8' stroke-width='1.2'/><path d='M16 18 Q32 28 48 16 M16 32 Q32 22 48 34' stroke='#60a5fa' stroke-width='2' fill='none'/><circle cx='32' cy='25' r='3' fill='#ffffff'/><path d='M32 25 L41 20' stroke='#ef4444' stroke-width='2'/>"),
      defaultCam: { yaw: 0.54, pitch: 0.30, dist: 10.2, target: [0, 0, 0] }
    },
    {
      id: "vortex_funnel", deck: "turbulence", title: "Superfluid Irrotational Drain Vortex Funnel", shortTitle: "Quantum Vortex Funnel",
      badge: "κ = n h/m", accentHex: "#c084fc",
      formulaText: "ψ(r,θ) = √ρ_∞ [r / √(r² + 2ξ²)] e^{inθ}   ·   v_θ(r) = n κ / (2π r)",
      lawSummary: "Superfluid density vanishes at a dark healing-length core r ~ ξ while hundreds of coherent tracer quanta spiral inward on hyperbolic trajectories with quantized angular momentum.",
      svgIcon: makeIcon("<defs><radialGradient id='gFun'><stop offset='25%' stop-color='#020617'/><stop offset='55%' stop-color='#a855f7'/><stop offset='100%' stop-color='#22d3ee'/></radialGradient></defs><circle cx='32' cy='24' r='19' fill='url(#gFun)'/><circle cx='32' cy='22' r='6' fill='#020617'/>"),
      defaultCam: { yaw: 0.22, pitch: 0.24, dist: 9.8, target: [0, 0, 0] }
    },
    {
      id: "dark_soliton", deck: "turbulence", title: "Nonlinear GPE Dark Soliton & Phonon Train", shortTitle: "Dark Soliton",
      badge: "π-Phase Notch", accentHex: "#fb7185",
      formulaText: "ψ(x,t) = √ρ₀ [ v/c_s + i √(1 - v²/c_s²) tanh((x - vt)/ξ_v) ]",
      lawSummary: "Repulsive atomic interactions balance wave dispersion to sustain a topological π-phase density notch propagating without broadening.",
      svgIcon: makeIcon("<rect x='10' y='16' width='44' height='16' rx='8' fill='none' stroke='#38bdf8' stroke-width='2'/><rect x='28' y='12' width='8' height='24' rx='3' fill='#f43f5e'/>"),
      defaultCam: { yaw: 0.45, pitch: 0.32, dist: 9.8, target: [0, 0, 0] }
    }
  ];

  function allExhibits() {
    return THEORY_EXHIBITS.concat(TURBULENCE_EXHIBITS);
  }
  function findExhibit(id) {
    var list = allExhibits();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return THEORY_EXHIBITS[0];
  }

  function hexFromRgb(c) {
    return "#" + c.map(function (x) {
      return Math.max(0, Math.min(255, Math.round(x * 255))).toString(16).padStart(2, "0");
    }).join("");
  }

  function pushGridPlane(b, yLevel, halfW, nDiv, color) {
    var r = 0.018;
    for (var i = -nDiv; i <= nDiv; i++) {
      var u = (i / nDiv) * halfW;
      b.pushLineTube([-halfW, yLevel, u], [halfW, yLevel, u], r, color, true);
      b.pushLineTube([u, yLevel, -halfW], [u, yLevel, halfW], r, color, true);
    }
  }

  function buildPhenomenon(b, phenId, params, simT, okabe, quality) {
    var mode = phenId || "superposition";
    var p = params || {}, t = simT || 0;
    var qs = qScale(quality);
    var anchors = [];
    var v0 = Number(p.barrier_ev || 4.5), e0 = Number(p.energy_ev || 3.1), th = Number(p.coupling_theta == null ? 0.7854 : p.coupling_theta);
    var tr = T_tunnel(e0, v0), bm = bellMetrics(th), um = uncertaintyMetrics(th, t);
    var legend = [], invariants = [], cam = { yaw: 0.48, pitch: 0.34, dist: 9.0, target: [0, 0, 0] };
    var c1 = okabe ? [0.04, 0.48, 0.85] : [0.18, 0.48, 1.00];
    var c2 = okabe ? [0.02, 0.72, 0.65] : [0.16, 0.90, 0.98];
    var i, j, k, ang, pt, pts;

    if (mode === "superposition") {
      var nCloud = Math.round(70 * qs);
      var phi = t * 2.6 + th * 2.0;
      var ampL = Math.cos(th), ampR = Math.sin(th);
      var cL = [0.20, 0.46, 0.98], cR = [0.22, 0.90, 1.00];
      b.pushSphere(-1.68, 0.25, 0, 0.56 + 0.28 * ampL, cL, 0.95, 10, 14, true);
      b.pushSphere(1.68, 0.25, 0, 0.56 + 0.28 * ampR, cR, 0.95, 10, 14, true);
      b.pushSphere(-1.68, 0.25, 0, 0.24, [0.48, 0.76, 1.0], 1.0, 8, 10, "glow");
      b.pushSphere(1.68, 0.25, 0, 0.26, [0.78, 0.97, 1.0], 1.0, 8, 10, "glow");
      for (i = 0; i < nCloud; i++) {
        var s = i * 2.39996 + t * 0.45;
        var rad = 0.25 + 0.85 * Math.sqrt((i + 0.5) / nCloud);
        var dy = (Math.sin(i * 1.7 + t * 2.1) - 0.1) * 1.05;
        b.pushParticleOcta(-1.68 + rad * Math.cos(s) * 0.68, 0.25 + dy, rad * Math.sin(s) * 0.68, 0.065, cL, 1.0, "glow");
        b.pushParticleOcta(1.68 + rad * Math.cos(-s) * 0.68, 0.25 - dy * 0.85, rad * Math.sin(-s) * 0.68, 0.070, cR, 1.0, "glow");
      }
      var gNx = Math.round(24 * qs), gNz = Math.round(14 * qs);
      b.pushSurfaceGrid(Math.max(12, gNx), Math.max(8, gNz), function (u, v) {
        var x = (u - 0.5) * 6.2, z = (v - 0.5) * 3.4;
        var r1 = Math.hypot(x + 1.68, z), r2 = Math.hypot(x - 1.68, z);
        var interf = 0.52 * (ampL * Math.exp(-r1 * 0.35) * Math.cos(r1 * 4.8 - phi) + ampR * Math.exp(-r2 * 0.35) * Math.cos(r2 * 4.8 - phi + 0.35 * Math.sin(t)));
        return [x, interf - 1.15, z];
      }, function (_u, _v, p3) { return lerp3([0.08, 0.22, 0.68], [0.42, 0.96, 1.0], clamp01((p3[1] + 1.6) * 0.9)); }, "glow");
      anchors = [[-1.68, 0.25, 0], [1.68, 0.25, 0], [0, -1.15, 0]];
      b.addPick(anchors[0], "|ψ_L⟩ Coherent Lobe", "Weight " + fmt(ampL * ampL, 3));
      b.addPick(anchors[1], "|ψ_R⟩ Coherent Lobe", "Weight " + fmt(ampR * ampR, 3));
      invariants = [
        { label: "Total Norm ⟨ψ|ψ⟩", value: "1.000000", unit: "Unitary" },
        { label: "Fringe Visibility V", value: fmt(bm.concurrence, 4), unit: "|sin 2θ|" },
        { label: "Relative Phase Δφ(t)", value: fmt(((phi % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), 2), unit: "rad" },
        { label: "Slit Ratio |c_L|²:|c_R|²", value: fmt(ampL * ampL, 2) + ":" + fmt(ampR * ampR, 2), unit: "Born" }
      ];
      legend = [{ color: "#3878ff", label: "|ψ_L⟩ Left Lobe" }, { color: "#38e8ff", label: "|ψ_R⟩ Right Lobe" }, { color: "#6df7ff", label: "Interference |ψ_L+ψ_R|²" }];
      cam = THEORY_EXHIBITS[0].defaultCam;
    } else if (mode === "entanglement") {
      pushGridPlane(b, -1.65, 3.8, 5, [0.10, 0.42, 0.56]);
      var qPos = [[-2.15, 0, 0], [2.15, 0, 0]];
      var conc = bm.concurrence, chsh = bm.chsh;
      for (k = 0; k < 2; k++) {
        var ctr = qPos[k], isA = k === 0;
        b.pushSphere(ctr[0], ctr[1], ctr[2], 1.18, isA ? [0.42, 0.24, 0.95] : [0.18, 0.44, 0.98], 0.9, 12, 16, true);
        b.pushRing(ctr, [Math.cos(t + k), 1, Math.sin(t + k)], 0.98, 0.036, isA ? [0.95, 0.30, 0.72] : [0.20, 0.88, 0.98], 26, 6, "glow");
        b.pushRing(ctr, [0.3, Math.sin(t * 1.4 + k), 1], 0.76, 0.032, [0.36, 0.80, 1.0], 22, 5, "glow");
        var spinDir = isA ? 1 : -1;
        var coreA = [ctr[0] + 0.26 * Math.cos(t * 2.5 * spinDir), ctr[1] + 0.34 * spinDir, ctr[2] + 0.26 * Math.sin(t * 2.5)];
        var coreB = [ctr[0] - 0.26 * Math.cos(t * 2.5 * spinDir), ctr[1] - 0.34 * spinDir, ctr[2] - 0.26 * Math.sin(t * 2.5)];
        b.pushSphere(coreA[0], coreA[1], coreA[2], 0.26, [0.98, 0.20, 0.28], 1.0, 9, 12, "glow");
        b.pushSphere(coreB[0], coreB[1], coreB[2], 0.26, [0.18, 0.94, 0.74], 1.0, 9, 12, "glow");
        b.addPick(ctr, isA ? "Qubit A (Alice)" : "Qubit B (Bob)", "Bell pair C=" + fmt(conc, 3));
      }
      var bridgeCols = [[0.98, 0.16, 0.68], [0.10, 0.88, 0.98], [0.96, 0.24, 0.42]];
      var bridgePts = 26;
      for (j = 0; j < 3; j++) {
        pts = [];
        for (i = 0; i <= bridgePts; i++) {
          var u = i / bridgePts, x = -2.2 + u * 4.4;
          var env = 0.28 + 0.65 * Math.sin(u * Math.PI) * (0.35 + conc);
          var yy = (j - 1) * 0.42 + env * 0.46 * Math.sin(u * 12.0 - t * 5.2 + j * 2.1);
          var zz = env * 0.42 * Math.cos(u * 10.0 + t * 4.3 + j * 1.9);
          pts.push([x, yy, zz]);
        }
        b.pushRibbon(pts, 0.048 + 0.022 * conc, bridgeCols[j], 2, 5, false);
        b.pushRibbon(pts, 0.075 + 0.028 * conc, bridgeCols[j], 1, 4, "glow");
      }
      anchors = qPos;
      invariants = [
        { label: "Wootters Concurrence", value: fmt(conc, 4), unit: "|sin 2θ|" },
        { label: "Bell Entropy S(ρ_A)", value: fmt(bm.entropy, 4), unit: "bits" },
        { label: "CHSH Bell Score", value: fmt(chsh, 4), unit: "> 2 Violates LR" },
        { label: "Nonlocal Spin Parity", value: "⟨σ_z ⊗ σ_z⟩ = +1", unit: "Correlated" }
      ];
      legend = [{ color: "#ec4899", label: "Bell Phase Link |00⟩+|11⟩" }, { color: "#ef4444", label: "|1⟩ Spin Down Core" }, { color: "#22d3ee", label: "|0⟩ Spin Up & Grid" }];
      cam = THEORY_EXHIBITS[1].defaultCam;
    } else if (mode === "wave_particle") {
      var nU = Math.round(28 * qs), nV = Math.round(16 * qs);
      var kWave = 1.6 + 0.45 * Math.sqrt(e0), xGrp = Math.sin(t * 1.45) * 2.15;
      b.pushSurfaceGrid(Math.max(14, nU), Math.max(9, nV), function (u, v) {
        var x = (u - 0.5) * 6.4, z = (v - 0.5) * 3.8;
        var env = Math.exp(-0.18 * (x - xGrp * 0.45) * (x - xGrp * 0.45));
        var yy = 0.72 * Math.sin(kWave * x - t * 3.6 + z * 0.35) * (0.45 + 0.65 * env) - 0.15;
        return [x, yy, z];
      }, function (u, _v, p3) { return spectralCol(clamp01(u * 0.85 + 0.12 + 0.18 * p3[1]), okabe); }, false);
      var pY = 0.72 * Math.sin(kWave * xGrp - t * 3.6) - 0.15;
      b.pushSphere(xGrp, pY + 0.15, 0, 0.52, [0.30, 0.96, 0.42], 0.95, 12, 16, false);
      b.pushSphere(xGrp, pY + 0.15, 0, 0.78, [0.46, 1.00, 0.56], 0.95, 10, 14, true);
      b.addPick([xGrp, pY + 0.15, 0], "De Broglie Particle Wavepacket", "x_g=" + fmt(xGrp, 2) + " A");
      pts = [];
      for (i = 0; i <= 26; i++) {
        var u2 = i / 26, rx = -3.1 + u2 * 6.2;
        var ry = 0.82 * Math.sin(kWave * rx * 1.4 - t * 4.4) * Math.exp(-Math.pow((rx - xGrp) / 2.2, 2)) + 0.32;
        pts.push([rx, ry, 0.45 * Math.cos(rx * 1.8 - t * 3.0)]);
      }
      b.pushRibbon(pts, 0.055, [1.00, 0.22, 0.36], 1, 6, "glow");
      anchors = [[xGrp, pY, 0], [-2.5, 0, 0], [2.5, 0, 0]];
      var lamNm = 1.2264 / Math.sqrt(e0);
      invariants = [
        { label: "de Broglie λ_dB", value: fmt(lamNm, 3), unit: "nm (e⁻ @ E)" },
        { label: "Wave Number k", value: fmt(6.283 / (lamNm * 10), 3), unit: "A⁻¹" },
        { label: "Complementarity", value: "V² + D² = 1.000", unit: "Englert" },
        { label: "Group Crest x_g(t)", value: fmt(xGrp, 2), unit: "A" }
      ];
      legend = [{ color: "#22c55e", label: "Localized Particle Core" }, { color: "#f59e0b", label: "Rainbow Dispersion Wave" }, { color: "#f43f5e", label: "Carrier Envelope ψ" }];
      cam = THEORY_EXHIBITS[2].defaultCam;
    } else if (mode === "tunneling") {
      /* Vertical Cyan-Emerald Hexagonal Lattice Barrier Wall at x in [-0.62, +0.62] */
      var wallX = [-0.45, 0.45], hexR = 0.42, wallCol = okabe ? [0.05, 0.72, 0.68] : [0.16, 0.94, 0.78];
      for (var wl = 0; wl < wallX.length; wl++) {
        var wx = wallX[wl];
        for (var row = -2; row <= 2; row++) {
          for (var colH = -2; colH <= 2; colH++) {
            var cy = row * hexR * 1.52 + (colH % 2 ? hexR * 0.76 : 0);
            var cz = colH * hexR * 0.88 * 1.55;
            if (Math.abs(cy) > 1.85 || Math.abs(cz) > 2.05) continue;
            var corners = [];
            for (var h = 0; h < 6; h++) {
              var ha = (h * Math.PI) / 3;
              corners.push([wx, cy + hexR * 0.56 * Math.sin(ha), cz + hexR * 0.56 * Math.cos(ha)]);
            }
            for (var h2 = 0; h2 < 6; h2++) b.pushLineTube(corners[h2], corners[(h2 + 1) % 6], 0.022, wallCol, "glow");
          }
        }
      }
      b.pushWireBox(0.55, 1.95, 2.25, 0.028, [0.16, 0.90, 0.85], true);
      b.addPick([0, 0, 0], "Potential Barrier V₀ = " + fmt(v0, 2) + " eV", "T(E) = " + fmt(tr, 4));
      var ka = Math.sqrt(Math.max(0.05, Math.abs(v0 - e0)) / HBAR2_OVER_2ME), sqrtT = Math.sqrt(Math.max(0.02, tr));
      for (var lane = -1; lane <= 1; lane++) {
        var zLane = lane * 1.25;
        var pInc = [], pDec = [], pOut = [];
        for (i = 0; i <= 20; i++) {
          var xi = -3.6 + (i / 20) * 3.0;
          var refl = (1 - sqrtT) * 0.35 * Math.cos(-4.2 * xi - t * 4.4);
          pInc.push([xi, 0.62 * Math.sin(4.4 * xi - t * 4.4) + refl + lane * 0.25, zLane + 0.14 * Math.cos(4.4 * xi - t * 4.4)]);
        }
        b.pushRibbon(pInc, 0.052, [0.98, 0.66, 0.14], 2, 5, false);
        for (i = 0; i <= 14; i++) {
          var xb = -0.6 + (i / 14) * 1.2;
          var decay = e0 < v0 ? Math.exp(-ka * (xb + 0.6) * 0.85) : 0.75;
          pDec.push([xb, 0.62 * decay * Math.sin(2.8 * xb - t * 4.4) + lane * 0.25, zLane]);
        }
        b.pushRibbon(pDec, 0.052, [0.98, 0.14, 0.18], 2, 5, false);
        for (i = 0; i <= 20; i++) {
          var xo = 0.6 + (i / 20) * 3.0;
          pOut.push([xo, 0.62 * sqrtT * Math.sin(4.4 * xo - t * 4.4) + lane * 0.25, zLane + 0.10 * sqrtT * Math.cos(4.4 * xo - t * 4.4)]);
        }
        b.pushRibbon(pOut, 0.044, [0.98, 0.74, 0.22], 2, 5, false);
      }
      b.pushArrow([-3.2, -1.65, 1.3], [1.9, 0, 0], 1.0, [0.98, 0.66, 0.14], 0.095, false);
      b.pushArrow([-0.65, -1.65, 1.3], [1.35, 0, 0], 1.0, [0.98, 0.16, 0.20], 0.09, false);
      b.pushArrow([0.9, -1.65, 1.3], [1.85 * Math.max(0.32, sqrtT), 0, 0], 1.0, [0.16, 0.88, 0.98], 0.08, false);
      anchors = [[-2.0, 0, 0], [0, 0, 0], [2.0, 0, 0]];
      invariants = [
        { label: "Transmission T(E)", value: fmt(tr, 5), unit: "E=" + fmt(e0, 1) + " eV" },
        { label: "Reflection R(E)", value: fmt(1 - tr, 5), unit: "T+R = 1.000" },
        { label: "Decay Length 1/κ", value: e0 < v0 ? fmt(1 / ka, 3) + " A" : "Propagating", unit: "V₀=" + fmt(v0, 1) + " eV" },
        { label: "Evanescent |ψ(a)|/|ψ(0)|", value: e0 < v0 ? fmt(Math.exp(-ka * 2.4), 4) : "1.0000", unit: "WKB" }
      ];
      legend = [{ color: "#fbbf24", label: "Incident & Reflected ψ" }, { color: "#14b8a6", label: "Hex Atomic Barrier V₀" }, { color: "#ef4444", label: "Evanescent Decay e^{-κx}" }];
      cam = THEORY_EXHIBITS[3].defaultCam;
    } else if (mode === "uncertainty") {
      var sq = um.sq, invSq = 1 / Math.max(0.35, sq);
      b.pushLineTube([-3.1, 0, 0], [3.1, 0, 0], 0.026, [0.96, 0.98, 1.0], "glow");
      b.pushLineTube([0, -2.5, 0], [0, 2.5, 0], 0.026, [0.96, 0.98, 1.0], "glow");
      b.pushLineTube([0, 0, -2.8], [0, 0, 2.8], 0.026, [0.96, 0.98, 1.0], "glow");
      b.pushCone([3.05, 0, 0], [3.42, 0, 0], 0.09, [0.96, 0.98, 1.0], 1, 8, "glow");
      b.pushCone([0, 2.45, 0], [0, 2.82, 0], 0.09, [0.96, 0.98, 1.0], 1, 8, "glow");
      b.pushCone([0, 0, 2.75], [0, 0, 3.12], 0.09, [0.96, 0.98, 1.0], 1, 8, "glow");
      var wNodes = [
        [[-1.25 * sq, 0.92 * invSq, 0.45], 0.92, [0.10, 0.78, 1.00]],
        [[1.25 * sq, -0.92 * invSq, -0.45], 0.92, [0.16, 0.90, 0.56]],
        [[1.18 * sq, 0.95 * invSq, 0.35], 0.90, [1.00, 0.54, 0.14]],
        [[-1.18 * sq, -0.95 * invSq, -0.35], 0.90, [1.00, 0.24, 0.32]],
        [[0.0, 0.25, 0.0], 0.58, [1.00, 0.92, 0.22]]
      ];
      for (i = 0; i < wNodes.length; i++) {
        var nd = wNodes[i];
        b.pushSphere(nd[0][0], nd[0][1], nd[0][2], nd[1], nd[2], 0.95, 10, 14, true);
        b.pushSphere(nd[0][0], nd[0][1], nd[0][2], nd[1] * 0.48, nd[2], 1.0, 8, 10, "glow");
      }
      var uPts = Math.round(96 * qs);
      for (i = 0; i < uPts; i++) {
        var phiU = i * 2.39996 + t * 0.85, ur = 0.35 + 1.55 * ((i % 11) / 10);
        var px = ur * Math.cos(phiU) * sq * 1.15, py = ur * Math.sin(phiU * 2.0) * invSq * 0.78, pz = ur * Math.sin(phiU) * 0.85;
        b.pushParticleOcta(px, py, pz, 0.072, spectralCol((i % 19) / 18, okabe), 1.0, "glow");
      }
      anchors = [[0, 0, 0], [1.2 * sq, 0.9 * invSq, 0], [-1.2 * sq, -0.9 * invSq, 0]];
      b.addPick(anchors[0], "Heisenberg Squeezed Core", "Δx·Δp = " + fmt(um.product, 3) + " ℏ");
      invariants = [
        { label: "Position Spread Δx", value: fmt(um.dx, 3), unit: "√(ℏ/mω)" },
        { label: "Momentum Spread Δp", value: fmt(um.dp, 3), unit: "√(ℏmω)" },
        { label: "Product Δx · Δp", value: fmt(um.product, 4), unit: "≥ 0.5000 ℏ" },
        { label: "Squeeze Factor e^{-r}", value: fmt(um.sq, 3), unit: "Live breathing" }
      ];
      legend = [{ color: "#ffffff", label: "Orthogonal (x, p, t) Axes" }, { color: "#22d3ee", label: "+W(x,p) Phase Lobe" }, { color: "#f97316", label: "Conjugate p-Spread" }];
      cam = THEORY_EXHIBITS[4].defaultCam;
    } else if (mode === "quantization") {
      b.pushSphere(0, 0, 0, 0.34, [1.00, 0.82, 0.24], 1.0, 10, 14, "glow");
      b.addPick([0, 0, 0], "Bohr Nucleus (Z=1)", "E₁ = -13.6057 eV");
      var nCols = [[0.22, 0.90, 1.0], [0.22, 0.96, 0.52], [1.0, 0.82, 0.22], [1.0, 0.48, 0.24], [0.76, 0.42, 1.0]];
      for (var n = 1; n <= 5; n++) {
        var rShell = 0.65 * n, colN = nCols[n - 1];
        b.pushRing([0, 0, 0], [0, 1, 0], rShell, 0.025, colN, 36, 5, true);
        pts = [];
        for (j = 0; j <= 44; j++) {
          var thN = (j / 44) * Math.PI * 2;
          var rWave = rShell + 0.09 * Math.sin(n * 2 * thN - t * (3.2 - 0.35 * n));
          pts.push([rWave * Math.cos(thN), 0.07 * Math.cos(n * thN + t * 2), rWave * Math.sin(thN)]);
        }
        b.pushRibbon(pts, 0.026, colN, 2, 5, false);
        var eAng = t * (3.2 / (n * 0.65)) + n * 1.3;
        var ep = [rShell * Math.cos(eAng), 0, rShell * Math.sin(eAng)];
        b.pushSphere(ep[0], ep[1], ep[2], 0.17, colN, 1.0, 9, 12, false);
        b.addPick(ep, "Shell n=" + n, "E_" + n + " = " + fmt(-13.6057 / (n * n), 3) + " eV");
        anchors.push(ep);
      }
      var pJump = (t * 0.8) % 1;
      var jumpPt = lerp3([1.95 * Math.cos(t), 0, 1.95 * Math.sin(t)], [1.3 * Math.cos(t), 0, 1.3 * Math.sin(t)], pJump);
      b.pushParticleOcta(jumpPt[0], jumpPt[1] + 0.15, jumpPt[2], 0.11, [1.0, 0.25, 0.38], 1.0, "glow");
      b.pushArrow(jumpPt, [-0.55 * Math.cos(t), 0.35, -0.55 * Math.sin(t)], 1.0, [1.0, 0.28, 0.42], 0.04, "glow");
      var eActive = -13.6057 / 9.0, de32 = 13.6057 * (0.25 - 1 / 9);
      invariants = [
        { label: "Ground State E₁", value: "-13.6057 eV", unit: "Rydberg" },
        { label: "Active Shell E₃", value: fmt(eActive, 4) + " eV", unit: "L = 3 ℏ" },
        { label: "Balmer H-α (3→2)", value: fmt(de32, 3) + " eV", unit: "656.3 nm" },
        { label: "Standing Closure", value: "2π r_n = n λ_n", unit: "Quantized" }
      ];
      legend = [{ color: "#22d3ee", label: "n=1,2 Inner Orbitals" }, { color: "#34d399", label: "Quantized Electrons" }, { color: "#ef4444", label: "Rydberg H-α Photon" }];
      cam = THEORY_EXHIBITS[5].defaultCam;
    } else if (mode === "spin") {
      var nDiscs = 7, spinYaw = t * 2.4;
      b.pushArrow([0, -2.1, 0], [0.85 * Math.sin(th) * Math.cos(spinYaw), 4.2, 0.85 * Math.sin(th) * Math.sin(spinYaw)], 1.0, [0.96, 0.98, 1.0], 0.06, "glow");
      for (i = 0; i < nDiscs; i++) {
        var uS = i / (nDiscs - 1), yyS = (uS - 0.5) * 3.4;
        var radS = 0.55 + 1.05 * Math.sin(uS * Math.PI);
        var colS = spectralCol(uS, okabe);
        var ax = [0.28 * Math.sin(th) * Math.cos(spinYaw + i * 0.45), 1.0, 0.28 * Math.sin(th) * Math.sin(spinYaw + i * 0.45)];
        b.pushRing([0, yyS, 0], ax, radS, 0.14, colS, 24, 6, i % 2 === 1);
        b.pushRing([0, yyS, 0], ax, radS + 0.42, 0.042, colS, 24, 5, "glow");
        anchors.push([radS * Math.cos(spinYaw + i), yyS, radS * Math.sin(spinYaw + i)]);
      }
      b.pushSphere(0, 0, 0, 0.42, [0.98, 0.42, 0.22], 1.0, 10, 14, "glow");
      b.addPick([0, 0, 0], "Spin-1/2 SU(2) Larmor Core", "ω_L t = " + fmt(spinYaw % (4 * Math.PI), 2) + " rad");
      var sx = Math.sin(th) * Math.cos(spinYaw), sz = Math.cos(th);
      invariants = [
        { label: "Spin Norm ‖S‖", value: "0.8660 ℏ", unit: "√3 / 2" },
        { label: "⟨σ_x(t)⟩ Larmor", value: fmt(sx, 4), unit: "Precessing" },
        { label: "⟨σ_z⟩ Zeeman Proj.", value: fmt(sz, 4), unit: "Conserved" },
        { label: "SU(2) Spinor Sign", value: Math.cos(spinYaw * 0.5) >= 0 ? "+|ψ⟩" : "-|ψ⟩", unit: "4π period" }
      ];
      legend = [{ color: "#34d399", label: "Spinor Harmonic Stack" }, { color: "#f59e0b", label: "Magnetic Equator Rings" }, { color: "#ef4444", label: "Precessing Spin Vector" }];
      cam = THEORY_EXHIBITS[6].defaultCam;
    } else if (mode === "hilbert") {
      var R_h = 2.15, nMer = Math.round(10 * qs), nLat = Math.round(7 * qs);
      var cageCol = okabe ? [0.12, 0.58, 0.88] : [0.48, 0.28, 0.96];
      for (i = 0; i < nMer; i++) {
        var phM = (i / nMer) * Math.PI * 2 + t * 0.18;
        b.pushRing([0, 0, 0], [Math.cos(phM), 0.15, Math.sin(phM)], R_h, 0.020, cageCol, 22, 4, true);
      }
      for (j = -2; j <= 2; j++) {
        var yyL = (j / 3) * R_h, rrL = Math.sqrt(Math.max(0.1, R_h * R_h - yyL * yyL));
        b.pushRing([0, yyL, 0], [0, 1, 0], rrL, 0.020, [0.34, 0.38, 0.98], 22, 4, true);
      }
      var tileCols = [[0.98, 0.16, 0.68], [1.00, 0.22, 0.26], [1.00, 0.86, 0.14], [0.16, 0.88, 0.98]];
      var nTiles = Math.round(14 * qs);
      for (k = 0; k < nTiles; k++) {
        var ta = k * 2.39996 + t * 0.42, tz = ((k + 0.5) / nTiles) * 1.7 - 0.85;
        var trR = Math.sqrt(Math.max(0.1, 1 - tz * tz)) * R_h * 0.92;
        var tc = [trR * Math.cos(ta), tz * R_h * 0.92, trR * Math.sin(ta)];
        var nrm = [tc[0] / R_h, tc[1] / R_h, tc[2] / R_h];
        var refV = Math.abs(nrm[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
        var tU = [nrm[1] * refV[2] - nrm[2] * refV[1], nrm[2] * refV[0] - nrm[0] * refV[2], nrm[0] * refV[1] - nrm[1] * refV[0]];
        var tLen = Math.hypot(tU[0], tU[1], tU[2]) || 1;
        tU = [tU[0] / tLen, tU[1] / tLen, tU[2] / tLen];
        var tV = [nrm[1] * tU[2] - nrm[2] * tU[1], nrm[2] * tU[0] - nrm[0] * tU[2], nrm[0] * tU[1] - nrm[1] * tU[0]];
        var sTile = 0.24 + 0.10 * Math.sin(t * 2.4 + k);
        var p0 = [tc[0] - sTile * tU[0] - sTile * tV[0], tc[1] - sTile * tU[1] - sTile * tV[1], tc[2] - sTile * tU[2] - sTile * tV[2]];
        var p1 = [tc[0] + sTile * tU[0] - sTile * tV[0], tc[1] + sTile * tU[1] - sTile * tV[1], tc[2] + sTile * tU[2] - sTile * tV[2]];
        var p2 = [tc[0] + sTile * tU[0] + sTile * tV[0], tc[1] + sTile * tU[1] + sTile * tV[1], tc[2] + sTile * tU[2] + sTile * tV[2]];
        var p3 = [tc[0] - sTile * tU[0] + sTile * tV[0], tc[1] - sTile * tU[1] + sTile * tV[1], tc[2] - sTile * tU[2] + sTile * tV[2]];
        b.pushQuad(p0, p1, p2, p3, tileCols[k % 4], 1.0, k % 2 === 0 ? "glow" : true);
        if (k < 4) b.pushLineTube([0, 0, 0], tc, 0.022, [1.0, 0.88, 0.34], "glow");
        anchors.push(tc);
      }
      b.pushSphere(0, 0, 0, 0.24, [1.0, 0.90, 0.35], 1.0, 8, 10, "glow");
      b.addPick([0, 0, 0], "Hilbert Projective Origin |ψ(t)⟩", "Tr(ρ²) = 1.000000");
      var ck0 = Math.pow(Math.cos(th + t * 0.35), 2);
      invariants = [
        { label: "Hilbert Norm ∑|c_k|²", value: "1.000000", unit: "Exact Unitary" },
        { label: "State Purity Tr(ρ²)", value: "1.000000", unit: "Pure Manifold" },
        { label: "Basis Projection |c₀|²", value: fmt(ck0, 4), unit: "Born prob." },
        { label: "Fubini-Study Angle", value: fmt((t * 0.7) % Math.PI, 3), unit: "rad" }
      ];
      legend = [{ color: "#8b5cf6", label: "ℂP^N Geodesic Cage" }, { color: "#ec4899", label: "Orthonormal Basis Tiles" }, { color: "#fde047", label: "Unitary State Rays U(t)" }];
      cam = THEORY_EXHIBITS[7].defaultCam;
    } else if (mode === "virtual_particles") {
      var vacCol = okabe ? [0.05, 0.70, 0.62] : [0.16, 0.84, 0.72];
      for (var plate = -1; plate <= 1; plate += 2) {
        (function (py) {
          b.pushSurfaceGrid(16, 12, function (u, v) {
            var x = (u - 0.5) * 6.0, z = (v - 0.5) * 4.4;
            return [x, py * 2.08 + 0.22 * Math.sin(x * 2.2 + t * 3.1 * py) * Math.cos(z * 1.9 - t * 2.2), z];
          }, function (_u, _v, p3) { return lerp3([0.08, 0.42, 0.46], vacCol, clamp01(Math.abs(p3[1]) - 1.7)); }, true);
        })(plate);
      }
      b.pushSphere(0, 0, 0, 0.48, [0.76, 0.96, 0.30], 1.0, 12, 16, false);
      b.pushSphere(0, 0, 0, 0.72, [0.58, 0.98, 0.36], 0.9, 10, 12, true);
      b.addPick([0, 0, 0], "Dressed Bare Particle + Vacuum Cloud", "Casimir u_C ~ -d⁻⁴");
      var phiG = (1 + Math.sqrt(5)) / 2, rawV = [];
      for (i = 0; i < 12; i++) {
        var thetaI = (i < 6 ? 0.52 : -0.52) + ((i % 2 === 0 ? 1 : -1) * 0.24), azI = (i % 6) * (Math.PI / 3) + t * 0.55;
        var rCage = 1.28 + 0.08 * Math.sin(t * 3 + i);
        pt = [rCage * Math.cos(thetaI) * Math.cos(azI), rCage * Math.sin(thetaI) * phiG * 0.65, rCage * Math.cos(thetaI) * Math.sin(azI)];
        rawV.push(pt);
        b.pushSphere(pt[0], pt[1], pt[2], 0.11, [0.28, 0.94, 1.0], 1.0, 6, 8, "glow");
      }
      for (i = 0; i < rawV.length; i++) for (j = i + 1; j < rawV.length; j++) {
        var dV = Math.hypot(rawV[i][0] - rawV[j][0], rawV[i][1] - rawV[j][1], rawV[i][2] - rawV[j][2]);
        if (dV < 1.55) b.pushLineTube(rawV[i], rawV[j], 0.025, [0.36, 0.88, 0.98], "glow");
      }
      var nPairs = Math.round(24 * qs);
      for (k = 0; k < nPairs; k++) {
        var angP = k * 2.39996 + t * 2.1, rP = 1.6 + 0.65 * ((k % 5) / 4);
        var life = 0.4 + 0.6 * Math.abs(Math.sin(t * 3.8 + k * 0.9));
        b.pushParticleOcta(rP * Math.cos(angP), 1.35 * Math.sin(k + t * 2.4), rP * Math.sin(angP), 0.065 * life, k % 2 ? [0.22, 0.96, 0.90] : [0.96, 0.34, 0.84], 1.0, "glow");
      }
      anchors = [[0, 0, 0], [0, 2.0, 0], [0, -2.0, 0]];
      var dNorm = 0.75 + 0.35 * Math.sin(th), casU = -1 / Math.pow(dNorm, 4);
      invariants = [
        { label: "Casimir Pressure P/P₀", value: fmt(casU, 3), unit: "∝ -d⁻⁴" },
        { label: "Vacuum Energy u_C", value: fmt(-Math.pow(dNorm, -3), 3), unit: "Attractive" },
        { label: "Virtual Lifetime Δt", value: "≤ ℏ / (4 m c²)", unit: "Heisenberg" },
        { label: "Cutoff Separation d", value: fmt(dNorm * 2.4, 2) + " A", unit: "Zero-point" }
      ];
      legend = [{ color: "#a3e635", label: "Dressed Bare Particle" }, { color: "#22d3ee", label: "Vacuum Polarization Cage" }, { color: "#14b8a6", label: "Zero-Point Field Sheets" }];
      cam = THEORY_EXHIBITS[8].defaultCam;
    } else {
      /* Upgraded Topological Modes (9=chern_hall, 10=majorana_chain, 11=floquet_polariton, 12=transmon_qubit) */
      var nChain = 8, isMaj = mode === "majorana_chain", isTr = mode === "transmon_qubit";
      pts = [];
      for (i = 0; i < nChain; i++) {
        ang = (i / nChain) * Math.PI * 2;
        pt = isMaj ? [(i - 3.5) * 0.82, 0.25 * Math.sin(t * 2.4 + i), 0] : [2.05 * Math.cos(ang), 0.18 * Math.sin(i + t * 2.0), 2.05 * Math.sin(ang)];
        pts.push(pt);
        var isEdge = (isMaj && (i === 0 || i === nChain - 1)) || mode === "chern_hall";
        b.pushSphere(pt[0], pt[1], pt[2], isEdge ? 0.34 : 0.24, isEdge ? [0.98, 0.30, 0.78] : c1, 1.0, 9, 12, isEdge ? "glow" : false);
      }
      for (i = 0; i < nChain - (isMaj ? 1 : 0); i++) b.pushCylinder(pts[i], pts[(i + 1) % nChain], 0.065, c2, 0.94, 7, "glow");
      if (isTr) {
        b.pushRing([0, 0, 0], [0, 1, 0], 1.65, 0.05, [0.22, 0.94, 1.0], 24, 6, "glow");
        b.pushArrow([0, 0, 0], [1.65 * Math.sin(th) * Math.cos(t * 2), 1.65 * Math.cos(th), 1.65 * Math.sin(th) * Math.sin(t * 2)], 1.0, [1.0, 0.86, 0.22], 0.065, "glow");
      }
      var chPos = pts[Math.floor((t * 3.5) % nChain)];
      b.pushSphere(chPos[0], chPos[1], chPos[2], 0.44, [0.26, 0.98, 0.86], 1.0, 10, 12, "glow");
      anchors = [pts[0], pts[nChain - 1]];
      invariants = [
        { label: "Topological Mode", value: mode.replace("_", " "), unit: "Protected" },
        { label: "Bulk Gap Δ", value: fmt(0.24 + 0.1 * Math.sin(th), 3) + " eV", unit: "Unitary" },
        { label: "Transmission T(E)", value: fmt(tr, 4), unit: "Edge channel" },
        { label: "Bell Concurrence", value: fmt(bm.concurrence, 4), unit: "Entangled" }
      ];
      legend = [{ color: "#ec4899", label: "Topological Edge Mode" }, { color: hexFromRgb(c1), label: "Lattice Bulk Sites" }, { color: "#22d3ee", label: "Chiral Phase Transport" }];
    }

    var exMeta = findExhibit(mode);
    return {
      anchors: anchors, cameraHint: cam,
      title: exMeta.title, formula: exMeta.formulaText, guide: exMeta.lawSummary,
      invariants: invariants, legend: legend
    };
  }

  function buildTurbulence(b, regId, params, simT, okabe, quality) {
    var reg = regId || "bec_cylinder";
    var p = params || {}, t = simT || 0, qs = qScale(quality);
    var fDrv = Number(p.drive_amp || 1.8), tt = Number(p.temp_ratio == null ? 0.35 : p.temp_ratio), nv = Number(p.vortex_count || 12);
    var vm = vinenMetrics(fDrv, tt, nv);
    var anchors = [], legend = [], invariants = [], cam = { yaw: 0.46, pitch: 0.32, dist: 10.6, target: [0, 0, 0] };
    var i, j, k, ang, pts;

    if (reg === "bec_cylinder") {
      /* 5-Stage Oscillatory Driven BEC Cylinders + Neon Green Drive Sine Wave */
      var drivePts = [];
      for (i = 0; i <= 40; i++) {
        var uD = i / 40, dx = -4.9 + uD * 9.8;
        drivePts.push([dx, -2.15 + 0.30 * fDrv * 0.55 * Math.sin(uD * 14.0 - t * 4.2), 0.72 * Math.cos(uD * 10.0 - t * 4.2)]);
      }
      b.pushRibbon(drivePts, 0.068, [0.12, 0.94, 0.36], 2, 5, false);
      b.pushArrow([-4.95, -2.15, 0.7], [1.45, 0, 0], 1.0, [0.14, 0.96, 0.38], 0.072, false);
      b.addPick([-4.5, -2.15, 0.7], "Oscillatory Driving Force F₀ sin(ωt)", "Drive = " + fmt(fDrv, 2));

      for (var stg = 0; stg < 5; stg++) {
        var cx = (stg - 2) * 2.15, cy = 0.55 - stg * 0.24, cz = (2 - stg) * 0.16;
        var pFront = [cx - 0.38, cy + 0.22, cz + 0.68], pBack = [cx + 0.38, cy - 0.22, cz - 0.68];
        var cylAx = [0.76, -0.44, -1.36];
        b.pushOpenCylinder(pFront, pBack, 0.90, [0.58, 0.78, 0.96], 0.9, 16, true);
        b.pushRing(pFront, cylAx, 0.91, 0.036, [0.22, 0.42, 0.78], 22, 5, false);
        b.pushRing(pBack, cylAx, 0.91, 0.030, [0.18, 0.32, 0.62], 22, 5, false);
        b.pushLineTube([cx, cy - 0.72, cz], [cx, -2.05, 0], 0.026, [0.45, 0.58, 0.72], false);

        if (stg <= 1) {
          b.pushSphere(cx, cy, cz, 0.70, [0.10, 0.54 + stg * 0.18, 0.98], 0.95, 11, 14, true);
          if (stg === 1) b.pushRing([cx, cy, cz], cylAx, 0.62, 0.085, [0.10, 0.86, 0.98], 22, 6, false);
        } else if (stg === 2) {
          b.pushSphere(cx, cy, cz, 0.68, [0.14, 0.86, 0.54], 0.94, 11, 14, true);
          b.pushRing(pFront, cylAx, 0.62 + 0.06 * Math.sin(t * 4), 0.085, [0.16, 0.94, 0.40], 22, 6, false);
          b.pushRing([cx, cy, cz], cylAx, 0.42, 0.075, [0.98, 0.76, 0.14], 20, 5, false);
          b.pushRing(pBack, cylAx, 0.74, 0.055, [0.98, 0.20, 0.16], 20, 5, false);
        } else {
          var isPeak = stg === 4;
          b.pushSphere(cx, cy, cz, 0.68, isPeak ? [0.14, 0.80, 0.92] : [0.12, 0.72, 0.96], 0.92, 10, 12, true);
          var nFil = isPeak ? Math.round(7 * qs) : Math.round(4 * qs);
          for (var f = 0; f < nFil; f++) {
            pts = [];
            for (k = 0; k <= 12; k++) {
              ang = (k / 12) * Math.PI * 2 + f * 1.15;
              pts.push([cx + 0.54 * Math.cos(ang + t * 2.4), cy + 0.48 * Math.sin(ang * 2 + f + t * 2), cz + 0.54 * Math.sin(ang + f)]);
            }
            b.pushRibbon(pts, 0.044, f % 2 === 0 ? [0.96, 0.16, 0.14] : [0.98, 0.44, 0.12], 2, 5, false);
          }
          if (isPeak) {
            var hx = 0.48, boxOff = [cx, cy, cz];
            var cs = [[-hx, -hx, -hx], [hx, -hx, -hx], [hx, hx, -hx], [-hx, hx, -hx], [-hx, -hx, hx], [hx, -hx, hx], [hx, hx, hx], [-hx, hx, hx]];
            var ed = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
            for (var ei = 0; ei < ed.length; ei++) {
              var a1 = cs[ed[ei][0]], a2 = cs[ed[ei][1]];
              b.pushLineTube([a1[0] + boxOff[0], a1[1] + boxOff[1], a1[2] + boxOff[2]], [a2[0] + boxOff[0], a2[1] + boxOff[1], a2[2] + boxOff[2]], 0.022, [0.96, 0.98, 1.0], false);
            }
          }
        }
        b.addPick([cx, cy, cz], "Stage " + (stg + 1) + (stg < 2 ? " (Laminar/Faraday)" : (stg === 2 ? " (Ring Instab.)" : " (Vortex Tangle)")), "F₀=" + fmt(fDrv, 1));
        anchors.push([cx, cy, cz]);
      }
      legend = [{ color: "#4ade80", label: "Oscillatory Driving Force" }, { color: "#22d3ee", label: "BEC Superfluid Core" }, { color: "#ef4444", label: "Quantized Vortex Filaments" }];
      cam = TURBULENCE_EXHIBITS[0].defaultCam;
    } else if (reg === "vortex_box") {
      b.pushWireBox(2.35, 2.35, 2.35, 0.028, [0.54, 0.72, 0.86], true);
      for (i = -2; i <= 2; i++) {
        b.pushLineTube([i * 1.15, -2.35, -2.35], [i * 1.15, -2.48, -2.35], 0.018, [0.58, 0.74, 0.88], false);
        b.pushLineTube([-2.35, -2.35, i * 1.15], [-2.48, -2.35, i * 1.15], 0.018, [0.58, 0.74, 0.88], false);
      }
      var nTangle = Math.max(6, Math.round(Math.min(16, nv * 0.9) * qs));
      var magPalette = [[0.96, 0.12, 0.82], [1.00, 0.28, 0.72], [0.72, 0.22, 0.98]];
      for (var lp = 0; lp < nTangle; lp++) {
        pts = [];
        var ph = lp * 1.13, segs = 22;
        for (i = 0; i <= segs; i++) {
          ang = (i / segs) * Math.PI * 2;
          var rL = 1.48 + 0.38 * Math.sin(3 * ang + ph + t * 2.1);
          var x = rL * Math.cos(ang + ph * 0.45) + 0.28 * Math.cos(2 * ang - t * 1.7);
          var y = 1.85 * Math.sin(ang * (1.2 + 0.15 * (lp % 3)) + ph + t * 1.5);
          var z = rL * Math.sin(ang + ph * 0.45) + 0.28 * Math.sin(2 * ang + t * 1.9);
          pts.push([x, y, z]);
        }
        b.pushRibbon(pts, 0.042, magPalette[lp % 3], 2, 5, false);
        if (lp < 4) b.pushArrow(pts[0], [0.5 * Math.cos(t + lp), 0.65, 0.5 * Math.sin(t + lp)], 1.0, [0.22, 0.90, 1.0], 0.048, false);
        anchors.push(pts[0]);
      }
      b.addPick([0, 0, 0], "Biot-Savart Vortex Box [0..10]^3", "L = " + fmt(vm.lSteady, 1) + " · E(k) ~ k^{-5/3}");
      legend = [{ color: "#ec4899", label: "Quantized Vortex Tangle" }, { color: "#a855f7", label: "Conjugate Circulation κ" }, { color: "#38bdf8", label: "Box [0..10] Domain" }];
      cam = TURBULENCE_EXHIBITS[1].defaultCam;
    } else if (reg === "kelvin_reconnection") {
      var H = 2.18, glCol = [0.22, 0.32, 0.48];
      b.pushWireBox(H, H, H, 0.032, [0.58, 0.68, 0.82], true);
      b.pushQuad([-H, -H, -H], [H, -H, -H], [H, H, -H], [-H, H, -H], glCol, 0.9, true);
      b.pushQuad([-H, -H, -H], [-H, -H, H], [-H, H, H], [-H, H, -H], glCol, 0.9, true);
      b.pushQuad([-H, -H, -H], [H, -H, -H], [H, -H, H], [-H, -H, H], glCol, 0.9, true);

      var nBlue = Math.max(4, Math.round(6 * qs));
      for (var lb = 0; lb < nBlue; lb++) {
        pts = [];
        var phB = lb * 1.05, rSide = (lb % 2 === 0 ? -0.45 : 0.45);
        for (i = 0; i <= 26; i++) {
          ang = (i / 26) * Math.PI * 2;
          var kel = 0.22 * Math.sin(6 * ang - t * 5.6 + lb);
          pts.push([
            rSide + (1.25 + kel) * Math.cos(ang + phB * 0.4),
            1.45 * Math.sin(ang + t * 1.4 + lb * 0.6),
            (1.25 + kel) * Math.sin(ang + phB * 0.4)
          ]);
        }
        b.pushRibbon(pts, 0.052, lb % 2 ? [0.16, 0.48, 0.98] : [0.24, 0.68, 1.00], 2, 5, false);
        anchors.push(pts[0]);
      }
      var nCusps = 5;
      for (k = 0; k < nCusps; k++) {
        var ca = k * 1.45 + t * 0.7, cusp = [1.05 * Math.cos(ca), 1.05 * Math.sin(ca * 1.3), 1.05 * Math.sin(ca)];
        b.pushSphere(cusp[0], cusp[1], cusp[2], 0.16 + 0.04 * Math.sin(t * 6 + k), [0.98, 0.99, 1.00], 1.0, 9, 12, false);
        b.pushArrow(cusp, [0.78 * Math.cos(ca + 1.2), 0.58 * Math.sin(t * 3 + k), 0.78 * Math.sin(ca + 1.2)], 1.0, [0.98, 0.16, 0.18], 0.055, false);
        b.addPick(cusp, "Vortex Reconnection Cusp #" + (k + 1), "δ(t) ~ √(κ|t-t₀|)");
      }
      legend = [{ color: "#3b82f6", label: "Blue Kelvin-Wave Vortex Loops" }, { color: "#ffffff", label: "Reconnection Cusp" }, { color: "#ef4444", label: "Velocity Burst v_rec" }];
      cam = TURBULENCE_EXHIBITS[2].defaultCam;
    } else if (reg === "vortex_funnel") {
      var rings = Math.round(18 * qs), perRing = Math.round(24 * qs);
      for (i = 0; i < rings; i++) {
        var uF = i / Math.max(1, rings - 1);
        var zDepth = -3.6 + uF * 6.2;
        var radF = 0.62 + 2.65 * Math.pow(uF, 1.45);
        var omega = 1.6 / Math.max(0.28, radF * radF * 0.35);
        var colF = plasmaCol(1 - uF, okabe);
        var sizeP = 0.045 + 0.085 * uF;
        for (j = 0; j < perRing; j++) {
          ang = (j / perRing) * Math.PI * 2 + uF * 1.4 - t * omega * 0.45;
          var xF = radF * Math.cos(ang), yF = radF * Math.sin(ang);
          b.pushParticleOcta(xF, yF, zDepth, sizeP, colF, 1.0, "glow");
        }
      }
      b.pushRing([0, 0, -2.8], [0, 0, 1], 0.68, 0.032, [0.22, 0.88, 1.0], 24, 5, "glow");
      b.addPick([0, 0, -2.5], "Quantized Vortex Core (r ~ ξ)", "v_θ = κ / (2π r)");
      anchors = [[0, 0, -2.5], [1.8, 1.2, 2.0], [-1.8, -1.2, 2.0]];
      legend = [{ color: "#6366f1", label: "Core Transition r ~ ξ" }, { color: "#d946ef", label: "Irrotational Swirl v_θ ∝ 1/r" }, { color: "#22d3ee", label: "Outer Superfluid Bath" }];
      cam = TURBULENCE_EXHIBITS[3].defaultCam;
    } else {
      /* dark_soliton */
      var xNotch = 1.75 * Math.sin(t * 1.65);
      b.pushOpenCylinder([-3.6, 0, 0], [3.6, 0, 0], 1.12, [0.16, 0.72, 0.96], 0.92, 16, true);
      b.pushRing([-3.6, 0, 0], [1, 0, 0], 1.12, 0.04, [0.22, 0.86, 1.0], 22, 5, "glow");
      b.pushRing([3.6, 0, 0], [1, 0, 0], 1.12, 0.04, [0.22, 0.86, 1.0], 22, 5, "glow");
      b.pushRing([xNotch, 0, 0], [1, 0, 0], 1.18, 0.16, [0.98, 0.22, 0.56], 24, 7, "glow");
      b.pushSphere(xNotch, 0, 0, 0.58, [0.98, 0.18, 0.42], 1.0, 10, 12, "glow");
      b.addPick([xNotch, 0, 0], "Dark Soliton π-Phase Notch", "x(t) = " + fmt(xNotch, 2) + " ξ");
      anchors = [[xNotch, 0, 0], [-2.5, 0, 0], [2.5, 0, 0]];
      legend = [{ color: "#38bdf8", label: "GPE Condensate Waveguide" }, { color: "#f43f5e", label: "π-Phase Soliton Notch" }, { color: "#c084fc", label: "Phonon Dispersion Rings" }];
      cam = TURBULENCE_EXHIBITS[4].defaultCam;
    }

    invariants = [
      { label: "Vinen Vortex Density L", value: fmt(vm.lSteady, 2), unit: "RK4 steady" },
      { label: "Inertial / Kelvin Cascade", value: "k^{-5/3} → k^{-3}", unit: "Dual slope" },
      { label: "Crossover Scale k_ℓ", value: fmt(vm.kEll, 3), unit: "ξ⁻¹ (Spacing " + fmt(vm.spacing, 2) + ")" },
      { label: "Reconnection Rate Γ_rec", value: fmt(vm.reconn, 2), unit: "GPE Δ‖ψ‖ < 1e-13" }
    ];
    var exMeta = findExhibit(reg);
    return {
      anchors: anchors, cameraHint: cam,
      title: exMeta.title, formula: exMeta.formulaText, guide: exMeta.lawSummary,
      invariants: invariants, legend: legend
    };
  }

  function buildShowcaseScene(b, deck, modeId, params, simT, okabe, quality) {
    if (deck === "turbulence") return buildTurbulence(b, modeId, params, simT, okabe, quality);
    return buildPhenomenon(b, modeId, params, simT, okabe, quality);
  }

  var api = {
    THEORY_EXHIBITS: THEORY_EXHIBITS,
    TURBULENCE_EXHIBITS: TURBULENCE_EXHIBITS,
    findExhibit: findExhibit,
    buildPhenomenon: buildPhenomenon,
    buildTurbulence: buildTurbulence,
    buildShowcaseScene: buildShowcaseScene,
    spectralCol: spectralCol,
    plasmaCol: plasmaCol,
    becCol: becCol
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.AqlQuantumShowcase = api;
})(typeof window !== "undefined" ? window : globalThis);
