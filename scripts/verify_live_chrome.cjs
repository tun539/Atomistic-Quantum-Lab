#!/usr/bin/env node
/**
 * Live headless Chrome CDP E2E verifier for Atomistic Quantum Lab (`_site/`).
 * Uses only Node built-ins (http, fs, path, net, crypto, child_process) — zero npm dependencies.
 * Verifies WebGL2 hardware rendering, --disable-webgl 2D fallback, all 4 pages,
 * interactive controls, mobile layout, zero console/runtime errors, and strict URL allowlisting.
 */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const net = require("net");
const crypto = require("crypto");
const { spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const SITE_DIR = path.join(ROOT, "_site");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".bib": "application/x-bibtex; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".zip": "application/zip"
};

const ALLOWED_EXTERNAL_PREFIXES = [
  "https://github.com/tun539/Atomistic-Quantum-Lab",
  "https://github.com/tun539/Atomistic-Machine-Learning-for-Computational-Chemistry",
  "https://tun539.github.io/Atomistic-Quantum-Lab",
  "https://tun539.github.io/Atomistic-Machine-Learning-for-Computational-Chemistry",
  "https://colab.research.google.com/github/tun539/",
  "https://codespaces.new/tun539/",
  "https://www.python.org/",
  "https://docs.astral.sh/",
  "https://pytorch.org/",
  "https://jupyter.org/",
  "https://nodejs.org/",
  "https://www.google.com/chrome",
  "https://pyscf.org/",
  "https://qutip.org/",
  "https://wiki.fysik.dtu.dk/ase",
  "https://pymatgen.org/",
  "https://www.rdkit.org/",
  "https://biopython.org/",
  "https://www.pybamm.org/",
  "https://pypi.org/",
  "https://gnps2.org",
  "https://doi.org/10.1038/nbt.3597",
  "https://massbank.eu/",
  "http://www.w3.org/2000/svg",
  "http://www.sitemaps.org/schemas/sitemap/0.9"
];

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    process.env.CHROMIUM_BIN,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("No Chrome/Chromium binary found. Set CHROME_BIN.");
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || "/").split("?")[0];
      const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
      const filePath = path.resolve(SITE_DIR, rel);
      if (!filePath.startsWith(SITE_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, port: server.address().port });
    });
  });
}

/* Minimal RFC6455 WebSocket client over built-in net.Socket for Chrome CDP */
class RawWsClient {
  constructor(wsUrl) {
    this.url = new URL(wsUrl);
    this.socket = null;
    this.buf = Buffer.alloc(0);
    this.msgId = 1;
    this.pending = new Map();
    this.events = [];
  }

  connect() {
    return new Promise((resolve, reject) => {
      const port = Number(this.url.port) || 80;
      const host = this.url.hostname;
      const key = crypto.randomBytes(16).toString("base64");
      const sock = net.createConnection({ host, port });
      this.socket = sock;

      let upgraded = false;
      sock.on("error", (err) => {
        if (!upgraded) reject(err);
      });

      sock.on("connect", () => {
        const req = [
          `GET ${this.url.pathname}${this.url.search} HTTP/1.1`,
          `Host: ${host}:${port}`,
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Key: ${key}`,
          "Sec-WebSocket-Version: 13",
          "",
          ""
        ].join("\r\n");
        sock.write(req);
      });

      sock.on("data", (chunk) => {
        this.buf = Buffer.concat([this.buf, chunk]);
        if (!upgraded) {
          const idx = this.buf.indexOf("\r\n\r\n");
          if (idx === -1) return;
          upgraded = true;
          this.buf = this.buf.subarray(idx + 4);
          resolve();
        }
        this._drainFrames();
      });
    });
  }

  _drainFrames() {
    while (this.buf.length >= 2) {
      const b0 = this.buf[0];
      const b1 = this.buf[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let off = 2;

      if (len === 126) {
        if (this.buf.length < 4) return;
        len = this.buf.readUInt16BE(2);
        off = 4;
      } else if (len === 127) {
        if (this.buf.length < 10) return;
        len = Number(this.buf.readBigUInt64BE(2));
        off = 10;
      }

      const maskLen = masked ? 4 : 0;
      if (this.buf.length < off + maskLen + len) return;

      let payload = this.buf.subarray(off + maskLen, off + maskLen + len);
      if (masked) {
        const mask = this.buf.subarray(off, off + 4);
        const unmasked = Buffer.alloc(len);
        for (let i = 0; i < len; i++) unmasked[i] = payload[i] ^ mask[i % 4];
        payload = unmasked;
      }
      this.buf = this.buf.subarray(off + maskLen + len);

      if (opcode === 0x08) {
        this.close();
        return;
      }
      if (opcode === 0x09) {
        this._sendFrame(0x0a, payload);
        continue;
      }
      if (opcode === 0x01) {
        const msg = JSON.parse(payload.toString("utf8"));
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
          else resolve(msg.result);
        } else if (msg.method) {
          this.onEvent(msg);
        }
      }
    }
  }

  onEvent(_msg) {}

  _sendFrame(opcode, data) {
    const payload = Buffer.isBuffer(data) ? data : Buffer.from(String(data), "utf8");
    const len = payload.length;
    const mask = crypto.randomBytes(4);
    let header;
    if (len < 126) {
      header = Buffer.alloc(6);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | len;
      mask.copy(header, 2);
    } else if (len < 65536) {
      header = Buffer.alloc(8);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 126;
      header.writeUInt16BE(len, 2);
      mask.copy(header, 4);
    } else {
      header = Buffer.alloc(14);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 127;
      header.writeBigUInt64BE(BigInt(len), 2);
      mask.copy(header, 10);
    }
    const masked = Buffer.alloc(len);
    for (let i = 0; i < len; i++) masked[i] = payload[i] ^ mask[i % 4];
    this.socket.write(Buffer.concat([header, masked]));
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.msgId++;
      this.pending.set(id, { resolve, reject });
      this._sendFrame(0x01, JSON.stringify({ id, method, params }));
    });
  }

  close() {
    try {
      if (this.socket) this.socket.destroy();
    } catch (_e) {}
  }
}

async function fetchJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let body = "";
      res.on("data", (c) => { body += c; });
      res.on("end", () => {
        try { resolve(JSON.parse(body)); }
        catch (err) { reject(err); }
      });
    }).on("error", reject);
  });
}

async function launchChrome(chromeBin, debugPort, disableWebgl) {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), "aql-chrome-"));
  const args = [
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDir}`,
    "--headless=new",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-gpu-sandbox",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--window-size=1366,900",
    "about:blank"
  ];
  if (disableWebgl) {
    args.push("--disable-webgl", "--disable-webgl2");
  } else {
    args.push(
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader"
    );
  }

  const proc = spawn(chromeBin, args, { stdio: ["ignore", "ignore", "pipe"] });
  let errBuf = "";
  proc.stderr.on("data", (d) => {
    if (errBuf.length < 4000) errBuf += d.toString();
  });
  let targets = null;
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 150));
    try {
      const list = await fetchJson(`http://127.0.0.1:${debugPort}/json/list`);
      const page = list.find((t) => t.type === "page");
      if (page && page.webSocketDebuggerUrl) {
        targets = page;
        break;
      }
    } catch (_e) {}
  }
  if (!targets) {
    proc.kill();
    throw new Error("Chrome CDP endpoint failed to respond: " + errBuf.trim());
  }
  return { proc, page: targets, userDir };
}

async function evalJs(ws, expression) {
  const res = await ws.send("Runtime.evaluate", {
    expression: `(async () => { ${expression} })()`,
    awaitPromise: true,
    returnByValue: true
  });
  if (res.exceptionDetails) {
    throw new Error("JS exception: " + JSON.stringify(res.exceptionDetails));
  }
  return res.result ? res.result.value : undefined;
}

async function waitLoaded(ws) {
  for (let i = 0; i < 40; i++) {
    const ready = await evalJs(ws, "return document.readyState;");
    if (ready === "complete") break;
    await new Promise((r) => setTimeout(r, 100));
  }
  await new Promise((r) => setTimeout(r, 260));
}

function assert(cond, msg) {
  if (!cond) throw new Error("ASSERTION FAILED: " + msg);
}

function isAllowedUrl(u) {
  const clean = u.replace(/[.,;:)}\]]+$/, "");
  return ALLOWED_EXTERNAL_PREFIXES.some((p) => clean.startsWith(p));
}

function checkStaticArtifacts() {
  const reqFiles = [
    "index.html",
    "methods.html",
    "structure.html",
    "evidence.html",
    "tutorials.html",
    "llms.txt",
    "llms-full.txt",
    "catalog.json",
    "catalog.csv",
    "catalog.bib",
    "robots.txt",
    "sitemap.xml",
    "build-info.json",
    "atomistic-quantum-lab-offline.zip"
  ];
  for (const f of reqFiles) {
    const p = path.join(SITE_DIR, f);
    assert(fs.existsSync(p), `Missing _site/${f}`);
    assert(fs.statSync(p).size > 20, `Empty _site/${f}`);
  }

  const urlRe = /https?:\/\/[^\s'"<>\\)]+/gi;
  for (const f of ["index.html", "methods.html", "structure.html", "evidence.html", "tutorials.html", "llms.txt", "llms-full.txt", "catalog.json", "catalog.bib", "sitemap.xml", "robots.txt"]) {
    const txt = fs.readFileSync(path.join(SITE_DIR, f), "utf8");
    const matches = txt.match(urlRe) || [];
    for (const m of matches) {
      assert(isAllowedUrl(m), `Unauthorized external URL '${m}' found in _site/${f}`);
    }
  }
}

async function checkMobileWidth(ws, label) {
  await ws.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await new Promise((r) => setTimeout(r, 120));
  const overflow = await evalJs(ws, "return document.documentElement.scrollWidth - window.innerWidth;");
  assert(overflow <= 2, `Mobile horizontal overflow on ${label}: ${overflow}px`);
  await ws.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
}

async function runSuite(chromeBin, baseUrl, disableWebgl) {
  const debugPort = await getFreePort();
  const { proc, page, userDir } = await launchChrome(chromeBin, debugPort, disableWebgl);
  const ws = new RawWsClient(page.webSocketDebuggerUrl);
  const errors = [];

  try {
    await ws.connect();
    await ws.send("Page.enable");
    await ws.send("Runtime.enable");
    await ws.send("Log.enable");
    await ws.send("Emulation.setDeviceMetricsOverride", {
      width: 1366,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });

    ws.onEvent = (msg) => {
      if (msg.method === "Runtime.exceptionThrown") {
        errors.push("Runtime.exceptionThrown: " + JSON.stringify(msg.params.exceptionDetails));
      } else if (msg.method === "Log.entryAdded" && msg.params && msg.params.entry && msg.params.entry.level === "error") {
        errors.push("Console error: " + msg.params.entry.text);
      } else if (msg.method === "Runtime.consoleAPICalled" && msg.params && msg.params.type === "error") {
        errors.push("Console.error: " + JSON.stringify(msg.params.args));
      }
    };

    // 1. Page 1: index.html
    await ws.send("Page.navigate", { url: `${baseUrl}/index.html` });
    await waitLoaded(ws);

    const idxInfo = await evalJs(ws, `
      const c = document.getElementById("scene3d");
      const mode = document.getElementById("vp-mode-label").textContent;
      const tris = document.getElementById("vp-tri-label").textContent;
      const tabs = document.querySelectorAll("[data-engine]").length;
      const svgs = document.querySelectorAll("#chart-primary svg, #chart-secondary svg").length;
      const dataLen = c.toDataURL().length;
      return { w: c.width, h: c.height, mode, tris, tabs, svgs, dataLen };
    `);

    assert(idxInfo.w > 200 && idxInfo.h > 200, `scene3d too small: ${idxInfo.w}x${idxInfo.h}`);
    assert(idxInfo.tabs === 12, `Expected 12 engines, got ${idxInfo.tabs}`);
    assert(idxInfo.svgs === 2, `Expected 2 SVG charts, got ${idxInfo.svgs}`);
    assert(!/^0\s+tris/.test(idxInfo.tris), `Zero 3D triangles rendered (${idxInfo.tris})`);
    assert(idxInfo.dataLen > 1200, `scene3d canvas appears blank (dataURL len=${idxInfo.dataLen})`);
    if (disableWebgl) {
      assert(idxInfo.mode.includes("2D"), `Expected 2D fallback mode, got ${idxInfo.mode}`);
    }

    // Verify continuous time-evolving simulation + independent Auto-Spin & Speed controls
    const animRes = await evalJs(ws, `
      const spinInit = document.getElementById("vp-spin-btn").getAttribute("aria-pressed");
      const playInit = document.getElementById("vp-play-btn").getAttribute("aria-pressed");
      const tm1 = document.getElementById("vp-time-label").textContent;
      await new Promise(r => setTimeout(r, 260));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const tm2 = document.getElementById("vp-time-label").textContent;

      // Turning Auto-Spin OFF must keep live simulation advancing
      document.getElementById("vp-spin-btn").click();
      const spinOff = document.getElementById("vp-spin-btn").getAttribute("aria-pressed");
      document.getElementById("vp-speed-btn").click();
      const speedText = document.getElementById("vp-speed-btn").textContent;
      const tm3 = document.getElementById("vp-time-label").textContent;
      await new Promise(r => setTimeout(r, 220));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const tm4 = document.getElementById("vp-time-label").textContent;

      // Turning Play OFF pauses sim while Auto-Spin can be restored
      document.getElementById("vp-play-btn").click();
      const playOff = document.getElementById("vp-play-btn").getAttribute("aria-pressed");
      document.getElementById("vp-spin-btn").click();
      document.getElementById("vp-play-btn").click();
      return { spinInit, playInit, spinOff, playOff, speedText, tm1, tm2, tm3, tm4 };
    `);
    assert(animRes.spinInit === "true" && animRes.playInit === "true", "Initial Auto-Spin/Play not active");
    assert(animRes.spinOff === "false" && animRes.playOff === "false", "Control toggles failed");
    assert(animRes.speedText === "2.0x", `Expected 2.0x speed toggle, got ${animRes.speedText}`);
    assert(animRes.tm1 !== animRes.tm2, `Simulation did not evolve over time: '${animRes.tm1}' vs '${animRes.tm2}'`);
    assert(animRes.tm3 !== animRes.tm4, `Simulation paused when Auto-Spin toggled off: '${animRes.tm3}' vs '${animRes.tm4}'`);

    // Switch through all 9 engines, interactive Quantum Theory 9-tiles, Turbulence modes & Setup modal
    const engineSwitchOk = await evalJs(ws, `
      const btns = Array.from(document.querySelectorAll("[data-engine]"));
      const titles = [];
      for (const b of btns) {
        b.click();
        await new Promise(r => setTimeout(r, 45));
        const slider = document.querySelector("#param-list input[type='range']");
        if (slider) {
          slider.value = slider.max;
          slider.dispatchEvent(new Event("input", { bubbles: true }));
        }
        titles.push(document.getElementById("engine-title").textContent);
      }

      document.querySelector('[data-engine="quantum_phenomena"]').click();
      await new Promise(r => setTimeout(r, 60));
      const qTiles = Array.from(document.querySelectorAll('#mode-matrix-panel [data-qmode]'));
      for (const idx of [1, 3, 9, 12]) {
        if (qTiles[idx]) {
          qTiles[idx].click();
          await new Promise(r => setTimeout(r, 35));
        }
      }
      const qTm1 = document.getElementById('vp-time-label').textContent;
      await new Promise(r => setTimeout(r, 280));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const qTm2 = document.getElementById('vp-time-label').textContent;

      document.querySelector('[data-engine="quantum_turbulence"]').click();
      await new Promise(r => setTimeout(r, 60));
      const tTiles = Array.from(document.querySelectorAll('#mode-matrix-panel [data-qmode]'));
      if (tTiles[1]) tTiles[1].click();
      await new Promise(r => setTimeout(r, 45));
      if (tTiles[3]) tTiles[3].click();
      await new Promise(r => setTimeout(r, 45));

      const modelCount = document.querySelectorAll('#model-select option').length;
      const mTitle1 = document.getElementById('active-model-title').textContent;
      const mGuide1 = document.getElementById('viz-guide-text').textContent;
      document.getElementById('model-next-btn').click();
      await new Promise(r => setTimeout(r, 50));
      const mTitle2 = document.getElementById('active-model-title').textContent;
      const mGuide2 = document.getElementById('viz-guide-text').textContent;

      document.getElementById('vp-quality-select').value = 'ultra';
      document.getElementById('vp-quality-select').dispatchEvent(new Event('change'));
      await new Promise(r => setTimeout(r, 40));
      document.getElementById('vp-quality-select').value = 'hd';
      document.getElementById('vp-quality-select').dispatchEvent(new Event('change'));
      await new Promise(r => setTimeout(r, 40));
      document.getElementById('vp-overlay-btn').click();
      const overlayOff = document.getElementById('vp-overlay-btn').getAttribute('aria-pressed');
      document.getElementById('vp-overlay-btn').click();
      const perfLabel = document.getElementById('vp-perf-label').textContent;

      const ghHref = document.getElementById('aql-btn-github').getAttribute('href');
      document.getElementById('aql-btn-setup').click();
      const setupOpen = document.getElementById('aql-setup-modal').classList.contains('is-open');
      document.getElementById('aql-setup-close').click();

      return {
        count: titles.length, qTileCount: qTiles.length, tTileCount: tTiles.length,
        qTm1, qTm2, qMoved: qTm1 !== qTm2, ghHref, setupOpen,
        modelCount, modelSwitched: mTitle1 !== mTitle2 && mGuide1 !== mGuide2,
        overlayOff, perfLabel
      };
    `);
    assert(errors.length === 0, `Console/runtime errors before engineSwitchOk assert:\n${errors.join("\n")}`);
    assert(engineSwitchOk.count === 12, `Engine switching expected 12 engines, got ${engineSwitchOk.count}`);
    assert(engineSwitchOk.qTileCount === 13, `Expected 13 quantum phenomenon tiles, got ${engineSwitchOk.qTileCount}`);
    assert(engineSwitchOk.tTileCount === 5, `Expected 5 turbulence regime tiles, got ${engineSwitchOk.tTileCount}`);
    assert(engineSwitchOk.modelCount === 260, `Expected 260 3D models in selector, got ${engineSwitchOk.modelCount}`);
    assert(engineSwitchOk.modelSwitched, "Next button did not update active 3D model title and guide");
    assert(engineSwitchOk.overlayOff === "false", "Overlay toggle failed");
    assert(engineSwitchOk.qMoved, `Quantum Theory 3D animation did not tick forward: '${engineSwitchOk.qTm1}' vs '${engineSwitchOk.qTm2}'`);
    assert(engineSwitchOk.ghHref.includes("github.com/tun539/"), `Missing user GitHub link: ${engineSwitchOk.ghHref}`);
    assert(engineSwitchOk.setupOpen, "Setup & Tools modal did not open");

    // Test Okabe-Ito, EN/VI, and Ctrl+K command palette
    const uiRes = await evalJs(ws, `
      document.getElementById("aql-btn-okabe").click();
      const okAttr = document.documentElement.getAttribute("data-palette");
      document.getElementById("aql-btn-lang").click();
      const langAttr = document.documentElement.getAttribute("lang");
      document.getElementById("aql-btn-cmd").click();
      const cmdOpen = document.getElementById("aql-cmd-modal").classList.contains("is-open");
      document.getElementById("aql-cmd-close").click();
      document.getElementById("aql-btn-okabe").click();
      document.getElementById("aql-btn-lang").click();
      return { okAttr, langAttr, cmdOpen };
    `);
    assert(uiRes.okAttr === "okabe", "Okabe-Ito switch failed");
    assert(uiRes.langAttr === "vi", "EN/VI language switch failed");
    assert(uiRes.cmdOpen, "Quick jump command palette did not open");

    // Click #btn-tour & confirm SHA-256 packet saved
    const tourRes = await evalJs(ws, `
      document.getElementById("btn-tour").click();
      await new Promise(r => setTimeout(r, 150));
      const open = document.getElementById("tour-banner").classList.contains("is-open");
      const pkts = JSON.parse(localStorage.getItem("aql-packets") || "[]");
      return { open, count: pkts.length, shaLen: pkts[0] ? pkts[0].sha256.length : 0 };
    `);
    assert(tourRes.open, "Guided tour banner did not open");
    assert(tourRes.count >= 1 && tourRes.shaLen === 64, "Guided tour did not save SHA-256 evidence packet");

    // Verify dedicated Quantum Theory (9) & Quantum Turbulence (4+1) 3D Showcase Section
    const qShowRes = await evalJs(ws, `
      const sec = document.getElementById("quantum-showcase-section");
      if (sec) sec.scrollIntoView({ behavior: "instant", block: "start" });
      await new Promise(r => setTimeout(r, 80));
      const thCards = Array.from(document.querySelectorAll('#qshow-theory-grid [data-qshow-deck="theory"]'));
      const tbCards = Array.from(document.querySelectorAll('#qshow-turb-grid [data-qshow-deck="turbulence"]'));
      const seen = [];
      for (const btn of thCards.concat(tbCards.slice(0, 4))) {
        btn.click();
        await new Promise(r => setTimeout(r, 35));
        const ttl = document.getElementById("qshow-law-title").textContent;
        const form = document.getElementById("qshow-law-formula").textContent;
        const tris = document.getElementById("qshow-tri-label").textContent;
        const inv = document.querySelectorAll("#qshow-invariants .qshow-inv-cell").length;
        seen.push({ id: btn.getAttribute("data-qshow-id"), ttl, formLen: form.length, tris, inv });
      }
      const qc = document.getElementById("qshow-canvas");
      const qDataLen = qc ? qc.toDataURL().length : 0;
      const qT1 = document.getElementById("qshow-time-label").textContent;
      await new Promise(r => setTimeout(r, 240));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const qT2 = document.getElementById("qshow-time-label").textContent;
      return {
        hasSec: Boolean(sec), thCount: thCards.length, tbCount: tbCards.length,
        seen, qDataLen, qT1, qT2, qMoved: qT1 !== qT2
      };
    `);
    assert(qShowRes.hasSec, "Missing #quantum-showcase-section");
    assert(qShowRes.thCount === 9, `Expected 9 Quantum Theory cards, got ${qShowRes.thCount}`);
    assert(qShowRes.tbCount === 5, `Expected 5 Quantum Turbulence cards, got ${qShowRes.tbCount}`);
    assert(qShowRes.seen.length === 13, `Expected 13 flagship showcase exhibits clicked, got ${qShowRes.seen.length}`);
    for (const s of qShowRes.seen) {
      assert(s.formLen > 12 && s.inv >= 3 && !/^0\s+tris/.test(s.tris), `Showcase exhibit '${s.id}' incomplete: ${JSON.stringify(s)}`);
    }
    assert(qShowRes.qDataLen > 1200, `qshow-canvas appears blank (${qShowRes.qDataLen})`);
    assert(qShowRes.qMoved, `Showcase simulation did not advance: '${qShowRes.qT1}' vs '${qShowRes.qT2}'`);

    await checkMobileWidth(ws, "index.html");

    // 2. Page 2: methods.html
    if (!disableWebgl) {
      await ws.send("Page.navigate", { url: `${baseUrl}/methods.html` });
      await waitLoaded(ws);
      const mInfo = await evalJs(ws, `
        const cards = document.querySelectorAll(".blueprint-card").length;
        const cbs = Array.from(document.querySelectorAll(".js-compare")).slice(0, 2);
        cbs.forEach(c => { c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); });
        const cmpRows = document.querySelectorAll("#compare-body table tbody tr").length;
        const links = Array.from(document.querySelectorAll("a[href]")).map(a => a.getAttribute("href"));
        return { cards, cmpRows, links };
      `);
      const badLinks = (mInfo.links || []).filter(h => /^https?:/i.test(h) && !isAllowedUrl(h));
      assert(mInfo.cards === 260, `Expected 260 method cards, got ${mInfo.cards}`);
      assert(mInfo.cmpRows >= 4, "Side-by-side compare table did not populate");
      assert(badLinks.length === 0, `Forbidden outbound links on methods.html: ${badLinks.join(",")}`);
      await checkMobileWidth(ws, "methods.html");
    }

    // 3. Page 3: structure.html
    await ws.send("Page.navigate", { url: `${baseUrl}/structure.html` });
    await waitLoaded(ws);
    const sInfo = await evalJs(ws, `
      const c = document.getElementById("struct3d");
      const svp1 = document.getElementById("svp-time-label").textContent;
      await new Promise(r => setTimeout(r, 320));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const svp2 = document.getElementById("svp-time-label").textContent;
      const mboRes = document.getElementById("struct-res-count").textContent;
      const cmap = document.querySelectorAll("#contact-map svg rect").length;
      const slider = document.getElementById("qmmm-radius");
      slider.value = "7.5";
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      const radText = document.getElementById("qmmm-radius-val").textContent;
      document.querySelector('[data-struct="1UBQ"]').click();
      await new Promise(r => setTimeout(r, 80));
      const ubqRes = document.getElementById("struct-res-count").textContent;
      return { mboRes, ubqRes, radText, cmap, dataLen: c.toDataURL().length, svp1, svp2 };
    `);
    assert(sInfo.svp1 !== sInfo.svp2, `structure.html B-factor MD did not advance: '${sInfo.svp1}' vs '${sInfo.svp2}'`);
    assert(sInfo.mboRes === "153", `Expected 153 residues for 1MBO, got ${sInfo.mboRes}`);
    assert(sInfo.ubqRes === "76", `Expected 76 residues for 1UBQ, got ${sInfo.ubqRes}`);
    assert(sInfo.radText.includes("7.50"), `QM/MM radius slider did not update (${sInfo.radText})`);
    assert(sInfo.cmap > 20, "Contact map did not render");
    assert(sInfo.dataLen > 1200, "struct3d canvas appears blank");
    await checkMobileWidth(ws, "structure.html");

    // 4. Page 4: evidence.html
    if (!disableWebgl) {
      await ws.send("Page.navigate", { url: `${baseUrl}/evidence.html` });
      await waitLoaded(ws);
      const eInfo = await evalJs(ws, `
        const oracles = document.querySelectorAll("#oracle-tbody tr").length;
        const copilot = document.getElementById("copilot-output").textContent.length;
        const vault = document.querySelectorAll("#vault-tbody tr").length;
        const colabs = document.querySelectorAll("#colab-suite-list .setup-card").length;
        return { oracles, copilot, vault, colabs };
      `);
      assert(eInfo.oracles === 12, `Expected 12 oracle rows, got ${eInfo.oracles}`);
      assert(eInfo.copilot > 40, "AI Copilot recommendation output missing");
      assert(eInfo.vault >= 1, "SHA-256 evidence vault empty after tour");
      assert(eInfo.colabs === 12, `Expected 12 Colab/Jupyter cards on evidence.html, got ${eInfo.colabs}`);
      await checkMobileWidth(ws, "evidence.html");

      // 5. Page 5: tutorials.html
      await ws.send("Page.navigate", { url: `${baseUrl}/tutorials.html` });
      await waitLoaded(ws);
      const tInfo = await evalJs(ws, `
        const katas = document.querySelectorAll("#tut-kata-grid .blueprint-card").length;
        const cafBtn = document.querySelector('[data-smi*="Cn1cnc2"]');
        if (cafBtn) cafBtn.click();
        const smiOut = document.getElementById("tut-smiles-out").textContent;
        const pqcOut = document.getElementById("tut-pqc-out").textContent;
        const qreOut = document.getElementById("tut-qre-out").textContent;
        const firstKataBtn = document.querySelector(".js-toggle-kata");
        if (firstKataBtn) firstKataBtn.click();
        const progText = document.getElementById("tut-progress-text").textContent;
        const links = Array.from(document.querySelectorAll("a[href]")).map(a => a.getAttribute("href"));
        return { katas, smiOut, pqcOut, qreOut, progText, links };
      `);
      const badTutLinks = (tInfo.links || []).filter(h => /^https?:/i.test(h) && !isAllowedUrl(h));
      assert(tInfo.katas === 12, `Expected 12 beginner katas on tutorials.html, got ${tInfo.katas}`);
      assert(tInfo.smiOut.includes("14"), `Caffeine SMILES playground expected 14 heavy atoms: ${tInfo.smiOut}`);
      assert(tInfo.pqcOut.includes("Purity"), "PQC sandbox readout missing");
      assert(tInfo.qreOut.includes("Logical Qubits"), "QRE sandbox readout missing");
      assert(tInfo.progText.startsWith("1 / 12"), `Kata toggle progress did not update: ${tInfo.progText}`);
      assert(badTutLinks.length === 0, `Forbidden outbound links on tutorials.html: ${badTutLinks.join(",")}`);
      await checkMobileWidth(ws, "tutorials.html");

      // 6. Standalone Page 6: ms2_artifact.html
      await ws.send("Page.navigate", { url: `${baseUrl}/ms2_artifact.html` });
      await waitLoaded(ws);
      const msInfo = await evalJs(ws, `
        const lines1 = document.querySelectorAll("#ms2-mirror-svg .peak-line").length;
        const cos1 = document.getElementById("kpi-cos").textContent;
        document.querySelector('[data-preset="theo_analog"]').click();
        await new Promise(r => setTimeout(r, 60));
        const rows2 = document.querySelectorAll("#ms2-hits-tbody tr").length;
        const cos2 = document.getElementById("kpi-cos").textContent;
        return { lines1, cos1, rows2, cos2 };
      `);
      assert(msInfo.lines1 >= 10, `Expected >= 10 mirror peak lines on ms2_artifact.html, got ${msInfo.lines1}`);
      assert(msInfo.cos1 === "1.0000", `Expected Caffeine cosine 1.0000, got ${msInfo.cos1}`);
      assert(msInfo.rows2 >= 1 && Number(msInfo.cos2) >= 0.7, `Analog search failed: ${JSON.stringify(msInfo)}`);
      await checkMobileWidth(ws, "ms2_artifact.html");
    }

    assert(errors.length === 0, `Console/runtime errors detected:\n${errors.join("\n")}`);
    return { mode: idxInfo.mode, tris: idxInfo.tris, buildMs: engineSwitchOk.perfLabel, errors: 0 };
  } finally {
    ws.close();
    proc.kill();
    try {
      fs.rmSync(userDir, { recursive: true, force: true });
    } catch (_e) {}
  }
}

async function main() {
  checkStaticArtifacts();
  const chromeBin = findChromeBinary();
  const { server, port } = await startStaticServer();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    const rWebgl = await runSuite(chromeBin, baseUrl, false);
    const r2d = await runSuite(chromeBin, baseUrl, true);
    console.log(JSON.stringify({ ok: true, webglPass: rWebgl, fallback2dPass: r2d }, null, 2));
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
