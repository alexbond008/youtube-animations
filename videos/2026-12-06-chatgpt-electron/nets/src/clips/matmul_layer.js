// 5) matmul_layer: token vectors stack into X -> input layer -> W × X row·column (3b1b style) -> + b -> σ( ) wraps
// -> the block stacks × N. Arithmetic on screen is exact for the displayed numbers.
const CLIP = (() => {
  const r = rng(11);
  const R1 = (v) => Math.round(v * 10) / 10;
  const D = 5, NT = 4;
  const W = Array.from({ length: D }, () => Array.from({ length: D }, () => R1(r() * 2 - 1)));
  const X = Array.from({ length: D }, () => Array.from({ length: NT }, () => R1(r() * 2.2 - 1)));
  r(); const B = [-0.6, -0.5, 0.4, 0.3, -0.2];
  const WX = W.map((row) => X[0].map((_, j) => row.reduce((s, w, k) => s + w * X[k][j], 0)));
  const TOK = ['Shall', '·minds', '·of', '·silicon'];
  const CW = 84, CWR = 104, CH = 60, MH = D * CH, YC = 560;
  const fN = (v, d = 1) => (Math.abs(v) < 0.005 ? 0 : v) < 0 ? '−' + Math.abs(v).toFixed(d) : Math.abs(v).toFixed(d);

  // fill order for the result: column by column, top to bottom
  const ORDER = []; for (let j = 0; j < NT; j++) for (let i = 0; i < D; i++) ORDER.push([i, j]);
  const cellStart = (n) => (n === 0 ? 13.6 : n === 1 ? 15.5 : 16.4 + (n - 2) * 0.14);
  const cellDur = (n) => (n === 0 ? 1.8 : n === 1 ? 0.85 : 0.14);

  function mat(ctx, M, x, y, cw, o = {}) {
    const { alpha = 1, d = 1, cellFill = null, cellText = null, bracket = '#8A8A94' } = o;
    if (alpha <= 0) return;
    const rows = M.length, cols = M[0].length;
    ctx.save(); ctx.globalAlpha *= alpha;
    brackets(ctx, x - 10, y - 8, cols * cw + 20, rows * CH + 16, bracket, 3, 14);
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const cx = x + j * cw + cw / 2, cy = y + i * CH + CH / 2;
      const f = cellFill ? cellFill(i, j) : null;
      if (f) { rrPath(ctx, x + j * cw + 4, y + i * CH + 4, cw - 8, CH - 8, 8); ctx.fillStyle = f; ctx.fill(); }
      const tc = cellText ? cellText(i, j) : null;
      const s = tc && tc.s !== undefined ? tc.s : M[i][j] === null ? '' : fN(M[i][j], d);
      txt(ctx, s, cx, cy + 1, { size: 28, weight: 500, fam: MONO, color: (tc && tc.c) || C.txt, alpha: tc && tc.a !== undefined ? tc.a : 1 });
    }
    ctx.restore();
  }
  function paren(ctx, x, y, h, dir, col, a) { // tall round bracket
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(x, y); ctx.quadraticCurveTo(x - dir * 34, y + h / 2, x, y + h); ctx.stroke(); ctx.restore();
  }

  function draw(ctx, t) {
    // ---------- layout of the computation row (13.5+) ----------
    const pb = eio(t, 22.3, 0.6), ps = eio(t, 24.3, 0.6);
    const parts = [['sigL', 120, ps], ['W', D * CW, 1], ['gap', 52, 1], ['X', NT * CW, 1], ['plus', 76, pb], ['b', CW, pb], ['sigR', 56, ps], ['eq', 96, 1], ['R', NT * CWR, 1]];
    const total = parts.reduce((s, p) => s + p[1] * p[2], 0);
    const L = {}; let acc = 960 - total / 2; for (const [k, w, p] of parts) { L[k] = acc; acc += w * p; }
    const my = YC - MH / 2;
    const comp = eo(t, 13.3, 0.4);                 // computation row visible
    const stackK = eio(t, 27.0, 0.8);              // collapse into a block
    const compA = comp * (1 - stackK);

    // ---------- phase 1: token columns -> X (0 - 5), into the input layer (5.9 - 13.4) ----------
    const gather = eio(t, 2.2, 1.6);
    const toLeft = eio(t, 5.9, 0.9);
    const toComp = eio(t, 12.8, 0.7);
    const xBase = lerp(lerp(960 - (NT * CW) / 2, 300, toLeft), L.X, toComp);
    const yBase = lerp(lerp(my - 10, my + 20, toLeft), my, toComp);
    for (let j = 0; j < NT; j++) {
      const a = eo(t, 0.2 + j * 0.25, 0.4);
      const spread = (1 - gather) * (j - 1.5) * 120;
      const cx = xBase + j * CW + spread;
      // chip label
      const ca = a * (1 - eo(t, 1.9, 0.3));
      if (ca > 0) {
        ctx.save(); ctx.globalAlpha = ca; ctx.font = font(30, 500, MONO); const w = ctx.measureText(TOK[j]).width + 30;
        card(ctx, cx + CW / 2 - w / 2, yBase - 82, w, 52, { r: 12, stroke: hexA(C.amber, 0.6), shadow: false });
        txt(ctx, TOK[j], cx + CW / 2, yBase - 55, { size: 30, weight: 500, fam: MONO, color: C.txt }); ctx.restore();
      }
      if (gather < 1 && a > 0) { ctx.save(); ctx.globalAlpha = a * (1 - gather); brackets(ctx, cx + 6, yBase - 8, CW - 12, MH + 16, '#8A8A94', 3, 10); ctx.restore(); }
      for (let i = 0; i < D; i++) {
        const isHiCol = t > 13.5 && t < 19.4 && colHi(t) === j;
        const ka = isHiCol ? kHi(t, i) : 0;
        if (ka > 0) { ctx.save(); ctx.globalAlpha = ka; rrPath(ctx, cx + 4, yBase + i * CH + 4, CW - 8, CH - 8, 8); ctx.fillStyle = hexA(C.blue, 0.45); ctx.fill(); ctx.restore(); }
        txt(ctx, fN(X[i][j]), cx + CW / 2, yBase + i * CH + CH / 2 + 1, { size: 28, weight: 500, fam: MONO, color: C.txt, alpha: a * (1 - stackK) });
      }
    }
    const sw = life(t, 3.7, 0.4, 6.0, 0.4); // idle sweep across X's columns while it waits
    if (sw > 0) { const ph = ((t - 3.7) * 1.6) % NT; for (let j = 0; j < NT; j++) { const g = Math.max(0, 1 - Math.abs(ph - j - 0.5)) * sw;
      if (g > 0) { ctx.save(); ctx.globalAlpha = g * 0.5; rrPath(ctx, xBase + j * CW + 4, yBase + 2, CW - 8, MH - 4, 10); ctx.fillStyle = hexA(C.amber, 0.35); ctx.fill(); ctx.restore(); } } }
    const xa = eo(t, 3.4, 0.4) * (1 - stackK);
    if (xa > 0) {
      const hc = t > 13.5 && t < 19.4 ? colHi(t) : -1;
      ctx.save(); ctx.globalAlpha = xa; brackets(ctx, xBase - 10, yBase - 8, NT * CW + 20, MH + 16, '#8A8A94', 3, 14);
      if (hc >= 0) { rrPath(ctx, xBase + hc * CW + 2, yBase + 2, CW - 4, MH - 4, 10); ctx.strokeStyle = C.blue; ctx.lineWidth = 3; ctx.stroke(); }
      ctx.restore();
      drawMath(ctx, 'X', xBase + (NT * CW) / 2, yBase + MH + 52, { size: 56, alpha: xa });
    }
    // input layer + network that "goes off"
    const na = eo(t, 6.3, 0.5) * (1 - eo(t, 12.6, 0.5));
    if (na > 0) {
      const LAY = [D, 6, 6, 3], xs = [760, 1060, 1360, 1640];
      const nodes = LAY.map((n, li) => Array.from({ length: n }, (_, k) => ({ x: xs[li], y: (li === 0 ? yBase + CH / 2 + k * CH : YC + 20 + (k - (n - 1) / 2) * 76) })));
      ctx.save(); ctx.globalAlpha = na;
      // rows of X feed the input nodes
      for (let i = 0; i < D; i++) line(ctx, xBase + NT * CW + 18, yBase + CH / 2 + i * CH, nodes[0][i].x - 24, nodes[0][i].y, hexA(C.amber, 0.5), 2, [6, 8], -t * 40);
      for (let l = 0; l < 3; l++) for (const a of nodes[l]) for (const b of nodes[l + 1]) line(ctx, a.x, a.y, b.x, b.y, '#33333D', 2);
      for (let wv = 0; wv < 6; wv++) {
        const ts = 8.3 + wv * 0.75;
        for (let l = 0; l < 3; l++) { const pp = prog(t, ts + l * 0.35, 0.35); if (pp <= 0 || pp >= 1) continue;
          for (const a of nodes[l]) for (const b of nodes[l + 1]) { if (hash(a.k, b.k, l, wv) > 0.5) continue;
            ctx.save(); ctx.globalAlpha *= Math.sin(pp * Math.PI); ctx.shadowColor = C.or; ctx.shadowBlur = 10; circle(ctx, lerp(a.x, b.x, pp), lerp(a.y, b.y, pp), 4.5, '#FFD9C9'); ctx.restore(); } }
      }
      nodes.forEach((L2, li) => L2.forEach((n) => { const lit = li === 0 ? life(t, 7.2 + n.k * 0.08, 0.3, 8.6, 0.6) : 0;
        if (lit > 0) { ctx.save(); ctx.shadowColor = C.or; ctx.shadowBlur = 26 * lit; }
        circle(ctx, n.x, n.y, 22, mixHex(C.card2, '#3A2219', lit)); if (lit > 0) ctx.restore();
        circle(ctx, n.x, n.y, 22, null, mixHex('#55555F', C.or, li === 0 ? 0.6 : 0), 3); }));
      ctx.restore();
      txt(ctx, 'input layer', 760, yBase + MH + 56, { size: 36, weight: 700, color: C.txt, alpha: na * eo(t, 6.8, 0.4) });
    }

    // ---------- phase 2: W × X = R ----------
    if (compA > 0) {
      const n = curCell(t);
      const hiRow = t > 13.5 && t < 19.4 ? ORDER[Math.min(n, ORDER.length - 1)][0] : -1;
      ctx.save(); ctx.globalAlpha = compA;
      mat(ctx, W, L.W, my, CW, { cellFill: (i, k) => (i === hiRow ? hexA(C.or, 0.12 + 0.4 * kHi(t, k)) : null) });
      if (hiRow >= 0) { rrPath(ctx, L.W + 2, my + hiRow * CH + 2, D * CW - 4, CH - 4, 10); ctx.strokeStyle = C.or; ctx.lineWidth = 3; ctx.stroke(); }
      drawMath(ctx, '[or:W]', L.W + (D * CW) / 2, my + MH + 52, { size: 56 });
      txt(ctx, '=', L.eq + 48, YC, { size: 72, weight: 400, fam: MATH, color: C.txt2 });
      // + b
      if (pb > 0) {
        ctx.save(); ctx.globalAlpha *= pb;
        txt(ctx, '+', L.plus + 38, YC, { size: 72, weight: 400, fam: MATH, color: C.txt2 });
        mat(ctx, B.map((v) => [v]), L.b, my, CW, { bracket: hexA(C.green, 0.8), cellText: () => ({ c: C.green }) });
        drawMath(ctx, '[green:b]', L.b + CW / 2, my + MH + 52, { size: 56 });
        ctx.restore();
      }
      // σ( ... )
      if (ps > 0) {
        const gl = life(t, 24.5, 0.4, 26.2, 0.8);
        ctx.save(); ctx.shadowColor = hexA(C.or, 0.7); ctx.shadowBlur = 24 * gl;
        txt(ctx, 'σ', L.sigL + 46, YC, { size: 96, weight: 400, fam: MATH, italic: true, color: C.or, alpha: ps });
        paren(ctx, L.sigL + 104, my - 20, MH + 40, 1, C.or, ps);
        paren(ctx, L.sigR + 22, my - 20, MH + 40, -1, C.or, ps);
        ctx.restore();
      }
      // result
      const bAdd = (i) => eo(t, 22.6 + i * 0.08, 0.3), act = (i, j) => eo(t, 25.0 + (i + j * D) * 0.025, 0.35);
      mat(ctx, WX, L.R, my, CWR, {
        d: 2,
        cellFill: (i, j) => {
          const k = ORDER.findIndex(([a, b]) => a === i && b === j);
          const p = prog(t, cellStart(k), cellDur(k)); if (p <= 0) return null;
          const v = WX[i][j] + B[i] * bAdd(i), z = Math.max(0, v);
          const fa = act(i, j);
          const flash = life(t, 22.6 + i * 0.08, 0.15, 22.9 + i * 0.08, 0.4);
          let col = hexA(v >= 0 ? C.or : C.blue, 0.12 + 0.35 * Math.min(1, Math.abs(v) / 2));
          if (fa > 0) col = hexA(z > 0 ? C.or : '#2A2A33', z > 0 ? 0.15 + 0.35 * Math.min(1, z / 2) : 0.6);
          if (flash > 0) col = hexA(C.green, 0.15 + 0.3 * flash);
          if (k === n && t < 19.4) col = hexA(C.amber, 0.35);
          return col;
        },
        cellText: (i, j) => {
          const k = ORDER.findIndex(([a, b]) => a === i && b === j);
          const st = cellStart(k), du = cellDur(k), p = prog(t, st, du);
          if (p <= 0) return { s: '' };
          let v;
          if (k <= 1 && p < 1) { const kk = Math.min(D, Math.floor(p * (D + 0.5))); v = 0; for (let q = 0; q < kk; q++) v += W[i][q] * X[q][j]; }
          else v = WX[i][j];
          v += B[i] * bAdd(i);
          const fa = act(i, j);
          if (fa > 0.5) v = Math.max(0, v);
          return { s: fN(v, 2), c: fa > 0.5 && v === 0 ? C.txt3 : C.txt };
        },
      });
      drawMath(ctx, pb > 0.5 ? (ps > 0.5 ? '[or:σ](WX + [green:b])' : 'WX + [green:b]') : 'WX', L.R + (NT * CWR) / 2, my + MH + 52, { size: 52 });
      ctx.restore();
    }

    // ---------- phase 3: one block, stacked × N ----------
    if (stackK > 0) {
      const sa = stackK;
      const nB = 5;
      for (let q = nB - 1; q >= 0; q--) {
        const appear = q === 0 ? 1 : eo(t, 27.7 + q * 0.3, 0.4);
        if (appear <= 0) continue;
        const bw = lerp(1400, 560, stackK), bh = lerp(440, 120, stackK);
        const y = YC - bh / 2 + 110 - q * 92 * appear;
        const pulse = Math.max(0, Math.sin((t - 28.8) * 3.2 - q * 0.9)) ** 8 * eo(t, 28.8, 0.4);
        ctx.save(); ctx.globalAlpha = sa * appear * (1 - 0.12 * q);
        card(ctx, 960 - bw / 2, y, bw, bh, { r: 16, stroke: mixHex(C.border, C.or, 0.35 + 0.65 * pulse), glow: pulse > 0.05 ? hexA(C.or, 0.4 * pulse) : null });
        if (q === 0 || appear > 0) drawMath(ctx, '[or:σ](WX + [green:b])', 960, y + bh / 2, { size: 56, alpha: 1 });
        ctx.restore();
      }
      const na2 = eo(t, 28.6, 0.4);
      txt(ctx, '× N', 960 + 360, YC - 130, { size: 64, weight: 800, color: C.or, alpha: na2, scale: lerp(0.92, 1, na2) });
    }
  }
  function curCell(t) { let n = 0; for (let k = 0; k < ORDER.length; k++) if (t >= cellStart(k)) n = k; return n; }
  function colHi(t) { return ORDER[curCell(t)][1]; }
  // during the slow first two cells, light the k-th pair in sequence
  function kHi(t, k) {
    const n = curCell(t); if (n > 1) return 0.5;
    const p = prog(t, cellStart(n), cellDur(n)), kk = Math.floor(p * (D + 0.5));
    return kk === k ? 1 : kk > k ? 0.25 : 0;
  }
  return { duration: 30.0, draw };
})();
