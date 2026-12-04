/* Atomistic Quantum Lab — Page 4: 7-Oracle Evidence, Copilot Recommender & SHA-256 Vault */
(function (root) {
  "use strict";

  var Core = root.AqlCore;
  if (!Core) return;

  var $ = Core.$;
  var esc = Core.esc;
  var bundle = Core.getBundle();

  var SYSTEM_MAP = {
    molecule_qc: {
      engine: "quantum_dft",
      oracle: "PySCF",
      rationale: "Pairs exact STO-3G FCI dissociation baselines with Slater-Jastrow VMC cusp & Neural-XC mixing."
    },
    crystal_mlip: {
      engine: "force_fields",
      oracle: "ASE & Equivariant Rotation Check",
      rationale: "Applies SO(3) kernel force prediction with phonon Hessian & D-optimal active selection under strain."
    },
    vibronic_sq: {
      engine: "sqm_vibronic",
      oracle: "QuTiP",
      rationale: "Resolves conical intersection branching with 2-state MQB Lindblad propagation & SMM Zeeman splitting."
    },
    protein_cg: {
      engine: "coarse_grained",
      oracle: "RDKit & Biopython",
      rationale: "Combines temperature-steerable flow matching over (phi,psi) wells with all-atom 1UBQ contact recovery."
    },
    rare_event: {
      engine: "enhanced_sampling",
      oracle: "BAOAB Langevin & Kramers",
      rationale: "Replaces trapped brute-force MD with Well-Tempered Metadynamics across the 2D Muller-Brown saddle."
    },
    enzyme_qmmm: {
      engine: "qmmm_bio",
      oracle: "Biopython & PyBaMM",
      rationale: "Models polarizable induced-dipole QM/MM around 1MBO Fe-Heme-O2 plus Chen2020 SPM vs DFN electrochemistry."
    },
    surface_cat: {
      engine: "catalysis_kinetics",
      oracle: "pymatgen & RDKit",
      rationale: "Integrates coverage-corrected Sabatier microkinetics & BEP scaling over periodic Pt/Cu(111) slab sites."
    },
    quantum_9: {
      engine: "quantum_phenomena",
      oracle: "QuTiP Bell & Unitarity",
      rationale: "Animates all 9 quantum phenomena in WebGL2 glow with exact Bell entropy/concurrence and R+T=1 transfer-matrix unitarity."
    },
    quantum_turb: {
      engine: "quantum_turbulence",
      oracle: "QuTiP Bell & Split-Step GPE",
      rationale: "Models 3D Biot-Savart vortex tangle boxes, 5-stage driven BEC cylinders & Kolmogorov k^(-5/3) to Kelvin k^(-3) cascade."
    },
    qml_hybrid: {
      engine: "qml_hybrid",
      oracle: "Parameter-Shift vs Adjoint & Kraus",
      rationale: "Evaluates 2-qubit PQC, 4-qubit QCNN phase classification, Rotosolve minimization & exact Kraus noise channels."
    },
    quantum_ft_qec: {
      engine: "quantum_ft_qec",
      oracle: "FT-Quantum QEC & FeMoco QRE",
      rationale: "Unifies Jordan-Wigner/BK Hamiltonians, QPE, Steane [[7,1,3]] recovery, Shor/Grover & FeMoco physical-qubit estimation."
    },
    chemai_drug: {
      engine: "chemai_drug",
      oracle: "RDKit vs Pure-Python SMILES/Graph Parity",
      rationale: "Combines SmilesTokenizer, DFS Enumerator, 2-layer Graph2Label GCN, Kinase DTI & REINFORCE generative drug RL."
    }
  };

  function renderOracles() {
    var oracles = (bundle.prd && bundle.prd.oracles) || [];
    $("#oracle-count").textContent = String(oracles.length);
    var tbody = $("#oracle-tbody");
    if (!oracles.length) {
      tbody.innerHTML = "<tr><td colspan='7'>No oracle definitions loaded.</td></tr>";
      return;
    }

    tbody.innerHTML = oracles.map(function (o) {
      var launch = "index.html?engine=" + encodeURIComponent(o.engine || "quantum_dft");
      return (
        "<tr>" +
        "  <td><strong>" + esc(o.oracle) + "</strong><div class='tag'>" + esc(o.tier || "ci") + "</div></td>" +
        "  <td>" + esc(o.pillar) + "</td>" +
        "  <td>" + esc(o.reference_system) + "</td>" +
        "  <td>" + esc(o.invariant) + "</td>" +
        "  <td class='mono'>" + esc(o.tolerance) + "</td>" +
        "  <td class='mono'>" + esc(o.command) + "</td>" +
        "  <td><a class='btn btn-sm btn-primary' href='" + esc(launch) + "'>Launch</a></td>" +
        "</tr>"
      );
    }).join("");
  }

  function renderCopilot() {
    var sysKey = $("#copilot-system").value;
    var budget = $("#copilot-budget").value;
    var kw = ($("#copilot-keywords").value || "").trim().toLowerCase();
    var rec = SYSTEM_MAP[sysKey] || SYSTEM_MAP.molecule_qc;
    var records = (bundle.blueprints && bundle.blueprints.records) || [];

    var matches = records.filter(function (r) {
      if (r.engine !== rec.engine && !kw) return false;
      if (!kw) return true;
      var hay = [r.name, r.focus, r.sovereign_upgrade, (r.tags || []).join(" "), r.engine].join(" ").toLowerCase();
      return hay.indexOf(kw) !== -1;
    }).slice(0, 6);

    if (!matches.length) {
      matches = records.filter(function (r) { return r.engine === rec.engine; }).slice(0, 4);
    }

    var budgetNote = budget === "browser_instant"
      ? "Browser WebGL2 interactive mode (<16 ms re-render, zero GPU install)."
      : budget === "active_dft"
        ? "Run D-optimal active selection first to cut labeling calls by 5-10x."
        : "Run full CI oracle gate: " + rec.oracle + ".";

    var out = $("#copilot-output");
    out.innerHTML =
      "<div style='display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;'>" +
      "  <strong>Recommended Engine: <span class='mono'>" + esc(rec.engine) + "</span></strong>" +
      "  <a class='btn btn-sm btn-primary' href='index.html?engine=" + encodeURIComponent(rec.engine) + "'>Open in 3D Studio</a>" +
      "</div>" +
      "<p style='margin:0 0 6px;font-size:0.87rem;'>" + esc(rec.rationale) + "</p>" +
      "<p style='margin:0 0 10px;font-size:0.84rem;color:var(--ink-muted);'><strong>Execution Strategy:</strong> " + esc(budgetNote) + " · <strong>Oracle Gate:</strong> " + esc(rec.oracle) + "</p>" +
      "<div style='font-size:0.82rem;font-weight:600;margin-bottom:6px;'>Matched Sovereign Blueprints:</div>" +
      "<div style='display:flex;flex-wrap:wrap;gap:6px;'>" +
      matches.map(function (m) {
        var href = "index.html?engine=" + encodeURIComponent(m.engine) + "&method=" + encodeURIComponent(m.name);
        return "<a class='tag' href='" + esc(href) + "'>" + esc(m.name) + " (" + esc(m.engine) + ")</a>";
      }).join("") +
      "</div>";
  }

  function renderVault() {
    var list = Core.getPackets();
    $("#ev-vault-count").textContent = String(list.length);
    var container = $("#vault-list");
    if (!list.length) {
      container.innerHTML = "<div class='panel-note'>No evidence packets saved yet. Run the 30s Guided Tour, export a shortlist, or click Seal Current Audit to generate a SHA-256 record.</div>";
      return;
    }

    container.innerHTML =
      "<div class='table-wrap' style='max-height:330px;overflow-y:auto;'>" +
      "  <table class='aql-table'>" +
      "    <thead><tr><th>Timestamp</th><th>Kind</th><th>Detail</th><th>SHA-256 Digest</th><th>Integrity</th></tr></thead>" +
      "    <tbody id='vault-tbody'></tbody>" +
      "  </table>" +
      "</div>";

    var tbody = $("#vault-tbody", container);
    list.forEach(function (pkt, idx) {
      var tr = document.createElement("tr");
      var detail = pkt.engine || pkt.structure || (pkt.count ? pkt.count + " items" : "audit");
      tr.innerHTML =
        "<td class='mono'>" + esc(String(pkt.createdAt || "").slice(0, 19).replace("T", " ")) + "</td>" +
        "<td>" + esc(pkt.kind || "packet") + "</td>" +
        "<td class='mono'>" + esc(detail) + "</td>" +
        "<td class='mono'>" + esc(String(pkt.sha256 || "").slice(0, 18)) + "…</td>" +
        "<td><span class='status-pill' id='pkt-status-" + idx + "'>Checking…</span></td>";
      tbody.appendChild(tr);

      var clone = Object.assign({}, pkt);
      delete clone.sha256;
      Core.sha256Hex(JSON.stringify(clone)).then(function (recomputed) {
        var st = $("#pkt-status-" + idx);
        if (!st) return;
        st.textContent = recomputed === pkt.sha256 ? "Verified" : "Mismatch";
      });
    });
  }

  function downloadFile(name, text, mime) {
    var blob = new Blob([text], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function init() {
    Core.buildChrome("evidence");
    renderOracles();
    renderCopilot();
    renderVault();

    ["#copilot-system", "#copilot-budget"].forEach(function (sel) {
      $(sel).addEventListener("change", renderCopilot);
    });
    $("#copilot-keywords").addEventListener("input", renderCopilot);

    $("#btn-new-audit").addEventListener("click", function () {
      var oracles = (bundle.prd && bundle.prd.oracles) || [];
      Core.savePacket({
        kind: "manual-vault-audit",
        oracleCount: oracles.length,
        blueprintsTotal: (bundle.blueprints && bundle.blueprints.total) || 0,
        revision: (bundle.repo && bundle.repo.revision) || "local"
      }).then(function (rec) {
        renderVault();
        Core.showToast("Sealed SHA-256 packet " + rec.sha256.slice(0, 12) + "…");
      });
    });

    $("#btn-dl-audit-json").addEventListener("click", function () {
      var report = {
        schema: "aql-audit-report/1",
        repo: "tun539/Atomistic-Quantum-Lab",
        generatedAt: new Date().toISOString(),
        oracles: (bundle.prd && bundle.prd.oracles) || [],
        packets: Core.getPackets()
      };
      downloadFile("aql-evidence-audit.json", JSON.stringify(report, null, 2), "application/json");
    });

    $("#btn-dl-audit-md").addEventListener("click", function () {
      var pkts = Core.getPackets();
      var oracles = (bundle.prd && bundle.prd.oracles) || [];
      var md = [
        "# Atomistic Quantum Lab — Verification & Evidence Report",
        "",
        "- Repository: `tun539/Atomistic-Quantum-Lab`",
        "- Generated: `" + new Date().toISOString() + "`",
        "- Oracles: " + oracles.length,
        "- Sealed Vault Packets: " + pkts.length,
        "",
        "## Scientific Oracles",
        "| Oracle | Reference System | Tolerance | Command |",
        "|---|---|---|---|"
      ].concat(oracles.map(function (o) {
        return "| " + o.oracle + " | " + o.reference_system + " | `" + o.tolerance + "` | `" + o.command + "` |";
      })).concat([
        "",
        "## SHA-256 Packets",
        "| Timestamp | Kind | SHA-256 |",
        "|---|---|---|"
      ]).concat(pkts.map(function (p) {
        return "| " + p.createdAt + " | " + p.kind + " | `" + p.sha256 + "` |";
      })).join("\n");
      downloadFile("aql-evidence-audit.md", md, "text/markdown");
    });

    $("#btn-clear-vault").addEventListener("click", function () {
      try {
        localStorage.removeItem("aql-packets");
      } catch (_e) {}
      renderVault();
      Core.showToast("Evidence vault cleared.");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(typeof window !== "undefined" ? window : globalThis);
