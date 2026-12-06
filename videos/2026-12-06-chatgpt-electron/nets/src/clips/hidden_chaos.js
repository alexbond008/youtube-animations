// 7) hidden_chaos: a frosted "black box" of hidden layers -> dive in -> an overwhelming field of numbers,
// multiplications and activations; a tiny "?" probe can't keep up.
const CLIP = (() => {
  const BOX = [560, 200, 800, 640];
  const T_DIVE = 8.6, D_DIVE = 1.3;
  const LV = [9.4, 11.0, 12.5, 14.0];
  const inN = Array.from({ length: 4 }, (_, k) => ({ x: 360, y: 520 + (k - 1.5) * 110 }));
  const outN = Array.from({ length: 3 }, (_, k) => ({ x: 1560, y: 520 + (k - 1) * 110 }));
  const HC = 7, HR = 8;
  const hid = []; for (let c = 0; c < HC; c++) for (let r = 0; r < HR; r++) hid.push({ u: (c + 0.5) / HC, v: (r + 0.5) / HR, c, r });
  const OPS = ['×', '+', 'σ', 'Σ'];

  function token(i, j, t, lvl) {
    const rate = 3 + hash(i, j, 1) * 14 * (1 + lvl);
    const s = Math.floor(t * rate + hash(i, j, 2) * 100);
    const h = hash(i, j, s);
    if (lvl >= 1 && h < 0.12) return OPS[Math.floor(hash(i, j, s, 7) * OPS.length)];
    const v = hash(j, i, s) * 4 - 2;
    return (v < 0 ? '−' : '') + Math.abs(v).toFixed(lvl >= 2 ? 1 : 2);
  }
  // field of flickering numbers in rect R; dens 0..1 per level
  function field(ctx, R, t, a) {
    if (a <= 0) return;
    ctx.save(); ctx.beginPath(); ctx.rect(...R); ctx.clip(); ctx.globalAlpha = a;
    ctx.translate(R[0], R[1]); ctx.scale(R[2] / W, R[3] / H); R = [0, 0, W, H]; // field lives in full-frame coords, the box is a window onto it
    const layers = [
      { n: 12, size: 38, t0: 0, col: C.txt, al: 0.6 },
      { n: 20, size: 26, t0: LV[1], col: C.txt2, al: 0.5 },
      { n: 34, size: 18, t0: LV[2], col: C.txt2, al: 0.45 },
      { n: 60, size: 12, t0: LV[3], col: C.txt3, al: 0.6 },
    ];
    layers.forEach((L, li) => {
      const la = li === 0 ? 1 : eo(t, L.t0, 0.6);
      if (la <= 0) return;
      const nx = L.n, ny = Math.round(L.n * 0.5625), cw = R[2] / nx, ch = R[3] / ny;
      ctx.font = font(L.size, 500, MONO); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const lvl = LV.filter((x) => t >= x).length - 1;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const fl = hash(i, j, li, Math.floor(t * (6 + li * 5)));
        if (fl < 0.25 - li * 0.04) continue;
        const s = token(i + li * 101, j, t, Math.max(0, lvl));
        const op = OPS.includes(s);
        ctx.globalAlpha = a * la * L.al * (0.4 + 0.6 * fl) * (op ? 1.4 : 1);
        ctx.fillStyle = op ? (s === 'σ' ? C.or : C.blue) : L.col;
        const ox = (li % 2 ? 0.5 : 0) * cw;
        ctx.fillText(s, R[0] + i * cw + cw / 2 + ox, R[1] + j * ch + ch / 2);
      }
    });
    // flickering connections (multiplications in flight)
    const nl = Math.floor(lerp(10, 140, eo(t, LV[1], 3.5)));
    for (let q = 0; q < nl; q++) {
      const s = Math.floor(t * 8 + q * 0.37);
      const x1 = R[0] + hash(q, s, 1) * R[2], y1 = R[1] + hash(q, s, 2) * R[3];
      const x2 = x1 + (hash(q, s, 3) - 0.5) * 500, y2 = y1 + (hash(q, s, 4) - 0.5) * 300;
      const ph = (t * 8 + q * 0.37) % 1;
      ctx.globalAlpha = a * 0.35 * Math.sin(ph * Math.PI);
      line(ctx, x1, y1, x2, y2, hash(q, s, 5) > 0.7 ? C.or : '#4A4A58', 1.5);
    }
    ctx.restore();
  }

  function draw(ctx, t) {
    const dive = eio(t, T_DIVE, D_DIVE);
    const R = [lerp(BOX[0], 0, dive), lerp(BOX[1], 0, dive), lerp(BOX[2], W, dive), lerp(BOX[3], H, dive)];
    const outer = (1 - eo(t, T_DIVE, 0.6));
    const ba = eo(t, 0.3, 0.6);
    // ---- outside network ----
    if (outer > 0) {
      ctx.save(); ctx.globalAlpha = outer;
      for (let wv = 0; wv < 8; wv++) {
        const ts = 1.0 + wv * 0.9;
        for (const n of inN) { const p = prog(t, ts, 0.5); if (p > 0 && p < 1) { ctx.save(); ctx.globalAlpha *= Math.sin(p * Math.PI); ctx.shadowColor = C.or; ctx.shadowBlur = 10; circle(ctx, lerp(n.x, BOX[0], p), lerp(n.y, 520 + (n.y - 520) * 0.4, p), 4.5, '#FFD9C9'); ctx.restore(); } }
        for (const n of outN) { const p = prog(t, ts + 0.9, 0.5); if (p > 0 && p < 1) { ctx.save(); ctx.globalAlpha *= Math.sin(p * Math.PI); ctx.shadowColor = C.or; ctx.shadowBlur = 10; circle(ctx, lerp(BOX[0] + BOX[2], n.x, p), lerp(520 + (n.y - 520) * 0.4, n.y, p), 4.5, '#FFD9C9'); ctx.restore(); } }
      }
      for (const n of inN) { line(ctx, n.x, n.y, BOX[0], 520 + (n.y - 520) * 0.4, '#3A3A46', 2); }
      for (const n of outN) { line(ctx, BOX[0] + BOX[2], 520 + (n.y - 520) * 0.4, n.x, n.y, '#3A3A46', 2); }
      [...inN, ...outN].forEach((n, i) => { const p = eo(t, 0.2 + i * 0.06, 0.36); ctx.save(); ctx.globalAlpha *= p; ctx.shadowColor = hexA(C.or, 0.7); ctx.shadowBlur = 22; circle(ctx, n.x, n.y, 26, '#3A2219'); ctx.shadowBlur = 0; circle(ctx, n.x, n.y, 26, null, C.or, 3); ctx.restore(); });
      txt(ctx, 'input', 360, 820, { size: 40, weight: 700, color: C.txt, alpha: eo(t, 0.6, 0.4) });
      txt(ctx, 'output', 1560, 820, { size: 40, weight: 700, color: C.txt, alpha: eo(t, 0.7, 0.4) });
      txt(ctx, 'hidden layers', 960, BOX[1] - 44, { size: 40, weight: 700, color: C.txt2, alpha: eo(t, 1.2, 0.4) });
      ctx.restore();
    }
    // ---- the box ----
    if (ba > 0) {
      ctx.save(); ctx.globalAlpha = ba;
      rrPath(ctx, ...R, lerp(24, 0, dive)); ctx.fillStyle = '#121216'; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 60 * (1 - dive); ctx.fill(); ctx.shadowBlur = 0;
      ctx.restore();
      // faint churning hidden network inside (grows with the box, fades into the field)
      const ia = ba * (1 - eo(t, T_DIVE + 0.6, 0.8));
      if (ia > 0) {
        ctx.save(); rrPath(ctx, ...R, 24); ctx.clip(); ctx.globalAlpha = ia;
        const P = (n) => [R[0] + n.u * R[2], R[1] + n.v * R[3]];
        const churn = 0.3 + 0.7 * eo(t, 4.5, 3.5);
        for (let c = 0; c < HC - 1; c++) for (let r = 0; r < HR; r++) for (let r2 = 0; r2 < HR; r2++) {
          const f = hash(c, r, r2, Math.floor(t * (4 + 10 * churn)));
          if (f > 0.35 * churn) continue;
          const [x1, y1] = P(hid[c * HR + r]), [x2, y2] = P(hid[(c + 1) * HR + r2]);
          ctx.globalAlpha = ia * (0.2 + 0.6 * f / 0.35); line(ctx, x1, y1, x2, y2, f < 0.06 ? C.or : '#3E3E4A', 1.6);
        }
        ctx.globalAlpha = ia;
        for (const n of hid) { const [x, y] = P(n); const lit = hash(n.c, n.r, Math.floor(t * 6)) < 0.15 * churn; circle(ctx, x, y, 9 + 4 * dive, lit ? '#5A3324' : '#24242C'); }
        ctx.restore();
      }
      // field inside the box: faint at first, then everything
      field(ctx, R, t, ba * lerp(0.15 + 0.25 * eo(t, 5.0, 3.0), 1, eo(t, T_DIVE + 0.3, 1.0)));
      // frosted glass + border + "?"
      ctx.save(); ctx.globalAlpha = ba * (1 - dive);
      rrPath(ctx, ...R, 24); ctx.fillStyle = 'rgba(22,22,26,0.45)'; ctx.fill();
      ctx.strokeStyle = '#3A3A46'; ctx.lineWidth = 2; ctx.stroke();
      const qa = 0.55 + 0.25 * Math.sin(t * 2.2);
      txt(ctx, '?', R[0] + R[2] / 2, R[1] + R[3] / 2 + 6, { size: 220, weight: 800, color: C.txt, alpha: qa * eo(t, 1.6, 0.6) });
      ctx.restore();
    }
    // ---- probe that can't keep up ----
    const pa = eo(t, 9.9, 0.4);
    if (pa > 0) {
      // signal hops between random points, faster and faster
      const hopRate = lerp(1.6, 7, eo(t, 11, 5));
      const tt = (t - 9.9) * hopRate;
      const hop = Math.floor(tt), fh = tt - hop;
      const pt = (h) => [200 + hash(h, 1) * 1520, 170 + hash(h, 2) * 740];
      const [ax, ay] = pt(hop), [bx, by] = pt(hop + 1);
      const sx = lerp(ax, bx, EIO(Math.min(1, fh * 2))), sy = lerp(ay, by, EIO(Math.min(1, fh * 2)));
      // after 15.6 the signal splits into many
      const split = eo(t, 15.6, 1.2);
      const nSig = 1 + Math.floor(split * 40);
      for (let q = 0; q < nSig; q++) {
        const [qx, qy] = q === 0 ? [sx, sy] : pt(hop * 31 + q * 7 + Math.floor(t * 9));
        ctx.save(); ctx.globalAlpha = pa * (q === 0 ? 1 : 0.8); ctx.shadowColor = C.amber; ctx.shadowBlur = 20; circle(ctx, qx, qy, q === 0 ? 10 : 7, C.amber); ctx.restore();
      }
      // probe follows with lag, then gives up
      const lag = (u) => { const h = Math.floor(u), f = u - h; const [x1, y1] = pt(h), [x2, y2] = pt(h + 1); return [lerp(x1, x2, smooth(f)), lerp(y1, y2, smooth(f))]; };
      const giveUp = eo(t, 15.8, 1.5);
      const pu = (t - 9.9) * lerp(1.2, 0.9, eo(t, 11, 4)) - 0.6;
      const [px0, py0] = lag(Math.max(0, pu));
      const stopT = 15.8, [pxs, pys] = lag(Math.max(0, (stopT - 9.9) * lerp(1.2, 0.9, eo(stopT, 11, 4)) - 0.6));
      const px = lerp(px0, pxs, giveUp), py = lerp(py0, pys, giveUp);
      const wob = giveUp * Math.sin(t * 7) * 6;
      ctx.save(); ctx.globalAlpha = pa;
      circle(ctx, px + wob, py, 46, 'rgba(14,14,16,0.85)', C.or, 4);
      txt(ctx, '?', px + wob, py + 3, { size: 52, weight: 800, color: C.or });
      line(ctx, px + 33, py + 33, px + 58, py + 58, C.or, 6);
      ctx.restore();
    }
    // ---- operation counter ----
    const ca = eo(t, 10.2, 0.4);
    if (ca > 0) {
      const e = lerp(2, 11.5, EIO(prog(t, 10.2, 7.5))) + 0.02 * Math.sin(t * 30);
      const n = Math.floor(Math.pow(10, e) + hash(Math.floor(t * 30)) * Math.pow(10, Math.max(0, e - 1)));
      ctx.save(); ctx.globalAlpha = ca; card(ctx, 130, 90, 600, 92, { r: 16, fill: 'rgba(22,22,26,0.92)' });
      txt(ctx, 'operations', 162, 136, { size: 30, weight: 600, color: C.txt2, align: 'left' });
      txt(ctx, n.toLocaleString('en-US'), 700, 137, { size: 36, weight: 700, fam: MONO, color: C.or, align: 'right' });
      ctx.restore();
    }
  }
  return { duration: 19.5, draw };
})();
