// Shared helpers for the p34_concepts family. Every clip exposes window.setT(t) (seconds),
// a pure function of t, so render.js can frame-step it deterministically.
(function () {
  function bez(x1, y1, x2, y2) {
    return x => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let lo = 0, hi = 1, t = x;
      for (let i = 0; i < 32; i++) { t = (lo + hi) / 2; const cx = 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3; if (cx < x) lo = t; else hi = t; }
      return 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
    };
  }
  const EO = bez(.2, .8, .2, 1), EIO = bez(.65, 0, .35, 1), LIN = x => Math.max(0, Math.min(1, x));
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  const P = (t, t0, d, e = EO) => e(cl((t - t0) / d));
  const $ = id => document.getElementById(id);
  const ENTER = 10 / 29.97, EXIT = 7 / 29.97;

  // Pop an element in (opacity + scale 0.92->1, optional rise), optionally out. o.base = extra transform prefix.
  function pop(el, t, t0, o = {}) {
    if (typeof el === 'string') el = $(el);
    const d = o.d ?? ENTER, p = P(t, t0, d);
    let op = p, sc = lerp(o.s ?? 0.92, 1, p), ty = lerp(o.y ?? 0, 0, p);
    if (o.out != null) { const q = P(t, o.out, o.od ?? EXIT); op *= 1 - q; sc *= lerp(1, o.os ?? 0.96, q); }
    el.style.opacity = op * (o.op ?? 1);
    el.style.visibility = op <= 0.001 ? 'hidden' : 'visible';
    el.style.transform = `${o.base || ''} translateY(${ty}px) scale(${sc})`;
    return p;
  }
  function fade(el, t, t0, d = ENTER, to = 1) { if (typeof el === 'string') el = $(el); const p = P(t, t0, d); el.style.opacity = p * to; return p; }
  // Stroke draw-on for an SVG path/line/polyline (p 0..1)
  function draw(el, p) {
    if (typeof el === 'string') el = $(el);
    if (el._L == null) { el._L = el.getTotalLength() + 1; el.style.strokeDasharray = `${el._L} ${el._L}`; }
    el.style.strokeDashoffset = el._L * (1 - cl(p));
    el.style.opacity = p > 0 ? 1 : 0;
  }
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  // Typewriter with block cursor (blinks 1 Hz once idle). cursorUntil: hide cursor after this time.
  function typeText(el, text, t, t0, cps = 32, cursorUntil = Infinity) {
    if (typeof el === 'string') el = $(el);
    const n = Math.floor(cl((t - t0) * cps, 0, text.length));
    const done = n >= text.length, tDone = t0 + text.length / cps;
    const showCur = t >= t0 && t < cursorUntil && (!done || Math.floor((t - tDone) * 2) % 2 === 0);
    el.innerHTML = esc(text.slice(0, n)) + `<span class="cursor" style="opacity:${showCur ? 1 : 0}"></span>`;
    return n / text.length;
  }
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, p) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], cl(p)))).join(',')})`; };
  // Smooth deterministic "noise": sum of incommensurate sines
  function noise(x, t, seed = 0) {
    return (Math.sin(x * 0.173 + t * 23.1 + seed) * 0.42 + Math.sin(x * 0.391 - t * 31.7 + seed * 2.1) * 0.3 +
      Math.sin(x * 0.0731 + t * 11.3 + seed * 3.7) * 0.18 + Math.sin(x * 0.887 + t * 47.9 + seed * 1.3) * 0.22);
  }
  // Generic person avatar (no likeness): head + shoulders in a circle
  function avatar(size, c = '#A1A1AA', bg = '#1E1E24', ring = '#2A2A30', rw = 2, face = '') {
    const id = 'av' + Math.random().toString(36).slice(2, 8);
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64"><defs><clipPath id="${id}"><circle cx="32" cy="32" r="30"/></clipPath></defs>
      <circle cx="32" cy="32" r="30" fill="${bg}"/>
      <g clip-path="url(#${id})"><circle cx="32" cy="25" r="11" fill="${c}"/><path d="M10 60c2-13 11-20 22-20s20 7 22 20z" fill="${c}"/></g>${face}
      <circle cx="32" cy="32" r="30" fill="none" stroke="${ring}" stroke-width="${rw}"/></svg>`;
  }
  const ICON = {
    check: (c = 'currentColor', s = 34, w = 4) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M4.5 12.5l5 5L19.5 7" fill="none" stroke="${c}" stroke-width="${w * 24 / s * 0.9}" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    cross: (c = 'currentColor', s = 34, w = 4) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="${c}" stroke-width="${w * 24 / s * 0.9}" stroke-linecap="round"/></svg>`,
    dot: (c, s = 14) => `<svg width="${s}" height="${s}" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="${c}"/></svg>`,
  };
  window.L = { bez, EO, EIO, LIN, cl, lerp, P, $, pop, fade, draw, typeText, mix, noise, avatar, ICON, ENTER, EXIT, FPS: 30000 / 1001 };
})();
