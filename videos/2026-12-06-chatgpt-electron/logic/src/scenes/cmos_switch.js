// cmos_switch: dive from the adder into a gate -> "CMOS = complementary metal-oxide-semiconductor"
// -> nMOS drawn next to a switch, flips ON -> gate highlighted, on/off toggling -> 4 transistors wire into a CMOS NAND
// -> NAND runs its truth table (Boolean logic).
(() => {
  const Z0 = 0.45, Z1 = 1.35;            // dive zoom
  const T_CMOS = 3.5, T_EXP = 3.9, T_PAIR = 4.4, T_MO = 5.6, HDR0 = 7.3, HDR1 = 7.85;
  const T_TR = 7.6, T_FLIP = 10.0, T_LBL = 11.6, T_GATE = 14.0, TR_OUT = 17.6;
  // NAND build (slow): P1 18.0, P2 18.6, N1 19.2, N2 19.8; pMOS wiring 18.95-19.45; output/series/GND 20.25-20.85;
  // live 20.9; '= NAND' 21.0; inputs 00/01/10/11 at 21.5/22.6/23.7/24.8; truth table rows fill; 'Boolean logic' 23.0.
  const T_NAND = 18.0, T_PW0 = 18.95, T_PW1 = 19.45, T_NW0 = 20.25, T_NW1 = 20.85, T_LIVE = 20.9, T_NLBL = 21.0, T_BOOL = 23.0;
  const T_ROWS = [21.5, 22.6, 23.7, 24.8], TT = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const GATE_SCHED = [[0, 0], [T_FLIP, 1], [15.5, 0], [16.0, 1], [16.5, 0], [17.0, 1]];

  function bitTag(ctx, x, y, v, o = {}) {
    const { label = '', alpha = 1, labelRight = false } = o;
    ctx.save(); ctx.globalAlpha *= alpha;
    rr(ctx, x - 26, y - 26, 52, 52, 11); ctx.fillStyle = '#1D1D24'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = mixCol('#3A3A44', C.acc, v); if (v > 0.5) { ctx.shadowColor = C.acc; ctx.shadowBlur = 16 * v; } ctx.stroke();
    ctx.restore();
    txt(ctx, v > 0.5 ? '1' : '0', x, y + 2, { size: 32, weight: 500, fam: 'mono', align: 'center', base: 'middle', color: v > 0.5 ? C.acc : C.text, alpha });
    if (label) txt(ctx, label, labelRight ? x + 42 : x - 42, y + 2, { size: 32, weight: 700, align: labelRight ? 'left' : 'right', base: 'middle', alpha });
  }

  function breadcrumb(ctx, t) {
    const a = ein(t, 1.2, 0.4);
    if (a <= 0) return;
    const items = ['GPU', 'core', 'MAC', 'adder', 'gate', 'transistor'];
    const size = 28, sep = '  ›  ';
    const widths = items.map((s) => tw(ctx, s, size, 600)), sw = tw(ctx, sep, size, 500);
    let x = 960 - (widths.reduce((p, c) => p + c, 0) + sw * (items.length - 1)) / 2;
    items.forEach((s, i) => {
      const active = s === 'transistor' || (s === 'gate' && t > T_NAND + 0.3);
      txt(ctx, s, x, 112, { size, weight: active ? 700 : 600, color: active ? C.acc : C.sub, alpha: a });
      x += widths[i];
      if (i < items.length - 1) { txt(ctx, sep, x, 112, { size, weight: 500, color: '#55555F', alpha: a }); x += sw; }
    });
  }

  function adderIntro(ctx, t) {
    card(ctx, 610, 310, 700, 460, { r: 20 });
    pill(ctx, 'adder', 700, 310, { size: 30, weight: 800, color: C.acc, stroke: C.acc, fill: '#1E1613' });
    gate(ctx, 'XOR', 840, 370, 200, 150, { lw: 5 });
    gate(ctx, 'AND', 840, 580, 200, 150, { lw: 5 });
    txt(ctx, 'sum', 1150, 455, { size: 30, weight: 600, color: C.sub });
    txt(ctx, 'carry', 1150, 665, { size: 30, weight: 600, color: C.sub });
  }

  function cmosTitle(ctx, t) {
    const k = EIO(P(t, HDR0, HDR1));
    const fadeBig = 1 - P(t, HDR0, HDR0 + 0.25);
    // lead-in line
    txt(ctx, 'GPUs are built from', 960, 292, { size: 38, weight: 500, color: C.sub, align: 'center', alpha: ein(t, 2.2) * fadeBig });
    // CMOS
    const cy = lerp(470, 222, k), cs = lerp(150, 62, k);
    pop(ctx, t, T_CMOS, 960, cy - cs * 0.35, () => txt(ctx, 'CMOS', 960, cy, { size: cs, weight: 800, align: 'center', ls: lerp(4, 1, k) }));
    // expansion with "metal-oxide" marked
    const ey = lerp(565, 276, k), es = lerp(46, 28, k);
    const parts = ['complementary ', 'metal-oxide', '-semiconductor'];
    const pw = parts.map((s) => tw(ctx, s, es, 600)), total = pw[0] + pw[1] + pw[2];
    const ea = ein(t, T_EXP, 0.45);
    if (ea > 0) {
      ctx.save(); ctx.globalAlpha *= ea;
      let x = 960 - total / 2;
      const mo = ein(t, T_MO, 0.5);
      if (mo > 0) { ctx.fillStyle = 'rgba(245,184,0,0.30)'; rr(ctx, x + pw[0] - 6, ey - es * 0.82, (pw[1] + 12) * mo, es * 1.08, 6); ctx.fill(); }
      txt(ctx, parts[0], x, ey, { size: es, weight: 600 });
      txt(ctx, parts[1], x + pw[0], ey, { size: es, weight: 600, color: mo > 0.5 ? C.acc : C.text });
      txt(ctx, parts[2], x + pw[0] + pw[1], ey, { size: es, weight: 600 });
      // initials underline (C M O S)
      const ia = ein(t, T_EXP + 0.5) * (1 - k);
      if (ia > 0) {
        ctx.fillStyle = C.acc; ctx.globalAlpha *= ia;
        const xs = [x, x + pw[0], x + pw[0] + tw(ctx, 'metal-', es, 600), x + pw[0] + pw[1] + tw(ctx, '-', es, 600)];
        xs.forEach((xx) => { ctx.fillRect(xx, ey + 12, tw(ctx, 'c', es, 600), 4); });
      }
      ctx.restore();
    }
    txt(ctx, 'complementary = pMOS and nMOS transistors, in pairs', 960, 650, { size: 32, weight: 500, color: C.sub, align: 'center', alpha: ein(t, T_PAIR) * fadeBig });
  }

  function transistorPhase(ctx, t) {
    const out = 1 - EI(P(t, TR_OUT, TR_OUT + 0.3));
    if (t < T_TR || out <= 0) return;
    const g = sched(t, GATE_SCHED, 0.12);
    const ga = ein(t, T_TR, 0.45) * out;
    ctx.save(); ctx.globalAlpha *= ga;
    const tr = { x: 760, y: 640, s: 2.0 };
    const gateGlow = ein(t, T_GATE, 0.3) * (0.65 + 0.35 * Math.sin((t - T_GATE) * 5));
    const m = mos(ctx, tr.x, tr.y, tr.s, { type: 'n', on: g, gateLevel: g, gateGlow: t > T_GATE ? gateGlow : 0, termLevel: g * 0.0, lw: 4 });
    // drain / source leads
    wire(ctx, [[m.top.x, m.top.y], [m.top.x, 420]], g, { lw: 7 });
    wire(ctx, [[m.bot.x, m.bot.y], [m.bot.x, 850]], g, { lw: 7 });
    groundSym(ctx, m.bot.x, 852, 1.2);
    wire(ctx, [[480, tr.y], [m.g.x, m.g.y]], g, { lw: 7 });
    bitTag(ctx, 452, tr.y, g, {});
    // labels
    const la = ein(t, T_LBL);
    txt(ctx, 'drain', m.top.x + 26, 440, { size: 32, weight: 600, color: C.sub, alpha: la });
    txt(ctx, 'source', m.bot.x + 26, 830, { size: 32, weight: 600, color: C.sub, alpha: la });
    const gl = ein(t, T_GATE, 0.3);
    txt(ctx, 'gate', 540, tr.y - 52, { size: lerp(32, 40, gl), weight: gl > 0.5 ? 800 : 600, color: gl > 0.5 ? C.amber : C.sub, align: 'center', alpha: Math.max(la, gl) });
    txt(ctx, 'nMOS transistor', 790, 960, { size: 32, weight: 700, align: 'center' });
    // ≈ switch
    txt(ctx, '≈', 1080, 668, { size: 96, weight: 500, color: C.sub, align: 'center' });
    const sx = 1320, cTop = 560, pv = 720;
    wire(ctx, [[sx, 420], [sx, cTop]], g, { lw: 7 });
    wire(ctx, [[sx, pv], [sx, 850]], g, { lw: 7 });
    groundSym(ctx, sx, 852, 1.2);
    const ang = lerp(-0.6, 0, g); // open: blade swings out
    ctx.save(); ctx.translate(sx, pv); ctx.rotate(ang); ctx.lineCap = 'round'; ctx.lineWidth = 8;
    ctx.strokeStyle = mixCol(C.text, C.acc, g); if (g > 0.5) { ctx.shadowColor = C.acc; ctx.shadowBlur = 18; }
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -(pv - cTop)); ctx.stroke(); ctx.restore();
    [cTop, pv].forEach((yy) => { ctx.beginPath(); ctx.arc(sx, yy, 10, 0, 7); ctx.fillStyle = C.bg; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.text; ctx.stroke(); });
    txt(ctx, 'switch', sx, 960, { size: 32, weight: 700, align: 'center' });
    // state pill
    const on = g > 0.5;
    pill(ctx, on ? 'ON' : 'OFF', 1080, 470, { size: 34, weight: 800, color: on ? C.acc : C.sub, stroke: on ? C.acc : '#3A3A44', fill: on ? '#1E1613' : C.card, glow: on ? 18 : 0 });
    ctx.restore();
  }

  function txtW(ctx, s, x, y, a) { txt(ctx, s, x, y, { size: 26, weight: 500, color: C.sub, alpha: a }); return tw(ctx, s, 26, 500); }
  function nandPhase(ctx, t) {
    if (t < T_NAND) return;
    // inputs: 00 from live, then 01, 10, 11
    const row = T_ROWS.reduce((r, tr, i) => (t >= tr ? i : r), 0);
    const inSched = (k) => sched(t, [[0, 0], ...T_ROWS.map((tr, i) => [tr, TT[i][k]])], 0.1);
    const A = inSched(0), B = inSched(1);
    const Yl = 1 - A * B;
    const live = t >= T_LIVE ? 1 : 0;
    const pw = EIO(P(t, T_PW0, T_PW1)), nw = EIO(P(t, T_NW0, T_NW1));
    const devs = [
      { k: 'A', x: 700, y: 450, type: 'p', inp: A, t0: T_NAND },
      { k: 'B', x: 980, y: 450, type: 'p', inp: B, t0: T_NAND + 0.6 },
      { k: 'A', x: 840, y: 650, type: 'n', inp: A, t0: T_NAND + 1.2 },
      { k: 'B', x: 840, y: 820, type: 'n', inp: B, t0: T_NAND + 1.8 },
    ];
    // pMOS pair -> V_DD
    wire(ctx, [[640, 360], [1100, 360]], live, { lw: 6, prog: pw });
    vsub(ctx, 'V', 'DD', 620, 370, { size: 32, weight: 700, align: 'right', alpha: pw, color: live ? C.acc : C.text });
    wire(ctx, [[740, 370], [740, 360]], live, { lw: 5, prog: pw });
    wire(ctx, [[1020, 370], [1020, 360]], live, { lw: 5, prog: pw });
    // output node, nMOS series stack, ground
    wire(ctx, [[740, 530], [740, 560], [1180, 560]], Yl * live, { lw: 6, prog: nw });
    wire(ctx, [[1020, 530], [1020, 560]], Yl * live, { lw: 6, prog: nw });
    wire(ctx, [[880, 570], [880, 560]], Yl * live, { lw: 6, prog: nw });
    wire(ctx, [[880, 730], [880, 740]], 0, { lw: 6, prog: nw });
    wire(ctx, [[880, 900], [880, 915]], 0, { lw: 6, prog: nw });
    groundSym(ctx, 880, 917, 1, nw);
    if (nw > 0.5) { jdot(ctx, 740, 560, Yl * live, 8); jdot(ctx, 880, 560, Yl * live, 8); jdot(ctx, 1020, 560, Yl * live, 8); }
    bitTag(ctx, 1214, 560, Yl * live, { label: 'Y', labelRight: true, alpha: P(nw, 0.6, 1) });
    for (const d of devs) {
      const on = (d.type === 'p' ? 1 - d.inp : d.inp) * live;
      const breathe = live ? 0.8 + 0.2 * Math.sin(t * 5) : 1;
      pop(ctx, t, d.t0, d.x, d.y, () => {
        const m = mos(ctx, d.x, d.y, 1, { type: d.type, on: on * breathe, gateLevel: d.inp * live, lw: 4.5 });
        bitTag(ctx, m.g.x - 34, m.g.y, d.inp * live, { label: d.k, alpha: ein(t, d.t0 + 0.2) });
      }, { d: 0.5 });
    }
    // labels for the pairs
    pop(ctx, t, T_NAND + 0.95, 320, 450, () => {
      txt(ctx, '2 pMOS · parallel', 165, 440, { size: 34, weight: 800 });
      const w0 = txtW(ctx, 'pull up to ', 165, 478, 1); vsub(ctx, 'V', 'DD', 165 + w0, 478, { size: 26, weight: 500, color: C.sub });
    });
    pop(ctx, t, T_NAND + 2.15, 320, 735, () => {
      txt(ctx, '2 nMOS · series', 165, 725, { size: 34, weight: 800 });
      txt(ctx, 'pull down to ground', 165, 763, { size: 26, weight: 500, color: C.sub });
    });
    // = NAND symbol
    pop(ctx, t, T_NLBL, 1560, 470, () => {
      txt(ctx, '= NAND', 1560, 372, { size: 56, weight: 800, align: 'center', color: C.acc });
      gate(ctx, 'NAND', 1465, 405, 190, 140, { lw: 5, inLevels: [A * live, B * live], outLevel: Yl * live });
      txt(ctx, 'A', 1398, 405 + 140 * 0.28 + 2, { size: 30, weight: 700, align: 'right', base: 'middle' });
      txt(ctx, 'B', 1398, 405 + 140 * 0.72 + 2, { size: 30, weight: 700, align: 'right', base: 'middle' });
      txt(ctx, 'Y', 1728, 477, { size: 30, weight: 700, base: 'middle' });
      txt(ctx, 'Y = NOT(A AND B)', 1560, 598, { size: 28, weight: 500, fam: 'mono', color: C.sub, align: 'center' });
    }, { d: 0.5 });
    // Boolean logic label
    pop(ctx, t, T_BOOL, 1560, 655, () => pill(ctx, 'Boolean logic', 1560, 655, { size: 32, weight: 800, color: C.acc, stroke: C.acc, fill: '#1E1613', glow: 14 }), { d: 0.45 });
    // truth table filling row by row
    const ta = ein(t, T_ROWS[0] - 0.25, 0.4);
    if (ta > 0) {
      const X = 1395, Yt = 700, Wt = 330, Ht = 228;
      card(ctx, X, Yt, Wt, Ht, { alpha: ta });
      ctx.save(); ctx.globalAlpha *= ta;
      const cols = [X + 70, X + 150, X + 250];
      ['A', 'B', 'Y'].forEach((h, i) => txt(ctx, h, cols[i], Yt + 38, { size: 28, weight: 700, color: C.sub, align: 'center' }));
      ctx.fillStyle = C.border; ctx.fillRect(X + 20, Yt + 52, Wt - 40, 1.5);
      TT.forEach(([a, b], i) => {
        if (t < T_ROWS[i] + 0.15) return;
        const ra = ein(t, T_ROWS[i] + 0.15, 0.3), yy = Yt + 88 + i * 40;
        if (i === row && live) { const p = 0.22 + 0.08 * Math.sin(t * 5); ctx.save(); ctx.globalAlpha *= ra; rr(ctx, X + 12, yy - 28, Wt - 24, 38, 8); ctx.fillStyle = `rgba(245,184,0,${p})`; ctx.fill(); ctx.restore(); }
        const y = 1 - (a & b);
        [a, b, y].forEach((v, j) => txt(ctx, String(v), cols[j], yy, { size: 30, weight: 500, fam: 'mono', align: 'center', color: j === 2 && v ? C.acc : C.text, alpha: ra }));
      });
      ctx.restore();
    }
  }

  window.SCENE = {
    draw(ctx, t) {
      const z = EIO(P(t, Z0, Z1));
      if (z < 1) {
        ctx.save();
        if (z > 0) {
          const S = Math.exp(lerp(0, Math.log(10), z)), fx = 940, fy = 655;
          ctx.translate(lerp(fx, 960, z), lerp(fy, 540, z)); ctx.scale(S, S); ctx.translate(-fx, -fy);
          ctx.globalAlpha = 1 - P(z, 0.4, 0.9);
        }
        adderIntro(ctx, t); ctx.restore();
      }
      breadcrumb(ctx, t);
      cmosTitle(ctx, t);
      transistorPhase(ctx, t);
      nandPhase(ctx, t);
    },
  };
})();
