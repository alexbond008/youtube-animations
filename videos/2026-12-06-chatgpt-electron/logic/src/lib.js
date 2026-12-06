// Shared drawing kit for the "logic" concept animations (canvas 2D, frame-stepped).
// House look: #0E0E10 dotted canvas, #16161A cards r16, accent #D97757, Inter + JetBrains Mono.
const W = 1920, H = 1080, FPS = 30000 / 1001;
const C = {
  bg: '#0E0E10', dot: '#23232A', card: '#16161A', border: '#2A2A30', text: '#F5F5F7', sub: '#A1A1AA',
  acc: '#D97757', blue: '#4DA3FF', green: '#3DDC97', red: '#FF5A4E', amber: '#F5B800',
  off: '#4A4A55', dim: '#2E2E36',
};

// ---------- math / easing ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
function cubicBezier(p1x, p1y, p2x, p2y) {
  const cx = 3 * p1x, bx = 3 * (p2x - p1x) - cx, ax = 1 - cx - bx;
  const cy = 3 * p1y, by = 3 * (p2y - p1y) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t, sy = (t) => ((ay * t + by) * t + cy) * t;
  return (x) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 30; i++) { const v = sx(t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return sy(t);
  };
}
const EO = cubicBezier(0.2, 0.8, 0.2, 1);      // house entrance ease-out
const EIO = cubicBezier(0.65, 0, 0.35, 1);     // in-out for moves / zooms
const EI = cubicBezier(0.5, 0, 0.75, 0);       // exits
const P = (t, a, b) => clamp((t - a) / (b - a));
const ENTER = 0.36;  // ~11 frames
const EXIT = 0.24;   // ~7 frames
const ein = (t, a, d = ENTER) => EO(P(t, a, a + d));
const eout = (t, a, d = EXIT) => 1 - EI(P(t, a, a + d));
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

// ---------- background ----------
let _bgCanvas = null;
function bg(ctx) {
  if (!_bgCanvas) {
    _bgCanvas = document.createElement('canvas'); _bgCanvas.width = W; _bgCanvas.height = H;
    const b = _bgCanvas.getContext('2d');
    b.fillStyle = C.bg; b.fillRect(0, 0, W, H);
    b.fillStyle = C.dot;
    for (let y = 12; y < H; y += 24) for (let x = 12; x < W; x += 24) { b.beginPath(); b.arc(x, y, 1.2, 0, Math.PI * 2); b.fill(); }
  }
  ctx.drawImage(_bgCanvas, 0, 0);
}

// ---------- primitives ----------
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function card(ctx, x, y, w, h, o = {}) {
  const { r = 16, fill = C.card, stroke = C.border, lw = 1, shadow = true, alpha = 1 } = o;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 20; }
  rr(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
  ctx.shadowColor = 'transparent';
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
  ctx.restore();
}
function font(size, weight = 600, fam = 'Inter') { return `${weight} ${size}px ${fam === 'mono' ? '"JetBrains Mono"' : 'Inter'}`; }
function txt(ctx, s, x, y, o = {}) {
  const { size = 32, weight = 600, fam = 'Inter', color = C.text, align = 'left', base = 'alphabetic', alpha = 1, ls = 0, glow = 0 } = o;
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.font = font(size, weight, fam); ctx.textAlign = align; ctx.textBaseline = base; ctx.fillStyle = color;
  ctx.letterSpacing = ls + 'px';
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  ctx.fillText(s, x, y);
  ctx.restore();
}
function tw(ctx, s, size, weight = 600, fam = 'Inter', ls = 0) {
  ctx.save(); ctx.font = font(size, weight, fam); ctx.letterSpacing = ls + 'px'; const w = ctx.measureText(s).width; ctx.restore(); return w;
}
// Scale-pop (0.92 -> 1 + fade) around a pivot; returns false if invisible.
function pop(ctx, t, t0, cx, cy, fn, o = {}) {
  const { d = ENTER, out = null, outD = EXIT, from = 0.92 } = o;
  let a = ein(t, t0, d);
  if (out != null) a *= eout(t, out, outD);
  if (a <= 0.001) return false;
  const s = lerp(from, 1, ein(t, t0, d));
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
  fn(a); ctx.restore(); return true;
}
function pill(ctx, s, cx, cy, o = {}) {
  const { size = 30, weight = 600, fam = 'Inter', color = C.text, fill = C.card, stroke = C.border, padX = 22, h = size * 1.75, glow = 0 } = o;
  const w = tw(ctx, s, size, weight, fam) + padX * 2;
  ctx.save();
  if (glow) { ctx.shadowColor = stroke; ctx.shadowBlur = glow; }
  rr(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = stroke; ctx.stroke();
  ctx.restore();
  txt(ctx, s, cx, cy + 1, { size, weight, fam, color, align: 'center', base: 'middle' });
  return w;
}

// polyline helpers
function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
function polyAt(pts, d) {
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (d <= l) { const k = l ? d / l : 0; return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]; }
    d -= l;
  }
  return pts[pts.length - 1];
}
function polyPath(ctx, pts, prog = 1) {
  const L = polyLen(pts) * clamp(prog); let d = 0;
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (d + l >= L) { const k = l ? (L - d) / l : 0; ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)); return; }
    ctx.lineTo(pts[i][0], pts[i][1]); d += l;
  }
}
// A logic wire. level: 0..1 (blend off -> on colour). prog: draw-in fraction.
function wire(ctx, pts, level = 0, o = {}) {
  const { lw = 5, prog = 1, alpha = 1, onColor = C.acc, offColor = C.off } = o;
  if (prog <= 0 || alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = lw;
  polyPath(ctx, pts, prog); ctx.strokeStyle = offColor; ctx.stroke();
  if (level > 0.001) {
    ctx.globalAlpha *= level; ctx.shadowColor = onColor; ctx.shadowBlur = 18; ctx.strokeStyle = onColor; polyPath(ctx, pts, prog); ctx.stroke();
  }
  ctx.restore();
}
function arrowEnd(ctx, pts, size = 16, color = C.off, alpha = 1) {
  const [x1, y1] = pts[pts.length - 2], [x2, y2] = pts[pts.length - 1], a = Math.atan2(y2 - y1, x2 - x1);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x2, y2); ctx.rotate(a); ctx.beginPath();
  ctx.moveTo(2, 0); ctx.lineTo(-size, -size * 0.6); ctx.lineTo(-size, size * 0.6); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.restore();
}
function jdot(ctx, x, y, level = 0, r = 7, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = C.off; ctx.fill();
  if (level > 0) { ctx.globalAlpha *= level; ctx.fillStyle = C.acc; ctx.shadowColor = C.acc; ctx.shadowBlur = 14; ctx.fill(); }
  ctx.restore();
}
// Lit level -> colour string mix
function mixCol(a, b, k) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(k)))).join(',')})`;
}

// ---------- standard (ANSI distinctive-shape) logic gates ----------
// Box (x, y, w, h); inputs on the left, output on the right. Returns pin endpoints (with leads of length L).
function gatePath(ctx, type, x, y, w, h) {
  ctx.beginPath();
  if (type === 'AND' || type === 'NAND') {
    const bw = (type === 'NAND' ? w - h * 0.16 : w) - h / 2;
    ctx.moveTo(x, y); ctx.lineTo(x + bw, y); ctx.arc(x + bw, y + h / 2, h / 2, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x, y + h); ctx.closePath();
  } else if (type === 'OR' || type === 'XOR' || type === 'NOR') {
    const ox = type === 'XOR' ? w * 0.13 : 0, ww = (type === 'NOR' ? w - h * 0.16 : w) - ox, xx = x + ox;
    ctx.moveTo(xx, y);
    ctx.quadraticCurveTo(xx + ww * 0.55, y, xx + ww, y + h / 2);
    ctx.quadraticCurveTo(xx + ww * 0.55, y + h, xx, y + h);
    ctx.quadraticCurveTo(xx + ww * 0.25, y + h / 2, xx, y);
    ctx.closePath();
  } else if (type === 'NOT') {
    const tw_ = w - h * 0.2;
    ctx.moveTo(x, y + h * 0.12); ctx.lineTo(x + tw_, y + h / 2); ctx.lineTo(x, y + h * 0.88); ctx.closePath();
  }
}
function gate(ctx, type, x, y, w, h, o = {}) {
  const { lw = 5, stroke = C.text, fill = '#1B1B21', glow = 0, glowColor = C.acc, alpha = 1, outLevel = 0, inLevels = [0, 0], L = w * 0.28, leads = true, wireLw = 5 } = o;
  const two = type !== 'NOT';
  const ys = two ? [y + h * 0.28, y + h * 0.72] : [y + h / 2];
  const bodyX = (yy) => {
    if (type === 'OR' || type === 'XOR' || type === 'NOR') {
      const s = (yy - y) / h, ox = type === 'XOR' ? w * 0.13 : 0, ww = (type === 'NOR' ? w - h * 0.16 : w) - ox;
      return x + (type === 'OR' || type === 'NOR' ? 0 : 0) + 0.5 * s * (1 - s) * ww;  // XOR: leads end on the outer curve
    }
    return x;
  };
  const ins = ys.map((yy) => ({ x: x - L, y: yy, bx: bodyX(yy) }));
  const out = { x: x + w + L, y: y + h / 2, bx: x + w };
  ctx.save(); ctx.globalAlpha *= alpha;
  if (leads) {
    ins.forEach((p, i) => wire(ctx, [[p.x, p.y], [p.bx, p.y]], inLevels[i] || 0, { lw: wireLw }));
    wire(ctx, [[out.bx, out.y], [out.x, out.y]], outLevel, { lw: wireLw });
  }
  gatePath(ctx, type, x, y, w, h);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineJoin = 'round'; ctx.lineWidth = lw;
  if (glow > 0) { ctx.save(); ctx.shadowColor = glowColor; ctx.shadowBlur = 30 * glow; ctx.strokeStyle = mixCol(stroke, glowColor, glow); ctx.stroke(); ctx.restore(); }
  else { ctx.strokeStyle = stroke; ctx.stroke(); }
  const sc = glow > 0 ? mixCol(stroke, glowColor, glow) : stroke;
  if (type === 'XOR') { // extra back curve
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + (w - w * 0.13) * 0.25, y + h / 2, x, y + h); ctx.strokeStyle = sc; ctx.stroke();
  }
  if (type === 'NAND' || type === 'NOT' || type === 'NOR') { // output bubble
    const r = h * 0.08, bx = x + w - r; ctx.beginPath(); ctx.arc(bx, y + h / 2, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = sc; ctx.stroke();
  }
  ctx.restore();
  return { ins, out };
}

// ---------- MOSFET symbol (digital style: pMOS has a gate bubble) ----------
// Vertical: terminals top (cx+40s, cy-80s), bottom (cx+40s, cy+80s), gate (cx-80s, cy).
function mos(ctx, cx, cy, s = 1, o = {}) {
  const { type = 'n', on = 0, gateLevel = 0, gateGlow = 0, alpha = 1, lw = 5, color = C.text, termLevel = null } = o;
  const k = (v) => v * s;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const tl = termLevel == null ? on : termLevel;
  // drain/source stubs
  wire(ctx, [[cx, cy - k(30)], [cx + k(40), cy - k(30)], [cx + k(40), cy - k(80)]], tl, { lw: lw * s * 0.9 });
  wire(ctx, [[cx, cy + k(30)], [cx + k(40), cy + k(30)], [cx + k(40), cy + k(80)]], tl, { lw: lw * s * 0.9 });
  // channel
  ctx.lineWidth = k(lw * 1.2);
  ctx.beginPath(); ctx.moveTo(cx, cy - k(42)); ctx.lineTo(cx, cy + k(42));
  ctx.strokeStyle = color; ctx.stroke();
  if (on > 0) { ctx.save(); ctx.globalAlpha *= on; ctx.shadowColor = C.acc; ctx.shadowBlur = 26; ctx.strokeStyle = C.acc; ctx.stroke(); ctx.restore(); }
  // gate plate
  const gcol = gateGlow > 0 ? mixCol(color, C.amber, gateGlow) : color;
  ctx.lineWidth = k(lw);
  ctx.save(); if (gateGlow > 0) { ctx.shadowColor = C.amber; ctx.shadowBlur = 30 * gateGlow; }
  ctx.beginPath(); ctx.moveTo(cx - k(18), cy - k(36)); ctx.lineTo(cx - k(18), cy + k(36)); ctx.strokeStyle = gcol; ctx.stroke();
  ctx.restore();
  // gate lead (+ bubble for pMOS)
  let leadStart = cx - k(18);
  if (type === 'p') {
    const r = k(8); ctx.beginPath(); ctx.arc(cx - k(18) - r - k(3), cy, r, 0, Math.PI * 2); ctx.lineWidth = k(lw * 0.8); ctx.strokeStyle = gcol; ctx.stroke();
    leadStart = cx - k(18) - 2 * r - k(3);
  }
  wire(ctx, [[cx - k(80), cy], [leadStart, cy]], gateLevel, { lw: lw * s * 0.9 });
  if (gateGlow > 0) { ctx.save(); ctx.globalAlpha *= gateGlow; ctx.lineWidth = lw * s * 0.9; ctx.strokeStyle = C.amber; ctx.shadowColor = C.amber; ctx.shadowBlur = 20; ctx.beginPath(); ctx.moveTo(cx - k(80), cy); ctx.lineTo(leadStart, cy); ctx.stroke(); ctx.restore(); }
  ctx.restore();
  return { top: { x: cx + k(40), y: cy - k(80) }, bot: { x: cx + k(40), y: cy + k(80) }, g: { x: cx - k(80), y: cy } };
}
function groundSym(ctx, x, y, s = 1, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.strokeStyle = C.text; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
  [[26, 0], [17, 9], [8, 18]].forEach(([hw, dy]) => { ctx.beginPath(); ctx.moveTo(x - hw * s, y + dy * s); ctx.lineTo(x + hw * s, y + dy * s); ctx.stroke(); });
  ctx.restore();
}

// ---------- scene plumbing ----------
let _ctx = null;
window.drawFrame = (t) => { const ctx = _ctx; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; bg(ctx); window.SCENE.draw(ctx, t); };
window.initScene = async () => {
  const faces = [
    ['Inter', 'Inter-Regular.woff2', '400'], ['Inter', 'Inter-Medium.woff2', '500'], ['Inter', 'Inter-SemiBold.woff2', '600'],
    ['Inter', 'Inter-Bold.woff2', '700'], ['Inter', 'Inter-ExtraBold.woff2', '800'],
    ['JetBrains Mono', 'JetBrainsMono-Regular.woff2', '400'], ['JetBrains Mono', 'JetBrainsMono-Medium.woff2', '500'],
  ];
  for (const [fam, file, wt] of faces) { const f = new FontFace(fam, `url(fonts/${file})`, { weight: wt }); await f.load(); document.fonts.add(f); }
  await document.fonts.ready;
  _ctx = document.getElementById('c').getContext('2d');
  if (window.SCENE.init) window.SCENE.init();
  window.READY = true;
};

// Step schedule [[t, v], ...] -> value with a short crossfade (for logic levels).
function sched(t, list, fade = 0.08) {
  let v = list[0][1];
  for (let i = 1; i < list.length; i++) {
    const [ti, vi] = list[i];
    if (t >= ti) v = lerp(list[i - 1][1] === undefined ? v : v, vi, clamp((t - ti) / fade));
  }
  return v;
}

// Text with a subscript, e.g. vsub(ctx, 'V', 'DD', x, y, {...}). align: left|right|center.
function vsub(ctx, main, sub, x, y, o = {}) {
  const { size = 32, weight = 700, color = C.text, align = 'left', alpha = 1, fam = 'Inter' } = o;
  const ss = size * 0.62, w1 = tw(ctx, main, size, weight, fam), w2 = tw(ctx, sub, ss, weight, fam), w = w1 + w2 + 1;
  const x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  txt(ctx, main, x0, y, { size, weight, color, alpha, fam });
  txt(ctx, sub, x0 + w1 + 1, y + size * 0.22, { size: ss, weight, color, alpha, fam });
  return w;
}
