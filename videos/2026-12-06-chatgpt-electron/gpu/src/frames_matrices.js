// frames_matrices: an original voxel landscape on a monitor (FPS climbs to 144 at 9.5 s), frames peel off
// into a flipbook ("very very very quickly" ~24 s), then cut-zoom: image -> pixels -> R,G,B numbers ->
// brackets make it a matrix (32.5 s); colour returns on "pixels" (37 s).
const T = {
  mon: 0.3, gpuCard: 7.8, fps0: 8.6, fps144: 9.5, gpuOut: 14.25, slide: 14.6,
  snaps: [17.6, 20.6], flip0: 22.8, flipFast: 24.0, flipSlow: 28.8, flipStop: 30.0, ips: 24.2,
  cut1: 30.3, box: 30.45, cut2: 31.0, nums: 31.3, brk: 32.2, mono: 33.2, colour: 36.6, scan: 37.6, end: 41.2,
};
const DURATION = T.end + 1;

// ---------------- voxel world (generic, original)
function vnoise(x, y, s = 11) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, sm = (u) => u * u * (3 - 2 * u);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, sm(xf)), lerp(c, d, sm(xf)), sm(yf));
}
const HC = new Map();
function hgt(I, J) {
  const k = I * 100003 + J; let v = HC.get(k); if (v !== undefined) return v;
  const n = 0.72 * vnoise(I * 0.075 + 3.1, J * 0.075 + 7.3) + 0.28 * vnoise(I * 0.21, J * 0.21, 5);
  v = Math.floor(n * 11 - 3.2); HC.set(k, v); return v;
}
const TOP = { water: '#3E8EDB', sand: '#E2CF8A', grass: '#6DBE45', grass2: '#5AAE3C', forest: '#4C963A', stone: '#9C9CA4', snow: '#EEF2F6', trunk: '#7A5230', leaf: '#3F8A34' };
function shade(hex, k) { const [r, g, b] = hex2rgb(hex); return `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`; }
function cellKind(h, I, J) {
  if (h < 1) return 'water'; if (h === 1) return 'sand';
  if (h <= 3) return hash(I, J, 3) < 0.5 ? 'grass' : 'grass2';
  if (h <= 5) return 'forest'; if (h === 6) return 'stone'; return 'snow';
}
const effH = (h) => (h < 1 ? 0.75 : h);
// draw world into canvas g (w x h) at scene time tau
function drawWorld(g, w, h, tau) {
  const a = 24 * w / 960, b = a / 2, ch = a;
  const u = 20 + tau * 1.15, v = 12 + tau * 0.42;
  g.fillStyle = '#2D6FB5'; g.fillRect(0, 0, w, h);
  const fu = Math.floor(u), fv = Math.floor(v);
  const R = 46;
  const P = (li, lj, z) => [w / 2 + (li - lj) * a, h / 2 + (li + lj) * b - z * ch + 3 * ch];
  const quad = (pts, col) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fillStyle = col; g.fill(); };
  // prism with footprint scaled by k around the cell centre, from z0 to z1; leftD/rightD = depth of side faces
  function prism(li, lj, k, z1, dl, dr, col) {
    const c0 = (1 - k) / 2, c1 = 1 - c0;
    const A = P(li + c0, lj + c0, z1), B = P(li + c1, lj + c0, z1), Cc = P(li + c1, lj + c1, z1), D = P(li + c0, lj + c1, z1);
    if (dl > 0) quad([D, Cc, [Cc[0], Cc[1] + dl * ch], [D[0], D[1] + dl * ch]], shade(col, 0.74));
    if (dr > 0) quad([B, Cc, [Cc[0], Cc[1] + dr * ch], [B[0], B[1] + dr * ch]], shade(col, 0.58));
    quad([A, B, Cc, D], col);
    g.strokeStyle = 'rgba(0,0,0,0.10)'; g.lineWidth = Math.max(1, a / 24);
    g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(Cc[0], Cc[1]); g.lineTo(D[0], D[1]); g.closePath(); g.stroke();
  }
  for (let S = (fu + fv) - 2 * R; S <= (fu + fv) + 2 * R; S++) {
    for (let I = fu - R; I <= fu + R; I++) {
      const J = S - I; if (J < fv - R || J > fv + R) continue;
      const li = I - u, lj = J - v;
      if (Math.abs(li - lj) > w / 2 / a + 2) continue;
      const sy = h / 2 + (li + lj) * b + 3 * ch;
      if (sy < -10 * ch - 20 || sy > h + 4 * ch) continue;
      const hh = hgt(I, J), kind = cellKind(hh, I, J), z = effH(hh);
      const zl = effH(hgt(I, J + 1)), zr = effH(hgt(I + 1, J));
      prism(li, lj, 1, z, Math.max(0, z - zl) + (sy > h - 4 * ch ? 4 : 0), Math.max(0, z - zr) + (sy > h - 4 * ch ? 4 : 0), TOP[kind]);
      if (kind === 'water') { // little ripple
        const rp = 0.5 + 0.5 * Math.sin(tau * 2.2 + I * 0.9 + J * 0.6);
        if (rp > 0.85) { const p = P(li + 0.3, lj + 0.5, z); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(p[0] - a * 0.3, p[1] - 1, a * 0.6, Math.max(2, a / 10)); }
      }
      if ((kind === 'grass' || kind === 'grass2' || kind === 'forest') && hash(I, J, 7) < (kind === 'forest' ? 0.16 : 0.06)) {
        prism(li, lj, 0.34, z + 1.6, 1.6, 1.6, TOP.trunk);
        prism(li, lj, 1.0, z + 3.4, 1.8, 1.8, TOP.leaf);
        prism(li, lj, 0.5, z + 4.1, 0.7, 0.7, shade(TOP.leaf, 1.12));
      }
    }
  }
  // clouds: flat white slabs drifting above everything
  const cz = 12.5;
  for (let S = (fu + fv) - 2 * R; S <= (fu + fv) + 2 * R + 30; S++) {
    for (let I = fu - R; I <= fu + R + 15; I++) {
      const J = S - I; if (J < fv - R || J > fv + R + 15) continue;
      const li = I - u, lj = J - v; if (Math.abs(li - lj) > w / 2 / a + 2) continue;
      const sy = h / 2 + (li + lj) * b + 3 * ch - cz * ch; if (sy < -40 || sy > h + 40) continue;
      if (vnoise((I - tau * 0.9) * 0.17, J * 0.17, 21) < 0.8) continue;
      g.globalAlpha = 0.8; prism(li, lj, 1, cz, 0.6, 0.6, '#FFFFFF'); g.globalAlpha = 1;
    }
  }
}

// ---------------- offscreen canvases
const SW = 960, SH = 540;
const live = document.createElement('canvas'); live.width = SW; live.height = SH; const lg = live.getContext('2d');
const PGW = 600, PGH = 338;
const pageCache = new Map();
function pageCanvas(tau) {
  const key = tau.toFixed(3); if (pageCache.has(key)) return pageCache.get(key);
  const c = document.createElement('canvas'); c.width = PGW; c.height = PGH; drawWorld(c.getContext('2d'), PGW, PGH, tau);
  if (pageCache.size > 40) pageCache.delete(pageCache.keys().next().value);
  pageCache.set(key, c); return c;
}
const snapCache = new Map();
function snapCanvas(tau) { // full-res frozen screen for the deliberate snapshots
  const key = tau.toFixed(3); if (snapCache.has(key)) return snapCache.get(key);
  const c = document.createElement('canvas'); c.width = SW; c.height = SH; drawWorld(c.getContext('2d'), SW, SH, tau); snapCache.set(key, c); return c;
}

// flipbook page counter N(t)
const NT = []; // sampled at 1 ms
(() => {
  let N = 0;
  const rate = (t) => {
    if (t < T.flip0) return 0;
    if (t < T.flipFast) return lerp(2, 14, easeIO(prog(t, T.flip0, T.flipFast - T.flip0)));
    if (t < T.flipSlow) return 14;
    return 14 * (1 - easeIO(prog(t, T.flipSlow, T.flipStop - T.flipSlow)));
  };
  for (let i = 0; i <= 42000; i++) { NT.push(N); N += rate(i / 1000) / 1000; }
  const end = NT[NT.length - 1], K = Math.ceil(end) / end; for (let i = 0; i < NT.length; i++) NT[i] *= K;
})();
const Nf = (t) => NT[clamp(Math.round(t * 1000), 0, NT.length - 1)];
const N_END = Math.round(Nf(40));
let TAU_F = 60; // chosen in init(): the most colourful stopping frame
const pageTau = (n) => TAU_F - (N_END - n) * 0.12;

// big image + pixel grid
const BIG = { x: 320, y: 150, w: 1280, h: 720 };
const big = document.createElement('canvas'); big.width = BIG.w; big.height = BIG.h;
const GC = 9, GR = 5;
let REG = null, PIX = [];
const CELLW = 140, CELLH = 116, CGAP = 8;
const GRID = { w: GC * CELLW + (GC - 1) * CGAP, h: GR * CELLH + (GR - 1) * CGAP };
GRID.x = (W - GRID.w) / 2; GRID.y = 250;
function classify(v) {
  const [r, g, b] = v;
  if (b > g + 25 && b > r + 40) return 'water';
  if (r > 190 && g > 175 && b < 170) return 'sand';
  if (r > 200 && g > 200 && b > 200) return 'white';
  if (g > r + 40 && g > 125) return 'grass';
  if (g > r + 15) return 'tree';
  if (r > 100 && g < r) return 'trunk';
  return 'grey';
}
function bestWindow(img, iw, ih, B) {
  const rw = GC * B, rh = GR * B;
  const avg = (x0, y0) => { let r = 0, g = 0, b = 0, n = 0; const st = Math.max(1, B >> 2); for (let y = y0; y < y0 + B; y += st) for (let x = x0; x < x0 + B; x += st) { const i = (y * iw + x) * 4; r += img[i]; g += img[i + 1]; b += img[i + 2]; n++; } return [r / n, g / n, b / n].map(Math.round); };
  let best = { score: -1 };
  for (let y0 = Math.round(ih * 0.22); y0 <= ih * 0.78 - rh; y0 += B) for (let x0 = Math.round(iw * 0.22); x0 <= iw * 0.78 - rw; x0 += B) {
    const cols = []; for (let j = 0; j < GR; j++) for (let i = 0; i < GC; i++) cols.push(avg(x0 + i * B, y0 + j * B));
    const cl = cols.map(classify); const kinds = new Set(cl);
    const nW = cl.filter(c => c === 'white' || c === 'grey').length;
    const m = [0, 1, 2].map(c => cols.reduce((s, v) => s + v[c], 0) / cols.length);
    const varc = cols.reduce((s, v) => s + (v[0] - m[0]) ** 2 + (v[1] - m[1]) ** 2 + (v[2] - m[2]) ** 2, 0) / cols.length;
    const score = kinds.size * 1000 + (kinds.has('water') ? 800 : 0) + (kinds.has('sand') ? 500 : 0) - nW * 120 + varc / 10;
    if (score > best.score) best = { score, x: x0, y: y0, w: rw, h: rh, cols };
  }
  return best;
}
function init() {
  // choose the stopping frame: scan candidate scene times at half res
  const tc = document.createElement('canvas'); tc.width = BIG.w / 2; tc.height = BIG.h / 2; const tg = tc.getContext('2d');
  let bestTau = 60, bestS = -1;
  for (let tau = 40; tau <= 80; tau += 2) {
    drawWorld(tg, tc.width, tc.height, tau);
    const r = bestWindow(tg.getImageData(0, 0, tc.width, tc.height).data, tc.width, tc.height, 11);
    if (r.score > bestS) { bestS = r.score; bestTau = tau; }
  }
  TAU_F = bestTau;
  const bg2 = big.getContext('2d'); drawWorld(bg2, BIG.w, BIG.h, TAU_F);
  const r = bestWindow(bg2.getImageData(0, 0, BIG.w, BIG.h).data, BIG.w, BIG.h, 22);
  REG = { x: r.x, y: r.y, w: r.w, h: r.h }; PIX = r.cols;
}

function hud(g, t) {
  // FPS readout + frame-time graph (top-left of the game screen)
  const fpsNow = fpsAt(t);
  g.save();
  g.fillStyle = 'rgba(10,10,14,0.72)'; g.beginPath(); g.roundRect(18, 18, 236, 112, 12); g.fill();
  g.font = '700 22px JBM'; g.fillStyle = '#A1A1AA'; g.letterSpacing = '2px'; g.fillText('FPS', 34, 52); g.letterSpacing = '0px';
  const good = t >= T.fps144;
  g.font = '500 46px JBM'; g.fillStyle = good ? C.green : (fpsNow < 40 ? C.red : C.amber);
  g.fillText(String(Math.round(fpsNow)), 96, 60);
  // frame time sparkline
  g.strokeStyle = good ? C.green : C.red; g.lineWidth = 2.5; g.beginPath();
  for (let k = 0; k < 40; k++) {
    const ts = t - (39 - k) * 0.08, ok = ts >= T.fps144;
    const ft = ok ? 7 + hash(Math.floor(ts * 12.5), 3) * 1.5 : 28 + hash(Math.floor(ts * 12.5), 4) * 45;
    const x = 34 + k * 5, y = 116 - Math.min(40, ft * 0.5);
    k ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();
  // crosshair
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(SW / 2 - 14, SH / 2); g.lineTo(SW / 2 - 5, SH / 2); g.moveTo(SW / 2 + 5, SH / 2); g.lineTo(SW / 2 + 14, SH / 2);
  g.moveTo(SW / 2, SH / 2 - 14); g.lineTo(SW / 2, SH / 2 - 5); g.moveTo(SW / 2, SH / 2 + 5); g.lineTo(SW / 2, SH / 2 + 14); g.stroke();
  g.restore();
}
function fpsAt(t) {
  if (t < T.fps0) return 20 + 7 * hash(Math.floor(t * 4), 9);
  if (t < T.fps144) return lerp(24, 144, easeIO(prog(t, T.fps0, T.fps144 - T.fps0)));
  return 144;
}
function sceneTau(t) { // laggy (quantised) until the FPS climbs
  if (t < T.fps0) { const f = 9; return Math.floor(t * f) / f; }
  if (t < T.fps144) { const f = lerp(9, 30, prog(t, T.fps0, T.fps144 - T.fps0)); return Math.floor(t * f) / f; }
  return t;
}

// monitor transform
const MON = { cx: 960, sy: 140 }; // screen top y
function monT(t) { const u = easeIO(prog(t, T.slide, 0.7)); return { cx: lerp(960, 640, u), s: lerp(1, 0.85, u) }; }
function screenRect(t) { const m = monT(t); const cy = MON.sy + SH / 2 + 60; const w = SW * m.s, h = SH * m.s; return { x: m.cx - w / 2, y: cy - (SH / 2 + 60) * m.s, w, h, s: m.s, cx: m.cx, cy }; }
const STK = { cx: 1475, cy: 440 };

function drawMonitor(t, a) {
  const m = monT(t), cy = MON.sy + SH / 2 + 60;
  fade(a, () => {
    ctx.save(); ctx.translate(m.cx, cy); ctx.scale(m.s, m.s); ctx.translate(-960, -cy);
    const x = 960 - SW / 2, y = MON.sy;
    // stand
    rr(960 - 46, y + SH + 22, 92, 96, 6); ctx.fillStyle = '#1E1E24'; ctx.fill();
    rr(960 - 170, y + SH + 112, 340, 24, 12); ctx.fillStyle = '#232329'; ctx.fill();
    card(x - 22, y - 22, SW + 44, SH + 44, { r: 20, fill: '#1A1A1F', stroke: C.edge, lw: 2 });
    ctx.drawImage(live, x, y, SW, SH);
    // shutter flash
    let fl = 0; T.snaps.forEach(s => { if (t >= s) fl = Math.max(fl, Math.exp(-(t - s) * 9)); });
    if (fl > 0.01) { ctx.fillStyle = `rgba(255,255,255,${0.75 * fl})`; ctx.fillRect(x, y, SW, SH); }
    ctx.restore();
  });
}
function frameCard(img, x, y, w, h, o = {}) {
  card(x - 8, y - 8, w + 16, h + 16, { r: 14, fill: o.fill || '#1F1F25', stroke: o.stroke || C.edge, lw: 2 });
  if (img) ctx.drawImage(img, x, y, w, h);
}
function drawGpuCard(t) {
  const a = L_IN(t, T.gpuCard, 0.33) * OUT(t, T.gpuOut, 0.23);
  pop(a, 270, 450, () => {
    const x = 110, y = 372, w = 320, h = 156;
    rr(x - 14, y + 10, 16, h - 20, 4); ctx.fillStyle = '#4A4A55'; ctx.fill();
    card(x, y, w, h, { r: 14, fill: '#1B1B21', stroke: C.edge, lw: 2 });
    // gold-ish edge connector
    for (let i = 0; i < 14; i++) { ctx.fillStyle = '#6B5A3A'; ctx.fillRect(x + 70 + i * 13, y + h, 8, 12); }
    const spin = t * (t > T.fps144 ? 14 : 4);
    [x + 92, x + 228].forEach((fx, k) => {
      const fy = y + h / 2;
      ctx.beginPath(); ctx.arc(fx, fy, 56, 0, 7); ctx.fillStyle = '#111115'; ctx.fill();
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(spin + k);
      for (let b = 0; b < 7; b++) { ctx.rotate(Math.PI * 2 / 7); ctx.beginPath(); ctx.ellipse(24, 0, 24, 9, 0.5, 0, 7); ctx.fillStyle = '#34343C'; ctx.fill(); }
      ctx.restore();
      ctx.beginPath(); ctx.arc(fx, fy, 13, 0, 7); ctx.fillStyle = t > T.fps144 ? C.acc : '#4A4A55'; ctx.fill();
      ctx.beginPath(); ctx.arc(fx, fy, 56, 0, 7); ctx.strokeStyle = '#2C2C34'; ctx.lineWidth = 3; ctx.stroke();
    });
    text('GPU', x + w / 2, y + h + 70, { size: 44, weight: 800, align: 'center', color: t > T.fps144 ? C.acc : C.text });
  });
}

function frame(tt) {
  const t = Math.min(tt, T.end);
  bg();
  if (t < T.cut1) {
    // ---------------- game monitor
    drawWorld(lg, SW, SH, sceneTau(t));
    hud(lg, t);
    const ma = L_IN(t, T.mon, 0.33);
    pop(ma, 960, 470, () => drawMonitor(t, 1));
    drawGpuCard(t);
    // ---------------- deliberate snapshots fly to the stack
    const sr = screenRect(t);
    const pw = PGW, ph = PGH, px = STK.cx - pw / 2, py = STK.cy - ph / 2;
    const n = Nf(t), ni = Math.floor(n), f = n - ni;
    // stack depth grows as frames arrive
    const landed = T.snaps.filter(s => t >= s + 0.55).length;
    const depth = Math.min(4, landed + (t >= T.flip0 ? Math.min(2, Math.floor(n) + 1) : 0));
    for (let d = depth - 1; d >= 1; d--) fade(1, () => frameCard(null, px + d * 14, py + d * 14, pw, ph, { fill: mix('#1F1F25', '#141418', d / 4) }));
    if (t < T.flip0) {
      if (landed >= 1) frameCard(snapCanvas(T.snaps[landed - 1]), px, py, pw, ph);
    } else {
      // flipbook: page ni+1 under, page ni flipping up around its top edge
      frameCard(pageCanvas(pageTau(ni + 1)), px, py, pw, ph);
      const k = Math.cos(Math.min(1, f * 1.15) * Math.PI / 2);
      if (k > 0.02) {
        ctx.save(); ctx.translate(0, py - 8); ctx.scale(1, k); ctx.translate(0, -(py - 8));
        frameCard(ni === 0 ? snapCanvas(T.snaps[1]) : pageCanvas(pageTau(ni)), px, py, pw, ph);
        ctx.fillStyle = `rgba(0,0,0,${0.35 * (1 - k)})`; ctx.fillRect(px, py, pw, ph);
        ctx.restore();
      }
    }
    T.snaps.forEach((s, k) => {
      if (t < s || t >= s + 0.55) return;
      const u = easeIO(prog(t, s + 0.05, 0.5));
      const x = lerp(sr.x, px, u), y = lerp(sr.y, py, u) - Math.sin(u * Math.PI) * 50, w = lerp(sr.w, pw, u), h = lerp(sr.h, ph, u);
      frameCard(snapCanvas(s), x, y, w, h, { stroke: mix(C.acc, C.edge, u) });
    });
    // frame counter + "144 images per second"
    const fc = landed + (t >= T.flip0 ? Math.floor(n) : 0);
    if (landed > 0) {
      const ca = L_IN(t, T.snaps[0] + 0.55, 0.25);
      fade(ca, () => {
        const lbl = 'frame ', a2 = measure(lbl, { size: 36, weight: 500, mono: true }), b2 = measure(String(fc), { size: 36, weight: 500, mono: true });
        text(lbl, STK.cx - (a2 + b2) / 2, STK.cy + ph / 2 + 100, { size: 36, weight: 500, mono: true, color: C.sec });
        text(String(fc), STK.cx - (a2 + b2) / 2 + a2, STK.cy + ph / 2 + 100, { size: 36, weight: 500, mono: true, color: C.acc });
      });
    }
    const ia = L_IN(t, T.ips, 0.33);
    pop(ia, STK.cx, STK.cy + ph / 2 + 176, () => pill('144 images every second', STK.cx, STK.cy + ph / 2 + 176, { size: 32, weight: 600, stroke: C.edge, dot: C.acc }));
  } else if (t < T.cut2) {
    // ---------------- CUT 1: the image itself, with the zoom box
    const z = 1 + 0.05 * (1 - E(t, T.cut1, 0.14));
    ctx.save(); ctx.translate(960, BIG.y + BIG.h / 2); ctx.scale(z, z); ctx.translate(-960, -(BIG.y + BIG.h / 2));
    frameCard(big, BIG.x, BIG.y, BIG.w, BIG.h);
    const bp = E(t, T.box, 0.35);
    if (bp > 0) {
      const rx = BIG.x + REG.x, ry = BIG.y + REG.y;
      ctx.save(); ctx.fillStyle = `rgba(0,0,0,${0.45 * bp})`;
      ctx.beginPath(); ctx.rect(BIG.x, BIG.y, BIG.w, BIG.h); ctx.rect(rx + REG.w, ry, -REG.w, REG.h); ctx.fill('evenodd'); ctx.restore();
      const g = lerp(60, 0, bp);
      ctx.save(); ctx.strokeStyle = C.acc; ctx.lineWidth = 5; ctx.globalAlpha = bp; rr(rx - g - 4, ry - g - 4, REG.w + 2 * g + 8, REG.h + 2 * g + 8, 6); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  } else {
    // ---------------- CUT 2: pixels -> numbers -> matrix
    const z = 1 + 0.04 * (1 - E(t, T.cut2, 0.14));
    ctx.save(); ctx.translate(960, GRID.y + GRID.h / 2); ctx.scale(z, z); ctx.translate(-960, -(GRID.y + GRID.h / 2));
    const colA = 1 - E(t, T.mono, 0.6) + E(t, T.colour, 0.6);
    for (let j = 0; j < GR; j++) for (let i = 0; i < GC; i++) {
      const [r, g, b] = PIX[j * GC + i];
      const x = GRID.x + i * (CELLW + CGAP), y = GRID.y + j * (CELLH + CGAP);
      const pc = `rgb(${r},${g},${b})`;
      rr(x, y, CELLW, CELLH, 8); ctx.fillStyle = mix('#1A1A20', pc, clamp(colA)); ctx.fill();
      ctx.save(); rr(x + .5, y + .5, CELLW - 1, CELLH - 1, 8); ctx.strokeStyle = rgba('#FFFFFF', 0.06 + 0.06 * (1 - colA)); ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
      // numbers type in, in a diagonal wave
      const na = E(t, T.nums + (i + j) * 0.055, 0.2);
      if (na > 0) fade(na, () => {
        rr(x + 10, y + 9, CELLW - 20, CELLH - 18, 8); ctx.fillStyle = `rgba(8,8,12,${0.55 * clamp(colA)})`; ctx.fill();
        [['R', r, '#FF7A70'], ['G', g, C.green], ['B', b, C.blue]].forEach(([L, val, lc], q) => {
          const yy = y + 42 + q * 31;
          text(L, x + 24, yy, { size: 26, weight: 500, mono: true, color: lc });
          text(String(val), x + CELLW - 22, yy, { size: 29, weight: 500, mono: true, color: C.text, align: 'right' });
        });
      });
    }
    // scanning cursor (keeps the end alive)
    const sa = E(t, T.scan, 0.3);
    if (sa > 0) {
      const k = Math.floor((t - T.scan) * 3.2) % (GC * GR), i = k % GC, j = Math.floor(k / GC);
      const x = GRID.x + i * (CELLW + CGAP), y = GRID.y + j * (CELLH + CGAP);
      ctx.save(); ctx.globalAlpha = sa; ctx.strokeStyle = C.acc; ctx.lineWidth = 4; rr(x - 3, y - 3, CELLW + 6, CELLH + 6, 10); ctx.stroke(); ctx.restore();
    }
    brackets(GRID.x - 30, GRID.y - 24, GRID.w + 60, GRID.h + 48, easeIO(prog(t, T.brk, 0.4)), C.text, 7, 34);
    ctx.restore();
    // small labels: what we're looking at
    const la = L_IN(t, T.cut2 + 0.15, 0.3) * OUT(t, T.brk, 0.2);
    fade(la, () => text('9 × 5 pixels of that frame', 960, 170, { size: 34, weight: 600, color: C.sec, align: 'center' }));
    const lb = L_IN(t, T.brk + 0.4, 0.3);
    pop(lb, 960, 165, () => pill('an image = a matrix of numbers', 960, 165, { size: 34, weight: 600, stroke: C.edge }));
  }
}
