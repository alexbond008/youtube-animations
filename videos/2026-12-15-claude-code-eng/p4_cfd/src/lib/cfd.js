// cfd.js: decode the sampled solver fields, colour maps, field images, streamlines, streak particles.
// Shared by the interactive page (inlined) and the animation scenes. No dependencies.
const CFD = (() => {
  const U_INF = 50;
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function gunzip(u8) {
    const r = new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip')));
    return new Uint8Array(await r.arrayBuffer());
  }
  async function dec16(s, n, scale) { // base64(gzip(int16 delta)) -> Float32
    const raw = await gunzip(b64(s)); const d = new Int16Array(raw.buffer, raw.byteOffset, n);
    const out = new Float32Array(n); let acc = 0;
    for (let i = 0; i < n; i++) { acc = ((acc + d[i]) << 16) >> 16; out[i] = acc / scale; }
    return out;
  }
  // F = fields.json. Returns {nx, ny, x0, yTop, dx, cases:[{alpha, cp, u, v, mask}]}
  async function decode(F) {
    const n = F.nx * F.ny, cases = [];
    for (const f of F.fields) {
      const [cp, u, v] = await Promise.all([dec16(f.cp, n, F.scale.cp), dec16(f.u, n, F.scale.u), dec16(f.v, n, F.scale.v)]);
      const bits = b64(f.mask), mask = new Uint8Array(n);
      for (let i = 0; i < n; i++) mask[i] = (bits[i >> 3] >> (7 - (i & 7))) & 1;
      cases.push({ alpha: f.alpha, cp, u, v, mask });
    }
    return { nx: F.nx, ny: F.ny, x0: F.x0, yTop: F.y0_top, dx: F.dx, pivot: F.pivot, cases };
  }

  // ---- colour maps -------------------------------------------------------------------------------
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const ramp = (stops) => { const c = stops.map(hex); return (t) => { t = Math.max(0, Math.min(1, t)) * (c.length - 1); const i = Math.min(c.length - 2, Math.floor(t)), f = t - i;
    return [c[i][0] + (c[i + 1][0] - c[i][0]) * f, c[i][1] + (c[i + 1][1] - c[i][1]) * f, c[i][2] + (c[i + 1][2] - c[i][2]) * f]; }; };
  // inferno (perceptually uniform, matplotlib), 10 evenly spaced stops
  const inferno = ramp(['#000004', '#1b0c41', '#4a0c6b', '#781c6d', '#a52c60', '#cf4446', '#ed6925', '#fb9b06', '#f7d13d', '#fcffa4']);
  // diverging, dark centre: suction = blue, over-pressure = orange; lightness rises monotonically on both sides
  const cold = ramp(['#17171d', '#1b2f52', '#1f4f8f', '#2f7fd6', '#6cb6f5', '#c4e6ff']);
  const warm = ramp(['#17171d', '#4a2418', '#8a3f25', '#D97757', '#f2ab7c', '#ffe3bd']);
  const MAPS = {
    // speed in m/s, 0..90
    velocity: { min: 0, max: 90, unit: 'm/s', title: 'Speed', ticks: [0, 25, 50, 75, 90], color: (v) => inferno(v / 90), fmt: (v) => String(v) },
    // pressure coefficient, -3..+1 (each side uses its full ramp)
    pressure: { min: -3, max: 1, unit: 'Cp', title: 'Pressure coefficient', ticks: [-3, -2, -1, 0, 1], color: (c) => (c < 0 ? cold(Math.pow(Math.min(1, -c / 3), 0.75)) : warm(Math.pow(Math.min(1, c), 0.75))),
      fmt: (v) => (v > 0 ? '+' + v : v < 0 ? '−' + (-v) : '0') },
  };
  const css = (c) => 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';

  // field -> canvas at grid resolution (upscale with drawImage smoothing)
  function fieldCanvas(D, ci, kind) {
    const key = kind + ci; D._img = D._img || {}; if (D._img[key]) return D._img[key];
    const c = document.createElement('canvas'); c.width = D.nx; c.height = D.ny; const g = c.getContext('2d');
    const im = g.createImageData(D.nx, D.ny), k = D.cases[ci], m = MAPS[kind], n = D.nx * D.ny;
    for (let i = 0; i < n; i++) { const val = kind === 'velocity' ? Math.hypot(k.u[i], k.v[i]) * U_INF : k.cp[i]; const col = m.color(val);
      im.data[4 * i] = col[0]; im.data[4 * i + 1] = col[1]; im.data[4 * i + 2] = col[2]; im.data[4 * i + 3] = 255; }
    g.putImageData(im, 0, 0); return (D._img[key] = c);
  }
  // legend: vertical or horizontal bar drawn with the same mapping
  function legendCanvas(kind, w, h, vertical) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), m = MAPS[kind], n = vertical ? h : w;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), val = m.min + (m.max - m.min) * (vertical ? 1 - t : t); g.fillStyle = css(m.color(val)); if (vertical) g.fillRect(0, i, w, 1); else g.fillRect(i, 0, 1, h); }
    return c;
  }

  // ---- sampling ----------------------------------------------------------------------------------
  function sampler(D, ci) { // (x,y) metres, wind frame -> {u,v (fraction of U_inf), inside}
    const k = D.cases[ci], { nx, ny, x0, yTop, dx } = D;
    return (x, y) => { const fx = (x - x0) / dx - 0.5, fy = (yTop - y) / dx - 0.5;
      if (fx < 0 || fy < 0 || fx > nx - 1.001 || fy > ny - 1.001) return null;
      const i = fx | 0, j = fy | 0, a = fx - i, b = fy - j, p = j * nx + i;
      if (k.mask[p] && k.mask[p + 1] && k.mask[p + nx] && k.mask[p + nx + 1]) return { u: 0, v: 0, inside: true };
      const w00 = (1 - a) * (1 - b), w10 = a * (1 - b), w01 = (1 - a) * b, w11 = a * b;
      return { u: k.u[p] * w00 + k.u[p + 1] * w10 + k.u[p + nx] * w01 + k.u[p + nx + 1] * w11,
        v: k.v[p] * w00 + k.v[p + 1] * w10 + k.v[p + nx] * w01 + k.v[p + nx + 1] * w11, inside: false }; };
  }
  function streamlines(D, ci, n = 22, pad = 0.04) {
    const key = 'sl' + ci + '_' + n; D._sl = D._sl || {}; if (D._sl[key]) return D._sl[key];
    const S = sampler(D, ci), H = D.ny * D.dx, x1 = D.x0 + D.nx * D.dx, out = [], h = D.dx * 0.6;
    for (let s = 0; s < n; s++) { let x = D.x0 + D.dx, y = D.yTop - H * (pad + (1 - 2 * pad) * (s + 0.5) / n); const L = [[x, y]];
      for (let it = 0; it < 4000; it++) { const a = S(x, y); if (!a || a.inside) break; let m = Math.hypot(a.u, a.v); if (m < 0.02) break;
        const b = S(x + 0.5 * h * a.u / m, y + 0.5 * h * a.v / m); if (!b || b.inside) break; m = Math.hypot(b.u, b.v); if (m < 0.02) break;
        x += h * b.u / m; y += h * b.v / m; if (x > x1 - D.dx) break; L.push([x, y]); }
      out.push(L); }
    return (D._sl[key] = out);
  }
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // streak particles advected by the solved velocity field (visual time scale: slow motion)
  class Particles {
    constructor(D, { n = 900, seed = 7, trail = 12, slow = 1 / 45, life = [1.6, 3.4] } = {}) {
      this.D = D; this.n = n; this.R = rng(seed); this.trail = trail; this.slow = slow; this.life = life;
      this.W = D.nx * D.dx; this.H = D.ny * D.dx; this.p = [];
      for (let i = 0; i < n; i++) { this.p.push(this.spawn({})); this.p[i].age = this.R() * this.p[i].life; }
    }
    spawn(q) { const D = this.D; q.x = D.x0 + this.R() * this.W; q.y = D.yTop - this.R() * this.H; q.age = 0; q.life = this.life[0] + this.R() * (this.life[1] - this.life[0]); q.t = []; return q; }
    // ci: case index, or [ci0, ci1, w] to blend two solved cases; speed: 0..1 multiplier
    step(dt, ci, speed = 1) {
      const D = this.D, blend = Array.isArray(ci), S0 = sampler(D, blend ? ci[0] : ci), S1 = blend ? sampler(D, ci[1]) : null, w = blend ? ci[2] : 0;
      const k = U_INF * this.slow * speed * dt;
      for (const q of this.p) {
        const a = S0(q.x, q.y); if (!a || a.inside) { this.spawn(q); continue; }
        let u = a.u, v = a.v; if (S1) { const b = S1(q.x, q.y); if (b && !b.inside) { u += (b.u - u) * w; v += (b.v - v) * w; } }
        q.t.push(q.x, q.y); if (q.t.length > 2 * this.trail) q.t.splice(0, 2);
        q.x += u * k; q.y += v * k; q.sp = Math.hypot(u, v); q.age += dt; if (q.age > q.life) this.spawn(q);
      }
    }
    // V: {ox, oy, s, x0, yTop}  screen = ox + (x - x0) * s
    draw(g, V, { color = '255,255,255', alpha = 0.55, width = 1.6 } = {}) {
      g.lineCap = 'round'; g.lineWidth = width;
      for (const q of this.p) { const m = q.t.length; if (m < 4) continue; const fade = Math.min(1, q.age / 0.35, (q.life - q.age) / 0.35);
        if (fade <= 0) continue;
        for (let seg = 0; seg < 3; seg++) { const i0 = Math.floor((m / 2 - 1) * seg / 3) * 2, i1 = Math.floor((m / 2 - 1) * (seg + 1) / 3) * 2; if (i1 <= i0) continue;
          g.strokeStyle = 'rgba(' + color + ',' + (alpha * fade * (seg + 1) / 3).toFixed(3) + ')'; g.beginPath();
          g.moveTo(V.ox + (q.t[i0] - V.x0) * V.s, V.oy + (V.yTop - q.t[i0 + 1]) * V.s);
          for (let i = i0 + 2; i <= i1; i += 2) g.lineTo(V.ox + (q.t[i] - V.x0) * V.s, V.oy + (V.yTop - q.t[i + 1]) * V.s);
          if (seg === 2) g.lineTo(V.ox + (q.x - V.x0) * V.s, V.oy + (V.yTop - q.y) * V.s);
          g.stroke(); }
      }
    }
  }
  // body-frame outline -> wind frame at any angle (deg), pitched about the quarter chord
  function pitched(outline, alphaDeg, pivot) { const r = alphaDeg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return outline.map(([x, y]) => { const dx = x - pivot[0], dy = y - pivot[1]; return [pivot[0] + c * dx + s * dy, pivot[1] - s * dx + c * dy]; }); }
  return { U_INF, decode, MAPS, css, fieldCanvas, legendCanvas, sampler, streamlines, Particles, pitched, rng, inferno };
})();
if (typeof window !== 'undefined') window.CFD = CFD;
