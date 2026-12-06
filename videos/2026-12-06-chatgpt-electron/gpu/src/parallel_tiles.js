// parallel_tiles: a GPU (16,896 CUDA cores) computes every tile of a matrix at the same instant
// (10.3 s), then three more matrices back to back (21.76 / 22.08 / 22.34); CPU 3% vs GPU 100% at 24.
const T = {
  gpu: 0.35, label: 3.6, slide: 4.75, mat: 5.7, split: 8.2, beams: 9.85, par: 10.3,
  tag1: 14.9, tag2: 18.5, tagOut: 20.9, waves: [21.76, 22.08, 22.34], bars: 23.5, full: 24.0, end: 26.0,
};
const DURATION = T.end + 1;

const GW = 760, GH = 640, GY = 140;
const gx = (t) => lerp(960, 1420, easeIO(prog(t, T.slide, 0.65))); // GPU centre x
const M = { x: 150, y: 150, w: 640, h: 690 };
const NT = 8, CPT = 4, NC = NT * CPT;         // 8x8 tiles of 4x4 cells = 32x32 matrix
const CELL = 13, CG = 2, TGAP = 10;
const tileW = CPT * (CELL + CG) - CG;
const gridW0 = NC * (CELL + CG) - CG, gridW1 = NT * tileW + (NT - 1) * TGAP;
const GX0 = M.x + (M.w - gridW1) / 2, GY0 = M.y + 112;

function cellPos(i, j, s) { // s: split amount 0..1
  const ox0 = M.x + (M.w - gridW0) / 2, oy0 = GY0 + (gridW1 - gridW0) / 2;
  const x0 = ox0 + i * (CELL + CG), y0 = oy0 + j * (CELL + CG);
  const ti = Math.floor(i / CPT), tj = Math.floor(j / CPT);
  const x1 = GX0 + ti * (tileW + TGAP) + (i % CPT) * (CELL + CG), y1 = GY0 + tj * (tileW + TGAP) + (j % CPT) * (CELL + CG);
  return [lerp(x0, x1, s), lerp(y0, y1, s)];
}
// computed-ness of the matrix at time t (0 = empty, 1 = filled) and flash strength
function fillState(t) {
  let fill = E(t, T.par - 0.02, 0.08), flash = Math.exp(-Math.max(0, t - T.par) * 5) * (t >= T.par ? 1 : 0), wave = 0;
  T.waves.forEach((w, k) => {
    if (t >= w - 0.13) { // reset just before, then refill on the beat
      const r = E(t, w - 0.13, 0.08), f = E(t, w - 0.02, 0.07);
      fill = (1 - r) * fill + f; fill = clamp(fill);
      if (t >= w) { flash = Math.exp(-(t - w) * 6); wave = k + 1; }
    }
  });
  return { fill, flash, wave };
}
const WAVE_COL = [C.acc, '#E89A6C', C.amber, C.green];

function frame(tt) {
  const t = Math.min(tt, T.end);
  bg();
  const fs = fillState(t);
  const cxg = gx(t);
  const PKx = cxg - GW / 2;
  const sp = easeIO(prog(t, T.split, 0.7));

  // ---------------- beams GPU -> every tile (parallel)
  const ba = E(t, T.beams, 0.3) * OUT(t, T.par + 0.55, 0.4);
  const waveBeam = T.waves.reduce((m, w) => Math.max(m, t >= w - 0.05 ? Math.exp(-(t - w + 0.05) * 7) : 0), 0);
  const beamA = Math.max(ba, waveBeam * 0.8);
  if (beamA > 0.01 && sp > 0.9) {
    const dx = PKx + 34, dy = GY + 34, dh = GH - 68;
    for (let a = 0; a < NT; a++) for (let b = 0; b < NT; b++) {
      const k = b * NT + a;
      const tx = GX0 + a * (tileW + TGAP) + tileW, ty = GY0 + b * (tileW + TGAP) + tileW / 2;
      const sx = dx, sy = dy + 30 + (dh - 60) * (k / 63);
      ctx.save(); ctx.globalAlpha = beamA * 0.8; ctx.strokeStyle = C.acc; ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 10]); ctx.lineDashOffset = -t * 120;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.bezierCurveTo(sx - 120, sy, tx + 120, ty, tx, ty); ctx.stroke(); ctx.restore();
    }
  }

  // ---------------- matrix card
  const ma = L_IN(t, T.mat, 0.33);
  pop(ma, M.x + M.w / 2, M.y + M.h / 2, () => {
    card(M.x, M.y, M.w, M.h);
    text('C = A × B', M.x + 40, M.y + 68, { size: 40, weight: 500, mono: true });
    const da = E(t, T.par + 0.1, 0.3);
    if (da > 0) {
      const done = 1 + fs.wave;
      const pp = fs.wave > 0 ? 1 + 0.12 * Math.exp(-(t - T.waves[fs.wave - 1]) * 10) : 1;
      fade(da, () => {
        text('DONE', M.x + M.w - 110, M.y + 66, { size: 22, weight: 700, color: C.sec, ls: 3, align: 'right' });
        ctx.save(); ctx.translate(M.x + M.w - 70, M.y + 54); ctx.scale(pp, pp);
        text(String(done), 0, 18, { size: 50, weight: 500, mono: true, color: C.green, align: 'center' }); ctx.restore();
      });
    }
    line(M.x + 30, M.y + 94, M.x + M.w - 30, M.y + 94, C.border, 1.5);
    // tile backplates appear as it splits
    if (sp > 0) for (let a = 0; a < NT; a++) for (let b = 0; b < NT; b++) {
      const x = GX0 + a * (tileW + TGAP) - 5, y = GY0 + b * (tileW + TGAP) - 5;
      rr(x, y, tileW + 10, tileW + 10, 8); ctx.fillStyle = rgba('#2A2A33', 0.55 * sp); ctx.fill();
      ctx.save(); rr(x + .5, y + .5, tileW + 9, tileW + 9, 8); ctx.strokeStyle = rgba(C.acc, (0.15 + 0.6 * fs.flash) * sp); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    }
    const col = WAVE_COL[fs.wave];
    for (let i = 0; i < NC; i++) for (let j = 0; j < NC; j++) {
      const [x, y] = cellPos(i, j, sp);
      const v = 0.35 + 0.65 * hash(i, j, fs.wave + 3);
      const filled = mix('#2A2A33', mix('#3A2A22', col, v), fs.fill);
      ctx.fillStyle = fs.flash > 0.02 ? mix(filled, '#FFF3EA', fs.flash * 0.55 * fs.fill) : filled;
      ctx.fillRect(x, y, CELL, CELL);
    }
  });
  // tag under the matrix
  const tg1 = L_IN(t, T.tag1, 0.3) * OUT(t, T.tag2 - 0.12, 0.12), tg2 = L_IN(t, T.tag2, 0.3) * OUT(t, T.tagOut, 0.25);
  pop(tg1, M.x + M.w / 2, 900, () => pill('matrix multiplication', M.x + M.w / 2, 900, { size: 32, weight: 500, mono: true, color: C.text, stroke: C.edge }));
  pop(tg2, M.x + M.w / 2, 900, () => pill('matrix transformations', M.x + M.w / 2, 900, { size: 32, weight: 500, mono: true, color: C.text, stroke: C.edge }));

  // ---------------- GPU
  const ga = L_IN(t, T.gpu, 0.33);
  pop(ga, cxg, GY + GH / 2, () => {
    const d = chipPackage(PKx, GY, GW, GH, { pins: 16, stroke: mix(C.edge, C.acc, 0.35 + 0.5 * fs.flash) });
    gpuCores(d, {
      lit: (gi, gj) => {
        const h = hash(gi, gj);
        const idle = 0.12 + 0.18 * (0.5 + 0.5 * Math.sin(t * 6 + h * 6.283));
        const burst = fs.fill * ((t > T.waves[2] ? 0.5 : 0.35) + 0.25 * (0.5 + 0.5 * Math.sin(t * 9 + h * 9)));
        return Math.max(idle, burst) + fs.flash * 0.6;
      },
    });
  });
  glow(cxg, GY + GH / 2, 520, C.acc, fs.flash * 0.8);
  // chip label
  pop(L_IN(t, T.label, 0.33), cxg, 880, () => {
    const a = measure('16,896 CUDA cores', { size: 46, weight: 800 }), b = measure('  ·  H100 SXM', { size: 40, weight: 600 });
    const x0 = cxg - (a + b) / 2;
    text('16,896 CUDA cores', x0, 896, { size: 46, weight: 800 });
    text('  ·  H100 SXM', x0 + a, 896, { size: 40, weight: 600, color: C.sec });
  });

  // ---------------- CPU vs GPU progress
  const bA = L_IN(t, T.bars, 0.33);
  const rows = [
    { label: 'CPU', x: 140, w: 760, pct: 3 * easeIO(prog(t, T.bars - 0.1, T.full - T.bars + 0.1)), col: C.sec },
    { label: 'GPU', x: 1040, w: 760, pct: 100 * easeIO(prog(t, T.bars - 0.1, T.full - T.bars + 0.1)), col: C.acc },
  ];
  rows.forEach((r, k) => pop(bA, r.x + r.w / 2, 985, () => {
    text(r.label, r.x, 1000, { size: 34, weight: 800, color: k ? C.acc : C.text });
    const bx = r.x + 96, bw = r.w - 96 - 120;
    rr(bx, 975, bw, 22, 11); ctx.fillStyle = '#26262D'; ctx.fill();
    if (r.pct > 0) { rr(bx, 975, Math.max(22, bw * r.pct / 100), 22, 11); ctx.fillStyle = r.col; ctx.fill(); }
    const done = k && r.pct >= 99.5;
    text(Math.round(r.pct) + '%', r.x + r.w, 1000, { size: 34, weight: 700, mono: true, color: done ? C.green : (k ? C.text : C.sec), align: 'right' });
  }));
  // keep the GPU bar alive after it fills
  if (t > T.full) { const sh = (t * 0.9) % 1; fade(bA * 0.5, () => { const bx = 1040 + 96, bw = 760 - 216; const g = ctx.createLinearGradient(bx + bw * sh - 80, 0, bx + bw * sh + 80, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); rr(bx, 975, bw, 22, 11); ctx.fillStyle = g; ctx.fill(); }); }
}
function rgbToHex(s) { const m = s.match(/\d+/g).map(Number); return '#' + ((1 << 24) + (m[0] << 16) + (m[1] << 8) + m[2]).toString(16).slice(1); }
