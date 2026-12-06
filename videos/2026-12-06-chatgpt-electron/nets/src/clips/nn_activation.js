// 3) nn_activation: σ wraps wx + b; tanh and ReLU; the straight line bends into a real tanh fit;
// then a stack of σ layers (a real 3-layer MLP, trained) fits a complex curve.
const CLIP = (() => {
  const S = DATA.fits.s, CX = DATA.fits.complex;
  const SNAPS = CX.snaps.filter((s) => [0, 30, 80, 160, 300, 500, 800, 6000].includes(s.step));
  const EQ_Y = 165, EQ_S = 84;
  const MAIN = [660, 320, 1130, 600];
  const P = plotFrame(MAIN[0] + 60, MAIN[1] + 50, MAIN[2] - 120, MAIN[3] - 100, [-3.4, 3.4], [-1.55, 1.55]);
  const tanhF = (x) => Math.tanh(S.w * x + S.b), lineF = (x) => S.m * x + S.c;

  function miniCard(ctx, y, name, f, yr, a, t0, t) {
    if (a <= 0) return;
    const x = 140, w = 440, h = 260;
    ctx.save(); ctx.globalAlpha *= a; card(ctx, x, y, w, h, { r: 16 });
    txt(ctx, name, x + 28, y + 42, { size: 36, weight: 600, align: 'left', color: C.txt });
    const Pm = plotFrame(x + 40, y + 70, w - 80, h - 100, [-3, 3], yr);
    line(ctx, Pm.px, Pm.Y(0), Pm.px + Pm.pw, Pm.Y(0), '#3A3A44', 2); line(ctx, Pm.X(0), Pm.py, Pm.X(0), Pm.py + Pm.ph, '#3A3A44', 2);
    drawCurve(ctx, Pm, f, -3, 3, { color: C.or, lw: 5, upto: eo(t, t0 + 0.15, 0.7), n: 120 });
    ctx.restore();
  }
  function snapAt(u) {
    const f = u * (SNAPS.length - 1), k = Math.min(SNAPS.length - 2, Math.floor(f)), r = EIO(f - k);
    const A = SNAPS[k].y, B = SNAPS[k + 1].y;
    return { y: A.map((v, i) => lerp(v, B[i], r)), step: Math.round(lerp(SNAPS[k].step, SNAPS[k + 1].step, r)) };
  }

  function draw(ctx, t) {
    // ---------- equation: y = wx + b  ->  y = σ(wx + b) ----------
    const a0 = eo(t, 0.2, 0.4), k = eio(t, 2.4, 0.7);
    const up = eio(t, 4.2, 0.8), es = lerp(1.3, 1, up);
    ctx.save(); ctx.translate(960, lerp(470, EQ_Y, up)); ctx.scale(es, es); ctx.translate(-960, -EQ_Y);
    const wP = mathWidth(ctx, 'y = ', EQ_S), wS = mathWidth(ctx, '[or:σ(]', EQ_S), wI = mathWidth(ctx, 'wx + b', EQ_S), wC = mathWidth(ctx, '[or:)]', EQ_S);
    const x0a = 960 - (wP + wI) / 2, x0b = 960 - (wP + wS + wI + wC) / 2, x0 = lerp(x0a, x0b, k);
    drawMath(ctx, 'y = ', x0, EQ_Y, { size: EQ_S, align: 'left', alpha: a0 });
    drawMath(ctx, 'wx + b', x0 + wP + wS * k, EQ_Y, { size: EQ_S, align: 'left', alpha: a0 });
    if (k > 0) {
      ctx.save(); ctx.globalAlpha = k; ctx.shadowColor = hexA(C.or, 0.6); ctx.shadowBlur = 20 * life(t, 2.6, 0.4, 3.4, 0.8);
      drawMath(ctx, '[or:σ(]', x0 + wP - 30 * (1 - k), EQ_Y, { size: EQ_S, align: 'left' });
      drawMath(ctx, '[or:)]', x0 + wP + wS + wI + 30 * (1 - k), EQ_Y, { size: EQ_S, align: 'left' });
      ctx.restore();
    }
    const la = eo(t, 3.3, 0.4);
    if (la > 0) {
      const sx = x0b + wP + wS * 0.32;
      ctx.save(); ctx.globalAlpha = la; line(ctx, sx, EQ_Y + 50, sx, EQ_Y + 78, hexA(C.or, 0.8), 3); ctx.restore();
      txt(ctx, 'activation', sx, EQ_Y + 102, { size: 32, weight: 600, color: C.or, alpha: la });
    }
    ctx.restore();

    // ---------- tanh / ReLU minis (5.0, 5.5) -> out at 15 ----------
    const out = 1 - eo(t, 15.0, 0.4);
    miniCard(ctx, 330, 'tanh', Math.tanh, [-1.4, 1.4], eo(t, 5.0, 0.36) * out, 5.0, t);
    miniCard(ctx, 650, 'ReLU', (x) => Math.max(0, x), [-1.2, 3.2], eo(t, 5.5, 0.36) * out, 5.5, t);

    // ---------- main plot card ----------
    const mc = eo(t, 7.0, 0.45);
    if (mc > 0) {
      ctx.save(); ctx.globalAlpha = mc; card(ctx, ...MAIN, { r: 16 }); drawAxes(ctx, P, 1); ctx.restore();
    }
    // stage A: S data, line -> σ fit
    const sA = 1 - eo(t, 15.1, 0.5);
    const bend = eio(t, 11.0, 3.3);
    const land = life(t, 14.3, 0.25, 15.0, 0.8);
    if (mc > 0 && sA > 0) {
      const f = (x) => lerp(lineF(x), tanhF(x), bend);
      const ld = eo(t, 8.0, 0.7);
      // residuals
      S.x.forEach((x, i) => {
        const r = eo(t, 8.7 + i * 0.02, 0.3) * sA; if (r <= 0) return;
        ctx.save(); ctx.globalAlpha = r * 0.85; line(ctx, P.X(x), P.Y(f(x)), P.X(x), P.Y(S.y[i]), C.red, 2.5); ctx.restore();
      });
      ctx.save(); ctx.globalAlpha = sA; rrPath(ctx, ...MAIN, 16); ctx.clip();
      if (ld > 0) drawCurve(ctx, P, f, -3.3, 3.3, { color: mixHex(mixHex(C.blue, C.or, bend), C.green, land), lw: 6 + 3 * land, upto: ld });
      ctx.restore();
      S.x.forEach((x, i) => {
        const p = eo(t, 7.2 + i * 0.03, 0.3) * sA; if (p <= 0) return;
        ctx.save(); ctx.globalAlpha = p; circle(ctx, P.X(x), P.Y(S.y[i]), 9 * (1 + 0.08 * Math.sin(t * 2.3 + i * 1.7)), C.txt); ctx.restore();
      });
      // card label: mx + c  ->  σ(wx + b)
      const lA = eo(t, 8.0, 0.4) * (1 - eo(t, 12.6, 0.5)) * sA, lB = eo(t, 13.0, 0.5) * sA;
      drawMath(ctx, '[blue:mx + c]', MAIN[0] + 36, MAIN[1] + 52, { size: 48, align: 'left', alpha: lA });
      drawMath(ctx, 'σ(wx + b)', MAIN[0] + 36, MAIN[1] + 52, { size: 48, align: 'left', alpha: lB, color: mixHex(C.or, C.green, eo(t, 14.3, 0.3)) });
      const nl = eo(t, 14.4, 0.36) * sA;
      if (nl > 0) {
        const bx = MAIN[0] + MAIN[2] - 40, by = MAIN[1] + 52;
        ctx.save(); ctx.globalAlpha = nl; ctx.font = font(32, 700); const w = ctx.measureText('non-linear').width + 40;
        card(ctx, bx - w, by - 26, w, 52, { r: 26, fill: hexA(C.green, 0.14), stroke: C.green, shadow: false });
        txt(ctx, 'non-linear', bx - w / 2, by + 1, { size: 32, weight: 700, color: C.green, scale: lerp(0.92, 1, nl) }); ctx.restore();
      }
    }
    // stage B: stack of σ layers fits a complex curve
    const sB = eo(t, 15.6, 0.5);
    if (sB > 0) {
      const u = EIO(prog(t, 16.8, 3.9));
      const sn = snapAt(u);
      ctx.save(); rrPath(ctx, ...MAIN, 16); ctx.clip();
      const fit = (x) => { const g = CX.grid, i = clamp(Math.round(((x - g[0]) / (g[g.length - 1] - g[0])) * (g.length - 1)), 0, g.length - 1); return sn.y[i]; };
      const ca = eo(t, 16.6, 0.4);
      if (ca > 0) {
        ctx.save(); ctx.globalAlpha = ca; ctx.beginPath();
        let first = true;
        CX.grid.forEach((x, i) => { if (Math.abs(x) > 3.06) return; const X = P.X(x), Y = P.Y(sn.y[i]); first ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); first = false; });
        ctx.strokeStyle = C.or; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.shadowColor = hexA(C.or, 0.6); ctx.shadowBlur = 18; ctx.stroke(); ctx.restore();
      }
      ctx.restore();
      CX.x.forEach((x, i) => {
        const p = eo(t, 15.8 + i * 0.012, 0.3); if (p <= 0) return;
        ctx.save(); ctx.globalAlpha = p; circle(ctx, P.X(x), P.Y(CX.y[i]), 7.5 * (1 + 0.1 * Math.sin(t * 2.1 + i * 1.3)), C.txt); ctx.restore();
      });
      // step counter
      const sc = eo(t, 16.8, 0.4);
      if (sc > 0) {
        ctx.save(); ctx.globalAlpha = sc;
        txt(ctx, 'training step', MAIN[0] + 36, MAIN[1] + 50, { size: 28, weight: 600, align: 'left', color: C.txt2 });
        txt(ctx, sn.step.toLocaleString('en-US'), MAIN[0] + 236, MAIN[1] + 51, { size: 30, weight: 500, fam: MONO, align: 'left', color: C.txt });
        ctx.restore();
      }
      // the layer stack
      const labels = ['σ(W_1x + b_1)', 'σ(W_2h_1 + b_2)', 'σ(W_3h_2 + b_3)'];
      for (let i = 0; i < 3; i++) {
        const a = eo(t, 15.4 + i * 0.6, 0.36); if (a <= 0) continue;
        const y = 352 + i * 196, h = 128;
        const pulse = Math.max(0, Math.sin((t - 17 - i * 0.35) * 2.6)) ** 6 * eo(t, 17.0, 0.5);
        ctx.save(); ctx.globalAlpha = a;
        card(ctx, 140, y, 440, h, { r: 16, stroke: mixHex(C.border, C.or, 0.35 + 0.65 * pulse), glow: pulse > 0.05 ? hexA(C.or, 0.45 * pulse) : null });
        if (i < 2) arrow(ctx, 360, y + h + 12, 360, y + h + 58, '#55555F', 3, 14);
        ctx.restore();
        drawMath(ctx, labels[i], 360, y + h / 2, { size: 44, alpha: a, scale: lerp(0.92, 1, a), color: C.txt });
      }
      const aa = eo(t, 16.6, 0.36);
      if (aa > 0) { ctx.save(); ctx.globalAlpha = aa; arrow(ctx, 592, 620, 646, 620, '#55555F', 3, 14); ctx.restore(); }
    }
  }
  return { duration: 21.5, draw };
})();
