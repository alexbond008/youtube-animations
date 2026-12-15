// scenes.js: canvas scenes for the p4_cfd clips. Driven frame by frame from render.mjs:
//   await window.setup(name)  ->  duration in seconds;   window.frame(f)  draws frame f (call in increasing order).
(() => {
  const W = 1920, H = 1080, FPS = 30000 / 1001, SS = 2;
  const cv = document.getElementById('c'), g = cv.getContext('2d');
  const DATA = window.CFD_DATA, R = DATA.results, cases = R.cases, OUT = DATA.mesh.outline;
  const C = { bg: '#0E0E10', card: '#16161A', line: '#2A2A30', text: '#F5F5F7', sec: '#A1A1AA', acc: '#D97757', blue: '#4DA3FF', green: '#3DDC97', red: '#FF5A4E', amber: '#F5B800' };
  const E = { lin: (t) => t, out: (t) => 1 - Math.pow(1 - t, 3), io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2, in: (t) => t * t * t };
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const pr = (t, a, b, e = 'out') => E[e](cl((t - a) / (b - a)));
  const fmt = (v, n) => v.toFixed(n).replace('-', '−');
  let D = null, VF = null, dotPat = null;

  // ---------- drawing helpers
  function bg() {
    g.setTransform(SS, 0, 0, SS, 0, 0); g.globalAlpha = 1; g.shadowColor = 'transparent'; g.setLineDash([]);
    if (!dotPat) { const c = document.createElement('canvas'); c.width = c.height = 24 * SS; const x = c.getContext('2d'); x.fillStyle = C.bg; x.fillRect(0, 0, 48, 48); x.fillStyle = '#23232A'; x.beginPath(); x.arc(12 * SS, 12 * SS, 1.2 * SS, 0, 7); x.fill(); dotPat = g.createPattern(c, 'repeat'); }
    g.save(); g.scale(1 / SS, 1 / SS); g.fillStyle = dotPat; g.fillRect(0, 0, W * SS, H * SS); g.restore();
  }
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  function card(x, y, w, h, o = {}) {
    g.save(); if (o.shadow !== false) { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 60 * SS; g.shadowOffsetY = 20 * SS; }
    rr(x, y, w, h, o.r ?? 16); g.fillStyle = o.fill || C.card; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = o.lw || 1; g.strokeStyle = o.stroke || C.line; g.stroke(); g.restore();
  }
  function T(s, x, y, o = {}) { g.font = o.font || '600 28px Inter'; g.fillStyle = o.fill || C.text; g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'alphabetic';
    if (o.shadow) { g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 18 * SS; g.shadowOffsetY = 3 * SS; g.fillText(s, x, y); g.restore(); } else g.fillText(s, x, y); return g.measureText(s).width; }
  const TW = (s, font) => { g.font = font; return g.measureText(s).width; };
  function pop(t, t0, cx, cy, fn, dur = 0.34) { const p = pr(t, t0, t0 + dur); if (p <= 0) return; g.save(); g.globalAlpha *= p; g.translate(cx, cy); const k = 0.92 + 0.08 * p; g.scale(k, k); g.translate(-cx, -cy); fn(p); g.restore(); }
  function tick(x, y, r, col = C.green) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); g.beginPath(); g.moveTo(x - r * 0.45, y + r * 0.05); g.lineTo(x - r * 0.12, y + r * 0.38); g.lineTo(x + r * 0.48, y - r * 0.32); g.strokeStyle = C.bg; g.lineWidth = r * 0.26; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
  const toS = (V, x, y) => [V.ox + (x - V.x0) * V.s, V.oy + (V.yTop - y) * V.s];
  function poly(pts, V, close = true) { g.beginPath(); pts.forEach((p, i) => { const [x, y] = toS(V, p[0], p[1]); i ? g.lineTo(x, y) : g.moveTo(x, y); }); if (close) g.closePath(); }
  function body(alpha, V, o = {}) { poly(CFD.pitched(OUT, alpha, D.pivot), V); g.fillStyle = o.fill || C.card; g.fill(); g.strokeStyle = o.stroke || C.text; g.lineWidth = o.lw || 3; g.lineJoin = 'round'; g.stroke(); }
  function drawField(ci, kind, V, a = 1) { if (a <= 0) return; g.save(); g.globalAlpha *= a; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(CFD.fieldCanvas(D, ci, kind), V.ox, V.oy, D.nx * D.dx * V.s, D.ny * D.dx * V.s); g.restore(); }
  function streams(ci, V, a, reveal = 1, n = 26) { if (a <= 0) return; const xr = D.x0 + reveal * D.nx * D.dx; g.save(); g.strokeStyle = 'rgba(255,255,255,' + a + ')'; g.lineWidth = 1.6; g.lineJoin = 'round';
    for (const L of CFD.streamlines(D, ci, n)) { g.beginPath(); for (let i = 0; i < L.length; i++) { if (L[i][0] > xr) break; const [x, y] = toS(V, L[i][0], L[i][1]); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.restore(); }
  function legend(kind, x, y, h, a = 1) { if (a <= 0) return; const m = CFD.MAPS[kind], w = 168; g.save(); g.globalAlpha *= a;
    card(x, y, w, h, { fill: 'rgba(14,14,16,.82)' });
    T(kind === 'velocity' ? 'Speed' : 'Pressure', x + 18, y + 40, { font: '800 26px Inter' }); T(kind === 'velocity' ? 'm/s' : 'coefficient Cp', x + 18, y + 66, { font: '500 19px Inter', fill: C.sec });
    const by = y + 92, bh = h - 118; g.save(); rr(x + 18, by, 30, bh, 6); g.clip(); g.drawImage(CFD.legendCanvas(kind, 30, 400, true), x + 18, by, 30, bh); g.restore();
    for (const t of m.ticks) { const ty = by + bh * (m.max - t) / (m.max - m.min); g.fillStyle = C.text; g.fillRect(x + 48, ty - 1, 8, 2); T(m.fmt(t) + (t === m.max && kind === 'velocity' ? '+' : ''), x + 64, ty, { font: "500 23px 'JetBrains Mono'", base: 'middle' }); }
    g.restore(); }
  function makeSim(opts, sched, warm = 30) { const P = new CFD.Particles(D, opts); let f = -1; const s0 = sched(0); for (let i = 0; i < warm; i++) P.step(1 / FPS, s0.ci, s0.speed ?? 1);
    return { P, to(frame) { while (f < frame) { f++; const s = sched(f / FPS); P.step(1 / FPS, s.ci, s.speed ?? 1); } } }; }
  const blend = (a) => { const i0 = Math.min(cases.length - 2, Math.floor(a / 2)), w = cl(a / 2 - i0); return w < 0.002 ? i0 : w > 0.998 ? i0 + 1 : [i0, i0 + 1, w]; };
  const interp = (key, a) => { const i0 = Math.min(cases.length - 2, Math.floor(a / 2)), w = cl(a / 2 - i0); return lerp(cases[i0][key], cases[i0 + 1][key], w); };
  function chip(t, t0, x, y, w, h, parts, font = '800 44px Inter') { pop(t, t0, x + w / 2, y + h / 2, (p) => { card(x, y, w, h, { r: 20 }); tick(x + 46, y + h / 2, 17);
    let tx = x + 80; for (const [s, col] of parts) tx += T(s, tx, y + h / 2 + 2, { font, fill: col || C.text, base: 'middle' });
    const fl = 1 - pr(t, t0, t0 + 0.9, 'out'); if (fl > 0) { rr(x, y, w, h, 20); g.strokeStyle = 'rgba(217,119,87,' + fl + ')'; g.lineWidth = 3; g.stroke(); } }); }
  const yt = (x) => 0.6 * (0.2969 * Math.sqrt(x) - 0.1260 * x - 0.3516 * x * x + 0.2843 * x * x * x - 0.1036 * x * x * x * x); // NACA 0012 half thickness, x in 0..1

  const S = {};
  // =====================================================================================================
  // 4. fields: pressure at 6 deg -> velocity + streamlines -> sweep 0..10 deg, CL counting
  // =====================================================================================================
  const T_SW = 8.25, MV = 0.42, DW = 0.34;
  const alphaF = (t) => { if (t < 7.2) return 6; if (t < 7.95) return 6 * (1 - E.io((t - 7.2) / 0.75)); let a = 0, t0 = T_SW;
    for (let k = 0; k < 5; k++) { if (t < t0) return a; if (t < t0 + MV) return a + 2 * E.io((t - t0) / MV); a += 2; t0 += MV + DW; } return 10; };
  S.fields = { D: 13, setup() { this.sim = makeSim({ n: 900, seed: 3, trail: 12 }, (t) => ({ ci: blend(alphaF(t)) })); },
    draw(t, f) { const a = alphaF(t), i0 = Math.min(4, Math.floor(a / 2)), w = cl(a / 2 - i0), vel = pr(t, 5.0, 5.35, 'io'), intro = pr(t, 0.1, 0.5);
      bg(); g.save(); g.globalAlpha = intro;
      if (vel < 1) { drawField(i0, 'pressure', VF, 1); drawField(i0 + 1, 'pressure', VF, w); }
      if (vel > 0) { drawField(i0, 'velocity', VF, vel); drawField(i0 + 1, 'velocity', VF, vel * w); const rv = pr(t, 5.15, 6.5, 'io'); streams(i0, VF, 0.36 * vel * (1 - w), rv); streams(i0 + 1, VF, 0.36 * vel * w, rv); }
      this.sim.to(f); this.sim.P.draw(g, VF, { alpha: lerp(0.3, 0.5, vel), width: 1.8 });
      body(a, VF); g.restore();
      // title
      pop(t, 0.25, 250, 110, () => { card(48, 44, 408, 132, { fill: 'rgba(14,14,16,.82)' }); g.save(); g.globalAlpha *= 1 - vel; T('Pressure', 74, 104, { font: '800 52px Inter' }); g.restore(); g.save(); g.globalAlpha *= vel; T('Velocity', 74, 104, { font: '800 52px Inter' }); g.restore();
        T('NACA 0012 · 50 m/s · α = ' + (2 * Math.round(a / 2)) + '°', 76, 148, { font: '600 24px Inter', fill: C.sec }); });
      legend('pressure', 1704, 44, 470, intro * (1 - vel)); legend('velocity', 1704, 44, 470, vel);
      // pressure call-outs
      const lab = (t0, s, sub, x, y, px, py, col) => { const o = 1 - pr(t, 4.55, 4.9); pop(t, t0, x, y, (p) => { g.globalAlpha *= o; g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + (py > y ? 26 : -34)); g.lineTo(px, py); g.stroke(); g.beginPath(); g.arc(px, py, 7, 0, 7); g.fillStyle = col; g.fill();
        T(s, x, y, { font: '800 40px Inter', align: 'center', shadow: true }); T(sub, x, y + 34, { font: '600 24px Inter', align: 'center', fill: '#e6e6ea', shadow: true }); }); };
      lab(1.5, 'Low pressure', 'suction on top', 900, 212, 760, 440, '#9fd4ff');
      lab(2.9, 'High pressure', 'air stagnates at the nose', 560, 800, 552, 588, '#f2ab7c');
      // sweep read-out
      pop(t, 7.55, 400, 900, () => { card(48, 808, 830, 200, { fill: 'rgba(14,14,16,.86)' });
        const col = (x, k, v, c) => { T(k, x, 866, { font: '600 28px Inter', fill: C.sec }); T(v, x, 958, { font: '800 76px Inter', fill: c || C.text }); };
        col(84, 'angle α', (2 * Math.round(a / 2)) + '°', C.acc); col(288, 'lift CL', fmt(interp('CL', a), 2)); col(520, 'drag CD', fmt(interp('CD', a), 4)); });
    } };

  // =====================================================================================================
  // 7. hero: full-frame velocity at 8 deg with streak particles
  // =====================================================================================================
  const hero = (text) => ({ D: 6, setup() { this.sim = makeSim({ n: 1500, seed: 21, trail: 14 }, () => ({ ci: 4 }), 60); },
    draw(t, f) { bg(); drawField(4, 'velocity', VF, 1); streams(4, VF, 0.2, 1, 30); this.sim.to(f); this.sim.P.draw(g, VF, { alpha: 0.62, width: 2 }); body(8, VF);
      if (!text) return; card(48, 892, 620, 132, { fill: 'rgba(14,14,16,.82)' }); T('Velocity', 76, 950, { font: '800 50px Inter' }); T('NACA 0012 · 50 m/s · α = 8° · OpenFOAM', 78, 994, { font: '600 24px Inter', fill: C.sec }); legend('velocity', 1704, 44, 470, 1); } });
  S.hero = hero(true); S.hero_notext = hero(false);

  // =====================================================================================================
  // 2. conditions: geometry -> speed -> angle of attack
  // =====================================================================================================
  S.conditions = { D: 9, setup() { const s = 520; this.V = { s, x0: D.x0, yTop: D.yTop, ox: 765 - (D.pivot[0] - D.x0) * s, oy: 440 - D.yTop * s };
      this.al = (t) => (t < 6.25 ? 0 : t < 8.0 ? 10 * E.io((t - 6.25) / 1.75) : 10 - 4 * E.io(cl((t - 8.0) / 1.0)));
      this.sim = makeSim({ n: 620, seed: 5, trail: 12 }, (t) => ({ ci: blend(this.al(t)), speed: lerp(0.1, 1, pr(t, 4.0, 4.7, 'io')) })); },
    draw(t, f) { const V = this.V, a = this.al(t), sp = pr(t, 4.0, 4.7, 'io'); bg();
      this.sim.to(f); g.save(); g.beginPath(); g.rect(0, 0, W, 840); g.clip(); this.sim.P.draw(g, V, { alpha: lerp(0.2, 0.6, sp), width: 2.2, color: sp > 0.5 ? '255,255,255' : '161,161,170' }); g.restore();
      // angle reference: free-stream direction through the pivot + arc
      const [px, py] = toS(V, D.pivot[0], D.pivot[1]), ar = pr(t, 6.1, 6.5);
      if (ar > 0) { g.save(); g.globalAlpha = ar; g.setLineDash([12, 10]); g.strokeStyle = C.sec; g.lineWidth = 2.5; g.beginPath(); g.moveTo(px - 520, py); g.lineTo(px + 800, py); g.stroke(); g.setLineDash([]); g.restore(); }
      // airfoil: draws on in orange, settles white
      const dr = pr(t, 0.15, 1.0, 'io'), pts = CFD.pitched(OUT, a, D.pivot), n = Math.max(2, Math.round(pts.length * dr));
      if (dr >= 1) { poly(pts, V); g.fillStyle = C.card; g.fill(); }
      g.beginPath(); for (let i = 0; i < n; i++) { const [x, y] = toS(V, pts[i][0], pts[i][1]); i ? g.lineTo(x, y) : g.moveTo(x, y); } if (dr >= 1) g.closePath();
      const hot = 1 - pr(t, 1.0, 1.8); g.strokeStyle = hot > 0.02 ? 'rgb(' + Math.round(lerp(245, 217, hot)) + ',' + Math.round(lerp(245, 119, hot)) + ',' + Math.round(lerp(247, 87, hot)) + ')' : C.text; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke();
      if (ar > 0) { const r = a * Math.PI / 180, te = 1.125 * V.s; g.save(); g.globalAlpha = ar; g.strokeStyle = C.acc; g.lineWidth = 3; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(px, py); g.lineTo(px + (te + 150) * Math.cos(r), py + (te + 150) * Math.sin(r)); g.stroke(); g.setLineDash([]);
        g.lineWidth = 5; g.beginPath(); g.arc(px, py, te + 110, 0, Math.max(0.001, r)); g.stroke();
        T('α = ' + a.toFixed(0) + '°', px + te + 150, py + 20 + (te + 150) * Math.sin(r) * 0.5, { font: '800 54px Inter', fill: C.acc, shadow: true }); g.restore(); }
      // chord dimension (geometry beat)
      const dm = pr(t, 1.0, 1.5) * (1 - pr(t, 5.7, 6.1)); if (dm > 0) { const [x0, y0] = toS(V, 0, -0.2), [x1] = toS(V, 1.5, -0.2); g.save(); g.globalAlpha = dm; g.strokeStyle = C.sec; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * pr(t, 1.0, 1.5, 'io'), y0); g.moveTo(x0, y0 - 12); g.lineTo(x0, y0 + 12); g.moveTo(x1, y0 - 12); g.lineTo(x1, y0 + 12); g.stroke();
        T('NACA 0012 · chord 1.5 m', (x0 + x1) / 2, y0 + 46, { font: '600 30px Inter', fill: C.sec, align: 'center' }); g.restore(); }
      // speed arrow
      pop(t, 4.0, 190, 440, () => { const pulse = 8 * Math.sin((t - 4) * 5) * (1 - pr(t, 4.0, 6.0, 'lin')); g.strokeStyle = C.acc; g.fillStyle = C.acc; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(70, 440); g.lineTo(300 + pulse, 440); g.stroke();
        g.beginPath(); g.moveTo(336 + pulse, 440); g.lineTo(292 + pulse, 414); g.lineTo(292 + pulse, 466); g.closePath(); g.fill(); T('50 m/s', 70, 396, { font: '800 54px Inter', fill: C.acc, shadow: true }); });
      // ambient trio
      pop(t, 1.9, 1650, 140, () => card(1416, 48, 472, 186, { fill: 'rgba(14,14,16,.86)' }));
      [['pressure', '1013 hPa', 2.0], ['temperature', '15 °C', 2.45], ['wind', 'still air', 2.9]].forEach(([k, v, t0], i) => pop(t, t0, 1640, 90 + i * 52, () => { tick(1452, 88 + i * 52, 13); T(k, 1478, 98 + i * 52, { font: '600 28px Inter', fill: C.sec }); T(v, 1872, 98 + i * 52, { font: "500 26px 'JetBrains Mono'", align: 'right' }); }));
      // chips
      const defs = [[1.0, [['Geometry']]], [4.0, [['Speed '], ['50 m/s', C.acc]]], [6.0, [['Angle of attack '], ['0–10°', C.acc]]]], cf = '800 44px Inter';
      const ws = defs.map(([, p]) => 80 + p.reduce((a, [x]) => a + TW(x, cf), 0) + 38), tot = ws.reduce((a, b) => a + b, 0) + 2 * 36; let cx = (W - tot) / 2;
      defs.forEach(([t0, p], i) => { chip(t, t0, cx, 882, ws[i], 110, p); cx += ws[i] + 36; });
    } };

  // =====================================================================================================
  // 1. plane -> wing -> slice -> NACA 0012 section
  // =====================================================================================================
  S.plane_wing = { D: 9.2, setup() { const s = 1000 / 1.5; this.V = { s, x0: D.x0, yTop: D.yTop, ox: 460 - (0 - D.x0) * s, oy: 540 - D.yTop * s }; this.sim = makeSim({ n: 420, seed: 9, trail: 12 }, () => ({ ci: 0 })); },
    draw(t, f) { bg();
      const az = 55 * Math.PI / 180, el = 30 * Math.PI / 180, r = [-Math.sin(az), Math.cos(az), 0], u = [-Math.sin(el) * Math.cos(az), -Math.sin(el) * Math.sin(az), Math.cos(el)];
      const mv = pr(t, 4.7, 5.9, 'io'), k = lerp(150, 62, mv), cx = lerp(960, 300, mv), cy = lerp(520, 210, mv) + 4 * Math.sin(t * 1.7) * (1 - mv);
      const P = (p) => [cx + k * (p[0] * r[0] + p[1] * r[1]), cy - k * (p[0] * u[0] + p[1] * u[1] + p[2] * u[2])];
      const path = (pts, close) => { g.beginPath(); pts.forEach((p, i) => { const [x, y] = P(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); if (close) g.closePath(); };
      const shape = (pts, o = {}) => { path(pts, true); g.fillStyle = o.fill || C.card; g.fill(); g.strokeStyle = o.stroke || '#d7d7dc'; g.lineWidth = o.lw || 2.6; g.lineJoin = 'round'; g.stroke(); };
      const zw = (y) => -0.22 + 0.07 * Math.abs(y), le = (y) => 1.3 - 0.04 * Math.abs(y), te = (y) => -0.2 + 0.04 * Math.abs(y);
      const wing = (sg) => { const p = []; for (let i = 0; i <= 10; i++) { const y = 0.45 + 4.55 * i / 10; p.push([le(y), sg * y, zw(y)]); } for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; p.push([0.55 + 0.53 * Math.cos(a), sg * (5.0 + 0.28 * Math.sin(a)), zw(5)]); } for (let i = 10; i >= 0; i--) { const y = 0.45 + 4.55 * i / 10; p.push([te(y), sg * y, zw(y)]); } return p; };
      const hw = (x) => { const s = cl((3.55 - x) / 7.4); return 0.62 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.52)), 0.62) * (1 - 0.55 * s) + 0.05; };
      const fusePlan = []; for (let i = 0; i <= 40; i++) { const x = 3.55 - 7.4 * i / 40; fusePlan.push([x, hw(x), 0.05]); } for (let i = 40; i >= 0; i--) { const x = 3.55 - 7.4 * i / 40; fusePlan.push([x, -hw(x), 0.05]); }
      const top = (x) => { const s = cl((3.55 - x) / 7.4); return 0.12 + 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.6)), 0.7) + 0.42 * Math.exp(-Math.pow((x - 0.75) / 0.85, 2)); };
      const bot = (x) => { const s = cl((3.55 - x) / 7.4); return -0.1 - 0.42 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.5)), 0.8) * (1 - 0.75 * s); };
      const prof = []; for (let i = 0; i <= 40; i++) { const x = 3.55 - 7.4 * i / 40; prof.push([x, 0, top(x)]); } for (let i = 40; i >= 0; i--) { const x = 3.55 - 7.4 * i / 40; prof.push([x, 0, bot(x)]); }
      const tail = (sg) => [[-3.0, sg * 0.1, 0.3], [-3.2, sg * 1.75, 0.3], [-3.55, sg * 1.85, 0.3], [-3.8, sg * 1.75, 0.3], [-3.85, sg * 0.1, 0.3]];
      const fin = [[-2.5, 0, 0.42], [-3.45, 0, 1.75], [-3.92, 0, 1.78], [-3.88, 0, 0.3]];
      const canopy = (sg) => { const c = []; for (let i = 0; i <= 16; i++) { const x = 1.55 - 1.7 * i / 16; c.push([x, 0, top(x)]); } for (let i = 16; i >= 0; i--) { const x = 1.55 - 1.7 * i / 16, b = Math.sin(Math.PI * (1 - i / 16)); c.push([x, sg * (0.4 * b + 0.02), top(x) - 0.34 * b]); } return c; };
      const inA = pr(t, 0.12, 0.6), dim = lerp(1, 0.55, mv), hi = pr(t, 2.5, 2.85), ys = 2.9;
      g.save(); g.globalAlpha = inA * dim; { const p = 0.92 + 0.08 * inA; g.translate(960, 520); g.scale(p, p); g.translate(-960, -520); }
      shape(wing(-1)); g.strokeStyle = 'rgba(215,215,220,.5)'; g.lineWidth = 1.6; path([[te(0.7) + 0.33, -0.7, zw(0.7)], [te(4.7) + 0.3, -4.7, zw(4.7)]], false); g.stroke(); shape(tail(-1));
      shape(fusePlan); shape(prof, { fill: C.card }); path(fusePlan.slice(0, 41), false); g.stroke();
      shape(canopy(-1), { fill: '#1d2a3a', stroke: '#9fd4ff', lw: 2 }); shape(canopy(1), { fill: '#1d2a3a', stroke: '#9fd4ff', lw: 2 });
      shape(tail(1)); shape(fin);
      // near wing (+y), highlighted from 2.5 s
      const wp = wing(1); shape(wp, { stroke: hi > 0 ? C.acc : '#d7d7dc', lw: lerp(2.6, 4, hi) }); if (hi > 0) { path(wp, true); g.fillStyle = 'rgba(217,119,87,' + (0.2 + 0.1 * Math.sin((t - 2.5) * 5) * (1 - pr(t, 2.5, 4.5, 'lin'))) * hi + ')'; g.fill(); }
      // aileron + flap lines, spinner + propeller disc
      g.strokeStyle = 'rgba(215,215,220,.5)'; g.lineWidth = 1.6; path([[te(0.7) + 0.33, 0.7, zw(0.7)], [te(4.7) + 0.3, 4.7, zw(4.7)]], false); g.stroke();
      const [nx, ny] = P([3.58, 0, 0.1]); g.save(); g.translate(nx, ny); g.rotate(-0.5); g.strokeStyle = 'rgba(215,215,220,.55)'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, k * 0.2, k * 0.92, 0, 0, 7); g.stroke();
      const pa = t * 9; g.lineWidth = 4; g.strokeStyle = '#d7d7dc'; g.beginPath(); g.moveTo(-k * 0.2 * Math.cos(pa), -k * 0.92 * Math.sin(pa)); g.lineTo(k * 0.2 * Math.cos(pa), k * 0.92 * Math.sin(pa)); g.stroke(); g.restore();
      // slice plane at span station ys
      const sl = pr(t, 3.5, 4.25, 'out') * (1 - pr(t, 6.2, 6.8)), zc = zw(ys), drop = (1 - pr(t, 3.5, 4.25, 'out')) * 1.5;
      if (sl > 0) { const q = [[le(ys) + 0.45, ys, zc - 0.62 + drop], [te(ys) - 0.45, ys, zc - 0.62 + drop], [te(ys) - 0.45, ys, zc + 0.62 + drop], [le(ys) + 0.45, ys, zc + 0.62 + drop]]; g.save(); g.globalAlpha *= sl; path(q, true); g.fillStyle = 'rgba(77,163,255,.22)'; g.fill(); g.strokeStyle = C.blue; g.lineWidth = 2.5; g.stroke(); g.restore(); }
      g.restore();
      if (hi > 0 && mv < 1) pop(t, 2.6, 1520, 640, () => { g.globalAlpha *= 1 - mv; const [wx, wy] = P([0.9, 4.0, zw(4.0)]); g.strokeStyle = C.acc; g.lineWidth = 3; g.beginPath(); g.moveTo(wx, wy); g.lineTo(1450, 640); g.stroke(); g.beginPath(); g.arc(wx, wy, 7, 0, 7); g.fillStyle = C.acc; g.fill(); T('wing', 1470, 658, { font: '800 56px Inter', fill: C.acc, shadow: true }); });
      // real flow streaks around the big section (alpha = 0 case), after the reveal
      const fl = pr(t, 6.4, 7.4, 'lin'); this.sim.to(f); if (fl > 0) this.sim.P.draw(g, this.V, { alpha: 0.42 * fl, width: 2.2 });
      // the section: sits in the slice, then slides out and turns side-on at the centre
      const sec = pr(t, 4.1, 4.5); if (sec > 0) { const c = le(ys) - te(ys), N = 90, pts = [];
        for (let i = 0; i <= 2 * N; i++) { const up = i <= N, s = up ? 1 - i / N : (i - N) / N, xi = 0.5 * (1 - Math.cos(Math.PI * s)), th = yt(xi) * (up ? 1 : -1);
          const a = P([le(ys) - c * xi, ys, zc + c * th]), b = [460 + 1000 * xi, 540 - 1000 * th]; pts.push([lerp(a[0], b[0], mv), lerp(a[1], b[1], mv)]); }
        g.save(); g.globalAlpha = sec; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = mv > 0 ? C.card : 'rgba(217,119,87,.35)'; g.fill(); g.strokeStyle = C.acc; g.lineWidth = lerp(3, 5, mv); g.lineJoin = 'round'; g.stroke(); g.restore();
        // leader from the thumbnail slice to the section
        if (mv >= 1) { const a = P([le(ys) - c * 0.5, ys, zc]), o = pr(t, 5.9, 6.3); g.save(); g.globalAlpha = 0.6 * o; g.setLineDash([8, 8]); g.strokeStyle = C.acc; g.lineWidth = 2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(lerp(a[0], 700, o), lerp(a[1], 470, o)); g.stroke(); g.restore(); } }
      // label + chord dimension
      pop(t, 5.95, 960, 800, () => { const a = 'wing section · ', b = 'NACA 0012', f1 = '800 64px Inter', w = TW(a, f1) + TW(b, f1); const x = 960 - w / 2; const w1 = T(a, x, 822, { font: f1, shadow: true }); T(b, x + w1, 822, { font: f1, fill: C.acc, shadow: true }); });
      const dm = pr(t, 6.7, 7.3, 'io'); if (dm > 0) { g.save(); g.strokeStyle = C.sec; g.lineWidth = 2.5; g.beginPath(); g.moveTo(460, 690); g.lineTo(460 + 1000 * dm, 690); g.moveTo(460, 676); g.lineTo(460, 704); if (dm >= 1) { g.moveTo(1460, 676); g.lineTo(1460, 704); } g.stroke(); g.globalAlpha = pr(t, 7.1, 7.4); T('chord', 960, 726, { font: '600 28px Inter', fill: C.sec, align: 'center' }); g.restore(); }
      const th = pr(t, 7.7, 8.2, 'io'); if (th > 0) { g.save(); g.globalAlpha = th; g.strokeStyle = C.text; g.lineWidth = 2.5; const x = 760, y0 = 540 - 60 * th, y1 = 540 + 60 * th; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.moveTo(x - 10, y0); g.lineTo(x + 10, y0); g.moveTo(x - 10, y1); g.lineTo(x + 10, y1); g.stroke(); T('12% thick', x + 22, 550, { font: '700 30px Inter' }); g.restore(); }
    } };

  // =====================================================================================================
  // 3. mesh: real blockMesh cells draw on, zoom to the leading-edge boundary layer, simpleFoam residuals
  // =====================================================================================================
  S.mesh = { D: 8, setup() { const raw = Uint8Array.from(atob(DATA.mesh.edges_f32), (c) => c.charCodeAt(0)); this.e = new Float32Array(raw.buffer); this.n = this.e.length / 5; this.res = R.detail[2].residuals;
      this.fine = []; const NF = 1400; for (let i = 0; i <= 2 * NF; i++) { const up = i <= NF, q = up ? 1 - i / NF : (i - NF) / NF, xi = 0.5 * (1 - Math.cos(Math.PI * q)); this.fine.push([1.5 * xi, 1.5 * yt(xi) * (up ? 1 : -1)]); }
      let mn = 1; for (const k of ['p', 'Ux', 'Uy', 'k', 'omega']) for (const v of this.res[k]) if (v > 0 && v < mn) mn = v; this.dec = Math.min(10, 2 * Math.ceil(-Math.log10(mn) / 2)); },
    draw(t, f) { bg(); const z = pr(t, 3.0, 4.7, 'io'), s = Math.exp(lerp(Math.log(430), Math.log(9400), z)), wx = lerp(0.75, 0.018, z), wy = 0, scx = lerp(960, 470, z), scy = 540;
      const V = { s, x0: wx - scx / s, yTop: wy + scy / s, ox: 0, oy: 0 };
      // reveal by distance from the surface
      const rv = 3.2 * Math.pow(pr(t, 0.25, 2.6, 'lin'), 2.2); let lo = 0, hi = this.n; while (lo < hi) { const m = (lo + hi) >> 1; if (this.e[5 * m + 4] < rv) lo = m + 1; else hi = m; }
      const xa = V.x0 - 0.02 / 1, xb = V.x0 + W / s, yb = V.yTop - H / s, e = this.e, pad = 30 / s;
      g.beginPath(); for (let i = 0; i < lo; i++) { const x1 = e[5 * i], y1 = e[5 * i + 1], x2 = e[5 * i + 2], y2 = e[5 * i + 3];
        if ((x1 < xa - pad && x2 < xa - pad) || (x1 > xb + pad && x2 > xb + pad) || (y1 > V.yTop + pad && y2 > V.yTop + pad) || (y1 < yb - pad && y2 < yb - pad)) continue;
        g.moveTo((x1 - V.x0) * s, (V.yTop - y1) * s); g.lineTo((x2 - V.x0) * s, (V.yTop - y2) * s); }
      g.strokeStyle = 'rgba(120,180,255,' + lerp(0.62, 0.78, z) + ')'; g.lineWidth = lerp(0.75, 1.5, z); g.stroke();
      poly(this.fine, V); g.fillStyle = C.card; g.fill(); g.strokeStyle = C.acc; g.lineWidth = lerp(3, 5, z); g.stroke();
      // labels
      const l1 = 1 - pr(t, 2.9, 3.2); pop(t, 1.1, 330, 140, () => { g.globalAlpha *= l1; card(56, 56, 560, 150, { fill: 'rgba(14,14,16,.86)' }); T(Math.round(R.mesh.cells * pr(t, 1.1, 2.4, 'out')).toLocaleString('en-US') + ' cells', 86, 122, { font: '800 58px Inter' }); T('C-mesh · blockMesh · NACA 0012', 88, 170, { font: '600 26px Inter', fill: C.sec }); });
      pop(t, 4.6, 330, 140, () => { card(56, 56, 600, 150, { fill: 'rgba(14,14,16,.9)' }); T('Boundary-layer cells', 86, 118, { font: '800 50px Inter' }); T('first cell ' + (R.mesh.first_cell_height_m * 1000).toFixed(1) + ' mm · ' + R.mesh.cells.toLocaleString('en-US') + ' cells in total', 88, 168, { font: '600 26px Inter', fill: C.sec }); });
      if (t > 4.6) { const [lx, ly] = toS(V, 0, 0); pop(t, 4.75, lx - 130, ly, () => T('leading edge', lx - 24, ly - 150, { font: '700 30px Inter', fill: C.acc, align: 'right', shadow: true })); }
      // residual card
      pop(t, 5.2, 1400, 540, () => { const x = 960, y = 130, w = 900, h = 820; card(x, y, w, h, { fill: 'rgba(22,22,26,.96)' });
        T('simpleFoam', x + 40, y + 76, { font: "500 52px 'JetBrains Mono'" }); T('residuals · α = 4° · k-ω SST', x + 40, y + 120, { font: '600 26px Inter', fill: C.sec });
        const px = x + 110, py = y + 170, pw = w - 160, ph = h - 300, rs = this.res, N = rs.iter.length, itMax = rs.iter[N - 1], dr = pr(t, 5.55, 7.85, 'lin'), nShow = Math.max(1, Math.round(N * dr));
        const X = (it) => px + pw * it / itMax, DEC = this.dec, Y = (v) => py + ph * cl((0 - Math.log10(Math.max(v, 1e-12))) / DEC);
        for (let d = 0; d <= DEC; d += 2) { g.strokeStyle = '#26262c'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, Y(Math.pow(10, -d))); g.lineTo(px + pw, Y(Math.pow(10, -d))); g.stroke(); T(d ? '10' : '1', px - (d ? 30 : 16), Y(Math.pow(10, -d)) + 9, { font: '600 26px Inter', fill: C.sec, align: 'right' }); if (d) T('−' + d, px - 28, Y(Math.pow(10, -d)) - 4, { font: '600 18px Inter', fill: C.sec }); }
        const series = [['p', C.acc], ['Ux', C.blue], ['Uy', '#9fd4ff'], ['k', C.green], ['omega', C.amber]];
        g.save(); g.beginPath(); g.rect(px, py - 4, pw, ph + 8); g.clip(); for (const [key, col] of series) { g.beginPath(); for (let i = 0; i < nShow; i++) { const xx = X(rs.iter[i]), yy = Y(rs[key][i]); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.strokeStyle = col; g.lineWidth = key === 'p' ? 4.5 : 3; g.lineJoin = 'round'; g.stroke(); } g.restore();
        let lx = px; for (const [key, col] of series) { g.fillStyle = col; rr(lx, y + h - 92, 26, 8, 4); g.fill(); lx += 36; lx += T(key === 'omega' ? 'ω' : key, lx, y + h - 78, { font: "500 28px 'JetBrains Mono'" }) + 34; }
        T('iteration', x + w - 250, y + 76, { font: '600 26px Inter', fill: C.sec, align: 'right' }); T(String(rs.iter[nShow - 1]), x + w - 40, y + 80, { font: "500 52px 'JetBrains Mono'", fill: C.acc, align: 'right' });
        T('iterations →', px + pw, y + h - 30, { font: '600 22px Inter', fill: C.sec, align: 'right' });
      });
    } };

  // =====================================================================================================
  // 5. run: terminal replay of run_log.txt
  // =====================================================================================================
  S.run = { setup() { const L = DATA.log.split('\n'), ev = []; let t = -1.3; const CPS = 34;
      const cmd = (s) => { ev.push({ t, s, cmd: true, dur: s.length / CPS }); t += s.length / CPS + 0.22; }, out = (s, dt = 0.06, o = {}) => { ev.push({ t, s, ...o }); t += dt; };
      const after = (re, stop) => { const i = L.findIndex((l) => re.test(l)), o = []; for (let j = i + 1; j < L.length && !stop.test(L[j]); j++) if (L[j].trim()) o.push(L[j]); return o; };
      cmd('python3 scripts/gen_mesh.py case_template'); after(/^\$ python3 scripts\/gen_mesh/, /wall/).forEach((s) => out(s)); t += 0.2;
      cmd('blockMesh && checkMesh'); after(/^\$ blockMesh/, /wall/).filter((s) => /cells:|hexahedra|non-orth|skewness/.test(s)).forEach((s) => out(s.trim().replace(/\s+/g, ' '), 0.08)); t += 0.15;
      cmd(L.find((l) => /^\$ for a in/.test(l)).slice(2).split('   (')[0]); this.t0 = t; const fin = after(/^\$ for a in/, /^\s+\[wall/); const span = 2.3; fin.forEach((s, i) => { ev.push({ t: t + span * (i + 1) / fin.length - 0.05, s, hi: /Cl [\d.]+/ }); }); this.t1 = t + span; t += span + 0.1;
      const wl = L.slice(L.findIndex((l) => /^\$ for a in/.test(l))).find((l) => /^\s+\[wall/.test(l)); out('  ' + wl.trim(), 0.3, { dim: true });
      cmd('python3 scripts/postprocess.py cases .'); this.tTable = t; after(/^\$ python3 scripts\/postprocess/, /wall/).forEach((s) => out(s, /lift slope/.test(s) ? 0.5 : 0.09, { table: !/lift slope/.test(s), slope: /lift slope/.test(s) }));
      this.ev = ev; this.tEnd = t; this.D = t + 2.7; this.res = R.detail[2].residuals; return this.D; },
    draw(t, f) { bg(); const x = 110, y = 60, w = 1700, h = 960, LH = 40, FS = "500 27px 'JetBrains Mono'";
      card(x, y, w, h, { fill: '#101014' }); g.save(); rr(x, y, w, h, 16); g.clip(); g.fillStyle = '#1A1A1F'; g.fillRect(x, y, w, 52); g.fillStyle = C.line; g.fillRect(x, y + 52, w, 1);
      [['#FF5F57', 30], ['#FEBC2E', 56], ['#28C840', 82]].forEach(([c, dx]) => { g.beginPath(); g.arc(x + dx, y + 26, 8, 0, 7); g.fillStyle = c; g.fill(); });
      T('claude — terminal', x + w / 2, y + 35, { font: '600 22px Inter', fill: C.sec, align: 'center' });
      // lines visible at t (+ live solver status line)
      const lines = []; for (const e of this.ev) { if (t < e.t) continue; lines.push(e); }
      const rows = []; lines.forEach((e) => rows.push(e)); const live = t >= this.t0 && t < this.t1;
      if (live) { const p = (t - this.t0) / (this.t1 - this.t0), rs = this.res, i = Math.min(rs.iter.length - 1, Math.floor(p * rs.iter.length)); rows.push({ s: 'simpleFoam  Time = ' + String(rs.iter[i]).padEnd(5) + ' p residual ' + rs.p[i].toExponential(2) + '   Ux ' + rs.Ux[i].toExponential(2) + '   k ' + rs.k[i].toExponential(2), dim: true, live: true }); }
      const maxRows = Math.floor((h - 52 - 44) / LH), need = rows.length + 1; this.sc = this.sc ?? 0; const target = Math.max(0, need - maxRows); this.sc += (target - this.sc) * 0.35; if (Math.abs(target - this.sc) < 0.01) this.sc = target;
      g.beginPath(); g.rect(x, y + 60, w, h - 70); g.clip(); let yy = y + 104 - this.sc * LH, cur = null;
      for (const e of rows) { if (e.cmd) { const n = Math.min(e.s.length, Math.floor((t - e.t) * 34)); T('$', x + 36, yy, { font: FS, fill: C.acc }); T(e.s.slice(0, n), x + 70, yy, { font: FS, fill: C.text }); if (n < e.s.length) cur = [x + 70 + TW(e.s.slice(0, n), FS), yy]; }
        else { if (e.table || e.slope) { const fl = 1 - pr(t, e.t, e.t + 0.8); if (fl > 0) { g.fillStyle = 'rgba(217,119,87,' + 0.22 * fl + ')'; g.fillRect(x + 24, yy - 29, w - 48, LH); } }
          if (e.slope) { const sw = pr(t, e.t + 0.9, e.t + 1.4, 'io'); if (sw > 0) { g.fillStyle = 'rgba(245,184,0,.3)'; g.fillRect(x + 30, yy - 28, (TW(e.s, FS) + 12) * sw, LH - 4); } }
          T(e.s, x + 36, yy, { font: FS, fill: e.dim ? C.sec : e.slope ? '#fff' : e.table ? C.text : '#d2d2d8' });
          if (e.hi) { const m = e.s.match(/Cd [\d.]+ Cl [\d.-]+/); if (m) T(m[0], x + 36 + TW(e.s.slice(0, m.index), FS), yy, { font: FS, fill: C.green }); } }
        yy += LH; }
      if (!cur && t > this.tEnd) { T('$', x + 36, yy, { font: FS, fill: C.acc }); cur = [x + 70, yy]; }
      if (cur && (t > this.tEnd ? Math.floor(t * 2.2) % 2 === 0 : true)) { g.fillStyle = C.acc; g.fillRect(cur[0] + 2, cur[1] - 26, 15, 32); }
      g.restore();
    } };

  // ---------- driver hooks
  let cur = null;
  window.setup = async (name) => { await document.fonts.ready; for (const f of ['500 20px Inter', '600 20px Inter', '700 20px Inter', '800 20px Inter', "500 20px 'JetBrains Mono'", "400 20px 'JetBrains Mono'"]) await document.fonts.load(f);
    if (!D) { D = await CFD.decode(DATA.fields); VF = { s: W / (D.nx * D.dx), x0: D.x0, yTop: D.yTop, ox: 0, oy: 0 }; }
    cur = Object.create(S[name]); const d = cur.setup(); return d || cur.D; };
  window.frame = (f) => { cur.draw(f / FPS, f); return true; };
  window.sceneNames = Object.keys(S);
})();
