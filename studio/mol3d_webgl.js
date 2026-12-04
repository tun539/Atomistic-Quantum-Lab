/* Atomistic Quantum Lab — Hardware-Accelerated WebGL2 Z-Buffered 3D Engine (AqlMol3D)
 * Supports #version 300 es Phong + rim lighting, cavity AO, depth cueing, translucent surface pass,
 * MeshBuilder (sphere, cylinder, cone, arrow, Catmull-Rom ribbon, 2D heightfield surface grid),
 * 2D software Z-sorted canvas fallback, orbit/zoom/auto-spin, and projected atom picking.
 */
(function (root) {
  "use strict";

  var CPK_COLORS = {
    H: [0.92, 0.94, 0.96],
    C: [0.36, 0.42, 0.44],
    N: [0.16, 0.36, 0.72],
    O: [0.78, 0.23, 0.17],
    S: [0.85, 0.72, 0.22],
    P: [0.88, 0.48, 0.14],
    FE: [0.82, 0.38, 0.15],
    CU: [0.78, 0.46, 0.24],
    PT: [0.68, 0.74, 0.80],
    LI: [0.58, 0.45, 0.82],
    DEFAULT: [0.22, 0.56, 0.48]
  };

  var RADII = {
    H: 0.32,
    C: 0.46,
    N: 0.45,
    O: 0.44,
    S: 0.54,
    FE: 0.68,
    CU: 0.64,
    PT: 0.68,
    LI: 0.52,
    DEFAULT: 0.48
  };

  function elementColor(el, okabe) {
    var key = String(el || "C").trim().toUpperCase();
    if (okabe) {
      if (key === "N") return [0.0, 0.45, 0.70];
      if (key === "O" || key === "FE") return [0.84, 0.37, 0.0];
      if (key === "S") return [0.90, 0.62, 0.0];
      if (key === "C") return [0.32, 0.38, 0.40];
      if (key === "CU" || key === "PT") return [0.34, 0.71, 0.91];
    }
    return CPK_COLORS[key] || CPK_COLORS.DEFAULT;
  }

  function elementRadius(el) {
    var key = String(el || "C").trim().toUpperCase();
    return RADII[key] || RADII.DEFAULT;
  }

  function v3Sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function v3Add(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }
  function v3Scale(a, s) {
    return [a[0] * s, a[1] * s, a[2] * s];
  }
  function v3Dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  function v3Cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }
  function v3Len(a) {
    return Math.hypot(a[0], a[1], a[2]);
  }
  function v3Norm(a) {
    var l = v3Len(a);
    return l > 1e-8 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0];
  }

  function orthoBasis(axis) {
    var w = v3Norm(axis);
    var ref = Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    var u = v3Norm(v3Cross(ref, w));
    var v = v3Cross(w, u);
    return [u, v, w];
  }

  function mat4Identity() {
    return new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1
    ]);
  }

  function mat4Mul(a, b) {
    var out = new Float32Array(16);
    for (var c = 0; c < 4; c++) {
      for (var r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function mat4Perspective(fovRad, aspect, near, far) {
    var f = 1.0 / Math.tan(fovRad * 0.5);
    var nf = 1.0 / (near - far);
    var out = new Float32Array(16);
    out[0] = f / Math.max(aspect, 0.1);
    out[5] = f;
    out[10] = (far + near) * nf;
    out[11] = -1;
    out[14] = 2 * far * near * nf;
    return out;
  }

  function mat4Orbit(yaw, pitch, dist, target) {
    var cy = Math.cos(yaw);
    var sy = Math.sin(yaw);
    var cp = Math.cos(pitch);
    var sp = Math.sin(pitch);

    // Rotation Rx(pitch) * Ry(yaw) applied to view vector
    var rx = [cy, 0, -sy];
    var ry = [sy * sp, cp, cy * sp];
    var rz = [sy * cp, -sp, cy * cp];

    var tx = target[0];
    var ty = target[1];
    var tz = target[2];

    var m = new Float32Array(16);
    m[0] = rx[0]; m[4] = rx[1]; m[8] = rx[2];  m[12] = -(rx[0] * tx + rx[1] * ty + rx[2] * tz);
    m[1] = ry[0]; m[5] = ry[1]; m[9] = ry[2];  m[13] = -(ry[0] * tx + ry[1] * ty + ry[2] * tz);
    m[2] = rz[0]; m[6] = rz[1]; m[10] = rz[2]; m[14] = -(rz[0] * tx + rz[1] * ty + rz[2] * tz) - dist;
    m[15] = 1;
    return m;
  }

  /* MeshBuilder collects opaque and translucent triangle meshes cleanly.
   * Interleaved float layout per vertex (10 floats):
   *   px, py, pz, nx, ny, nz, r, g, b, ao
   */
  function MeshBuilder() {
    this.opaque = { verts: [], idx: [] };
    this.alpha = { verts: [], idx: [] };
    this.glow = { verts: [], idx: [] };
    this.pickItems = [];
  }

  MeshBuilder.prototype._bucket = function (translucent) {
    if (translucent === "glow") return this.glow;
    return translucent ? this.alpha : this.opaque;
  };

  MeshBuilder.prototype._addVertex = function (bucket, p, n, c, ao) {
    var vIdx = bucket.verts.length / 10;
    bucket.verts.push(
      p[0], p[1], p[2],
      n[0], n[1], n[2],
      c[0], c[1], c[2],
      ao == null ? 1.0 : ao
    );
    return vIdx;
  };

  MeshBuilder.prototype.addPick = function (pos, label, meta) {
    this.pickItems.push({ pos: pos.slice(), label: label, meta: meta || "" });
  };

  MeshBuilder.prototype.pushSphere = function (cx, cy, cz, r, color, ao, latSeg, lonSeg, translucent) {
    var b = this._bucket(Boolean(translucent));
    var lat = latSeg || 12;
    var lon = lonSeg || 16;
    var base = b.verts.length / 10;
    var c = color || [0.4, 0.7, 0.6];
    var occ = ao == null ? 1.0 : ao;

    for (var i = 0; i <= lat; i++) {
      var theta = (i * Math.PI) / lat;
      var st = Math.sin(theta);
      var ct = Math.cos(theta);
      for (var j = 0; j <= lon; j++) {
        var phi = (j * 2 * Math.PI) / lon;
        var nx = st * Math.cos(phi);
        var ny = ct;
        var nz = st * Math.sin(phi);
        b.verts.push(
          cx + r * nx,
          cy + r * ny,
          cz + r * nz,
          nx, ny, nz,
          c[0], c[1], c[2],
          occ
        );
      }
    }

    var row = lon + 1;
    for (var i2 = 0; i2 < lat; i2++) {
      for (var j2 = 0; j2 < lon; j2++) {
        var a = base + i2 * row + j2;
        var b1 = a + row;
        b.idx.push(a, b1, a + 1);
        b.idx.push(b1, b1 + 1, a + 1);
      }
    }
  };

  MeshBuilder.prototype.pushCylinder = function (p1, p2, r, color, ao, seg, translucent) {
    var diff = v3Sub(p2, p1);
    var len = v3Len(diff);
    if (len < 1e-6) return;
    var b = this._bucket(Boolean(translucent));
    var nSeg = seg || 10;
    var basis = orthoBasis(diff);
    var u = basis[0];
    var v = basis[1];
    var w = basis[2];
    var c = color || [0.72, 0.78, 0.76];
    var occ = ao == null ? 0.94 : ao;
    var base = b.verts.length / 10;

    for (var ring = 0; ring <= 1; ring++) {
      var center = ring === 0 ? p1 : p2;
      for (var j = 0; j <= nSeg; j++) {
        var ang = (j * 2 * Math.PI) / nSeg;
        var ca = Math.cos(ang);
        var sa = Math.sin(ang);
        var nx = u[0] * ca + v[0] * sa;
        var ny = u[1] * ca + v[1] * sa;
        var nz = u[2] * ca + v[2] * sa;
        b.verts.push(
          center[0] + r * nx,
          center[1] + r * ny,
          center[2] + r * nz,
          nx, ny, nz,
          c[0], c[1], c[2],
          occ
        );
      }
    }

    var row = nSeg + 1;
    for (var k = 0; k < nSeg; k++) {
      var a = base + k;
      var d = a + row;
      b.idx.push(a, d, a + 1);
      b.idx.push(d, d + 1, a + 1);
    }

    // Cap ends
    var cap0 = this._addVertex(b, p1, v3Scale(w, -1), c, occ * 0.85);
    var cap1 = this._addVertex(b, p2, w, c, occ * 0.95);
    for (var k2 = 0; k2 < nSeg; k2++) {
      b.idx.push(cap0, base + k2 + 1, base + k2);
      b.idx.push(cap1, base + row + k2, base + row + k2 + 1);
    }
  };

  MeshBuilder.prototype.pushCone = function (basePos, tipPos, r, color, ao, seg, translucent) {
    var diff = v3Sub(tipPos, basePos);
    var len = v3Len(diff);
    if (len < 1e-6) return;
    var b = this._bucket(Boolean(translucent));
    var nSeg = seg || 12;
    var basis = orthoBasis(diff);
    var u = basis[0];
    var v = basis[1];
    var w = basis[2];
    var c = color || [0.95, 0.65, 0.25];
    var occ = ao == null ? 0.98 : ao;

    var slope = r / len;
    var centerBaseIdx = this._addVertex(b, basePos, v3Scale(w, -1), c, occ * 0.8);
    var ringStart = b.verts.length / 10;

    for (var j = 0; j <= nSeg; j++) {
      var ang = (j * 2 * Math.PI) / nSeg;
      var ca = Math.cos(ang);
      var sa = Math.sin(ang);
      var rx = u[0] * ca + v[0] * sa;
      var ry = u[1] * ca + v[1] * sa;
      var rz = u[2] * ca + v[2] * sa;
      var n = v3Norm([rx + slope * w[0], ry + slope * w[1], rz + slope * w[2]]);
      b.verts.push(
        basePos[0] + r * rx,
        basePos[1] + r * ry,
        basePos[2] + r * rz,
        n[0], n[1], n[2],
        c[0], c[1], c[2],
        occ
      );
    }
    var tipIdx = this._addVertex(b, tipPos, w, c, 1.0);

    for (var k = 0; k < nSeg; k++) {
      b.idx.push(ringStart + k, ringStart + k + 1, tipIdx);
      b.idx.push(centerBaseIdx, ringStart + k + 1, ringStart + k);
    }
  };

  MeshBuilder.prototype.pushArrow = function (origin, vec, scale, color, rShaft) {
    var s = scale == null ? 1.0 : scale;
    var full = [vec[0] * s, vec[1] * s, vec[2] * s];
    var len = v3Len(full);
    if (len < 1e-5) return;
    var dir = v3Scale(full, 1 / len);
    var headLen = Math.min(len * 0.36, 0.55);
    var shaftLen = Math.max(0.05, len - headLen);
    var shaftEnd = v3Add(origin, v3Scale(dir, shaftLen));
    var tip = v3Add(origin, full);
    var r = rShaft || 0.08;
    this.pushCylinder(origin, shaftEnd, r, color, 0.96, 8);
    this.pushCone(shaftEnd, tip, r * 2.25, color, 1.0, 10);
  };

  /* Catmull-Rom smooth helical ribbon extrusion with parallel transport frames */
  MeshBuilder.prototype.pushRibbon = function (points, radius, colorFn, samplesPerSeg, radialSeg, translucent) {
    if (!points || points.length < 2) return;
    var steps = samplesPerSeg || 4;
    var nRad = radialSeg || 8;
    var rad = radius || 0.28;

    // Interpolate Catmull-Rom spline
    var spline = [];
    var splineT = [];
    for (var i = 0; i < points.length - 1; i++) {
      var p0 = points[Math.max(0, i - 1)];
      var p1 = points[i];
      var p2 = points[i + 1];
      var p3 = points[Math.min(points.length - 1, i + 2)];
      for (var k = 0; k < steps; k++) {
        var t = k / steps;
        var t2 = t * t;
        var t3 = t2 * t;
        var pt = [0, 0, 0];
        for (var a = 0; a < 3; a++) {
          pt[a] = 0.5 * (
            2 * p1[a] +
            (-p0[a] + p2[a]) * t +
            (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 +
            (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3
          );
        }
        spline.push(pt);
        splineT.push((i + t) / (points.length - 1));
      }
    }
    spline.push(points[points.length - 1]);
    splineT.push(1.0);

    var b = this._bucket(translucent);
    var base = b.verts.length / 10;
    var prevTan = v3Norm(v3Sub(spline[1], spline[0]));
    var ref = Math.abs(prevTan[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
    var normal = v3Norm(v3Cross(ref, prevTan));
    var binormal = v3Cross(prevTan, normal);

    for (var s = 0; s < spline.length; s++) {
      var p = spline[s];
      var tan = s < spline.length - 1
        ? v3Norm(v3Sub(spline[s + 1], p))
        : prevTan;

      // Parallel transport update to avoid ribbon twist
      var axis = v3Cross(prevTan, tan);
      var axisLen = v3Len(axis);
      if (axisLen > 1e-6) {
        var dot = Math.max(-1, Math.min(1, v3Dot(prevTan, tan)));
        var ang = Math.acos(dot);
        var kVec = v3Scale(axis, 1 / axisLen);
        var cosA = Math.cos(ang);
        var sinA = Math.sin(ang);
        normal = v3Add(
          v3Add(v3Scale(normal, cosA), v3Scale(v3Cross(kVec, normal), sinA)),
          v3Scale(kVec, v3Dot(kVec, normal) * (1 - cosA))
        );
        normal = v3Norm(v3Sub(normal, v3Scale(tan, v3Dot(normal, tan))));
        binormal = v3Cross(tan, normal);
      }
      prevTan = tan;

      var col = typeof colorFn === "function"
        ? colorFn(splineT[s], s, p)
        : (colorFn || [0.24, 0.62, 0.56]);

      // Elliptical cross-section gives clean protein ribbon ribbon-like flatness
      for (var j = 0; j <= nRad; j++) {
        var phi = (j * 2 * Math.PI) / nRad;
        var cp = Math.cos(phi);
        var sp = Math.sin(phi);
        var rx = normal[0] * cp * 1.45 + binormal[0] * sp * 0.55;
        var ry = normal[1] * cp * 1.45 + binormal[1] * sp * 0.55;
        var rz = normal[2] * cp * 1.45 + binormal[2] * sp * 0.55;
        var nVec = v3Norm([
          normal[0] * cp * 0.55 + binormal[0] * sp * 1.45,
          normal[1] * cp * 0.55 + binormal[1] * sp * 1.45,
          normal[2] * cp * 0.55 + binormal[2] * sp * 1.45
        ]);
        b.verts.push(
          p[0] + rad * rx,
          p[1] + rad * ry,
          p[2] + rad * rz,
          nVec[0], nVec[1], nVec[2],
          col[0], col[1], col[2],
          0.95
        );
      }
    }

    var row = nRad + 1;
    for (var r2 = 0; r2 < spline.length - 1; r2++) {
      for (var c2 = 0; c2 < nRad; c2++) {
        var i0 = base + r2 * row + c2;
        var i1 = i0 + row;
        b.idx.push(i0, i1, i0 + 1);
        b.idx.push(i1, i1 + 1, i0 + 1);
      }
    }
  };

  /* 2D Heightfield / Contour Surface Grid for 3D Muller-Brown & Conical Intersection PES */
  MeshBuilder.prototype.pushSurfaceGrid = function (nx, ny, sampleFn, colorFn, translucent) {
    if (nx < 2 || ny < 2) return;
    var b = this._bucket(Boolean(translucent));
    var pts = new Array(nx * ny);
    var cols = new Array(nx * ny);
    for (var j = 0; j < ny; j++) {
      var v = j / (ny - 1);
      for (var i = 0; i < nx; i++) {
        var u = i / (nx - 1);
        var pt = sampleFn(u, v, i, j);
        pts[j * nx + i] = pt;
        cols[j * nx + i] = colorFn ? colorFn(u, v, pt) : [0.22, 0.58, 0.72];
      }
    }

    var base = b.verts.length / 10;
    for (var j2 = 0; j2 < ny; j2++) {
      for (var i2 = 0; i2 < nx; i2++) {
        var idx = j2 * nx + i2;
        var pL = pts[j2 * nx + Math.max(0, i2 - 1)];
        var pR = pts[j2 * nx + Math.min(nx - 1, i2 + 1)];
        var pD = pts[Math.max(0, j2 - 1) * nx + i2];
        var pU = pts[Math.min(ny - 1, j2 + 1) * nx + i2];
        var dU = v3Sub(pR, pL);
        var dV = v3Sub(pU, pD);
        var n = v3Norm(v3Cross(dV, dU));
        var p = pts[idx];
        var c = cols[idx];
        var ao = 0.78 + 0.22 * Math.max(0, n[1]);
        b.verts.push(
          p[0], p[1], p[2],
          n[0], n[1], n[2],
          c[0], c[1], c[2],
          ao
        );
      }
    }

    for (var r = 0; r < ny - 1; r++) {
      for (var k = 0; k < nx - 1; k++) {
        var a = base + r * nx + k;
        var d = a + nx;
        b.idx.push(a, d, a + 1);
        b.idx.push(d, d + 1, a + 1);
      }
    }
  };

  MeshBuilder.prototype.pushRing = function (center, axis, rMajor, rTube, color, segMajor, segTube, translucent) {
    var seg = Math.max(8, segMajor || 28);
    var basis = orthoBasis(axis || [0, 1, 0]);
    var u = basis[0];
    var v = basis[1];
    var pts = [];
    for (var i = 0; i <= seg + 1; i++) {
      var ang = (i % seg) * 2 * Math.PI / seg;
      var ca = Math.cos(ang) * rMajor;
      var sa = Math.sin(ang) * rMajor;
      pts.push([
        center[0] + u[0] * ca + v[0] * sa,
        center[1] + u[1] * ca + v[1] * sa,
        center[2] + u[2] * ca + v[2] * sa
      ]);
    }
    this.pushRibbon(pts, rTube || 0.045, color, 1, segTube || 5, translucent);
  };

  MeshBuilder.prototype.pushWireBox = function (hx, hy, hz, rTube, color, translucent) {
    var c = [
      [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
      [-hx, -hy, hz],  [hx, -hy, hz],  [hx, hy, hz],  [-hx, hy, hz]
    ];
    var edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7]
    ];
    for (var i = 0; i < edges.length; i++) {
      this.pushCylinder(c[edges[i][0]], c[edges[i][1]], rTube || 0.032, color, 1.0, 6, translucent);
    }
  };

  var VS_SRC = [
    "#version 300 es",
    "precision highp float;",
    "layout(location=0) in vec3 aPos;",
    "layout(location=1) in vec3 aNorm;",
    "layout(location=2) in vec3 aCol;",
    "layout(location=3) in float aAo;",
    "uniform mat4 uView;",
    "uniform mat4 uProj;",
    "out vec3 vPosView;",
    "out vec3 vNormView;",
    "out vec3 vCol;",
    "out float vAo;",
    "void main() {",
    "  vec4 pv = uView * vec4(aPos, 1.0);",
    "  vPosView = pv.xyz;",
    "  vNormView = mat3(uView) * aNorm;",
    "  vCol = aCol;",
    "  vAo = aAo;",
    "  gl_Position = uProj * pv;",
    "}"
  ].join("\n");

  var FS_SRC = [
    "#version 300 es",
    "precision highp float;",
    "in vec3 vPosView;",
    "in vec3 vNormView;",
    "in vec3 vCol;",
    "in float vAo;",
    "uniform float uAlpha;",
    "uniform float uDepthCue;",
    "uniform float uGlow;",
    "out vec4 fragColor;",
    "void main() {",
    "  vec3 N = normalize(vNormView);",
    "  if (!gl_FrontFacing) N = -N;",
    "  vec3 V = normalize(-vPosView);",
    "  vec3 L1 = normalize(vec3(0.45, 0.72, 0.65));",
    "  vec3 L2 = normalize(vec3(-0.65, -0.30, 0.52));",
    "  float diff1 = max(dot(N, L1), 0.0);",
    "  float diff2 = max(dot(N, L2), 0.0) * 0.34;",
    "  vec3 H1 = normalize(L1 + V);",
    "  float spec = pow(max(dot(N, H1), 0.0), 42.0) * 0.42;",
    "  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4) * 0.24;",
    "  vec3 lit = vCol * (0.28 + 0.66 * diff1 + diff2) * vAo + vec3(0.92, 0.96, 1.0) * spec + vec3(0.32, 0.68, 0.78) * rim;",
    "  float dist = length(vPosView);",
    "  float fog = clamp((dist - 12.0) * uDepthCue, 0.0, 0.52);",
    "  vec3 bgTint = vec3(0.045, 0.115, 0.105);",
    "  vec3 baseCol = mix(lit, bgTint, fog);",
    "  vec3 glowCol = vCol * (0.72 + 0.62 * pow(1.0 - max(dot(N, V), 0.0), 1.6));",
    "  vec3 col = mix(baseCol, glowCol, uGlow);",
    "  fragColor = vec4(clamp(col, 0.0, 1.0), uAlpha);",
    "}"
  ].join("\n");

  function compileShader(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      var info = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error("Shader compile error: " + info);
    }
    return sh;
  }

  function createProgram(gl) {
    var vs = compileShader(gl, gl.VERTEX_SHADER, VS_SRC);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, FS_SRC);
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error("Program link error: " + gl.getProgramInfoLog(prog));
    }
    return prog;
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
    this.stats = { mode: "init", triangles: 0, drawCalls: 0, picks: 0 };
    this._lastStatsKey = "";
    this._simAccum = 0;
    this._dragging = false;
    this._lastPtr = [0, 0];
    this._lastTs = 0;
    this._raf = 0;

    this._initContext();
    this._bindEvents();
    this.startLoop();
  }

  Viewer.prototype._initContext = function () {
    var gl = null;
    try {
      gl = this.canvas.getContext("webgl2", {
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true
      });
    } catch (_e) {
      gl = null;
    }

    if (gl) {
      try {
        this.gl = gl;
        this.program = createProgram(gl);
        this.uView = gl.getUniformLocation(this.program, "uView");
        this.uProj = gl.getUniformLocation(this.program, "uProj");
        this.uAlpha = gl.getUniformLocation(this.program, "uAlpha");
        this.uDepthCue = gl.getUniformLocation(this.program, "uDepthCue");
        this.uGlow = gl.getUniformLocation(this.program, "uGlow");
        this.vaoOpaque = this._makeVao(gl);
        this.vaoAlpha = this._makeVao(gl);
        this.vaoGlow = this._makeVao(gl);
        this.stats.mode = "WebGL2 Hardware";
        return;
      } catch (_err) {
        this.gl = null;
      }
    }

    this.ctx2d = this.canvas.getContext("2d");
    this.stats.mode = "2D Projected Fallback";
  };

  Viewer.prototype._makeVao = function (gl) {
    var vao = gl.createVertexArray();
    var vbo = gl.createBuffer();
    var ibo = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    var stride = 10 * 4;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 3 * 4);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 6 * 4);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, stride, 9 * 4);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bindVertexArray(null);
    return { vao: vao, vbo: vbo, ibo: ibo, count: 0 };
  };

  Viewer.prototype._uploadBucket = function (gpuObj, bucket, isDynamic) {
    var gl = this.gl;
    if (!gl) return;
    var usage = isDynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW;
    gl.bindVertexArray(gpuObj.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gpuObj.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(bucket.verts), usage);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gpuObj.ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(bucket.idx), usage);
    gl.bindVertexArray(null);
    gpuObj.count = bucket.idx.length;
  };

  Viewer.prototype._applyMesh = function (builder, isDynamic) {
    this.mesh = builder;
    this.pickItems = builder.pickItems || [];
    var triCount = Math.floor((builder.opaque.idx.length + builder.alpha.idx.length + builder.glow.idx.length) / 3);
    this.stats.triangles = triCount;
    this.stats.picks = this.pickItems.length;
    if (this.gl) {
      this._uploadBucket(this.vaoOpaque, builder.opaque, isDynamic);
      this._uploadBucket(this.vaoAlpha, builder.alpha, isDynamic);
      this._uploadBucket(this.vaoGlow, builder.glow, isDynamic);
    }
  };

  Viewer.prototype.setMesh = function (builder, cameraHint) {
    if (cameraHint) {
      if (cameraHint.target) this.target = cameraHint.target.slice();
      if (cameraHint.dist) {
        this.dist = cameraHint.dist;
        this.defaultCam.dist = cameraHint.dist;
      }
      if (typeof cameraHint.yaw === "number") {
        this.yaw = cameraHint.yaw;
        this.defaultCam.yaw = cameraHint.yaw;
      }
      if (typeof cameraHint.pitch === "number") {
        this.pitch = cameraHint.pitch;
        this.defaultCam.pitch = cameraHint.pitch;
      }
    }
    this._applyMesh(builder, false);
    this.renderOnce();
  };

  Viewer.prototype.updateMesh = function (builder) {
    this._applyMesh(builder, true);
    this.renderOnce();
  };

  Viewer.prototype.resetCamera = function () {
    this.yaw = this.defaultCam.yaw;
    this.pitch = this.defaultCam.pitch;
    this.dist = this.defaultCam.dist;
    this.renderOnce();
  };

  Viewer.prototype.setAutoSpin = function (flag) {
    this.autoSpin = Boolean(flag);
  };

  Viewer.prototype.setPlaying = function (flag) {
    this.playing = Boolean(flag);
  };

  Viewer.prototype.setSimSpeed = function (speed) {
    this.simSpeed = Math.max(0.1, Number(speed) || 1.0);
  };

  Viewer.prototype.resetSimTime = function () {
    this.simTime = 0;
  };

  Viewer.prototype.setWireframe = function (flag) {
    this.wireframe = Boolean(flag);
    this.renderOnce();
  };

  Viewer.prototype.getStats = function () {
    return Object.assign({}, this.stats);
  };

  Viewer.prototype._resize = function () {
    var dpr = Math.min(root.devicePixelRatio || 1, 2);
    var rect = this.canvas.getBoundingClientRect();
    var w = Math.max(300, Math.round((rect.width || this.canvas.clientWidth || 640) * dpr));
    var h = Math.max(220, Math.round((rect.height || this.canvas.clientHeight || 420) * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    return [w, h];
  };

  Viewer.prototype._projectPoint = function (pt, view, proj, w, h) {
    var vx = view[0] * pt[0] + view[4] * pt[1] + view[8] * pt[2] + view[12];
    var vy = view[1] * pt[0] + view[5] * pt[1] + view[9] * pt[2] + view[13];
    var vz = view[2] * pt[0] + view[6] * pt[1] + view[10] * pt[2] + view[14];
    var clip = mat4Mul(proj, new Float32Array([
      vx, 0, 0, 0,
      vy, 0, 0, 0,
      vz, 0, 0, 0,
      1, 0, 0, 0
    ]));
    var cw = proj[3] * vx + proj[7] * vy + proj[11] * vz + proj[15];
    if (cw <= 1e-4) return null;
    var cx = (proj[0] * vx + proj[4] * vy + proj[8] * vz + proj[12]) / cw;
    var cy = (proj[1] * vx + proj[5] * vy + proj[9] * vz + proj[13]) / cw;
    var cz = (proj[2] * vx + proj[6] * vy + proj[10] * vz + proj[14]) / cw;
    void clip;
    return {
      sx: (cx * 0.5 + 0.5) * w,
      sy: (0.5 - cy * 0.5) * h,
      depth: cz,
      viewZ: vz
    };
  };

  Viewer.prototype._pickAt = function (clientX, clientY) {
    if (!this.pickItems.length) return null;
    var rect = this.canvas.getBoundingClientRect();
    var dpr = this.canvas.width / Math.max(rect.width, 1);
    var px = (clientX - rect.left) * dpr;
    var py = (clientY - rect.top) * dpr;
    var aspect = this.canvas.width / Math.max(this.canvas.height, 1);
    var view = mat4Orbit(this.yaw, this.pitch, this.dist, this.target);
    var proj = mat4Perspective(0.76, aspect, 0.2, 220.0);

    var best = null;
    var bestScore = 24 * dpr;
    for (var i = 0; i < this.pickItems.length; i++) {
      var item = this.pickItems[i];
      var p2 = this._projectPoint(item.pos, view, proj, this.canvas.width, this.canvas.height);
      if (!p2 || p2.depth < -1 || p2.depth > 1) continue;
      var d = Math.hypot(p2.sx - px, p2.sy - py);
      if (d < bestScore) {
        bestScore = d;
        best = item;
      }
    }
    return best;
  };

  Viewer.prototype._bindEvents = function () {
    var self = this;
    var downPt = [0, 0];

    this.canvas.addEventListener("pointerdown", function (ev) {
      self._dragging = true;
      self._lastPtr = [ev.clientX, ev.clientY];
      downPt = [ev.clientX, ev.clientY];
      try {
        self.canvas.setPointerCapture(ev.pointerId);
      } catch (_e) {}
    });

    this.canvas.addEventListener("pointermove", function (ev) {
      if (self._dragging) {
        var dx = ev.clientX - self._lastPtr[0];
        var dy = ev.clientY - self._lastPtr[1];
        self._lastPtr = [ev.clientX, ev.clientY];
        self.yaw += dx * 0.009;
        self.pitch = Math.max(-1.42, Math.min(1.42, self.pitch + dy * 0.009));
        self.renderOnce();
      } else if (self.onPick) {
        var hit = self._pickAt(ev.clientX, ev.clientY);
        if (hit) self.onPick(hit, false);
      }
    });

    this.canvas.addEventListener("pointerup", function (ev) {
      var moved = Math.hypot(ev.clientX - downPt[0], ev.clientY - downPt[1]);
      self._dragging = false;
      if (moved < 5 && self.onPick) {
        var hit = self._pickAt(ev.clientX, ev.clientY);
        if (hit) self.onPick(hit, true);
      }
    });

    this.canvas.addEventListener("pointercancel", function () {
      self._dragging = false;
    });

    this.canvas.addEventListener("wheel", function (ev) {
      ev.preventDefault();
      var factor = ev.deltaY > 0 ? 1.09 : 0.91;
      self.dist = Math.max(2.6, Math.min(110.0, self.dist * factor));
      self.renderOnce();
    }, { passive: false });
  };

  Viewer.prototype.renderOnce = function () {
    var dims = this._resize();
    var w = dims[0];
    var h = dims[1];
    var aspect = w / Math.max(h, 1);
    var view = mat4Orbit(this.yaw, this.pitch, this.dist, this.target);
    var proj = mat4Perspective(0.76, aspect, 0.2, 220.0);

    if (this.gl) {
      this._renderWebGL2(w, h, view, proj);
    } else if (this.ctx2d) {
      this._renderFallback2D(w, h, view, proj);
    }

    if (this.onStats) {
      var statsKey = this.stats.mode + ":" + this.stats.triangles;
      if (statsKey !== this._lastStatsKey) {
        this._lastStatsKey = statsKey;
        this.onStats(this.getStats());
      }
    }
  };

  Viewer.prototype._renderWebGL2 = function (w, h, view, proj) {
    var gl = this.gl;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0.038, 0.098, 0.088, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.uView, false, view);
    gl.uniformMatrix4fv(this.uProj, false, proj);
    gl.uniform1f(this.uDepthCue, Math.min(0.032, 0.35 / Math.max(this.dist, 4.0)));

    var draws = 0;
    var mode = this.wireframe ? gl.LINES : gl.TRIANGLES;

    if (this.vaoOpaque.count > 0) {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.uniform1f(this.uGlow, 0.0);
      gl.uniform1f(this.uAlpha, 1.0);
      gl.bindVertexArray(this.vaoOpaque.vao);
      gl.drawElements(mode, this.vaoOpaque.count, gl.UNSIGNED_INT, 0);
      draws++;
    }

    if (this.vaoAlpha.count > 0) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.uniform1f(this.uGlow, 0.0);
      gl.uniform1f(this.uAlpha, 0.42);
      gl.bindVertexArray(this.vaoAlpha.vao);
      gl.drawElements(mode, this.vaoAlpha.count, gl.UNSIGNED_INT, 0);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      draws++;
    }

    if (this.vaoGlow.count > 0) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);
      gl.uniform1f(this.uGlow, 1.0);
      gl.uniform1f(this.uAlpha, 0.78);
      gl.bindVertexArray(this.vaoGlow.vao);
      gl.drawElements(mode, this.vaoGlow.count, gl.UNSIGNED_INT, 0);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      draws++;
    }

    gl.bindVertexArray(null);
    this.stats.drawCalls = draws;
  };

  /* Software 2D depth-sorted shaded triangle fallback when WebGL2 is unavailable */
  Viewer.prototype._renderFallback2D = function (w, h, view, proj) {
    var ctx = this.ctx2d;
    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#091815");
    grad.addColorStop(0.55, "#0d221e");
    grad.addColorStop(1, "#102a24");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (!this.mesh) {
      this.stats.drawCalls = 1;
      return;
    }

    var tris = [];
    var buckets = [
      { data: this.mesh.opaque, alpha: 1.0, glow: false },
      { data: this.mesh.alpha, alpha: 0.44, glow: false },
      { data: this.mesh.glow, alpha: 0.68, glow: true }
    ];

    for (var b = 0; b < buckets.length; b++) {
      var v = buckets[b].data.verts;
      var ix = buckets[b].data.idx;
      var al = buckets[b].alpha;
      var isGlow = buckets[b].glow;
      var step = ix.length > 18000 ? 6 : 3;
      for (var t = 0; t < ix.length; t += step) {
        var i0 = ix[t] * 10;
        var i1 = ix[t + 1] * 10;
        var i2 = ix[t + 2] * 10;
        var p0 = this._projectPoint([v[i0], v[i0 + 1], v[i0 + 2]], view, proj, w, h);
        var p1 = this._projectPoint([v[i1], v[i1 + 1], v[i1 + 2]], view, proj, w, h);
        var p2 = this._projectPoint([v[i2], v[i2 + 1], v[i2 + 2]], view, proj, w, h);
        if (!p0 || !p1 || !p2) continue;

        var avgZ = (p0.viewZ + p1.viewZ + p2.viewZ) / 3;
        var nx = (v[i0 + 3] + v[i1 + 3] + v[i2 + 3]) / 3;
        var ny = (v[i0 + 4] + v[i1 + 4] + v[i2 + 4]) / 3;
        var nz = (v[i0 + 5] + v[i1 + 5] + v[i2 + 5]) / 3;
        var nvx = view[0] * nx + view[4] * ny + view[8] * nz;
        var nvy = view[1] * nx + view[5] * ny + view[9] * nz;
        var nvz = view[2] * nx + view[6] * ny + view[10] * nz;
        var lambert = isGlow ? 1.05 : Math.max(0.18, Math.abs(nvx * 0.45 + nvy * 0.72 + nvz * 0.55));
        var cr = Math.round(Math.min(255, ((v[i0 + 6] + v[i1 + 6] + v[i2 + 6]) / 3) * 255 * lambert));
        var cg = Math.round(Math.min(255, ((v[i0 + 7] + v[i1 + 7] + v[i2 + 7]) / 3) * 255 * lambert));
        var cb = Math.round(Math.min(255, ((v[i0 + 8] + v[i1 + 8] + v[i2 + 8]) / 3) * 255 * lambert));
        tris.push({
          z: avgZ,
          p0: p0,
          p1: p1,
          p2: p2,
          glow: isGlow,
          fill: "rgba(" + cr + "," + cg + "," + cb + "," + al + ")"
        });
      }
    }

    tris.sort(function (a, b) { return a.z - b.z; });
    for (var k = 0; k < tris.length; k++) {
      var tr = tris[k];
      ctx.globalCompositeOperation = tr.glow ? "lighter" : "source-over";
      ctx.beginPath();
      ctx.moveTo(tr.p0.sx, tr.p0.sy);
      ctx.lineTo(tr.p1.sx, tr.p1.sy);
      ctx.lineTo(tr.p2.sx, tr.p2.sy);
      ctx.closePath();
      ctx.fillStyle = tr.fill;
      ctx.fill();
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

      var dirtyCam = false;
      if (self.autoSpin && !self._dragging) {
        self.yaw += dt * 0.34;
        dirtyCam = true;
      }

      var didSimRender = false;
      if (self.playing && self.onSimTick) {
        self.simTime += dt * self.simSpeed;
        self._simAccum += dt;
        if (self._simAccum >= 0.032) {
          self._simAccum = 0;
          self.onSimTick(self.simTime, dt);
          didSimRender = true;
        }
      }

      if (dirtyCam && !didSimRender) {
        self.renderOnce();
      }
      self._raf = root.requestAnimationFrame(tick);
    }
    this._raf = root.requestAnimationFrame(tick);
  };

  Viewer.prototype.destroy = function () {
    if (this._raf) root.cancelAnimationFrame(this._raf);
  };

  root.AqlMol3D = {
    Viewer: Viewer,
    MeshBuilder: MeshBuilder,
    elementColor: elementColor,
    elementRadius: elementRadius
  };
})(typeof window !== "undefined" ? window : globalThis);
