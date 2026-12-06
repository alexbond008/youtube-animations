// next_token — pre-training -> patterns -> a real next-token distribution (Qwen2.5-0.5B-Instruct-4bit, data/probs.json).
// 0–5.5 the question (slot after "…one"); 8.4 "pre-training" / 9.7 "post-training" chips; 11.6 model block;
// 12.2–19 generic web pages / books / code / forums stream into it ("whole internet" ~14);
// 19.6–26.4 four snippets, "one → day" pattern highlights 23.0 / 23.8 / 24.6 / 25.4;
// 27.0 the line returns; 28.5 bars grow ("distribution"); 35.0 winner " day" slides into the line;
// 35.7 / 37.5 two more real distributions, winners " be" (37.0) and " so" (38.8); 39.6 honest sampling note.
// Scene split for the editor: pretrain part = 0–19.0, probs part = 19.0–44.
const CLIP = {
  duration: 44.0,
  init() {
    const P = DATA.probs.positions;
    this.dists = [P[2], P[3], P[4]]; // after "…one", "…one day", "…one day be"
    this.base = 'Shall minds of silicon one';
    // card stream (deterministic)
    this.cards = []; let tt = 12.2, k = 0;
    while (tt < 18.7) { const r = hash(k, 7); this.cards.push({ t: tt, y: 270 + r * 600, kind: k % 4, s: 1.0 + 0.6 * hash(k, 9), id: k }); tt += tt < 13.9 ? 0.26 : 0.075; k++; }
    this.docs = [
      { kind: 0, parts: ['…and ', 'one', ' ', 'day', ' we will build a city on the hill…'] },
      { kind: 1, parts: ['“I shall return ', 'one', ' ', 'day', ',” said the old sailor.'] },
      { kind: 2, parts: ['# TODO: ', 'one', ' ', 'day', ' refactor this mess'] },
      { kind: 3, parts: ['I hope ', 'one', ' ', 'day', ' to see the northern lights.'] },
    ];
  },
  modelBlock(ctx, t, cx, cy, a, glow) {
    if (a <= 0) return;
    const S = 260;
    card(ctx, cx - S / 2, cy - S / 2, S, S, { alpha: a, stroke: mixHex(C.border, C.or, 0.5 + 0.5 * glow), lw: 3, glow: glow > 0.05 ? hexA(C.or, 0.5 * glow) : null });
    ctx.save(); ctx.globalAlpha *= a;
    const cols = [3, 4, 3], nodes = cols.map((n, i) => Array.from({ length: n }, (_, j) => [cx - 70 + i * 70, cy - 30 + (j - (n - 1) / 2) * 34]));
    for (let i = 0; i < 2; i++) for (const p of nodes[i]) for (const q of nodes[i + 1]) line(ctx, p[0], p[1], q[0], q[1], hexA(C.txt3, 0.6), 1.5);
    nodes.flat().forEach((p, j) => circle(ctx, p[0], p[1], 8, mixHex('#2C2C34', C.or, clamp(glow * (0.5 + 0.5 * Math.sin(t * 9 + j)))), C.txt3, 1.5));
    txt(ctx, 'LLM', cx, cy + 82, { size: 44, weight: 800 });
    ctx.restore();
  },
  miniCard(ctx, kind, x, y, s, a) {
    if (a <= 0) return;
    const w = 210 * s, h = 132 * s;
    ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
    rrPath(ctx, -105, -66, 210, 132, 12); ctx.fillStyle = '#1B1B21'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = C.border; ctx.stroke();
    const c = [C.blue, C.amber, C.green, C.or][kind];
    if (kind === 0) { // web page
      ctx.fillStyle = '#24242B'; ctx.fillRect(-104, -65, 208, 22); for (let i = 0; i < 3; i++) circle(ctx, -90 + i * 12, -54, 3.5, '#45454F');
      rrPath(ctx, -88, -32, 90, 12, 4); ctx.fillStyle = hexA(c, 0.8); ctx.fill();
      for (let i = 0; i < 4; i++) { ctx.fillStyle = '#3A3A44'; ctx.fillRect(-88, -10 + i * 16, 176 - (i % 2) * 40, 7); }
    } else if (kind === 1) { // book
      line(ctx, 0, -54, 0, 54, '#3A3A44', 2);
      for (let i = 0; i < 6; i++) { ctx.fillStyle = '#3A3A44'; ctx.fillRect(-88, -46 + i * 16, 76, 6); ctx.fillRect(12, -46 + i * 16, 76 - (i === 5 ? 30 : 0), 6); }
      ctx.fillStyle = hexA(c, 0.85); ctx.fillRect(-88, -46, 50, 6);
    } else if (kind === 2) { // code
      const cs = [C.or, C.blue, C.green, C.txt3, C.amber, C.blue];
      for (let i = 0; i < 6; i++) { ctx.fillStyle = hexA(cs[i], 0.75); ctx.fillRect(-88 + (i % 3) * 14, -48 + i * 18, 60 + hash(i, kind) * 80, 7); }
    } else { // forum / chat
      rrPath(ctx, -88, -48, 120, 30, 10); ctx.fillStyle = '#2C2C34'; ctx.fill();
      rrPath(ctx, -30, -8, 118, 30, 10); ctx.fillStyle = hexA(c, 0.5); ctx.fill();
      rrPath(ctx, -88, 32, 100, 24, 10); ctx.fillStyle = '#2C2C34'; ctx.fill();
    }
    ctx.restore();
  },
  draw(ctx, t) {
    // ================= S1/S2: the question + training chips =================
    const s12 = 1 - eo(t, 10.7, 0.45);
    if (s12 > 0) {
      const up = eio(t, 5.7, 0.6);
      const cy = lerp(470, 250, up), sc = lerp(1, 0.8, up);
      const f = font(60, 700), tw = measure(this.base, f);
      const slotW = 150, total = tw + 24 + slotW;
      ctx.save(); ctx.globalAlpha = s12 * eo(t, 0, 0.4); ctx.translate(W / 2, cy); ctx.scale(sc, sc);
      txt(ctx, this.base, -total / 2, 2, { size: 60, weight: 700, align: 'left' });
      const pulse = 0.5 + 0.5 * Math.sin(t * 5);
      rrPath(ctx, -total / 2 + tw + 24, -42, slotW, 84, 14); ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeStyle = mixHex(C.txt3, C.or, pulse); ctx.stroke(); ctx.setLineDash([]);
      txt(ctx, '?', -total / 2 + tw + 24 + slotW / 2, 2, { size: 54, weight: 800, color: mixHex(C.txt2, C.or, pulse) });
      ctx.restore();
      txt(ctx, 'how does it know what comes next?', W / 2, 590, { size: 34, weight: 500, color: C.txt2, alpha: s12 * life(t, 0.6, 0.4, 5.6, 0.3) });
      // chips
      const c1 = eo(t, 8.3, 0.35), c2 = eo(t, 9.6, 0.35);
      pill(ctx, W / 2 - 30, 560, 'pre-training', { size: 52, align: 'right', alpha: c1 * s12, weight: 800, dot: C.or });
      pill(ctx, W / 2 + 30, 560, 'post-training', { size: 52, align: 'left', alpha: c2 * s12, weight: 800, dot: C.blue });
    }
    // header chip after the move
    const hA = eo(t, 10.8, 0.45) * (1 - eo(t, 26.6, 0.4));
    pill(ctx, 130, 112, 'pre-training', { size: 34, alpha: hA, weight: 800, dot: C.or });
    // ================= S3: the internet streams in =================
    const mA = eo(t, 11.4, 0.45) * (1 - eo(t, 26.5, 0.45));
    const MX = 1540, MY = 560;
    let absorb = 0;
    if (t > 12 && t < 19.8) {
      for (const c of this.cards) {
        const p = (t - c.t) / 2.4; if (p <= 0 || p >= 1) continue;
        const e = p * p * (3 - 2 * p) * 0.6 + p * 0.4;
        const x = lerp(-200, MX, e), y = lerp(c.y, MY, Math.pow(p, 2.2));
        const s = c.s * lerp(1, 0.25, Math.pow(p, 3));
        const a = clamp(p * 8) * (1 - clamp((p - 0.82) / 0.18)) * (1 - eo(t, 19.0, 0.5));
        this.miniCard(ctx, c.kind, x, y, s, a);
        if (p > 0.85) absorb += (1 - p) * 4;
      }
    }
    const glow = clamp(absorb * 0.6) * (1 - eo(t, 19.2, 0.6)) + 0.35 * life(t, 23.0, 0.2, 26.0, 0.5);
    this.modelBlock(ctx, t, MX, MY, mA, glow);
    const iA = life(t, 13.7, 0.4, 19.0, 0.4);
    pill(ctx, 760, 200, 'the whole internet: web pages · books · code · forums', { size: 30, align: 'center', alpha: iA, weight: 600, dot: C.blue });
    // ================= S4: patterns =================
    const dA = life(t, 19.6, 0.5, 26.4, 0.45);
    if (dA > 0) {
      txt(ctx, 'spotting patterns: after “one”, often comes “day”', 690, 200, { size: 34, weight: 700, color: C.txt, alpha: dA * eo(t, 20.2, 0.4) });
      const F = font(34, 500);
      this.docs.forEach((d, i) => {
        const a = dA * eo(t, 19.7 + i * 0.25, 0.45);
        const x = 160, y = 300 + i * 160, w = 1080, h = 116;
        card(ctx, x, y, w, h, { alpha: a, shadow: false, fill: '#16161A' });
        this.miniCard(ctx, d.kind, x + 70, y + h / 2, 0.42, a);
        let tx = x + 140; const ty = y + h / 2 + 2, pos = [];
        d.parts.forEach((s, j) => { pos.push([tx, measure(s, F)]); tx += measure(s, F); });
        const hl = eo(t, 23.0 + i * 0.8, 0.35);
        // highlight boxes for "one" and "day"
        [[1, C.or], [3, C.amber]].forEach(([j, col], q) => {
          const hp = eo(t, 23.0 + i * 0.8 + q * 0.18, 0.3);
          if (hp > 0) { ctx.save(); ctx.globalAlpha = a * hp; rrPath(ctx, pos[j][0] - 3, ty - 25, pos[j][1] + 6, 50, 8); ctx.fillStyle = hexA(col, 0.22); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke(); ctx.restore(); }
        });
        d.parts.forEach((s, j) => txt(ctx, s, pos[j][0], ty, { size: 34, weight: j === 1 || j === 3 ? 700 : 500, align: 'left', alpha: a, color: (j === 1 || j === 3) && hl > 0 ? C.txt : (j === 1 || j === 3 ? C.txt : C.txt2) }));
        // arc one -> day
        const ap = eo(t, 23.15 + i * 0.8, 0.4);
        if (ap > 0) {
          const x1 = pos[1][0] + pos[1][1] / 2, x2 = pos[3][0] + pos[3][1] / 2, yy = ty - 30;
          ctx.save(); ctx.globalAlpha = a; ctx.beginPath();
          const N = 24; for (let n = 0; n <= N * ap; n++) { const u = n / N; const X = lerp(x1, x2, u), Y = yy - Math.sin(Math.PI * u) * 34; n ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }
          ctx.strokeStyle = C.or; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
        }
        // feed into the model
        const fp = prog(t, 23.4 + i * 0.8, 0.6);
        if (fp > 0 && fp < 1) {
          const sx = x + w, sy = y + h / 2, ex = MX - 130, ey = MY;
          const X = lerp(sx, ex, EIO(fp)), Y = lerp(sy, ey, EIO(fp));
          ctx.save(); ctx.shadowColor = C.or; ctx.shadowBlur = 18; circle(ctx, X, Y, 7, hexA(C.or, 0.9 * Math.sin(Math.PI * fp))); ctx.restore();
        }
      });
    }
    // ================= S5: the real distribution =================
    const s5 = eo(t, 26.9, 0.5);
    if (s5 > 0) {
      const flyT = [35.0, 36.95, 38.75];       // winner slides into the line
      const growT = [28.5, 35.75, 37.55];      // bars appear
      const di = t < 35.65 ? 0 : t < 37.45 ? 1 : 2;
      const D = this.dists[di];
      // the line
      const words = [this.base];
      for (let k = 0; k < 3; k++) if (t >= flyT[k] + 0.45) words.push(this.dists[k].top5[0].text);
      const line0 = words.join('');
      const f = font(56, 700), lw = measure(line0, f), slotW = 170;
      const lx = W / 2 - (lw + 20 + slotW) / 2 + 10, ly = 200;
      txt(ctx, line0, lx, ly, { size: 56, weight: 700, align: 'left', alpha: s5 });
      const done = t > flyT[2] + 0.45;
      if (!done) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 5);
        ctx.save(); ctx.globalAlpha = s5; rrPath(ctx, lx + lw + 20, ly - 42, slotW, 84, 14); ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeStyle = mixHex(C.txt3, C.or, pulse); ctx.stroke(); ctx.restore();
      } else { ctx.globalAlpha = 1; cursorBlock(ctx, lx + lw + 10, ly, 52, t); }
      // bars
      const gA = eo(t, growT[di], 0.25);
      const out = di < 2 ? 1 - eo(t, flyT[di] + 0.45, 0.2) : 1;
      const axisMax = di === 0 ? 1 : 0.1;
      const bx = 700, bw = 760, y0 = 380, dy = 92;
      txt(ctx, 'what comes next?', 520, 312, { size: 28, weight: 600, color: C.txt2, align: 'left', alpha: s5 * eo(t, 28.2, 0.3) });
      txt(ctx, `scale 0–${Math.round(axisMax * 100)}%`, bx + bw, 312, { size: 24, weight: 500, fam: MONO, color: di ? C.amber : C.txt3, align: 'right', alpha: s5 * eo(t, 28.2, 0.3) });
      D.top5.forEach((r, k) => {
        const ry = y0 + k * dy;
        const ra = gA * out * eo(t, growT[di] + k * 0.09, 0.3);
        if (ra <= 0) return;
        const win = k === 0, flying = win && t > flyT[di] - 0.05 && t < flyT[di] + 0.45;
        const wg = win ? eo(t, flyT[di] - 1.2 * (di === 0 ? 1.5 : 0.35), 0.3) : 0;
        // track + bar
        ctx.save(); ctx.globalAlpha = s5 * ra;
        rrPath(ctx, bx, ry - 22, bw, 44, 10); ctx.fillStyle = '#1A1A20'; ctx.fill();
        const len = Math.max(6, bw * Math.min(1, r.p / axisMax) * EO(clamp((t - growT[di] - k * 0.09) / 0.6)));
        rrPath(ctx, bx, ry - 22, len, 44, 10); ctx.fillStyle = win ? mixHex('#3A3A44', C.or, 0.4 + 0.6 * wg) : '#3A3A44'; ctx.fill();
        if (win && wg > 0) { ctx.shadowColor = hexA(C.or, 0.6 * wg); ctx.shadowBlur = 24; ctx.fill(); }
        ctx.restore();
        txt(ctx, (r.p * 100).toFixed(1) + '%', bx + bw + 30, ry + 1, { size: 32, weight: 700, fam: MONO, align: 'left', alpha: s5 * ra, color: win ? C.txt : C.txt2 });
        // token chip (left)
        const lab = tokLabel(r.text), cf = font(34, 600, MONO), cw = measure(lab, cf) + 32;
        let cx = bx - 30 - cw, cy = ry;
        let ca = s5 * ra;
        if (win && t > flyT[di] - 0.05) {
          const fp = eio(t, flyT[di], 0.45);
          cx = lerp(cx, lx + lw + 20 + 8, fp); cy = lerp(cy, ly, fp);
          ca = s5 * (1 - eo(t, flyT[di] + 0.42, 0.12));
        }
        ctx.save(); ctx.globalAlpha = ca; rrPath(ctx, cx, cy - 26, cw, 52, 10); ctx.fillStyle = win ? hexA(C.or, 0.25) : '#202027'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = win ? C.or : C.border; ctx.stroke(); ctx.restore();
        txt(ctx, lab, cx + 16, cy + 1, { size: 34, weight: 600, fam: MONO, align: 'left', alpha: ca, color: lab.startsWith('·') ? C.txt : C.txt });
      });
      const rest = 1 - D.top5.reduce((a, r) => a + r.p, 0);
      txt(ctx, `+ every other token in the vocabulary: ${(rest * 100).toFixed(0)}%`, bx, y0 + 5 * dy - 14, { size: 24, weight: 500, color: C.txt3, align: 'left', alpha: s5 * gA * out });
      // labels
      pill(ctx, W / 2, 1000, 'real next-token probabilities · Qwen2.5-0.5B (open model)', { size: 24, align: 'center', color: C.txt2, dot: C.green, weight: 500, alpha: eo(t, 28.5, 0.4) });
      const nA = eo(t, 39.6, 0.45);
      if (nA > 0) {
        txt(ctx, 'models sample from these — so you get a new poem each time', W / 2, 910, { size: 32, weight: 600, color: C.or, alpha: nA });
        const sk = this.dists[2].sonnet_next;
        txt(ctx, `(our sonnet’s next word, “king”: ${(sk.p * 100).toFixed(2)}%)`, bx, y0 + 5 * dy + 22, { size: 24, weight: 500, color: C.txt3, align: 'left', alpha: eo(t, 40.2, 0.4) });
      }
    }
  },
};
