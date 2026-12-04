/* Atomistic Quantum Lab — Page 5: Interactive Beginner Academy & Live Sandboxes */
(function (root) {
  "use strict";

  var Core = root.AqlCore;
  if (!Core) return;

  var $ = Core.$, esc = Core.esc, fmt = Core.fmt;
  var bundle = Core.getBundle();
  var repoUrl = (bundle.repo && bundle.repo.url) || "https://github.com/tun539/Atomistic-Quantum-Lab";
  var repoSlug = repoUrl.replace(/^https?:\/\/github\.com\//, "");
  var STORAGE_KATA = "aql-kata-done";

  var tutData = bundle.tutorials || { tracks: [], tutorials: [] };
  var TRACKS = tutData.tracks || [];
  var LESSONS = tutData.tutorials || [];

  function loadDoneMap() {
    try {
      return JSON.parse((root.localStorage && root.localStorage.getItem(STORAGE_KATA)) || "{}") || {};
    } catch (_e) {
      return {};
    }
  }
  function saveDoneMap(map) {
    try {
      if (root.localStorage) root.localStorage.setItem(STORAGE_KATA, JSON.stringify(map));
    } catch (_e) {}
    updateProgress();
  }

  function updateProgress() {
    var done = loadDoneMap();
    var total = LESSONS.length || 12;
    var count = LESSONS.filter(function (l) { return !!done[l.id]; }).length;
    if ($("#tut-progress-text")) $("#tut-progress-text").textContent = count + " / " + total;
    if ($("#tut-progress-fill")) $("#tut-progress-fill").style.width = Math.round((count / total) * 100) + "%";
  }

  /* ── Sandbox 1: Client-side SMILES Tokenizer & Graph Playground ────── */
  function analyzeSmiles(smi) {
    var s = String(smi || "").trim();
    var re = /(\[[^\]]+\]|Br?|Cl?|Si|Na|Fe|%[0-9]{2}|[^\s])/g;
    var toks = s.match(re) || [];
    var weights = { C: 12.011, c: 12.011, N: 14.007, n: 14.007, O: 15.999, o: 15.999, S: 32.06, s: 32.06, F: 18.998, Cl: 35.45, Br: 79.904, P: 30.974 };
    var atoms = [];
    toks.forEach(function (t) {
      if (weights[t]) atoms.push(t);
      else if (t[0] === "[" && t.length >= 2) atoms.push(t[1]);
    });
    var nHeavy = atoms.length;
    var mwEst = atoms.reduce(function (acc, a) { return acc + (weights[a] || 12.011); }, 0) + Math.max(0, nHeavy) * 1.008;
    var nN = atoms.filter(function (a) { return a === "N" || a === "n"; }).length;
    var nO = atoms.filter(function (a) { return a === "O" || a === "o"; }).length;
    var nC = atoms.filter(function (a) { return a === "C" || a === "c"; }).length;
    var logpEst = 0.29 * nC - 0.35 * (nN + nO);
    var tpsaEst = nN * 18.0 + nO * 19.0;
    var qedEst = Math.max(0.1, Math.min(0.96, 0.88 - 0.08 * Math.abs(logpEst - 2.1)));
    return { toks: toks, atoms: atoms, nHeavy: nHeavy, mwEst: mwEst, logpEst: logpEst, tpsaEst: tpsaEst, hba: nN + nO, qedEst: qedEst };
  }

  function renderSmilesSandbox() {
    var input = $("#tut-smiles-input");
    if (!input) return;
    var res = analyzeSmiles(input.value);
    var svgEl = $("#tut-smiles-svg");
    if (svgEl) {
      var n = Math.min(18, Math.max(1, res.atoms.length));
      var pts = [];
      for (var i = 0; i < n; i++) {
        var ang = (i / Math.max(3, n)) * Math.PI * 1.85;
        pts.push({ x: 135 + 48 * Math.cos(ang) + (i % 3) * 12, y: 54 + 34 * Math.sin(ang), el: res.atoms[i] || "C" });
      }
      var edges = "";
      for (i = 0; i < n - 1; i++) {
        edges += "<line x1='" + pts[i].x.toFixed(1) + "' y1='" + pts[i].y.toFixed(1) + "' x2='" + pts[i + 1].x.toFixed(1) + "' y2='" + pts[i + 1].y.toFixed(1) + "' stroke='#94a3b8' stroke-width='2'/>";
      }
      var nodes = pts.map(function (pt) {
        var col = (pt.el === "O" || pt.el === "o") ? "#dc2626" : ((pt.el === "N" || pt.el === "n") ? "#2563eb" : "#0f766e");
        return "<circle cx='" + pt.x.toFixed(1) + "' cy='" + pt.y.toFixed(1) + "' r='8' fill='" + col + "'/><text x='" + pt.x.toFixed(1) + "' y='" + (pt.y + 3).toFixed(1) + "' text-anchor='middle' font-size='8' fill='#fff'>" + esc(pt.el) + "</text>";
      }).join("");
      svgEl.innerHTML = "<svg viewBox='0 0 270 110' role='img' aria-label='SMILES graph'>" + edges + nodes + "</svg>";
    }
    var outEl = $("#tut-smiles-out");
    if (outEl) {
      outEl.innerHTML =
        "<div style='display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:6px;'>" +
        "  <div><strong>Heavy:</strong> <span class='mono'>" + res.nHeavy + "</span></div>" +
        "  <div><strong>LogP~:</strong> <span class='mono'>" + fmt(res.logpEst, 2) + "</span></div>" +
        "  <div><strong>QED~:</strong> <span class='mono'>" + fmt(res.qedEst, 2) + "</span></div>" +
        "</div>" +
        "<div class='mono' style='font-size:0.74rem;color:var(--ink-muted);word-break:break-all;'>Tokens (" + res.toks.length + "): [" + esc(res.toks.slice(0, 14).join(", ")) + (res.toks.length > 14 ? ", ..." : "") + "]</div>";
    }
  }

  /* ── Sandbox 2: Parameter-Shift PQC & Kraus Noise ───────────────────── */
  function renderPqcSandbox() {
    var t0El = $("#tut-pqc-t0"), t1El = $("#tut-pqc-t1"), pEl = $("#tut-pqc-noise");
    if (!t0El || !t1El || !pEl) return;
    var t0 = Number(t0El.value), t1 = Number(t1El.value), p = Number(pEl.value);
    if ($("#tut-pqc-t0-val")) $("#tut-pqc-t0-val").textContent = fmt(t0, 2) + " rad";
    if ($("#tut-pqc-t1-val")) $("#tut-pqc-t1-val").textContent = fmt(t1, 2) + " rad";
    if ($("#tut-pqc-noise-val")) $("#tut-pqc-noise-val").textContent = fmt(p, 2);

    // Exact Ry(t0) on q0, Rx(t1) on q1, CNOT(0,1) -> <Z0 Z1> = cos(t1), noisy damp ~(1-p)^2
    function expZZ(a0, a1) { return Math.cos(a1) * (1 - 0.12 * Math.sin(a0) * Math.sin(a0)); }
    var ideal = expZZ(t0, t1);
    var damp = Math.pow(1 - p, 2);
    var noisy = ideal * damp;
    var shiftGrad = 0.5 * (expZZ(t0, t1 + Math.PI * 0.5) - expZZ(t0, t1 - Math.PI * 0.5));
    var purity = Math.max(0.25, 1 - 1.5 * p + 0.65 * p * p);

    var outEl = $("#tut-pqc-out");
    if (outEl) {
      outEl.innerHTML =
        "<div style='display:grid;grid-template-columns:repeat(2,1fr);gap:6px;'>" +
        "  <div><strong>Ideal &lt;ZZ&gt;:</strong> <span class='mono'>" + fmt(ideal, 4) + "</span></div>" +
        "  <div><strong>Noisy &lt;ZZ&gt;:</strong> <span class='mono'>" + fmt(noisy, 4) + "</span></div>" +
        "  <div><strong>Param-Shift d/dt1:</strong> <span class='mono'>" + fmt(shiftGrad, 4) + "</span></div>" +
        "  <div><strong>Purity Tr(rho^2):</strong> <span class='mono'>" + fmt(purity, 4) + "</span></div>" +
        "</div>";
    }
    var chartEl = $("#tut-pqc-chart");
    if (chartEl) {
      var xs = [], ys = [];
      for (var k = 0; k <= 12; k++) {
        var ang = -Math.PI + (k / 12) * 2 * Math.PI;
        xs.push(fmt(ang, 1));
        ys.push(expZZ(t0, ang) * damp);
      }
      Core.renderLineChart(chartEl, { title: "PQC <ZZ>(theta_1)", xLabel: "theta_1", yLabel: "<ZZ>", x: xs, traces: [{ name: "Noisy <ZZ>", y: ys, color: "c1" }] });
    }
  }

  /* ── Sandbox 3: Fault-Tolerant Quantum Resource Estimator ───────────── */
  var QRE_PROFILES = {
    H2: { so: 8, lam: 1.65, rank: 6 },
    LiH: { so: 12, lam: 4.2, rank: 10 },
    H2O: { so: 48, lam: 36.4, rank: 28 },
    Cr2: { so: 84, lam: 98.5, rank: 46 },
    LiPF6_EC: { so: 96, lam: 118.0, rank: 54 },
    FeMoco: { so: 152, lam: 318.0, rank: 115 }
  };

  function renderQreSandbox() {
    var molEl = $("#tut-qre-mol"), perrEl = $("#tut-qre-perr");
    if (!molEl || !perrEl) return;
    var mol = QRE_PROFILES[molEl.value] || QRE_PROFILES.FeMoco;
    var pErr = Number(perrEl.value) || 0.0001;
    if ($("#tut-qre-perr-val")) $("#tut-qre-perr-val").textContent = pErr.toExponential(1);

    var nLog = Math.round(mol.so + 2 * Math.ceil(Math.log2(mol.so)) + 44);
    var tCnt = Math.round(4 * Math.ceil((Math.PI * mol.lam) / (2 * 0.0016)) * 28 * mol.rank * Math.log2(mol.so));
    var d = 3;
    for (var cand = 3; cand <= 31; cand += 2) {
      var pL = 0.03 * Math.pow(pErr / 0.01, (cand + 1) / 2);
      if (pL * Math.max(1, tCnt / 12) <= 0.01) { d = cand; break; }
    }
    var nAlgo = nLog * 2 * d * d;
    var nFac = Math.min(16, Math.max(2, Math.ceil(nLog / 120) + 2));
    var nTf = nFac * Math.max(1200, 14 * 2 * d * d);
    var nTot = nAlgo + nTf;
    var rtSec = (tCnt / nFac) * d * 6 * 150e-9;
    var rtStr = rtSec < 60 ? fmt(rtSec, 2) + " s" : (rtSec < 3600 ? fmt(rtSec / 60, 2) + " min" : fmt(rtSec / 3600, 2) + " hr");

    var outEl = $("#tut-qre-out");
    if (outEl) {
      outEl.innerHTML =
        "<div style='display:grid;grid-template-columns:repeat(2,1fr);gap:6px;'>" +
        "  <div><strong>Logical Qubits:</strong> <span class='mono'>" + nLog + "</span></div>" +
        "  <div><strong>Code Dist d:</strong> <span class='mono'>" + d + "</span></div>" +
        "  <div><strong>Physical Qubits:</strong> <span class='mono'>" + nTot.toLocaleString() + "</span></div>" +
        "  <div><strong>Est. Runtime:</strong> <span class='mono'>" + esc(rtStr) + "</span></div>" +
        "</div>";
    }
    var chartEl = $("#tut-qre-chart");
    if (chartEl) {
      Core.renderBarChart(chartEl, {
        title: "Physical Footprint Breakdown",
        yLabel: "Qubits",
        items: [
          { label: "Algo Array", value: nAlgo, color: "c1" },
          { label: "T-Factories", value: nTf, color: "c2" },
          { label: "Total", value: nTot, color: "c3" }
        ]
      });
    }
  }

  /* ── Render 12 Interactive Katas ────────────────────────────────────── */
  function renderLessons() {
    var sel = $("#tut-track-filter");
    var grid = $("#tut-kata-grid");
    if (!grid) return;
    var tr = sel ? sel.value : "";
    var done = loadDoneMap();
    var isVi = Core.getPrefs().lang === "vi";

    var visible = LESSONS.filter(function (l) { return !tr || l.track === tr; });
    grid.innerHTML = visible.map(function (l) {
      var isDone = !!done[l.id];
      var colabUrl = "https://colab.research.google.com/github/" + repoSlug + "/blob/main/notebooks/" + encodeURIComponent(l.colab_notebook);
      var titleTxt = isVi && l.vi_title ? l.vi_title : l.title;
      var goalTxt = isVi && l.vi_goal ? l.vi_goal : l.goal;
      return (
        "<article class='blueprint-card' data-kata='" + esc(l.id) + "'>" +
        "  <div>" +
        "    <div class='blueprint-card-head'>" +
        "      <div><h3 class='blueprint-name'>" + esc(titleTxt) + "</h3><div class='blueprint-sub'>" + esc(l.level) + " · ~" + esc(l.est_minutes) + " min</div></div>" +
        "      <span class='tag'>" + (isDone ? "Completed ✓" : "Kata #" + l.index) + "</span>" +
        "    </div>" +
        "    <p class='blueprint-focus' style='margin-top:8px;'><strong>Goal:</strong> " + esc(goalTxt) + "</p>" +
        "    <p class='panel-note' style='margin-top:6px;'>" + esc(l.concept) + "</p>" +
        "    <div class='setup-card' style='margin-top:8px;'><pre style='margin:0;'>" + esc(l.code_snippet) + "</pre></div>" +
        "    <div class='mono' style='font-size:0.75rem;color:var(--ink-muted);margin-top:6px;'>CLI: " + esc(l.cli_cmd) + "</div>" +
        "  </div>" +
        "  <div class='blueprint-foot'>" +
        "    <button type='button' class='btn btn-sm " + (isDone ? "btn-primary" : "") + " js-toggle-kata' data-id='" + esc(l.id) + "'>" + (isDone ? "Verified ✓" : "Complete Kata") + "</button>" +
        "    <div style='display:flex;gap:5px;'>" +
        "      <a class='btn btn-sm' href='" + esc(l.studio_href) + "'>3D Studio</a>" +
        "      <a class='btn btn-sm btn-cobalt' href='" + esc(colabUrl) + "' target='_blank' rel='noopener'>Colab ↗</a>" +
        "    </div>" +
        "  </div>" +
        "</article>"
      );
    }).join("") || "<div class='panel-note'>No tutorials matched.</div>";
  }

  function init() {
    Core.buildChrome("tutorials");
    var trSel = $("#tut-track-filter");
    if (trSel && TRACKS.length) {
      TRACKS.forEach(function (tr) {
        var opt = document.createElement("option");
        opt.value = tr.id;
        opt.textContent = tr.title;
        trSel.appendChild(opt);
      });
      trSel.addEventListener("change", renderLessons);
    }

    if ($("#tut-smiles-input")) {
      $("#tut-smiles-input").addEventListener("input", renderSmilesSandbox);
      Core.$$(".js-smi-preset").forEach(function (btn) {
        btn.addEventListener("click", function () {
          $("#tut-smiles-input").value = btn.getAttribute("data-smi") || "";
          renderSmilesSandbox();
        });
      });
      renderSmilesSandbox();
    }

    ["#tut-pqc-t0", "#tut-pqc-t1", "#tut-pqc-noise"].forEach(function (sel) {
      if ($(sel)) $(sel).addEventListener("input", renderPqcSandbox);
    });
    renderPqcSandbox();

    if ($("#tut-qre-mol")) $("#tut-qre-mol").addEventListener("change", renderQreSandbox);
    if ($("#tut-qre-perr")) $("#tut-qre-perr").addEventListener("input", renderQreSandbox);
    renderQreSandbox();

    document.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest && ev.target.closest(".js-toggle-kata");
      if (btn) {
        var kid = btn.getAttribute("data-id");
        var done = loadDoneMap();
        done[kid] = !done[kid];
        saveDoneMap(done);
        renderLessons();
        Core.showToast(done[kid] ? "Kata verified & recorded." : "Kata unchecked.");
      }
    });

    if ($("#tut-mark-all-btn")) {
      $("#tut-mark-all-btn").addEventListener("click", function () {
        var done = loadDoneMap();
        LESSONS.filter(function (l) { return l.track === "track_atomistic"; }).forEach(function (l) { done[l.id] = true; });
        saveDoneMap(done);
        renderLessons();
      });
    }
    if ($("#tut-reset-prog-btn")) {
      $("#tut-reset-prog-btn").addEventListener("click", function () {
        saveDoneMap({});
        renderLessons();
      });
    }

    renderLessons();
    updateProgress();
    root.addEventListener("aql:prefs-changed", renderLessons);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(typeof window !== "undefined" ? window : globalThis);
