// cpu_vs_gpu: a queue of matrix multiplications piles up; a CPU's 8 big cores chew through it one
// tile at a time; on "GPUs" a GPU die with thousands of tiny cores lands (23.8 s).
const T = {
  q: 0.35, drop0: 0.6, drop1: 8.8, lot: 9.1,
  hand: 11.45, handX: 11.9, handOut: 12.3, chip: 12.75,
  cpu: 15.8, flow0: 16.25, gp: 19.9, slow: 22.5,
  cpuOut: 23.42, gpu: 23.8, drain: 24.02, waves: 24.3, end: 28.2,
};
const DURATION = T.end + 1;
const STAG = 0.055, DFLY = 0.45; // drain: one tile every 55 ms, 0.45 s flight
T.drainEnd = T.drain + 47 * STAG + DFLY; // 27.06

// ---- queue card + pile geometry
const Q = { x: 130, y: 150, w: 620, h: 780 };
const P = { x: Q.x + 30, y: Q.y + 228, w: Q.w - 60, h: Q.h - 258 };
const COLS = 6, TG = 12, TW = (P.w - (COLS - 1) * TG) / COLS, TH = 54;
const ROWS = Math.floor((P.h + TG) / (TH + TG));
const NS = COLS * ROWS;
const slotXY = (k) => { const r = Math.floor(k / COLS), c = k % COLS; return [P.x + c * (TW + TG), P.y + P.h - (r + 1) * TH - r * TG]; };
const dropT = Array.from({ length: NS }, (_, k) => T.drop0 + (T.drop1 - T.drop0) * Math.pow(k / (NS - 1), 0.75));

// ---- CPU geometry
const CX = 1290;
const PK = { x: 990, y: 190, w: 600, h: 600 };
const CORE = [];
(() => {
  const ix = PK.x + 34 + 26, iy = PK.y + 34 + 26, cw = (480 - 48) / 4, ch = 190;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) CORE.push({ x: ix + c * (cw + 16), y: iy + r * (ch + 16), w: cw, h: ch });
})();
const PROC = 2.5, FLY = 0.55;
// jobs: core c, n-th tile
const JOBS = [];
for (let n = 0; n < 4; n++) for (let c = 0; c < 8; c++) {
  const arrive = T.flow0 + FLY + c * 0.32 + n * 3.1;
  JOBS.push({ c, n, fly: arrive - FLY, arrive, done: arrive + PROC });
}
JOBS.sort((a, b) => a.fly - b.fly);
// pile slot events: each take vacates the topmost slot; refilled 0.75 s later by a new drop
const SLOT_EV = Array.from({ length: NS }, () => []); // [vacate, refillLand]
(() => {
  const order = []; for (let r = ROWS - 1; r >= 0; r--) for (let c = 0; c < COLS; c++) order.push(r * COLS + c);
  JOBS.forEach((j, i) => { const k = order[i % order.length]; j.slot = k; SLOT_EV[k].push([j.fly, j.fly + 0.75]); });
})();
function slotState(k, t) { // returns {present, y-offset (falling), alpha}
  if (t < dropT[k] - 0.38) return null;
  let land = dropT[k];
  for (const [v, rl] of SLOT_EV[k]) { if (t >= v && t < rl - 0.38) return null; if (t >= rl - 0.38) land = rl; }
  const u = easeIn(prog(t, land - 0.38, 0.38));
  return { dy: (1 - u) * -70, a: clamp((t - (land - 0.38)) / 0.12) };
}
// GPU geometry
const GP = { x: 900, y: 180, w: 780, h: 640 };

function todo(t) {
  let n;
  if (t < T.drop0) n = 0;
  else if (t < 9.6) n = Math.pow(10, 9 * Math.pow(prog(t, T.drop0, 9.6 - T.drop0), 1.25)) - 1;
  else n = 1e9 * (1 + 0.065 * (t - 9.6));
  return n + Math.pow(Math.max(0, t - 5), 2) * 1234567.89;
}

function drawTileAt(x, y, a = 1, s = 1, hot = 0) {
  fade(a, () => {
    ctx.save(); ctx.translate(x + TW / 2, y + TH / 2); ctx.scale(s, s); ctx.translate(-TW / 2, -TH / 2);
    mmTile(0, 0, TW, TH, { stroke: mix(C.border, C.acc, hot), lw: 1.5 + hot });
    ctx.restore();
  });
}

function frame(tt) {
  const t = Math.min(tt, T.end);
  bg();
  // ---------------- queue card
  const qa = L_IN(t, T.q, 0.33);
  pop(qa, Q.x + Q.w / 2, Q.y + Q.h / 2, () => {
    card(Q.x, Q.y, Q.w, Q.h);
    text('Matrix multiplications', Q.x + 36, Q.y + 66, { size: 38, weight: 700 });
    text('TO DO', Q.x + 36, Q.y + 118, { size: 22, weight: 700, color: C.sec, ls: 3 });
    const lotA = E(t, T.lot - 0.2, 0.3) * OUT(t, T.lot + 0.9, 0.6);
    glow(Q.x + 200, Q.y + 168, 260, C.acc, lotA * 0.7);
    const drainU = easeIO(prog(t, T.drain, T.drainEnd - T.drain));
    const zero = E(t, T.drainEnd - 0.05, 0.25);
    text(fmt(lerp(todo(Math.min(t, T.drain)), 0, drainU)), Q.x + 36, Q.y + 184, { size: 56, weight: 500, mono: true, color: mix(C.acc, C.green, zero) });
    if (zero > 0) fade(zero, () => icon('check', Q.x + 96, Q.y + 128, 64, C.green, 6));
    const da = E(t, T.flow0 + 0.2, 0.3);
    if (da > 0) {
      const nd = JOBS.filter(j => j.done <= t).length;
      const red = E(t, T.slow, 0.3) * (1 - E(t, T.cpuOut, 0.3));
      fade(da * OUT(t, T.drain, 0.25), () => {
        text('DONE', Q.x + Q.w - 36, Q.y + 118, { size: 22, weight: 700, color: C.sec, ls: 3, align: 'right' });
        text(String(nd), Q.x + Q.w - 36, Q.y + 184, { size: 56, weight: 500, mono: true, color: mix(C.green, C.red, red), align: 'right' });
      });
    }
    // divider
    line(Q.x + 30, Q.y + 212, Q.x + Q.w - 30, Q.y + 212, C.border, 1.5);
    // pile
    ctx.save(); ctx.beginPath(); ctx.rect(P.x - 10, P.y - 4, P.w + 20, P.h + 14); ctx.clip();
    for (let k = 0; k < NS; k++) {
      const st = slotState(k, t); if (!st) continue;
      const [x, y] = slotXY(k);
      if (t >= T.drain) {
        // drain: every tile flies into the GPU die
        const s0 = T.drain + (NS - 1 - k) * STAG, u = easeIO(prog(t, s0, DFLY));
        if (u >= 1) continue;
        continue; // drawn on top later
      }
      drawTileAt(x, y + st.dy, st.a);
    }
    ctx.restore();
  });

  // ---------------- "by hand" (struck out)
  const ha = L_IN(t, T.hand, 0.3) * OUT(t, T.handOut, 0.23);
  pop(ha, CX, 470, () => {
    icon('paper', CX - 110, 330, 200, C.sec, 4);
    icon('pencil', CX - 10, 380, 150, C.text, 4);
    text('by hand', CX, 640, { size: 42, weight: 700, color: C.sec, align: 'center' });
    const xs = E(t, T.handX, 0.22);
    if (xs > 0) line(CX - 150, 330, lerp(CX - 150, CX + 150, xs), lerp(330, 600, xs), C.red, 12);
  });

  // ---------------- CPU
  const ca = L_IN(t, T.chip, 0.33);
  const cpuDim = 1 - 0.8 * E(t, T.cpuOut, 0.35);
  pop(ca, CX, PK.y + PK.h / 2, () => fade(cpuDim, () => {
    chipPackage(PK.x, PK.y, PK.w, PK.h, { pins: 12 });
    CORE.forEach((c, i) => {
      const on = E(t, T.cpu + i * 0.06, 0.25);
      // current job on this core
      const job = JOBS.find(j => j.c === i && t >= j.arrive && t < j.done + 0.35);
      const busy = job ? clamp((t - job.arrive) / 0.15) * (1 - clamp((t - job.done) / 0.35)) : 0;
      rr(c.x, c.y, c.w, c.h, 12); ctx.fillStyle = mix('#18181D', '#2A1C16', busy * 0.9); ctx.fill();
      ctx.save(); rr(c.x + 1, c.y + 1, c.w - 2, c.h - 2, 12); ctx.lineWidth = 2;
      ctx.strokeStyle = mix(mix('#24242B', '#4A4A55', on), C.acc, busy); ctx.stroke(); ctx.restore();
      fade(0.3 + 0.7 * on, () => {
        text(String(i + 1), c.x + 14, c.y + 32, { size: 22, weight: 700, color: C.dim, mono: true });
        icon('branch', c.x + c.w - 46, c.y + 10, 34, mix(C.dim, C.sec, on), 3);
        // progress track
        rr(c.x + 12, c.y + c.h - 26, c.w - 24, 10, 5); ctx.fillStyle = '#26262D'; ctx.fill();
      });
      if (job && t < job.done + 0.35) {
        const p = clamp((t - job.arrive) / PROC);
        const out = clamp((t - job.done) / 0.35);
        rr(c.x + 12, c.y + c.h - 26, (c.w - 24) * p, 10, 5); ctx.fillStyle = mix(C.acc, C.green, out); ctx.fill();
        if (out > 0) { fade(1 - out, () => icon('check', c.x + c.w / 2 - 26, c.y + 66 - out * 20, 52, C.green, 5)); }
      }
    });
    // shared cache bar
    const cb = { x: PK.x + 60, y: PK.y + 34 + 26 + 396 + 18, w: 480, h: 66 };
    rr(cb.x, cb.y, cb.w, cb.h, 12); ctx.fillStyle = '#18181D'; ctx.fill();
    ctx.save(); rr(cb.x + 1, cb.y + 1, cb.w - 2, cb.h - 2, 12); ctx.strokeStyle = mix('#24242B', '#4A4A55', E(t, T.cpu, 0.4)); ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    fade(0.3 + 0.7 * E(t, T.cpu, 0.4), () => text('Cache', cb.x + cb.w / 2, cb.y + 43, { size: 26, weight: 600, color: C.dim, align: 'center' }));
  }));
  // tiles sitting in cores while being processed (drawn above the chip)
  if (ca > 0) fade(cpuDim, () => JOBS.forEach(j => {
    if (t < j.fly || t >= j.done + 0.35) return;
    const [sx, sy] = slotXY(j.slot), c = CORE[j.c];
    const tx = c.x + c.w / 2 - TW / 2, ty = c.y + 92 - TH / 2;
    if (t < j.arrive) {
      const u = easeIO(prog(t, j.fly, FLY));
      const mx = (sx + tx) / 2, my = Math.min(sy, ty) - 120;
      const x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * tx;
      const y = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * ty;
      drawTileAt(x, y, 1, lerp(1, 0.86, u), u);
    } else {
      const out = clamp((t - j.done) / 0.25);
      drawTileAt(tx, ty, 1 - out, 0.86, 1 - out);
    }
  }));

  // CPU label + pills
  const la = L_IN(t, T.cpu, 0.33) * OUT(t, T.cpuOut, 0.2);
  pop(la, CX, 878, () => {
    const a = measure('CPU', { size: 56, weight: 800 }), b = measure('  ·  8 big, smart cores', { size: 40, weight: 600 });
    const x0 = CX - (a + b) / 2;
    text('CPU', x0, 898, { size: 56, weight: 800 });
    text('  ·  8 big, smart cores', x0 + a, 898, { size: 40, weight: 600, color: C.sec });
  });
  const pg = L_IN(t, T.gp, 0.3) * OUT(t, T.cpuOut, 0.2), ps = L_IN(t, T.slow, 0.3) * OUT(t, T.cpuOut, 0.2);
  {
    const w1 = measure('General-purpose', { size: 30, weight: 600 }) + 45, w2 = measure('Too slow for this', { size: 30, weight: 600 }) + 45 + 27;
    const gap = 20, both = ps > 0 ? w1 + gap + w2 : w1;
    const x1 = CX - (w1 + gap + w2) / 2 + w1 / 2;
    pop(pg, x1, 966, () => pill('General-purpose', x1, 966, { size: 30, weight: 600, color: C.text, fill: C.row, stroke: C.edge }));
    const x2 = x1 + w1 / 2 + gap + w2 / 2;
    pop(ps, x2, 966, () => pill('Too slow for this', x2, 966, { size: 30, weight: 600, color: C.red, fill: rgba(C.red, 0.12), stroke: rgba(C.red, 0.6), dot: C.red }));
  }

  // ---------------- GPU
  const ga = L_IN(t, T.gpu, 0.33);
  pop(ga, GP.x + GP.w / 2, GP.y + GP.h / 2, () => {
    const d = chipPackage(GP.x, GP.y, GP.w, GP.h, { pins: 16, stroke: mix(C.edge, C.acc, 0.35) });
    gpuCores(d, {
      lit: (gi, gj) => {
        const dd = (gi / 72 + gj / 56) / 2;
        const on = E(t, T.gpu - 0.05 + dd * 0.45, 0.14);
        const tw = 0.5 + 0.5 * Math.sin(t * 10 + hash(gi, gj) * 6.283);
        const base = on * (0.45 + 0.55 * tw);
        if (t < T.waves) return base;
        const ph = ((t - T.waves) * 1.25 - dd * 1.4) % 1, wv = Math.exp(-((ph - 0.5) ** 2) * 60) * E(t, T.waves, 0.3);
        return base * (1 - 0.35 * E(t, T.waves, 0.3)) + wv * 0.75;
      },
    });
  }, 0.92);
  pop(L_IN(t, T.gpu, 0.33), CX, 900, () => {
    const a = measure('GPU', { size: 56, weight: 800 }), b = measure('  ·  thousands of tiny cores', { size: 40, weight: 600 });
    const x0 = CX - (a + b) / 2;
    text('GPU', x0, 910, { size: 56, weight: 800, color: C.acc });
    text('  ·  thousands of tiny cores', x0 + a, 910, { size: 40, weight: 600, color: C.sec });
  });
  // GPU's own DONE counter (jumps by billions while the queue drains)
  const gdA = L_IN(t, T.drain + 0.25, 0.3);
  if (gdA > 0) fade(gdA, () => {
    const v = 14 + todo(T.drain) * easeIO(prog(t, T.drain, T.drainEnd - T.drain));
    const o1 = { size: 42, weight: 500, mono: true, color: C.green }, o2 = { size: 32, weight: 700, color: C.sec, ls: 3 };
    const s1 = fmt(v), s2 = '  DONE', w1 = measure(s1, o1), w2 = measure(s2, o2), x0 = CX - (w1 + w2) / 2;
    text(s1, x0, 982, o1); text(s2, x0 + w1, 982, o2);
  });
  // drain: pile tiles stream into the GPU die
  if (t >= T.drain) for (let k = 0; k < NS; k++) {
    const st = slotState(k, T.drain - 0.001); if (!st) continue;
    const [x, y] = slotXY(k);
    const s0 = T.drain + (NS - 1 - k) * STAG, u = easeIO(prog(t, s0, DFLY));
    if (u >= 1) continue;
    const tx = GP.x + 120 + hash(k, 7) * (GP.w - 240) - TW / 2, ty = GP.y + 110 + hash(k, 9) * (GP.h - 220) - TH / 2;
    drawTileAt(lerp(x, tx, u), lerp(y, ty, u) - Math.sin(u * Math.PI) * 60, 1 - u * u, lerp(1, 0.4, u), u);
  }
}
