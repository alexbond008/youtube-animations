// Shared canvas toolkit for the lm clips (house look: #0E0E10 dotted canvas, #16161A cards, accent #D97757).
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


// ---------- text utils ----------
const _mctx = document.createElement('canvas').getContext('2d');
function measure(s, f) { _mctx.font = f; return _mctx.measureText(s).width; }
// token palette (faint flash colours), cycles per token index
const TOKC = ['#D97757', '#4DA3FF', '#3DDC97', '#F5B800', '#B48CFF'];
// show a token's leading space as a subtle middle dot
function tokLabel(s) { return s.replace(/^ /, '·').replace(/\n/g, '↵'); }

// ---------- generic chat window (NOT any real product's UI) ----------
function chatWindow(ctx, x, y, w, h, o = {}) {
  const { title = 'chat', alpha = 1 } = o;
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  card(ctx, x, y, w, h, { r: 20 });
  // title bar
  ctx.save(); rrPath(ctx, x, y, w, h, 20); ctx.clip();
  ctx.fillStyle = '#131317'; ctx.fillRect(x, y, w, 64);
  line(ctx, x, y + 64, x + w, y + 64, C.border, 1.5);
  ctx.restore();
  for (let i = 0; i < 3; i++) circle(ctx, x + 32 + i * 26, y + 32, 7, '#3A3A42');
  txt(ctx, title, x + w / 2, y + 33, { size: 24, weight: 600, color: C.txt2 });
  ctx.restore();
}
function inputBox(ctx, x, y, w, h, o = {}) {
  const { alpha = 1, glow = 0 } = o;
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  rrPath(ctx, x, y, w, h, 18); ctx.fillStyle = '#1E1E24'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = glow > 0 ? mixHex(C.border, C.or, glow) : C.border; ctx.stroke();
  ctx.restore();
}
function bubble(ctx, x, y, w, h, o = {}) {
  const { alpha = 1, fill = '#26262D' } = o;
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha; rrPath(ctx, x, y, w, h, 24); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
}
// small generic assistant mark: an orange ring with a dot (not any company's logo)
function botMark(ctx, x, y, r = 18, alpha = 1, pulse = 0) {
  ctx.save(); ctx.globalAlpha *= alpha;
  circle(ctx, x, y, r, hexA(C.or, 0.16), C.or, 2.5);
  circle(ctx, x, y, r * 0.32 * (1 + 0.25 * pulse), C.or);
  ctx.restore();
}
function cursorBlock(ctx, x, y, h, t, color = C.or, w = 4) {
  if (Math.floor(t * 2.2) % 2 === 1) return;
  ctx.fillStyle = color; ctx.fillRect(x, y - h / 2, w, h);
}
// a keyboard key; press in [0,1] pushes it down
function keycap(ctx, cx, cy, label, o = {}) {
  const { alpha = 1, press = 0, w = 190, h = 92, size = 34 } = o;
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  const d = 10 * (1 - press);
  rrPath(ctx, cx - w / 2, cy - h / 2 + 10, w, h, 16); ctx.fillStyle = '#0A0A0C'; ctx.fill();
  rrPath(ctx, cx - w / 2, cy - h / 2 + 10 - d, w, h, 16); ctx.fillStyle = mixHex('#24242B', C.or, press * 0.55); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = mixHex('#3A3A44', C.or, press); ctx.stroke();
  txt(ctx, label, cx, cy + 10 - d, { size, weight: 700, color: C.txt });
  ctx.restore();
}

// ---------- document camera (real PDF renders) ----------
// A "doc" is laid out in PDF points. Each page: {rect:[x0,y0,x1,y1], levels:[{img, rect}] coarse->fine}.
// cam = {cx, cy, z}: doc point at screen centre, z = screen px per point.
function camPath(keys, t) {
  // keys[0] = start state; later keys {at, dur, cx, cy, z} ease from the previous state (log-space zoom)
  let s = { cx: keys[0].cx, cy: keys[0].cy, z: keys[0].z };
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i], p = (k.ease || EIO)(prog(t, k.at, k.dur));
    if (p <= 0) break;
    s = { cx: lerp(s.cx, k.cx, p), cy: lerp(s.cy, k.cy, p), z: Math.exp(lerp(Math.log(s.z), Math.log(k.z), p)) };
  }
  return s;
}
const d2s = (cam, x, y) => [W / 2 + (x - cam.cx) * cam.z, H / 2 + (y - cam.cy) * cam.z];
function drawDoc(ctx, cam, pages, o = {}) {
  const { alpha = 1 } = o;
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  for (const pg of pages) {
    const [x0, y0] = d2s(cam, pg.rect[0], pg.rect[1]), [x1, y1] = d2s(cam, pg.rect[2], pg.rect[3]);
    if (x1 < 0 || x0 > W || y1 < 0 || y0 > H) continue;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 20;
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.restore();
    pg.levels.forEach((L, li) => {
      const ppt = L.img.naturalWidth / (L.rect[2] - L.rect[0]);
      if (li > 0 && cam.z < ppt * 0.28) return; // coarse level is enough
      const [a0, b0] = d2s(cam, L.rect[0], L.rect[1]), [a1, b1] = d2s(cam, L.rect[2], L.rect[3]);
      if (a1 < 0 || a0 > W || b1 < 0 || b0 > H) return;
      // draw only the visible sub-rectangle (keeps the resampler fast and sharp)
      const vx0 = Math.max(0, a0), vy0 = Math.max(0, b0), vx1 = Math.min(W, a1), vy1 = Math.min(H, b1);
      const sx = (vx0 - a0) / (a1 - a0) * L.img.naturalWidth, sy = (vy0 - b0) / (b1 - b0) * L.img.naturalHeight;
      const sw = (vx1 - vx0) / (a1 - a0) * L.img.naturalWidth, sh = (vy1 - vy0) / (b1 - b0) * L.img.naturalHeight;
      if (sw > 1 && sh > 1) ctx.drawImage(L.img, sx, sy, sw, sh, vx0, vy0, vx1 - vx0, vy1 - vy0);
    });
  }
  ctx.restore();
}
// highlighter sweep over a doc rect (pt), p = progress 0..1 from the left
function sweep(ctx, cam, r, p, o = {}) {
  const { color = C.amber, a = 0.34, pad = 1.6, alpha = 1 } = o;
  if (p <= 0 || alpha <= 0) return;
  const [x0, y0] = d2s(cam, r[0] - pad, r[1] - pad * 0.6), [x1, y1] = d2s(cam, r[2] + pad, r[3] + pad * 0.6);
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = alpha;
  rrPath(ctx, x0, y0, (x1 - x0) * clamp(p), y1 - y0, Math.min(8, (y1 - y0) * 0.2)); ctx.fillStyle = hexA(color, a + 0.18); ctx.fill();
  ctx.restore();
}
function pageLayout(names, gap = 28) { // stack PDF pages vertically (612x792 pt each)
  return names.map((lv, i) => ({ rect: [0, i * (792 + gap), 612, i * (792 + gap) + 792], levels: lv }));
}
function pill(ctx, x, y, s, o = {}) {
  const { size = 26, alpha = 1, color = C.txt, fill = 'rgba(22,22,26,0.92)', stroke = C.border, align = 'left', dot = null, weight = 600, fam = UI } = o;
  if (alpha <= 0) return;
  const w = measure(s, font(size, weight, fam)) + size * 1.3 + (dot ? size * 0.9 : 0), h = size * 1.9;
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6;
  rrPath(ctx, x0, y - h / 2, w, h, h / 2); ctx.fillStyle = fill; ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1.5; ctx.strokeStyle = stroke; ctx.stroke();
  let tx = x0 + size * 0.65;
  if (dot) { circle(ctx, tx + size * 0.2, y, size * 0.2, dot); tx += size * 0.9; }
  txt(ctx, s, tx, y + 1, { size, weight, color, align: 'left', fam });
  ctx.restore();
  return w;
}

// lay out tokens like streamed text: wraps at tokens that start with a space; "\n" inside a token breaks the line.
// returns [{s (drawn text), x, y, w, i}] relative to (0,0) = first baseline-middle; plus total lines.
function layoutTokens(tokens, f, maxW, lineH) {
  const out = []; let x = 0, y = 0;
  tokens.forEach((tk, i) => {
    const parts = tk.s.split('\n');
    parts.forEach((part, pi) => {
      if (pi > 0) { x = 0; y += lineH; }
      if (!part) return;
      let s = part;
      if (x === 0) s = s.replace(/^ /, '');
      let w = measure(s, f);
      if (x > 0 && x + w > maxW && part.startsWith(' ')) { x = 0; y += lineH; s = part.slice(1); w = measure(s, f); }
      out.push({ s, x, y, w, i });
      x += w;
    });
  });
  return { items: out, lines: Math.round(y / lineH) + 1 };
}
// draw laid-out tokens; reveal(i) -> seconds since token i appeared (<0 hidden). Flash colour then settle to white.
function drawStream(ctx, L, ox, oy, f, age, o = {}) {
  const { settle = 0.45, flashA = 0.30, color = C.txt, h = 46 } = o;
  ctx.save(); ctx.font = f; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  for (const it of L.items) {
    const a = age(it.i); if (a < 0) continue;
    const k = clamp(a / settle), c = TOKC[it.i % TOKC.length];
    const fa = flashA * (1 - EO(k));
    const lead = it.s.startsWith(' ') ? measure(' ', f) : 0;
    if (fa > 0.01) { ctx.save(); ctx.globalAlpha = fa; rrPath(ctx, ox + it.x + lead - 2, oy + it.y - h / 2, it.w - lead + 4, h, 6); ctx.fillStyle = c; ctx.fill(); ctx.restore(); }
    ctx.globalAlpha = clamp(a / 0.06);
    ctx.fillStyle = mixHex(c, color, EO(k));
    ctx.fillText(it.s, ox + it.x, oy + it.y);
  }
  ctx.restore();
}
