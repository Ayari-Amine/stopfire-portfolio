/* STOP FIRE — real-time 3D business card (WebGL, no dependencies)
   A rounded 85 × 55 mm card with thickness, textured with the print artwork.
   Mipmaps + anisotropic filtering keep the small print sharp at any angle.
   window.SFCard3D(canvas, frontUrl, backUrl) -> Promise<{ render(rxDeg, ryDeg), resize() } | null> */
(() => {
  "use strict";
  const W = 85, H = 55, T = 0.9, R = 3.2, SEG = 12;    // mm; thickness slightly exaggerated so the edge reads

  // ---------- tiny mat4 helpers (column-major) ----------
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const persp = (fovy, asp, n, f) => { const t = 1 / Math.tan(fovy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; };
  const trans = (x, y, z) => { const o = new Float32Array(16); o[0] = o[5] = o[10] = o[15] = 1; o[12] = x; o[13] = y; o[14] = z; return o; };
  const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a), o = new Float32Array(16); o[0] = 1; o[5] = c; o[6] = s; o[9] = -s; o[10] = c; o[15] = 1; return o; };
  const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a), o = new Float32Array(16); o[0] = c; o[2] = -s; o[5] = 1; o[8] = s; o[10] = c; o[15] = 1; return o; };

  // ---------- geometry ----------
  function buildCard() {
    const pts = [], nrm = [];
    const corners = [[W / 2 - R, H / 2 - R, 0], [-W / 2 + R, H / 2 - R, 90], [-W / 2 + R, -H / 2 + R, 180], [W / 2 - R, -H / 2 + R, 270]];
    for (const [cx, cy, a0] of corners) for (let i = 0; i <= SEG; i++) {
      const a = (a0 + (90 * i) / SEG) * Math.PI / 180, nx = Math.cos(a), ny = Math.sin(a);
      pts.push([cx + nx * R, cy + ny * R]); nrm.push([nx, ny]);
    }
    const v = [];                       // x y z  nx ny nz  u v  face(0 front,1 back,2 edge)
    const uvF = (x, y) => [x / W + 0.5, 0.5 - y / H];
    const uvB = (x, y) => [0.5 - x / W, 0.5 - y / H];
    const n = pts.length, z = T / 2;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      // front (+z)
      v.push(0, 0, z, 0, 0, 1, ...uvF(0, 0), 0, p[0], p[1], z, 0, 0, 1, ...uvF(p[0], p[1]), 0, q[0], q[1], z, 0, 0, 1, ...uvF(q[0], q[1]), 0);
      // back (-z)
      v.push(0, 0, -z, 0, 0, -1, ...uvB(0, 0), 1, q[0], q[1], -z, 0, 0, -1, ...uvB(q[0], q[1]), 1, p[0], p[1], -z, 0, 0, -1, ...uvB(p[0], p[1]), 1);
      // edge
      const np = nrm[i], nq = nrm[(i + 1) % n];
      v.push(p[0], p[1], z, np[0], np[1], 0, 0, 0, 2, p[0], p[1], -z, np[0], np[1], 0, 0, 0, 2, q[0], q[1], -z, nq[0], nq[1], 0, 0, 0, 2);
      v.push(p[0], p[1], z, np[0], np[1], 0, 0, 0, 2, q[0], q[1], -z, nq[0], nq[1], 0, 0, 0, 2, q[0], q[1], z, nq[0], nq[1], 0, 0, 0, 2);
    }
    return new Float32Array(v);
  }

  const VS = `
    attribute vec3 aPos; attribute vec3 aNrm; attribute vec2 aUv; attribute float aFace;
    uniform mat4 uMvp; uniform mat4 uModel;
    varying vec2 vUv; varying vec3 vN; varying float vFace;
    void main(){ vUv=aUv; vFace=aFace; vN=mat3(uModel)*aNrm; gl_Position=uMvp*vec4(aPos,1.0); }`;
  const FS = `
    precision mediump float;
    uniform sampler2D uFront; uniform sampler2D uBack;
    varying vec2 vUv; varying vec3 vN; varying float vFace;
    void main(){
      vec3 n = normalize(vN);
      vec3 base = vFace < 0.5 ? texture2D(uFront, vUv).rgb : (vFace < 1.5 ? texture2D(uBack, vUv).rgb : vec3(0.93,0.91,0.88));
      vec3 L = normalize(vec3(-0.45, 0.6, 1.0));
      vec3 Hh = normalize(L + vec3(0.0, 0.0, 1.0));
      float diff = max(dot(n, L), 0.0);
      float spec = pow(max(dot(n, Hh), 0.0), 60.0);
      float sheen = pow(max(dot(n, Hh), 0.0), 8.0);
      vec3 col = base * (0.80 + 0.24 * diff) + vec3(1.0) * (spec * 0.16 + sheen * 0.035);
      gl_FragColor = vec4(col, 1.0);
    }`;

  function loadImage(src) {
    return new Promise((res, rej) => { const im = new Image(); im.decoding = "async"; im.onload = () => res(im); im.onerror = rej; im.src = src; });
  }

  window.SFCard3D = async (canvas, frontUrl, backUrl) => {
    const gl = canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);

    const data = buildCard(), count = data.length / 9;
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const attr = (name, size, off) => { const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 36, off * 4); };
    attr("aPos", 3, 0); attr("aNrm", 3, 3); attr("aUv", 2, 6); attr("aFace", 1, 8);

    const aniso = gl.getExtension("EXT_texture_filter_anisotropic") || gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
    const maxAniso = aniso ? gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 0;
    const tex = (img, unit) => {
      // power-of-two canvas so mipmaps work in WebGL1
      const c = document.createElement("canvas"); c.width = 2048; c.height = 1024;
      const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, 2048, 1024);
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, maxAniso));
    };
    const [fi, bi] = await Promise.all([loadImage(frontUrl), loadImage(backUrl)]);
    tex(fi, 0); tex(bi, 1);
    gl.uniform1i(gl.getUniformLocation(prog, "uFront"), 0); gl.uniform1i(gl.getUniformLocation(prog, "uBack"), 1);
    const uMvp = gl.getUniformLocation(prog, "uMvp"), uModel = gl.getUniformLocation(prog, "uModel");
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);

    const FOV = 26 * Math.PI / 180, PAD = 1.34;       // canvas is PAD× wider than the card's footprint
    let proj, view;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3), r = canvas.getBoundingClientRect();
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const asp = r.width / r.height, dist = (W * PAD) / (2 * Math.tan(FOV / 2) * asp);
      proj = persp(FOV, asp, 1, dist * 4); view = trans(0, 0, -dist);
    };
    resize();
    const render = (rxDeg, ryDeg) => {
      const model = mul(rotX(rxDeg * Math.PI / 180), rotY(ryDeg * Math.PI / 180));
      gl.uniformMatrix4fv(uMvp, false, mul(proj, mul(view, model)));
      gl.uniformMatrix4fv(uModel, false, model);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    };
    return { render, resize };
  };
})();
