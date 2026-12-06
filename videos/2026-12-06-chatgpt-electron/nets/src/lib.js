// Shared canvas toolkit for the nets clips (house look: #0E0E10 dotted canvas, #16161A cards, accent #D97757).
// Everything is a pure function of time t (seconds) so frames can be rendered in any order.
const W = 1920, H = 1080, FPS = 30000 / 1001;
const C = {
  bg: '#0E0E10', dot: '#23232A', card: '#16161A', card2: '#1C1C21', border: '#2A2A30',
  txt: '#F5F5F7', txt2: '#A1A1AA', txt3: '#6B6B75',
  or: '#D97757', blue: '#4DA3FF', green: '#3DDC97', red: '#FF5A4E', amber: '#F5B800',
};
const UI = 'Inter', MONO = 'JetBrains Mono', MATH = 'STIX Two Text';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    x = clamp(x); let t = x;
    for (let i = 0; i < 8; i++) { const d = dx(t); if (Math.abs(d) < 1e-6) break; t -= (sx(t) - x) / d; }
    return sy(clamp(t));
  };
}
const EO = bezier(0.2, 0.8, 0.2, 1);      // house entrance ease
const EIO = bezier(0.65, 0, 0.35, 1);     // in-out for moves
const prog = (t, t0, d) => clamp((t - t0) / d);
const eo = (t, t0, d = 0.36) => EO(prog(t, t0, d));
const eio = (t, t0, d) => EIO(prog(t, t0, d));
// fade in at t0 over din, fade out at t1 over dout
const life = (t, t0, din, t1 = 1e9, dout = 0.24) => eo(t, t0, din) * (1 - EO(prog(t, t1, dout)));

function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// deterministic hash noise in [0,1)
function hash(...n) { let h = 2166136261; for (const v of n) { h ^= (v * 1000003) | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; } return ((h >>> 0) % 100000) / 100000; }

function hexA(hex, a) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}
function mixHex(h1, h2, t) {
  const p = (h, i) => parseInt(h.slice(i, i + 2), 16);
  const c = [1, 3, 5].map((i) => Math.round(lerp(p(h1, i), p(h2, i), clamp(t))));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

// ---------- background ----------
let _bg = null;
function bgCanvas() {
  if (_bg) return _bg;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
  const grad = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.55);
  grad.addColorStop(0, 'rgba(217,119,87,0.035)'); grad.addColorStop(1, 'rgba(217,119,87,0)');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  g.fillStyle = C.dot;
  for (let x = 12; x < W; x += 24) for (let y = 12; y < H; y += 24) { g.beginPath(); g.arc(x, y, 1.2, 0, Math.PI * 2); g.fill(); }
  _bg = c; return c;
}
function drawBG(ctx) { ctx.drawImage(bgCanvas(), 0, 0); }

// ---------- primitives ----------
function rrPath(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function card(ctx, x, y, w, h, o = {}) {
  const { r = 16, fill = C.card, stroke = C.border, alpha = 1, shadow = true, lw = 1.5, glow = null } = o;
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 20; }
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 40; ctx.shadowOffsetY = 0; }
  rrPath(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
  ctx.shadowColor = 'transparent';
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
  ctx.restore();
}
function font(size, weight = 700, fam = UI, italic = false) { return `${italic ? 'italic ' : ''}${weight} ${size}px "${fam}"`; }
function txt(ctx, s, x, y, o = {}) {
  const { size = 40, weight = 700, fam = UI, color = C.txt, align = 'center', base = 'middle', alpha = 1, scale = 1, italic = false, ls = 0 } = o;
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); if (scale !== 1) ctx.scale(scale, scale);
  ctx.font = font(size, weight, fam, italic); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base;
  if (ls) ctx.letterSpacing = ls + 'px';
  ctx.fillText(s, 0, 0); ctx.restore();
}
function circle(ctx, x, y, r, fill, stroke, lw = 2) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}
function line(ctx, x1, y1, x2, y2, color, lw = 2, dash = null, dashOff = 0) {
  ctx.save(); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  if (dash) { ctx.setLineDash(dash); ctx.lineDashOffset = dashOff; } ctx.stroke(); ctx.restore();
}
function arrow(ctx, x1, y1, x2, y2, color, lw = 3, head = 14) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  line(ctx, x1, y1, x2 - Math.cos(a) * head * 0.6, y2 - Math.sin(a) * head * 0.6, color, lw);
  ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(a - 0.45), y2 - head * Math.sin(a - 0.45));
  ctx.lineTo(x2 - head * Math.cos(a + 0.45), y2 - head * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill(); ctx.restore();
}
// square brackets around a box
function brackets(ctx, x, y, w, h, color = C.txt2, lw = 3, serif = 12) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'square';
  ctx.beginPath(); ctx.moveTo(x + serif, y); ctx.lineTo(x, y); ctx.lineTo(x, y + h); ctx.lineTo(x + serif, y + h);
  ctx.moveTo(x + w - serif, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - serif, y + h); ctx.stroke(); ctx.restore();
}

// ---------- maths typesetting ----------
// Markup: single latin letters -> italic; known words upright; _x / _{..} subscript; ^x superscript;
// [or:...] colours a group (or|blue|green|red|amber|txt2). Greek σ is italic.
const FUNCS = ['tanh', 'ReLU', 'loss', 'max', 'sin'];
function mathLayout(ctx, str, size, baseColor = C.txt) {
  const items = []; let x = 0;
  const push = (s, o) => {
    const sz = o.sub || o.sup ? size * 0.62 : size;
    const f = font(sz, o.bold ? 600 : 400, o.ui ? UI : MATH, o.it);
    ctx.font = f; const w = ctx.measureText(s).width;
    items.push({ s, f, x, w, dy: o.sub ? size * 0.22 : o.sup ? -size * 0.38 : 0, color: o.color, key: o.key });
    x += w + (o.it ? size * 0.02 : 0);
  };
  const parse = (s, color) => {
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === '[') { const j = s.indexOf(':', i), k = s.indexOf(']', j); const cname = s.slice(i + 1, j); parse(s.slice(j + 1, k), C[cname] || cname); i = k + 1; continue; }
      if (ch === '_' || ch === '^') {
        let g; if (s[i + 1] === '{') { const k = s.indexOf('}', i); g = s.slice(i + 2, k); i = k + 1; } else { g = s[i + 1]; i += 2; }
        for (const c of g) push(c, { sub: ch === '_', sup: ch === '^', it: /[a-zA-Z]/.test(c), color }); continue;
      }
      const fw = FUNCS.find((f) => s.startsWith(f, i));
      if (fw) { push(fw, { color, it: false }); i += fw.length; continue; }
      if (/[a-zA-Zσ]/.test(ch)) { push(ch, { it: true, color }); i++; continue; }
      if (ch === ' ') { x += size * 0.22; i++; continue; }
      if ('=+−·×'.includes(ch)) { x += size * 0.04; push(ch, { color }); x += size * 0.04; i++; continue; }
      push(ch, { color }); i++;
    }
  };
  parse(str, baseColor);
  return { items, w: x };
}
function drawMath(ctx, str, x, y, o = {}) {
  const { size = 64, color = C.txt, align = 'center', alpha = 1, scale = 1 } = o;
  if (alpha <= 0) return 0;
  ctx.save(); const L = mathLayout(ctx, str, size, color);
  const ox = align === 'center' ? -L.w / 2 : align === 'right' ? -L.w : 0;
  ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(scale, scale); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  for (const it of L.items) { ctx.font = it.f; ctx.fillStyle = it.color; ctx.fillText(it.s, ox + it.x, it.dy); }
  ctx.restore(); return L.w;
}
function mathWidth(ctx, str, size) { ctx.save(); const w = mathLayout(ctx, str, size).w; ctx.restore(); return w; }

// ---------- network geometry ----------
function netNodes(layers, x0, x1, yc, gap) {
  return layers.map((n, li) => {
    const x = layers.length === 1 ? x0 : lerp(x0, x1, li / (layers.length - 1));
    return Array.from({ length: n }, (_, k) => ({ x, y: yc + (k - (n - 1) / 2) * gap, li, k }));
  });
}

// a small plot frame mapping data coords -> pixels
function plotFrame(px, py, pw, ph, xr, yr) {
  return { px, py, pw, ph, X: (v) => px + ((v - xr[0]) / (xr[1] - xr[0])) * pw, Y: (v) => py + ph - ((v - yr[0]) / (yr[1] - yr[0])) * ph };
}
function drawAxes(ctx, P, alpha = 1, color = '#3A3A44') {
  ctx.save(); ctx.globalAlpha *= alpha; line(ctx, P.px, P.py + P.ph / 2, P.px + P.pw, P.py + P.ph / 2, color, 2);
  line(ctx, P.px + P.pw / 2, P.py, P.px + P.pw / 2, P.py + P.ph, color, 2); ctx.restore();
}
function drawCurve(ctx, P, f, x0, x1, o = {}) {
  const { color = C.or, lw = 5, alpha = 1, n = 240, upto = 1, glow = true } = o;
  if (alpha <= 0 || upto <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.beginPath();
  const xe = lerp(x0, x1, upto);
  for (let i = 0; i <= n; i++) { const v = lerp(x0, xe, i / n); const X = P.X(v), Y = P.Y(f(v)); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (glow) { ctx.shadowColor = hexA(color, 0.6); ctx.shadowBlur = 18; }
  ctx.stroke(); ctx.restore();
}
function fmt(v, d = 2) { const s = Math.abs(v).toFixed(d); return (v < 0 ? '−' : '') + s; }
function fmtS(v, d = 2) { return (v < 0 ? '−' : '+') + Math.abs(v).toFixed(d); }
