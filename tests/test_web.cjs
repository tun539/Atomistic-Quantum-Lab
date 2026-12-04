"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SITE = path.join(ROOT, "_site");

const core = require(path.join(ROOT, "studio", "studio_core.js"));
assert.strictEqual(core.esc('<tag attr="x">'), "&lt;tag attr=&quot;x&quot;&gt;");
assert.strictEqual(core.fmt(3.14159, 2), "3.14");

const expectedFiles = [
  "index.html",
  "methods.html",
  "structure.html",
  "evidence.html",
  "tutorials.html",
  "ms2_artifact.html",
  "mol3d_webgl.js",
  "quantum_showcase_3d.js",
  "scene3d_200.js",
  "studio_core.js",
  "studio.css",
  "app.js",
  "methods.js",
  "structure.js",
  "evidence_page.js",
  "tutorials.js",
  "llms.txt",
  "llms-full.txt",
  "catalog.json",
  "catalog.csv",
  "catalog.bib",
  "robots.txt",
  "sitemap.xml",
  "build-info.json",
  "atomistic-quantum-lab-offline.zip",
];

for (const name of expectedFiles) {
  const full = path.join(SITE, name);
  assert.ok(fs.existsSync(full), `Missing built artifact: ${name}`);
  assert.ok(fs.statSync(full).size > 20, `Empty built artifact: ${name}`);
}

const buildInfo = JSON.parse(fs.readFileSync(path.join(SITE, "build-info.json"), "utf8"));
assert.strictEqual(buildInfo.enginesCount, 12);
assert.strictEqual(buildInfo.blueprintsTotal, 260);
assert.strictEqual(buildInfo.unique3dModels, 260);
assert.strictEqual(buildInfo.modelArchitectures, 28);
assert.strictEqual(buildInfo.oraclesCount, 12);
assert.strictEqual(buildInfo.notebooksCount, 12);
assert.strictEqual(buildInfo.tutorialsCount, 12);

const forbidden = /https?:\/\/(?:github\.com|gitlab\.com|huggingface\.co)\/(?!tun539\/(?:Atomistic-Quantum-Lab|Atomistic-Machine-Learning-for-Computational-Chemistry)\b)/i;
for (const page of ["index.html", "methods.html", "structure.html", "evidence.html", "tutorials.html", "ms2_artifact.html", "catalog.json", "catalog.bib", "llms.txt", "llms-full.txt"]) {
  const body = fs.readFileSync(path.join(SITE, page), "utf8");
  assert.ok(!forbidden.test(body), `Disallowed external repo URL found in ${page}`);
}

console.log(
  `Web bundle test PASSED (engines=${buildInfo.enginesCount}, models3d=${buildInfo.unique3dModels}, archs=${buildInfo.modelArchitectures}, notebooks=${buildInfo.notebooksCount}, oracles=${buildInfo.oraclesCount}).`
);
