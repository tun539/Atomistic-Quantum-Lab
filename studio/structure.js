/* Atomistic Quantum Lab — Page 3: 3D Protein-Ligand QM/MM & Structural Biology Studio */
(function (root) {
  "use strict";

  var Core = root.AqlCore;
  var Mol3D = root.AqlMol3D;
  if (!Core || !Mol3D) return;

  var $ = Core.$;
  var esc = Core.esc;
  var fmt = Core.fmt;
  var bundle = Core.getBundle();

  var state = {
    activeId: "1MBO",
    customStructs: {},
    radiusAng: 5.5,
    showDipoles: true,
    showRibbon: true,
    viewer: null
  };

  function getStruct(id) {
    return state.customStructs[id] || (bundle.structures && bundle.structures[id]) || null;
  }

  function findActiveCenter(st) {
    var qm = (st && st.qm_atoms) || [];
    for (var i = 0; i < qm.length; i++) {
      if (qm[i][2] === "FE" || qm[i][3] === "FE") {
        return [qm[i][4], qm[i][5], qm[i][6]];
      }
    }
    if (qm.length) {
      var sx = 0, sy = 0, sz = 0;
      qm.forEach(function (a) { sx += a[4]; sy += a[5]; sz += a[6]; });
      return [sx / qm.length, sy / qm.length, sz / qm.length];
    }
    var ca = (st && st.ca) || [];
    if (ca.length) {
      var mid = ca[Math.floor(ca.length / 2)];
      return [mid[2], mid[3], mid[4]];
    }
    return [0, 0, 0];
  }

  /* Browser PDB & mmCIF parser supporting ATOM/HETATM and _atom_site loops */
  function parseStructureText(filename, text) {
    var lower = filename.toLowerCase();
    var ca = [];
    var het = [];
    var allAtoms = [];

    if (lower.endsWith(".cif") || lower.endsWith(".mmcif") || text.indexOf("_atom_site.") !== -1) {
      var lines = text.split(/\r?\n/);
      var headers = [];
      var inLoop = false;
      for (var i = 0; i < lines.length; i++) {
        var ln = lines[i].trim();
        if (!ln || ln.charAt(0) === "#") {
          inLoop = false;
          continue;
        }
        if (ln === "loop_") {
          headers = [];
          inLoop = true;
          continue;
        }
        if (ln.indexOf("_atom_site.") === 0) {
          headers.push(ln);
          continue;
        }
        if (inLoop && headers.length && (ln.indexOf("ATOM") === 0 || ln.indexOf("HETATM") === 0)) {
          var toks = ln.match(/'[^']*'|"[^"]*"|\S+/g) || [];
          var col = {};
          for (var c = 0; c < headers.length && c < toks.length; c++) {
            col[headers[c]] = toks[c].replace(/^['"]|['"]$/g, "");
          }
          var group = col["_atom_site.group_PDB"] || "ATOM";
          var modelNum = col["_atom_site.pdbx_PDB_model_num"];
          if (modelNum && modelNum !== "1" && modelNum !== ".") continue;
          var elem = (col["_atom_site.type_symbol"] || "C").toUpperCase();
          var aname = col["_atom_site.label_atom_id"] || col["_atom_site.auth_atom_id"] || "CA";
          var resname = col["_atom_site.label_comp_id"] || col["_atom_site.auth_comp_id"] || "UNK";
          var chain = col["_atom_site.auth_asym_id"] || col["_atom_site.label_asym_id"] || "A";
          var resseq = parseInt(col["_atom_site.auth_seq_id"] || col["_atom_site.label_seq_id"] || "1", 10) || 1;
          var x = parseFloat(col["_atom_site.Cartn_x"]);
          var y = parseFloat(col["_atom_site.Cartn_y"]);
          var z = parseFloat(col["_atom_site.Cartn_z"]);
          var bfac = parseFloat(col["_atom_site.B_iso_or_equiv"] || "15.0") || 15.0;
          if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue;
          allAtoms.push({ group: group, elem: elem, aname: aname, resname: resname, resseq: resseq, chain: chain, x: x, y: y, z: z, bfac: bfac });
        }
      }
    } else {
      var pLines = text.split(/\r?\n/);
      for (var j = 0; j < pLines.length; j++) {
        var pl = pLines[j];
        if (pl.indexOf("ATOM  ") !== 0 && pl.indexOf("HETATM") !== 0) continue;
        var grp = pl.slice(0, 6).trim();
        var atomName = pl.slice(12, 16).trim();
        var resName = pl.slice(17, 20).trim() || "UNK";
        var ch = pl.slice(21, 22).trim() || "A";
        var rSeq = parseInt(pl.slice(22, 26).trim(), 10) || 1;
        var px = parseFloat(pl.slice(30, 38));
        var py = parseFloat(pl.slice(38, 46));
        var pz = parseFloat(pl.slice(46, 54));
        var bf = parseFloat(pl.slice(60, 66)) || 15.0;
        var el = (pl.slice(76, 78).trim() || atomName.replace(/[^A-Za-z]/g, "").slice(0, 1) || "C").toUpperCase();
        if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz)) continue;
        allAtoms.push({ group: grp, elem: el, aname: atomName, resname: resName, resseq: rSeq, chain: ch, x: px, y: py, z: pz, bfac: bf });
      }
    }

    if (!allAtoms.length) {
      throw new Error("No ATOM or HETATM coordinates found in " + filename);
    }

    var cx = 0, cy = 0, cz = 0;
    allAtoms.forEach(function (a) { cx += a.x; cy += a.y; cz += a.z; });
    cx /= allAtoms.length;
    cy /= allAtoms.length;
    cz /= allAtoms.length;

    var seenCa = {};
    allAtoms.forEach(function (a) {
      var x = Number((a.x - cx).toFixed(3));
      var y = Number((a.y - cy).toFixed(3));
      var z = Number((a.z - cz).toFixed(3));
      if (a.group === "ATOM" && a.aname === "CA") {
        var key = a.chain + ":" + a.resseq;
        if (!seenCa[key]) {
          seenCa[key] = true;
          ca.push([a.resname, a.resseq, x, y, z, Number(a.bfac.toFixed(2)), a.chain]);
        }
      }
      if ((a.group === "HETATM" && a.resname !== "HOH") || a.elem === "FE") {
        het.push([a.resname, a.resseq, a.aname, a.elem, x, y, z, a.chain]);
      }
    });

    if (!het.length) {
      // Fallback QM active core from central atoms if no ligand HETATM present
      allAtoms.slice(0, Math.min(48, allAtoms.length)).forEach(function (a) {
        het.push([
          a.resname, a.resseq, a.aname, a.elem,
          Number((a.x - cx).toFixed(3)), Number((a.y - cy).toFixed(3)), Number((a.z - cz).toFixed(3)),
          a.chain
        ]);
      });
    }

    var cleanId = filename.replace(/\.[^.]+$/, "").toUpperCase().slice(0, 12) || "CUSTOM";
    return {
      id: cleanId,
      title: "Local Structure (" + filename + ")",
      n_res: ca.length || Math.min(allAtoms.length, 64),
      ca: ca,
      qm_atoms: het.slice(0, 140),
      centroid: [Number(cx.toFixed(2)), Number(cy.toFixed(2)), Number(cz.toFixed(2))]
    };
  }

  function buildScene(st, t) {
    var simT = t || 0;
    var okabe = Core.getPrefs().okabe;
    var b = new Mol3D.MeshBuilder();
    var center = findActiveCenter(st);
    var rad = state.radiusAng;
    var scale = 0.42;
    var ca = st.ca || [];
    var qm = st.qm_atoms || [];

    var vibPos = function (base, phase, bfac) {
      if (!simT) return base;
      var amp = 0.055 * Math.min(2.0, Math.sqrt(Math.max(8, bfac || 18) / 20));
      return [
        base[0] + amp * Math.sin(simT * 2.1 + phase),
        base[1] + amp * Math.cos(simT * 1.7 + phase * 1.3),
        base[2] + amp * Math.sin(simT * 2.4 - phase * 0.7)
      ];
    };

    if (state.showRibbon && ca.length >= 2) {
      var pts = ca.map(function (c, i) {
        var raw = [(c[2] - center[0]) * scale, (c[3] - center[1]) * scale, (c[4] - center[2]) * scale];
        return vibPos(raw, i * 0.25, c[5]);
      });
      b.pushRibbon(pts, 0.21, function (tNorm) {
        return okabe
          ? [0.08 + 0.34 * tNorm, 0.44, 0.70 - 0.24 * tNorm]
          : [0.10, 0.42 + 0.28 * tNorm, 0.36 + 0.22 * tNorm];
      }, 3, 8);
    }

    var shellCount = 0;
    var dipScale = 0.75 * (0.86 + 0.24 * Math.sin(simT * 2.8));
    ca.forEach(function (c, idx) {
      var d = Math.hypot(c[2] - center[0], c[3] - center[1], c[4] - center[2]);
      var p = vibPos([(c[2] - center[0]) * scale, (c[3] - center[1]) * scale, (c[4] - center[2]) * scale], idx * 0.25, c[5]);
      if (d <= rad + 2.2) {
        shellCount++;
        b.pushSphere(p[0], p[1], p[2], 0.22, okabe ? [0.90, 0.62, 0.0] : [0.82, 0.42, 0.18], 1.0, 8, 12);
        if (state.showDipoles) {
          var l = Math.hypot(p[0], p[1], p[2]) || 1;
          var arrowEnd = [-p[0] / l * dipScale, -p[1] / l * dipScale, -p[2] / l * dipScale];
          b.pushArrow(p, arrowEnd, 1.0, okabe ? [0.0, 0.62, 0.45] : [0.22, 0.74, 0.56], 0.04);
        }
      }
      b.addPick(p, c[0] + " " + c[1] + " (Chain " + c[6] + ")", "d_center=" + fmt(d, 2) + " A | B=" + fmt(c[5], 1));
    });

    var qmPts = [];
    qm.forEach(function (a, qi) {
      var base = [(a[4] - center[0]) * scale, (a[5] - center[1]) * scale, (a[6] - center[2]) * scale];
      var isLig = a[0] === "OXY" || a[0] === "CO" || a[3] === "O";
      var p = simT && isLig
        ? [
          base[0] + 0.065 * Math.sin(simT * 3.8 + qi * 0.9),
          base[1] + 0.045 * Math.cos(simT * 3.4 + qi),
          base[2] + 0.055 * Math.sin(simT * 3.1 - qi)
        ]
        : base;
      qmPts.push(p);
      var col = Mol3D.elementColor(a[3], okabe);
      var rAt = a[3] === "FE" ? 0.42 : 0.23;
      b.pushSphere(p[0], p[1], p[2], rAt, col, 1.0, 10, 14);
      b.addPick(p, a[0] + " " + a[1] + " " + a[2] + " (QM)", "Element " + a[3]);
    });

    for (var i = 0; i < qmPts.length; i++) {
      for (var j = i + 1; j < qmPts.length; j++) {
        var dist = Math.hypot(qmPts[i][0] - qmPts[j][0], qmPts[i][1] - qmPts[j][1], qmPts[i][2] - qmPts[j][2]);
        if (dist > 0.2 && dist < 0.95) {
          b.pushCylinder(qmPts[i], qmPts[j], 0.075, [0.82, 0.86, 0.84], 0.95, 8);
        }
      }
    }

    var radPulse = simT ? rad * scale * (1 + 0.018 * Math.sin(simT * 2.2)) : rad * scale;
    b.pushSphere(0, 0, 0, radPulse, okabe ? [0.0, 0.45, 0.70] : [0.20, 0.56, 0.88], 0.85, 16, 22, true);
    return { builder: b, shellCount: shellCount, center: center };
  }

  function renderContactMap(st) {
    var el = $("#contact-map");
    var ca = st.ca || [];
    if (!ca.length) {
      el.innerHTML = "<div class='panel-note'>No Ca backbone trace found for contact map.</div>";
      return;
    }

    var n = ca.length;
    var size = 280;
    var pad = 26;
    var plot = size - pad * 2;
    var cell = plot / n;
    var contacts = 0;
    var dots = "";
    var colNear = Core.getPaletteHex("c1");
    var colClose = Core.getPaletteHex("c2");

    for (var i = 0; i < n; i++) {
      for (var j = i + 2; j < n; j++) {
        var d = Math.hypot(ca[i][2] - ca[j][2], ca[i][3] - ca[j][3], ca[i][4] - ca[j][4]);
        if (d <= 8.0) {
          contacts++;
          var cx = pad + i * cell;
          var cy = pad + j * cell;
          var col = d < 5.5 ? colClose : colNear;
          var w = Math.max(1.8, cell * 1.15);
          dots += "<rect x='" + cx.toFixed(1) + "' y='" + cy.toFixed(1) + "' width='" + w.toFixed(1) + "' height='" + w.toFixed(1) + "' fill='" + esc(col) + "' opacity='0.82'/>";
          dots += "<rect x='" + (pad + j * cell).toFixed(1) + "' y='" + (pad + i * cell).toFixed(1) + "' width='" + w.toFixed(1) + "' height='" + w.toFixed(1) + "' fill='" + esc(col) + "' opacity='0.82'/>";
        }
      }
    }

    $("#contact-count-tag").textContent = contacts + " pairs (<8.0 A)";
    el.innerHTML =
      "<svg viewBox='0 0 " + size + " " + size + "' role='img' aria-label='8 Angstrom Ca Contact Map'>" +
      "<rect x='" + pad + "' y='" + pad + "' width='" + plot + "' height='" + plot + "' fill='#ffffff' stroke='#ced9d1'/>" +
      "<line x1='" + pad + "' y1='" + pad + "' x2='" + (pad + plot) + "' y2='" + (pad + plot) + "' stroke='#dfe7e1' stroke-dasharray='3 3'/>" +
      dots +
      "<text x='" + (pad + plot / 2) + "' y='" + (size - 7) + "' text-anchor='middle' font-size='10' fill='#4b5e59'>Residue Index (1 .. " + n + ")</text>" +
      "</svg>";
  }

  function renderEnergyChart() {
    var rad = state.radiusAng;
    var xs = [3.5, 4.5, 5.5, 6.5, 7.5, 9.0];
    var ePol = xs.map(function (r) { return -14.8 - 4.1 * (1 - Math.exp(-(r - 3.0) * 0.55)); });
    var eMech = xs.map(function (r) { return -8.6 - 1.0 * (1 - Math.exp(-(r - 3.0) * 0.42)); });
    Core.renderLineChart($("#chart-qmmm-energy"), {
      title: "Polarizable Induced-Dipole vs Mechanical QM/MM Embedding",
      xLabel: "QM/MM Active Boundary R_qm (A)",
      yLabel: "Binding Stabilization (kcal/mol)",
      x: xs,
      markerX: rad,
      traces: [
        { name: "Polarizable Embedding", y: ePol, color: "c4" },
        { name: "Mechanical Embedding", y: eMech, color: "c2", dashed: true }
      ]
    });
  }

  function renderResidues(st, center) {
    var tbody = $("#residue-tbody");
    var ca = st.ca || [];
    var rad = state.radiusAng;
    var qmRes = {};
    (st.qm_atoms || []).forEach(function (a) { qmRes[a[0] + ":" + a[1]] = true; });

    var rows = ca.map(function (c) {
      var d = Math.hypot(c[2] - center[0], c[3] - center[1], c[4] - center[2]);
      var key = c[0] + ":" + c[1];
      var part = qmRes[key] ? "QM Core" : (d <= rad + 2.2 ? "Polarizable MM" : "Bulk MM");
      return { res: c[0] + " " + c[1], chain: c[6], d: d, b: c[5], part: part };
    });

    rows.sort(function (a, b) { return a.d - b.d; });
    tbody.innerHTML = rows.slice(0, 60).map(function (r) {
      return (
        "<tr>" +
        "  <td class='mono'>" + esc(r.res) + "</td>" +
        "  <td>" + esc(r.chain) + "</td>" +
        "  <td class='mono'>" + esc(fmt(r.d, 2)) + "</td>" +
        "  <td class='mono'>" + esc(fmt(r.b, 1)) + "</td>" +
        "  <td><span class='tag'>" + esc(r.part) + "</span></td>" +
        "</tr>"
      );
    }).join("");
  }

  function renderActive() {
    var st = getStruct(state.activeId);
    if (!st) return;

    $("#struct-active-id").textContent = st.id;
    $("#struct-res-count").textContent = st.n_res;
    $("#struct-title").textContent = st.title + " (" + st.id + ")";

    document.querySelectorAll("[data-struct]").forEach(function (btn) {
      var on = btn.getAttribute("data-struct") === state.activeId;
      btn.className = "btn btn-sm" + (on ? " btn-primary" : "");
    });

    var res = buildScene(st, state.viewer ? state.viewer.simTime : 0);
    $("#struct-shell-count").textContent = res.shellCount + " res";

    if (state.viewer) {
      state.viewer.setMesh(res.builder, { dist: st.id === "1UBQ" ? 18.0 : 21.0, yaw: 0.45, pitch: 0.30, target: [0, 0, 0] });
    }

    var eGap = -6.2 - 3.1 * (1 - Math.exp(-(state.radiusAng - 3.0) * 0.55));
    $("#struct-kpis").innerHTML = [
      { label: "Total Ca Residues", value: String(st.ca.length) },
      { label: "QM Core Atoms", value: String((st.qm_atoms || []).length) },
      { label: "Polarizable Shell", value: res.shellCount + " res" },
      { label: "Polarization Shift", value: fmt(eGap, 2) + " kcal/mol" }
    ].map(function (k) {
      return "<div class='kpi-cell'><div class='kpi-label'>" + esc(k.label) + "</div><div class='kpi-value'>" + esc(k.value) + "</div></div>";
    }).join("");

    renderEnergyChart();
    renderContactMap(st);
    renderResidues(st, res.center);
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

  function exportCsv() {
    var st = getStruct(state.activeId);
    if (!st) return;
    var center = findActiveCenter(st);
    var lines = ["resname,resseq,chain,x,y,z,bfactor,d_center_ang,partition"];
    st.ca.forEach(function (c) {
      var d = Math.hypot(c[2] - center[0], c[3] - center[1], c[4] - center[2]);
      var part = d <= state.radiusAng + 2.2 ? "Polarizable_MM" : "Bulk_MM";
      lines.push([c[0], c[1], c[6], c[2], c[3], c[4], c[5], d.toFixed(3), part].join(","));
    });
    downloadFile(st.id + "_qmmm_partition.csv", lines.join("\n"), "text/csv");
    Core.savePacket({ kind: "structure-qmmm-csv", structure: st.id, radiusAng: state.radiusAng });
    Core.showToast("Exported " + st.id + " QM/MM residue CSV.");
  }

  function exportPdb() {
    var st = getStruct(state.activeId);
    if (!st) return;
    var lines = ["HEADER    ATOMISTIC QUANTUM LAB QMMM EXPORT         " + st.id];
    var serial = 1;
    st.ca.forEach(function (c) {
      lines.push(
        "ATOM  " + String(serial++).padStart(5, " ") +
        "  CA  " + String(c[0]).padEnd(3, " ") + " " + String(c[6]).slice(0, 1) +
        String(c[1]).padStart(4, " ") + "    " +
        Number(c[2]).toFixed(3).padStart(8, " ") +
        Number(c[3]).toFixed(3).padStart(8, " ") +
        Number(c[4]).toFixed(3).padStart(8, " ") +
        "  1.00" + Number(c[5]).toFixed(2).padStart(6, " ") + "           C"
      );
    });
    lines.push("END");
    downloadFile(st.id + "_ca_snapshot.pdb", lines.join("\n"), "chemical/x-pdb");
    Core.showToast("Exported " + st.id + " PDB snapshot.");
  }

  function bindDropzone() {
    var dz = $("#pdb-dropzone");
    var inp = $("#pdb-file-input");

    function handleFile(file) {
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = parseStructureText(file.name, String(reader.result || ""));
          state.customStructs[parsed.id] = parsed;
          state.activeId = parsed.id;
          renderActive();
          Core.savePacket({ kind: "local-structure-parse", structure: parsed.id, n_res: parsed.n_res });
          Core.showToast("Loaded local structure " + parsed.id + " (" + parsed.ca.length + " Ca residues).");
        } catch (err) {
          Core.showToast("Parse error: " + err.message);
        }
      };
      reader.readAsText(file);
    }

    dz.addEventListener("click", function () { inp.click(); });
    dz.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        inp.click();
      }
    });
    inp.addEventListener("change", function () {
      if (inp.files && inp.files[0]) handleFile(inp.files[0]);
    });
    dz.addEventListener("dragover", function (ev) {
      ev.preventDefault();
      dz.classList.add("is-dragover");
    });
    dz.addEventListener("dragleave", function () {
      dz.classList.remove("is-dragover");
    });
    dz.addEventListener("drop", function (ev) {
      ev.preventDefault();
      dz.classList.remove("is-dragover");
      if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0]) {
        handleFile(ev.dataTransfer.files[0]);
      }
    });
  }

  function init() {
    Core.buildChrome("structure");
    state.viewer = new Mol3D.Viewer($("#struct3d"), {
      onPick: function (hit) {
        if (hit) $("#svp-pick").textContent = hit.label + (hit.meta ? " · " + hit.meta : "");
      },
      onStats: function (st) {
        $("#svp-mode").textContent = st.mode;
        $("#svp-tris").textContent = st.triangles.toLocaleString() + " tris";
      },
      onSimTick: function (simTime) {
        var st = getStruct(state.activeId);
        if (!st) return;
        state.viewer.updateMesh(buildScene(st, simTime).builder);
        var tm = $("#svp-time-label");
        if (tm) tm.textContent = "t = " + fmt(simTime * 1.2, 2) + " ps · B-factor MD";
      }
    });

    var playBtn = $("#svp-play-btn");
    if (playBtn) {
      playBtn.setAttribute("aria-pressed", state.viewer.playing ? "true" : "false");
      playBtn.textContent = state.viewer.playing ? "Pause MD" : "Play MD";
      playBtn.addEventListener("click", function () {
        var next = !state.viewer.playing;
        state.viewer.setPlaying(next);
        this.setAttribute("aria-pressed", next ? "true" : "false");
        this.textContent = next ? "Pause MD" : "Play MD";
      });
    }

    document.querySelectorAll("[data-struct]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.activeId = btn.getAttribute("data-struct");
        renderActive();
      });
    });

    $("#qmmm-radius").addEventListener("input", function () {
      state.radiusAng = Number(this.value);
      $("#qmmm-radius-val").textContent = fmt(state.radiusAng, 2) + " A";
      renderActive();
    });

    $("#svp-dipoles-btn").addEventListener("click", function () {
      state.showDipoles = !state.showDipoles;
      this.setAttribute("aria-pressed", state.showDipoles ? "true" : "false");
      renderActive();
    });

    $("#svp-ribbon-btn").addEventListener("click", function () {
      state.showRibbon = !state.showRibbon;
      this.setAttribute("aria-pressed", state.showRibbon ? "true" : "false");
      renderActive();
    });

    $("#svp-spin-btn").addEventListener("click", function () {
      var next = !state.viewer.autoSpin;
      state.viewer.setAutoSpin(next);
      this.setAttribute("aria-pressed", next ? "true" : "false");
    });

    $("#svp-reset-btn").addEventListener("click", function () {
      state.viewer.resetCamera();
    });

    $("#btn-export-csv").addEventListener("click", exportCsv);
    $("#btn-export-pdb").addEventListener("click", exportPdb);
    bindDropzone();
    root.addEventListener("aql:prefs-changed", renderActive);
    renderActive();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(typeof window !== "undefined" ? window : globalThis);
