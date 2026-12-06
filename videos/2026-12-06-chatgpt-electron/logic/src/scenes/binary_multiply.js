// binary_multiply: AND / OR / NOT glow on "boolean logic"; 00101101 × 00010110 by shift-and-add
// (partial products row by row = AND of bits), rows summed into 0000001111011110 = 990.
(() => {
  const A = '00101101', B = '00010110';             // 45 × 22
  const R = (45 * 22).toString(2).padStart(16, '0'); // 0000001111011110 = 990
  const colX = (j) => 762 + j * 44;
  const Y_A = 345, Y_B = 395, Y_RULE1 = 420, Y_PP = 465, PP_H = 44, Y_RULE2 = 795, Y_RES = 848;
  const T_ROW = 9.0, ROW_DT = 0.5, T_RULE2 = 12.85, T_RES = 13.45, T_EQ = 14.3;
  const GLOW = { AND: 2.8, OR: 3.1, NOT: 3.4 };

  function flipBit(ctx, ch, x, y, t0, t, o = {}) {
    const { color = C.text, size = 40, glow = 0 } = o;
    const k = EO(P(t, t0, t0 + 0.2));
    if (k <= 0) return;
    ctx.save(); ctx.translate(x, y - size * 0.36); ctx.scale(1, k); ctx.translate(-x, -(y - size * 0.36));
    txt(ctx, ch, x, y, { size, weight: 500, fam: 'mono', align: 'center', color, alpha: k, glow });
    ctx.restore();
  }

  function boolPanel(ctx, t) {
    pop(ctx, t, 0.2, 360, 540, () => {
      card(ctx, 130, 190, 460, 700);
      txt(ctx, 'Boolean logic', 170, 262, { size: 40, weight: 800 });
      const rows = [['AND', 'A · B', 330], ['OR', 'A + B', 520], ['NOT', 'NOT A', 710]];
      rows.forEach(([g, ex, y], i) => {
        const a = ein(t, 0.45 + i * 0.15);
        let gl = ein(t, GLOW[g], 0.3) * lerp(1, 0.35, P(t, GLOW[g] + 0.6, GLOW[g] + 1.6));
        if (g === 'AND') { // pulse with each non-zero partial-product row
          for (let r = 0; r < 8; r++) if (B[7 - r] === '1') gl = Math.max(gl, Math.max(0, 1 - Math.abs(t - (T_ROW + r * ROW_DT + 0.15)) / 0.3));
        }
        if (g === 'OR' || g === 'NOT') gl = Math.max(gl, 0.35 * ein(t, GLOW[g]) * (t > 14.4 ? 0.7 + 0.3 * Math.sin((t - 14.4) * 4 + i) : 1));
        ctx.save(); ctx.globalAlpha *= a;
        gate(ctx, g, 205, y + 20, 120, g === 'NOT' ? 80 : 96, { lw: 5, wireLw: 4, L: 30, glow: gl, inLevels: [gl > 0.6 ? 1 : 0, gl > 0.6 ? 1 : 0], outLevel: gl > 0.6 ? 1 : 0 });
        txt(ctx, g, 400, y + 66, { size: 44, weight: 800, color: gl > 0.5 ? C.acc : C.text, glow: gl > 0.5 ? 16 * gl : 0 });
        txt(ctx, ex, 402, y + 106, { size: 26, weight: 500, fam: 'mono', color: C.sub });
        ctx.restore();
      });
    });
  }

  function bitStream(ctx, t) {
    const a = ein(t, 0.4, 0.6) * (1 - P(t, 5.25, 5.7));
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha *= a;
    rr(ctx, 670, 300, 1100, 570, 12); ctx.clip();
    ctx.font = font(30, 500, 'mono'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let r = 0; r < 10; r++) {
      const sp = (60 + rnd(r * 3) * 90) * (r % 2 ? 1 : -1), y = 330 + r * 56;
      for (let j = -2; j < 40; j++) {
        const x0 = 690 + j * 30 + ((t * sp) % 30), idx = j - Math.floor((t * sp) / 30);
        const bit = rnd(r * 97 + idx * 13) > 0.5;
        const edge = smooth((x0 - 670) / 120) * smooth((1770 - x0) / 120);
        ctx.globalAlpha = a * edge * (bit ? 0.75 : 0.35);
        ctx.fillStyle = bit ? C.acc : '#8A8A96';
        ctx.fillText(bit ? '1' : '0', x0, y);
      }
    }
    ctx.restore();
  }

  function multiply(ctx, t) {
    const ha = ein(t, 5.6, 0.4);
    if (ha <= 0) return;
    txt(ctx, 'multiply two 8-bit numbers', 700, 262, { size: 36, weight: 800, alpha: ha });
    txt(ctx, 'shift-and-add', 1750, 262, { size: 28, weight: 500, color: C.sub, align: 'right', alpha: ein(t, 7.2) });
    // operands
    for (let k = 0; k < 8; k++) {
      const j = 8 + k;
      flipBit(ctx, A[k], colX(j), Y_A, 5.75 + (7 - k) * 0.06, t, { color: A[k] === '1' ? C.text : '#9A9AA6' });
      // multiplier bit highlight: scan 7.6-8.8, then per row 9.0-13.0
      const bitIdx = 7 - k; // 0 = LSB
      let hl = 0;
      const scan = 7.6 + bitIdx * 0.15; hl = Math.max(hl, Math.max(0, 1 - Math.abs(t - scan) / 0.15) * 0.7);
      const tr = T_ROW + bitIdx * ROW_DT; if (t >= tr && t < tr + ROW_DT) hl = Math.max(hl, 1 - P(t, tr + ROW_DT - 0.12, tr + ROW_DT));
      if (hl > 0) { ctx.save(); ctx.globalAlpha *= hl; rr(ctx, colX(j) - 18, Y_B - 34, 36, 46, 8); ctx.strokeStyle = C.acc; ctx.lineWidth = 3; ctx.shadowColor = C.acc; ctx.shadowBlur = 14; ctx.stroke(); ctx.restore(); }
      flipBit(ctx, B[k], colX(j), Y_B, 6.3 + (7 - k) * 0.06, t, { color: B[k] === '1' ? C.acc : '#9A9AA6' });
    }
    txt(ctx, '×', colX(6), Y_B, { size: 40, weight: 500, fam: 'mono', align: 'center', alpha: ein(t, 6.3) });
    txt(ctx, '45', 1500, Y_A, { size: 38, weight: 600, color: C.sub, alpha: ein(t, 6.3) });
    txt(ctx, '× 22', 1500, Y_B, { size: 38, weight: 600, color: C.sub, alpha: ein(t, 6.9) });
    // rules
    const rule = (y, t0) => { const k = EO(P(t, t0, t0 + 0.4)); if (k <= 0) return; ctx.fillStyle = '#4A4A55'; ctx.fillRect(colX(15) + 22 - 708 * k, y, 708 * k, 2); };
    rule(Y_RULE1, 7.1); rule(Y_RULE2, T_RULE2);
    // partial products
    for (let i = 0; i < 8; i++) {
      const t0 = T_ROW + i * ROW_DT, one = B[7 - i] === '1', y = Y_PP + i * PP_H;
      if (t < t0) continue;
      const rowHl = one ? Math.max(0, 1 - P(t, t0 + 0.2, t0 + 0.9)) : 0;
      if (rowHl > 0) { ctx.save(); ctx.globalAlpha *= rowHl * 0.25; ctx.fillStyle = C.amber; rr(ctx, colX(8 - i) - 22, y - 32, 8 * 44, 42, 8); ctx.fill(); ctx.restore(); }
      for (let k = 0; k < 8; k++) {
        const j = 8 - i + k, ch = one ? A[k] : '0';
        const col = one ? (ch === '1' ? C.acc : C.text) : '#4E4E58';
        flipBit(ctx, ch, colX(j), y, t0 + (7 - k) * 0.03, t, { color: col });
      }
    }
    // tags
    pop(ctx, t, 9.15, 1600, 560, () => {
      txt(ctx, 'partial products', 1500, 548, { size: 30, weight: 700 });
      txt(ctx, '= AND of bits', 1500, 586, { size: 26, weight: 500, fam: 'mono', color: C.acc });
    });
    pop(ctx, t, 13.15, 1600, 720, () => {
      txt(ctx, 'add the rows', 1500, 712, { size: 30, weight: 700 });
      txt(ctx, '= adders', 1500, 750, { size: 26, weight: 500, fam: 'mono', color: C.acc });
    });
    // result
    const sweepX = colX(0) + (t - 14.6) * 900;
    for (let j = 0; j < 16; j++) {
      const t0 = T_RES + (15 - j) * 0.05;
      if (t < t0 + 0.05) txt(ctx, '·', colX(j), Y_RES, { size: 38, weight: 500, fam: 'mono', align: 'center', color: '#3A3A44', alpha: ein(t, T_RULE2) * (1 - P(t, t0, t0 + 0.05)) });
      const sh = t > 14.6 ? Math.max(0, 1 - Math.abs(colX(j) - sweepX) / 70) : 0;
      flipBit(ctx, R[j], colX(j), Y_RES, t0, t, { size: 42, color: R[j] === '1' ? mixCol(C.acc, '#FFD9C4', sh) : mixCol('#9A9AA6', C.text, sh), glow: R[j] === '1' ? 10 + 10 * sh : 0 });
    }
    pop(ctx, t, T_EQ, 1560, Y_RES - 14, () => txt(ctx, '= 990', 1500, Y_RES, { size: 40, weight: 800, color: C.acc, glow: 12 }));
  }

  window.SCENE = {
    draw(ctx, t) {
      boolPanel(ctx, t);
      pop(ctx, t, 0.3, 1220, 540, () => card(ctx, 650, 190, 1140, 700));
      pop(ctx, t, 0.6, 1220, 262, () => txt(ctx, 'everything = 0s and 1s', 1220, 262, { size: 36, weight: 800, align: 'center' }), { out: 5.3 });
      bitStream(ctx, t);
      multiply(ctx, t);
    },
  };
})();
