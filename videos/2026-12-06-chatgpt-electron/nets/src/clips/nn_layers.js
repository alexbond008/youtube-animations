// 1) nn_layers: network draws in, layer labels pop, input/output glow while hidden dims, then weights/biases train.
const CLIP = (() => {
  const LAYERS = [4, 6, 6, 3];
  const N = netNodes(LAYERS, 440, 1480, 470, 108);
  const R = 29;
  const edges = [];
  for (let l = 0; l < LAYERS.length - 1; l++) for (const a of N[l]) for (const b of N[l + 1]) edges.push({ a, b, l, i: edges.length });
  const T_TRAIN = 15.0, KF = 0.9;
  function weight(e, t) {
    const wf = hash(e.i, 999) * 2 - 1;
    if (t < T_TRAIN) return hash(e.i, 0) * 2 - 1;
    const u = (t - T_TRAIN) / KF, k = Math.floor(u), f = EIO(u - k);
    const at = (k) => { const A = Math.exp(-k / 3.2); return clamp(wf * (1 - A) + (hash(e.i, k) * 2 - 1) * A, -1, 1); };
    return lerp(at(k), at(k + 1), f);
  }
  function bias(n, t) {
    const bf = hash(n.li, n.k, 77) * 2 - 1;
    const u = Math.max(0, (t - T_TRAIN) / KF), k = Math.floor(u), f = EIO(u - k);
    const at = (k) => { const A = Math.exp(-k / 3.2); return bf * (1 - A) + (hash(n.li, n.k, k) * 2 - 1) * A; };
    return lerp(at(k), at(k + 1), f);
  }
  const isHidden = (li) => li === 1 || li === 2;
  const nodeT = (n) => 0.25 + n.li * 0.5 + n.k * 0.07;

  function draw(ctx, t) {
    const dim = eo(t, 12.0, 0.5) * (1 - eo(t, 14.3, 0.6));        // hidden dims 12 -> 14.3
    const io = eo(t, 12.0, 0.5) * (1 - eo(t, 14.6, 0.8));         // input/output glow
    const train = eo(t, 14.9, 0.6);                               // weights visible
    const settle = eo(t, 22.0, 1.0);                              // output makes sense

    // ---- edges ----
    for (const e of edges) {
      const p = eo(t, 2.4 + e.l * 1.0 + (e.a.k * 0.05 + e.b.k * 0.03), 0.7);
      if (p <= 0) continue;
      const hid = isHidden(e.a.li) || isHidden(e.b.li);
      const w = weight(e, t);
      const col = mixHex('#3A3A46', w >= 0 ? C.or : C.blue, train * (0.35 + 0.65 * Math.abs(w)));
      const lw = lerp(2, 1 + 6 * Math.abs(w), train);
      let a = lerp(1, 0.35 + 0.65 * Math.abs(w), train);
      if (hid) a *= 1 - 0.8 * dim;
      ctx.save(); ctx.globalAlpha = a;
      line(ctx, e.a.x, e.a.y, lerp(e.a.x, e.b.x, p), lerp(e.a.y, e.b.y, p), col, lw);
      ctx.restore();
    }
    if (train > 0) { // highlighted edge carrying the w tag
      const e = edges.find((e) => e.l === 1 && e.a.k === 1 && e.b.k === 3), w = weight(e, t);
      ctx.save(); ctx.globalAlpha = eo(t, 15.6, 0.4); ctx.shadowColor = C.amber; ctx.shadowBlur = 16; line(ctx, e.a.x, e.a.y, e.b.x, e.b.y, C.amber, 2 + 6 * Math.abs(w)); ctx.restore();
    }
    // ---- forward-pass pulses ----
    for (let k = 0; k < 12; k++) {
      const ts = 5.6 + k * 1.75;
      for (const e of edges) {
        if (hash(e.i, k, 5) > 0.45) continue;
        const pp = prog(t, ts + e.l * 0.42, 0.42);
        if (pp <= 0 || pp >= 1) continue;
        const hid = isHidden(e.a.li) || isHidden(e.b.li);
        const a = Math.sin(pp * Math.PI) * (hid ? 1 - 0.85 * dim : 1);
        ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = C.or; ctx.shadowBlur = 12;
        circle(ctx, lerp(e.a.x, e.b.x, pp), lerp(e.a.y, e.b.y, pp), 4.5, '#FFD9C9'); ctx.restore();
      }
    }
    // ---- fog over hidden ----
    if (dim > 0) {
      const x0 = N[1][0].x - 70, x1 = N[2][0].x + 70, y0 = N[1][0].y - 70, y1 = N[1][5].y + 70;
      ctx.save(); ctx.globalAlpha = dim;
      rrPath(ctx, x0, y0, x1 - x0, y1 - y0, 24); ctx.fillStyle = 'rgba(14,14,16,0.55)'; ctx.fill();
      ctx.setLineDash([10, 10]); ctx.lineDashOffset = -t * 30; ctx.strokeStyle = '#3A3A46'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    }
    // ---- nodes ----
    for (const L of N) for (const n of L) {
      const p = eo(t, nodeT(n), 0.33); if (p <= 0) continue;
      const hid = isHidden(n.li);
      let a = p * (hid ? 1 - 0.75 * dim : 1);
      const s = lerp(0.92, 1, p);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(n.x, n.y); ctx.scale(s, s);
      let fill = C.card2, stroke = '#55555F';
      if (!hid && io > 0) { ctx.shadowColor = hexA(C.or, 0.9 * io); ctx.shadowBlur = 34 * io; stroke = mixHex('#55555F', C.or, io); fill = mixHex(C.card2, '#3A2219', io); }
      if (hid && train > 0) { const b = bias(n, t); fill = mixHex(C.card2, b >= 0 ? '#5A3324' : '#1D3550', train * Math.abs(b)); stroke = mixHex('#55555F', b >= 0 ? C.or : C.blue, train * (0.4 + 0.6 * Math.abs(b))); }
      if (n.li === 3 && settle > 0) { ctx.shadowColor = hexA(C.green, 0.8 * settle); ctx.shadowBlur = 30 * settle; stroke = mixHex(stroke, C.green, settle); fill = mixHex(fill, '#163A2C', settle); }
      circle(ctx, 0, 0, R, fill); ctx.shadowColor = 'transparent'; circle(ctx, 0, 0, R, null, stroke, 3);
      ctx.restore();
    }
    // ---- labels ----
    const ly = 840;
    const pop = (t0) => eo(t, t0, 0.36);
    const ph = pop(7.5), pi = pop(8.6), po = pop(10.4);
    const hx0 = N[1][0].x - 40, hx1 = N[2][0].x + 40;
    if (ph > 0) {
      ctx.save(); ctx.globalAlpha = ph * (1 - 0.5 * dim);
      ctx.strokeStyle = C.txt2; ctx.lineWidth = 3; ctx.beginPath();
      const ym = ly - 34; ctx.moveTo(hx0, ym - 14); ctx.lineTo(hx0, ym); ctx.lineTo(hx1, ym); ctx.lineTo(hx1, ym - 14); ctx.stroke(); ctx.restore();
      txt(ctx, 'hidden layers', (hx0 + hx1) / 2, ly + 14, { size: 46, weight: 700, color: C.txt, alpha: ph * (1 - 0.5 * dim), scale: lerp(0.92, 1, ph) });
    }
    txt(ctx, 'input', N[0][0].x, ly + 14, { size: 46, weight: 700, color: io > 0 ? mixHex(C.txt, C.or, io) : C.txt, alpha: pi, scale: lerp(0.92, 1, pi) });
    txt(ctx, 'output', N[3][0].x, ly + 14, { size: 46, weight: 700, color: mixHex(mixHex(C.txt, C.or, io), C.green, settle), alpha: po, scale: lerp(0.92, 1, po) });

    // ---- training readouts (15 - 24) ----
    if (train > 0) {
      // one weight tag on a highlighted edge, one bias tag on a hidden node
      const e = edges.find((e) => e.l === 1 && e.a.k === 1 && e.b.k === 3);
      const n = N[2][0];
      const w = weight(e, t), b = bias(n, t);
      const ta = eo(t, 15.6, 0.4);
      const mx = lerp(e.a.x, e.b.x, 0.5), my = lerp(e.a.y, e.b.y, 0.5);
      tag(ctx, `w = ${fmt(w)}`, mx, 150, ta, C.amber, mx, my);
      const tb = eo(t, 16.4, 0.4);
      tag(ctx, `b = ${fmt(b)}`, n.x + 150, 150, tb, b >= 0 ? C.or : C.blue, n.x, n.y - R);
      const step = Math.floor(Math.max(0, t - 15.0) * 1371 + Math.max(0, t - 15) ** 2 * 260);
      const tc = eo(t, 17.2, 0.4);
      if (tc > 0) {
        ctx.save(); ctx.globalAlpha = tc; card(ctx, 1520, 118, 280, 64, { r: 14 });
        circle(ctx, 1552, 150, 7, C.green); txt(ctx, 'training', 1572, 151, { size: 26, weight: 600, align: 'left', color: C.txt2 });
        txt(ctx, step.toLocaleString('en-US'), 1780, 151, { size: 26, weight: 500, fam: MONO, align: 'right', color: C.txt });
        ctx.restore();
      }
    }
  }
  function tag(ctx, s, x, y, a, col, ax, ay) {
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    line(ctx, x, y + 32, ax, ay, hexA(col, 0.7), 2, [6, 6]);
    ctx.font = font(34, 500, MONO); const w = ctx.measureText(s).width + 44;
    card(ctx, x - w / 2, y - 32, w, 64, { r: 14, stroke: hexA(col, 0.8) });
    txt(ctx, s, x, y + 1, { size: 34, weight: 500, fam: MONO, color: col });
    ctx.restore();
  }
  return { duration: 25.2, draw };
})();
