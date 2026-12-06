// into_core: GPU die grid -> one core highlighted -> 0/1 rain inside it -> quick zoom into a MAC unit.
(() => {
  // --- die grid geometry ---
  const COLS = 16, ROWS = 12, CELL = 40, CORE = 32;
  const DX0 = 205, DY0 = 263; // first core cell origin
  const cores = [];
  const colX = (c) => DX0 + c * CELL + Math.floor(c / 4) * 14;
  const rowY = (r) => DY0 + r * CELL + (r >= 3 ? 14 : 0) + (r >= 6 ? 46 : 0) + (r >= 9 ? 14 : 0);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cores.push({ c, r, x: colX(c), y: rowY(r) });
  const dieX = 171, dieY = 229, dieW = colX(15) + CORE + 34 - 171, dieH = rowY(11) + CORE + 34 - 229;
  const HC = cores.find((k) => k.c === 11 && k.r === 3); // highlighted core
  // inset callout
  const IX = 1110, IY = 196, IW = 640, IH = 690;
  const SQ = { x: 1230, y: 290, s: 400 }; // enlarged core square
  const ZC = { x: SQ.x + SQ.s / 2, y: SQ.y + SQ.s / 2 };
  const ZOOM0 = 12.25, ZOOM1 = 14.25, ZS = 5.4; // smooth dive: the core square grows to fill the frame

  // --- MAC ticks ---
  const PAIRS = [[3, 2], [1, 4], [2, 5], [3, 3], [4, 2], [2, 6], [5, 1], [3, 4]];
  const T0 = 14.5, TP = 0.5;

  function drawDie(ctx, t) {
    // package + die
    const a0 = ein(t, 0.0, 0.5);
    card(ctx, dieX - 30, dieY - 30, dieW + 60, dieH + 60, { alpha: a0, r: 20 });
    ctx.save(); ctx.globalAlpha *= a0;
    rr(ctx, dieX, dieY, dieW, dieH, 10); ctx.fillStyle = '#121218'; ctx.fill(); ctx.strokeStyle = '#34343C'; ctx.lineWidth = 2; ctx.stroke();
    // L2 band
    const l2y = rowY(5) + CORE + 6;
    rr(ctx, DX0, l2y, colX(15) + CORE - DX0, 34, 6); ctx.fillStyle = '#1C1C24'; ctx.fill();
    ctx.restore();
    txt(ctx, 'shared cache', DX0 + (colX(15) + CORE - DX0) / 2, l2y + 18, { size: 20, weight: 500, fam: 'mono', color: '#6B6B76', align: 'center', base: 'middle', alpha: a0 * ein(t, 1.0) });
    // cores (staggered build 0.2 - 1.4 s)
    for (const k of cores) {
      const d = 0.2 + (k.c + k.r) * 0.035;
      const a = ein(t, d, 0.3);
      if (a <= 0) continue;
      const act = t > 3.0 ? 0.5 + 0.5 * Math.sin(t * (2 + rnd(k.c * 31 + k.r) * 5) + rnd(k.c + k.r * 17) * 6.28) : 0;
      const actA = clamp((t - 3.0) / 0.8) * Math.max(0, act) * 0.55;
      ctx.save(); ctx.globalAlpha *= a;
      rr(ctx, k.x, k.y, CORE, CORE, 5); ctx.fillStyle = mixCol('#22222B', '#3A2A24', actA); ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#3A3A44'; ctx.stroke();
      ctx.restore();
    }
    // highlight the chosen core
    const h = ein(t, 2.0, 0.4);
    if (h > 0) {
      const pulse = 0.5 + 0.5 * Math.sin((t - 2.0) * 4.0);
      ctx.save(); ctx.globalAlpha *= h;
      rr(ctx, HC.x - 3, HC.y - 3, CORE + 6, CORE + 6, 7); ctx.fillStyle = C.acc; ctx.shadowColor = C.acc; ctx.shadowBlur = 22 + 14 * pulse; ctx.fill();
      ctx.restore();
      // ring pulse
      const rp = ((t - 2.0) % 1.6) / 1.6;
      ctx.save(); ctx.globalAlpha *= h * (1 - rp) * 0.8; ctx.strokeStyle = C.acc; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(HC.x + CORE / 2, HC.y + CORE / 2, 24 + rp * 40, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    txt(ctx, 'GPU die', dieX, dieY + dieH + 82, { size: 34, weight: 700, alpha: ein(t, 0.6) });
    txt(ctx, 'thousands of tiny cores', dieX + 150, dieY + dieH + 82, { size: 30, weight: 500, color: C.sub, alpha: ein(t, 0.9) });
  }

  function drawInset(ctx, t) {
    const a = ein(t, 2.35, 0.45);
    if (a <= 0) return;
    // leader lines from the core to the card
    ctx.save(); ctx.globalAlpha *= a * 0.7; ctx.strokeStyle = C.acc; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
    const lp = ein(t, 2.2, 0.5);
    [[HC.x + CORE + 3, HC.y - 3, IX, IY + 40], [HC.x + CORE + 3, HC.y + CORE + 3, IX, IY + IH - 40]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(lerp(x1, x2, lp), lerp(y1, y2, lp)); ctx.stroke();
    });
    ctx.restore();
    pop(ctx, t, 2.35, IX + IW / 2, IY + IH / 2, () => {
      card(ctx, IX, IY, IW, IH);
      txt(ctx, 'one core', IX + 40, IY + 62, { size: 36, weight: 700 });
      txt(ctx, 'what is it doing?', IX + IW - 40, IY + 62, { size: 28, weight: 500, color: C.sub, align: 'right', alpha: ein(t, 3.4) * (1 - ein(t, 7.6, 0.3)) });
      // enlarged core square
      ctx.save();
      rr(ctx, SQ.x, SQ.y, SQ.s, SQ.s, 18); ctx.fillStyle = '#17120F'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = C.acc; ctx.shadowColor = C.acc; ctx.shadowBlur = 18; ctx.stroke();
      ctx.restore();
      // faint internal circuitry (before the bits)
      const circ = 1 - ein(t, 7.7, 0.5) * 0.75;
      ctx.save(); ctx.globalAlpha *= 0.35 * circ; ctx.strokeStyle = '#5A463C'; ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const yy = SQ.y + 40 + i * 40;
        ctx.beginPath(); ctx.moveTo(SQ.x + 30, yy);
        const xm = SQ.x + 80 + rnd(i * 7) * 220; ctx.lineTo(xm, yy); ctx.lineTo(xm + 20, yy + 20); ctx.lineTo(SQ.x + SQ.s - 30, yy + 20); ctx.stroke();
      }
      ctx.restore();
      // bits rain (on "zeros and ones" ~8 s)
      const ra = ein(t, 7.7, 0.5) * (1 - P(t, ZOOM0 + 0.1, ZOOM0 + 1.1));
      if (ra > 0) {
        ctx.save(); rr(ctx, SQ.x + 4, SQ.y + 4, SQ.s - 8, SQ.s - 8, 15); ctx.clip();
        ctx.font = font(30, 500, 'mono'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const cols = 10;
        for (let c = 0; c < cols; c++) {
          const speed = 140 + rnd(c * 13) * 160, off = rnd(c * 29) * 400;
          const x = SQ.x + 20 + c * ((SQ.s - 40) / (cols - 1));
          for (let j = 0; j < 10; j++) {
            const y = SQ.y - 40 + ((off + j * 48 + (t - 7.7) * speed) % (SQ.s + 80));
            const idx = Math.floor((off + j * 48 + (t - 7.7) * speed) / (SQ.s + 80));
            const bit = rnd(c * 101 + j * 17 + idx * 7) > 0.5 ? 1 : 0;
            const fadeEdge = smooth((y - SQ.y + 10) / 60) * smooth((SQ.y + SQ.s + 10 - y) / 60);
            ctx.globalAlpha = ra * fadeEdge * (bit ? 1 : 0.75);
            ctx.fillStyle = bit ? C.acc : '#7A7A86';
            if (bit) { ctx.shadowColor = C.acc; ctx.shadowBlur = 10; } else ctx.shadowBlur = 0;
            ctx.fillText(String(bit), x, y);
          }
        }
        ctx.restore();
      }
      txt(ctx, "it's all 0s and 1s", IX + IW / 2, IY + IH - 70, { size: 34, weight: 600, align: 'center', alpha: ein(t, 8.1) });
    });
  }

  function drawMAC(ctx, t, alpha) {
    if (alpha <= 0) return;
    ctx.save(); ctx.globalAlpha *= alpha;
    const cx = 960;
    card(ctx, 210, 190, 1500, 700, { r: 20 });
    txt(ctx, 'MAC:', 290, 290, { size: 52, weight: 800, color: C.acc });
    txt(ctx, 'multiply + accumulate', 290 + tw(ctx, 'MAC: ', 52, 800), 290, { size: 52, weight: 800 });
    txt(ctx, 'inside one core', 1630, 290, { size: 28, weight: 500, color: C.sub, align: 'right' });

    // which tick are we in?
    const k = clamp(Math.floor((t - T0) / TP), -1, PAIRS.length - 1);
    const ph = k >= 0 ? (t - T0 - k * TP) / TP : 0;
    let acc = 0; for (let i = 0; i < PAIRS.length; i++) if (t >= T0 + i * TP + TP * 0.88) acc += PAIRS[i][0] * PAIRS[i][1];
    const [w, x] = k >= 0 ? PAIRS[k] : ['–', '–'];

    // geometry
    const W_ = [420, 430], X_ = [420, 610], MUL = [730, 520], ADD = [1030, 520], REG = [1340, 520];
    const lvl = k >= 0 ? 1 : 0;
    const wPath = [[W_[0] + 70, W_[1]], [MUL[0] - 120, W_[1]], [MUL[0] - 50, MUL[1] - 22]];
    const xPath = [[X_[0] + 70, X_[1]], [MUL[0] - 120, X_[1]], [MUL[0] - 50, MUL[1] + 22]];
    const mPath = [[MUL[0] + 56, MUL[1]], [ADD[0] - 56, ADD[1]]];
    const aPath = [[ADD[0] + 56, ADD[1]], [REG[0] - 85, REG[1]]];
    const fb = [[REG[0] + 85, REG[1]], [REG[0] + 150, REG[1]], [REG[0] + 150, 690], [ADD[0], 690], [ADD[0], ADD[1] + 56]];
    [wPath, xPath, mPath, aPath, fb].forEach((pp) => { wire(ctx, pp, 0.25 * lvl, { lw: 5 }); arrowEnd(ctx, pp, 16, mixCol(C.off, C.acc, 0.25 * lvl)); });
    // travelling data pulses
    if (k >= 0 && ph < 1) {
      const pulse = (pp, a, b) => { const q = P(ph, a, b); if (q <= 0 || q >= 1) return; const [px, py] = polyAt(pp, polyLen(pp) * EIO(q)); ctx.save(); ctx.fillStyle = C.acc; ctx.shadowColor = C.acc; ctx.shadowBlur = 20; ctx.beginPath(); ctx.arc(px, py, 9, 0, 7); ctx.fill(); ctx.restore(); };
      pulse(wPath, 0.0, 0.35); pulse(xPath, 0.0, 0.35); pulse(mPath, 0.35, 0.6); pulse(fb, 0.3, 0.6); pulse(aPath, 0.6, 0.88);
    }
    // boxes
    const box = (cx_, cy_, w_, h_, label, val, hl) => {
      ctx.save(); rr(ctx, cx_ - w_ / 2, cy_ - h_ / 2, w_, h_, 14); ctx.fillStyle = '#1D1D24'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = hl > 0 ? mixCol('#3A3A44', C.acc, hl) : '#3A3A44';
      if (hl > 0) { ctx.shadowColor = C.acc; ctx.shadowBlur = 24 * hl; }
      ctx.stroke(); ctx.restore();
      txt(ctx, label, cx_ - w_ / 2 + 16, cy_ - h_ / 2 - 14, { size: 28, weight: 600, color: C.sub });
      txt(ctx, String(val), cx_, cy_ + 2, { size: 48, weight: 500, fam: 'mono', align: 'center', base: 'middle' });
    };
    box(W_[0], W_[1], 140, 84, 'weight w', w, k >= 0 ? 1 - P(ph, 0, 0.4) : 0);
    box(X_[0], X_[1], 140, 84, 'input x', x, k >= 0 ? 1 - P(ph, 0, 0.4) : 0);
    const regHl = k >= 0 ? Math.max(0, 1 - Math.abs(ph - 0.92) / 0.12) : 0;
    box(REG[0], REG[1], 170, 100, 'total a', acc, regHl);
    const op = (cx_, cy_, sym, hl) => {
      ctx.save(); ctx.beginPath(); ctx.arc(cx_, cy_, 56, 0, 7); ctx.fillStyle = '#1D1D24'; ctx.fill(); ctx.lineWidth = 4;
      ctx.strokeStyle = hl > 0 ? mixCol(C.text, C.acc, hl) : C.text; if (hl > 0) { ctx.shadowColor = C.acc; ctx.shadowBlur = 24 * hl; } ctx.stroke(); ctx.restore();
      txt(ctx, sym, cx_, cy_ + 3, { size: 64, weight: 500, align: 'center', base: 'middle', color: hl > 0.3 ? C.acc : C.text });
    };
    op(MUL[0], MUL[1], '×', k >= 0 ? Math.max(0, 1 - Math.abs(ph - 0.38) / 0.12) : 0);
    op(ADD[0], ADD[1], '+', k >= 0 ? Math.max(0, 1 - Math.abs(ph - 0.62) / 0.12) : 0);
    txt(ctx, 'multiply', MUL[0], MUL[1] + 100, { size: 28, weight: 500, color: C.sub, align: 'center' });
    txt(ctx, 'accumulate', (ADD[0] + REG[0] + 150) / 2, 630, { size: 28, weight: 500, color: C.sub, align: 'center' });
    // equation
    const eq = 'a ← a + w·x';
    txt(ctx, eq, cx, 820, { size: 56, weight: 500, fam: 'mono', align: 'center' });
    ctx.restore();
  }

  window.SCENE = {
    draw(ctx, t) {
      const z = EIO(P(t, ZOOM0, ZOOM1));
      const bgBack = P(t, 13.6, 14.2);   // dotted canvas returns as the core fills the frame
      if (bgBack < 1) {
        ctx.save();
        if (z > 0) {
          const S = Math.exp(lerp(0, Math.log(ZS), z));
          const tx = lerp(ZC.x, 960, z), ty = lerp(ZC.y, 540, z);
          ctx.translate(tx, ty); ctx.scale(S, S); ctx.translate(-ZC.x, -ZC.y);
        }
        drawDie(ctx, t); drawInset(ctx, t);
        ctx.restore();
      }
      if (bgBack > 0) { ctx.save(); ctx.globalAlpha = bgBack; bg(ctx); ctx.restore(); }
      const ma = ein(t, 13.75, 0.6);
      if (ma > 0) {
        ctx.save(); const s = lerp(0.94, 1, ma); ctx.translate(960, 540); ctx.scale(s, s); ctx.translate(-960, -540);
        drawMAC(ctx, t, ma); ctx.restore();
      }
    },
  };
})();
