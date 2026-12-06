// 4) embeddings: matrix-multiplication motif -> token chips -> real embedding vectors (bge-small, first 6 of
// 384 dims) -> the vectors fly into a 2D PCA map of real embeddings where related words cluster.
const CLIP = (() => {
  const E = DATA.embeddings;
  const GROUP_COL = { people: C.green, poetry: C.or, hardware: C.blue };
  const SIDE = { king: 'l', queen: 'r', woman: 'r', man: 'r', Shakespeare: 'l', sonnet: 'l', poem: 'l', verse: 'r', GPU: 'r', chip: 'l', transistor: 'r', electron: 'r', silicon: 'r' };
  const TSIDE = { 'Shall': 'l', ' of': 't', ' minds': 'r' };
  const MX = (x) => 960 + (x - 0.012) * 1150, MY = (y) => 520 - (y - 0.058) * 900;
  const PANEL = [150, 110, 1620, 860];
  const chipX = (i) => 960 + (i - 1.5) * 330;
  const CHIP_Y = 250, VEC_Y = 360;

  // ---- 0 - 5: A x B = C motif ----
  function matmulMotif(ctx, t, a) {
    if (a <= 0) return;
    const n = 4, cs = 62, g = 8, M = n * cs + (n - 1) * g;
    const xs = [960 - 1.5 * M - 140, 960 - M / 2, 960 + M / 2 + 140], y0 = 540 - M / 2;
    const cell = (mi, r, c) => [xs[mi] + c * (cs + g), y0 + r * (cs + g)];
    const step = Math.floor(Math.max(0, t - 0.9) / 0.55), sp = (Math.max(0, t - 0.9) % 0.55) / 0.55;
    const R = step % n, Cc = Math.floor(step / n) % n;
    ctx.save(); ctx.globalAlpha = a;
    for (let mi = 0; mi < 3; mi++) {
      const ap = eo(t, 0.1 + mi * 0.2, 0.4);
      ctx.save(); ctx.globalAlpha *= ap;
      brackets(ctx, xs[mi] - 16, y0 - 16, M + 32, M + 32, '#6B6B75', 3, 14);
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const [x, y] = cell(mi, r, c);
        let fill = mixHex('#1E1E24', '#2C2C36', hash(mi, r, c));
        if (mi === 2) { const done = c * 0 + (r + c * n) < step || (r + c * n === step && sp > 0.7) || t > 0.9 + 16 * 0.55; fill = done ? mixHex('#2A2A33', C.or, 0.25 + 0.5 * hash(9, r, c)) : '#18181D'; }
        let stroke = null;
        if (t > 0.9 && mi === 0 && r === R) { fill = mixHex(fill, C.or, 0.55); stroke = C.or; }
        if (t > 0.9 && mi === 1 && c === Cc) { fill = mixHex(fill, C.blue, 0.55); stroke = C.blue; }
        if (t > 0.9 && mi === 2 && r === R && c === Cc) { stroke = C.amber; fill = mixHex(fill, C.amber, 0.5 * smooth(sp)); }
        rrPath(ctx, x, y, cs, cs, 10); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
      }
      ctx.restore();
    }
    txt(ctx, '×', (xs[0] + M + xs[1]) / 2, 540, { size: 80, weight: 400, fam: MATH, color: C.txt2, alpha: eo(t, 0.3, 0.4) });
    txt(ctx, '=', (xs[1] + M + xs[2]) / 2, 540, { size: 80, weight: 400, fam: MATH, color: C.txt2, alpha: eo(t, 0.5, 0.4) });
    ctx.restore();
  }

  function chip(ctx, s, x, y, a, glow = 0) {
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.font = font(46, 500, MONO);
    const disp = s.replace(/^ /, '·'), w = ctx.measureText(disp).width + 52;
    const sc = lerp(0.92, 1, a); ctx.translate(x, y); ctx.scale(sc, sc);
    card(ctx, -w / 2, -38, w, 76, { r: 14, stroke: mixHex(C.border, C.amber, 0.5 + 0.5 * glow), glow: glow > 0 ? hexA(C.amber, 0.35 * glow) : null });
    if (s.startsWith(' ')) { ctx.font = font(46, 500, MONO); const wd = ctx.measureText(disp).width; txt(ctx, '·', -wd / 2, 2, { size: 46, weight: 500, fam: MONO, color: C.txt3, align: 'left' }); txt(ctx, s.slice(1), -wd / 2 + ctx.measureText('·').width, 2, { size: 46, weight: 500, fam: MONO, color: C.txt, align: 'left' }); }
    else txt(ctx, s, 0, 2, { size: 46, weight: 500, fam: MONO, color: C.txt });
    ctx.restore();
  }

  function draw(ctx, t) {
    matmulMotif(ctx, t, 1 - eo(t, 5.3, 0.5));
    const pa = eo(t, 12.2, 0.5);
    if (pa > 0) { ctx.save(); ctx.globalAlpha = pa; card(ctx, ...PANEL, { r: 16 }); ctx.restore(); }

    // ---- tokens and their vectors (5.8 - 12.4) ----
    const leave = eio(t, 11.9, 0.6);
    const tokens = (pass) => E.tokens.forEach((tk, i) => {
      const x = chipX(i), ca = eo(t, 5.8 + i * 0.2, 0.36) * (1 - eo(t, 12.1, 0.4));
      if (pass === 0) chip(ctx, tk.t, x, CHIP_Y, ca, life(t, 7.0 + i * 0.8, 0.2, 7.6 + i * 0.8, 0.5));
      const va = eo(t, 7.0 + i * 0.8, 0.4);
      if (va <= 0) return;
      // vector collapses to a dot at 11.9 and flies to its PCA position by 13.6
      const fly = eio(t, 12.3, 1.3);
      const tx = MX(tk.x), ty = MY(tk.y);
      if (leave < 1 && pass === 0) {
        const vh = 7 * 52 + 20, vy = VEC_Y, s = 1 - leave;
        ctx.save(); ctx.globalAlpha = va * (1 - leave);
        ctx.translate(x, vy + vh / 2); ctx.scale(lerp(0.9, 1, va) * s, s); ctx.translate(-x, -(vy + vh / 2));
        brackets(ctx, x - 100, vy, 200, vh, '#8A8A94', 3, 14);
        ctx.restore();
        for (let d = 0; d < 7; d++) {
          const dy = vy + 36 + d * 52;
          const da = eo(t, 7.15 + i * 0.8 + d * 0.06, 0.3) * (1 - leave);
          if (d === 6) { txt(ctx, '⋮', x, lerp(vy + vh / 2, dy, s), { size: 40, weight: 700, color: C.txt2, alpha: da }); continue; }
          const settle = prog(t, 7.15 + i * 0.8 + d * 0.06, 0.5);
          const v = settle < 1 ? (hash(i, d, Math.floor(t * 30)) * 0.2 - 0.1) : tk.first[d];
          const col = mixHex(C.txt, v >= 0 ? C.or : C.blue, 0.55);
          txt(ctx, fmtV(v), x, lerp(vy + vh / 2, dy, s), { size: 34, weight: 500, fam: MONO, color: col, alpha: da, scale: s });
        }
      }
      if (leave > 0 && pass === 1) {
        const sx = x, sy = VEC_Y + 200;
        const px = lerp(sx, tx, fly), py = lerp(sy, ty, fly) - Math.sin(fly * Math.PI) * 120;
        const breathe = 1 + 0.12 * Math.sin(t * 2.4 + i);
        ctx.save(); ctx.globalAlpha = leave; ctx.shadowColor = C.amber; ctx.shadowBlur = 24;
        circle(ctx, px, py, lerp(16, 11, fly) * breathe, C.amber); ctx.restore();
        if (tk.t !== ' silicon') {
          const la = eo(t, 13.4, 0.4); const side = TSIDE[tk.t];
          const lx = side === 'l' ? tx - 22 : side === 'r' ? tx + 22 : tx, ly = side === 't' ? ty - 34 : ty + (side === 'r' ? 12 : 0);
          txt(ctx, tk.t.trim(), lx, ly, { size: 34, weight: 500, fam: MONO, color: C.amber, align: side === 'l' ? 'right' : side === 'r' ? 'left' : 'center', alpha: la });
        }
      }
    });
    tokens(0);
    const dl = eo(t, 10.3, 0.4) * (1 - eo(t, 11.8, 0.3));
    txt(ctx, 'each token → a list of 384 numbers', 960, 860, { size: 36, weight: 600, color: C.txt2, alpha: dl });

    // ---- the embedding map (12.2 - 19) ----
    if (pa <= 0) return;
    // cluster halos
    const groups = ['people', 'poetry', 'hardware'];
    groups.forEach((g, gi) => {
      const ws = E.words.filter((w) => w.group === g);
      const cx = ws.reduce((s, w) => s + MX(w.x), 0) / ws.length, cy = ws.reduce((s, w) => s + MY(w.y), 0) / ws.length;
      const rad = Math.max(...ws.map((w) => Math.hypot(MX(w.x) - cx, MY(w.y) - cy))) + 110;
      const ha = eo(t, 15.4 + gi * 0.35, 0.6) * (0.85 + 0.15 * Math.sin(t * 1.6 + gi));
      if (ha <= 0) return;
      const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      gr.addColorStop(0, hexA(GROUP_COL[g], 0.16 * ha)); gr.addColorStop(0.7, hexA(GROUP_COL[g], 0.07 * ha)); gr.addColorStop(1, hexA(GROUP_COL[g], 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
    });
    // words
    const order = { people: 0, poetry: 1, hardware: 2 };
    E.words.forEach((w, i) => {
      const t0 = 13.0 + order[w.group] * 0.55 + (i % 5) * 0.09;
      const a = eo(t, t0, 0.36); if (a <= 0) return;
      const x = MX(w.x), y = MY(w.y), col = GROUP_COL[w.group];
      const br = 1 + 0.1 * Math.sin(t * 2.0 + i * 0.9);
      const isSil = w.w === 'silicon', hit = isSil ? eo(t, 13.6, 0.3) : 0;
      ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = hexA(col, 0.7); ctx.shadowBlur = 16;
      circle(ctx, x, y, 11 * br * lerp(0.5, 1, a), col); ctx.restore();
      if (hit > 0) { ctx.save(); ctx.globalAlpha = hit * (0.6 + 0.4 * Math.sin(t * 4)); circle(ctx, x, y, 24, null, C.amber, 3); ctx.restore(); }
      const side = SIDE[w.w];
      txt(ctx, w.w, side === 'l' ? x - 24 : x + 24, y + 1, { size: 36, weight: 600, color: isSil ? mixHex(C.txt, C.amber, hit) : C.txt, align: side === 'l' ? 'right' : 'left', alpha: a });
    });
    tokens(1);
    txt(ctx, 'real embeddings · bge-small (open model) · projected to 2D', 960, PANEL[1] + PANEL[3] - 40, { size: 28, weight: 500, color: C.txt2, alpha: eo(t, 13.2, 0.5) });
  }
  function fmtV(v) { return (v < 0 ? '−' : ' ') + Math.abs(v).toFixed(3); }
  return { duration: 19.0, draw };
})();
