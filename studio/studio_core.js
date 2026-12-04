/* Atomistic Quantum Lab — Shared UI Core, Charts, SHA-256 Vault & Command Palette */
(function (root) {
  "use strict";

  var STORAGE_PREFS = "aql-prefs";
  var STORAGE_SHORTLIST = "aql-shortlist";
  var STORAGE_PACKETS = "aql-packets";

  var REPO_URL = "https://github.com/tun539/Atomistic-Quantum-Lab";
  var LIVE_URL = "https://tun539.github.io/Atomistic-Quantum-Lab/";

  var I18N = {
    en: {
      brand: "Atomistic Quantum Lab",
      nav_studio: "1. 3D Simulation Studio",
      nav_methods: "2. 260 Sovereign 3D Models",
      nav_structure: "3. 3D Structure & QM/MM",
      nav_evidence: "4. 12-Oracle Evidence",
      nav_tutorials: "5. Beginner Tutorials & Katas",
      btn_jump: "Quick Jump",
      btn_tour: "30s Guided Tour",
      btn_beginner: "Beginner Mode",
      btn_share: "Share State URL",
      btn_okabe: "Okabe-Ito",
      btn_setup: "Setup & Tools",
      btn_github: "GitHub ↗",
      btn_lang: "EN / VI",
      tour_done: "Tour completed and SHA-256 packet saved to vault.",
      copied_url: "State permalink copied to clipboard.",
      saved_packet: "Tamper-evident SHA-256 packet recorded in vault."
    },
    vi: {
      brand: "Atomistic Quantum Lab",
      nav_studio: "1. Studio Mo Phong 3D",
      nav_methods: "2. 260 Mo Hinh 3D Doc Lap",
      nav_structure: "3. Cau Truc 3D & QM/MM",
      nav_evidence: "4. Kiem Chung 12 Oracle",
      nav_tutorials: "5. Huong Dan & Kata",
      btn_jump: "Mo Nhanh",
      btn_tour: "Huong Dan 30s",
      btn_beginner: "Che Do Nguoi Moi",
      btn_share: "Chia Se URL",
      btn_okabe: "Okabe-Ito",
      btn_setup: "Cai Dat & Tool",
      btn_github: "GitHub ↗",
      btn_lang: "VI / EN",
      tour_done: "Da hoan tat huong dan va luu goi bang chung SHA-256.",
      copied_url: "Da sao chep lien ket trang thai.",
      saved_packet: "Da luu goi bang chung SHA-256 vao kho."
    }
  };

  function $(sel, scope) {
    return (scope || document).querySelector(sel);
  }

  function $$(sel, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(sel));
  }

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmt(num, digits) {
    var n = Number(num);
    if (!Number.isFinite(n)) return "—";
    var d = digits == null ? 3 : digits;
    if (Math.abs(n) > 0 && Math.abs(n) < Math.pow(10, -d)) {
      return n.toExponential(2);
    }
    return n.toFixed(d);
  }

  function readStorage(key, fallback) {
    try {
      var raw = root.localStorage && root.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function writeStorage(key, val) {
    try {
      if (root.localStorage) {
        root.localStorage.setItem(key, JSON.stringify(val));
      }
    } catch (_e) {}
  }

  function getPrefs() {
    var base = { lang: "en", okabe: false, beginner: false };
    return Object.assign(base, readStorage(STORAGE_PREFS, {}));
  }

  function setPrefs(patch) {
    var next = Object.assign(getPrefs(), patch);
    writeStorage(STORAGE_PREFS, next);
    applyPrefs(next);
    return next;
  }

  function t(key) {
    var lang = getPrefs().lang || "en";
    var dict = I18N[lang] || I18N.en;
    return dict[key] || I18N.en[key] || key;
  }

  function applyPrefs(prefs) {
    var p = prefs || getPrefs();
    if (typeof document === "undefined") return;
    var rootEl = document.documentElement;
    if (p.okabe) {
      rootEl.setAttribute("data-palette", "okabe");
    } else {
      rootEl.removeAttribute("data-palette");
    }
    if (p.beginner) {
      rootEl.setAttribute("data-beginner", "1");
    } else {
      rootEl.removeAttribute("data-beginner");
    }
    rootEl.setAttribute("lang", p.lang === "vi" ? "vi" : "en");

    var okBtn = $("#aql-btn-okabe");
    if (okBtn) okBtn.setAttribute("aria-pressed", p.okabe ? "true" : "false");

    var begBtn = $("#aql-btn-beginner");
    if (begBtn) begBtn.setAttribute("aria-pressed", p.beginner ? "true" : "false");

    var langBtn = $("#aql-btn-lang");
    if (langBtn) langBtn.textContent = p.lang === "vi" ? "VI / EN" : "EN / VI";

    $$("[data-i18n]").forEach(function (el) {
      var k = el.getAttribute("data-i18n");
      if (k) el.textContent = t(k);
    });
  }

  function getPaletteHex(colorKey) {
    if (typeof document === "undefined" || typeof getComputedStyle !== "function") {
      var fallback = {
        c1: "#1e4d92",
        c2: "#b85627",
        c3: "#113b31",
        c4: "#2d7a64",
        c5: "#8f4f8e",
        c6: "#5278a8"
      };
      return fallback[colorKey] || colorKey || "#1e4d92";
    }
    var styles = getComputedStyle(document.documentElement);
    if (colorKey && /^c[1-6]$/.test(colorKey)) {
      var val = styles.getPropertyValue("--" + colorKey).trim();
      if (val) return val;
    }
    return colorKey || styles.getPropertyValue("--c1").trim() || "#1e4d92";
  }

  function getBundle() {
    return root.__AQL_BUNDLE__ || {
      repo: { slug: "tun539/Atomistic-Quantum-Lab", url: REPO_URL, liveUrl: LIVE_URL, revision: "local", builtAt: "" },
      engines: {},
      pillars: [],
      blueprints: { total: 0, taxonomy: {}, index: {}, records: [] },
      structures: {},
      prd: { oracles: [] }
    };
  }

  function getShortlist() {
    var list = readStorage(STORAGE_SHORTLIST, []);
    return Array.isArray(list) ? list : [];
  }

  function setShortlist(ids) {
    var unique = Array.from(new Set(ids || [])).slice(0, 12);
    writeStorage(STORAGE_SHORTLIST, unique);
    return unique;
  }

  function getPackets() {
    var list = readStorage(STORAGE_PACKETS, []);
    return Array.isArray(list) ? list : [];
  }

  function fallbackSha256(str) {
    // Deterministic 256-bit hex fallback only when Web Crypto subtle is unavailable
    var h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      for (var k = 0; k < 8; k++) {
        h[k] = (Math.imul(h[k] ^ ch, 0x01000193) + k * 0x9e3779b9) >>> 0;
      }
    }
    return h.map(function (n) { return n.toString(16).padStart(8, "0"); }).join("");
  }

  function sha256Hex(text) {
    var str = String(text || "");
    if (root.crypto && root.crypto.subtle && typeof TextEncoder !== "undefined") {
      var bytes = new TextEncoder().encode(str);
      return root.crypto.subtle.digest("SHA-256", bytes).then(function (buf) {
        var arr = Array.from(new Uint8Array(buf));
        return arr.map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
      }).catch(function () {
        return fallbackSha256(str);
      });
    }
    return Promise.resolve(fallbackSha256(str));
  }

  function savePacket(entry) {
    var payload = Object.assign({
      schema: "aql-packet/1",
      createdAt: new Date().toISOString(),
      repo: "tun539/Atomistic-Quantum-Lab"
    }, entry || {});
    var canonical = JSON.stringify(payload);
    return sha256Hex(canonical).then(function (digest) {
      var record = Object.assign({}, payload, { sha256: digest });
      var list = getPackets();
      list.unshift(record);
      if (list.length > 40) list = list.slice(0, 40);
      writeStorage(STORAGE_PACKETS, list);
      return record;
    });
  }

  function showToast(msg) {
    if (typeof document === "undefined") return;
    var el = $("#aql-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "aql-toast";
      el.className = "aql-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("is-open");
    clearTimeout(el._timer);
    el._timer = setTimeout(function () {
      el.classList.remove("is-open");
    }, 3200);
  }

  function ensureTooltip() {
    var tip = $("#aql-chart-tooltip");
    if (!tip) {
      tip = document.createElement("div");
      tip.id = "aql-chart-tooltip";
      tip.className = "chart-tooltip";
      document.body.appendChild(tip);
    }
    return tip;
  }

  function bindChartTooltip(svg, points) {
    var tip = ensureTooltip();
    var circles = $$("[data-pt]", svg);
    circles.forEach(function (node) {
      node.addEventListener("mouseenter", function (ev) {
        var idx = Number(node.getAttribute("data-pt"));
        var info = points[idx];
        if (!info) return;
        tip.innerHTML = "<strong>" + esc(info.label) + "</strong><br>" + esc(info.xText) + " : " + esc(info.yText);
        tip.style.display = "block";
        tip.style.left = Math.min(window.innerWidth - 220, ev.clientX + 12) + "px";
        tip.style.top = Math.max(8, ev.clientY - 40) + "px";
      });
      node.addEventListener("mousemove", function (ev) {
        tip.style.left = Math.min(window.innerWidth - 220, ev.clientX + 12) + "px";
        tip.style.top = Math.max(8, ev.clientY - 40) + "px";
      });
      node.addEventListener("mouseleave", function () {
        tip.style.display = "none";
      });
    });
  }

  function renderLineChart(container, spec) {
    if (!container) return;
    var x = (spec && spec.x) || [];
    var traces = (spec && spec.traces) || [];
    if (!x.length || !traces.length) {
      container.innerHTML = "<div class='panel-note'>No chart points available.</div>";
      return;
    }

    var W = 540;
    var H = 248;
    var pad = { t: 24, r: 18, b: 38, l: 56 };
    var pw = W - pad.l - pad.r;
    var ph = H - pad.t - pad.b;

    var xMin = Math.min.apply(null, x);
    var xMax = Math.max.apply(null, x);
    if (xMax === xMin) xMax = xMin + 1;

    var allY = [];
    traces.forEach(function (tr) {
      (tr.y || []).forEach(function (val) {
        if (Number.isFinite(val)) allY.push(val);
      });
    });
    if (!allY.length) allY = [0, 1];
    var yMin = Math.min.apply(null, allY);
    var yMax = Math.max.apply(null, allY);
    if (yMax === yMin) {
      yMax += 1;
      yMin -= 1;
    }
    var yPad = (yMax - yMin) * 0.08;
    yMin -= yPad;
    yMax += yPad;

    function sx(xv) {
      return pad.l + ((xv - xMin) / (xMax - xMin)) * pw;
    }
    function sy(yv) {
      return pad.t + (1 - (yv - yMin) / (yMax - yMin)) * ph;
    }

    var grid = "";
    for (var g = 0; g <= 4; g++) {
      var gy = pad.t + (ph * g) / 4;
      var yVal = yMax - ((yMax - yMin) * g) / 4;
      grid += "<line x1='" + pad.l + "' y1='" + gy.toFixed(1) + "' x2='" + (W - pad.r) + "' y2='" + gy.toFixed(1) + "' stroke='#d8e2db' stroke-width='1'/>";
      grid += "<text x='" + (pad.l - 7) + "' y='" + (gy + 3).toFixed(1) + "' text-anchor='end' font-size='10' fill='#4b5e59' font-family='var(--font-mono)'>" + esc(fmt(yVal, 2)) + "</text>";
    }

    for (var gx = 0; gx <= 4; gx++) {
      var px = pad.l + (pw * gx) / 4;
      var xVal = xMin + ((xMax - xMin) * gx) / 4;
      grid += "<text x='" + px.toFixed(1) + "' y='" + (H - 17) + "' text-anchor='middle' font-size='10' fill='#4b5e59' font-family='var(--font-mono)'>" + esc(fmt(xVal, 2)) + "</text>";
    }

    var paths = "";
    var dots = "";
    var legend = "";
    var ptMeta = [];

    traces.forEach(function (tr, ti) {
      var col = getPaletteHex(tr.color || ("c" + ((ti % 6) + 1)));
      var ys = tr.y || [];
      var d = "";
      for (var i = 0; i < Math.min(x.length, ys.length); i++) {
        var cx = sx(x[i]);
        var cy = sy(ys[i]);
        d += (i === 0 ? "M" : "L") + cx.toFixed(1) + " " + cy.toFixed(1);
        if (i % Math.max(1, Math.floor(x.length / 18)) === 0 || i === x.length - 1) {
          var pIdx = ptMeta.length;
          ptMeta.push({
            label: tr.name || "Series",
            xText: fmt(x[i], 3),
            yText: fmt(ys[i], 4)
          });
          dots += "<circle data-pt='" + pIdx + "' cx='" + cx.toFixed(1) + "' cy='" + cy.toFixed(1) + "' r='3.5' fill='" + esc(col) + "' stroke='#ffffff' stroke-width='1.1' style='cursor:pointer'/>";
        }
      }
      var dash = tr.dashed ? " stroke-dasharray='5 4'" : "";
      paths += "<path d='" + d + "' fill='none' stroke='" + esc(col) + "' stroke-width='2.3'" + dash + "/>";

      var lx = pad.l + ti * 126;
      if (lx < W - 80) {
        legend += "<line x1='" + lx + "' y1='11' x2='" + (lx + 15) + "' y2='11' stroke='" + esc(col) + "' stroke-width='2.5'" + dash + "/>";
        legend += "<text x='" + (lx + 20) + "' y='14' font-size='10.5' fill='#142622'>" + esc(tr.name || "Trace") + "</text>";
      }
    });

    var markerLine = "";
    if (typeof spec.markerX === "number" && spec.markerX >= xMin && spec.markerX <= xMax) {
      var mx = sx(spec.markerX);
      markerLine = "<line x1='" + mx.toFixed(1) + "' y1='" + pad.t + "' x2='" + mx.toFixed(1) + "' y2='" + (H - pad.b) + "' stroke='#113b31' stroke-width='1.5' stroke-dasharray='3 3'/>";
    }

    var axisLabels =
      "<text x='" + (pad.l + pw / 2) + "' y='" + (H - 3) + "' text-anchor='middle' font-size='10.5' fill='#4b5e59'>" + esc(spec.xLabel || "") + "</text>" +
      "<text x='13' y='" + (pad.t + ph / 2) + "' transform='rotate(-90 13 " + (pad.t + ph / 2) + ")' text-anchor='middle' font-size='10.5' fill='#4b5e59'>" + esc(spec.yLabel || "") + "</text>";

    container.innerHTML =
      "<svg viewBox='0 0 " + W + " " + H + "' role='img' aria-label='" + esc(spec.title || "Scientific chart") + "'>" +
      grid + markerLine + paths + dots + legend + axisLabels +
      "</svg>";

    bindChartTooltip(container.querySelector("svg"), ptMeta);
  }

  function renderBarChart(container, spec) {
    if (!container) return;
    var items = (spec && spec.items) || [];
    if (!items.length) {
      container.innerHTML = "<div class='panel-note'>No bar data available.</div>";
      return;
    }

    var W = 540;
    var H = 220;
    var pad = { t: 20, r: 16, b: 44, l: 54 };
    var pw = W - pad.l - pad.r;
    var ph = H - pad.t - pad.b;

    var maxV = Math.max.apply(null, items.map(function (it) { return Math.abs(Number(it.value) || 0); }).concat([1e-6]));
    var barW = pw / items.length;
    var bars = "";
    var ptMeta = [];

    items.forEach(function (it, idx) {
      var val = Number(it.value) || 0;
      var bh = Math.max(3, (Math.abs(val) / maxV) * ph);
      var bx = pad.l + idx * barW + barW * 0.18;
      var bw = Math.max(10, barW * 0.64);
      var by = pad.t + ph - bh;
      var col = getPaletteHex(it.color || ("c" + ((idx % 6) + 1)));
      var pIdx = ptMeta.length;
      ptMeta.push({ label: it.label, xText: spec.yLabel || "Value", yText: fmt(val, 4) });
      bars += "<rect data-pt='" + pIdx + "' x='" + bx.toFixed(1) + "' y='" + by.toFixed(1) + "' width='" + bw.toFixed(1) + "' height='" + bh.toFixed(1) + "' rx='3' fill='" + esc(col) + "' style='cursor:pointer'/>";
      bars += "<text x='" + (bx + bw / 2).toFixed(1) + "' y='" + (H - 18) + "' text-anchor='middle' font-size='10' fill='#4b5e59'>" + esc(String(it.label).slice(0, 14)) + "</text>";
    });

    container.innerHTML =
      "<svg viewBox='0 0 " + W + " " + H + "' role='img' aria-label='" + esc(spec.title || "Comparison bar chart") + "'>" +
      "<line x1='" + pad.l + "' y1='" + (pad.t + ph) + "' x2='" + (W - pad.r) + "' y2='" + (pad.t + ph) + "' stroke='#ced9d1'/>" +
      bars +
      "<text x='13' y='" + (pad.t + ph / 2) + "' transform='rotate(-90 13 " + (pad.t + ph / 2) + ")' text-anchor='middle' font-size='10.5' fill='#4b5e59'>" + esc(spec.yLabel || "") + "</text>" +
      "</svg>";

    bindChartTooltip(container.querySelector("svg"), ptMeta);
  }

  function buildChrome(activePage) {
    if (typeof document === "undefined") return;
    var bundle = getBundle();
    var repoUrl = (bundle.repo && bundle.repo.url) || REPO_URL;
    var repoSlug = (bundle.repo && bundle.repo.slug) || "tun539/Atomistic-Quantum-Lab";
    var navItems = [
      { id: "index", href: "index.html", key: "nav_studio" },
      { id: "methods", href: "methods.html", key: "nav_methods" },
      { id: "structure", href: "structure.html", key: "nav_structure" },
      { id: "evidence", href: "evidence.html", key: "nav_evidence" },
      { id: "tutorials", href: "tutorials.html", key: "nav_tutorials" }
    ];

    var header = $("#aql-topbar");
    if (header) {
      header.className = "aql-topbar";
      header.innerHTML =
        "<div class='aql-topbar-inner'>" +
        "  <a class='aql-brand' href='index.html'>" +
        "    <img src='favicon.svg' alt='' width='28' height='28'>" +
        "    <span data-i18n='brand'>" + esc(t("brand")) + "</span>" +
        "  </a>" +
        "  <nav class='aql-nav' aria-label='Primary'>" +
        navItems.map(function (it) {
          var curr = it.id === activePage ? " aria-current='page'" : "";
          return "<a href='" + it.href + "'" + curr + " data-i18n='" + it.key + "'>" + esc(t(it.key)) + "</a>";
        }).join("") +
        "  </nav>" +
        "  <div class='aql-actions'>" +
        "    <button type='button' class='btn btn-sm' id='aql-btn-cmd'><span data-i18n='btn_jump'>" + esc(t("btn_jump")) + "</span> <span class='kbd'>Ctrl+K</span></button>" +
        "    <button type='button' class='btn btn-sm btn-cobalt' id='btn-tour' data-i18n='btn_tour'>" + esc(t("btn_tour")) + "</button>" +
        "    <button type='button' class='btn btn-sm' id='aql-btn-beginner' aria-pressed='false' data-i18n='btn_beginner'>" + esc(t("btn_beginner")) + "</button>" +
        "    <button type='button' class='btn btn-sm' id='aql-btn-setup' data-i18n='btn_setup'>" + esc(t("btn_setup")) + "</button>" +
        "    <button type='button' class='btn btn-sm' id='aql-btn-share' data-i18n='btn_share'>" + esc(t("btn_share")) + "</button>" +
        "    <button type='button' class='btn btn-sm' id='aql-btn-okabe' aria-pressed='false' data-i18n='btn_okabe'>" + esc(t("btn_okabe")) + "</button>" +
        "    <button type='button' class='btn btn-sm' id='aql-btn-lang'>EN / VI</button>" +
        "    <a class='btn btn-sm btn-primary' id='aql-btn-github' href='" + esc(repoUrl) + "' target='_blank' rel='noopener' data-i18n='btn_github'>" + esc(t("btn_github")) + "</a>" +
        "  </div>" +
        "</div>";
    }

    var footer = $("#aql-footer");
    if (footer) {
      var rev = (bundle.repo && bundle.repo.revision) || "local";
      footer.className = "aql-footer";
      footer.innerHTML =
        "<div>Atomistic Quantum Lab (<a class='mono' href='" + esc(repoUrl) + "' target='_blank' rel='noopener'>" + esc(repoSlug) + "</a> · rev <span class='mono'>" + esc(rev) + "</span>)</div>" +
        "<div class='aql-footer-links'>" +
        "  <a href='llms.txt'>llms.txt</a>" +
        "  <a href='catalog.json'>catalog.json</a>" +
        "  <a href='catalog.bib'>catalog.bib</a>" +
        "  <a href='atomistic-quantum-lab-offline.zip'>Offline ZIP</a>" +
        "  <a href='" + esc(repoUrl + "/blob/main/ENVIRONMENT_SETUP.md") + "' target='_blank' rel='noopener'>Setup Guide</a>" +
        "  <a href='https://github.com/tun539/Atomistic-Quantum-Lab' target='_blank' rel='noopener'>GitHub</a>" +
        "</div>";
    }

    initSetupModal(repoUrl);
    initCommandPalette(bundle);
    bindChromeEvents(activePage);
    applyPrefs(getPrefs());
  }

  function initSetupModal(repoUrl) {
    if ($("#aql-setup-modal")) return;
    var modal = document.createElement("div");
    modal.id = "aql-setup-modal";
    modal.className = "aql-modal-backdrop";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Environment setup and official scientific tools");
    modal.innerHTML =
      "<div class='aql-modal'>" +
      "  <div class='aql-modal-head'>" +
      "    <strong>Environment Setup, Scientific Tools &amp; Source Repo</strong>" +
      "    <button type='button' class='btn btn-sm' id='aql-setup-close'>Close</button>" +
      "  </div>" +
      "  <div class='aql-modal-body'>" +
      "    <p class='panel-note'>All simulation engines, bug fixes, and benchmarks live inside our owned repository. Use official runtimes below to run locally or connect via <span class='mono'>aql-mcp</span>.</p>" +
      "    <div class='setup-grid'>" +
      "      <div class='setup-card'><strong>1. Core CLI, MCP &amp; Jupyter ML Suite</strong><pre>git clone " + esc(repoUrl) + ".git\ncd Atomistic-Quantum-Lab\npip install -e \".[dev,ml]\"\naql optimize all --agent &amp;&amp; jupyter lab notebooks/</pre></div>" +
      "      <div class='setup-card'><strong>2. Full 9-Oracle Science Suite (Linux / WSL2 / CI)</strong><pre>pip install -e \".[science]\"\npython evidence/verify_science.py\npython notebooks/verify_notebooks.py\nnode scripts/verify_live_chrome.cjs _site</pre></div>" +
      "    </div>" +
      "    <div style='margin-top:12px;font-size:0.84rem;'><strong>Official Runtimes &amp; Package Docs (Non-Repo Setup Links):</strong></div>" +
      "    <div style='display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;'>" +
      "      <a class='tag' href='https://www.python.org/downloads/' target='_blank' rel='noopener'>Python 3.10–3.12 ↗</a>" +
      "      <a class='tag' href='https://docs.astral.sh/uv/' target='_blank' rel='noopener'>uv Installer ↗</a>" +
      "      <a class='tag' href='https://pytorch.org/' target='_blank' rel='noopener'>PyTorch ↗</a>" +
      "      <a class='tag' href='https://jupyter.org/' target='_blank' rel='noopener'>JupyterLab ↗</a>" +
      "      <a class='tag' href='https://nodejs.org/' target='_blank' rel='noopener'>Node.js 20+ ↗</a>" +
      "      <a class='tag' href='https://pyscf.org/' target='_blank' rel='noopener'>PySCF Docs ↗</a>" +
      "      <a class='tag' href='https://qutip.org/' target='_blank' rel='noopener'>QuTiP 5 Docs ↗</a>" +
      "      <a class='tag' href='https://wiki.fysik.dtu.dk/ase/' target='_blank' rel='noopener'>ASE Docs ↗</a>" +
      "      <a class='tag' href='https://pymatgen.org/' target='_blank' rel='noopener'>pymatgen ↗</a>" +
      "      <a class='tag' href='https://www.rdkit.org/' target='_blank' rel='noopener'>RDKit ↗</a>" +
      "      <a class='tag' href='https://biopython.org/' target='_blank' rel='noopener'>Biopython ↗</a>" +
      "      <a class='tag' href='https://www.pybamm.org/' target='_blank' rel='noopener'>PyBaMM ↗</a>" +
      "    </div>" +
      "    <div style='margin-top:12px;display:flex;flex-wrap:wrap;gap:8px;'>" +
      "      <a class='btn btn-sm btn-primary' href='" + esc(repoUrl) + "' target='_blank' rel='noopener'>Open GitHub Repo ↗</a>" +
      "      <a class='btn btn-sm' href='" + esc(repoUrl + "/blob/main/ENVIRONMENT_SETUP.md") + "' target='_blank' rel='noopener'>Full ENVIRONMENT_SETUP.md ↗</a>" +
      "      <a class='btn btn-sm btn-cobalt' href='https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/07_200_3D_Quantum_Models_Visual_Explorer.ipynb' target='_blank' rel='noopener'>200-Model Colab ↗</a>" +
      "      <a class='btn btn-sm' href='https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/06_LLM_Agent_Autonomous_DryLab_Workflow.ipynb' target='_blank' rel='noopener'>LLM Agent Colab ↗</a>" +
      "      <a class='btn btn-sm' href='https://codespaces.new/tun539/Atomistic-Quantum-Lab' target='_blank' rel='noopener'>GitHub Codespaces ↗</a>" +
      "    </div>" +
      "  </div>" +
      "</div>";
    document.body.appendChild(modal);

    function closeSetup() {
      modal.classList.remove("is-open");
    }
    $("#aql-setup-close", modal).addEventListener("click", closeSetup);
    modal.addEventListener("click", function (ev) {
      if (ev.target === modal) closeSetup();
    });
    var btn = $("#aql-btn-setup");
    if (btn) {
      btn.addEventListener("click", function () {
        modal.classList.add("is-open");
      });
    }
  }

  function bindChromeEvents(activePage) {
    var okBtn = $("#aql-btn-okabe");
    if (okBtn) {
      okBtn.addEventListener("click", function () {
        var cur = getPrefs();
        setPrefs({ okabe: !cur.okabe });
        root.dispatchEvent(new CustomEvent("aql:prefs-changed"));
      });
    }

    var begBtn = $("#aql-btn-beginner");
    if (begBtn) {
      begBtn.addEventListener("click", function () {
        var cur = getPrefs();
        setPrefs({ beginner: !cur.beginner });
        root.dispatchEvent(new CustomEvent("aql:prefs-changed"));
        showToast(!cur.beginner ? "Beginner Mode enabled — see Quick Academy banner!" : "Beginner Mode hidden.");
      });
    }

    var langBtn = $("#aql-btn-lang");
    if (langBtn) {
      langBtn.addEventListener("click", function () {
        var cur = getPrefs();
        setPrefs({ lang: cur.lang === "vi" ? "en" : "vi" });
        root.dispatchEvent(new CustomEvent("aql:prefs-changed"));
      });
    }

    var shareBtn = $("#aql-btn-share");
    if (shareBtn) {
      shareBtn.addEventListener("click", function () {
        var url = root.location ? root.location.href : LIVE_URL;
        if (root.navigator && root.navigator.clipboard && root.navigator.clipboard.writeText) {
          root.navigator.clipboard.writeText(url).catch(function () {});
        }
        showToast(t("copied_url"));
      });
    }

    var tourBtn = $("#btn-tour");
    if (tourBtn && activePage !== "index") {
      tourBtn.addEventListener("click", function () {
        root.location.href = "index.html?tour=1";
      });
    }
  }

  function initCommandPalette(bundle) {
    if ($("#aql-cmd-modal")) return;
    var modal = document.createElement("div");
    modal.id = "aql-cmd-modal";
    modal.className = "aql-modal-backdrop";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Quick command jump");
    modal.innerHTML =
      "<div class='aql-modal'>" +
      "  <div class='aql-modal-head'>" +
      "    <input id='aql-cmd-input' class='input' type='search' placeholder='Search 9 engines, 199 methods, 1MBO / 1UBQ, or pages...'>" +
      "    <button type='button' class='btn btn-sm' id='aql-cmd-close'>Esc</button>" +
      "  </div>" +
      "  <div class='aql-modal-body'>" +
      "    <ul id='aql-cmd-list' class='cmd-results'></ul>" +
      "  </div>" +
      "</div>";
    document.body.appendChild(modal);

    var input = $("#aql-cmd-input", modal);
    var listEl = $("#aql-cmd-list", modal);

    var staticEntries = [
      { title: "Page 1: 3D Simulation Studio", sub: "All 12 sovereign engines", href: "index.html" },
      { id: "methods", title: "Page 2: 260 Sovereign 3D Models", sub: "Full architecture & fix matrix", href: "methods.html" },
      { title: "Page 3: 3D Structure & QM/MM", sub: "1MBO, 1UBQ, PDB/CIF parser", href: "structure.html" },
      { title: "Page 4: 12-Oracle Evidence Vault", sub: "PRD matrix, Copilot, SHA-256", href: "evidence.html" },
      { title: "Page 5: Beginner Academy & Katas", sub: "12 interactive katas & live sandboxes", href: "tutorials.html" },
      { title: "Hybrid Quantum ML (PQC, QCNN, Kraus)", sub: "Parameter-Shift, Rotosolve & Noise", href: "index.html?engine=qml_hybrid" },
      { title: "FT-Quantum, Steane QEC & FeMoco QRE", sub: "Surface code & resource estimation", href: "index.html?engine=quantum_ft_qec" },
      { title: "OpenChem SMILES, Graph GCN & Drug RL", sub: "Lipinski, QED, DTI & REINFORCE", href: "index.html?engine=chemai_drug" },
      { title: "Quantum Theory 13-Lab (Superposition..Transmon)", sub: "Interactive 3D quantum suite", href: "index.html?engine=quantum_phenomena" },
      { title: "Quantum Turbulence (GPE Vortex Tangle)", sub: "3D filaments & BEC cascade", href: "index.html?engine=quantum_turbulence" }
    ];

    var pillarEntries = (bundle.pillars || []).map(function (p) {
      return {
        title: "Engine: " + p.title,
        sub: p.id,
        href: "index.html?engine=" + encodeURIComponent(p.id)
      };
    });

    var methodEntries = ((bundle.blueprints && bundle.blueprints.records) || []).map(function (m) {
      return {
        title: m.name,
        sub: m.category + " · " + m.engine,
        href: "index.html?engine=" + encodeURIComponent(m.engine) + "&method=" + encodeURIComponent(m.name)
      };
    });

    var allEntries = staticEntries.concat(pillarEntries, methodEntries);

    function renderMatches(query) {
      var q = String(query || "").trim().toLowerCase();
      var hits = allEntries.filter(function (it) {
        return !q || it.title.toLowerCase().indexOf(q) !== -1 || it.sub.toLowerCase().indexOf(q) !== -1;
      }).slice(0, 14);
      listEl.innerHTML = hits.map(function (it) {
        return "<li class='cmd-item'><a href='" + esc(it.href) + "'><span>" + esc(it.title) + "</span><span class='mono'>" + esc(it.sub) + "</span></a></li>";
      }).join("") || "<li class='panel-note'>No matching engine or method.</li>";
    }

    function openModal() {
      modal.classList.add("is-open");
      renderMatches("");
      setTimeout(function () { input.focus(); }, 20);
    }

    function closeModal() {
      modal.classList.remove("is-open");
    }

    var cmdBtn = $("#aql-btn-cmd");
    if (cmdBtn) cmdBtn.addEventListener("click", openModal);
    $("#aql-cmd-close", modal).addEventListener("click", closeModal);
    modal.addEventListener("click", function (ev) {
      if (ev.target === modal) closeModal();
    });
    input.addEventListener("input", function () {
      renderMatches(input.value);
    });
    document.addEventListener("keydown", function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k") {
        ev.preventDefault();
        if (modal.classList.contains("is-open")) closeModal();
        else openModal();
      } else if (ev.key === "Escape" && modal.classList.contains("is-open")) {
        closeModal();
      }
    });
  }

  var api = {
    $: $,
    $$: $$,
    esc: esc,
    fmt: fmt,
    t: t,
    getPrefs: getPrefs,
    setPrefs: setPrefs,
    getBundle: getBundle,
    getShortlist: getShortlist,
    setShortlist: setShortlist,
    getPackets: getPackets,
    savePacket: savePacket,
    sha256Hex: sha256Hex,
    showToast: showToast,
    getPaletteHex: getPaletteHex,
    renderLineChart: renderLineChart,
    renderBarChart: renderBarChart,
    buildChrome: buildChrome
  };

  root.AqlCore = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { esc: esc, fmt: fmt };
  }
})(typeof window !== "undefined" ? window : globalThis);
