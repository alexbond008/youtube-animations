// Shared helpers: palette, easing, text (with hand-drawn ≈ → ⋮ and superscripts), dot grid, counter.
const W = 1920, H = 1080, CX = 960, CY = 540;
const COL = {
  BG: '#0E0E10', CARD: '#16161A', CARD2: '#1C1C22', BORDER: '#2A2A30', TXT: '#F5F5F7', SEC: '#A1A1AA',
  OR: '#D97757', BLUE: '#4DA3FF', GREEN: '#3DDC97', RED: '#FF5A4E', AMB: '#F5B800', PUR: '#B48CFF',
  DIM: '#5A5A66', DOT: '#23232A', WIRE: '#3A3A44', GREY: '#8A8A94'
};
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eo5 = x => 1 - Math.pow(1 - clamp(x), 5);
const ei = x => Math.pow(clamp(x), 3);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const prog = (t, t0, d) => clamp((t - t0) / d);
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const frac = x => x - Math.floor(x);
function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
function mixHex(a, b, t) {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const c = s => Math.round(lerp((A >> s) & 255, (B >> s) & 255, t));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}
function alpha(ctx, a, fn) { if (a <= 0.001) return; const g = ctx.globalAlpha; ctx.globalAlpha = g * a; fn(); ctx.globalAlpha = g; }
function font(size, w = 600, mono = false) { return `${w} ${size}px ${mono ? '"JetBrains Mono"' : 'Inter'}`; }
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
const curScale = ctx => Math.abs(ctx.getTransform().a);
function glowOn(ctx, color, blur) { ctx.shadowColor = color; ctx.shadowBlur = Math.min(160, blur * curScale(ctx)); }
function glowOff(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; }
function card(ctx, x, y, w, h, r = 16, fill = COL.CARD, stroke = COL.BORDER, shadow = true) {
  if (shadow && curScale(ctx) < 3) { const k = curScale(ctx); ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 50 * k; ctx.shadowOffsetY = 18 * k; rrect(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); ctx.restore(); }
  rrect(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.lineWidth = 1.5; ctx.strokeStyle = stroke; ctx.stroke(); }
}

// ---------- rich text: '^{..}' superscript, ≈ → ⋮ drawn as vector shapes (latin font subset lacks them)
const SYMS = { '≈': 0.62, '→': 0.95, '⋮': 0.42 };
function tokensOf(s) {
  const out = []; let buf = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '^' && s[i + 1] === '{') {
      if (buf) out.push({ t: buf }), buf = '';
      const j = s.indexOf('}', i); out.push({ sup: s.slice(i + 2, j) }); i = j; continue;
    }
    if (SYMS[ch]) { if (buf) out.push({ t: buf }), buf = ''; out.push({ sym: ch }); continue; }
    buf += ch;
  }
  if (buf) out.push({ t: buf });
  return out;
}
function segW(ctx, seg, size, w, mono) {
  if (seg.t != null) { ctx.font = font(size, w, mono); return ctx.measureText(seg.t).width; }
  if (seg.sup != null) { ctx.font = font(size * 0.6, w, mono); let sw = 0; for (const c of seg.sup) sw += c === '−' ? (mono ? size * 0.36 : size * 0.6 * 0.62) : ctx.measureText(c).width; return sw + size * 0.04; }
  return size * (mono ? 0.6 : SYMS[seg.sym]);
}
function measure(ctx, s, o = {}) {
  const size = o.size || 40, w = o.w || (o.mono ? 700 : 600);
  let tw = 0; for (const seg of tokensOf(s)) tw += segW(ctx, seg, size, w, o.mono);
  return tw;
}
function drawSym(ctx, sym, x, y, size, sw, w) {
  const lw = size * (w >= 700 ? 0.085 : 0.07);
  ctx.save(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (sym === '≈') {
    const x0 = x + sw * 0.12, x1 = x + sw * 0.88, a = size * 0.055;
    for (const dy of [-0.45, -0.22]) {
      const yy = y + dy * size; ctx.beginPath(); ctx.moveTo(x0, yy + a);
      ctx.bezierCurveTo(lerp(x0, x1, .35), yy - a * 2.2, lerp(x0, x1, .65), yy + a * 2.2, x1, yy - a); ctx.stroke();
    }
  } else if (sym === '→') {
    const yy = y - size * 0.34, x0 = x + sw * 0.1, x1 = x + sw * 0.86, hh = size * 0.2;
    ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x1, yy); ctx.moveTo(x1 - hh, yy - hh); ctx.lineTo(x1, yy); ctx.lineTo(x1 - hh, yy + hh); ctx.stroke();
  } else if (sym === '⋮') {
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x + sw / 2, y - size * (0.12 + k * 0.27), size * 0.065, 0, 7); ctx.fill(); }
  }
  ctx.restore();
}
// text(ctx, str, x, y, {size, w, mono, fill, align, a})
function text(ctx, s, x, y, o = {}) {
  const size = o.size || 40, w = o.w || (o.mono ? 700 : 600), mono = !!o.mono;
  const segs = tokensOf(String(s));
  let tw = 0; const ws = segs.map(sg => { const v = segW(ctx, sg, size, w, mono); tw += v; return v; });
  let cx = x - (o.align === 'left' ? 0 : o.align === 'right' ? tw : tw / 2);
  const g = ctx.globalAlpha; if (o.a != null) ctx.globalAlpha = g * o.a;
  ctx.fillStyle = o.fill || COL.TXT; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  segs.forEach((sg, i) => {
    if (sg.t != null) { ctx.font = font(size, w, mono); ctx.fillText(sg.t, cx, y); }
    else if (sg.sup != null) {
      ctx.font = font(size * 0.6, w, mono); let sx = cx + size * 0.02;
      for (const c of sg.sup) {
        if (c === '−') { // draw the superscript minus as a bar (consistent weight in both fonts)
          const cw = mono ? size * 0.36 : size * 0.6 * 0.62;
          ctx.fillRect(sx + cw * 0.12, y - size * 0.64, cw * 0.76, size * 0.065); sx += cw;
        } else { ctx.fillText(c, sx, y - size * 0.42); sx += ctx.measureText(c).width; }
      }
    }
    else drawSym(ctx, sg.sym, cx, y, size, ws[i], w);
    cx += ws[i];
  });
  ctx.globalAlpha = g;
  return tw;
}

// ---------- infinite-zoom dot grid. F = zoom fixed point (screen), u = fractional octave [0,1)
function drawGrid(ctx, F, u) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = COL.BG; ctx.fillRect(0, 0, W, H);
  const layer = (scale, a, r) => {
    if (a <= 0.01) return;
    const p = 24 * scale;
    ctx.fillStyle = rgba('#2A2A33', a);
    // points F + (g - F)*scale, g = 12 + 24k
    const i0 = Math.floor(((0 - F.x) / scale + F.x - 12) / 24) - 1, i1 = Math.ceil(((W - F.x) / scale + F.x - 12) / 24) + 1;
    const j0 = Math.floor(((0 - F.y) / scale + F.y - 12) / 24) - 1, j1 = Math.ceil(((H - F.y) / scale + F.y - 12) / 24) + 1;
    ctx.beginPath();
    for (let i = i0; i <= i1; i++) {
      const x = F.x + (12 + 24 * i - F.x) * scale;
      if (x < -4 || x > W + 4) continue;
      for (let j = j0; j <= j1; j++) {
        const y = F.y + (12 + 24 * j - F.y) * scale;
        if (y < -4 || y > H + 4) continue;
        ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.2832);
      }
    }
    ctx.fill();
  };
  const sc = Math.pow(2, u);
  layer(sc, 1 - u * u, 1.25 * Math.sqrt(sc));
  layer(sc / 2, 1 - (1 - u) * (1 - u), 1.25 * Math.sqrt(sc / 2) * 1.0);
}
function vignette(ctx) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createRadialGradient(CX, CY, 620, CX, CY, 1150);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// ---------- level counter (top-right pill)
const LEVEL_NAMES = ['Prompt', 'Tokens', 'Vectors', 'Matrix maths', 'GPU', 'Logic', 'Transistor → electrons'];
function drawCounter(ctx, t, changes, opts = {}) {
  // changes: [[time, levelIndex1based], ...] sorted
  let cur = changes[0], prev = null;
  for (let i = 0; i < changes.length; i++) if (changes[i][0] <= t) { prev = i ? changes[i - 1] : null; cur = changes[i]; }
  const inA = opts.inA == null ? 1 : opts.inA;
  if (inA <= 0) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.font = font(34, 700);
  let maxW = 0; for (const n of LEVEL_NAMES) maxW = Math.max(maxW, measure(ctx, n, { size: 34, w: 700 }));
  const pw = Math.max(360, maxW + 64), ph = 116, px = 1800 - pw, py = 70;
  const p = t < cur[0] ? 1 : eo((t - cur[0]) / 0.3);
  alpha(ctx, inA, () => {
    ctx.save();
    ctx.translate(px + pw, py); ctx.scale(lerp(0.94, 1, inA), lerp(0.94, 1, inA)); ctx.translate(-px - pw, -py);
    card(ctx, px, py, pw, ph, 18, 'rgba(22,22,26,0.92)', COL.BORDER, true);
    // segments
    for (let k = 0; k < 7; k++) {
      const on = k + 1 <= cur[1];
      const sx = px + pw - 32 - (6 - k) * 26, sy = py + 30;
      const just = k + 1 === cur[1] ? p : 1;
      ctx.fillStyle = on ? rgba(COL.OR, lerp(0.25, 1, just)) : '#2E2E36';
      rrect(ctx, sx - 9, sy - 4, 18, 8, 4); ctx.fill();
    }
    ctx.save(); rrect(ctx, px, py, pw, ph, 18); ctx.clip();
    const drawRow = (lvl, dy, a) => {
      alpha(ctx, a, () => {
        text(ctx, 'LEVEL ' + lvl + ' / 7', px + 30, py + 44 + dy, { size: 22, mono: true, w: 700, fill: COL.OR, align: 'left' });
        text(ctx, LEVEL_NAMES[lvl - 1], px + 30, py + 92 + dy, { size: 34, w: 700, align: 'left' });
      });
    };
    if (prev && p < 1) { drawRow(prev[1], -70 * p, 1 - sm(0, 0.6, p)); drawRow(cur[1], 70 * (1 - p), sm(0.3, 1, p)); }
    else drawRow(cur[1], 0, 1);
    ctx.restore(); ctx.restore();
  });
}
function caption(ctx, s, a, y = 1000) {
  if (a <= 0) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  alpha(ctx, a, () => text(ctx, s, CX, y + 8 * (1 - a), { size: 34, w: 600, fill: COL.SEC }));
}
// Monotone cubic (Fritsch–Carlson) through keyframes [[t, v], ...]
function monotone(keys) {
  const n = keys.length, xs = keys.map(k => k[0]), ys = keys.map(k => k[1]);
  const d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const tau = 3 / Math.sqrt(s); m[i] = tau * a * d[i]; m[i + 1] = tau * b * d[i]; }
  }
  return t => {
    if (t <= xs[0]) return ys[0]; if (t >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (t > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], s = (t - xs[i]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * h * m[i + 1];
  };
}
