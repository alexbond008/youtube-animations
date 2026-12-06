// nmos_electrons: nMOS cross-section with a V_gate meter. V_gate > V_th -> inversion channel, electrons flow
// source -> drain = "1"; V_gate < V_th -> channel gone = "0"; then a clock speeds up to a GHz blur.
(() => {
  const VTH = 0.35, VLO = 0.10, VHI = 0.70, VMAX = 0.8;
  const T_UP0 = 5.9, T_UP1 = 7.1, T_ONE = 9.8, T_DN0 = 11.9, T_DN1 = 12.6, T_ZERO = 13.3, T_RULE = 13.7;
  const T_CLK = 15.4, CLK0 = 15.6, CLK1 = 18.6, F0 = 1.2, F1 = 500, T_GHZ = 18.0;
  const DT = 1 / 2400, TMAX = 21;
  const fOf = (t) => (t < CLK0 ? 0 : F0 * Math.exp(Math.log(F1 / F0) * Math.min(1, (t - CLK0) / (CLK1 - CLK0))));
  let PHI = null, FLOW = null;
  const lut = (arr, t) => { const i = clamp(t / DT, 0, arr.length - 1); const i0 = Math.floor(i); const i1 = Math.min(arr.length - 1, i0 + 1); return lerp(arr[i0], arr[i1], i - i0); };
  const blendHF = (t) => clamp((fOf(t) - 5) / 6);
  const sq = (t) => (t < CLK0 ? 0 : ((lut(PHI, t) % 1) < 0.5 ? 1 : 0));
  function vInst(t) {
    if (t < T_DN0) return lerp(VLO, VHI, EIO(P(t, T_UP0, T_UP1)));
    if (t < CLK0) return lerp(VHI, VLO, EIO(P(t, T_DN0, T_DN1)));
    return sq(t) ? VHI : VLO;
  }
  function vGate(t) { const b = blendHF(t); return lerp(vInst(t), 0.40 + 0.015 * Math.sin(t * 47), b); }
  function chan(t) {
    const b = blendHF(t);
    const ci = smooth((vInst(t) - (VTH - 0.03)) / 0.08);
    return lerp(ci, 0.5 + 0.06 * Math.sin(t * 41), b);
  }

  // geometry
  const SUB = { x: 200, y: 440, w: 940, h: 360 };
  const SRC = { x: 250, y: 440, w: 250, h: 135 }, DRN = { x: 840, y: 440, w: 250, h: 135 };
  const OX = { x: 480, y: 422, w: 380, h: 18 }, GT = { x: 490, y: 340, w: 360, h: 82 };
  const CH = { x: 480, y: 440, w: 380, h: 16 };
  const MET = { x: 1300, y: 280, w: 60, h: 480 };
  const vy = (v) => MET.y + MET.h - (v / VMAX) * MET.h;

  function well(ctx, r, a) {
    ctx.save(); ctx.globalAlpha *= a;
    ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.w, r.y); ctx.lineTo(r.x + r.w, r.y + r.h - 44);
    ctx.quadraticCurveTo(r.x + r.w, r.y + r.h, r.x + r.w - 44, r.y + r.h); ctx.lineTo(r.x + 44, r.y + r.h);
    ctx.quadraticCurveTo(r.x, r.y + r.h, r.x, r.y + r.h - 44); ctx.closePath();
    ctx.fillStyle = '#173656'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#2F6AA0'; ctx.stroke();
    ctx.restore();
  }
  function electron(ctx, x, y, a, r = 5.5) {
    if (a <= 0.01) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = C.acc; ctx.shadowColor = C.acc; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
  }

  function crossSection(ctx, t) {
    const aSub = ein(t, 0.1, 0.5), aWell = ein(t, 0.5, 0.45), aOx = ein(t, 0.9, 0.4), aGt = ein(t, 1.2, 0.4), aLbl = ein(t, 1.6, 0.5);
    // substrate
    ctx.save(); ctx.globalAlpha *= aSub;
    const g = ctx.createLinearGradient(0, SUB.y, 0, SUB.y + SUB.h); g.addColorStop(0, '#1F2638'); g.addColorStop(1, '#161A26');
    rr(ctx, SUB.x, SUB.y, SUB.w, SUB.h, 14); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#2E3550'; ctx.stroke();
    ctx.restore();
    txt(ctx, 'p-type silicon (substrate)', SUB.x + SUB.w / 2, SUB.y + SUB.h - 30, { size: 28, weight: 600, color: '#8A93B0', align: 'center', alpha: aLbl });
    well(ctx, SRC, aWell); well(ctx, DRN, aWell);
    txt(ctx, 'n+', SRC.x + SRC.w / 2, SRC.y + 112, { size: 30, weight: 700, color: '#8EC5FF', align: 'center', alpha: aLbl });
    txt(ctx, 'n+', DRN.x + DRN.w / 2, DRN.y + 112, { size: 30, weight: 700, color: '#8EC5FF', align: 'center', alpha: aLbl });
    // channel glow
    const c = chan(t);
    if (c > 0.01) {
      ctx.save(); ctx.globalAlpha *= c; ctx.shadowColor = C.acc; ctx.shadowBlur = 30;
      const cg = ctx.createLinearGradient(0, CH.y, 0, CH.y + CH.h); cg.addColorStop(0, 'rgba(217,119,87,0.95)'); cg.addColorStop(1, 'rgba(217,119,87,0.25)');
      ctx.fillStyle = cg; ctx.fillRect(CH.x - 10, CH.y, CH.w + 20, CH.h); ctx.restore();
    }
    // oxide + gate
    ctx.save(); ctx.globalAlpha *= aOx; ctx.fillStyle = '#C9CCD6'; ctx.fillRect(OX.x, OX.y, OX.w, OX.h); ctx.restore();
    ctx.save(); ctx.globalAlpha *= aGt;
    const mg = ctx.createLinearGradient(0, GT.y, 0, GT.y + GT.h); mg.addColorStop(0, '#9AA0AE'); mg.addColorStop(1, '#6C717E');
    rr(ctx, GT.x, GT.y, GT.w, GT.h, 6); ctx.fillStyle = mg; ctx.fill();
    ctx.restore();
    txt(ctx, 'gate', GT.x + GT.w / 2, GT.y + 40, { size: 32, weight: 800, color: '#15151A', align: 'center', base: 'middle', alpha: aGt });
    // + charge on the gate when high
    if (c > 0.02) for (let i = 0; i < 7; i++) txt(ctx, '+', GT.x + 40 + i * 47, GT.y + GT.h - 8, { size: 26, weight: 800, color: '#7A2E14', align: 'center', alpha: aGt * c });
    // contacts + terminals
    ctx.save(); ctx.globalAlpha *= aGt; ctx.fillStyle = '#8A8F9C';
    rr(ctx, 270, 404, 130, 36, 5); ctx.fill(); rr(ctx, 940, 404, 130, 36, 5); ctx.fill();
    ctx.restore();
    wire(ctx, [[335, 404], [335, 310]], 0, { lw: 6, alpha: aGt });
    wire(ctx, [[1005, 404], [1005, 310]], 0, { lw: 6, alpha: aGt });
    wire(ctx, [[670, 340], [670, 310]], vGate(t) > VTH ? 1 : 0, { lw: 6, alpha: aGt });
    txt(ctx, 'source', 335, 290, { size: 32, weight: 700, align: 'center', alpha: aLbl });
    txt(ctx, 'drain', 1005, 290, { size: 32, weight: 700, align: 'center', alpha: aLbl });
    vsub(ctx, 'V', 'gate', 670, 290, { size: 32, weight: 700, align: 'center', alpha: aLbl });
    // oxide callout
    ctx.save(); ctx.globalAlpha *= aLbl; ctx.strokeStyle = C.sub; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(866, 430); ctx.lineTo(900, 380); ctx.stroke(); ctx.restore();
    txt(ctx, 'oxide', 906, 382, { size: 26, weight: 600, color: C.sub, alpha: aLbl });

    // electrons sitting in the n+ wells (jiggle)
    [SRC, DRN].forEach((r, wi) => {
      for (let i = 0; i < 14; i++) {
        const sx = r.x + 30 + rnd(i * 7 + wi * 101) * (r.w - 60), sy = r.y + 28 + rnd(i * 13 + wi * 57) * 60;
        const jx = 4 * Math.sin(t * (3 + rnd(i) * 3) + i), jy = 3 * Math.cos(t * (2.5 + rnd(i * 3) * 3) + i * 2);
        if (Math.abs(sx - (r.x + r.w / 2)) < 30 && sy > r.y + 80) continue; // keep "n+" label clear
        electron(ctx, sx + jx, sy + jy, aWell * 0.9);
      }
    });
    // electron stream through the channel: source -> drain
    const x0 = 420, x1 = 920, L = x1 - x0, sp = 34, n = Math.floor(L / sp);
    const S = lut(FLOW, t);
    for (let i = 0; i < n; i++) {
      const d = ((i * sp + S) % L + L) % L, x = x0 + d;
      const edge = smooth(d / 50) * smooth((L - d) / 50);
      electron(ctx, x, CH.y + 8 + 2 * Math.sin(i * 1.7 + t * 6), c * edge);
    }
    // channel label
    const la = ein(t, 7.0) * (1 - P(t, T_DN0 + 0.3, T_DN0 + 0.6)) * (t < T_CLK ? 1 : 0);
    if (la > 0) {
      ctx.save(); ctx.globalAlpha *= la; ctx.strokeStyle = C.acc; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(670, 462); ctx.lineTo(670, 492); ctx.stroke(); ctx.restore();
      txt(ctx, 'inversion channel', 670, 528, { size: 30, weight: 700, color: C.acc, align: 'center', alpha: la });
      txt(ctx, 'electrons flow →', 670, 566, { size: 26, weight: 500, color: C.sub, align: 'center', alpha: la * ein(t, 7.5) });
    }
    // legend + footnote
    const fa = aLbl * (1 - P(t, T_CLK - 0.2, T_CLK + 0.1));
    electron(ctx, 214, 832, fa); txt(ctx, 'electron', 230, 841, { size: 26, weight: 500, color: C.sub, alpha: fa });
    txt(ctx, 'simplified planar nMOS · GPUs use FinFETs, same principle', SUB.x + SUB.w, 841, { size: 24, weight: 500, color: '#7A7A86', align: 'right', alpha: fa });
  }

  function meter(ctx, t) {
    const a = ein(t, 1.8, 0.5);
    if (a <= 0) return;
    const v = vGate(t);
    ctx.save(); ctx.globalAlpha *= a;
    vsub(ctx, 'V', 'gate', MET.x + MET.w / 2, 250, { size: 34, weight: 800, align: 'center' });
    rr(ctx, MET.x, MET.y, MET.w, MET.h, 12); ctx.fillStyle = '#1A1A20'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#3A3A44'; ctx.stroke();
    // fill
    const above = v > VTH;
    ctx.save(); rr(ctx, MET.x, MET.y, MET.w, MET.h, 12); ctx.clip();
    ctx.fillStyle = above ? C.acc : '#5A6B8A'; if (above) { ctx.shadowColor = C.acc; ctx.shadowBlur = 24; }
    ctx.fillRect(MET.x, vy(v), MET.w, MET.y + MET.h - vy(v)); ctx.restore();
    // ticks
    for (let k = 0; k <= 4; k++) { const vv = k * 0.2, y = vy(vv); ctx.fillStyle = '#55555F'; ctx.fillRect(MET.x - 12, y - 1, 10, 2); txt(ctx, vv.toFixed(1), MET.x - 18, y + 8, { size: 22, weight: 500, fam: 'mono', color: '#7A7A86', align: 'right' }); }
    // V_th
    ctx.save(); ctx.setLineDash([10, 8]); ctx.strokeStyle = C.amber; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(MET.x - 16, vy(VTH)); ctx.lineTo(MET.x + MET.w + 40, vy(VTH)); ctx.stroke(); ctx.restore();
    vsub(ctx, 'V', 'th', MET.x + MET.w + 48, vy(VTH) + 11, { size: 32, weight: 800, color: C.amber });
    const hb = blendHF(t);
    txt(ctx, `${v.toFixed(2)} V`, MET.x + MET.w / 2, MET.y + MET.h + 50, { size: 32, weight: 500, fam: 'mono', align: 'center', color: above ? C.acc : C.text, alpha: 1 - hb });
    txt(ctx, 'on / off', MET.x + MET.w / 2, MET.y + MET.h + 50, { size: 30, weight: 700, align: 'center', color: C.acc, alpha: hb });
    ctx.restore();
  }

  function digitCard(ctx, t) {
    const a = ein(t, 2.0, 0.5);
    if (a <= 0) return;
    const X = 1500, Y = 300, Wd = 270, Hd = 340, cx = X + Wd / 2;
    card(ctx, X, Y, Wd, Hd, { alpha: a });
    const b = blendHF(t);
    const clk = t >= CLK0;
    if (!clk) {
      const oneA = ein(t, T_ONE, 0.3) * (1 - P(t, 12.35, 12.6));
      const zeroA = ein(t, T_ZERO, 0.3);
      const dashA = a * (1 - ein(t, T_ONE - 0.1)) + 0;
      txt(ctx, '–', cx, Y + 210, { size: 200, weight: 800, color: '#3A3A44', align: 'center', alpha: dashA });
      pop(ctx, t, T_ONE, cx, Y + 150, () => txt(ctx, '1', cx, Y + 230, { size: 230, weight: 800, color: C.acc, align: 'center', glow: 30 }), { out: 12.35 });
      pop(ctx, t, T_ZERO, cx, Y + 150, () => txt(ctx, '0', cx, Y + 230, { size: 230, weight: 800, color: C.text, align: 'center' }), { out: CLK0 - 0.2 });
      if (oneA > 0.02) pill(ctx, 'ON', cx, Y + 292, { size: 30, weight: 800, color: C.acc, stroke: C.acc, fill: '#1E1613' });
      else if (zeroA > 0.02) pill(ctx, 'OFF', cx, Y + 292, { size: 30, weight: 800, color: C.sub, stroke: '#3A3A44' });
    } else {
      // clocked: digit follows the clock, then becomes a fast bit ribbon
      const s = sq(t), single = 1 - b;
      if (single > 0.01) txt(ctx, s ? '1' : '0', cx, Y + 230, { size: 230, weight: 800, color: s ? C.acc : C.text, align: 'center', alpha: single * ein(t, CLK0 - 0.1, 0.2), glow: s ? 30 : 0 });
      if (b > 0.01) {
        ctx.save(); rr(ctx, X + 6, Y + 6, Wd - 12, Hd - 12, 12); ctx.clip();
        for (let row = 0; row < 4; row++) {
          const spd = 700 + row * 140, off = (t - CLK0) * spd, y = Y + 80 + row * 66;
          for (let k = -1; k < 9; k++) {
            const idx = Math.floor(off / 40) - k, x = X + Wd + 20 - ((off % 40) + k * 40) - 20;
            const bit = rnd(idx * 7 + row * 131) > 0.5 ? 1 : 0;
            txt(ctx, String(bit), x, y, { size: 44, weight: 700, fam: 'mono', color: bit ? C.acc : '#B8B8C2', align: 'center', alpha: b * 0.85 });
          }
        }
        ctx.restore();
        txt(ctx, 'switching', cx, Y + Hd - 26, { size: 28, weight: 700, color: C.sub, align: 'center', alpha: b });
      }
    }
    // the rule
    const ra = ein(t, T_RULE, 0.4) * (1 - P(t, T_CLK - 0.2, T_CLK + 0.1));
    if (ra > 0) {
      const line = (y, res, col) => {
        let x = X;
        x += vsub(ctx, 'V', 'gate', x, y, { size: 28, weight: 700, alpha: ra });
        txt(ctx, res[0], x + 10, y, { size: 28, weight: 700, alpha: ra }); x += 10 + tw(ctx, res[0], 28, 700) + 10;
        x += vsub(ctx, 'V', 'th', x, y, { size: 28, weight: 700, alpha: ra, color: C.amber });
        txt(ctx, '→ ' + res[1], x + 14, y, { size: 28, weight: 800, color: col, alpha: ra });
      };
      line(700, ['>', '1'], C.acc); line(744, ['<', '0'], C.text);
    }
  }

  function clockStrip(ctx, t) {
    if (t < T_CLK) return;
    pop(ctx, t, T_CLK, 980, 918, () => {
      card(ctx, 200, 852, 1560, 132);
      txt(ctx, 'clock', 232, 928, { size: 30, weight: 700, fam: 'mono', color: C.sub });
      const X0 = 350, X1 = 1728, yh = 878, yl = 958, win = 2.0;
      ctx.save(); rr(ctx, X0, 860, X1 - X0, 116, 6); ctx.clip();
      const dense = clamp((fOf(t) - 60) / 200);
      if (dense > 0) { ctx.fillStyle = `rgba(217,119,87,${0.28 * dense})`; const xs = X0 + (clamp((CLK0 - (t - win)) / win)) * (X1 - X0); ctx.fillRect(Math.max(X0, xs), yh, X1 - Math.max(X0, xs), yl - yh); }
      ctx.beginPath(); let prev = null;
      const N = Math.round(win / DT), stepN = 1;
      for (let i = 0; i <= N; i += stepN) {
        const tau = t - win + i * DT; const x = X0 + (i / N) * (X1 - X0);
        const v = tau < CLK0 ? 0 : sq(tau), y = v ? yh : yl;
        if (prev === null) ctx.moveTo(x, y); else if (v !== prev) { ctx.lineTo(x, prev ? yh : yl); ctx.lineTo(x, y); }
        prev = v;
      }
      ctx.lineTo(X1, prev ? yh : yl);
      ctx.lineWidth = 3; ctx.strokeStyle = C.acc; ctx.shadowColor = C.acc; ctx.shadowBlur = 10; ctx.stroke();
      ctx.restore();
    });
    pop(ctx, t, T_GHZ, 960, 160, () => {
      const s1 = 'GHz', s2 = 'billions of times a second';
      const w1 = tw(ctx, s1, 44, 800), w2 = tw(ctx, s2, 36, 700), w = w1 + w2 + 34 + 56, h = 84;
      ctx.save(); ctx.shadowColor = C.acc; ctx.shadowBlur = 24; rr(ctx, 960 - w / 2, 160 - h / 2, w, h, h / 2); ctx.fillStyle = '#1E1613'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = C.acc; ctx.stroke(); ctx.restore();
      txt(ctx, s1, 960 - w / 2 + 28, 160 + 2, { size: 44, weight: 800, color: C.acc, base: 'middle' });
      txt(ctx, s2, 960 - w / 2 + 28 + w1 + 34, 162, { size: 36, weight: 700, base: 'middle' });
    });
  }

  window.SCENE = {
    init() {
      const n = Math.ceil(TMAX / DT) + 2;
      PHI = new Float64Array(n); FLOW = new Float64Array(n);
      for (let i = 1; i < n; i++) PHI[i] = PHI[i - 1] + fOf(i * DT) * DT;
      for (let i = 1; i < n; i++) FLOW[i] = FLOW[i - 1] + 300 * chan(i * DT) * DT;
    },
    draw(ctx, t) { crossSection(ctx, t); meter(ctx, t); digitCard(ctx, t); clockStrip(ctx, t); },
  };
})();
