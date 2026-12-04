/* Atomistic Quantum Lab — Page 2: 186 Sovereign Method Blueprints & Comparison Matrix */
(function (root) {
  "use strict";

  var Core = root.AqlCore;
  if (!Core) return;

  var $ = Core.$;
  var esc = Core.esc;
  var bundle = Core.getBundle();
  var records = (bundle.blueprints && bundle.blueprints.records) || [];

  var ENGINE_LABELS = {
    quantum_dft: "Quantum & Neural-XC",
    force_fields: "Force Fields & Active Learning",
    sqm_vibronic: "SQM & Vibronic MQB",
    coarse_grained: "Coarse-Grained Flow",
    enhanced_sampling: "Enhanced Sampling MetaD",
    qmmm_bio: "Polarizable QM/MM & Electrochem",
    catalysis_kinetics: "Catalysis & Sabatier Kinetics",
    quantum_phenomena: "Quantum Theory (13 Modes)",
    quantum_turbulence: "Quantum Turbulence & GPE",
    qml_hybrid: "Hybrid QML & QCNN",
    quantum_ft_qec: "FT-Quantum, QEC & QRE",
    chemai_drug: "OpenChem SMILES & Drug AI"
  };

  function uniqueSorted(list) {
    return Array.from(new Set(list.filter(Boolean))).sort();
  }

  function populateSelect(el, items, allLabel, labelFn) {
    if (!el) return;
    var html = "<option value=''>" + esc(allLabel) + "</option>";
    items.forEach(function (val) {
      var lbl = labelFn ? labelFn(val) : val;
      html += "<option value='" + esc(val) + "'>" + esc(lbl) + "</option>";
    });
    el.innerHTML = html;
  }

  function populateFilters() {
    var cats = uniqueSorted(records.reduce(function (acc, r) {
      return acc.concat(r.categories || [r.category]);
    }, []));
    var subs = uniqueSorted(records.reduce(function (acc, r) {
      return acc.concat(r.sections || [r.subsection]);
    }, []));
    var engs = uniqueSorted(records.map(function (r) { return r.engine; }));
    var tags = uniqueSorted(records.reduce(function (acc, r) {
      return acc.concat(r.tags || []);
    }, []));

    populateSelect($("#filter-category"), cats, "All Categories (" + cats.length + ")");
    populateSelect($("#filter-subsection"), subs, "All Subsections (" + subs.length + ")");
    populateSelect($("#filter-engine"), engs, "All Engines (" + engs.length + ")", function (e) {
      return (ENGINE_LABELS[e] || e) + " (" + e + ")";
    });
    populateSelect($("#filter-tag"), tags, "All Tags (" + tags.length + ")");

    if (root.location) {
      var q = new URLSearchParams(root.location.search);
      if (q.get("engine")) $("#filter-engine").value = q.get("engine");
      if (q.get("category")) $("#filter-category").value = q.get("category");
      if (q.get("q")) $("#filter-search").value = q.get("q");
    }
  }

  function getFiltered() {
    var q = ($("#filter-search").value || "").trim().toLowerCase();
    var cat = $("#filter-category").value;
    var sub = $("#filter-subsection").value;
    var eng = $("#filter-engine").value;
    var tag = $("#filter-tag").value;

    return records.filter(function (r) {
      if (cat && (r.categories || [r.category]).indexOf(cat) === -1) return false;
      if (sub && (r.sections || [r.subsection]).indexOf(sub) === -1) return false;
      if (eng && r.engine !== eng) return false;
      if (tag && (r.tags || []).indexOf(tag) === -1) return false;
      if (q) {
        var hay = [r.name, r.category, r.subsection, r.engine, r.focus, r.legacy_gap, r.sovereign_upgrade, (r.tags || []).join(" ")].join(" ").toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function renderCompare() {
    var ids = Core.getShortlist();
    $("#shortlist-count").textContent = ids.length + " / 4";
    var body = $("#compare-body");
    if (!body) return;

    var selected = records.filter(function (r) { return ids.indexOf(r.id) !== -1; });
    if (selected.length < 2) {
      body.className = "panel-note";
      body.innerHTML = selected.length === 1
        ? "1 method selected (<strong>" + esc(selected[0].name) + "</strong>). Select at least 1 more method to view side-by-side comparison."
        : "Select 2 to 4 blueprints using the Compare checkbox on any card below to inspect legacy gaps and sovereign upgrades side by side.";
      return;
    }

    body.className = "table-wrap";
    var cols = selected.map(function (r) {
      return "<th>" + esc(r.name) + "<div class='blueprint-sub'>" + esc(ENGINE_LABELS[r.engine] || r.engine) + "</div></th>";
    }).join("");

    function row(label, fn) {
      return "<tr><th>" + esc(label) + "</th>" + selected.map(function (r) {
        return "<td>" + fn(r) + "</td>";
      }).join("") + "</tr>";
    }

    body.innerHTML =
      "<table class='aql-table'>" +
      "  <thead><tr><th>Dimension</th>" + cols + "</tr></thead>" +
      "  <tbody>" +
      row("Category / Section", function (r) { return esc(r.category + " / " + r.subsection); }) +
      row("Method Focus", function (r) { return esc(r.focus); }) +
      row("Legacy Gap", function (r) { return esc(r.legacy_gap); }) +
      row("Sovereign Upgrade", function (r) { return esc(r.sovereign_upgrade); }) +
      row("Capabilities", function (r) { return esc((r.tags || []).join(", ")); }) +
      row("3D Workbench", function (r) {
        var href = "index.html?engine=" + encodeURIComponent(r.engine) + "&method=" + encodeURIComponent(r.name);
        return "<a class='btn btn-sm btn-primary' href='" + esc(href) + "'>Open in 3D Engine</a>";
      }) +
      "  </tbody>" +
      "</table>";
  }

  function renderGrid() {
    var items = getFiltered();
    var ids = Core.getShortlist();
    $("#methods-count").textContent = items.length + " / " + records.length;

    var grid = $("#blueprint-grid");
    if (!items.length) {
      grid.innerHTML = "<div class='panel' style='grid-column:1/-1;'>No method blueprints match the active filters. Try clearing search or selecting All Engines.</div>";
      return;
    }

    var PAL_HEX = ["#0b5d4b", "#0053d6", "#17a875", "#7a5ceb", "#e68524", "#0fb8c7", "#d14794", "#57bd47"];
    function miniSvg3d(r) {
      var viz = r.viz3d || {};
      var col = PAL_HEX[(viz.pal || 0) % PAL_HEX.length];
      var sys = viz.sys || "";
      var shape = sys.indexOf("quantum") >= 0
        ? "<circle cx='18' cy='18' r='12' fill='none' stroke='" + col + "' stroke-width='2' stroke-dasharray='4 2'/><ellipse cx='18' cy='18' rx='11' ry='5' fill='" + col + "' fill-opacity='0.35'/>"
        : (sys.indexOf("fcc") >= 0 || sys.indexOf("perovskite") >= 0 || sys.indexOf("diamond") >= 0
          ? "<rect x='8' y='8' width='20' height='20' rx='3' fill='none' stroke='" + col + "' stroke-width='2'/><circle cx='18' cy='18' r='4.5' fill='" + col + "'/>"
          : "<circle cx='12' cy='18' r='4.5' fill='" + col + "'/><circle cx='24' cy='18' r='4.5' fill='#0053d6'/><line x1='16' y1='18' x2='20' y2='18' stroke='#64748b' stroke-width='2.5'/>");
      return "<svg width='36' height='36' viewBox='0 0 36 36' style='background:#070d14;border-radius:7px;flex-shrink:0;'>" + shape + "</svg>";
    }

    var repoUrl = (bundle.repo && bundle.repo.url) || "https://github.com/tun539/Atomistic-Quantum-Lab";
    var llmNbHref = "https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/06_LLM_Agent_Autonomous_DryLab_Workflow.ipynb";
    grid.innerHTML = items.map(function (r) {
      var checked = ids.indexOf(r.id) !== -1 ? " checked" : "";
      var launchHref = "index.html?model=" + encodeURIComponent(r.id);
      var nbFile = r.notebook_track || "Atomistic_Quantum_Lab_Quickstart.ipynb";
      var colabHref = "https://colab.research.google.com/github/tun539/Atomistic-Quantum-Lab/blob/main/notebooks/" + encodeURIComponent(nbFile);
      var viz = r.viz3d || {};
      var modUrl = repoUrl + "/blob/main/" + (r.model_module || "src/atomistic_lab/models/__init__.py");
      var tagHtml = (r.tags || []).map(function (tg) {
        return "<span class='tag'>" + esc(tg) + "</span>";
      }).join("");
      return (
        "<article class='blueprint-card' data-id='" + esc(r.id) + "'>" +
        "  <div>" +
        "    <div class='blueprint-card-head'>" +
        "      <div style='display:flex;gap:10px;align-items:center;'>" +
        miniSvg3d(r) +
        "        <div>" +
        "          <h3 class='blueprint-name'>" + esc(r.name) + "</h3>" +
        "          <div class='blueprint-sub'>" + esc(ENGINE_LABELS[r.engine] || r.engine) + " · " + esc(r.model_class || "SovereignModel") + " · " + esc(viz.scale || "3.2 A") + "</div>" +
        "        </div>" +
        "      </div>" +
        "      <span class='tag'>" + esc(r.category) + "</span>" +
        "    </div>" +
        "    <p class='blueprint-focus'>" + esc(r.focus) + "</p>" +
        (viz.guide ? "<p class='blueprint-focus' style='margin-top:6px;color:var(--spruce);font-size:0.80rem;'><strong>3D Guide:</strong> " + esc(viz.guide) + "</p>" : "") +
        "    <div class='blueprint-diff'>" +
        "      <div class='gap-line'><strong>Legacy Bug / Gap:</strong> " + esc(r.legacy_gap) + "</div>" +
        "      <div class='upg-line'><strong>Fixed &amp; Hosted in tun539:</strong> " + esc(r.sovereign_upgrade) + "</div>" +
        "    </div>" +
        "  </div>" +
        "  <div>" +
        "    <div class='tag-row' style='margin-bottom:8px;'><span class='tag'>aql train \"" + esc(r.name) + "\" --agent</span>" + tagHtml + "</div>" +
        "    <div class='blueprint-foot'>" +
        "      <label class='compare-check'><input type='checkbox' class='js-compare' data-id='" + esc(r.id) + "'" + checked + "> Compare</label>" +
        "      <div style='display:flex;gap:5px;flex-wrap:wrap;'>" +
        "        <a class='btn btn-sm' href='" + esc(modUrl) + "' target='_blank' rel='noopener'>Code ↗</a>" +
        "        <a class='btn btn-sm' href='" + esc(colabHref) + "' target='_blank' rel='noopener'>Colab ↗</a>" +
        "        <a class='btn btn-sm' href='" + esc(llmNbHref) + "' target='_blank' rel='noopener'>LLM ↗</a>" +
        "        <a class='btn btn-sm' href='" + esc(repoUrl) + "' target='_blank' rel='noopener'>Repo ↗</a>" +
        "        <a class='btn btn-sm btn-primary' href='" + esc(launchHref) + "'>Launch 3D</a>" +
        "      </div>" +
        "    </div>" +
        "  </div>" +
        "</article>"
      );
    }).join("");

    grid.querySelectorAll(".js-compare").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var id = cb.getAttribute("data-id");
        var list = Core.getShortlist();
        if (cb.checked) {
          if (list.length >= 4) {
            cb.checked = false;
            Core.showToast("Compare supports up to 4 methods at once.");
            return;
          }
          list.push(id);
        } else {
          list = list.filter(function (x) { return x !== id; });
        }
        Core.setShortlist(list);
        renderCompare();
      });
    });
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function activeExportSet() {
    var ids = Core.getShortlist();
    var chosen = records.filter(function (r) { return ids.indexOf(r.id) !== -1; });
    return chosen.length ? chosen : getFiltered();
  }

  function exportJson() {
    var list = activeExportSet();
    var payload = {
      schema: "aql-shortlist/1",
      repo: "tun539/Atomistic-Quantum-Lab",
      url: "https://github.com/tun539/Atomistic-Quantum-Lab",
      exportedAt: new Date().toISOString(),
      count: list.length,
      blueprints: list
    };
    downloadFile("aql-shortlist.json", JSON.stringify(payload, null, 2), "application/json");
    Core.savePacket({ kind: "methods-shortlist-json", count: list.length });
    Core.showToast("Exported " + list.length + " blueprints as JSON.");
  }

  function exportBibtex() {
    var list = activeExportSet();
    var entries = list.map(function (r, idx) {
      var slug = r.name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || ("method_" + idx);
      return [
        "@software{aql_" + slug + "_" + r.id.slice(0, 6) + ",",
        "  author = {tun539},",
        "  title = {Atomistic Quantum Lab: " + r.name + " (" + r.engine + ")},",
        "  year = {2026},",
        "  publisher = {Atomistic Quantum Lab},",
        "  url = {https://github.com/tun539/Atomistic-Quantum-Lab},",
        "  note = {Sovereign upgrade: " + r.sovereign_upgrade + "}",
        "}"
      ].join("\n");
    }).join("\n\n");
    downloadFile("aql-shortlist.bib", entries, "application/x-bibtex");
    Core.savePacket({ kind: "methods-shortlist-bibtex", count: list.length });
    Core.showToast("Exported " + list.length + " BibTeX citations (tun539/Atomistic-Quantum-Lab).");
  }

  function init() {
    Core.buildChrome("methods");
    populateFilters();
    renderGrid();
    renderCompare();

    ["#filter-search", "#filter-category", "#filter-subsection", "#filter-engine", "#filter-tag"].forEach(function (sel) {
      var el = $(sel);
      if (!el) return;
      el.addEventListener(sel === "#filter-search" ? "input" : "change", renderGrid);
    });

    $("#filter-reset").addEventListener("click", function () {
      $("#filter-search").value = "";
      $("#filter-category").value = "";
      $("#filter-subsection").value = "";
      $("#filter-engine").value = "";
      $("#filter-tag").value = "";
      renderGrid();
    });

    $("#btn-clear-compare").addEventListener("click", function () {
      Core.setShortlist([]);
      renderGrid();
      renderCompare();
    });

    $("#btn-export-json").addEventListener("click", exportJson);
    $("#btn-export-bib").addEventListener("click", exportBibtex);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(typeof window !== "undefined" ? window : globalThis);
