// 6) training_loop: W starts random -> garbage output vs target -> error -> loop (check, adjust W, repeat)
// -> output converges -> loss curve drops.
const CLIP = (() => {
  const N = 5, CW = 84, CH = 62;
  const WC = [150, 170, 560, 470];        // W card
  const OC = [880, 170, 890, 470];        // output card
  const IT = [11.6, 13.2, 16.0, 17.0, 18.0, 20.0, 21.0, 22.0, 24.0, 25.0, 26.0];
  const S = ['qz%vbk!', 'qz%vbo!', 'qx#vco!', 'sx#vco!', 'sx#icom', 'sixicom', 'sixicon', 'sivicon', 'sinicon', 'simicon', 'sikicon', 'silicon'];
  const ERR = [1.0, 0.93, 0.85, 0.74, 0.62, 0.5, 0.4, 0.31, 0.22, 0.14, 0.07, 0.02];
  const TARGET = 'silicon';
  const wf = (i, j) => Math.round((hash(i, j, 3) * 2 - 1) * 10) / 10;
  const wk = (i, j, k) => { const A = Math.exp(-k / 3.5); return Math.round((wf(i, j) * (1 - A) + (hash(i, j, k, 9) * 2 - 1) * A) * 10) / 10; };
  const iterIdx = (t) => { let k = 0; for (let q = 0; q < IT.length; q++) if (t >= IT[q] + 0.35) k = q + 1; return k; };
  // loss data for the curve
  const LOSS = Array.from({ length: 120 }, (_, s) => { const u = s / 119; return 0.06 + 0.9 * Math.exp(-u / 0.2) + 0.05 * (hash(s, 5) - 0.5) * Math.exp(-u / 0.5); });

  function draw(ctx, t) {
    const k = iterIdx(t);
    const toLoss = eio(t, 27.9, 0.7);
    // ---------- W card ----------
    const wa = eo(t, 0.3, 0.45);
    const wm = eio(t, 6.1, 0.8), wsc = lerp(1.25, 1, wm);
    const wcx = WC[0] + WC[2] / 2, wcy = WC[1] + WC[3] / 2;
    ctx.save(); ctx.translate(lerp(960, wcx, wm), lerp(540, wcy, wm)); ctx.scale(wsc, wsc); ctx.translate(-wcx, -wcy);
    if (wa > 0) {
      ctx.save(); ctx.globalAlpha = wa; card(ctx, ...WC, { r: 16 }); ctx.restore();
      drawMath(ctx, '[or:W]', WC[0] + 46, WC[1] + 50, { size: 56, alpha: wa });
      txt(ctx, 'weights', WC[0] + 90, WC[1] + 52, { size: 30, weight: 600, color: C.txt2, align: 'left', alpha: wa });
      const gx = WC[0] + (WC[2] - N * CW) / 2, gy = WC[1] + 110;
      const rnd = eo(t, 4.4, 0.25);
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = gx + j * CW, y = gy + i * CH;
        let s = '?', col = C.txt3, fill = '#1E1E24';
        if (t >= 4.4) {
          const scr = t < 4.4 + 0.5 + (i + j) * 0.03;
          // current value, easing between iterations
          let v;
          if (scr) v = Math.round((hash(i, j, Math.floor(t * 30)) * 2 - 1) * 10) / 10;
          else {
            const q = IT.findIndex((T) => t < T + 0.45 && t >= T - 0.05);
            if (q >= 0) { const f = EIO(prog(t, IT[q], 0.4)); v = lerp(wk(i, j, q), wk(i, j, q + 1), f); v = Math.round(v * 10) / 10; }
            else v = wk(i, j, k);
          }
          s = fmt(v, 1); col = C.txt;
          fill = hexA(v >= 0 ? C.or : C.blue, 0.1 + 0.4 * Math.min(1, Math.abs(v)));
          const q = IT.findIndex((T) => t >= T && t < T + 0.7);
          if (q >= 0 && Math.abs(wk(i, j, q + 1) - wk(i, j, q)) > 0.05) { const fl = life(t, IT[q], 0.12, IT[q] + 0.3, 0.4); fill = mixHex('#1E1E24', C.amber, 0.25 + 0.4 * fl); }
          // after convergence: gentle shimmer to stay alive
          if (t > 27) fill = hexA(v >= 0 ? C.or : C.blue, (0.1 + 0.4 * Math.min(1, Math.abs(v))) * (0.85 + 0.15 * Math.sin(t * 2 + i + j * 1.3)));
        }
        ctx.save(); ctx.globalAlpha = wa * (t < 4.4 ? 1 : lerp(0.6, 1, rnd)); rrPath(ctx, x + 4, y + 4, CW - 8, CH - 8, 8); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
        const qp = t < 4.4 ? 0.55 + 0.45 * Math.sin(t * 3 - (i + j) * 0.6) : 1; // idle shimmer on the "?"s
        txt(ctx, s, x + CW / 2, y + CH / 2 + 1, { size: 28, weight: 500, fam: MONO, color: col, alpha: wa * qp });
      }
      const ra = life(t, 4.5, 0.3, 7.6, 0.4);
      if (ra > 0) { ctx.save(); ctx.globalAlpha = ra; ctx.font = font(30, 700); const w = ctx.measureText('random').width + 36;
        card(ctx, WC[0] + WC[2] - w - 24, WC[1] + 24, w, 50, { r: 25, fill: hexA(C.amber, 0.15), stroke: C.amber, shadow: false });
        txt(ctx, 'random', WC[0] + WC[2] - 24 - w / 2, WC[1] + 50, { size: 30, weight: 700, color: C.amber }); ctx.restore(); }
    }
    ctx.restore();
    // ---------- flow arrow W -> output ----------
    const fa = eo(t, 6.9, 0.4);
    if (fa > 0) {
      ctx.save(); ctx.globalAlpha = fa; arrow(ctx, WC[0] + WC[2] + 24, 405, OC[0] - 22, 405, '#55555F', 4, 18);
      // packets on each forward pass
      for (const T0 of [7.4, ...IT.map((T) => T + 0.6)]) { const p = prog(t, T0, 0.5); if (p > 0 && p < 1) { ctx.shadowColor = C.or; ctx.shadowBlur = 14; circle(ctx, lerp(WC[0] + WC[2] + 24, OC[0] - 30, p), 405, 7, '#FFD9C9'); ctx.shadowBlur = 0; } }
      ctx.restore();
    }
    // ---------- output card ----------
    const oa = eo(t, 6.8, 0.45);
    if (oa > 0) {
      ctx.save(); ctx.globalAlpha = oa; card(ctx, ...OC, { r: 16 }); ctx.restore();
      const lx = OC[0] + 48, vx = OC[0] + 250;
      txt(ctx, 'input', lx, OC[1] + 70, { size: 32, weight: 600, color: C.txt2, align: 'left', alpha: oa });
      txt(ctx, 'Shall minds of …', vx, OC[1] + 70, { size: 40, weight: 500, fam: MONO, color: C.txt, align: 'left', alpha: oa });
      // output string
      const outA = eo(t, 8.4, 0.35);
      txt(ctx, 'output', lx, OC[1] + 185, { size: 32, weight: 600, color: C.txt2, align: 'left', alpha: outA });
      if (outA > 0) {
        const s = S[k], done = k === S.length - 1 ? eo(t, IT[IT.length - 1] + 0.35, 0.4) : 0;
        const chg = IT.findIndex((T) => t >= T + 0.35 && t < T + 0.75);
        ctx.font = font(64, 700, MONO); const cw = ctx.measureText('m').width;
        for (let c = 0; c < s.length; c++) {
          const ok = s[c] === TARGET[c];
          const col = ok ? mixHex(C.txt, C.green, done) : C.red;
          const jit = !ok && t < 27 ? Math.sin(t * 9 + c * 2) * 2 : 0;
          const popc = chg >= 0 && S[chg][c] !== S[chg + 1][c] ? life(t, IT[chg] + 0.35, 0.1, IT[chg] + 0.5, 0.3) : 0;
          txt(ctx, s[c], vx + c * cw + cw / 2, OC[1] + 186 + jit, { size: 64, weight: 700, fam: MONO, color: col, alpha: outA, scale: 1 + 0.15 * popc });
        }
        if (done > 0) txt(ctx, '✓', vx + 7 * cw + 40, OC[1] + 186, { size: 60, weight: 800, color: C.green, alpha: done, scale: lerp(0.8, 1, done) });
      }
      const tgA = eo(t, 9.3, 0.35);
      txt(ctx, 'target', lx, OC[1] + 290, { size: 32, weight: 600, color: C.txt2, align: 'left', alpha: tgA });
      txt(ctx, TARGET, vx, OC[1] + 291, { size: 64, weight: 700, fam: MONO, color: C.green, align: 'left', alpha: tgA });
      // error bar
      const ea = eo(t, 10.0, 0.4);
      txt(ctx, 'error', lx, OC[1] + 400, { size: 32, weight: 600, color: C.txt2, align: 'left', alpha: ea });
      if (ea > 0) {
        const q = IT.findIndex((T) => t >= T + 0.35 && t < T + 0.85);
        let e = ERR[k]; if (q >= 0) e = lerp(ERR[q], ERR[q + 1], EO(prog(t, IT[q] + 0.35, 0.5)));
        const bw = 560 * e * ea;
        ctx.save(); ctx.globalAlpha = ea; rrPath(ctx, vx, OC[1] + 384, 560, 32, 16); ctx.fillStyle = '#22222A'; ctx.fill();
        rrPath(ctx, vx, OC[1] + 384, Math.max(32, bw), 32, 16); ctx.fillStyle = mixHex(C.green, C.red, Math.min(1, e * 1.4)); ctx.fill(); ctx.restore();
      }
    }
    // ---------- loop arrow (output -> back to W) ----------
    const la = eo(t, 11.2, 0.5) * (1 - toLoss);
    if (la > 0) {
      const x0 = OC[0] + OC[2] / 2, x1 = WC[0] + WC[2] / 2, y0 = OC[1] + OC[3] + 18, yb = 880;
      const path = (u) => { // cubic bezier from output bottom, down and round, to W bottom
        const P0 = [x0, y0], P1 = [x0, yb], P2 = [x1, yb], P3 = [x1, y0];
        const m = 1 - u; return [m * m * m * P0[0] + 3 * m * m * u * P1[0] + 3 * m * u * u * P2[0] + u * u * u * P3[0], m * m * m * P0[1] + 3 * m * m * u * P1[1] + 3 * m * u * u * P2[1] + u * u * u * P3[1]];
      };
      ctx.save(); ctx.globalAlpha = la; ctx.beginPath();
      for (let i = 0; i <= 80; i++) { const [x, y] = path(i / 80); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.strokeStyle = '#3A3A46'; ctx.lineWidth = 4; ctx.setLineDash([12, 12]); ctx.lineDashOffset = t * 40; ctx.stroke(); ctx.setLineDash([]);
      const [hx, hy] = path(1); arrow(ctx, hx, hy + 30, hx, hy, '#55555F', 4, 18);
      // a bright comet runs the loop on every iteration
      for (const T of IT) { const p = EIO(prog(t, T - 0.6, 0.6)); if (p <= 0 || p >= 1) continue;
        for (let tr = 0; tr < 10; tr++) { const u = Math.max(0, p - tr * 0.018); const [x, y] = path(u);
          ctx.save(); ctx.globalAlpha = la * (1 - tr / 10); ctx.shadowColor = C.or; ctx.shadowBlur = 18; circle(ctx, x, y, 9 - tr * 0.6, C.or); ctx.restore(); } }
      // loop icon + label at the bottom
      const spin = IT.reduce((s, T) => s + EIO(prog(t, T - 0.6, 0.6)), 0) * Math.PI * 2;
      const cx = (x0 + x1) / 2, cy = yb - 46;
      ctx.translate(cx - 205, cy); ctx.rotate(spin);
      ctx.strokeStyle = C.or; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 20, 0.3, Math.PI * 1.75); ctx.stroke();
      ctx.fillStyle = C.or; ctx.beginPath(); const ax = Math.cos(Math.PI * 1.75) * 20, ay = Math.sin(Math.PI * 1.75) * 20; ctx.moveTo(ax + 9, ay - 2); ctx.lineTo(ax - 3, ay - 9); ctx.lineTo(ax - 1, ay + 7); ctx.fill();
      ctx.restore();
      txt(ctx, 'check · adjust · repeat', (x0 + x1) / 2 + 20, yb - 44, { size: 32, weight: 600, color: C.txt2, alpha: la });
      const cnt = Math.min(IT.length, IT.filter((T) => t >= T - 0.6).length);
      if (cnt > 0) txt(ctx, `×${cnt}`, (x0 + x1) / 2 + 230, yb - 44, { size: 32, weight: 600, fam: MONO, color: C.or, align: 'left', alpha: la });
    }
    // ---------- loss curve ----------
    const lc = eo(t, 28.1, 0.5);
    if (lc > 0) {
      const LC = [150, 680, 1620, 330];
      ctx.save(); ctx.globalAlpha = lc; card(ctx, ...LC, { r: 16 });
      const px = LC[0] + 130, py = LC[1] + 40, pw = LC[2] - 200, ph = LC[3] - 100;
      line(ctx, px, py + ph, px + pw, py + ph, '#3A3A44', 2); line(ctx, px, py, px, py + ph, '#3A3A44', 2);
      txt(ctx, 'loss', LC[0] + 66, py + ph / 2, { size: 34, weight: 700, color: C.txt });
      txt(ctx, 'training steps →', px + pw, py + ph + 34, { size: 26, weight: 600, color: C.txt2, align: 'right' });
      const up = EIO(prog(t, 28.6, 4.0)), n = Math.max(2, Math.floor(up * (LOSS.length - 1)) + 1);
      const X = (s) => px + (s / (LOSS.length - 1)) * pw, Y = (v) => py + ph - (v / 1.0) * ph;
      ctx.beginPath(); for (let s = 0; s < n; s++) s ? ctx.lineTo(X(s), Y(LOSS[s])) : ctx.moveTo(X(s), Y(LOSS[s]));
      ctx.strokeStyle = C.or; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.shadowColor = hexA(C.or, 0.6); ctx.shadowBlur = 16; ctx.stroke(); ctx.shadowBlur = 0;
      const e = n - 1, pulse = 1 + 0.25 * Math.sin(t * 5);
      circle(ctx, X(e), Y(LOSS[e]), 10 * pulse, up >= 1 ? C.green : C.or);
      ctx.restore();
    }
    // the W and output cards lift slightly so the loss card fits
  }
  return { duration: 34.5, draw };
})();
