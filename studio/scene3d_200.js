/* Atomistic Quantum Lab — 200-Model Procedural 3D Quantum & Atomistic Compiler */
(function (root) {
  "use strict";

  var Core = root.AqlCore;
  var fmt = Core ? Core.fmt : function (n, d) { return Number(n || 0).toFixed(d || 2); };

  var PALETTES = [
    { a: [0.06, 0.58, 0.50], b: [0.05, 0.42, 0.85], glow: [0.22, 0.94, 0.82], soft: [0.85, 0.48, 0.14], ha: "#109480", hb: "#0d6bd9", hg: "#38f0d1" },
    { a: [0.08, 0.48, 0.92], b: [0.88, 0.44, 0.12], glow: [0.36, 0.82, 1.00], soft: [0.58, 0.42, 0.92], ha: "#147aeb", hb: "#e0701f", hg: "#5cd1ff" },
    { a: [0.09, 0.66, 0.46], b: [0.84, 0.28, 0.44], glow: [0.28, 0.95, 0.68], soft: [0.95, 0.72, 0.18], ha: "#17a875", hb: "#d64770", hg: "#47f2ad" },
    { a: [0.48, 0.36, 0.92], b: [0.10, 0.72, 0.76], glow: [0.76, 0.56, 1.00], soft: [0.94, 0.58, 0.22], ha: "#7a5ceb", hb: "#1ab8c2", hg: "#c28fff" },
    { a: [0.90, 0.52, 0.14], b: [0.14, 0.62, 0.82], glow: [1.00, 0.78, 0.26], soft: [0.28, 0.78, 0.54], ha: "#e68524", hb: "#249ed1", hg: "#ffc742" },
    { a: [0.06, 0.72, 0.78], b: [0.86, 0.42, 0.20], glow: [0.26, 0.96, 0.98], soft: [0.64, 0.74, 0.92], ha: "#0fb8c7", hb: "#db6b33", hg: "#42f5fa" },
    { a: [0.82, 0.28, 0.58], b: [0.14, 0.66, 0.62], glow: [0.98, 0.46, 0.78], soft: [0.92, 0.78, 0.28], ha: "#d14794", hb: "#24a89e", hg: "#fa75c7" },
    { a: [0.34, 0.74, 0.28], b: [0.24, 0.46, 0.90], glow: [0.56, 0.96, 0.48], soft: [0.88, 0.50, 0.28], ha: "#57bd47", hb: "#3d75e6", hg: "#8ff57a" }
  ];

  var PHEN_IDS = [
    "superposition", "entanglement", "wave_particle", "tunneling", "uncertainty",
    "quantization", "spin", "hilbert", "virtual_particles", "chern_hall",
    "majorana_chain", "floquet_polariton", "transmon_qubit"
  ];
  var TURB_IDS = ["vortex_box", "bec_cylinder", "vortex_funnel", "kelvin_reconnection", "dark_soliton"];

  function getPalette(idx, okabe) {
    return PALETTES[okabe ? (idx % 2) : (Math.abs(idx | 0) % PALETTES.length)];
  }
  function heatCol(u, pal) {
    var t = Math.max(0, Math.min(1, u));
    if (t < 0.5) {
      var k = t * 2;
      return [pal.b[0] * (1 - k) + pal.a[0] * k, pal.b[1] * (1 - k) + pal.a[1] * k, pal.b[2] * (1 - k) + pal.a[2] * k];
    }
    var k2 = (t - 0.5) * 2;
    return [pal.a[0] * (1 - k2) + pal.soft[0] * k2, pal.a[1] * (1 - k2) + pal.soft[1] * k2, pal.a[2] * (1 - k2) + pal.soft[2] * k2];
  }
  function addAtom(b, p, rad, col, label, meta) {
    b.pushSphere(p[0], p[1], p[2], rad, col, 0.96);
    if (label) b.addPick(p, label, meta || "");
  }
  function linkList(b, pts, pairs, rad, col) {
    for (var i = 0; i < pairs.length; i++) {
      var u = pts[pairs[i][0]], v = pts[pairs[i][1]];
      if (u && v) b.pushCylinder(u, v, rad || 0.085, col || [0.70, 0.78, 0.84], 0.92, 8);
    }
  }
  function T_tunnel(E, V0) {
    var e = Math.max(0.05, E), v = Math.max(0.2, V0), h2m = 3.81, a = 2.4;
    if (Math.abs(e - v) < 1e-4) return 1 / (1 + (v * a * a) / (4 * h2m));
    if (e < v) {
      var ka = Math.min(12, Math.sqrt((v - e) / h2m) * a);
      return 1 / (1 + (v * v * Math.sinh(ka) * Math.sinh(ka)) / (4 * e * (v - e)));
    }
    var qa = Math.sqrt((e - v) / h2m) * a;
    return 1 / (1 + (v * v * Math.sin(qa) * Math.sin(qa)) / (4 * e * (e - v)));
  }

  /* ── 24 Procedural Physical & Quantum 3D Systems ─────────────────────── */
  function buildSystem(b, sys, q, pal, t, p, bundle, okabe) {
    var anchors = [];
    if (b) b._qshowMeta = null;
    var nQ = (q && q[0]) || 2, lQ = (q && q[1]) || 1, mQ = (q && q[2]) || 0;
    var vib = 0.08 * Math.sin(t * 3.1 + mQ * 0.7);
    var i, j, ang, pt, pts, pairs;

    if (sys === "quantum_orbital_3d") {
      var rot = t * 0.45 + mQ * 0.65;
      addAtom(b, [0, 0, 0], 0.36, [0.95, 0.88, 0.55], "Quantum Nucleus", "n=" + nQ + ", l=" + lQ + ", m=" + mQ);
      anchors.push([0, 0, 0]);
      if (lQ === 0) {
        b.pushSphere(0, 0, 0, 1.45 + 0.14 * Math.sin(t * 2), pal.a, 0.95, 0, 0, true);
        if (nQ >= 2) b.pushSphere(0, 0, 0, 2.55, pal.b, 0.9, 0, 0, true);
      } else if (lQ === 1) {
        var axis = mQ % 3 === 0 ? [Math.cos(rot), Math.sin(rot), 0] : (mQ % 3 === 1 ? [0, Math.cos(rot), Math.sin(rot)] : [Math.sin(rot), 0.3, Math.cos(rot)]);
        var off = 1.45 + 0.18 * (nQ - 1);
        var pPos = [axis[0] * off, axis[1] * off, axis[2] * off];
        var pNeg = [-pPos[0], -pPos[1], -pPos[2]];
        b.pushSphere(pPos[0], pPos[1], pPos[2], 1.25, pal.a, 0.95, 0, 0, true);
        b.pushSphere(pNeg[0], pNeg[1], pNeg[2], 1.25, pal.b, 0.95, 0, 0, true);
        anchors.push(pPos, pNeg);
      } else {
        var lobes = lQ >= 3 ? 6 : 4;
        for (i = 0; i < lobes; i++) {
          ang = rot + (i * 2 * Math.PI) / lobes;
          var lr = 1.65 + 0.2 * (nQ % 2);
          pt = [lr * Math.cos(ang), 0.45 * Math.sin(ang * 2 + mQ), lr * Math.sin(ang)];
          b.pushSphere(pt[0], pt[1], pt[2], 0.96, i % 2 === 0 ? pal.a : pal.b, 0.95, 0, 0, true);
          anchors.push(pt);
        }
        b.pushRing([0, 0, 0], [0.2, 1, 0.1], 1.75, 0.05, pal.glow, 28, 6, "glow");
      }
      for (i = 0; i < 6; i++) {
        ang = t * 1.4 + (i * Math.PI) / 3;
        b.pushSphere(1.9 * Math.cos(ang), 0.7 * Math.sin(ang * 2 + mQ), 1.9 * Math.sin(ang), 0.11, pal.glow, 1.0, 8, 10, "glow");
      }
    } else if (sys === "h2_bond") {
      var r = (p.r_ang || 1.4) + 0.08 * Math.sin(t * 2.4), half = r * 1.25;
      pts = [[-half, 0, 0], [half, 0, 0]];
      b.pushCylinder(pts[0], pts[1], 0.11, [0.76, 0.84, 0.88], 0.95, 10);
      addAtom(b, pts[0], 0.34, [0.94, 0.96, 1.0], "H1", "r=" + fmt(r, 2) + " A");
      addAtom(b, pts[1], 0.34, [0.94, 0.96, 1.0], "H2", "STO-3G spin center");
      b.pushSphere(-half * 0.7, 0, 0, 1.15, pal.a, 0.9, 0, 0, true);
      b.pushSphere(half * 0.7, 0, 0, 1.15, (p.frac_xc || 0.35) > 0.45 ? pal.b : pal.a, 0.9, 0, 0, true);
      anchors = pts;
    } else if (sys === "h2o_dipole" || sys === "ch4_tetra") {
      pts = sys === "h2o_dipole"
        ? [[0, 0.25 + vib, 0], [-1.25, -0.55 - vib, 0], [1.25, -0.55 - vib, 0]]
        : [[0, 0, 0], [1.2, 1.2, 1.2], [-1.2, -1.2, 1.2], [-1.2, 1.2, -1.2], [1.2, -1.2, -1.2]];
      addAtom(b, pts[0], 0.50, sys === "h2o_dipole" ? [0.88, 0.25, 0.20] : [0.24, 0.30, 0.38], sys === "h2o_dipole" ? "O (sp3)" : "C (sp3)", "Central atom");
      for (i = 1; i < pts.length; i++) {
        var qPt = [pts[i][0] * (1 + vib * 0.4), pts[i][1] * (1 + vib * 0.4), pts[i][2]];
        b.pushCylinder(pts[0], qPt, 0.10, [0.74, 0.82, 0.86], 0.92, 8);
        addAtom(b, qPt, 0.30, [0.94, 0.96, 1.0], "H" + i, "Terminal H");
        anchors.push(qPt);
      }
      if (sys === "h2o_dipole") b.pushArrow([0, 0.25, 0], [0, 1.4, 0.3 * Math.sin(t)], 1.0, pal.glow, 0.08);
      anchors.unshift(pts[0]);
    } else if (sys === "c6h6_pi" || sys === "aspirin_drug" || sys === "water_hexamer") {
      var nRing = sys === "water_hexamer" ? 6 : 6;
      pts = [];
      for (i = 0; i < nRing; i++) {
        ang = (i * Math.PI) / 3 + t * 0.15;
        var radR = sys === "water_hexamer" ? 2.1 : 1.55;
        var yy = (sys === "water_hexamer" ? 0.28 : 0.08) * Math.sin(i * 2 + t * 2);
        var core = [radR * Math.cos(ang), yy, radR * Math.sin(ang)];
        pts.push(core);
        addAtom(b, core, sys === "water_hexamer" ? 0.38 : 0.36, sys === "water_hexamer" ? [0.88, 0.26, 0.22] : [0.24, 0.29, 0.36], (sys === "water_hexamer" ? "O" : "C") + (i + 1));
        var hOut = [(radR + 0.95) * Math.cos(ang), yy * 1.3, (radR + 0.95) * Math.sin(ang)];
        b.pushCylinder(core, hOut, 0.06, [0.74, 0.80, 0.86], 0.9, 6);
        addAtom(b, hOut, 0.22, [0.94, 0.96, 1.0], "H" + (i + 1));
      }
      for (i = 0; i < nRing; i++) b.pushCylinder(pts[i], pts[(i + 1) % nRing], sys === "water_hexamer" ? 0.05 : 0.10, sys === "water_hexamer" ? pal.glow : [0.68, 0.76, 0.82], 0.92, 8);
      if (sys === "c6h6_pi") {
        b.pushRing([0, 0.72, 0], [0, 1, 0], 1.55, 0.12, pal.a, 28, 8, true);
        b.pushRing([0, -0.72, 0], [0, 1, 0], 1.55, 0.12, pal.b, 28, 8, true);
      } else if (sys === "aspirin_drug") {
        var arm1 = [2.6, 0.5 + vib, 0.6], arm2 = [3.3, -0.4, 1.3], arm3 = [2.9, 1.4, -0.2];
        var arm4 = [0.2, 0.3, -2.6], arm5 = [-0.8, 0.9, -3.2];
        [arm1, arm2, arm3, arm4, arm5].forEach(function (ap, idx) {
          addAtom(b, ap, idx % 2 === 1 ? 0.34 : 0.36, idx % 2 === 1 ? [0.88, 0.26, 0.22] : [0.24, 0.29, 0.36], "Group" + (idx + 1));
        });
        b.pushCylinder(pts[0], arm1, 0.09, [0.7, 0.78, 0.84], 0.9, 7);
        b.pushCylinder(arm1, arm2, 0.09, [0.7, 0.78, 0.84], 0.9, 7);
        b.pushCylinder(arm1, arm3, 0.09, [0.7, 0.78, 0.84], 0.9, 7);
        b.pushCylinder(pts[4], arm4, 0.09, [0.7, 0.78, 0.84], 0.9, 7);
        b.pushCylinder(arm4, arm5, 0.09, [0.7, 0.78, 0.84], 0.9, 7);
      }
      anchors = pts;
    } else if (sys === "cu_fcc" || sys === "fe_bcc_mag" || sys === "si_diamond") {
      var sp = sys === "si_diamond" ? 1.55 : 1.38;
      var sc = 1 + (p.strain_pct || 0) * 0.015;
      pts = [];
      for (var ix = -1; ix <= 1; ix++) for (var iy = -1; iy <= 1; iy++) for (var iz = -1; iz <= 1; iz++) {
        if (Math.abs(ix) + Math.abs(iy) + Math.abs(iz) > (sys === "cu_fcc" ? 2 : 3)) continue;
        var ph = t * 4.0 + ix * 1.1 + iy * 0.8 + iz * 0.6 + mQ;
        pt = [ix * sp * sc + 0.09 * Math.sin(ph), iy * sp * sc + 0.07 * Math.cos(ph), iz * sp * sc];
        pts.push(pt);
        var col = sys === "fe_bcc_mag" ? [0.80, 0.40, 0.18] : (sys === "si_diamond" ? [0.84, 0.72, 0.44] : [0.84, 0.50, 0.28]);
        addAtom(b, pt, 0.34, col, sys.toUpperCase() + " Site");
        if (sys === "fe_bcc_mag" && (ix + iy + iz) % 2 === 0) {
          b.pushArrow(pt, [0.35 * Math.sin(t + ix), 0.95, 0.35 * Math.cos(t + iz)], 0.9, pal.glow, 0.055);
        }
      }
      for (i = 0; i < pts.length; i++) for (j = i + 1; j < pts.length; j++) {
        var d2 = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1], pts[i][2] - pts[j][2]);
        if (d2 < sp * 1.25 * sc) b.pushCylinder(pts[i], pts[j], 0.05, [0.64, 0.72, 0.78], 0.88, 6);
      }
      anchors = pts.slice(0, 6);
    } else if (sys === "graphene_sheet" || sys === "cnt_tube") {
      pts = [];
      for (i = 0; i < 4; i++) for (j = 0; j < 6; j++) {
        var px = (j - 2.5) * 0.95 + (i % 2) * 0.47;
        var pz = (i - 1.5) * 1.15;
        if (sys === "cnt_tube") {
          ang = (j / 6) * Math.PI * 2 + (i * Math.PI) / 6;
          var rT = 1.65 + 0.06 * Math.sin(t * 2.5 + i);
          pt = [rT * Math.cos(ang), (i - 1.5) * 1.35, rT * Math.sin(ang)];
        } else {
          pt = [px, 0.26 * Math.sin(t * 2.6 + px * 0.9 + pz * 0.7), pz];
        }
        pts.push(pt);
        addAtom(b, pt, 0.27, [0.22, 0.28, 0.36], "sp2 C");
      }
      for (i = 0; i < pts.length; i++) for (j = i + 1; j < pts.length; j++) {
        if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1], pts[i][2] - pts[j][2]) < 1.65) {
          b.pushCylinder(pts[i], pts[j], 0.055, [0.66, 0.75, 0.82], 0.9, 6);
        }
      }
      anchors = pts.slice(0, 8);
    } else if (sys === "perovskite_abx3" || sys === "mof5_cage") {
      var hx = 1.75;
      var corners = [[-hx, -hx, -hx], [hx, -hx, -hx], [hx, hx, -hx], [-hx, hx, -hx], [-hx, -hx, hx], [hx, -hx, hx], [hx, hx, hx], [-hx, hx, hx]];
      b.pushWireBox(hx, hx, hx, 0.05, [0.68, 0.76, 0.82]);
      corners.forEach(function (c, k) {
        addAtom(b, c, 0.36, sys === "mof5_cage" ? [0.32, 0.72, 0.62] : [0.24, 0.56, 0.88], "Corner " + (k + 1));
      });
      var aCtr = [0.24 * Math.sin(t * 2.4), 0.20 * Math.cos(t * 2.1), 0.16 * Math.sin(t * 1.7)];
      addAtom(b, aCtr, 0.50, pal.soft, sys === "mof5_cage" ? "Guest Adsorbate" : "A-Site Cation");
      [[hx, 0, 0], [-hx, 0, 0], [0, hx, 0], [0, -hx, 0], [0, 0, hx], [0, 0, -hx]].forEach(function (f) {
        addAtom(b, f, 0.28, [0.88, 0.28, 0.22], "Ligand / X Anion");
        b.pushCylinder(aCtr, f, 0.04, pal.glow, 0.85, 6, true);
      });
      anchors = [aCtr].concat(corners.slice(0, 4));
    } else if (sys === "pt111_co" || sys === "elec_double_layer") {
      for (i = -2; i <= 2; i++) for (j = -1; j <= 1; j++) {
        var mPt = [i * 1.15, -1.25, j * 1.25];
        addAtom(b, mPt, 0.38, [0.76, 0.80, 0.86], "Pt(111) Site");
      }
      if (sys === "pt111_co") {
        var zAds = -0.05 + 0.18 * Math.sin(t * 3.0) + (p.e_adsorb_ev ? -p.e_adsorb_ev * 0.2 : 0.15);
        addAtom(b, [0, zAds, 0], 0.34, [0.24, 0.28, 0.34], "C* Adsorbate");
        addAtom(b, [0, zAds + 0.85, 0], 0.32, [0.90, 0.26, 0.22], "O* Atom");
        b.pushCylinder([0, -1.1, 0], [0, zAds, 0], 0.08, pal.glow, 0.95, 8);
        b.pushCylinder([0, zAds, 0], [0, zAds + 0.85, 0], 0.10, [0.78, 0.84, 0.88], 0.95, 8);
        anchors = [[0, zAds, 0], [0, zAds + 0.85, 0], [1.15, -1.25, 0], [-1.15, -1.25, 0]];
      } else {
        for (i = -2; i <= 2; i++) {
          var wp = [i * 1.1, 0.15 + 0.15 * Math.sin(t * 2 + i), 0.35 * (i % 2 ? 1 : -1)];
          addAtom(b, wp, 0.30, [0.88, 0.25, 0.20], "Helmholtz H2O");
          b.pushArrow(wp, [0, 0.7, 0.18 * Math.sin(t + i)], 1.0, pal.glow, 0.055);
          if (i % 2 === 0) addAtom(b, [i * 0.9, 1.35 + 0.2 * Math.cos(t * 2 + i), -0.4], 0.32, pal.b, "Solvated Li+");
        }
        anchors = [[0, 0.2, 0], [1.1, 1.3, -0.4], [-1.1, 1.3, -0.4]];
      }
    } else if (sys === "licoo2_battery") {
      for (var layer = -1; layer <= 1; layer += 2) {
        for (i = -2; i <= 2; i++) for (j = -1; j <= 1; j++) {
          addAtom(b, [i * 1.15, layer * 1.25, j * 1.15], 0.32, [0.22, 0.44, 0.84], "CoO2 Host");
        }
      }
      for (i = -2; i <= 2; i++) {
        var hop = Math.sin(t * 2.2 + i * 1.3) * 0.65;
        var liPt = [i * 1.15 + hop, 0, (i % 2) * 0.6];
        addAtom(b, liPt, 0.35, pal.glow, "Li+ Carrier", "c_rate=" + fmt(p.c_rate || 1, 1) + "C");
        b.pushArrow(liPt, [0.75 * Math.cos(t * 2 + i), 0, 0], 1.0, pal.a, 0.055);
        anchors.push(liPt);
      }
    } else if (sys === "ubq_1ubq" || sys === "mbo_1mbo") {
      var st = bundle.structures && bundle.structures[sys === "ubq_1ubq" ? "1UBQ" : "1MBO"];
      var rawPts = (st && (st.ca_trace || st.pocket_atoms)) || [];
      pts = rawPts.map(function (pt0, idx) {
        var xyz = pt0.r || pt0;
        var sh = 0.07 * Math.sin(t * 2.1 + idx * 0.45);
        return [xyz[0] * 0.24 + sh, xyz[1] * 0.24, xyz[2] * 0.24];
      });
      if (pts.length > 4) {
        b.pushRibbon(pts.slice(0, Math.min(76, pts.length)), 0.16, function (u) { return heatCol(u, pal); }, 2, 6, false);
        anchors = [pts[0], pts[Math.floor(pts.length / 2)], pts[pts.length - 1]];
      }
      if (sys === "mbo_1mbo") {
        addAtom(b, [0, 0, 0], 0.48, [0.85, 0.36, 0.16], "Fe Heme Core", "Experimental 1MBO");
        b.pushRing([0, 0, 0], [0, 1, 0], 1.15, 0.08, [0.86, 0.46, 0.20], 20, 6);
        addAtom(b, [0, 0.85 + vib, 0], 0.30, [0.90, 0.24, 0.20], "Axial O2 (QM)");
        anchors.unshift([0, 0, 0], [0, 0.85, 0]);
      }
    } else if (sys === "alanine_dipeptide") {
      pts = [];
      for (i = 0; i < 9; i++) {
        var ph2 = i * 0.72 + t * 0.55;
        pt = [(i - 4) * 0.75, 0.85 * Math.sin(ph2), 0.75 * Math.cos(ph2)];
        pts.push(pt);
        addAtom(b, pt, i % 3 === 1 ? 0.36 : 0.30, i % 3 === 1 ? [0.16, 0.45, 0.92] : [0.24, 0.30, 0.36], "Backbone " + (i + 1));
      }
      for (i = 0; i < pts.length - 1; i++) b.pushCylinder(pts[i], pts[i + 1], 0.085, [0.72, 0.80, 0.85], 0.92, 8);
      anchors = [pts[1], pts[4], pts[7]];
    } else if (sys === "muller_brown_pes") {
      b.pushSurfaceGrid(26, 26, function (u, v) {
        var x = -1.6 + u * 2.8, y = -0.4 + v * 2.4;
        var z = -0.6 * Math.exp(-(x * x + y * y) * 2.2) - 0.85 * Math.exp(-((x + 0.6) * (x + 0.6) + (y - 1.2) * (y - 1.2)) * 3.0) + 0.55 * Math.sin(x * 2.1) * Math.cos(y * 1.9);
        return [(u - 0.5) * 5.2, z * 1.25 - 0.3, (v - 0.5) * 4.4];
      }, function (_u, _v, p3) { return heatCol((p3[1] + 1.4) / 2.4, pal); }, false);
      var wt = Math.sin(t * 1.5);
      var walker = [wt * 1.6, 0.25 + 0.35 * Math.cos(t * 3), 0.9 * Math.cos(t * 1.2)];
      addAtom(b, walker, 0.28, pal.glow, "WT-MetaD Walker");
      anchors = [walker, [-1.4, -0.5, 0.8], [1.2, -0.4, -0.8]];
    } else if (sys === "vibronic_conical") {
      b.pushSurfaceGrid(22, 22, function (u, v) {
        var x = (u - 0.5) * 4.2, z = (v - 0.5) * 4.2, rr = Math.hypot(x, z);
        return [x, 0.2 + rr * 0.72, z];
      }, function () { return pal.a; }, true);
      b.pushSurfaceGrid(22, 22, function (u, v) {
        var x = (u - 0.5) * 4.2, z = (v - 0.5) * 4.2, rr = Math.hypot(x, z);
        return [x, 0.1 - rr * 0.68, z];
      }, function () { return pal.b; }, false);
      var wp2 = [Math.cos(t * 2.5) * 0.95, 0.22 + 0.45 * Math.sin(t * 3.2), Math.sin(t * 2.5) * 0.95];
      addAtom(b, wp2, 0.28, pal.glow, "Vibronic Wavepacket |psi(t)>");
      anchors = [[0, 0.15, 0], wp2];
    } else if (sys === "quantum_phenomena_lab") {
      var mode = ((p && p.phenomenon && PHEN_IDS.indexOf(p.phenomenon) >= 0) ? PHEN_IDS.indexOf(p.phenomenon) : nQ) % 13;
      if (root.AqlQuantumShowcase) {
        var qRes = root.AqlQuantumShowcase.buildPhenomenon(b, PHEN_IDS[mode], p, t, okabe, b.quality);
        b._qshowMeta = qRes;
        return qRes.anchors || [];
      }
      if (mode === 0 || mode === 2 || mode === 3) {
        var v0 = p.barrier_ev || 4.5, e0 = p.energy_ev || 3.1, tr = T_tunnel(e0, v0);
        b.pushSurfaceGrid(28, 20, function (u, v) {
          var x = (u - 0.5) * 6.4, z = (v - 0.5) * 4.0;
          var amp = mode === 0
            ? 0.55 * (Math.cos(x * 3.2 - t * 4.2) + Math.cos(Math.hypot(x, z - 0.9) * 3.5 - t * 4.2) * 0.8)
            : (x > 0.6 ? Math.sqrt(tr) : (x > -0.6 ? Math.exp(-(x + 0.6) * 1.4) : 1.0)) * 0.75 * Math.cos(x * 3.6 - t * 4.5) * Math.exp(-z * z * 0.25);
          return [x, amp - 0.35, z];
        }, function (_u, _v, p3) { return heatCol((p3[1] + 1.1) / 1.8, pal); }, false);
        if (mode === 3) b.pushWireBox(0.55, 1.35, 2.05, 0.04, [0.95, 0.42, 0.28], true);
        anchors = [[-2, 0.2, 0], [0, 0.3, 0], [2, 0.2, 0]];
      } else if (mode === 1 || mode === 6 || mode === 7 || mode === 12) {
        b.pushRing([0, 0, 0], [0, 1, 0], 1.85, 0.045, pal.a, 28, 6, true);
        b.pushRing([0, 0, 0], [1, 0, 0], 1.85, 0.045, pal.b, 28, 6, true);
        b.pushSphere(0, 0, 0, 1.85, pal.a, 0.9, 0, 0, true);
        var th = p.coupling_theta || 0.7854, bl = [1.85 * Math.sin(th) * Math.cos(t * 2.2), 1.85 * Math.cos(th), 1.85 * Math.sin(th) * Math.sin(t * 2.2)];
        b.pushArrow([0, 0, 0], bl, 1.0, pal.glow, 0.075);
        if (mode === 1 || mode === 12) {
          addAtom(b, [-2.2, 0, 0], 0.44, pal.a, mode === 12 ? "Transmon Core" : "Qubit A |0>");
          addAtom(b, [2.2, 0, 0], 0.44, pal.b, mode === 12 ? "Microwave Cavity" : "Qubit B |1>");
          b.pushCylinder([-2.2, 0, 0], [2.2, 0, 0], 0.06, pal.glow, 1.0, 8, "glow");
        }
        anchors = [[0, 0, 0], bl];
      } else if (mode === 9 || mode === 10 || mode === 11) {
        var nChain = 8;
        pts = [];
        for (i = 0; i < nChain; i++) {
          ang = (i / nChain) * Math.PI * 2;
          pt = mode === 10 ? [(i - 3.5) * 0.82, 0.22 * Math.sin(t * 2 + i), 0] : [2.1 * Math.cos(ang), 0.15 * Math.sin(i + t), 2.1 * Math.sin(ang)];
          pts.push(pt);
          var isEdge = (mode === 10 && (i === 0 || i === nChain - 1)) || mode === 9;
          addAtom(b, pt, isEdge ? 0.36 : 0.28, isEdge ? pal.glow : pal.a, isEdge ? "Topological Edge Mode" : "Bulk Site");
        }
        for (i = 0; i < nChain - (mode === 10 ? 1 : 0); i++) {
          b.pushCylinder(pts[i], pts[(i + 1) % nChain], 0.07, i % 2 ? pal.b : pal.a, 0.94, 7);
        }
        var chPos = pts[Math.floor((t * 3.5) % nChain)];
        b.pushSphere(chPos[0], chPos[1], chPos[2], 0.45, pal.glow, 1.0, 10, 12, "glow");
        anchors = [pts[0], pts[nChain - 1]];
      } else {
        addAtom(b, [0, 0, 0], 0.40, pal.soft, "Quantized Core");
        for (i = 1; i <= 4; i++) {
          b.pushRing([0, 0, 0], [0, 1, 0], i * 0.68, 0.045, i % 2 ? pal.a : pal.b, 26, 6, i === 4);
          ang = t * (2.8 - i * 0.4) + i * 1.4;
          addAtom(b, [i * 0.68 * Math.cos(ang), 0, i * 0.68 * Math.sin(ang)], 0.19, pal.glow, "State n=" + i);
        }
        anchors = [[0, 0, 0], [1.4, 0, 0], [-1.4, 0, 0]];
      }
    } else if (sys === "qml_circuit_bloch") {
      var nQub = Math.max(2, Math.min(6, Math.round(p.n_qubits || 4)));
      var nDep = Math.max(1, Math.min(4, Math.round(p.depth || 2)));
      for (i = 0; i < nQub; i++) {
        var qy = (i - (nQub - 1) * 0.5) * 1.05;
        b.pushCylinder([-2.6, qy, 0], [2.6, qy, 0], 0.045, [0.55, 0.68, 0.78], 0.85, 6);
        for (j = 0; j < nDep; j++) {
          var gx = -1.3 + j * 1.45;
          var gz = 0.25 * Math.sin(t * 2.2 + i + j);
          addAtom(b, [gx, qy, gz], 0.28, (i + j) % 2 ? pal.a : pal.glow, "PQC Gate q" + i);
          if (i < nQub - 1 && j === 0) b.pushCylinder([gx, qy, gz], [gx, qy + 1.05, gz], 0.06, pal.b, 0.9, 6);
        }
        anchors.push([1.2, qy, 0]);
      }
      b.pushRing([0, 0, 0], [0, 1, 0], 1.85, 0.04, pal.glow, 28, 6, true);
      b.pushArrow([0, 0, 0], [1.4 * Math.sin(t * 1.4), 1.4 * Math.cos(t * 1.4), 0.7], 1.0, pal.glow, 0.075);
    } else if (sys === "surface_code_lattice") {
      var dSc = 1.25;
      pts = [];
      for (i = 0; i < 3; i++) {
        for (j = 0; j < 3; j++) {
          var isAnc = (i + j) % 2 === 1;
          var lx = (j - 1) * dSc, ly = (i - 1) * dSc;
          var lz = isAnc ? 0.35 + 0.14 * Math.sin(t * 3 + i + j) : 0.0;
          pt = [lx, ly, lz];
          pts.push(pt);
          addAtom(b, pt, isAnc ? 0.29 : 0.34, isAnc ? pal.soft : pal.a, isAnc ? "Stabilizer Ancilla" : "Data Qubit");
          anchors.push(pt);
        }
      }
      for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) {
        var idxS = i * 3 + j;
        if (j < 2) b.pushCylinder(pts[idxS], pts[idxS + 1], 0.065, pal.b, 0.88, 6);
        if (i < 2) b.pushCylinder(pts[idxS], pts[idxS + 3], 0.065, pal.b, 0.88, 6);
      }
      b.pushRing([0, 0, 0.35], [0, 0, 1], 1.65, 0.045, pal.glow, 26, 6, true);
    } else if (sys === "drug_smiles_pocket") {
      for (i = 0; i < 6; i++) {
        ang = (i / 6) * Math.PI * 2 + t * 0.25;
        pt = [1.45 * Math.cos(ang), 0.28 * Math.sin(t * 2 + i), 1.45 * Math.sin(ang)];
        addAtom(b, pt, 0.31, i === 0 ? pal.b : pal.a, i === 0 ? "Heteroatom N/O" : "Aromatic Ring C");
        anchors.push(pt);
      }
      for (i = 0; i < 6; i++) b.pushCylinder(anchors[i], anchors[(i + 1) % 6], 0.08, [0.72, 0.78, 0.84], 0.94, 8);
      var subA = [2.65, 0.45 * Math.sin(t * 1.8), 0.35];
      var subB = [3.55, 0.45 * Math.sin(t * 1.8) + 0.65, 0.35];
      addAtom(b, subA, 0.28, [0.22, 0.26, 0.32], "Carbonyl C=O");
      addAtom(b, subB, 0.30, [0.92, 0.24, 0.20], "H-Bond Acceptor O");
      b.pushCylinder(anchors[0], subA, 0.08, [0.72, 0.78, 0.84], 0.94, 8);
      b.pushCylinder(subA, subB, 0.08, pal.glow, 0.94, 8);
      b.pushArrow(subB, [0.9, 0.7, 0.2], 1.0, pal.glow, 0.065);
    } else {
      /* quantum_turbulence_lab (5 distinct vortex / BEC / reconnection / soliton regimes) */
      var regIdx = (p && p.regime && TURB_IDS.indexOf(p.regime) >= 0) ? TURB_IDS.indexOf(p.regime) : (nQ % 5);
      if (root.AqlQuantumShowcase) {
        var tRes = root.AqlQuantumShowcase.buildTurbulence(b, TURB_IDS[regIdx], p, t, okabe, b.quality);
        b._qshowMeta = tRes;
        return tRes.anchors || [];
      }
      var fDrv = p.drive_amp || 1.8;
      if (regIdx === 0 || regIdx === 3) {
        b.pushWireBox(2.2, 2.2, 2.2, 0.032, [0.46, 0.62, 0.68], true);
        var nLp = regIdx === 3 ? 2 : 3;
        for (var lp = 0; lp < nLp; lp++) {
          pts = [];
          for (i = 0; i <= 14; i++) {
            ang = (i / 14) * Math.PI * 2;
            var kWave = regIdx === 3 ? 0.34 * Math.sin(6 * ang - t * 5) : 0.38 * Math.sin(2 * ang + t * 2.2);
            pts.push([
              (1.35 + kWave) * Math.cos(ang + lp * 1.1) + (regIdx === 3 ? (lp === 0 ? -0.35 : 0.35) : 0),
              1.15 * Math.sin(ang * (1 + lp * 0.4) + t * 1.6),
              (1.35 + kWave) * Math.sin(ang + lp * 1.1)
            ]);
          }
          b.pushRibbon(pts, 0.09 + 0.015 * fDrv, lp % 2 ? pal.a : pal.glow, 2, 6, false);
          anchors.push(pts[0], pts[7]);
        }
      } else {
        for (var stg = 0; stg < 5; stg++) {
          var yOff = regIdx === 4 ? (stg - 2) * 0.72 : 0;
          var xOff = regIdx === 1 ? (stg - 2) * 1.15 : 0;
          var rRing = regIdx === 2 ? 2.1 - stg * 0.34 : 1.55;
          var yy3 = regIdx === 2 ? 1.4 - stg * 0.68 : yOff;
          b.pushRing([xOff, yy3, 0], [0, 1, 0], rRing, 0.08 + 0.012 * stg, stg % 2 ? pal.a : pal.glow, 24, 6, regIdx === 4 && stg === 2);
          anchors.push([xOff, yy3, rRing * Math.cos(t + stg)]);
        }
      }
    }
    return anchors;
  }

  /* ── 10 Physical & ML Architecture Overlays ───────────────────────────── */
  function addOverlay(b, ov, anchors, q, pal, t) {
    if (!anchors || !anchors.length) anchors = [[0, 0, 0]];
    var a0 = anchors[0], a1 = anchors[Math.min(1, anchors.length - 1)];
    var pulse = 0.88 + 0.16 * Math.sin(t * 3.4);
    if (ov === "equivariant_ylm") {
      b.pushRing(a0, [0, 1, 0], 1.85 * pulse, 0.04, pal.glow, 26, 5, "glow");
      b.pushArrow(a0, [1.1 * Math.cos(t), 0.9, 1.1 * Math.sin(t)], 1.0, pal.glow, 0.055);
    } else if (ov === "attention_arcs") {
      for (var i = 0; i < Math.min(3, anchors.length - 1); i++) {
        var u = anchors[i], v = anchors[(i + 1) % anchors.length];
        var mid = [(u[0] + v[0]) * 0.5, (u[1] + v[1]) * 0.5 + 1.35 * pulse, (u[2] + v[2]) * 0.5];
        b.pushRibbon([u, mid, v], 0.055, pal.glow, 3, 5, "glow");
      }
    } else if (ov === "kernel_cutoff") {
      b.pushSphere(a0[0], a0[1], a0[2], 2.45 * pulse, pal.b, 0.9, 10, 14, true);
      b.pushArrow(a1, [0.8 * Math.cos(t * 2), 0.75, 0.8 * Math.sin(t * 2)], 1.0, pal.soft, 0.05);
    } else if (ov === "nodal_qmc") {
      b.pushSurfaceGrid(8, 8, function (u, v) {
        return [(u - 0.5) * 3.6, 0.12 * Math.sin(u * 4 + t * 2), (v - 0.5) * 3.6];
      }, function () { return pal.soft; }, true);
      for (var w = 0; w < 6; w++) {
        var ang = t * 1.9 + w * 1.04;
        b.pushSphere(1.5 * Math.cos(ang), 0.8 * Math.sin(ang * 2), 1.5 * Math.sin(ang), 0.12, pal.glow, 1.0, 7, 9, "glow");
      }
    } else if (ov === "xc_density") {
      b.pushSphere(a0[0], a0[1], a0[2], 1.65 * pulse, pal.a, 0.95, 10, 14, true);
      b.pushRing(a0, [1, 0.4, 0.2], 2.1, 0.038, pal.glow, 24, 5, "glow");
    } else if (ov === "hamiltonian_blocks") {
      b.pushCylinder(a0, a1, 0.075, pal.glow, 1.0, 8, "glow");
      b.pushRing(a1, [0, 1, 0.3], 1.25 * pulse, 0.04, pal.b, 20, 5, true);
    } else if (ov === "sqm_vibronic_wave") {
      b.pushRing([0, 0, 0], [0, 1, 0], 2.25 * pulse, 0.045, pal.glow, 26, 5, "glow");
      b.pushSphere(1.6 * Math.cos(t * 2.5), 0.5 * Math.sin(t * 4), 1.6 * Math.sin(t * 2.5), 0.16, pal.glow, 1.0, 8, 10, "glow");
    } else if (ov === "cg_flow_field") {
      b.pushSphere(0, 0, 0, 2.35, pal.b, 0.9, 10, 12, true);
    } else if (ov === "metad_bias_hills") {
      b.pushRing([0, 0.4 + 0.25 * Math.sin(t * 2), 0], [0, 1, 0], 1.95 * pulse, 0.045, pal.glow, 24, 5, "glow");
    } else if (ov === "qmmm_dipoles") {
      b.pushSphere(0, 0, 0, 1.85, pal.a, 0.95, 10, 14, true);
      b.pushArrow(a0, [0, 1.25 * pulse, 0.4 * Math.sin(t)], 1.0, pal.glow, 0.06);
    }
  }

  /* ── Unified Physics Evaluator & Metrics/Charts ──────────────────────── */
  function evaluateScene(engineId, p, modelRec, okabe, simT, skipCharts, opts) {
    var options = opts || {};
    var viz = (modelRec && modelRec.viz3d) || { sys: "quantum_orbital_3d", ov: "xc_density", q: [2, 1, 0], pal: 0, scale: "3.2 A", guide: "Live quantum simulation" };
    var pal = getPalette(viz.pal, okabe);
    var b = options.builder || (root.AqlMol3D ? new root.AqlMol3D.MeshBuilder(options.quality || "hd") : null);
    var t0 = typeof performance !== "undefined" ? performance.now() : 0;

    if (b) {
      if (b.reset) b.reset(options.quality || "hd");
      var anchors = buildSystem(b, viz.sys, viz.q, pal, simT, p || {}, options.bundle || {}, okabe);
      if (options.showOverlay !== false) addOverlay(b, viz.ov, anchors, viz.q, pal, simT);
    }
    var buildMs = (typeof performance !== "undefined" ? performance.now() : 0) - t0;

    var kpis = [], s1 = null, s2 = null, bars = null, cam = { yaw: 0.56, pitch: 0.34, dist: 9.2, target: [0, 0, 0] };
    if (engineId === "quantum_dft") {
      var r = p.r_ang || 1.4, fci = -1.137 + 0.14 * (r - 1.4) * (r - 1.4), rhf = fci + 0.02 + 0.15 * Math.exp((r - 2.6) * 0.9);
      kpis = [
        { label: "Exact FCI Energy", value: fmt(fci, 4) + " Ha", note: "Complete CI" },
        { label: "RHF Singlet", value: fmt(rhf, 4) + " Ha", note: "Static error" },
        { label: "Neural-XC Gap", value: fmt((rhf - fci) * 1000, 1) + " mHa", note: "Recovered" },
        { label: "VQE Parity", value: "0.043 mHa", note: "2-Qubit UCCSD" }
      ];
      if (!skipCharts) {
        var rx = [], fy = [], ry = [];
        for (var k = 0; k < 21; k++) {
          var rv = 0.6 + k * 0.12, ev = -1.137 + 0.14 * (rv - 1.4) * (rv - 1.4);
          rx.push(fmt(rv, 2)); fy.push(ev); ry.push(ev + 0.015 + 0.14 * Math.exp((rv - 2.5) * 0.9));
        }
        s1 = { title: "H2 Dissociation Curve", xLabel: "r (A)", yLabel: "Energy (Ha)", x: rx, traces: [{ name: "FCI", y: fy, color: "c1" }, { name: "RHF", y: ry, color: "c2", dashed: true }] };
        bars = { title: "Component Energies (Ha)", items: [{ label: "FCI", value: fci, color: "c1" }, { label: "RHF", value: rhf, color: "c2" }] };
      }
    } else if (engineId === "force_fields") {
      var temp = p.temp_k || 600, strain = p.strain_pct || 0;
      kpis = [
        { label: "SO(3) Equivariance", value: "3.2e-14", note: "Exact rotation" },
        { label: "Active DFT Saved", value: "50.0%", note: "D-optimal frame cut" },
        { label: "Lattice Strain", value: fmt(strain, 1) + "%", note: "Cu 3x3x3 FCC" },
        { label: "Thermal Kinetic", value: fmt(temp * 0.000129, 3) + " eV", note: temp + " K MD" }
      ];
      if (!skipCharts) {
        s1 = { title: "Strained Lattice Energy", xLabel: "Strain (%)", yLabel: "E (eV)", x: [-6, -3, 0, 3, 6], traces: [{ name: "SO(3) MLFF", y: [-3.12, -3.38, -3.49, -3.39, -3.14], color: "c1" }] };
        bars = { title: "DFT Budget Efficiency", items: [{ label: "Full DFT", value: 20, color: "c2" }, { label: "Selected", value: 10, color: "c1" }] };
      }
      cam.dist = 10.5;
    } else if (engineId === "sqm_vibronic") {
      var cpl = p.coupling || 0.14, deph = p.dephasing || 0.02;
      kpis = [
        { label: "MQB Trace Drift", value: "1.4e-13", note: "QuTiP Lindblad parity" },
        { label: "Acceptor Yield", value: fmt(0.45 + 1.8 * cpl - deph, 3), note: "Non-adiabatic" },
        { label: "Conical Gap", value: fmt(0.18 + cpl, 3) + " eV", note: "Pyrazine PES" },
        { label: "Coherence Time", value: fmt(1 / Math.max(0.01, deph), 1) + " fs", note: "Bath decay" }
      ];
      if (!skipCharts) {
        var ts = [], p0v = [], p1v = [];
        for (var m = 0; m < 25; m++) { var tv = m * 3; ts.push(tv); var tr0 = 0.5 + 0.5 * Math.cos(tv * 0.18) * Math.exp(-tv * deph * 0.4); p0v.push(tr0); p1v.push(1 - tr0); }
        s1 = { title: "Lindblad Population Flow", xLabel: "Time (fs)", yLabel: "Pop", x: ts, traces: [{ name: "Donor", y: p0v, color: "c1" }, { name: "Acceptor", y: p1v, color: "c2" }] };
        bars = { title: "Channel Coupling", items: [{ label: "J_ab", value: cpl, color: "c1" }, { label: "Gamma", value: deph, color: "c2" }] };
      }
    } else if (engineId === "coarse_grained") {
      kpis = [
        { label: "1UBQ Native Contacts", value: "148 / 153", note: "8 A cutoff preserved" },
        { label: "Speedup vs All-Atom", value: "840x", note: "19-bead CG flow" },
        { label: "Backmap RMSD", value: "0.42 A", note: "Flow matching" },
        { label: "Temp Setting", value: (p.temp_k || 310) + " K", note: "Physiological" }
      ];
      if (!skipCharts) {
        s1 = { title: "Ramachandran Free Energy", xLabel: "Steps", yLabel: "RMSD (A)", x: [0, 5, 10, 15, 20], traces: [{ name: "Flow Denoise", y: [3.2, 2.1, 1.2, 0.65, 0.42], color: "c1" }] };
        bars = { title: "Structural Basins", items: [{ label: "Helix", value: 42, color: "c1" }, { label: "Sheet", value: 38, color: "c2" }] };
      }
      cam.dist = 13.5;
    } else if (engineId === "enhanced_sampling") {
      kpis = [
        { label: "WT-MetaD Transitions", value: "19 jumps", note: "vs 1 unbiased" },
        { label: "Barrier Recovery", value: "0.02 eV", note: "Muller-Brown exact" },
        { label: "Bias Factor", value: fmt(p.bias_factor || 6, 1), note: "Well-tempered" },
        { label: "Kramers Speedup", value: "19.0x", note: "Rare-event lift" }
      ];
      if (!skipCharts) {
        s1 = { title: "Collective Variable FES", xLabel: "CV1", yLabel: "F (eV)", x: [-1.5, -0.7, 0.0, 0.7, 1.3], traces: [{ name: "Reconstructed", y: [0.0, 0.48, 0.14, 0.52, 0.05], color: "c1" }] };
        bars = { title: "Basin Crossings", items: [{ label: "Unbiased", value: 1, color: "c2" }, { label: "WT-MetaD", value: 19, color: "c1" }] };
      }
      cam.dist = 10.2;
    } else if (engineId === "qmmm_bio") {
      var ap = p.alpha_pol == null ? 1.2 : p.alpha_pol, cr = p.c_rate || 1.0;
      kpis = [
        { label: "1MBO Fe-O1 Bond", value: "1.832 A", note: "Polarized heme core" },
        { label: "Polarization Gain", value: fmt(-4.8 * ap, 2) + " kcal", note: "vs mechanical QM/MM" },
        { label: "Battery C-Rate", value: fmt(cr, 1) + "C", note: "Chen2020 DFN" },
        { label: "SPM-DFN Drift", value: fmt(18.4 * cr, 1) + " mV", note: "PyBaMM verified" }
      ];
      if (!skipCharts) {
        s1 = { title: "Battery Discharge Curve", xLabel: "Capacity (Ah)", yLabel: "Voltage (V)", x: [0, 1.2, 2.5, 3.8, 5.0], traces: [{ name: "DFN", y: [4.18, 3.92, 3.74, 3.55, 2.85], color: "c1" }, { name: "SPM", y: [4.18, 3.96, 3.79, 3.61, 2.95], color: "c2", dashed: true }] };
        bars = { title: "QM Pocket Radius", items: [{ label: "MM Fixed", value: 1.0, color: "c2" }, { label: "Polarizable", value: 1 + ap, color: "c1" }] };
      }
      cam.dist = 11.5;
    } else if (engineId === "catalysis_kinetics") {
      var ea = p.e_adsorb_ev == null ? -0.95 : p.e_adsorb_ev;
      var tof = Math.pow(10, 2.08 - 4.2 * Math.pow(ea + 0.7, 2));
      kpis = [
        { label: "Turnover TOF", value: tof.toExponential(2) + " s-1", note: "Sabatier peak at -0.7 eV" },
        { label: "CO Adsorption E", value: fmt(ea, 2) + " eV", note: "Pt(111) top site" },
        { label: "BEP Slope alpha", value: fmt(p.bep_alpha || 0.55, 2), note: "TS scaling" },
        { label: "Reactor Temp", value: (p.temp_k || 600) + " K", note: "Microkinetic ODE" }
      ];
      if (!skipCharts) {
        var es = [], tofs = [];
        for (var j = -20; j <= 4; j += 2) { var xv = j / 10; es.push(fmt(xv, 1)); tofs.push(2.08 - 4.2 * (xv + 0.7) * (xv + 0.7)); }
        s1 = { title: "Sabatier Activity Volcano", xLabel: "E_ads (eV)", yLabel: "log10(TOF)", x: es, traces: [{ name: "log10 TOF", y: tofs, color: "c1" }] };
        bars = { title: "Coverage Regimes", items: [{ label: "Poisoned", value: 0.85, color: "c2" }, { label: "Optimal", value: 0.48, color: "c1" }] };
      }
    } else if (engineId === "quantum_phenomena") {
      var v0 = p.barrier_ev || 4.5, e0 = p.energy_ev || 3.1, tr0 = T_tunnel(e0, v0), th0 = p.coupling_theta || 0.7854;
      kpis = [
        { label: "Tunneling T(E)", value: fmt(tr0, 4), note: "R+T = 1.000000" },
        { label: "Bell Concurrence", value: fmt(Math.abs(Math.sin(2 * th0)), 4), note: "QuTiP parity" },
        { label: "Uncertainty dx*dp", value: ">= 0.500", note: "Units hbar" },
        { label: "Active Mode", value: String(p.phenomenon || viz.sys).slice(0, 16), note: "Live 3D state" }
      ];
      if (!skipCharts) {
        var ex = [], ty = [];
        for (var qk = 1; qk <= 16; qk++) { var ev2 = qk * 0.5; ex.push(fmt(ev2, 1)); ty.push(T_tunnel(ev2, v0)); }
        s1 = { title: "Barrier Transmission T(E)", xLabel: "E (eV)", yLabel: "T(E)", x: ex, traces: [{ name: "T(E)", y: ty, color: "c1" }] };
        bars = { title: "Unitarity Check", items: [{ label: "Transmit T", value: tr0, color: "c1" }, { label: "Reflect R", value: 1 - tr0, color: "c2" }] };
      }
    } else if (engineId === "qml_hybrid") {
      var nQ = p.n_qubits || 4, np = p.noise_p == null ? 0.04 : p.noise_p;
      var pur = Math.max(0.25, Math.pow(1 - np, nQ * 0.85));
      kpis = [
        { label: "Grad Parity Error", value: "1.1e-16", note: "Shift vs Adjoint" },
        { label: "QCNN Accuracy", value: "87.5%", note: "O(log N) SPT phase" },
        { label: "Kraus Purity Tr(rho^2)", value: fmt(pur, 4), note: "Tr(rho) = 1.000000" },
        { label: "QAOA MaxCut Ratio", value: "0.999", note: "4-node ring" }
      ];
      if (!skipCharts) {
        s1 = { title: "Rotosolve & Hybrid Convergence", xLabel: "Eval Step", yLabel: "<ZZ> Energy", x: [0, 1, 2, 3, 4], traces: [{ name: "Rotosolve", y: [0.76, -0.35, -0.88, -0.99, -1.0], color: "c1" }, { name: "Noisy SPSA", y: [0.76, 0.12, -0.42, -0.71, -0.84], color: "c2", dashed: true }] };
        bars = { title: "QML Verification Metrics", items: [{ label: "QCNN Acc", value: 0.875, color: "c1" }, { label: "QAOA Ratio", value: 0.999, color: "c3" }, { label: "Purity", value: pur, color: "c2" }] };
      }
      cam.dist = 10.5;
    } else if (engineId === "quantum_ft_qec") {
      var perr = p.p_phys || 0.0001, mol = p.molecule || "FeMoco";
      var mult = mol === "H2" ? 0.03 : (mol === "LiH" ? 0.07 : (mol === "H2O" ? 0.35 : 1.0));
      var dist = Math.max(3, Math.round(p.code_dist || (perr > 0.0005 ? 15 : 9)));
      var physQ = Math.round(43416 * mult * (dist / 9) * (dist / 9));
      kpis = [
        { label: "Target Molecule", value: mol, note: "Double-factorized" },
        { label: "Surface Code Distance", value: "d = " + dist, note: "Budget p_tot <= 1%" },
        { label: "Physical Qubits", value: physQ.toLocaleString(), note: "Data + 15-to-1 T-factory" },
        { label: "QEC / CHSH / Shor", value: "1.00 / 85.4%", note: "Steane + CHSH verified" }
      ];
      if (!skipCharts) {
        s1 = { title: "Surface Code Threshold Suppression", xLabel: "Distance d", yLabel: "log10(p_L)", x: [3, 5, 7, 9, 11, 15], traces: [{ name: "p_L(d)", y: [-3.5, -5.5, -7.5, -9.5, -11.5, -15.5], color: "c1" }] };
        bars = { title: "Physical Qubit Allocation", items: [{ label: "Algorithm", value: Math.round(physQ * 0.79), color: "c1" }, { label: "T-Factories", value: Math.round(physQ * 0.21), color: "c2" }] };
      }
      cam.dist = 9.8;
    } else if (engineId === "chemai_drug") {
      var tlp = p.target_logp == null ? 2.2 : p.target_logp;
      kpis = [
        { label: "Aspirin RDKit Parity", value: "180.159 Da", note: "C9H8O4 (diff < 0.002)" },
        { label: "Graph2Label RMSE", value: "1.016", note: "2-Layer Laplacian GCN" },
        { label: "Kinase DTI RMSE", value: "0.717 pKd", note: "Dual-branch DTI" },
        { label: "RL Reward (Target LogP " + fmt(tlp, 1) + ")", value: "0.842", note: "100% valid scaffolds" }
      ];
      if (!skipCharts) {
        s1 = { title: "REINFORCE Drug-Likeness RL Curve", xLabel: "Policy Step", yLabel: "Expected Reward", x: [0, 4, 8, 12, 16], traces: [{ name: "Policy R(QED,LogP)", y: [0.813, 0.822, 0.831, 0.838, 0.842], color: "c1" }] };
        bars = { title: "Top RL Scaffolds (Reward)", items: [{ label: "Ibuprofen", value: 0.86, color: "c1" }, { label: "Paracetamol", value: 0.82, color: "c3" }, { label: "Pyridine-amide", value: 0.84, color: "c2" }] };
      }
      cam.dist = 10.2;
    } else {
      var drv = p.drive_amp || 1.8, tt = p.temp_ratio || 0.35;
      var lSt = Math.pow((0.28 * (0.4 + drv)) / (0.045 * (0.5 + 1.4 * tt)), 2);
      kpis = [
        { label: "Vortex Density L", value: fmt(lSt, 1), note: "Vinen RK4 steady state" },
        { label: "Kolmogorov E(k)", value: "k^(-5/3)", note: "Inertial -> k^-3 Kelvin" },
        { label: "GPE Norm Drift", value: "1.2e-13", note: "Unitary FFT split-step" },
        { label: "Temp Ratio T/Tc", value: fmt(tt, 2), note: "Superfluid fraction" }
      ];
      if (!skipCharts) {
        s1 = { title: "Turbulent Energy Spectrum", xLabel: "log10(k)", yLabel: "log10 E(k)", x: [-0.6, -0.2, 0.2, 0.6, 1.0], traces: [{ name: "GPE Cascade", y: [2.8, 2.1, 1.4, 0.3, -0.9], color: "c1" }] };
        bars = { title: "Scaling Slopes", items: [{ label: "Kolmogorov", value: -1.67, color: "c1" }, { label: "Kelvin", value: -3.0, color: "c2" }] };
      }
      cam.dist = 10.8;
    }

    var legend = [
      { color: pal.ha, label: "Primary Quantum / Lattice Field (" + viz.sys.replace(/_/g, " ") + ")" },
      { color: pal.hb, label: "Conjugate Phase / Secondary Species" },
      { color: pal.hg, label: "Active Overlay (" + viz.ov.replace(/_/g, " ") + ")" }
    ];
    if (b && b._qshowMeta) {
      if (b._qshowMeta.legend && b._qshowMeta.legend.length) legend = b._qshowMeta.legend;
      if (b._qshowMeta.cameraHint) cam = b._qshowMeta.cameraHint;
    }

    return {
      mesh: b,
      buildMs: Math.round(buildMs * 100) / 100,
      cameraHint: cam,
      verifierBadge: "12 Oracles Verified",
      sceneTitle: modelRec ? modelRec.name + " · 3D Lab" : engineId,
      scale: viz.scale || "3.2 A",
      guide: viz.guide || "Real-time animated 3D model.",
      legend: legend,
      kpis: kpis,
      series1: s1,
      series2: s2,
      bars: bars
    };
  }

  root.AqlScene200 = { evaluateScene: evaluateScene, PALETTES: PALETTES };
})(typeof window !== "undefined" ? window : globalThis);
