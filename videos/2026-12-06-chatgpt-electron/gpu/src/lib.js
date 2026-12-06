// Shared canvas helpers for the gpu scenes (AI layer of the house graphics spec).
// Every scene is deterministic: frame(t) redraws the whole canvas for time t (seconds).
const W = 1920, H = 1080;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const ctx = cv.getContext('2d');

const C = {
  bg: '#0E0E10', dot: '#23232A', card: '#16161A', card2: '#1C1C22', row: '#202027', border: '#2A2A30',
  edge: '#3A3A44', text: '#F5F5F7', sec: '#A1A1AA', dim: '#6B6B75', acc: '#D97757', blue: '#4DA3FF',
  green: '#3DDC97', red: '#FF5A4E', amber: '#F5B800', die: '#111115', pin: '#4A4A55',
};
const FR = 1001 / 30000;

// ---------- maths / easing ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, u) => a + (b - a) * u;
function bez(x1, y1, x2, y2) {
  return function (x) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 14; i++) {
      const cx = 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3 - x;
      const dx = 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t;
      if (Math.abs(dx) < 1e-6) break; t = clamp(t - cx / dx);
    }
    return 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  };
}
const ease = bez(.2, .8, .2, 1);
const easeIO = bez(.65, 0, .35, 1);
const easeIn = bez(.5, 0, .9, .4);
const prog = (t, s, d) => clamp((t - s) / d);
const E = (t, s, d) => ease(prog(t, s, d));
// entrance of d seconds that finishes exactly at `land`
const L_IN = (t, land, d = 0.33) => E(t, land - d, d);
// exit starting at s, lasting d (returns 1 -> 0)
const OUT = (t, s, d = 0.23) => 1 - E(t, s, d);
// deterministic hash noise in [0,1)
function hash(a, b = 0, c = 0) { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

function hex2rgb(h) { if (h[0] !== '#') return h.match(/[\d.]+/g).slice(0, 3).map(Number); const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function rgba(h, a) { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; }
function mix(a, b, u) { const A = hex2rgb(a), B = hex2rgb(b); u = clamp(u); return `rgb(${Math.round(lerp(A[0], B[0], u))},${Math.round(lerp(A[1], B[1], u))},${Math.round(lerp(A[2], B[2], u))})`; }

// ---------- background ----------
const bgC = document.createElement('canvas'); bgC.width = W; bgC.height = H;
(() => {
  const b = bgC.getContext('2d'); b.fillStyle = C.bg; b.fillRect(0, 0, W, H); b.fillStyle = C.dot;
  for (let y = 12; y < H; y += 24) for (let x = 12; x < W; x += 24) { b.beginPath(); b.arc(x, y, 1.2, 0, Math.PI * 2); b.fill(); }
})();
function bg() { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(bgC, 0, 0); }

// ---------- primitives ----------
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function card(x, y, w, h, o = {}) {
  const r = o.r ?? 16;
  ctx.save();
  if (o.shadow !== false) { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = o.blur ?? 60; ctx.shadowOffsetY = o.sy ?? 20; }
  rr(x, y, w, h, r); ctx.fillStyle = o.fill || C.card; ctx.fill();
  ctx.restore();
  if (o.stroke !== null) { ctx.save(); rr(x + .5, y + .5, w - 1, h - 1, r); ctx.lineWidth = o.lw || 1; ctx.strokeStyle = o.stroke || C.border; ctx.stroke(); ctx.restore(); }
}
function font(o) { return `${o.weight || 600} ${o.size || 32}px ${o.mono ? 'JBM' : 'Inter'}`; }
function text(s, x, y, o = {}) {
  ctx.save(); ctx.font = font(o); ctx.fillStyle = o.color || C.text; ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.base || 'alphabetic'; ctx.letterSpacing = (o.ls || 0) + 'px';
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.fillText(s, x, y); const w = ctx.measureText(s).width; ctx.restore(); return w;
}
function measure(s, o = {}) { ctx.save(); ctx.font = font(o); ctx.letterSpacing = (o.ls || 0) + 'px'; const w = ctx.measureText(s).width; ctx.restore(); return w; }
// rounded pill centred on (cx,cy); returns its width
function pill(s, cx, cy, o = {}) {
  const size = o.size || 30, pad = o.pad ?? size * 0.75, tw = measure(s, o), dotW = o.dot ? size * 0.9 : 0;
  const w = tw + pad * 2 + dotW, h = o.h || size * 1.9;
  ctx.save();
  if (o.shadow) { ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; }
  rr(cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fillStyle = o.fill || C.row; ctx.fill(); ctx.restore();
  if (o.stroke) { ctx.save(); rr(cx - w / 2, cy - h / 2, w, h, h / 2); ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw || 2; ctx.stroke(); ctx.restore(); }
  if (o.dot) { ctx.save(); ctx.fillStyle = o.dot; ctx.beginPath(); ctx.arc(cx - w / 2 + pad + size * 0.25, cy, size * 0.22, 0, 7); ctx.fill(); ctx.restore(); }
  text(s, cx - w / 2 + pad + dotW, cy + size * 0.36, Object.assign({}, o, { align: 'left' }));
  return w;
}
// scale 0.92->1 + fade around (cx,cy)
function pop(p, cx, cy, fn, s0 = 0.92) {
  if (p <= 0.001) return;
  ctx.save(); ctx.translate(cx, cy); const s = lerp(s0, 1, p); ctx.scale(s, s); ctx.translate(-cx, -cy);
  ctx.globalAlpha *= clamp(p); fn(); ctx.restore();
}
function fade(a, fn) { if (a <= 0.001) return; ctx.save(); ctx.globalAlpha *= clamp(a); fn(); ctx.restore(); }
function line(x1, y1, x2, y2, col, lw = 2, dash = null, off = 0) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
  if (dash) { ctx.setLineDash(dash); ctx.lineDashOffset = off; }
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
}
function glow(cx, cy, r, col, a) {
  if (a <= 0.001) return;
  ctx.save(); const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, rgba(col, 0.45 * a)); g.addColorStop(0.5, rgba(col, 0.13 * a)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2); ctx.restore();
}

// ---------- icons (64-unit box, stroked) ----------
const ICON = {
  branch: ['M22 21 V43', 'M44 27 C44 38 22 34 22 43', { c: [22, 16, 5] }, { c: [22, 48, 5] }, { c: [44, 22, 5] }],
  file: ['M20 10 H38 L46 18 V54 H20 Z', 'M38 10 V18 H46', 'M26 29 H40', 'M26 37 H40', 'M26 45 H34'],
  globe: [{ c: [32, 32, 18] }, 'M32 14 C22 24 22 40 32 50', 'M32 14 C42 24 42 40 32 50', 'M14 32 H50', 'M17 23 H47', 'M17 41 H47'],
  sigma: ['M44 14 H20 L34 32 L20 50 H44'],
  pencil: ['M14 50 L18 38 L42 14 L50 22 L26 46 Z', 'M38 18 L46 26', 'M18 38 L26 46'],
  paper: ['M12 8 H44 V56 H12 Z', 'M18 18 H38', 'M18 26 H38', 'M18 34 H32'],
  gamepad: ['M18 22 H46 C54 22 58 30 58 38 C58 46 54 50 49 50 C44 50 42 44 38 42 H26 C22 44 20 50 15 50 C10 50 6 46 6 38 C6 30 10 22 18 22 Z', 'M17 31 V41', 'M12 36 H22', { c: [44, 32, 2.6, 1] }, { c: [50, 38, 2.6, 1] }],
  net: [{ c: [12, 18, 4] }, { c: [12, 46, 4] }, { c: [32, 12, 4] }, { c: [32, 32, 4] }, { c: [32, 52, 4] }, { c: [52, 32, 4] },
    'M16 18 L28 12', 'M16 18 L28 32', 'M16 18 L28 52', 'M16 46 L28 12', 'M16 46 L28 32', 'M16 46 L28 52', 'M36 12 L48 32', 'M36 32 L48 32', 'M36 52 L48 32'],
  check: ['M16 33 L27 44 L48 21'],
  cross: ['M19 19 L45 45', 'M45 19 L19 45'],
  play: ['M22 16 L48 32 L22 48 Z'],
  image: ['M10 14 H54 V50 H10 Z', 'M10 44 L24 30 L34 40 L42 32 L54 44', { c: [42, 22, 4] }],
};
function icon(kind, x, y, size, col, lw = 3.4) {
  ctx.save(); ctx.translate(x, y); const s = size / 64; ctx.scale(s, s);
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw / s;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const p of ICON[kind]) {
    if (typeof p === 'string') ctx.stroke(new Path2D(p));
    else { ctx.beginPath(); ctx.arc(p.c[0], p.c[1], p.c[2], 0, 7); if (p.c[3]) ctx.fill(); else ctx.stroke(); }
  }
  ctx.restore();
}

// ---------- chips ----------
// Generic chip package with pins on all four sides. Returns the inner die rect.
function chipPackage(x, y, w, h, o = {}) {
  const pinL = o.pinL ?? 16, pinW = o.pinW ?? 8, n = o.pins ?? 14;
  ctx.save(); ctx.fillStyle = o.pinCol || C.pin;
  for (let i = 0; i < n; i++) {
    const fx = x + 40 + (w - 80) * (i + 0.5) / n, fy = y + 40 + (h - 80) * (i + 0.5) / n;
    ctx.fillRect(fx - pinW / 2, y - pinL, pinW, pinL); ctx.fillRect(fx - pinW / 2, y + h, pinW, pinL);
    ctx.fillRect(x - pinL, fy - pinW / 2, pinL, pinW); ctx.fillRect(x + w, fy - pinW / 2, pinL, pinW);
  }
  ctx.restore();
  card(x, y, w, h, { fill: o.fill || '#19191E', r: o.r ?? 22, stroke: o.stroke || C.edge, lw: o.lw || 2 });
  const ins = o.inset ?? 34;
  const d = { x: x + ins, y: y + ins, w: w - ins * 2, h: h - ins * 2 };
  rr(d.x, d.y, d.w, d.h, 10); ctx.fillStyle = C.die; ctx.fill();
  ctx.save(); rr(d.x + .5, d.y + .5, d.w - 1, d.h - 1, 10); ctx.strokeStyle = o.dieStroke || '#2C2C34'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
  // pin-1 marker
  ctx.save(); ctx.fillStyle = C.edge; ctx.beginPath(); ctx.arc(x + 18, y + 18, 5, 0, 7); ctx.fill(); ctx.restore();
  return d;
}

// GPU die full of tiny cores grouped in clusters. lit(gi, gj, i, j) -> 0..1 (gi/gj = global core coords).
// Returns geometry {cols, rows, pitch, core, ox, oy, cx(i), cy(j)}.
function gpuCores(d, o = {}) {
  const core = o.core ?? 6, gap = o.gap ?? 2, per = o.per ?? 8, cgap = o.cgap ?? 10, pad = o.pad ?? 16;
  const pitch = core + gap, cl = per * pitch - gap + cgap;
  const ncx = Math.floor((d.w - pad * 2 + cgap) / cl), ncy = Math.floor((d.h - pad * 2 + cgap) / cl);
  const totW = ncx * cl - cgap, totH = ncy * cl - cgap;
  const ox = d.x + (d.w - totW) / 2, oy = d.y + (d.h - totH) / 2;
  const cols = ncx * per, rows = ncy * per;
  const cx = (gi) => ox + Math.floor(gi / per) * cl + (gi % per) * pitch;
  const cy = (gj) => oy + Math.floor(gj / per) * cl + (gj % per) * pitch;
  // cluster backplates
  ctx.save(); ctx.fillStyle = '#17171C';
  for (let a = 0; a < ncx; a++) for (let b = 0; b < ncy; b++) { rr(ox + a * cl - 4, oy + b * cl - 4, per * pitch - gap + 8, per * pitch - gap + 8, 4); ctx.fill(); }
  ctx.restore();
  const L = 12, buckets = Array.from({ length: L + 1 }, () => new Path2D());
  const lit = o.lit || (() => 0);
  for (let gj = 0; gj < rows; gj++) for (let gi = 0; gi < cols; gi++) {
    const v = clamp(lit(gi, gj)); const k = Math.round(v * L);
    buckets[k].rect(cx(gi), cy(gj), core, core);
  }
  const base = o.base || '#2A2A33', hot = o.hot || C.acc;
  for (let k = 0; k <= L; k++) { ctx.fillStyle = mix(base, hot, k / L); ctx.fill(buckets[k]); }
  return { cols, rows, pitch, core, ox, oy, cx, cy, ncx, ncy, per, cl, count: cols * rows };
}

// Mini "matrix multiply" tile: [3x3] x [3x3]
function mmTile(x, y, w, h, o = {}) {
  card(x, y, w, h, { r: 9, fill: o.fill || C.card2, stroke: o.stroke || C.border, lw: o.lw || 1.5, shadow: o.shadow ?? false });
  const g = Math.min(w * 0.3, h * 0.62) / 3, cy0 = y + h / 2 - g * 1.5 + g / 2;
  const col = o.dot || C.sec;
  const blk = (bx) => { ctx.fillStyle = col; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(bx + i * g, cy0 + j * g, g * 0.24, 0, 7); ctx.fill(); } };
  ctx.save();
  blk(x + w * 0.5 - g * 3.6); blk(x + w * 0.5 + g * 1.6);
  ctx.strokeStyle = o.x || C.acc; ctx.lineWidth = Math.max(2, g * 0.22); ctx.lineCap = 'round';
  const mx = x + w / 2, my = y + h / 2, s = g * 0.38;
  ctx.beginPath(); ctx.moveTo(mx - s, my - s); ctx.lineTo(mx + s, my + s); ctx.moveTo(mx + s, my - s); ctx.lineTo(mx - s, my + s); ctx.stroke();
  ctx.restore();
}

// Square brackets drawn progressively (p 0..1) around a rect
function brackets(x, y, w, h, p, col = C.text, lw = 6, arm = 26) {
  if (p <= 0) return;
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'square'; ctx.lineJoin = 'miter';
  const seg = (pts) => {
    // total length
    let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    let rem = L * p; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length && rem > 0; i++) {
      const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], l = Math.hypot(dx, dy), u = Math.min(1, rem / l);
      ctx.lineTo(pts[i - 1][0] + dx * u, pts[i - 1][1] + dy * u); rem -= l;
    }
    ctx.stroke();
  };
  seg([[x + arm, y], [x, y], [x, y + h], [x + arm, y + h]]);
  seg([[x + w - arm, y], [x + w, y], [x + w, y + h], [x + w - arm, y + h]]);
  ctx.restore();
}

function fontsReady() {
  return (async () => {
    await Promise.all(['400', '500', '600', '700', '800'].map(w => document.fonts.load(w + ' 20px Inter'))
      .concat([document.fonts.load('400 20px JBM'), document.fonts.load('500 20px JBM')]));
    await document.fonts.ready; return true;
  })();
}
function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
