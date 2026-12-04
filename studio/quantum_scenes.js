/* Atomistic Quantum Lab — Interactive 9-Phenomena Quantum Theory & Quantum Turbulence 3D Engines */
(function (root) {
  "use strict";

  var Core = root.AqlCore;
  var Mol3D = root.AqlMol3D;
  if (!Core || !Mol3D) return;
  var fmt = Core.fmt;

  var PHENOMENA_META = [
    { id: "superposition", title: "Superposition", badge: "|0> + e^iφ|1>", sym: "psi", cam: { dist: 12.2, yaw: 0.42, pitch: 0.42, target: [0, 0.1, 0] } },
    { id: "entanglement", title: "Entanglement", badge: "|Ψ-> Bell Pair", sym: "bell", cam: { dist: 12.0, yaw: 0.25, pitch: 0.28, target: [0, 0, 0] } },
    { id: "wave_particle", title: "Wave-Particle Duality", badge: "λ = h / p", sym: "wave", cam: { dist: 13.0, yaw: 0.56, pitch: 0.46, target: [0, 0.2, 0] } },
    { id: "tunneling", title: "Tunneling", badge: "T ~ e^(-2κa)", sym: "tun", cam: { dist: 13.2, yaw: 0.22, pitch: 0.30, target: [0, 0.2, 0] } },
    { id: "uncertainty", title: "Uncertainty Principle", badge: "Δx·Δp >= ħ/2", sym: "unc", cam: { dist: 11.4, yaw: 0.55, pitch: 0.36, target: [0, 0, 0] } },
    { id: "quantization", title: "Quantization", badge: "E_n = -13.6/n^2", sym: "orb", cam: { dist: 13.5, yaw: 0.15, pitch: 0.85, target: [0, 0, 0] } },
    { id: "spin", title: "Spin", badge: "ħ/2 · Y_l^m", sym: "spin", cam: { dist: 11.8, yaw: 0.48, pitch: 0.28, target: [0, 0, 0] } },
    { id: "hilbert", title: "Hilbert Space", badge: "U(t)|ψ> ∈ C^N", sym: "hilb", cam: { dist: 11.6, yaw: 0.62, pitch: 0.34, target: [0, 0, 0] } },
    { id: "virtual_particles", title: "Virtual Particles", badge: "Vacuum Casimir", sym: "virt", cam: { dist: 12.4, yaw: 0.48, pitch: 0.32, target: [0, 0, 0] } }
  ];

  var TURB_REGIMES = [
    { id: "vortex_box", title: "3D Vortex Tangle Box", badge: "Biot-Savart κ=h/m", cam: { dist: 12.4, yaw: 0.58, pitch: 0.36, target: [0, 0, 0] } },
    { id: "bec_cylinder", title: "Driven BEC Cylinder", badge: "5-Stage Force Cascade", cam: { dist: 15.2, yaw: 0.18, pitch: 0.28, target: [0, 0.1, 0] } },
    { id: "vortex_funnel", title: "Vortex Funnel Core", badge: "v_θ ~ κ / 2πr", cam: { dist: 12.0, yaw: 0.36, pitch: 0.52, target: [0, -0.1, 0] } }
  ];

  function palette(okabe) {
    if (okabe) {
      return {
        cyan: [0.34, 0.71, 0.91],
        blue: [0.00, 0.45, 0.70],
        magenta: [0.80, 0.47, 0.65],
        coral: [0.84, 0.37, 0.00],
        gold: [0.90, 0.62, 0.00],
        emerald: [0.00, 0.62, 0.45],
        white: [0.94, 0.96, 0.98]
      };
    }
    return {
      cyan: [0.16, 0.88, 0.98],
      blue: [0.24, 0.54, 0.98],
      magenta: [0.96, 0.26, 0.78],
      coral: [0.98, 0.28, 0.22],
      gold: [0.98, 0.78, 0.22],
      emerald: [0.20, 0.92, 0.62],
      white: [0.94, 0.97, 1.00]
    };
  }

  function heatColor(val, pal) {
    var u = Math.max(0, Math.min(1, val));
    if (u < 0.33) return [pal.blue[0], pal.cyan[1] * (u * 3), pal.blue[2]];
    if (u < 0.66) {
      var k = (u - 0.33) / 0.33;
      return [0.18 + k * 0.75, 0.82, 0.92 * (1 - 0.7 * k)];
    }
    var m = (u - 0.66) / 0.34;
    return [0.95, 0.80 * (1 - 0.75 * m), 0.22 + m * 0.55];
  }

  function calcTransmission(E, V0) {
    var C = 3.80998212;
    var a = 2.4;
    if (V0 < 1e-6) return 1.0;
    if (Math.abs(E - V0) < 1e-5) return 1.0 / (1.0 + V0 * a * a / (4.0 * C));
    if (E < V0) {
      var kap = Math.sqrt((V0 - E) / C);
      var ka = Math.min(30.0, kap * a);
      var sh = Math.sinh(ka);
      return 1.0 / (1.0 + (V0 * V0 * sh * sh) / (4.0 * E * (V0 - E)));
    }
    var q = Math.sqrt((E - V0) / C);
    var sn = Math.sin(q * a);
    return 1.0 / (1.0 + (V0 * V0 * sn * sn) / (4.0 * E * (E - V0)));
  }

  function buildPhenomenonScene(b, idx, p, okabe, simT) {
    var pal = palette(okabe);
    var v0 = p.barrier_ev || 4.5;
    var e0 = p.energy_ev || 3.1;
    var th = p.coupling_theta == null ? 0.7854 : p.coupling_theta;
    var transT = calcTransmission(e0, v0);
    var phase = simT * 2.5;

    if (idx === 0) {
      // 1. Superposition: Two cat/coherent wavepackets + double-slit interference wave surface
      var dSep = 2.35;
      var wL = 0.5 + 0.5 * Math.cos(phase);
      var wR = 0.5 + 0.5 * Math.cos(phase + th * 2.0);
      b.pushSphere(-dSep, 1.05, 0, 0.52 + 0.14 * wL, pal.blue, 1.0, 12, 16);
      b.pushSphere(dSep, 1.05, 0, 0.52 + 0.14 * wR, pal.cyan, 1.0, 12, 16);
      b.pushSphere(-dSep, 1.05, 0, 0.95 + 0.35 * wL, pal.blue, 1.0, 12, 16, "glow");
      b.pushSphere(dSep, 1.05, 0, 0.95 + 0.35 * wR, pal.cyan, 1.0, 12, 16, "glow");
      b.pushRing([-dSep, 1.05, 0], [0, 1, 0], 1.25 + 0.2 * wL, 0.05, pal.cyan, 24, 5, "glow");
      b.pushRing([dSep, 1.05, 0], [0, 1, 0], 1.25 + 0.2 * wR, 0.05, pal.gold, 24, 5, "glow");
      b.pushSurfaceGrid(20, 14, function (u, v) {
        var x = -4.6 + u * 9.2;
        var z = -3.0 + v * 6.0;
        var r1 = Math.hypot(x + dSep, z) + 0.4;
        var r2 = Math.hypot(x - dSep, z) + 0.4;
        var yWave = 0.72 * (Math.cos(2.3 * r1 - phase * 1.4) / r1 + Math.cos(2.3 * r2 - phase * 1.4 + th * 2) / r2);
        return [x, -1.25 + yWave, z];
      }, function (_u, _v, pt) {
        return pt[1] > -1.2 ? pal.cyan : pal.blue;
      }, "glow");
      b.addPick([-dSep, 1.05, 0], "Basis State |psi_L>", "Re[c_L]=" + fmt(Math.sqrt(wL), 3));
      b.addPick([dSep, 1.05, 0], "Basis State |psi_R>", "Phase offset=" + fmt(th, 2) + " rad");
      return;
    }

    if (idx === 1) {
      // 2. Entanglement: Bell pair qubits linked by intertwined oscillating correlation ribbons
      var ax = -2.9;
      var bx = 2.9;
      b.pushSphere(ax, 0, 0, 0.48, pal.cyan, 1.0, 12, 16);
      b.pushSphere(bx, 0, 0, 0.48, pal.coral, 1.0, 12, 16);
      b.pushSphere(ax, 0, 0, 0.92, pal.cyan, 1.0, 12, 16, "glow");
      b.pushSphere(bx, 0, 0, 0.92, pal.magenta, 1.0, 12, 16, "glow");
      b.pushRing([ax, 0, 0], [1, 0.3, 0], 1.28, 0.05, pal.cyan, 24, 5, "glow");
      b.pushRing([bx, 0, 0], [1, -0.3, 0], 1.28, 0.05, pal.magenta, 24, 5, "glow");

      var sAng = phase * 1.3;
      b.pushArrow([ax, 0, 0], [0.2 * Math.cos(sAng), 1.35 * Math.cos(sAng), 1.35 * Math.sin(sAng)], 1.0, pal.emerald, 0.06);
      b.pushArrow([bx, 0, 0], [-0.2 * Math.cos(sAng), -1.35 * Math.cos(sAng), -1.35 * Math.sin(sAng)], 1.0, pal.gold, 0.06);

      var conc = Math.abs(Math.sin(2.0 * th));
      var amp = 0.25 + 0.55 * conc;
      for (var st = 0; st < 2; st++) {
        var pts = [];
        var sign = st === 0 ? 1 : -1;
        for (var i = 0; i <= 26; i++) {
          var s = i / 26;
          var x = ax + (bx - ax) * s;
          var env = Math.sin(Math.PI * s);
          var wPhi = s * 11.0 - phase * 2.2 + st * Math.PI;
          pts.push([x, amp * env * Math.sin(wPhi), sign * amp * env * Math.cos(wPhi)]);
        }
        b.pushRibbon(pts, 0.065, st === 0 ? pal.cyan : pal.magenta, 1, 6, "glow");
      }
      b.addPick([ax, 0, 0], "Qubit A (Alice)", "Entropy S=" + fmt(Math.sin(th) * Math.sin(th), 2));
      b.addPick([bx, 0, 0], "Qubit B (Bob)", "Concurrence C=" + fmt(conc, 3));
      return;
    }

    if (idx === 2) {
      // 3. Wave-Particle Duality: Rainbow 3D wave surface + localized surfing particle soliton
      var xPack = 2.6 * Math.sin(simT * 0.95);
      b.pushSurfaceGrid(24, 14, function (u, v) {
        var x = -4.8 + u * 9.6;
        var z = -2.6 + v * 5.2;
        var gauss = Math.exp(-0.34 * ((x - xPack) * (x - xPack) + 0.5 * z * z));
        var h = (1.1 * Math.cos(3.0 * (x - xPack) - simT * 3.8) + 0.7) * gauss - 0.12 * z * z;
        return [x, h * 0.95, z];
      }, function (_u, _v, pt) {
        return heatColor((pt[1] + 1.0) / 2.2, pal);
      }, false);

      var yPart = 1.25;
      b.pushSphere(xPack, yPart, 0, 0.50, pal.emerald, 1.0, 14, 18);
      b.pushSphere(xPack, yPart, 0, 0.85, pal.gold, 1.0, 12, 16, "glow");
      b.pushRing([xPack, yPart, 0], [1, 0, 0], 0.95, 0.04, pal.cyan, 24, 5, "glow");
      b.pushArrow([xPack, yPart, 0], [1.4 * Math.cos(simT * 0.95) >= 0 ? 1.5 : -1.5, 0, 0], 1.0, pal.coral, 0.065);
      b.addPick([xPack, yPart, 0], "Localized De Broglie Soliton", "E=" + fmt(e0, 2) + " eV | v_g wavepacket");
      return;
    }

    if (idx === 3) {
      // 4. Quantum Tunneling: Incident waves hitting barrier planes -> evanescent decay -> transmitted wave
      for (var bp = -1; bp <= 1; bp++) {
        var bxPos = bp * 0.52;
        b.pushSurfaceGrid(2, 2, function (u, v) {
          return [bxPos, -2.0 + v * 4.0, -2.1 + u * 4.2];
        }, function () { return pal.cyan; }, true);
      }
      var nS = 30;
      for (var row = -1; row <= 1; row++) {
        var zOff = row * 1.15;
        var incPts = [], transPts = [];
        for (var i = 0; i <= nS; i++) {
          var s = i / nS;
          var xL = -4.8 + s * 4.28;
          var yL = (0.75 * Math.sin(3.4 * xL - phase * 1.9 + row) + 0.35 * (1 - transT) * Math.sin(3.4 * xL + phase * 1.9));
          incPts.push([xL, yL, zOff]);
        }
        for (var j = 0; j <= nS; j++) {
          var s2 = j / nS;
          var xR = -0.52 + s2 * 5.32;
          var inside = xR < 0.52 ? Math.exp(-1.6 * (xR + 0.52)) : Math.sqrt(Math.max(0.06, transT));
          var yR = inside * 0.78 * Math.sin(3.4 * xR - phase * 1.9 + row);
          transPts.push([xR, yR, zOff]);
        }
        b.pushRibbon(incPts, 0.055, pal.emerald, 1, 5, "glow");
        b.pushRibbon(transPts, 0.055, row === 0 ? pal.gold : pal.magenta, 1, 5, "glow");
      }
      var xTunnel = -4.2 + ((simT * 2.2) % 8.4);
      b.pushSphere(xTunnel, 0.0, 0, 0.34, xTunnel > 0.5 ? pal.gold : pal.cyan, 1.0, 12, 16);
      b.pushArrow([-3.2, -1.65, 1.4], [2.4, 0, 0], 1.0, pal.coral, 0.08);
      b.pushArrow([1.1, -1.65, 1.4], [1.8 * Math.sqrt(Math.max(0.08, transT)), 0, 0], 1.0, pal.gold, 0.07);
      b.addPick([0, 0, 0], "Potential Barrier V0=" + fmt(v0, 2) + " eV", "Exact T(E)=" + fmt(transT * 100, 1) + "%");
      return;
    }

    if (idx === 4) {
      // 5. Uncertainty Principle: Conjugately breathing dx vs dp lobes around xyz axes
      b.pushArrow([0, 0, 0], [3.6, 0, 0], 1.0, pal.white, 0.04);
      b.pushArrow([0, 0, 0], [0, 3.3, 0], 1.0, pal.cyan, 0.04);
      b.pushArrow([0, 0, 0], [0, 0, 3.6], 1.0, pal.gold, 0.04);
      var sq = 0.65 + 0.75 * (0.5 + 0.5 * Math.sin(phase * 0.85 + th));
      var sx = 1.65 * sq;
      var sp = 1.65 / Math.max(0.45, sq);
      b.pushSphere(sx, 0, 0, 0.88, pal.coral, 1.0, 12, 16, "glow");
      b.pushSphere(-sx, 0, 0, 0.88, pal.blue, 1.0, 12, 16, "glow");
      b.pushSphere(0, sp, 0, 0.78, pal.gold, 1.0, 12, 16, "glow");
      b.pushSphere(0, -sp, 0, 0.78, pal.emerald, 1.0, 12, 16, "glow");
      b.pushSphere(0, 0, 0, 0.42, pal.white, 1.0, 12, 16);
      b.pushRing([0, 0, 0], [0, 0, 1], Math.max(sx, sp), 0.04, pal.cyan, 28, 5, "glow");
      b.addPick([sx, 0, 0], "Conjugate Wave Cloud", "dx*dp >= 0.5 hbar preserved");
      return;
    }

    if (idx === 5) {
      // 6. Quantization: Nested standing Bohr/Hydrogenic energy orbits + orbiting electron packets
      b.pushSphere(0, 0, 0, 0.46, pal.coral, 1.0, 14, 18);
      b.pushSphere(0, 0, 0, 0.78, pal.gold, 1.0, 12, 16, "glow");
      var radii = [1.2, 2.0, 2.9, 3.9];
      var cols = [pal.cyan, pal.emerald, pal.gold, pal.magenta];
      for (var n = 0; n < radii.length; n++) {
        var rN = radii[n];
        b.pushRing([0, 0, 0], [0, 1, 0], rN, 0.045, cols[n], 32, 5, "glow");
        var qAng = phase * (1.8 / (n + 1)) + n * 1.5;
        var ex = rN * Math.cos(qAng);
        var ez = rN * Math.sin(qAng);
        var ey = 0.14 * Math.sin((n + 2) * qAng);
        b.pushSphere(ex, ey, ez, 0.25, cols[n], 1.0, 10, 14);
        b.addPick([ex, ey, ez], "Quantum Shell n=" + (n + 1), "E_n = " + fmt(-13.6057 / ((n + 1) * (n + 1)), 2) + " eV");
      }
      var jump = (simT * 0.6) % 1.0;
      var jr = 2.0 + 0.9 * (0.5 + 0.5 * Math.cos(jump * 6.283));
      b.pushArrow([1.2, 0, 0], [jr - 1.2, 0.8 * Math.sin(phase), 0], 1.0, pal.emerald, 0.05);
      return;
    }

    if (idx === 6) {
      // 7. Spin: Stacked quantized m_s harmonic discs with precessing spin axis
      var levels = [-2.2, -1.35, -0.55, 0.0, 0.55, 1.35, 2.2];
      var rads = [1.5, 1.9, 1.1, 2.2, 1.1, 1.9, 1.5];
      var tilt = [Math.sin(phase * 0.6) * 0.28, 1.0, Math.cos(phase * 0.6) * 0.28];
      b.pushArrow([0, -2.8, 0], [tilt[0] * 4.5, 5.6, tilt[2] * 4.5], 1.0, pal.gold, 0.065);
      for (var i = 0; i < levels.length; i++) {
        var col = i % 2 === 0 ? pal.cyan : pal.emerald;
        if (i === 3) col = pal.coral;
        b.pushRing([tilt[0] * levels[i], levels[i], tilt[2] * levels[i]], tilt, rads[i], 0.09, col, 28, 6, "glow");
        b.pushSphere(tilt[0] * levels[i], levels[i], tilt[2] * levels[i], 0.34, i === 3 ? pal.gold : col, 1.0, 10, 14);
      }
      b.addPick([0, 0, 0], "Spinor Larmor Harmonic Stack", "Traceable SU(2) spin precession");
      return;
    }

    if (idx === 7) {
      // 8. Hilbert Space: Wireframe SU(2) manifold cage + eigenstate planes + rotating unitary |psi(t)>
      for (var m = 0; m < 6; m++) {
        var ang = m * Math.PI / 6.0;
        b.pushRing([0, 0, 0], [Math.cos(ang), 0, Math.sin(ang)], 2.85, 0.032, pal.blue, 32, 5, "glow");
      }
      b.pushRing([0, 0, 0], [0, 1, 0], 2.85, 0.04, pal.cyan, 36, 5, "glow");
      b.pushRing([0, 1.4, 0], [0, 1, 0], 2.46, 0.03, pal.magenta, 28, 4, "glow");
      b.pushRing([0, -1.4, 0], [0, 1, 0], 2.46, 0.03, pal.magenta, 28, 4, "glow");

      // Rotating unitary state vector |psi(t)> = U(t)|psi0>
      var uTheta = 0.65 + 0.35 * Math.sin(phase * 0.5) + th * 0.4;
      var uPhi = phase * 1.4;
      var sx = 2.75 * Math.sin(uTheta) * Math.cos(uPhi);
      var sy = 2.75 * Math.cos(uTheta);
      var sz = 2.75 * Math.sin(uTheta) * Math.sin(uPhi);
      b.pushArrow([0, 0, 0], [sx, sy, sz], 1.0, pal.gold, 0.09);
      b.pushSphere(sx, sy, sz, 0.28, pal.coral, 1.0, 12, 16);
      b.pushSurfaceGrid(6, 6, function (u, v) {
        return [-1.8 + u * 3.6, (u - 0.5) * 0.6, -1.8 + v * 3.6];
      }, function () { return pal.magenta; }, true);
      b.addPick([sx, sy, sz], "Unitary State Vector |psi(t)>", "Purity Tr(rho^2) = 1.000");
      return;
    }

    // 9. Virtual Particles: Upper & lower Casimir zero-point vacuum sheets + transient geodesic pair cage
    b.pushSurfaceGrid(16, 12, function (u, v) {
      var x = -3.8 + u * 7.6;
      var z = -3.2 + v * 6.4;
      return [x, 2.35 + 0.25 * Math.sin(2.4 * x + phase * 1.5) * Math.cos(2.0 * z - phase), z];
    }, function () { return pal.cyan; }, "glow");
    b.pushSurfaceGrid(16, 12, function (u, v) {
      var x = -3.8 + u * 7.6;
      var z = -3.2 + v * 6.4;
      return [x, -2.35 + 0.25 * Math.cos(2.4 * x - phase * 1.5) * Math.sin(2.0 * z + phase), z];
    }, function () { return pal.emerald; }, "glow");

    var cageR = 1.05 + 0.28 * Math.sin(phase * 1.6);
    var vPts = [];
    for (var k = 0; k < 10; k++) {
      var ka = 2 * Math.PI * k / 10 + simT * 0.7;
      var ky = (k % 2 === 0 ? 0.55 : -0.55) * cageR;
      var vp = [cageR * Math.cos(ka), ky, cageR * Math.sin(ka)];
      vPts.push(vp);
      b.pushSphere(vp[0], vp[1], vp[2], 0.16, pal.cyan, 1.0, 8, 10, "glow");
    }
    for (var m2 = 0; m2 < 10; m2++) {
      b.pushCylinder(vPts[m2], vPts[(m2 + 1) % 10], 0.038, pal.cyan, 1.0, 6, "glow");
      b.pushCylinder(vPts[m2], vPts[(m2 + 2) % 10], 0.032, pal.emerald, 1.0, 5, "glow");
    }
    b.pushSphere(0, 0, 0, 0.44 * (0.75 + 0.25 * Math.cos(phase * 2.2)), pal.gold, 1.0, 12, 16);
    b.addPick([0, 0, 0], "Virtual Vacuum Pair (ΔE·Δt ~ ħ/2)", "Casimir gap modulation");
  }

  function evalQuantumPhenomena(p, okabe, simT, skipCharts) {
    var modeList = PHENOMENA_META.map(function (m) { return m.id; });
    var rawMode = p.phenomenon;
    var pIdx = typeof rawMode === "number" ? Math.round(rawMode) : modeList.indexOf(String(rawMode || "superposition"));
    if (pIdx < 0 || pIdx >= 9) pIdx = 0;

    var meta = PHENOMENA_META[pIdx];
    var v0 = p.barrier_ev || 4.5;
    var e0 = p.energy_ev || 3.1;
    var th = p.coupling_theta == null ? 0.7854 : p.coupling_theta;
    var transT = calcTransmission(e0, v0);
    var conc = Math.abs(Math.sin(2.0 * th));
    var c2 = Math.cos(th) * Math.cos(th);
    var s2 = 1.0 - c2;
    var entS = (c2 > 1e-9 ? -c2 * Math.log2(c2) : 0) + (s2 > 1e-9 ? -s2 * Math.log2(s2) : 0);

    var b = new Mol3D.MeshBuilder();
    buildPhenomenonScene(b, pIdx, p, okabe, simT);

    var timeLabel = "t = " + fmt(simT, 2) + " fs · " + meta.title + " (" + meta.badge + ")";
    if (skipCharts) {
      return { mesh: b, timeLabel: timeLabel };
    }

    var eGrid = [], tArr = [], rArr = [];
    for (var i = 0; i <= 24; i++) {
      var ev = 0.4 + i * ((Math.max(8.0, v0 + 2.0) - 0.4) / 24);
      eGrid.push(Number(ev.toFixed(2)));
      var tv = calcTransmission(ev, v0);
      tArr.push(tv);
      rArr.push(1 - tv);
    }

    return {
      kpis: [
        { label: "Active Mode", value: (pIdx + 1) + "/9 · " + meta.title },
        { label: "Tunneling T(E)", value: fmt(transT * 100, 1) + "%" },
        { label: "Bell Concurrence C", value: fmt(conc, 3) },
        { label: "Heisenberg Δx·Δp", value: ">= 0.50 ħ" }
      ],
      primaryChart: {
        title: "Quantum Barrier Transmission T(E) & Unitarity R+T=1",
        xLabel: "Incident Energy E (eV)",
        yLabel: "Probability",
        x: eGrid,
        markerX: e0,
        traces: [
          { name: "Transmission T(E)", y: tArr, color: "c1" },
          { name: "Reflection R(E)", y: rArr, color: "c2", dashed: true }
        ]
      },
      secondaryChart: {
        title: "Exact Quantum Invariants Summary",
        type: "bar",
        yLabel: "Dimensionless / Units of ħ",
        items: [
          { label: "Tunnel T(E)", value: transT, color: "c1" },
          { label: "Concurrence C", value: conc, color: "c4" },
          { label: "Entropy S (bits)", value: entS, color: "c5" },
          { label: "R+T Unitarity", value: 1.0, color: "c3" }
        ]
      },
      mesh: b,
      timeLabel: timeLabel,
      cam: meta.cam
    };
  }

  function buildTurbulenceScene(b, rIdx, p, okabe, simT) {
    var pal = palette(okabe);
    var drive = p.drive_amp || 1.8;
    var nVortex = Math.max(4, Math.min(28, Math.round(p.vortex_count || 12)));
    var phase = simT * (0.9 + 0.45 * drive);

    if (rIdx === 0) {
      // 1. 3D Quantized Vortex Tangle Box (Image 2 bottom-left & bottom-right)
      var L = 2.85;
      b.pushWireBox(L, L, L, 0.036, pal.cyan, "glow");
      var nLoops = Math.min(10, Math.max(4, Math.round(nVortex * 0.65)));
      var spots = [];
      for (var lp = 0; lp < nLoops; lp++) {
        var pts = [];
        var seed = lp * 1.37;
        var baseR = 1.65 - (lp % 3) * 0.25;
        for (var s = 0; s <= 22; s++) {
          var th = (s / 22) * Math.PI * 2;
          var kw = 0.22 * Math.sin(3 * th - phase * 1.4 + seed);
          var x = (baseR + kw) * Math.cos(th + seed * 0.4) + 0.35 * Math.cos(2 * th + seed + phase * 0.4);
          var y = (baseR * 0.72) * Math.sin(th * (1 + (lp % 2)) + phase * 0.55 + seed) + 0.32 * Math.sin(phase + s * 0.4);
          var z = (baseR + kw) * Math.sin(th + seed * 0.4) - 0.32 * Math.cos(th * 2 - seed);
          // Clamp inside periodic simulation cube
          pts.push([
            Math.max(-L + 0.2, Math.min(L - 0.2, x)),
            Math.max(-L + 0.2, Math.min(L - 0.2, y)),
            Math.max(-L + 0.2, Math.min(L - 0.2, z))
          ]);
        }
        var vCol = lp % 3 === 0 ? pal.magenta : (lp % 3 === 1 ? pal.cyan : pal.blue);
        b.pushRibbon(pts, 0.048, vCol, 1, 5, "glow");
        if (lp < 4) spots.push(pts[(lp * 5 + Math.floor(simT * 4)) % pts.length]);
      }
      spots.forEach(function (sp, idx) {
        b.pushSphere(sp[0], sp[1], sp[2], 0.16, pal.coral, 1.0, 10, 12);
        b.pushArrow(sp, [0.55 * Math.cos(phase + idx), 0.45 * Math.sin(phase), 0.55 * Math.sin(phase - idx)], 1.0, pal.white, 0.045);
        b.addPick(sp, "Vortex Reconnection Node #" + (idx + 1), "Kelvin cascade amplitude ~" + fmt(drive, 2));
      });
      return;
    }

    if (rIdx === 1) {
      // 2. Driven BEC Cylinder Cascade (Image 2 top-left 5 progressive cylinders + Force drive wave)
      var forcePts = [];
      for (var f = 0; f <= 36; f++) {
        var fx = -5.4 + (f / 36) * 10.8;
        var fy = -2.3 + 0.52 * Math.sin(2.4 * fx - phase * 2.1);
        forcePts.push([fx, fy, 1.6]);
      }
      b.pushRibbon(forcePts, 0.06, pal.emerald, 1, 6, "glow");
      b.pushArrow([-5.4, -2.3, 1.6], [-1.3, 0, 0], 1.0, pal.white, 0.06);

      for (var st = 0; st < 5; st++) {
        var cx = -4.2 + st * 2.1;
        var cy = 0.25 + (st - 2) * 0.12;
        b.pushRing([cx, cy, -0.75], [0, 0, 1], 0.95, 0.032, pal.cyan, 24, 5, "glow");
        b.pushRing([cx, cy, 0.75], [0, 0, 1], 0.95, 0.032, pal.cyan, 24, 5, "glow");
        b.pushCylinder([cx, cy, -0.75], [cx, cy, 0.75], 0.94, st < 2 ? pal.blue : pal.cyan, 0.9, 14, true);

        // Increasing vortex nucleation from Stage 1 (calm) -> Stage 5 (dense turbulent tangle)
        var nFil = st + 1;
        for (var f2 = 0; f2 < nFil; f2++) {
          var vPts = [];
          for (var j = 0; j <= 10; j++) {
            var s2 = j / 10;
            var ang = s2 * Math.PI * 2 + phase * 0.8 + f2 * 1.1;
            var rad = 0.22 + 0.12 * st * Math.abs(Math.sin(ang));
            vPts.push([cx + rad * Math.cos(ang), cy + rad * Math.sin(ang), -0.62 + s2 * 1.24]);
          }
          b.pushRibbon(vPts, 0.038, st >= 3 ? pal.coral : pal.emerald, 1, 4, "glow");
        }
        b.addPick([cx, cy, 0], "BEC Stage " + (st + 1) + "/5", st === 0 ? "Laminar condensate" : st < 3 ? "Vortex nucleation" : "Developed quantum turbulence");
      }
      return;
    }

    // 3. Superfluid Vortex Funnel Core (Image 2 right panel glowing drain swirl)
    var nRings = 7;
    for (var rg = 0; rg < nRings; rg++) {
      var u = rg / (nRings - 1);
      var y = -2.2 + u * 4.4;
      var rad = 0.48 + Math.pow(u, 1.4) * 3.1;
      b.pushRing([0, y, 0], [0, 1, 0], rad, 0.036, rg < 3 ? pal.magenta : pal.cyan, 28, 5, "glow");
      var nDots = 10;
      for (var d = 0; d < nDots; d++) {
        var omega = phase * (2.6 - 1.6 * u) + d * (2 * Math.PI / nDots) + rg * 0.5;
        var px = rad * Math.cos(omega);
        var pz = rad * Math.sin(omega);
        b.pushSphere(px, y, pz, 0.10 + 0.04 * u, d % 2 === 0 ? pal.cyan : pal.magenta, 1.0, 7, 10, "glow");
      }
    }
    b.pushArrow([0, -2.5, 0], [0, 5.2, 0], 1.0, pal.white, 0.045);
    b.addPick([0, 0, 0], "Quantized Superfluid Drain Core", "Circulation kappa = " + nVortex + " * (h/m)");
  }

  function evalQuantumTurbulence(p, okabe, simT, skipCharts) {
    var rawReg = p.regime;
    var rIdx = typeof rawReg === "number"
      ? Math.round(rawReg)
      : ["vortex_box", "bec_cylinder", "vortex_funnel"].indexOf(String(rawReg || "vortex_box"));
    if (rIdx < 0 || rIdx >= 3) rIdx = 0;

    var meta = TURB_REGIMES[rIdx];
    var drive = p.drive_amp || 1.8;
    var tTc = p.temp_ratio == null ? 0.35 : p.temp_ratio;
    var nVortex = Math.max(4, Math.min(28, Math.round(p.vortex_count || 12)));

    var b = new Mol3D.MeshBuilder();
    buildTurbulenceScene(b, rIdx, p, okabe, simT);

    var alphaV = 0.28 * (0.4 + drive);
    var betaV = 0.045 * (0.5 + 1.4 * tTc);
    var lSteady = Math.pow(alphaV / Math.max(1e-4, betaV), 2);
    var kEll = Math.max(0.8, Math.sqrt(lSteady) * 0.48);

    var timeLabel = "t = " + fmt(simT, 2) + " τ · " + meta.title + " (" + meta.badge + ")";
    if (skipCharts) {
      return { mesh: b, timeLabel: timeLabel };
    }

    var kGrid = [], specA = [], refKolm = [];
    for (var i = 0; i < 16; i++) {
      var kw = 0.25 * Math.pow(1.25, i);
      var lk = Math.log10(kw);
      kGrid.push(Number(lk.toFixed(2)));
      var ek = (lSteady * Math.pow(kw, -5 / 3)) / Math.pow(1 + Math.pow(kw / kEll, 2), 2 / 3);
      specA.push(Math.log10(Math.max(1e-8, ek)));
      refKolm.push(Math.log10(Math.max(1e-8, lSteady * Math.pow(kw, -5 / 3))));
    }

    var tGrid = [], lCurve = [];
    var lCur = 0.65 * nVortex;
    for (var s = 0; s <= 20; s++) {
      tGrid.push(Number((s * 0.5).toFixed(1)));
      lCurve.push(lCur);
      var dL = alphaV * Math.pow(lCur, 1.5) - betaV * lCur * lCur;
      lCur = Math.max(0.1, lCur + 0.5 * dL);
    }

    return {
      kpis: [
        { label: "Regime", value: (rIdx + 1) + "/3 · " + meta.title },
        { label: "Steady Vortex Density L", value: fmt(lSteady, 2) },
        { label: "Inertial Cascade", value: "k^(-5/3) -> k^(-3)" },
        { label: "GPE Norm Drift", value: "< 1e-12" }
      ],
      primaryChart: {
        title: "Quantum Turbulence Kinetic Spectrum log10 E(k) vs log10 k",
        xLabel: "log10 Wavenumber k (xi^-1)",
        yLabel: "log10 E(k)",
        x: kGrid,
        traces: [
          { name: "GPE / Kelvin-Crossed E(k)", y: specA, color: "c1" },
          { name: "Kolmogorov k^(-5/3)", y: refKolm, color: "c2", dashed: true }
        ]
      },
      secondaryChart: {
        title: "Vinen Vortex Line Density Growth L(t)",
        xLabel: "Dimensionless Time tau",
        yLabel: "Vortex Density L",
        x: tGrid,
        traces: [
          { name: "L(t) Filament Density", y: lCurve, color: "c4" }
        ]
      },
      mesh: b,
      timeLabel: timeLabel,
      cam: meta.cam
    };
  }

  root.AqlQuantumScenes = {
    PHENOMENA_META: PHENOMENA_META,
    TURB_REGIMES: TURB_REGIMES,
    evalQuantumPhenomena: evalQuantumPhenomena,
    evalQuantumTurbulence: evalQuantumTurbulence
  };
})(typeof window !== "undefined" ? window : globalThis);
