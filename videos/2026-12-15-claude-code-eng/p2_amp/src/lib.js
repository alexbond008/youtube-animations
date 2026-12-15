// Shared helpers for the p2_amp clips and the interactive page (plain script: works in the browser and in node).
(function (G) {
  const C = { bg: '#0E0E10', card: '#16161A', line: '#2A2A30', text: '#F5F5F7', sub: '#A1A1AA', acc: '#D97757', blue: '#4DA3FF', green: '#3DDC97', red: '#FF5A4E', amber: '#F5B800', dot: '#23232A' };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const E = { lin: t => t, io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out: t => 1 - Math.pow(1 - t, 3), sine: t => -(Math.cos(Math.PI * t) - 1) / 2, in: t => t * t * t };
  function kf(t, keys) { // keys: [time, value, easeIntoThisKey?]
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) { const [t1, v1, e = 'io'] = keys[i], [t0, v0] = keys[i - 1];
      if (t <= t1) { const u = E[e]((t - t0) / (t1 - t0)); return Array.isArray(v0) ? v0.map((a, j) => a + (v1[j] - a) * u) : v0 + (v1 - v0) * u; } }
    return keys[keys.length - 1][1]; }
  const prog = (t, a, b, e = 'out') => E[e](clamp((t - a) / (b - a)));
  const pop = (t, t0, d = 0.33) => { const u = prog(t, t0, t0 + d); return { a: u, s: 0.92 + 0.08 * u }; }; // text pop 0.92 -> 1
  const popStyle = (t, t0, d) => { const p = pop(t, t0, d); return `opacity:${p.a.toFixed(3)};transform:scale(${p.s.toFixed(4)})`; };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const f2 = v => (+v).toFixed(2);

  // ------------------------------------------------------------------ schematic (viewBox 80 30 980 740)
  const zigV = (x, y0, y1) => { const n = 6, h = (y1 - y0) / n, a = 14; let d = '';
    for (let i = 0; i < n; i++) d += ` L ${x + (i % 2 ? -a : a)} ${f2(y0 + h * (i + .5))}`; return d + ` L ${x} ${y1}`; };
  const resV = (x, ya, yb, b0, b1) => `M ${x} ${ya} L ${x} ${b0}` + zigV(x, b0, b1) + ` L ${x} ${yb}`;
  const N = 'n', V = 'v';
  const PARTS = [ // drawing order = the order the "draw on" clip uses; net = has a line in the netlist
    { id: 'VCC', net: 1, d: 'M 380 90 L 600 90', labels: [[490, 68, '+9 V', N, 'middle']], c: [490, 78], r: [130, 44] },
    { id: 'R1', net: 1, d: resV(380, 90, 400, 190, 300), labels: [[404, 240, 'R1', N], [404, 270, '47 kΩ', V]], c: [420, 245], r: [92, 82] },
    { id: 'R2', net: 1, d: resV(380, 400, 710, 500, 610), labels: [[404, 550, 'R2', N], [404, 580, '10 kΩ', V]], c: [420, 555], r: [92, 82], dots: [[380, 710]] },
    { id: 'GND', d: 'M 140 710 L 920 710 M 530 710 L 530 730 M 508 730 L 552 730 M 516 740 L 544 740 M 524 750 L 536 750', labels: [] },
    { id: 'VIN', net: 1, d: 'M 140 710 L 140 594 M 174 560 A 34 34 0 1 0 106 560 A 34 34 0 1 0 174 560 M 122 560 Q 131 538 140 560 T 158 560 M 140 526 L 140 400',
      labels: [[190, 552, 'VIN', N], [190, 582, '1 kHz sine', V]], c: [205, 560], r: [140, 62] },
    { id: 'CIN', net: 1, d: 'M 140 400 L 232 400 M 232 376 L 232 424 M 250 376 L 250 424 M 250 400 L 380 400',
      labels: [[241, 322, 'CIN', N, 'middle'], [241, 354, '100 nF', V, 'middle']], c: [241, 362], r: [84, 84], dots: [[380, 400]] },
    { id: 'Q1', net: 1, d: 'M 380 400 L 560 400 M 560 370 L 560 430 M 560 388 L 600 358 L 600 300 M 560 412 L 600 442 L 600 470 M 626 400 A 46 46 0 1 0 534 400 A 46 46 0 1 0 626 400',
      fills: ['M 597 439.7 L 581.4 435.2 L 588.6 425.6 Z'], labels: [[642, 394, 'Q1', N], [642, 424, '2N3904', V]], c: [620, 400], r: [130, 74] },
    { id: 'RC', net: 1, d: resV(600, 90, 300, 140, 250), labels: [[624, 190, 'RC', N], [624, 220, '4.7 kΩ', V]], c: [645, 195], r: [100, 82], dots: [[600, 300]] },
    { id: 'RE1', net: 1, d: resV(600, 470, 570, 480, 550), labels: [[624, 512, 'RE1', N], [624, 542, '220 Ω', V]], c: [640, 518], r: [92, 56] },
    { id: 'RE2', net: 1, d: resV(600, 570, 710, 596, 676), labels: [[624, 634, 'RE2', N], [624, 664, '820 Ω', V]], c: [640, 640], r: [92, 58], dots: [[600, 570], [600, 710]] },
    { id: 'CE', net: 1, d: 'M 600 570 L 760 570 L 760 632 M 736 632 L 784 632 M 736 650 L 784 650 M 760 650 L 760 710', labels: [[798, 636, 'CE', N], [798, 666, '100 µF', V]], c: [805, 642], r: [100, 62], dots: [[760, 710]] },
    { id: 'COUT', net: 1, d: 'M 600 300 L 780 300 M 780 276 L 780 324 M 798 276 L 798 324 M 798 300 L 920 300', labels: [[789, 222, 'COUT', N, 'middle'], [789, 254, '10 µF', V, 'middle']], c: [789, 262], r: [84, 84], dots: [[920, 300]] },
    { id: 'RL', net: 1, d: resV(920, 300, 710, 450, 560), labels: [[944, 500, 'RL', N], [944, 530, '10 kΩ', V]], c: [962, 505], r: [94, 82] },
    { id: 'OUT', d: 'M 920 300 L 990 300 M 1006 300 A 8 8 0 1 0 990 300 A 8 8 0 1 0 1006 300', labels: [[998, 270, 'OUT', N, 'middle']] },
  ];
  const VB = { x: 80, y: 30, w: 980, h: 740 };
  // signal path for the "flowing dots" idle motion: in -> CIN -> base ... collector -> COUT -> out
  const SIGNAL = [[[140, 400], [232, 400]], [[250, 400], [560, 400]], [[600, 358], [600, 300], [780, 300]], [[798, 300], [990, 300]]];
  let LEN = null;
  function subpaths(d) { return d.split(/(?=M)/).map(s => s.trim()).filter(Boolean); }
  function lengths() { // per-subpath lengths, measured once in the browser
    if (LEN) return LEN; LEN = {};
    const doc = G.document, svg = doc && doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    if (svg) { svg.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden'; doc.body.appendChild(svg); }
    for (const P of PARTS) LEN[P.id] = subpaths(P.d).map(s => { if (!svg) return 1; const p = doc.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', s); svg.appendChild(p); return p.getTotalLength(); });
    if (svg) svg.remove(); return LEN; }
  // o.p(id) draw progress 0..1 · o.la(id) label pop 0..1 · o.hi {id: colour} · o.vals {id: value text} · o.ring {id, color, k} · o.dim {id: opacity}
  function schematic(o = {}) {
    const p = o.p || (() => 1), la = o.la || (id => p(id) >= 1 ? 1 : 0), hi = o.hi || {}, vals = o.vals || {}, dim = o.dim || {}, L = lengths(), s = [];
    const fam = `font-family="Inter,system-ui,sans-serif"`, mono = `font-family="'JetBrains Mono',ui-monospace,monospace"`;
    if (o.ring) { const P = PARTS.find(x => x.id === o.ring.id), k = o.ring.k || 0;
      s.push(`<ellipse cx="${P.c[0]}" cy="${P.c[1]}" rx="${P.r[0] + 10 * k}" ry="${P.r[1] + 10 * k}" fill="${o.ring.color}" fill-opacity="${0.10 + 0.06 * (1 - k)}" stroke="${o.ring.color}" stroke-width="4" stroke-opacity="${1 - 0.55 * k}" stroke-dasharray="${o.ring.dash || ''}"/>`); }
    for (const P of PARTS) { const q = p(P.id); if (q <= 0) continue;
      const col = hi[P.id] || o.stroke || C.text, on = !!hi[P.id], op = dim[P.id] == null ? 1 : dim[P.id];
      const subs = subpaths(P.d), tot = L[P.id].reduce((a, b) => a + b, 0); let acc = 0;
      s.push(`<g id="sch-${P.id}" opacity="${op}"${on ? ` style="filter:drop-shadow(0 0 7px ${col})"` : ''}>`);
      subs.forEach((d, i) => { const qi = clamp((q * tot - acc) / L[P.id][i]); acc += L[P.id][i]; if (qi <= 0) return;
        s.push(`<path d="${d}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${(1 - qi).toFixed(4)}" fill="none" stroke="${col}" stroke-width="${on ? 5 : 4}" stroke-linecap="round" stroke-linejoin="round"/>`); });
      if (q >= 1) { (P.fills || []).forEach(d => s.push(`<path d="${d}" fill="${col}" stroke="${col}" stroke-width="3" stroke-linejoin="round"/>`));
        (P.dots || []).forEach(([x, y]) => s.push(`<circle cx="${x}" cy="${y}" r="7" fill="${o.stroke || C.text}"/>`)); }
      const a = la(P.id);
      if (a > 0) for (const [x, y, txt, kind, anchor] of P.labels) { const t = kind === V && vals[P.id] ? vals[P.id] : txt, sc = 0.92 + 0.08 * a;
        s.push(`<text x="${x}" y="${y}" text-anchor="${anchor || 'start'}" opacity="${a.toFixed(3)}" transform="translate(${x} ${y}) scale(${sc.toFixed(4)}) translate(${-x} ${-y})" ` +
          (kind === N ? `${fam} font-weight="800" font-size="29" fill="${on ? col : C.text}"` : `${mono} font-weight="500" font-size="24" fill="${on ? col : C.sub}"`) + `>${esc(t)}</text>`); }
      s.push('</g>'); }
    return s.join(''); }
  const schSvg = (o, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VB.x} ${VB.y} ${VB.w} ${VB.h}" ${attrs}>${schematic(o)}</svg>`;
  function polyAt(pts, u) { // point at fraction u of a polyline
    const seg = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1])), tot = seg.reduce((a, b) => a + b, 0); let d = clamp(u) * tot;
    for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? d / seg[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; } }
  function signalDots(t, color = C.acc, speed = 0.45, n = 3) { // dots flowing along the signal path, loop every 1/speed s
    const out = []; const flat = SIGNAL; const lens = flat.map(pl => pl.slice(1).reduce((a, b, i) => a + Math.hypot(b[0] - pl[i][0], b[1] - pl[i][1]), 0)), tot = lens.reduce((a, b) => a + b, 0);
    for (let k = 0; k < n; k++) { let d = ((t * speed + k / n) % 1) * tot, i = 0; while (d > lens[i]) { d -= lens[i]; i++; }
      const [x, y] = polyAt(flat[i], d / lens[i]); out.push(`<circle cx="${f2(x)}" cy="${f2(y)}" r="9" fill="${color}" style="filter:drop-shadow(0 0 8px ${color})"/>`); }
    return out.join(''); }

  // ------------------------------------------------------------------ plots
  const lg = Math.log10;
  function axes(w, h, m = { l: 96, r: 28, t: 24, b: 64 }) { return { w, h, m, pw: w - m.l - m.r, ph: h - m.t - m.b }; }
  // Bode magnitude: x log 20 Hz..20 kHz, y dB
  function bodeGeom(w, h, o = {}) { const A = axes(w, h, o.m), [y0, y1] = o.yr || [-2, 26];
    A.x = f => A.m.l + (lg(f) - lg(20)) / 3 * A.pw; A.y = db => A.m.t + (y1 - db) / (y1 - y0) * A.ph; A.yr = [y0, y1]; return A; }
  function bodeFrame(A, o = {}) { const s = [], fs = o.fs || 22, text = o.text !== false;
    const T = (x, y, t, anchor = 'middle', fill = C.sub, extra = '') => text ? `<text x="${f2(x)}" y="${f2(y)}" text-anchor="${anchor}" font-family="'JetBrains Mono',monospace" font-size="${fs}" font-weight="500" fill="${fill}" ${extra}>${t}</text>` : '';
    if (o.shade) { const [a, b] = o.shade, al = o.shadeA == null ? 1 : o.shadeA;
      s.push(`<rect x="${f2(A.x(a))}" y="${A.m.t}" width="${f2(A.x(b) - A.x(a))}" height="${A.ph}" fill="${C.amber}" opacity="${0.10 * al}"/>`);
      if (text && o.shadeLabel) s.push(`<text x="${f2((A.x(a) + A.x(b)) / 2)}" y="${A.m.t + fs + 8}" text-anchor="middle" font-family="Inter" font-weight="700" font-size="${fs}" fill="${C.amber}" opacity="${0.95 * al}">${o.shadeLabel}</text>`); }
    for (const dec of [10, 100, 1000, 10000]) for (const k of [2, 3, 4, 5, 6, 7, 8, 9, 10]) { const f = dec * k; if (f < 20 || f > 20000) continue;
      s.push(`<line x1="${f2(A.x(f))}" x2="${f2(A.x(f))}" y1="${A.m.t}" y2="${A.m.t + A.ph}" stroke="${C.line}" stroke-width="${k === 10 ? 2 : 1}" opacity="${k === 10 ? 1 : .55}"/>`); }
    for (const [f, t] of [[20, '20 Hz'], [100, '100'], [1000, '1k'], [10000, '10k'], [20000, '20k']]) s.push(T(A.x(f), A.m.t + A.ph + fs + 10, t));
    for (let db = Math.ceil(A.yr[0] / 5) * 5; db <= A.yr[1]; db += 5) { s.push(`<line x1="${A.m.l}" x2="${A.m.l + A.pw}" y1="${f2(A.y(db))}" y2="${f2(A.y(db))}" stroke="${C.line}" stroke-width="${db === 0 ? 2 : 1}"/>`); s.push(T(A.m.l - 12, A.y(db) + fs * .35, db, 'end')); }
    s.push(`<rect x="${A.m.l}" y="${A.m.t}" width="${A.pw}" height="${A.ph}" fill="none" stroke="#3A3A42" stroke-width="2"/>`);
    if (text) s.push(T(A.m.l - 12, A.m.t - 4 + fs * .2, 'dB', 'end'));
    return s.join(''); }
  // xy arrays -> path up to progress u (0..1 of the x range), returns {d, tip}
  function curve(xs, ys, X, Y, u = 1) { const n = xs.length; if (u <= 0) return { d: '', tip: [X(xs[0]), Y(ys[0])] };
    const pos = clamp(u) * (n - 1), k = Math.floor(pos), fr = pos - k; let d = '';
    for (let i = 0; i <= k; i++) d += (i ? 'L' : 'M') + f2(X(xs[i])) + ' ' + f2(Y(ys[i]));
    let tip = [X(xs[k]), Y(ys[k])];
    if (fr > 0 && k < n - 1) { tip = [X(xs[k]) + (X(xs[k + 1]) - X(xs[k])) * fr, Y(ys[k]) + (Y(ys[k + 1]) - Y(ys[k])) * fr]; d += 'L' + f2(tip[0]) + ' ' + f2(tip[1]); }
    return { d, tip }; }
  const pathEl = (d, color, w = 5, extra = '') => d ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>` : '';
  const dotEl = (p, color, r = 9) => `<circle cx="${f2(p[0])}" cy="${f2(p[1])}" r="${r}" fill="${color}" style="filter:drop-shadow(0 0 8px ${color})"/>`;
  function interp(xs, ys, x) { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys[ys.length - 1]; }
  // time-domain plot: x 0..tmax ms, y -vmax..vmax V
  function waveGeom(w, h, o = {}) { const A = axes(w, h, o.m), tm = o.tmax || 2, [v0, v1] = o.vr || [-5, 5];
    A.x = t => A.m.l + t / tm * A.pw; A.y = v => A.m.t + (v1 - v) / (v1 - v0) * A.ph; A.vr = [v0, v1]; A.tmax = tm; return A; }
  function waveFrame(A, o = {}) { const s = [], fs = o.fs || 22, text = o.text !== false, step = o.vstep || 2;
    const T = (x, y, t, anchor = 'middle') => text ? `<text x="${f2(x)}" y="${f2(y)}" text-anchor="${anchor}" font-family="'JetBrains Mono',monospace" font-size="${fs}" font-weight="500" fill="${C.sub}">${t}</text>` : '';
    for (let v = Math.ceil(A.vr[0] / step) * step; v <= A.vr[1] + 1e-9; v += step) { s.push(`<line x1="${A.m.l}" x2="${A.m.l + A.pw}" y1="${f2(A.y(v))}" y2="${f2(A.y(v))}" stroke="${Math.abs(v) < 1e-9 ? '#3A3A42' : C.line}" stroke-width="${Math.abs(v) < 1e-9 ? 2 : 1}"/>`); s.push(T(A.m.l - 12, A.y(v) + fs * .35, (v > 0 ? '+' : '') + (+v.toFixed(1)), 'end')); }
    for (let t = 0; t <= A.tmax + 1e-9; t += 0.5) { s.push(`<line x1="${f2(A.x(t))}" x2="${f2(A.x(t))}" y1="${A.m.t}" y2="${A.m.t + A.ph}" stroke="${C.line}" stroke-width="1" opacity=".6"/>`); if (o.tlabels !== false) s.push(T(A.x(t), A.m.t + A.ph + fs + 10, t.toFixed(1) + (t === 0 ? ' ms' : ''))); }
    s.push(`<rect x="${A.m.l}" y="${A.m.t}" width="${A.pw}" height="${A.ph}" fill="none" stroke="#3A3A42" stroke-width="2"/>`);
    if (text) s.push(T(A.m.l - 12, A.m.t - 4 + fs * .2, 'V', 'end'));
    return s.join(''); }
  // segments of a waveform that sit on the clipped (flattened) rail: |dv/dt| small while |v| is near the extreme and well above the expected linear swing
  function clipSegments(t, v, thr = 0.94) { const hi = Math.max(...v), lo = Math.min(...v), out = []; let cur = null;
    for (let i = 0; i < v.length; i++) { const top = v[i] >= hi - (1 - thr) * hi, bot = v[i] <= lo - (1 - thr) * lo, side = top ? 1 : bot ? -1 : 0;
      if (side && cur && cur.side === side) cur.i1 = i; else { if (cur) out.push(cur); cur = side ? { side, i0: i, i1: i } : null; } }
    if (cur) out.push(cur); return out.filter(s => s.i1 - s.i0 >= 3); }

  G.L = { C, clamp, E, kf, prog, pop, popStyle, esc, f2, PARTS, VB, schematic, schSvg, signalDots, polyAt, bodeGeom, bodeFrame, curve, pathEl, dotEl, interp, waveGeom, waveFrame, clipSegments, lg };
})(typeof window !== 'undefined' ? window : globalThis);
