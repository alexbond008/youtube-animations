// gates_adder: AND + XOR with live truth tables -> they wire into an adder (sum = XOR, carry = AND)
// -> 1 + 1 = 10 -> hint: ANDs + rows of adders make a multiplier -> "how?"
(() => {
  const T_AND = 6.3, T_XOR = 7.2, M0 = 11.4, M1 = 12.8, WIRE0 = 12.8, WIRE1 = 13.6, T_ADDER = 15.3, T_ARR = 16.9;
  const ROWS = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const SEP = { AND: { x: 400, y: 380, w: 240, h: 190 }, XOR: { x: 1200, y: 380, w: 240, h: 190 } };
  const ADD = { XOR: { x: 960, y: 300, w: 240, h: 180 }, AND: { x: 960, y: 600, w: 240, h: 180 } };
  const AND = (a, b) => a & b, XOR = (a, b) => a ^ b;
  const FN = { AND, XOR };

  const sepRow = (t, t0) => (t < t0 + 0.55 ? 0 : Math.floor((t - t0 - 0.55) / 0.6) % 4);
  // adder input schedule
  const ADD_IN = [[0, [0, 0]], [14.2, [0, 1]], [14.8, [1, 0]], [15.55, [1, 1]]];
  const addIn = (t, which) => sched(t, ADD_IN.map(([tt, v]) => [tt, v[which]]));
  const addOut = (t, f) => sched(t, ADD_IN.map(([tt, v]) => [tt + 0.15, f(v[0], v[1])]));

  function bitTag(ctx, x, y, v, o = {}) {
    const { label = '', alpha = 1 } = o;
    ctx.save(); ctx.globalAlpha *= alpha;
    rr(ctx, x - 28, y - 28, 56, 56, 12); ctx.fillStyle = '#1D1D24'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = mixCol('#3A3A44', C.acc, v); if (v > 0.5) { ctx.shadowColor = C.acc; ctx.shadowBlur = 16 * v; } ctx.stroke();
    ctx.restore();
    txt(ctx, v > 0.5 ? '1' : '0', x, y + 2, { size: 34, weight: 500, fam: 'mono', align: 'center', base: 'middle', color: v > 0.5 ? C.acc : C.text, alpha });
    if (label) txt(ctx, label, x - 48, y + 2, { size: 34, weight: 700, align: 'right', base: 'middle', alpha });
  }

  function truthTable(ctx, t, cx, y, type, row, alpha) {
    if (alpha <= 0) return;
    const w = 380, h = 250, x = cx - w / 2;
    card(ctx, x, y, w, h, { alpha });
    ctx.save(); ctx.globalAlpha *= alpha;
    const cols = [x + 80, x + 170, x + 290];
    ['A', 'B', 'out'].forEach((s, i) => txt(ctx, s, cols[i], y + 44, { size: 28, weight: 600, color: C.sub, align: 'center' }));
    ctx.fillStyle = C.border; ctx.fillRect(x + 24, y + 60, w - 48, 1.5);
    ROWS.forEach(([a, b], i) => {
      const yy = y + 98 + i * 42;
      if (i === row) { rr(ctx, x + 16, yy - 30, w - 32, 40, 8); ctx.fillStyle = 'rgba(245,184,0,0.28)'; ctx.fill(); }
      const o = FN[type](a, b);
      [a, b, o].forEach((v, j) => txt(ctx, String(v), cols[j], yy, { size: 32, weight: 500, fam: 'mono', align: 'center', color: j === 2 && v ? C.acc : C.text }));
    });
    ctx.restore();
  }

  function netlist(ctx, t) {
    const a = 0.22 * ein(t, 0.3, 1.2) * lerp(1, 0.1, P(t, 5.8, 6.4)) * (1 - P(t, 11.0, 11.5));
    if (a <= 0) return;
    const types = ['AND', 'OR', 'XOR', 'NOT', 'NAND'];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 13; c++) {
      const i = r * 13 + c, appear = 0.3 + rnd(i * 3.1) * 3.5;
      const ga = ein(t, appear, 0.4);
      if (ga <= 0) continue;
      const x = 205 + c * 118, y = 235 + r * 118;
      const act = Math.max(0, Math.sin(t * (1.5 + rnd(i) * 3) + rnd(i * 7) * 6.28));
      ctx.save(); ctx.globalAlpha = a * ga;
      gate(ctx, types[Math.floor(rnd(i * 11.7) * 5)], x, y, 56, 44, { lw: 2.5, wireLw: 2.5, L: 14, outLevel: act > 0.8 ? 1 : 0, glow: act > 0.8 ? 0.6 : 0 });
      ctx.restore();
    }
  }

  function gateBox(t, type) {
    const k = EIO(P(t, M0, M1));
    const a = SEP[type], b = ADD[type];
    return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k), k };
  }

  function drawGatesPhase(ctx, t) {
    const sepA = 1 - P(t, M0 - 0.1, M0 + 0.25); // separate-mode wiring/tables fade
    for (const type of ['AND', 'XOR']) {
      const t0 = type === 'AND' ? T_AND : T_XOR;
      const g = gateBox(t, type);
      const row = sepRow(t, t0), [a, b] = ROWS[row];
      let inL, outL;
      if (t < M0) { inL = [a, b]; outL = FN[type](a, b); }
      else { inL = [addIn(t, 0), addIn(t, 1)]; outL = addOut(t, FN[type]); if (t < WIRE1) { inL = [0, 0]; outL = 0; } }
      const cx = g.x + g.w / 2, cy = g.y + g.h / 2;
      pop(ctx, t, t0, cx, cy, () => {
        const pins = gate(ctx, type, g.x, g.y, g.w, g.h, { inLevels: inL, outLevel: outL, glow: t < M0 ? 0.0 : 0, lw: 6, wireLw: 6 });
        // separate-mode input/output leads + tags
        if (sepA > 0) {
          pins.ins.forEach((p, i) => { wire(ctx, [[p.x - 70, p.y], [p.x, p.y]], inL[i], { lw: 6, alpha: sepA }); bitTag(ctx, p.x - 100, p.y, inL[i], { label: i ? 'B' : 'A', alpha: sepA }); });
          wire(ctx, [[pins.out.x, pins.out.y], [pins.out.x + 30, pins.out.y]], outL, { lw: 6, alpha: sepA });
          bitTag(ctx, pins.out.x + 62, pins.out.y, outL, { alpha: sepA });
        }
        // gate name: big above in separate mode, small in adder mode
        const size = lerp(60, 30, g.k), yy = g.y - lerp(48, 22, g.k);
        txt(ctx, type, cx - lerp(0, 0, g.k), yy, { size, weight: lerp(800, 600, g.k) > 700 ? 800 : 600, align: 'center', color: g.k > 0.5 ? C.sub : C.text });
      });
      truthTable(ctx, t, SEP[type].x + SEP[type].w / 2, 640, type, row, ein(t, t0 + 0.25) * sepA);
    }
  }

  function drawAdderWiring(ctx, t) {
    const pr = EIO(P(t, WIRE0, WIRE1));
    if (pr <= 0) return;
    const A = addIn(t, 0), B = addIn(t, 1), S = addOut(t, XOR), Cy = addOut(t, AND);
    const xa = ADD.XOR, an = ADD.AND, L = 240 * 0.28;
    const xin0 = xa.y + 0.28 * xa.h, xin1 = xa.y + 0.72 * xa.h, ain0 = an.y + 0.28 * an.h, ain1 = an.y + 0.72 * an.h;
    const pinX = xa.x - L;
    const on = t >= WIRE1 ? 1 : 0;
    wire(ctx, [[560, xin0], [pinX, xin0]], A * on, { lw: 6, prog: pr });
    wire(ctx, [[700, xin0], [700, ain0], [pinX, ain0]], A * on, { lw: 6, prog: P(pr, 0.3, 1) });
    wire(ctx, [[560, ain1], [pinX, ain1]], B * on, { lw: 6, prog: pr });
    wire(ctx, [[790, ain1], [790, xin1], [pinX, xin1]], B * on, { lw: 6, prog: P(pr, 0.3, 1) });
    if (pr > 0.3) { jdot(ctx, 700, xin0, A * on, 8, P(pr, 0.3, 0.45)); jdot(ctx, 790, ain1, B * on, 8, P(pr, 0.3, 0.45)); }
    bitTag(ctx, 520, xin0, A * on, { label: 'A', alpha: pr });
    bitTag(ctx, 520, ain1, B * on, { label: 'B', alpha: pr });
    // outputs
    const ox = xa.x + 240 + L;
    wire(ctx, [[ox, xa.y + xa.h / 2], [1400, xa.y + xa.h / 2]], S * on, { lw: 6, prog: P(pr, 0.5, 1) });
    wire(ctx, [[ox, an.y + an.h / 2], [1400, an.y + an.h / 2]], Cy * on, { lw: 6, prog: P(pr, 0.5, 1) });
    const la = P(pr, 0.7, 1);
    bitTag(ctx, 1432, xa.y + xa.h / 2, S * on, { alpha: la });
    bitTag(ctx, 1432, an.y + an.h / 2, Cy * on, { alpha: la });
    txt(ctx, 'sum', 1484, xa.y + xa.h / 2 - 4, { size: 38, weight: 700, alpha: la });
    txt(ctx, 'carry', 1484, an.y + an.h / 2 - 4, { size: 38, weight: 700, alpha: la });
    const ea = ein(t, T_ADDER + 0.25);
    txt(ctx, '= A XOR B', 1484, xa.y + xa.h / 2 + 36, { size: 26, weight: 500, fam: 'mono', color: C.sub, alpha: ea });
    txt(ctx, '= A AND B', 1484, an.y + an.h / 2 + 36, { size: 26, weight: 500, fam: 'mono', color: C.sub, alpha: ea });
  }

  function drawAdderFrame(ctx, t) {
    const a = ein(t, T_ADDER, 0.4);
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha *= a;
    rr(ctx, 630, 220, 1050, 640, 20); ctx.lineWidth = 3; ctx.strokeStyle = C.acc; ctx.setLineDash([14, 10]); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    pop(ctx, t, T_ADDER, 735, 220, () => pill(ctx, 'adder', 735, 220, { size: 38, weight: 800, color: C.acc, stroke: C.acc, fill: '#1E1613' }));
    // 1 + 1 = 10
    pop(ctx, t, 15.95, 1155, 930, () => {
      const s = '1 + 1 = ', size = 56;
      const w0 = tw(ctx, s + '10', size, 500, 'mono'), x0 = 1155 - w0 / 2, cw = tw(ctx, '0', size, 500, 'mono');
      txt(ctx, s, x0, 935, { size, weight: 500, fam: 'mono' });
      const xs = x0 + tw(ctx, s, size, 500, 'mono');
      txt(ctx, '1', xs, 935, { size, weight: 500, fam: 'mono', color: C.acc, glow: 14 });
      txt(ctx, '0', xs + cw, 935, { size, weight: 500, fam: 'mono' });
      txt(ctx, 'carry', xs + cw / 2, 978, { size: 26, weight: 600, color: C.acc, align: 'center' });
      txt(ctx, 'sum', xs + cw * 1.5 + 30, 978, { size: 26, weight: 600, color: C.sub, align: 'left' });
      txt(ctx, '(binary)', xs + cw * 2 + 22, 935, { size: 30, weight: 500, color: C.sub });
    });
  }

  // multiplier hint
  const cellX = (c, r) => 658 + c * 216 - r * 108, cellY = (r) => 360 + r * 170, CW = 170, CH = 96;
  function drawArray(ctx, t) {
    if (t < T_ARR) return;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const i = r * 4 + c, t0 = T_ARR + 0.15 + i * 0.07;
      const x = cellX(c, r), y = cellY(r);
      const order = r * 4 + (3 - c), wave = Math.max(0, 1 - Math.abs(t - (18.5 + order * 0.09)) / 0.25);
      const isQ = r === 1 && c === 1, q = isQ ? ein(t, 18.9, 0.4) : 0;
      pop(ctx, t, t0, x + CW / 2, y + CH / 2, () => {
        // AND feeding the cell
        gate(ctx, 'AND', x + CW / 2 - 24, y - 62, 48, 36, { lw: 3, wireLw: 3, L: 0, leads: false, glow: wave });
        wire(ctx, [[x + CW / 2, y - 26], [x + CW / 2, y]], wave, { lw: 3 });
        ctx.save(); rr(ctx, x, y, CW, CH, 14); ctx.fillStyle = '#1B1B21'; ctx.fill(); ctx.lineWidth = 3;
        const hl = Math.max(wave, q);
        ctx.strokeStyle = mixCol('#4A4A55', C.acc, hl); if (hl > 0) { ctx.shadowColor = C.acc; ctx.shadowBlur = 24 * hl; } ctx.stroke(); ctx.restore();
        txt(ctx, 'adder', x + CW / 2, y + CH / 2 + 2, { size: 28, weight: 500, fam: 'mono', align: 'center', base: 'middle', color: C.sub, alpha: 1 - q });
        if (c < 3) { // carry arrow (from the cell on the right into this one)
          const ax0 = cellX(c + 1, r) - 4, ax1 = x + CW + 6, ay = y + CH / 2;
          wire(ctx, [[ax0, ay], [ax1 + 10, ay]], wave, { lw: 3 }); arrowEnd(ctx, [[ax0, ay], [ax1, ay]], 12, mixCol(C.off, C.acc, wave));
        }
      });
      if (q > 0) {
        const pulse = 0.5 + 0.5 * Math.sin((t - 18.9) * 5);
        txt(ctx, '?', x + CW / 2, y + CH / 2 + 4, { size: 72, weight: 800, align: 'center', base: 'middle', color: C.acc, alpha: q, glow: 20 });
        ctx.save(); ctx.globalAlpha *= q * (0.55 + 0.45 * pulse); ctx.strokeStyle = C.acc; ctx.lineWidth = 3;
        const g = 10 + 6 * pulse; rr(ctx, x - g, y - g, CW + 2 * g, CH + 2 * g, 14 + g); ctx.stroke(); ctx.restore();
      }
    }
    pop(ctx, t, 17.45, 960, 905, () => {
      txt(ctx, 'ANDs + rows of adders  →  a multiplier', 960, 915, { size: 40, weight: 700, align: 'center' });
    });
  }

  window.SCENE = {
    draw(ctx, t) {
      pop(ctx, t, 0.15, 960, 118, () => pill(ctx, 'inside the MAC unit', 960, 118, { size: 30, weight: 600, color: C.sub }));
      netlist(ctx, t);
      // adder group (fades/shrinks into the array at T_ARR)
      const ga = 1 - P(t, T_ARR - 0.05, T_ARR + 0.3);
      if (ga > 0) {
        ctx.save(); const s = lerp(1, 0.55, EIO(P(t, T_ARR - 0.05, T_ARR + 0.3)));
        ctx.globalAlpha = ga; ctx.translate(1150, 540); ctx.scale(s, s); ctx.translate(-1150, -540);
        ctx.translate(-90 * EIO(P(t, M0, M1)), 0);
        drawAdderFrame(ctx, t); drawAdderWiring(ctx, t); drawGatesPhase(ctx, t);
        ctx.restore();
      }
      drawArray(ctx, t);
    },
  };
})();
