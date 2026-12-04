/* Atomistic Quantum Lab — High-Speed Pooled WebGL2 PBR & 2D Fallback Renderer */
(function (root) {
  "use strict";

  var ELEM_COLORS = {
    H: [0.94, 0.96, 0.99], C: [0.22, 0.27, 0.34], N: [0.16, 0.45, 0.92],
    O: [0.89, 0.25, 0.20], S: [0.91, 0.74, 0.14], P: [0.93, 0.50, 0.12],
    FE: [0.82, 0.38, 0.16], CU: [0.84, 0.48, 0.28], PT: [0.76, 0.80, 0.86],
    LI: [0.60, 0.44, 0.88], SI: [0.84, 0.72, 0.48], NI: [0.30, 0.76, 0.56],
    QM: [0.06, 0.58, 0.52], MM: [0.46, 0.56, 0.62], CA: [0.18, 0.60, 0.82]
  };
  var ELEM_RAD = {
    H: 0.26, C: 0.42, N: 0.40, O: 0.38, S: 0.48, P: 0.46,
    FE: 0.54, CU: 0.52, PT: 0.56, LI: 0.40, SI: 0.48, CA: 0.34
  };
  var QUALITY_CFG = {
    ultra: { dpr: 2.0, lat: 18, lon: 24, cyl: 14 },
    hd: { dpr: 1.5, lat: 12, lon: 16, cyl: 10 },
    eco: { dpr: 1.0, lat: 8, lon: 10, cyl: 7 }
  };

  function elementColor(el, okabe) {
    var k = String(el || "C").toUpperCase();
    if (okabe && k === "N") return [0.02, 0.44, 0.70];
    if (okabe && k === "O") return [0.84, 0.37, 0.02];
    if (okabe && k === "FE") return [0.80, 0.47, 0.65];
    return ELEM_COLORS[k] || [0.38, 0.64, 0.60];
  }
  function elementRadius(el) {
    return ELEM_RAD[String(el || "C").toUpperCase()] || 0.40;
  }

  function v3Sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function v3Add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function v3Scale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function v3Dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function v3Cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function v3Len(a) { return Math.hypot(a[0], a[1], a[2]); }
  function v3Norm(a) {
    var l = v3Len(a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  }
  function orthoBasis(axis) {
    var w = v3Norm(axis);
    var ref = Math.abs(w[1]) < 0.86 ? [0, 1, 0] : [1, 0, 0];
    var u = v3Norm(v3Cross(ref, w));
    return [u, v3Cross(w, u), w];
  }

  function mat4Perspective(fovRad, aspect, near, far) {
    var f = 1 / Math.tan(fovRad * 0.5);
    var nf = 1 / (near - far);
    var m = new Float32Array(16);
    m[0] = f / Math.max(aspect, 0.1);
    m[5] = f;
    m[10] = (far + near) * nf;
    m[11] = -1;
    m[14] = 2 * far * near * nf;
    return m;
  }
  function mat4Orbit(yaw, pitch, dist, t) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var rx = [cy, 0, -sy], ry = [sy * sp, cp, cy * sp], rz = [sy * cp, -sp, cy * cp];
    var m = new Float32Array(16);
    m[0] = rx[0]; m[4] = rx[1]; m[8] = rx[2];   m[12] = -(rx[0] * t[0] + rx[1] * t[1] + rx[2] * t[2]);
    m[1] = ry[0]; m[5] = ry[1]; m[9] = ry[2];   m[13] = -(ry[0] * t[0] + ry[1] * t[1] + ry[2] * t[2]);
    m[2] = rz[0]; m[6] = rz[1]; m[10] = rz[2];  m[14] = -(rz[0] * t[0] + rz[1] * t[1] + rz[2] * t[2]) - dist;
    m[15] = 1;
    return m;
  }

  /* Cached unit-sphere normal & index lookup tables for 5-10x faster dynamic mesh builds */
  var SPHERE_LUT = {};
  function getSphereLut(lat, lon) {
    var key = lat + "x" + lon;
    if (SPHERE_LUT[key]) return SPHERE_LUT[key];
    var row = lon + 1;
    var normals = new Float32Array((lat + 1) * row * 3);
    var k = 0;
    for (var i = 0; i <= lat; i++) {
      var th = (i * Math.PI) / lat, st = Math.sin(th), ct = Math.cos(th);
      for (var j = 0; j <= lon; j++) {
        var ph = (j * 2 * Math.PI) / lon;
        normals[k++] = st * Math.cos(ph);
        normals[k++] = ct;
        normals[k++] = st * Math.sin(ph);
      }
    }
    var idx = new Uint32Array(lat * lon * 6), m = 0;
    for (var i2 = 0; i2 < lat; i2++) {
      for (var j2 = 0; j2 < lon; j2++) {
        var a = i2 * row + j2, b1 = a + row;
        idx[m++] = a; idx[m++] = b1; idx[m++] = a + 1;
        idx[m++] = b1; idx[m++] = b1 + 1; idx[m++] = a + 1;
      }
    }
    SPHERE_LUT[key] = { normals: normals, nVerts: (lat + 1) * row, idx: idx };
    return SPHERE_LUT[key];
  }

  function TypedBucket(vInit, iInit) {
    this.verts = new Float32Array(vInit || 81920);
    this.idx = new Uint32Array(iInit || 32768);
    this.vCount = 0;
    this.iCount = 0;
  }
  TypedBucket.prototype.reset = function () {
    this.vCount = 0;
    this.iCount = 0;
  };
  TypedBucket.prototype.ensure = function (addV, addI) {
    var needV = (this.vCount + addV) * 10;
    if (needV > this.verts.length) {
      var nv = new Float32Array(Math.max(needV, this.verts.length * 2));
      nv.set(this.verts.subarray(0, this.vCount * 10));
      this.verts = nv;
    }
    var needI = this.iCount + addI;
    if (needI > this.idx.length) {
      var ni = new Uint32Array(Math.max(needI, this.idx.length * 2));
      ni.set(this.idx.subarray(0, this.iCount));
      this.idx = ni;
    }
  };
  TypedBucket.prototype.pushVert = function (px, py, pz, nx, ny, nz, r, g, b, ao) {
    var vIdx = this.vCount++;
    var o = vIdx * 10;
    var arr = this.verts;
    arr[o] = px; arr[o + 1] = py; arr[o + 2] = pz;
    arr[o + 3] = nx; arr[o + 4] = ny; arr[o + 5] = nz;
    arr[o + 6] = r;  arr[o + 7] = g;  arr[o + 8] = b;  arr[o + 9] = ao;
    return vIdx;
  };
  TypedBucket.prototype.pushTri = function (a, b, c) {
    var arr = this.idx;
    arr[this.iCount++] = a;
    arr[this.iCount++] = b;
    arr[this.iCount++] = c;
  };

  function MeshBuilder(quality) {
    this.opaque = new TypedBucket(98304, 49152);
    this.alpha = new TypedBucket(32768, 16384);
    this.glow = new TypedBucket(32768, 16384);
    this.pickItems = [];
    this.quality = quality || "hd";
  }
  MeshBuilder.prototype.reset = function (quality) {
    this.opaque.reset();
    this.alpha.reset();
    this.glow.reset();
    this.pickItems.length = 0;
    if (quality) this.quality = quality;
  };
  MeshBuilder.prototype._bucket = function (t) {
    return t === "glow" ? this.glow : (t ? this.alpha : this.opaque);
  };
  MeshBuilder.prototype.addPick = function (pos, label, meta) {
    this.pickItems.push({ pos: [pos[0], pos[1], pos[2]], label: label, meta: meta || "" });
  };

  MeshBuilder.prototype.pushSphere = function (cx, cy, cz, r, color, ao, latSeg, lonSeg, translucent) {
    var cfg = QUALITY_CFG[this.quality] || QUALITY_CFG.hd;
    var lat = latSeg || cfg.lat, lon = lonSeg || cfg.lon;
    var lut = getSphereLut(lat, lon);
    var b = this._bucket(translucent);
    b.ensure(lut.nVerts, lut.idx.length);
    var c = color || [0.38, 0.72, 0.64];
    var occ = ao == null ? 1.0 : ao;
    var base = b.vCount;
    var norms = lut.normals, dest = b.verts, o = base * 10;
    for (var i = 0, k = 0; i < lut.nVerts; i++, k += 3, o += 10) {
      var nx = norms[k], ny = norms[k + 1], nz = norms[k + 2];
      dest[o] = cx + r * nx; dest[o + 1] = cy + r * ny; dest[o + 2] = cz + r * nz;
      dest[o + 3] = nx; dest[o + 4] = ny; dest[o + 5] = nz;
      dest[o + 6] = c[0]; dest[o + 7] = c[1]; dest[o + 8] = c[2]; dest[o + 9] = occ;
    }
    b.vCount += lut.nVerts;
    var srcIdx = lut.idx, dstIdx = b.idx, io = b.iCount;
    for (var m = 0; m < srcIdx.length; m++) dstIdx[io + m] = base + srcIdx[m];
    b.iCount += srcIdx.length;
  };

  MeshBuilder.prototype.pushCylinder = function (p1, p2, r, color, ao, seg, translucent) {
    var diff = v3Sub(p2, p1), len = v3Len(diff);
    if (len < 1e-6) return;
    var cfg = QUALITY_CFG[this.quality] || QUALITY_CFG.hd;
    var nSeg = seg || cfg.cyl, basis = orthoBasis(diff);
    var u = basis[0], v = basis[1], w = basis[2];
    var b = this._bucket(translucent), c = color || [0.74, 0.80, 0.82], occ = ao == null ? 0.94 : ao;
    b.ensure(2 * (nSeg + 1) + 2, nSeg * 12);
    var base = b.vCount;
    for (var ring = 0; ring <= 1; ring++) {
      var ctr = ring === 0 ? p1 : p2;
      for (var j = 0; j <= nSeg; j++) {
        var ang = (j * 2 * Math.PI) / nSeg, ca = Math.cos(ang), sa = Math.sin(ang);
        var nx = u[0] * ca + v[0] * sa, ny = u[1] * ca + v[1] * sa, nz = u[2] * ca + v[2] * sa;
        b.pushVert(ctr[0] + r * nx, ctr[1] + r * ny, ctr[2] + r * nz, nx, ny, nz, c[0], c[1], c[2], occ);
      }
    }
    var row = nSeg + 1;
    for (var k = 0; k < nSeg; k++) {
      var a = base + k, d = a + row;
      b.pushTri(a, d, a + 1); b.pushTri(d, d + 1, a + 1);
    }
    var cap0 = b.pushVert(p1[0], p1[1], p1[2], -w[0], -w[1], -w[2], c[0], c[1], c[2], occ * 0.84);
    var cap1 = b.pushVert(p2[0], p2[1], p2[2], w[0], w[1], w[2], c[0], c[1], c[2], occ * 0.96);
    for (var k2 = 0; k2 < nSeg; k2++) {
      b.pushTri(cap0, base + k2 + 1, base + k2);
      b.pushTri(cap1, base + row + k2, base + row + k2 + 1);
    }
  };

  MeshBuilder.prototype.pushCone = function (basePos, tipPos, r, color, ao, seg, translucent) {
    var diff = v3Sub(tipPos, basePos), len = v3Len(diff);
    if (len < 1e-6) return;
    var nSeg = seg || 10, basis = orthoBasis(diff);
    var u = basis[0], v = basis[1], w = basis[2];
    var b = this._bucket(translucent), c = color || [0.95, 0.65, 0.25], occ = ao == null ? 0.98 : ao;
    b.ensure(nSeg + 3, nSeg * 6);
    var slope = r / len;
    var cBase = b.pushVert(basePos[0], basePos[1], basePos[2], -w[0], -w[1], -w[2], c[0], c[1], c[2], occ * 0.8);
    var rStart = b.vCount;
    for (var j = 0; j <= nSeg; j++) {
      var ang = (j * 2 * Math.PI) / nSeg, ca = Math.cos(ang), sa = Math.sin(ang);
      var rx = u[0] * ca + v[0] * sa, ry = u[1] * ca + v[1] * sa, rz = u[2] * ca + v[2] * sa;
      var n = v3Norm([rx + slope * w[0], ry + slope * w[1], rz + slope * w[2]]);
      b.pushVert(basePos[0] + r * rx, basePos[1] + r * ry, basePos[2] + r * rz, n[0], n[1], n[2], c[0], c[1], c[2], occ);
    }
    var tip = b.pushVert(tipPos[0], tipPos[1], tipPos[2], w[0], w[1], w[2], c[0], c[1], c[2], 1.0);
    for (var k = 0; k < nSeg; k++) {
      b.pushTri(rStart + k, rStart + k + 1, tip);
      b.pushTri(cBase, rStart + k + 1, rStart + k);
    }
  };

  MeshBuilder.prototype.pushArrow = function (origin, vec, scale, color, rShaft, translucent) {
    var s = scale == null ? 1.0 : scale;
    var full = [vec[0] * s, vec[1] * s, vec[2] * s], len = v3Len(full);
    if (len < 1e-5) return;
    var dir = v3Scale(full, 1 / len), head = Math.min(len * 0.36, 0.52);
    var shaftEnd = v3Add(origin, v3Scale(dir, Math.max(0.05, len - head)));
    var tip = v3Add(origin, full), r = rShaft || 0.075;
    this.pushCylinder(origin, shaftEnd, r, color, 0.96, 8, translucent);
    this.pushCone(shaftEnd, tip, r * 2.3, color, 1.0, 10, translucent);
  };

  MeshBuilder.prototype.pushRibbon = function (points, radius, colorFn, samplesPerSeg, radialSeg, translucent) {
    if (!points || points.length < 2) return;
    var steps = samplesPerSeg || 3, nRad = radialSeg || 7, rad = radius || 0.25;
    var spline = [], splineT = [];
    for (var i = 0; i < points.length - 1; i++) {
      var p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1];
      var p3 = points[Math.min(points.length - 1, i + 2)];
      for (var k = 0; k < steps; k++) {
        var t = k / steps, t2 = t * t, t3 = t2 * t, pt = [0, 0, 0];
        for (var a = 0; a < 3; a++) {
          pt[a] = 0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3);
        }
        spline.push(pt);
        splineT.push((i + t) / (points.length - 1));
      }
    }
    spline.push(points[points.length - 1]); splineT.push(1.0);
    var b = this._bucket(translucent);
    b.ensure(spline.length * (nRad + 1), (spline.length - 1) * nRad * 6);
    var base = b.vCount;
    var prevTan = v3Norm(v3Sub(spline[1], spline[0]));
    var ref = Math.abs(prevTan[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
    var normal = v3Norm(v3Cross(ref, prevTan)), binormal = v3Cross(prevTan, normal);
    for (var s = 0; s < spline.length; s++) {
      var p = spline[s], tan = s < spline.length - 1 ? v3Norm(v3Sub(spline[s + 1], p)) : prevTan;
      var axis = v3Cross(prevTan, tan), axisLen = v3Len(axis);
      if (axisLen > 1e-6) {
        var dot = Math.max(-1, Math.min(1, v3Dot(prevTan, tan))), ang = Math.acos(dot);
        var kVec = v3Scale(axis, 1 / axisLen), cosA = Math.cos(ang), sinA = Math.sin(ang);
        normal = v3Add(v3Add(v3Scale(normal, cosA), v3Scale(v3Cross(kVec, normal), sinA)), v3Scale(kVec, v3Dot(kVec, normal) * (1 - cosA)));
        normal = v3Norm(v3Sub(normal, v3Scale(tan, v3Dot(normal, tan))));
        binormal = v3Cross(tan, normal);
      }
      prevTan = tan;
      var col = typeof colorFn === "function" ? colorFn(splineT[s], s, p) : (colorFn || [0.24, 0.62, 0.56]);
      for (var j = 0; j <= nRad; j++) {
        var phi = (j * 2 * Math.PI) / nRad, cp = Math.cos(phi), sp = Math.sin(phi);
        var rx = normal[0] * cp * 1.42 + binormal[0] * sp * 0.58;
        var ry = normal[1] * cp * 1.42 + binormal[1] * sp * 0.58;
        var rz = normal[2] * cp * 1.42 + binormal[2] * sp * 0.58;
        var nv = v3Norm([normal[0] * cp * 0.58 + binormal[0] * sp * 1.42, normal[1] * cp * 0.58 + binormal[1] * sp * 1.42, normal[2] * cp * 0.58 + binormal[2] * sp * 1.42]);
        b.pushVert(p[0] + rad * rx, p[1] + rad * ry, p[2] + rad * rz, nv[0], nv[1], nv[2], col[0], col[1], col[2], 0.95);
      }
    }
    var row = nRad + 1;
    for (var r2 = 0; r2 < spline.length - 1; r2++) {
      for (var c2 = 0; c2 < nRad; c2++) {
        var i0 = base + r2 * row + c2, i1 = i0 + row;
        b.pushTri(i0, i1, i0 + 1); b.pushTri(i1, i1 + 1, i0 + 1);
      }
    }
  };

  MeshBuilder.prototype.pushSurfaceGrid = function (nx, ny, sampleFn, colorFn, translucent) {
    if (nx < 2 || ny < 2) return;
    var b = this._bucket(translucent);
    b.ensure(nx * ny, (nx - 1) * (ny - 1) * 6);
    var pts = new Array(nx * ny), cols = new Array(nx * ny);
    for (var j = 0; j < ny; j++) {
      var v = j / (ny - 1);
      for (var i = 0; i < nx; i++) {
        var u = i / (nx - 1), pt = sampleFn(u, v, i, j);
        pts[j * nx + i] = pt;
        cols[j * nx + i] = colorFn ? colorFn(u, v, pt) : [0.22, 0.58, 0.72];
      }
    }
    var base = b.vCount;
    for (var j2 = 0; j2 < ny; j2++) {
      for (var i2 = 0; i2 < nx; i2++) {
        var ix = j2 * nx + i2;
        var dU = v3Sub(pts[j2 * nx + Math.min(nx - 1, i2 + 1)], pts[j2 * nx + Math.max(0, i2 - 1)]);
        var dV = v3Sub(pts[Math.min(ny - 1, j2 + 1) * nx + i2], pts[Math.max(0, j2 - 1) * nx + i2]);
        var n = v3Norm(v3Cross(dV, dU)), p = pts[ix], c = cols[ix];
        b.pushVert(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], 0.8 + 0.2 * Math.max(0, n[1]));
      }
    }
    for (var r = 0; r < ny - 1; r++) {
      for (var k = 0; k < nx - 1; k++) {
        var a = base + r * nx + k, d = a + nx;
        b.pushTri(a, d, a + 1); b.pushTri(d, d + 1, a + 1);
      }
    }
  };

  MeshBuilder.prototype.pushRing = function (center, axis, rMajor, rTube, color, segMajor, segTube, translucent) {
    var seg = Math.max(10, segMajor || 24), basis = orthoBasis(axis || [0, 1, 0]);
    var u = basis[0], v = basis[1], pts = [];
    for (var i = 0; i <= seg + 1; i++) {
      var ang = ((i % seg) * 2 * Math.PI) / seg, ca = Math.cos(ang) * rMajor, sa = Math.sin(ang) * rMajor;
      pts.push([center[0] + u[0] * ca + v[0] * sa, center[1] + u[1] * ca + v[1] * sa, center[2] + u[2] * ca + v[2] * sa]);
    }
    this.pushRibbon(pts, rTube || 0.042, color, 1, segTube || 5, translucent);
  };

  MeshBuilder.prototype.pushWireBox = function (hx, hy, hz, rTube, color, translucent) {
    var c = [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz], [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]];
    var e = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (var i = 0; i < e.length; i++) this.pushCylinder(c[e[i][0]], c[e[i][1]], rTube || 0.03, color, 1.0, 6, translucent);
  };

  MeshBuilder.prototype.pushQuad = function (p0, p1, p2, p3, color, ao, translucent) {
    var b = this._bucket(translucent), c = color || [0.55, 0.30, 0.90], occ = ao == null ? 0.96 : ao;
    var n = v3Norm(v3Cross(v3Sub(p1, p0), v3Sub(p3, p0)));
    b.ensure(4, 6);
    var v0 = b.pushVert(p0[0], p0[1], p0[2], n[0], n[1], n[2], c[0], c[1], c[2], occ);
    var v1 = b.pushVert(p1[0], p1[1], p1[2], n[0], n[1], n[2], c[0], c[1], c[2], occ);
    var v2 = b.pushVert(p2[0], p2[1], p2[2], n[0], n[1], n[2], c[0], c[1], c[2], occ);
    var v3 = b.pushVert(p3[0], p3[1], p3[2], n[0], n[1], n[2], c[0], c[1], c[2], occ);
    b.pushTri(v0, v1, v2); b.pushTri(v0, v2, v3);
  };

  MeshBuilder.prototype.pushOpenCylinder = function (p1, p2, r, color, ao, seg, translucent) {
    var diff = v3Sub(p2, p1), len = v3Len(diff);
    if (len < 1e-6) return;
    var cfg = QUALITY_CFG[this.quality] || QUALITY_CFG.hd;
    var nSeg = seg || cfg.cyl, basis = orthoBasis(diff);
    var u = basis[0], v = basis[1], b = this._bucket(translucent);
    var c = color || [0.35, 0.78, 0.96], occ = ao == null ? 0.94 : ao;
    b.ensure(2 * (nSeg + 1), nSeg * 6);
    var base = b.vCount;
    for (var ring = 0; ring <= 1; ring++) {
      var ctr = ring === 0 ? p1 : p2;
      for (var j = 0; j <= nSeg; j++) {
        var ang = (j * 2 * Math.PI) / nSeg, ca = Math.cos(ang), sa = Math.sin(ang);
        var nx = u[0] * ca + v[0] * sa, ny = u[1] * ca + v[1] * sa, nz = u[2] * ca + v[2] * sa;
        b.pushVert(ctr[0] + r * nx, ctr[1] + r * ny, ctr[2] + r * nz, nx, ny, nz, c[0], c[1], c[2], occ);
      }
    }
    var row = nSeg + 1;
    for (var k = 0; k < nSeg; k++) {
      var a = base + k, d = a + row;
      b.pushTri(a, d, a + 1); b.pushTri(d, d + 1, a + 1);
    }
  };

  MeshBuilder.prototype.pushParticleOcta = function (cx, cy, cz, r, color, ao, translucent) {
    var b = this._bucket(translucent), c = color || [0.95, 0.35, 0.92], occ = ao == null ? 1.0 : ao;
    b.ensure(6, 24);
    var px = b.pushVert(cx + r, cy, cz, 1, 0, 0, c[0], c[1], c[2], occ);
    var nx = b.pushVert(cx - r, cy, cz, -1, 0, 0, c[0], c[1], c[2], occ);
    var py = b.pushVert(cx, cy + r, cz, 0, 1, 0, c[0], c[1], c[2], occ);
    var ny = b.pushVert(cx, cy - r, cz, 0, -1, 0, c[0], c[1], c[2], occ);
    var pz = b.pushVert(cx, cy, cz + r, 0, 0, 1, c[0], c[1], c[2], occ);
    var nz = b.pushVert(cx, cy, cz - r, 0, 0, -1, c[0], c[1], c[2], occ);
    b.pushTri(py, pz, px); b.pushTri(py, px, nz); b.pushTri(py, nz, nx); b.pushTri(py, nx, pz);
    b.pushTri(ny, px, pz); b.pushTri(ny, nz, px); b.pushTri(ny, nx, nz); b.pushTri(ny, pz, nx);
  };

  MeshBuilder.prototype.pushLineTube = function (p1, p2, r, color, translucent) {
    var diff = v3Sub(p2, p1), len = v3Len(diff);
    if (len < 1e-6) return;
    var basis = orthoBasis(diff), u = basis[0], v = basis[1], rad = r || 0.028;
    var b = this._bucket(translucent), c = color || [0.35, 0.90, 0.85];
    b.ensure(8, 24);
    var dx = [u[0], v[0], -u[0], -v[0]], dy = [u[1], v[1], -u[1], -v[1]], dz = [u[2], v[2], -u[2], -v[2]];
    var base = b.vCount;
    for (var s = 0; s < 2; s++) {
      var pt = s === 0 ? p1 : p2;
      for (var k = 0; k < 4; k++) {
        b.pushVert(pt[0] + rad * dx[k], pt[1] + rad * dy[k], pt[2] + rad * dz[k], dx[k], dy[k], dz[k], c[0], c[1], c[2], 1.0);
      }
    }
    for (var f = 0; f < 4; f++) {
      var n = (f + 1) & 3;
      b.pushTri(base + f, base + 4 + f, base + n);
      b.pushTri(base + 4 + f, base + 4 + n, base + n);
    }
  };

  var VS_SRC = "#version 300 es\nprecision highp float;\nlayout(location=0) in vec3 aPos;\nlayout(location=1) in vec3 aNorm;\nlayout(location=2) in vec3 aCol;\nlayout(location=3) in float aAo;\nuniform mat4 uView;\nuniform mat4 uProj;\nout vec3 vPos;\nout vec3 vNorm;\nout vec3 vCol;\nout float vAo;\nvoid main() {\n  vec4 pv = uView * vec4(aPos, 1.0);\n  vPos = pv.xyz;\n  vNorm = mat3(uView) * aNorm;\n  vCol = aCol;\n  vAo = aAo;\n  gl_Position = uProj * pv;\n}";

  /* Unicorn Quantum PBR + Chromatic Fresnel Translucency + ACES Filmic Tone Mapping */
  var FS_SRC = "#version 300 es\nprecision highp float;\nin vec3 vPos;\nin vec3 vNorm;\nin vec3 vCol;\nin float vAo;\nuniform float uAlpha;\nuniform float uDepthCue;\nuniform float uGlow;\nout vec4 fragColor;\nvec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }\nvoid main() {\n  vec3 N = normalize(vNorm); if (!gl_FrontFacing) N = -N;\n  vec3 V = normalize(-vPos);\n  vec3 L1 = normalize(vec3(0.48, 0.76, 0.62));\n  vec3 L2 = normalize(vec3(-0.68, -0.25, 0.54));\n  vec3 L3 = normalize(vec3(0.05, 0.85, -0.52));\n  float d1 = max(dot(N, L1), 0.0);\n  float d2 = max(dot(N, L2), 0.0) * 0.36;\n  float d3 = max(dot(N, L3), 0.0) * 0.24;\n  float spec = pow(max(dot(N, normalize(L1 + V)), 0.0), 56.0) * 0.48;\n  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.1);\n  vec3 hemi = mix(vec3(0.08, 0.14, 0.18), vec3(0.24, 0.30, 0.36), N.y * 0.5 + 0.5);\n  vec3 rimTint = mix(vec3(0.22, 0.74, 0.86), vCol, 0.65);\n  vec3 lit = vCol * (hemi + 0.80 * d1 + d2 + d3) * vAo + vec3(0.95, 0.98, 1.0) * spec + rimTint * (fresnel * 0.36);\n  float fog = clamp((length(vPos) - 13.0) * uDepthCue, 0.0, 0.48);\n  vec3 baseCol = mix(lit, vec3(0.03, 0.06, 0.09), fog);\n  vec3 glowCol = vCol * (0.64 + 0.44 * fresnel);\n  vec3 hdr = mix(baseCol, glowCol, uGlow);\n  float alphaOut = uGlow > 0.5 ? uAlpha : (uAlpha < 0.99 ? clamp(uAlpha * (0.58 + 1.15 * fresnel), 0.10, 0.94) : 1.0);\n  fragColor = vec4(aces(hdr), alphaOut);\n}";

  function compileShader(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  }

  function Viewer(canvas, opts) {
    this.canvas = canvas;
    this.opts = opts || {};
    this.yaw = (opts && opts.yaw) || 0.55;
    this.pitch = (opts && opts.pitch) || 0.34;
    this.dist = (opts && opts.dist) || 14.0;
    this.defaultCam = { yaw: this.yaw, pitch: this.pitch, dist: this.dist };
    this.target = [0, 0, 0];
    this.wireframe = false;
    this.quality = (opts && opts.quality) || "hd";
    this.clearColor = (opts && opts.clearColor) || [0.028, 0.056, 0.084, 1.0];
    this.active = true;

    var reduceMotion = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.autoSpin = opts && typeof opts.autoSpin === "boolean" ? (opts.autoSpin && !reduceMotion) : !reduceMotion;
    this.playing = opts && typeof opts.playing === "boolean" ? (opts.playing && !reduceMotion) : !reduceMotion;
    this.simTime = 0;
    this.simSpeed = (opts && Number(opts.simSpeed)) || 1.0;

    this.onPick = opts && opts.onPick ? opts.onPick : null;
    this.onStats = opts && opts.onStats ? opts.onStats : null;
    this.onSimTick = opts && opts.onSimTick ? opts.onSimTick : null;

    this.mesh = null;
    this.pickItems = [];
    this.stats = { mode: "init", triangles: 0, drawCalls: 0, picks: 0, buildMs: 0, quality: this.quality };
    this._lastStatsKey = "";
    this._simAccum = 0;
    this._dragging = false;
    this._lastPtr = [0, 0];
    this._lastTs = 0;
    this._raf = 0;
    this._pool = new MeshBuilder(this.quality);

    this._initContext();
    this._bindEvents();
    this.startLoop();
  }

  Viewer.prototype.acquireBuilder = function () {
    this._pool.reset(this.quality);
    return this._pool;
  };

  Viewer.prototype.setQuality = function (q) {
    this.quality = QUALITY_CFG[q] ? q : "hd";
    this.stats.quality = this.quality;
    this._pool.quality = this.quality;
  };

  Viewer.prototype._initContext = function () {
    var gl = null;
    try { gl = this.canvas.getContext("webgl2", { antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (_e) {}
    if (gl) {
      try {
        var vs = compileShader(gl, gl.VERTEX_SHADER, VS_SRC), fs = compileShader(gl, gl.FRAGMENT_SHADER, FS_SRC);
        var prog = gl.createProgram();
        gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
        gl.deleteShader(vs); gl.deleteShader(fs);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
        this.gl = gl; this.program = prog;
        this.uView = gl.getUniformLocation(prog, "uView");
        this.uProj = gl.getUniformLocation(prog, "uProj");
        this.uAlpha = gl.getUniformLocation(prog, "uAlpha");
        this.uDepthCue = gl.getUniformLocation(prog, "uDepthCue");
        this.uGlow = gl.getUniformLocation(prog, "uGlow");
        this.vaoOpaque = this._makeVao(gl);
        this.vaoAlpha = this._makeVao(gl);
        this.vaoGlow = this._makeVao(gl);
        this.stats.mode = "WebGL2 Hardware";
        return;
      } catch (_err) { this.gl = null; }
    }
    this.ctx2d = this.canvas.getContext("2d");
    this.stats.mode = "2D Projected Fallback";
  };

  Viewer.prototype._makeVao = function (gl) {
    var vao = gl.createVertexArray(), vbo = gl.createBuffer(), ibo = gl.createBuffer(), stride = 40;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 24);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, stride, 36);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bindVertexArray(null);
    return { vao: vao, vbo: vbo, ibo: ibo, vCap: 0, iCap: 0, count: 0 };
  };

  Viewer.prototype._uploadBucket = function (gpuObj, bucket, isDynamic) {
    var gl = this.gl;
    if (!gl) return;
    var vFloats = bucket.vCount * 10, iCount = bucket.iCount;
    var usage = isDynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW;
    gl.bindVertexArray(gpuObj.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gpuObj.vbo);
    if (vFloats > gpuObj.vCap) {
      gpuObj.vCap = Math.max(vFloats, Math.ceil(vFloats * 1.25));
      gl.bufferData(gl.ARRAY_BUFFER, gpuObj.vCap * 4, usage);
    }
    if (vFloats > 0) gl.bufferSubData(gl.ARRAY_BUFFER, 0, bucket.verts.subarray(0, vFloats));

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gpuObj.ibo);
    if (iCount > gpuObj.iCap) {
      gpuObj.iCap = Math.max(iCount, Math.ceil(iCount * 1.25));
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, gpuObj.iCap * 4, usage);
    }
    if (iCount > 0) gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, bucket.idx.subarray(0, iCount));
    gl.bindVertexArray(null);
    gpuObj.count = iCount;
  };

  Viewer.prototype._applyMesh = function (builder, isDynamic, buildMs) {
    this.mesh = builder;
    this.pickItems = builder.pickItems || [];
    this.stats.triangles = Math.floor((builder.opaque.iCount + builder.alpha.iCount + builder.glow.iCount) / 3);
    this.stats.picks = this.pickItems.length;
    if (typeof buildMs === "number") this.stats.buildMs = Math.round(buildMs * 100) / 100;
    if (this.gl) {
      this._uploadBucket(this.vaoOpaque, builder.opaque, isDynamic);
      this._uploadBucket(this.vaoAlpha, builder.alpha, isDynamic);
      this._uploadBucket(this.vaoGlow, builder.glow, isDynamic);
    }
  };

  Viewer.prototype.setMesh = function (builder, cameraHint, buildMs) {
    if (cameraHint) {
      if (cameraHint.target) this.target = cameraHint.target.slice();
      if (cameraHint.dist) { this.dist = cameraHint.dist; this.defaultCam.dist = cameraHint.dist; }
      if (typeof cameraHint.yaw === "number") { this.yaw = cameraHint.yaw; this.defaultCam.yaw = cameraHint.yaw; }
      if (typeof cameraHint.pitch === "number") { this.pitch = cameraHint.pitch; this.defaultCam.pitch = cameraHint.pitch; }
    }
    this._applyMesh(builder, false, buildMs);
    this.renderOnce();
  };

  Viewer.prototype.updateMesh = function (builder, buildMs) {
    this._applyMesh(builder, true, buildMs);
    this.renderOnce();
  };

  Viewer.prototype.resetCamera = function () {
    this.yaw = this.defaultCam.yaw; this.pitch = this.defaultCam.pitch; this.dist = this.defaultCam.dist;
    this.renderOnce();
  };
  Viewer.prototype.setAutoSpin = function (flag) { this.autoSpin = Boolean(flag); };
  Viewer.prototype.setPlaying = function (flag) { this.playing = Boolean(flag); };
  Viewer.prototype.setSimSpeed = function (speed) { this.simSpeed = Math.max(0.1, Number(speed) || 1.0); };
  Viewer.prototype.resetSimTime = function () { this.simTime = 0; };
  Viewer.prototype.setActive = function (flag) { this.active = Boolean(flag); };
  Viewer.prototype.setWireframe = function (flag) { this.wireframe = Boolean(flag); this.renderOnce(); };
  Viewer.prototype.getStats = function () { return Object.assign({}, this.stats); };

  Viewer.prototype._resize = function () {
    var cap = (QUALITY_CFG[this.quality] || QUALITY_CFG.hd).dpr;
    var dpr = Math.min(root.devicePixelRatio || 1, cap);
    var rect = this.canvas.getBoundingClientRect();
    var w = Math.max(300, Math.round((rect.width || this.canvas.clientWidth || 680) * dpr));
    var h = Math.max(220, Math.round((rect.height || this.canvas.clientHeight || 480) * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    return [w, h];
  };

  Viewer.prototype._projectPoint = function (pt, view, proj, w, h) {
    var vx = view[0] * pt[0] + view[4] * pt[1] + view[8] * pt[2] + view[12];
    var vy = view[1] * pt[0] + view[5] * pt[1] + view[9] * pt[2] + view[13];
    var vz = view[2] * pt[0] + view[6] * pt[1] + view[10] * pt[2] + view[14];
    var cw = proj[3] * vx + proj[7] * vy + proj[11] * vz + proj[15];
    if (cw <= 1e-4) return null;
    var cx = (proj[0] * vx + proj[4] * vy + proj[8] * vz + proj[12]) / cw;
    var cy = (proj[1] * vx + proj[5] * vy + proj[9] * vz + proj[13]) / cw;
    var cz = (proj[2] * vx + proj[6] * vy + proj[10] * vz + proj[14]) / cw;
    return { sx: (cx * 0.5 + 0.5) * w, sy: (0.5 - cy * 0.5) * h, depth: cz, viewZ: vz };
  };

  Viewer.prototype._pickAt = function (clientX, clientY) {
    if (!this.pickItems.length) return null;
    var rect = this.canvas.getBoundingClientRect();
    var dpr = this.canvas.width / Math.max(rect.width, 1);
    var px = (clientX - rect.left) * dpr, py = (clientY - rect.top) * dpr;
    var view = mat4Orbit(this.yaw, this.pitch, this.dist, this.target);
    var proj = mat4Perspective(0.76, this.canvas.width / Math.max(this.canvas.height, 1), 0.2, 220.0);
    var best = null, bestScore = 24 * dpr;
    for (var i = 0; i < this.pickItems.length; i++) {
      var p2 = this._projectPoint(this.pickItems[i].pos, view, proj, this.canvas.width, this.canvas.height);
      if (!p2 || p2.depth < -1 || p2.depth > 1) continue;
      var d = Math.hypot(p2.sx - px, p2.sy - py);
      if (d < bestScore) { bestScore = d; best = this.pickItems[i]; }
    }
    return best;
  };

  Viewer.prototype._bindEvents = function () {
    var self = this, downPt = [0, 0];
    this.canvas.addEventListener("pointerdown", function (ev) {
      self._dragging = true; self._lastPtr = [ev.clientX, ev.clientY]; downPt = [ev.clientX, ev.clientY];
      try { self.canvas.setPointerCapture(ev.pointerId); } catch (_e) {}
    });
    this.canvas.addEventListener("pointermove", function (ev) {
      if (self._dragging) {
        self.yaw += (ev.clientX - self._lastPtr[0]) * 0.009;
        self.pitch = Math.max(-1.42, Math.min(1.42, self.pitch + (ev.clientY - self._lastPtr[1]) * 0.009));
        self._lastPtr = [ev.clientX, ev.clientY];
        self.renderOnce();
      } else if (self.onPick) {
        var hit = self._pickAt(ev.clientX, ev.clientY);
        if (hit) self.onPick(hit, false);
      }
    });
    this.canvas.addEventListener("pointerup", function (ev) {
      self._dragging = false;
      if (Math.hypot(ev.clientX - downPt[0], ev.clientY - downPt[1]) < 5 && self.onPick) {
        var hit = self._pickAt(ev.clientX, ev.clientY);
        if (hit) self.onPick(hit, true);
      }
    });
    this.canvas.addEventListener("pointercancel", function () { self._dragging = false; });
    this.canvas.addEventListener("wheel", function (ev) {
      ev.preventDefault();
      self.dist = Math.max(2.6, Math.min(110.0, self.dist * (ev.deltaY > 0 ? 1.09 : 0.91)));
      self.renderOnce();
    }, { passive: false });
  };

  Viewer.prototype.renderOnce = function () {
    var dims = this._resize(), w = dims[0], h = dims[1];
    var view = mat4Orbit(this.yaw, this.pitch, this.dist, this.target);
    var proj = mat4Perspective(0.76, w / Math.max(h, 1), 0.2, 220.0);
    if (this.gl) this._renderWebGL2(w, h, view, proj);
    else if (this.ctx2d) this._renderFallback2D(w, h, view, proj);
    if (this.onStats) {
      var statsKey = this.stats.mode + ":" + this.stats.triangles + ":" + this.stats.quality;
      if (statsKey !== this._lastStatsKey) {
        this._lastStatsKey = statsKey;
        this.onStats(this.getStats());
      }
    }
  };

  Viewer.prototype._renderWebGL2 = function (w, h, view, proj) {
    var gl = this.gl;
    gl.viewport(0, 0, w, h);
    gl.clearColor(this.clearColor[0], this.clearColor[1], this.clearColor[2], this.clearColor[3] == null ? 1.0 : this.clearColor[3]);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.uView, false, view);
    gl.uniformMatrix4fv(this.uProj, false, proj);
    gl.uniform1f(this.uDepthCue, Math.min(0.030, 0.32 / Math.max(this.dist, 4.0)));
    var draws = 0, mode = this.wireframe ? gl.LINES : gl.TRIANGLES;

    if (this.vaoOpaque.count > 0) {
      gl.disable(gl.BLEND); gl.depthMask(true);
      gl.uniform1f(this.uGlow, 0.0); gl.uniform1f(this.uAlpha, 1.0);
      gl.bindVertexArray(this.vaoOpaque.vao);
      gl.drawElements(mode, this.vaoOpaque.count, gl.UNSIGNED_INT, 0);
      draws++;
    }
    if (this.vaoAlpha.count > 0) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.uniform1f(this.uGlow, 0.0); gl.uniform1f(this.uAlpha, 0.44);
      gl.bindVertexArray(this.vaoAlpha.vao);
      gl.drawElements(mode, this.vaoAlpha.count, gl.UNSIGNED_INT, 0);
      gl.depthMask(true); gl.disable(gl.BLEND); draws++;
    }
    if (this.vaoGlow.count > 0) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
      gl.uniform1f(this.uGlow, 1.0); gl.uniform1f(this.uAlpha, 0.36);
      gl.bindVertexArray(this.vaoGlow.vao);
      gl.drawElements(mode, this.vaoGlow.count, gl.UNSIGNED_INT, 0);
      gl.depthMask(true); gl.disable(gl.BLEND); draws++;
    }
    gl.bindVertexArray(null);
    this.stats.drawCalls = draws;
  };

  Viewer.prototype._renderFallback2D = function (w, h, view, proj) {
    var ctx = this.ctx2d;
    var grad = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    if (this.clearColor[0] < 0.02) {
      grad.addColorStop(0, "#0b1128"); grad.addColorStop(1, "#040714");
    } else {
      grad.addColorStop(0, "#0b1a24"); grad.addColorStop(1, "#050a10");
    }
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    if (!this.mesh) { this.stats.drawCalls = 1; return; }

    var tris = [];
    var buckets = [
      { data: this.mesh.opaque, alpha: 1.0, glow: false },
      { data: this.mesh.alpha, alpha: 0.42, glow: false },
      { data: this.mesh.glow, alpha: 0.72, glow: true }
    ];
    for (var b = 0; b < buckets.length; b++) {
      var v = buckets[b].data.verts, ix = buckets[b].data.idx, iLen = buckets[b].data.iCount;
      var al = buckets[b].alpha, isGlow = buckets[b].glow, step = iLen > 16000 ? 6 : 3;
      for (var t = 0; t < iLen; t += step) {
        var i0 = ix[t] * 10, i1 = ix[t + 1] * 10, i2 = ix[t + 2] * 10;
        var p0 = this._projectPoint([v[i0], v[i0 + 1], v[i0 + 2]], view, proj, w, h);
        var p1 = this._projectPoint([v[i1], v[i1 + 1], v[i1 + 2]], view, proj, w, h);
        var p2 = this._projectPoint([v[i2], v[i2 + 1], v[i2 + 2]], view, proj, w, h);
        if (!p0 || !p1 || !p2) continue;
        var nvx = view[0] * v[i0 + 3] + view[4] * v[i0 + 4] + view[8] * v[i0 + 5];
        var nvy = view[1] * v[i0 + 3] + view[5] * v[i0 + 4] + view[9] * v[i0 + 5];
        var nvz = view[2] * v[i0 + 3] + view[6] * v[i0 + 4] + view[10] * v[i0 + 5];
        var lum = isGlow ? 1.05 : Math.max(0.22, Math.abs(nvx * 0.45 + nvy * 0.72 + nvz * 0.55));
        var cr = Math.min(255, Math.round(((v[i0 + 6] + v[i1 + 6] + v[i2 + 6]) / 3) * 255 * lum));
        var cg = Math.min(255, Math.round(((v[i0 + 7] + v[i1 + 7] + v[i2 + 7]) / 3) * 255 * lum));
        var cb = Math.min(255, Math.round(((v[i0 + 8] + v[i1 + 8] + v[i2 + 8]) / 3) * 255 * lum));
        tris.push({ z: (p0.viewZ + p1.viewZ + p2.viewZ) / 3, p0: p0, p1: p1, p2: p2, glow: isGlow, fill: "rgba(" + cr + "," + cg + "," + cb + "," + al + ")" });
      }
    }
    tris.sort(function (a, b) { return a.z - b.z; });
    for (var k = 0; k < tris.length; k++) {
      var tr = tris[k];
      ctx.globalCompositeOperation = tr.glow ? "lighter" : "source-over";
      ctx.beginPath(); ctx.moveTo(tr.p0.sx, tr.p0.sy); ctx.lineTo(tr.p1.sx, tr.p1.sy); ctx.lineTo(tr.p2.sx, tr.p2.sy); ctx.closePath();
      ctx.fillStyle = tr.fill; ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    this.stats.drawCalls = tris.length ? 1 : 0;
  };

  Viewer.prototype.startLoop = function () {
    var self = this;
    function tick(ts) {
      if (!self._lastTs) self._lastTs = ts;
      var dt = Math.min(0.05, Math.max(0, (ts - self._lastTs) / 1000));
      self._lastTs = ts;
      if (!self.active) {
        self._raf = root.requestAnimationFrame(tick);
        return;
      }
      var dirty = false;
      if (self.autoSpin && !self._dragging) { self.yaw += dt * 0.34; dirty = true; }
      var didSim = false;
      if (self.playing && self.onSimTick) {
        self.simTime += dt * self.simSpeed;
        self._simAccum += dt;
        if (self._simAccum >= 0.032) { self._simAccum = 0; self.onSimTick(self.simTime, dt); didSim = true; }
      }
      if (dirty && !didSim) self.renderOnce();
      self._raf = root.requestAnimationFrame(tick);
    }
    this._raf = root.requestAnimationFrame(tick);
  };

  Viewer.prototype.destroy = function () { if (this._raf) root.cancelAnimationFrame(this._raf); };

  root.AqlMol3D = { Viewer: Viewer, MeshBuilder: MeshBuilder, elementColor: elementColor, elementRadius: elementRadius };
})(typeof window !== "undefined" ? window : globalThis);
