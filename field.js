// Eyeball Films hero field: streaked marble lit by a colour ramp across the page,
// smeared by the pointer like wet paint, with a ring through a dot grid on click.
// Written for Eyeball Films. WebGL1 so it runs almost everywhere.
(function () {
  const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
  const FRAG = `
precision highp float;
uniform vec2 uRes;      // css px
uniform float uDpr;
uniform float uTime;
uniform vec3 uLeft, uMid, uRight;
uniform vec2 uHover;    // css px
uniform float uHoverOn;
uniform vec4 uTrail[8]; // x, y, vx, vy (css px, px/s)
uniform float uAge[8];  // seconds since that point
uniform vec3 uRing[3];  // x, y, age
uniform float uFade;    // where the field fades to black, 0..1 of height

float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = h21(i), b = h21(i + vec2(1, 0)), c = h21(i + vec2(0, 1)), d = h21(i + vec2(1, 1));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p){
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= 0.5; }
  return s;
}
// page px to marble space: rotated and stretched so the forms run long one way
vec2 marble(vec2 px){
  vec2 q = px / uRes.x;
  float a = -0.42; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
  q.x /= 4.0;
  return q * 4.2 + vec2(3.0, 1.0);
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;

  // the pointer's recent path pushes the marble along with it, then lets go
  vec2 push = vec2(0.0);
  float stir = 0.0;
  for (int i = 0; i < 8; i++) {
    vec2 d = px - uTrail[i].xy;
    float w = exp(-dot(d, d) / (130.0 * 130.0)) * exp(-uAge[i] / 0.9);
    push += uTrail[i].zw * w;
    stir += length(uTrail[i].zw) * w;
  }
  float pl = length(push);
  if (pl > 0.001) { float e = exp(-2.0 * pl * 0.06 / 60.0); push *= 60.0 * (1.0 - e) / (1.0 + e) / pl; }
  stir = 1.0 - exp(-stir / 1400.0);

  float t = uTime * 0.018;
  vec2 m = marble(px - push);
  vec2 bend = vec2(fbm(m + vec2(t, -t)), fbm(m + vec2(4.1 - t, 2.7 + t * 0.6)));
  float n = 0.5 + (fbm(m * 0.9 + bend * 2.4) - 0.5) * 1.7;
  float vein = pow(clamp(1.0 - abs(2.0 * fbm(m * 5.0 + bend * 4.0) - 1.0), 0.0, 1.0), 7.0);

  // colour belongs to the page: violet left, warm grey middle, sand right
  float x = clamp(px.x / uRes.x, 0.0, 1.0);
  vec3 pig = x < 0.5 ? mix(uLeft, uMid, smoothstep(0.0, 0.5, x)) : mix(uMid, uRight, smoothstep(0.5, 1.0, x));
  float fold = 0.5 + 0.5 * cos(6.2831853 * (n * 2.2 + 0.3 + stir * 0.35));
  vec3 col = pig * mix(0.35, 1.55, smoothstep(0.05, 0.95, fold));
  col = mix(col, col * 0.5, vein * 0.35);
  col = mix(col, clamp(pig * 1.8 + 0.08, 0.0, 1.0), stir * 0.25);

  // it shows in broad patches; more of it, and brighter, near the pointer
  float there = smoothstep(0.38, 0.72, fbm(m * 0.8 + bend * 1.1 + 2.3));
  vec2 dh = px - uHover;
  float glow = uHoverOn * exp(-dot(dh, dh) / (240.0 * 240.0));
  float a = (0.5 + 0.45 * glow) * mix(there, 1.0, glow * 0.7);
  // quieter behind the headline block, top left
  vec2 tq = (px - vec2(uRes.x * 0.32, 230.0)) / vec2(uRes.x * 0.42, 190.0);
  a *= 1.0 - 0.45 * exp(-dot(tq, tq));
  a *= 1.0 - smoothstep(uFade, 1.0, px.y / uRes.y);   // fade out at the bottom

  // a click sends a ring out through a fine dot grid
  vec2 cell = (floor(px / 6.0) + 0.5) * 6.0;
  float dotm = 1.0 - smoothstep(1.4, 2.4, length(px - cell));
  float ring = 0.0;
  for (int i = 0; i < 3; i++) {
    float age = uRing[i].z;
    if (age < 0.0 || age > 1.1) continue;
    float k = age / 1.1;
    float rad = 170.0 * (1.0 - pow(1.0 - k, 3.0));
    float d = length(cell - uRing[i].xy);
    ring = max(ring, exp(-pow((d - rad) / 12.0, 2.0)) * (1.0 - k));
  }
  float ra = clamp(ring * 1.5, 0.0, 1.0) * dotm;

  float g = h21(gl_FragCoord.xy) - 0.5;          // grain, fixed per pixel
  a = clamp(a * (1.0 + g * 0.35), 0.0, 1.0);
  vec3 outc = col * a + clamp(pig * 2.2, 0.0, 1.0) * ra * (1.0 - a);
  gl_FragColor = vec4(outc, max(a, ra));
}`;

  function hexToRgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); }

  window.EyeballField = function (host, opts) {
    opts = Object.assign({ left: '#55426A', mid: '#6A5A4C', right: '#A8714E', fade: 0.62 }, opts || {});
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cv = document.createElement('canvas');
    cv.className = 'field-canvas'; cv.setAttribute('aria-hidden', 'true');
    host.prepend(cv);
    const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) { host.classList.add('field-fallback'); return; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) { host.classList.add('field-fallback'); return; }
    const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(pr, n);
    gl.uniform3fv(U('uLeft'), hexToRgb(opts.left)); gl.uniform3fv(U('uMid'), hexToRgb(opts.mid)); gl.uniform3fv(U('uRight'), hexToRgb(opts.right));
    gl.uniform1f(U('uFade'), opts.fade);

    let W = 1, H = 1, dpr = 1, visible = true, raf = 0, last = performance.now(), time = 0;
    const trail = []; const rings = [];
    let hover = { x: -999, y: -999, on: 0, target: 0 };
    let prev = null;
    const size = () => {
      const r = host.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
      dpr = Math.min(1.5, devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      gl.viewport(0, 0, cv.width, cv.height); kick();
    };
    const frame = now => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!reduce) time += dt;
      hover.on += (hover.target - hover.on) * (1 - Math.exp(-dt / 0.25));
      const T = new Float32Array(32), A = new Float32Array(8).fill(99);
      trail.forEach((p, i) => { T.set([p.x, p.y, p.vx, p.vy], i * 4); A[i] = (now - p.at) / 1000; });
      const R = new Float32Array(9).fill(-1);
      rings.forEach((r, i) => R.set([r.x, r.y, (now - r.at) / 1000], i * 3));
      gl.uniform2f(U('uRes'), W, H); gl.uniform1f(U('uDpr'), dpr); gl.uniform1f(U('uTime'), time + 40.0);
      gl.uniform2f(U('uHover'), hover.x, hover.y); gl.uniform1f(U('uHoverOn'), hover.on);
      gl.uniform4fv(U('uTrail'), T); gl.uniform1fv(U('uAge'), A); gl.uniform3fv(U('uRing'), R);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const busy = trail.some(p => now - p.at < 4000) || rings.some(r => now - r.at < 1200) || Math.abs(hover.on - hover.target) > 0.01;
      if (visible && (busy || !reduce)) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    new ResizeObserver(size).observe(host);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { rootMargin: '200px' }).observe(host);
    if (!matchMedia('(pointer: coarse)').matches) {
      addEventListener('pointermove', e => {
        const r = cv.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
        const inside = x > -100 && y > -100 && x < r.width + 100 && y < r.height + 100;
        hover.target = inside ? 1 : 0; if (inside) { hover.x = x; hover.y = y; }
        const now = performance.now();
        if (inside && prev) {
          const dt = Math.max(0.008, (now - prev.at) / 1000);
          const vx = (x - prev.x) / dt, vy = (y - prev.y) / dt;
          const sp = Math.hypot(vx, vy), k = sp > 2400 ? 2400 / sp : 1;
          if (Math.hypot(x - prev.x, y - prev.y) > 6) { trail.push({ x, y, vx: vx * k, vy: vy * k, at: now }); if (trail.length > 8) trail.shift(); prev = { x, y, at: now }; }
        } else prev = { x, y, at: now };
        kick();
      }, { passive: true });
      host.addEventListener('pointerdown', e => {
        if (e.target.closest('a,button,input,textarea,select,video,[data-reel]')) return;
        const r = cv.getBoundingClientRect();
        rings.push({ x: e.clientX - r.left, y: e.clientY - r.top, at: performance.now() }); if (rings.length > 3) rings.shift(); kick();
      });
    }
    size();
  };
})();
