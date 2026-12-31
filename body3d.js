/* Daylog muscle map: a small WebGL renderer for the Gym screen's 3D figure (no library).
   The figure is our own, built by hand from ellipsoids and rounded boxes: one or more per
   muscle on a neutral mannequin (head, neck, joints, hands and feet). app.js loads this file
   the first time the map is shown, and colours each muscle from its recovery model.
     Body3D.create(canvas, { reduced }) → viewer, or null when WebGL is not available
     Body3D.draw2D(canvas, colors, selected, dim) → a flat front and back view (the fallback,
       and the Gym plan's small figures)
     Body3D.pick2D(canvas, x, y) → the muscle under a tap on that flat view
   viewer: setColors({ muscle: '#hex' | null }), setSelected([muscles], dim), setTheme(),
           view('front' | 'back'), onPick(fn), resize(), canvas.
   dim (0..1, default 0.62): how far the muscles NOT selected fade toward the figure's own tone.
   The render loop runs only while something moves AND the canvas is on screen AND the app
   is in the foreground; otherwise one frame is drawn when needed. */
(function () {
  'use strict';
  const PI = Math.PI, FOV = 26 * PI / 180, DIST = 4.05, CY = 0.89, DIM = 0.62;

  // ---- small vector / 3x3 matrix helpers (matrices column-major, like WebGL) ----
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const nrm = a => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const lerp = (a, b, t) => add(a, mul(sub(b, a), t));
  const rX = t => { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, c, s, 0, -s, c]; };
  const rY = t => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, -s, 0, 1, 0, s, 0, c]; };
  const rZ = t => { const c = Math.cos(t), s = Math.sin(t); return [c, s, 0, -s, c, 0, 0, 0, 1]; };
  const mm = (a, b) => { const r = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) r.push(a[i] * b[j * 3] + a[3 + i] * b[j * 3 + 1] + a[6 + i] * b[j * 3 + 2]); return r; };
  const mv = (R, v) => [R[0] * v[0] + R[3] * v[1] + R[6] * v[2], R[1] * v[0] + R[4] * v[1] + R[7] * v[2], R[2] * v[0] + R[5] * v[1] + R[8] * v[2]];
  const mtv = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
  const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  // A frame whose local y runs along dir (the limb), with local z kept facing forward.
  function along(dir) {
    const y = nrm(dir); const z = nrm(sub([0, 0, 1], mul(y, y[2]))); const x = cross(y, z);
    return [x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2]];
  }

  /* ---- the figure ----
     Metres, standing on y = 0, facing +z, in a relaxed A-pose so the lats and the inner arms
     stay visible and tappable. Parts are listed for the figure's left side (x > 0) and mirrored.
     m = the muscle a part belongs to ('' = neutral mannequin), s = radii, k = taper (+ = wider
     at the local top), b = rounded box instead of an ellipsoid. */
  const PARTS = [];
  function put(m, c, s, R, o) {
    o = o || {};
    const p = { m, c, s, R: R || I3, k: o.k || 0, b: o.b || 0 };
    PARTS.push(p);
    if (o.sym === false) return;
    const r = p.R;   // mirror in x: Mx·R·Mx keeps it a rotation
    PARTS.push({ m, c: [-c[0], c[1], c[2]], s, R: [r[0], -r[1], -r[2], -r[3], r[4], r[5], -r[6], r[7], r[8]], k: p.k, b: p.b });
  }
  // a part along the segment a→b (a = the upper end), centred at fraction t, pushed forward by dz
  function seg(m, a, b, rx, rz, o) {
    o = o || {};
    const t = o.t == null ? 0.5 : o.t, half = Math.hypot(...sub(b, a)) / 2 * (o.l || 1);
    const c = add(lerp(a, b, t), [o.dx || 0, 0, o.dz || 0]);
    put(m, c, [rx, half, rz], along(sub(a, b)), o);
  }
  const SH = [0.2, 1.425, -0.014], EL = [0.27, 1.15, -0.032], WR = [0.318, 0.9, -0.004], HA = [0.338, 0.795, 0.008];
  const HIP = [0.094, 0.93, 0.0], KN = [0.104, 0.5, 0.012], AN = [0.108, 0.09, -0.02];
  // neutral mannequin
  put('', [0, 1.652, 0.006], [0.084, 0.108, 0.094], rX(-0.1), { k: 0.1, sym: false });            // head
  seg('', [0, 1.6, -0.016], [0, 1.43, -0.004], 0.049, 0.05, { sym: false });                       // neck
  put('', [0, 1.3, -0.008], [0.152, 0.2, 0.098], I3, { k: 0.16, sym: false });                     // rib cage
  put('', [0, 1.09, -0.004], [0.122, 0.135, 0.084], I3, { sym: false });                           // waist
  put('', [0, 0.955, -0.008], [0.142, 0.1, 0.094], I3, { sym: false });                            // pelvis
  seg('', SH, EL, 0.05, 0.05);                                                                     // upper arm
  put('', EL, [0.039, 0.04, 0.039]);                                                                 // elbow
  seg('', WR, HA, 0.026, 0.043, { l: 1.1, k: -0.12 });                                               // hand
  seg('', HIP, KN, 0.08, 0.079, { k: 0.2 });                                                        // thigh
  put('', add(KN, [0, 0, 0.012]), [0.049, 0.054, 0.05]);                                             // knee
  seg('', KN, AN, 0.049, 0.05, { k: 0.3, l: 1.02 });                                                // shin
  put('', add(AN, [0, -0.025, 0.065]), [0.045, 0.034, 0.112], rX(0.06));                            // foot
  // muscles, front
  put('chest', [0.078, 1.32, 0.07], [0.084, 0.064, 0.032], mm(rZ(0.16), rY(0.32)), { b: 2 });
  put('abs', [0.032, 1.19, 0.079], [0.029, 0.032, 0.02], rX(0.14), { b: 1 });
  put('abs', [0.032, 1.116, 0.079], [0.03, 0.033, 0.02], I3, { b: 1 });
  put('abs', [0.032, 1.042, 0.077], [0.03, 0.034, 0.02], rX(-0.08), { b: 1 });
  put('abs', [0, 0.966, 0.072], [0.055, 0.04, 0.022], rX(-0.14), { b: 1, sym: false });
  put('obliques', [0.104, 1.08, 0.03], [0.036, 0.105, 0.062], mm(rZ(0.12), rY(0.35)));
  put('delts', add(SH, [0.018, -0.012, 0.002]), [0.06, 0.09, 0.066], rZ(0.27), { k: 0.14 });
  seg('biceps', SH, EL, 0.043, 0.036, { t: 0.56, dz: 0.026, l: 0.52 });
  seg('forearms', EL, WR, 0.044, 0.04, { k: 0.3, l: 1.02 });
  seg('quads', HIP, KN, 0.076, 0.054, { t: 0.45, dz: 0.034, l: 0.86, k: 0.16 });
  // muscles, back
  put('traps', [0.088, 1.47, -0.03], [0.084, 0.032, 0.05], rZ(-0.42));
  put('upperback', [0, 1.33, -0.088], [0.088, 0.088, 0.03], mm(rZ(PI / 4), rX(0.1)), { b: 2, sym: false });
  put('lats', [0.1, 1.23, -0.054], [0.068, 0.148, 0.042], mm(rZ(-0.34), rY(-0.35)));
  put('lowerback', [0.032, 1.045, -0.074], [0.03, 0.115, 0.022]);
  seg('triceps', SH, EL, 0.046, 0.04, { t: 0.46, dz: -0.026, l: 0.58 });
  put('glutes', [0.072, 0.9, -0.062], [0.076, 0.086, 0.056]);
  seg('hams', HIP, KN, 0.07, 0.05, { t: 0.5, dz: -0.034, l: 0.78, k: 0.12 });
  seg('calves', KN, AN, 0.054, 0.046, { t: 0.3, dz: -0.03, l: 0.5 });

  // ---- meshes: a unit sphere and a rounded box (superellipsoid), with exact normals ----
  function mesh(e) {
    const LA = 18, LO = 30, v = [], ix = [];
    const f = (c, p) => Math.sign(c) * Math.pow(Math.abs(c), p);
    for (let i = 0; i <= LA; i++) {
      const a = i / LA * PI - PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      for (let j = 0; j <= LO; j++) {
        const u = j / LO * 2 * PI - PI, cu = Math.cos(u), su = Math.sin(u);
        const n = nrm([f(ca, 2 - e) * f(cu, 2 - e), f(sa, 2 - e), f(ca, 2 - e) * f(su, 2 - e)]);
        v.push(f(ca, e) * f(cu, e), f(sa, e), f(ca, e) * f(su, e), n[0], n[1], n[2]);
      }
    }
    for (let i = 0; i < LA; i++) for (let j = 0; j < LO; j++) {
      const p = i * (LO + 1) + j, q = p + LO + 1;
      ix.push(p, q, p + 1, p + 1, q, q + 1);
    }
    return { v: new Float32Array(v), i: new Uint16Array(ix) };
  }

  const VS = `attribute vec3 aP; attribute vec3 aN;
uniform mat4 uP, uV; uniform mat3 uR; uniform vec3 uS, uT; uniform float uK;
varying vec3 vN, vV, vL;
void main() {
  float f = 1.0 + uK * aP.y;
  vec3 m = vec3(aN.x / f, aN.y - uK * (aP.x * aN.x + aP.z * aN.z) / f, aN.z / f);
  vec4 v = uV * vec4(uR * (vec3(aP.x * f, aP.y, aP.z * f) * uS) + uT, 1.0);
  vN = (uV * vec4(uR * (m / uS), 0.0)).xyz; vV = v.xyz; vL = aP;
  gl_Position = uP * v;
}`;
  const FS = `precision mediump float;
uniform vec3 uC, uRim; uniform float uH, uM, uA;
varying vec3 vN, vV, vL;
void main() {
  if (uM > 0.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, uA * (1.0 - smoothstep(0.0, 1.0, length(vL.xz)))); return; }
  vec3 n = normalize(vN), e = normalize(-vV), l = normalize(vec3(-0.45, 0.75, 0.62));
  float d = max(dot(n, l), 0.0), fl = max(dot(n, normalize(vec3(0.85, -0.1, 0.5))), 0.0);
  float rim = pow(1.0 - max(dot(n, e), 0.0), 2.4), sp = pow(max(dot(n, normalize(l + e)), 0.0), 28.0);
  vec3 c = uC * (0.36 + 0.14 * (0.5 + 0.5 * n.y) + 0.58 * d + 0.16 * fl) + 0.08 * sp + rim * (uRim * 0.3 + uH * 0.45);
  gl_FragColor = vec4(mix(c, vec3(1.0), uH * 0.16), 1.0);
}`;

  // ---- colours ----
  function hex(h) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '').trim()); if (!m) return null;
    const n = parseInt(m[1], 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  function css(s) {   // rgb()/rgba()/color(srgb …) → [r, g, b, a] in 0..1
    s = String(s || ''); const n = (s.match(/-?[\d.]+/g) || []).map(Number);
    if (/^color\(/.test(s)) return [n[0] || 0, n[1] || 0, n[2] || 0, n.length > 3 ? n[3] : 1];
    return n.length >= 3 ? [n[0] / 255, n[1] / 255, n[2] / 255, n.length > 3 ? n[3] : 1] : null;
  }
  const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  /* The mannequin takes its tones from the card it sits on, so it fits every theme and UI
     style: the card's background, nudged toward its text colour. */
  function themeOf(el) {
    const host = (el && el.closest && el.closest('.card')) || el || document.body;
    let bg = null, tx = null;
    try {
      const cs = getComputedStyle(host); bg = css(cs.backgroundColor); tx = css(cs.color);
      if (!bg || bg[3] < 0.5) {   // a see-through card: what shows through it is the page
        const b = css(getComputedStyle(document.body).backgroundColor) || [1, 1, 1, 1];
        bg = bg ? mix3(b, bg, bg[3]) : b;
      }
    } catch (e) {}
    bg = bg || [1, 1, 1]; tx = tx || [0.1, 0.13, 0.25];
    const dark = lum(bg) < 0.45;
    return { dark, skin: mix3(bg, tx, dark ? 0.3 : 0.24), faint: mix3(bg, tx, dark ? 0.2 : 0.14), rim: dark ? [0.75, 0.82, 1] : [1, 1, 1], bg };
  }

  // ---- the viewer ----
  function create(canvas, opts) {
    opts = opts || {};
    let gl = null, prog = null, U = {}, meshes = [], lost = false;
    const ctxOpts = { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' };
    function init() {
      try { gl = canvas.getContext('webgl', ctxOpts) || canvas.getContext('experimental-webgl', ctxOpts); } catch (e) { gl = null; }
      if (!gl) return false;
      const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
      const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
      if (!v || !f) return false;
      prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);
      ['uP', 'uV', 'uR', 'uS', 'uT', 'uK', 'uC', 'uRim', 'uH', 'uM', 'uA'].forEach(n => { U[n] = gl.getUniformLocation(prog, n); });
      U.aP = gl.getAttribLocation(prog, 'aP'); U.aN = gl.getAttribLocation(prog, 'aN');
      meshes = [mesh(1), mesh(0.42), mesh(0.72)].map(m => {
        const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
        const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW);
        return { vb, ib, n: m.i.length };
      });
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);   // the meshes wind counter-clockwise
      return true;
    }
    if (!init()) return null;

    let colors = {}, sel = new Set(), dim = DIM, theme = themeOf(canvas), pickFn = null, settleFn = null;
    let yaw = opts.reduced ? -0.42 : -0.55, pitch = 0.1, target = null, vel = 0, auto = !opts.reduced;
    let visible = false, running = false, dirty = true, last = 0, W = 0, H = 0, frame = 0;
    const reduced = !!opts.reduced;

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 3), w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return false;
      const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      W = w; H = h; return true;
    }
    function viewRot() { return mm(rX(pitch), rY(yaw)); }
    function facing() { const y = ((yaw % (2 * PI)) + 2 * PI) % (2 * PI); return y > PI / 2 && y < 3 * PI / 2 ? 'back' : 'front'; }
    function draw() {
      dirty = false;
      if (!gl || lost || !size()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const t = 1 / Math.tan(FOV / 2), a = W / H, n = 0.1, f = 20;
      const Rv = viewRot(), tv = add(mv(Rv, [0, -CY, 0]), [0, 0, -DIST]);
      gl.uniformMatrix4fv(U.uP, false, new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]));
      gl.uniformMatrix4fv(U.uV, false, new Float32Array([Rv[0], Rv[1], Rv[2], 0, Rv[3], Rv[4], Rv[5], 0, Rv[6], Rv[7], Rv[8], 0, tv[0], tv[1], tv[2], 1]));
      gl.uniform3fv(U.uRim, theme.rim);
      let bound = -1;
      const bind = k => {
        if (bound === k) return; bound = k; const m = meshes[k];
        gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
        gl.enableVertexAttribArray(U.aP); gl.vertexAttribPointer(U.aP, 3, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(U.aN); gl.vertexAttribPointer(U.aN, 3, gl.FLOAT, false, 24, 12);
      };
      // soft contact shadow under the feet
      bind(0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      gl.uniform1f(U.uM, 1); gl.uniform1f(U.uA, theme.dark ? 0.42 : 0.16); gl.uniform1f(U.uK, 0);
      gl.uniformMatrix3fv(U.uR, false, new Float32Array(I3)); gl.uniform3fv(U.uS, [0.34, 0.001, 0.22]); gl.uniform3fv(U.uT, [0, 0.002, 0.02]);
      gl.drawElements(gl.TRIANGLES, meshes[0].n, gl.UNSIGNED_SHORT, 0);
      gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE);
      gl.uniform1f(U.uM, 0);
      for (const p of PARTS) {
        bind(p.b || 0);
        let c = p.m ? (hex(colors[p.m]) || theme.faint) : theme.skin;
        if (p.m && sel.size && !sel.has(p.m)) c = mix3(c, theme.faint, dim);   // the picked muscles stand out
        gl.uniformMatrix3fv(U.uR, false, new Float32Array(p.R));
        gl.uniform3fv(U.uS, p.s); gl.uniform3fv(U.uT, p.c); gl.uniform1f(U.uK, p.k);
        gl.uniform3fv(U.uC, c); gl.uniform1f(U.uH, p.m && sel.has(p.m) ? 1 : 0);
        gl.drawElements(gl.TRIANGLES, meshes[bound].n, gl.UNSIGNED_SHORT, 0);
      }
    }
    // ---- motion ----
    function moving() { return auto || target != null || Math.abs(vel) > 0.02 || drag; }
    function step(now) {
      if (!running) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
      let changed = dirty;   // a finger resting on the figure changes nothing, so nothing is drawn
      if (target != null) {
        const k = 1 - Math.exp(-dt * 9); changed = true;
        yaw += (target[0] - yaw) * k; pitch += (target[1] - pitch) * k;
        if (Math.abs(target[0] - yaw) < 0.002 && Math.abs(target[1] - pitch) < 0.002) { yaw = target[0]; pitch = target[1]; target = null; }
      } else if (!drag && Math.abs(vel) > 0.02) { yaw += vel * dt; vel *= Math.exp(-dt * 4); changed = true; }
      else if (auto) { yaw += 0.28 * dt; if ((frame++ & 1) === 0) changed = true; }   // 30 fps is plenty for a slow turn
      if (changed) draw();
      if (moving() && visible && !document.hidden) requestAnimationFrame(step);
      else { running = false; if (dirty) draw(); if (settleFn && !auto) settleFn(facing()); }
    }
    function kick() {
      if (!visible || document.hidden || lost) return;
      if (moving()) { if (!running) { running = true; last = 0; requestAnimationFrame(step); } }
      else if (!running) draw();
    }
    function redraw() { dirty = true; kick(); }

    // ---- input: drag to turn (and tilt a little), tap to pick ----
    let drag = false, down = null, lastX = 0, lastY = 0, lastT = 0;
    canvas.addEventListener('pointerdown', ev => {
      if (ev.button > 0) return;
      down = { x: ev.clientX, y: ev.clientY, t: performance.now() }; lastX = ev.clientX; lastY = ev.clientY; lastT = down.t;
      auto = false; target = null; vel = 0;
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    canvas.addEventListener('pointermove', ev => {
      if (!down) return;
      const dx = ev.clientX - lastX, dy = ev.clientY - lastY, now = performance.now();
      if (!drag && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 6) drag = true;
      if (!drag) return;
      yaw += dx * 0.011; pitch = Math.max(-0.3, Math.min(0.5, pitch + dy * 0.006));
      const dts = Math.max(0.008, (now - lastT) / 1000); vel = reduced ? 0 : 0.7 * vel + 0.3 * (dx * 0.011 / dts);
      lastX = ev.clientX; lastY = ev.clientY; lastT = now;
      redraw();
    });
    const up = ev => {
      if (!down) return;
      const tap = !drag && performance.now() - down.t < 600;
      if (performance.now() - lastT > 80) vel = 0;   // held still before letting go: no fling
      drag = false; down = null;
      if (tap && ev.type === 'pointerup' && pickFn) { const r = canvas.getBoundingClientRect(); pickFn(pick(ev.clientX - r.left, ev.clientY - r.top)); }
      kick();
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    function pick(x, y) {
      if (!W || !H) return null;
      const t = Math.tan(FOV / 2), Rv = viewRot(), tv = add(mv(Rv, [0, -CY, 0]), [0, 0, -DIST]);
      const o = mtv(Rv, mul(tv, -1)), d = mtv(Rv, [((x / W) * 2 - 1) * t * (W / H), (1 - (y / H) * 2) * t, -1]);
      let best = Infinity, hit = null;
      for (const p of PARTS) {
        const lo = mtv(p.R, sub(o, p.c)).map((v, i) => v / p.s[i]), ld = mtv(p.R, d).map((v, i) => v / p.s[i]);
        const A = dot(ld, ld), B = 2 * dot(lo, ld), C = dot(lo, lo) - 1, D = B * B - 4 * A * C;
        if (D < 0) continue;
        const h = (-B - Math.sqrt(D)) / (2 * A);
        if (h > 0 && h < best) { best = h; hit = p; }
      }
      return hit ? hit.m || null : null;
    }

    // ---- only draw while it can be seen ----
    let io = null, ro = null;
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; if (visible) { dirty = true; kick(); } });
      io.observe(canvas);
    } else visible = true;
    if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(() => redraw()); ro.observe(canvas); }
    const onVis = () => { if (!document.hidden) redraw(); };
    document.addEventListener('visibilitychange', onVis);
    canvas.addEventListener('webglcontextlost', ev => { ev.preventDefault(); lost = true; running = false; });
    canvas.addEventListener('webglcontextrestored', () => { lost = false; if (init()) redraw(); });

    return {
      canvas,
      setColors(c) { colors = Object.assign({}, c || {}); redraw(); },
      setSelected(list, d) { sel = new Set((list || []).filter(Boolean)); dim = d == null ? DIM : d; redraw(); },
      setTheme() { theme = themeOf(canvas); redraw(); },
      view(side) {   // 'front' | 'back' | a yaw in radians
        const base = side === 'back' ? PI : side === 'front' ? 0 : +side || 0;
        const to = base + 2 * PI * Math.round((yaw - base) / (2 * PI));
        auto = false; vel = 0;
        if (reduced) { yaw = to; pitch = 0.08; target = null; redraw(); if (settleFn) settleFn(facing()); } else { target = [to, 0.08]; kick(); }
      },
      facing,
      onPick(fn) { pickFn = fn; },
      onSettle(fn) { settleFn = fn; },
      resize() { redraw(); },
      pick,
      destroy() {
        running = false; if (io) io.disconnect(); if (ro) ro.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        try { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {}
      },
    };
  }

  /* ---- the fallback: the same figure drawn flat, front and back side by side (no WebGL) ---- */
  function flat(canvas) {
    const w = canvas.clientWidth || 300, h = canvas.clientHeight || 300, sc = Math.min(h / 1.95, w / 2 / 0.9);
    const views = [{ cx: w * 0.27, back: false }, { cx: w * 0.73, back: true }];
    const out = [];
    views.forEach(v => {
      PARTS.map(p => {
        const M = [0, 1, 2].map(j => mul(p.R.slice(j * 3, j * 3 + 3), p.s[j]));   // columns of R·S
        const a = M[0][0] ** 2 + M[1][0] ** 2 + M[2][0] ** 2, c = M[0][1] ** 2 + M[1][1] ** 2 + M[2][1] ** 2;
        const b = M[0][0] * M[0][1] + M[1][0] * M[1][1] + M[2][0] * M[2][1];
        const m = (a + c) / 2, d = Math.sqrt(((a - c) / 2) ** 2 + b * b), ang = 0.5 * Math.atan2(2 * b, a - c);
        const x = v.back ? -p.c[0] : p.c[0];
        return { p, z: v.back ? -p.c[2] : p.c[2], x: v.cx + x * sc, y: h * 0.5 - (p.c[1] - CY) * sc, r1: Math.sqrt(m + d) * sc, r2: Math.sqrt(Math.max(m - d, 1e-9)) * sc, ang: v.back ? ang : -ang };   // screen y runs down
      }).sort((a, b) => a.z - b.z).forEach(e => out.push(e));
    });
    return { w, h, list: out };
  }
  function draw2D(canvas, colors, selected, dim) {
    const g = canvas.getContext && canvas.getContext('2d'); if (!g) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 3), F = flat(canvas), th = themeOf(canvas), sel = new Set(selected || []);
    const lw = F.h < 120 ? 0.45 : 1, dm = dim == null ? DIM : dim;   // a thumbnail-sized figure gets hairlines
    canvas.width = Math.round(F.w * dpr); canvas.height = Math.round(F.h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, F.w, F.h);
    const rgb = c => `rgb(${c.map(v => Math.round(v * 255)).join(',')})`;
    F.list.forEach(e => {
      let c = e.p.m ? (hex(colors && colors[e.p.m]) || th.faint) : th.skin;
      if (e.p.m && sel.size && !sel.has(e.p.m)) c = mix3(c, th.faint, dm);
      g.beginPath(); g.ellipse(e.x, e.y, e.r1, e.r2, e.ang, 0, 2 * PI);
      g.fillStyle = rgb(c); g.fill();
      g.lineWidth = (e.p.m && sel.has(e.p.m) ? 2 : 0.8) * lw;
      g.strokeStyle = e.p.m && sel.has(e.p.m) ? (th.dark ? '#ffffff' : '#1a2340') : rgb(mix3(th.bg, c, 0.55));
      g.stroke();
    });
    return true;
  }
  function pick2D(canvas, x, y) {
    const L = flat(canvas).list;
    for (let i = L.length - 1; i >= 0; i--) {
      const e = L[i], c = Math.cos(-e.ang), s = Math.sin(-e.ang), dx = x - e.x, dy = y - e.y;
      const u = (dx * c - dy * s) / e.r1, v = (dx * s + dy * c) / e.r2;
      if (u * u + v * v <= 1) return e.p.m || null;
    }
    return null;
  }

  window.Body3D = { v: 1, create, draw2D, pick2D, muscles: [...new Set(PARTS.map(p => p.m).filter(Boolean))] };
})();
