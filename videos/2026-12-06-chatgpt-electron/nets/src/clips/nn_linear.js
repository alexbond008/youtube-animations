// 2) nn_linear: each node is w·x + b; chained together they collapse into one y = mx + c, a straight line
// that cannot fit curved data.
const CLIP = (() => {
  const S = DATA.fits.s;
  const LX = 560; // centre of the left panel
  const chainY = 300;
  const nodes = [{ x: 330, eq: '[blue:w_1]x + [green:b_1]' }, { x: 560, eq: '[blue:w_2]h_1 + [green:b_2]' }, { x: 790, eq: '[blue:w_3]h_2 + [green:b_3]' }];
  const E1 = 'y = [blue:w_3]([blue:w_2]([blue:w_1]x + [green:b_1]) + [green:b_2]) + [green:b_3]';
  const E2a = 'y = (', E2m = '[blue:w_3w_2w_1]', E2b = ')x + (', E2c = '[green:w_3w_2b_1 + w_3b_2 + b_3]', E2 = E2a + E2m + E2b + E2c + ')';
  const E3 = 'y = [blue:m]x + [green:c]';
  const P = plotFrame(1130, 250, 620, 560, [-3.4, 3.4], [-1.7, 1.7]);
  const CARD = [1080, 190, 720, 690];

  function lineAt(t) { // the line "trying" slopes before settling on least squares
    const k = eio(t, 11.7, 2.3);
    const wob = Math.sin((t - 11.7) * 3.2) * (1 - k) * 0.55;
    return { m: S.m + wob, c: S.c - wob * 0.35 };
  }

  function draw(ctx, t) {
    // ---------- chain: x -> n1 -> n2 -> n3 -> y ----------
    const chainA = 1 - 0.45 * eo(t, 7.1, 0.6);
    const mv = eio(t, 6.2, 0.9), cs = lerp(1.3, 1, mv);
    ctx.save(); ctx.globalAlpha = chainA;
    ctx.translate(lerp(960, 560, mv), lerp(470, chainY + 50, mv)); ctx.scale(cs, cs); ctx.translate(-560, -(chainY + 50));
    const xa = eo(t, 0.25, 0.36);
    txt(ctx, 'x', 165, chainY, { size: 64, weight: 400, fam: MATH, italic: true, alpha: xa });
    for (let i = 0; i < 3; i++) {
      const n = nodes[i], p = eo(t, 0.6 + i * 0.8, 0.36), pe = eo(t, 0.8 + i * 0.8, 0.36);
      const prevX = i === 0 ? 195 : nodes[i - 1].x + 44;
      if (p > 0) { ctx.save(); ctx.globalAlpha *= p; arrow(ctx, prevX, chainY, n.x - 52, chainY, '#55555F', 3, 14); ctx.restore(); }
      if (p > 0) {
        ctx.save(); ctx.globalAlpha *= p; ctx.translate(n.x, chainY); const s = lerp(0.92, 1, p); ctx.scale(s, s);
        const hl = life(t, 3.2 + i * 0.7, 0.3, 3.9 + i * 0.7, 0.4);
        if (hl > 0) { ctx.shadowColor = hexA(C.or, 0.8 * hl); ctx.shadowBlur = 30 * hl; }
        circle(ctx, 0, 0, 44, C.card2); ctx.shadowColor = 'transparent'; circle(ctx, 0, 0, 44, null, mixHex('#55555F', C.or, hl), 3);
        ctx.restore();
      }
      if (pe > 0) {
        const hl = life(t, 3.2 + i * 0.7, 0.3, 3.9 + i * 0.7, 0.4);
        if (hl > 0) { ctx.save(); ctx.globalAlpha *= hl * 0.3; ctx.fillStyle = C.amber; rrPath(ctx, n.x - 98, chainY + 78, 196, 64, 10); ctx.fill(); ctx.restore(); }
        drawMath(ctx, n.eq, n.x, chainY + 110, { size: 44, alpha: pe, scale: lerp(0.92, 1, pe) });
      }
    }
    const ya = eo(t, 3.0, 0.36);
    if (ya > 0) { ctx.save(); ctx.globalAlpha *= ya; arrow(ctx, 834, chainY, 920, chainY, '#55555F', 3, 14); ctx.restore(); }
    txt(ctx, 'y', 950, chainY, { size: 64, weight: 400, fam: MATH, italic: true, alpha: ya });
    ctx.restore();

    // ---------- the three node equations fly down and merge ----------
    const fly = eio(t, 7.1, 0.7);
    if (fly > 0 && fly < 1) {
      for (let i = 0; i < 3; i++) {
        const n = nodes[i];
        drawMath(ctx, n.eq, lerp(n.x, LX + (i - 1) * 120, fly), lerp(chainY + 110, 560, fly), { size: 44, alpha: 1 - fly });
      }
    }
    // E1 nested (7.6 -> 9.0), E2 expanded (9.0 -> ), E3 y = mx + c (10.6)
    const a1 = eo(t, 7.6, 0.4) * (1 - eo(t, 9.0, 0.35));
    drawMath(ctx, E1, LX, lerp(560, 530, eo(t, 9.0, 0.35)), { size: 52, alpha: a1, scale: lerp(0.92, 1, eo(t, 7.6, 0.4)) });
    const a2 = eo(t, 9.2, 0.4);
    const e2y = 560;
    if (a2 > 0) {
      const dimE2 = 1 - 0.55 * eo(t, 10.6, 0.4);
      drawMath(ctx, E2, LX, e2y, { size: 46, alpha: a2 * dimE2, scale: lerp(0.95, 1, a2) });
      // underbraces -> m, c
      const wAll = mathWidth(ctx, E2, 46), x0 = LX - wAll / 2;
      const mx0 = x0 + mathWidth(ctx, E2a, 46), mx1 = x0 + mathWidth(ctx, E2a + E2m, 46);
      const cx0 = x0 + mathWidth(ctx, E2a + E2m + E2b, 46), cx1 = x0 + mathWidth(ctx, E2a + E2m + E2b + E2c, 46);
      const ab = eo(t, 9.9, 0.4) * dimE2;
      brace(ctx, mx0, mx1, e2y + 40, C.blue, ab); brace(ctx, cx0, cx1, e2y + 40, C.green, ab);
      drawMath(ctx, '[blue:m]', (mx0 + mx1) / 2, e2y + 88, { size: 44, alpha: ab });
      drawMath(ctx, '[green:c]', (cx0 + cx1) / 2, e2y + 88, { size: 44, alpha: ab });
    }
    const a3 = eo(t, 10.6, 0.4);
    if (a3 > 0) {
      const fail = eo(t, 14.5, 0.4);
      ctx.save(); ctx.globalAlpha = a3; card(ctx, LX - 250, 740, 500, 130, { r: 16, stroke: mixHex(C.or, C.red, fail), glow: hexA(mixHex(C.or, C.red, fail), 0.25) }); ctx.restore();
      drawMath(ctx, E3, LX, 806, { size: 76, alpha: a3, scale: lerp(0.92, 1, a3) });
    }

    // ---------- plot card ----------
    const pc = eo(t, 8.7, 0.45);
    if (pc <= 0) return;
    ctx.save(); ctx.globalAlpha = pc;
    card(ctx, ...CARD, { r: 16 });
    drawAxes(ctx, P, 1);
    ctx.restore();
    const fail = eo(t, 14.5, 0.4);
    const L = lineAt(t);
    // residuals
    if (fail > 0) {
      S.x.forEach((x, i) => {
        const r = eo(t, 14.5 + i * 0.03, 0.3);
        const yl = L.m * x + L.c, yd = S.y[i];
        const pulse = 0.75 + 0.25 * Math.sin(t * 5 + i);
        ctx.save(); ctx.globalAlpha = r * pulse; line(ctx, P.X(x), P.Y(yl), P.X(x), P.Y(lerp(yl, yd, r)), C.red, 3); ctx.restore();
      });
    }
    // the straight line
    const ld = eo(t, 11.0, 0.7);
    ctx.save(); rrPath(ctx, ...CARD, 16); ctx.clip();
    if (ld > 0) drawCurve(ctx, P, (x) => L.m * x + L.c, -3.3, 3.3, { color: mixHex(C.or, C.red, fail * 0.7), lw: 6, upto: ld, n: 2 });
    ctx.restore();
    // data points
    S.x.forEach((x, i) => {
      const p = eo(t, 9.0 + i * 0.045, 0.3); if (p <= 0) return;
      const tw = 1 + 0.08 * Math.sin(t * 2.3 + i * 1.7);
      ctx.save(); ctx.globalAlpha = p; circle(ctx, P.X(x), P.Y(S.y[i]), 9 * lerp(0.5, 1, p) * tw, C.txt); ctx.restore();
    });
    // fail badge
    if (fail > 0) {
      const bx = CARD[0] + 70, by = CARD[1] + 70, s = lerp(0.92, 1, fail);
      ctx.save(); ctx.globalAlpha = fail; ctx.translate(bx, by); ctx.scale(s, s);
      circle(ctx, 0, 0, 36, hexA(C.red, 0.18), C.red, 3);
      ctx.strokeStyle = C.red; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-13, -13); ctx.lineTo(13, 13); ctx.moveTo(13, -13); ctx.lineTo(-13, 13); ctx.stroke();
      ctx.restore();
    }
  }
  function brace(ctx, x0, x1, y, col, a) {
    if (a <= 0) return;
    const m = (x0 + x1) / 2, h = 14;
    ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(x0, y); ctx.quadraticCurveTo(x0, y + h, x0 + h, y + h); ctx.lineTo(m - h, y + h); ctx.quadraticCurveTo(m, y + h, m, y + 2 * h);
    ctx.quadraticCurveTo(m, y + h, m + h, y + h); ctx.lineTo(x1 - h, y + h); ctx.quadraticCurveTo(x1, y + h, x1, y); ctx.stroke(); ctx.restore();
  }
  return { duration: 16.6, draw };
})();
