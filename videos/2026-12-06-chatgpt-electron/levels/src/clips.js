// Clip timelines. renderAt(t) draws one frame of the selected clip.
function depthsOf(chain) {
  const d = [0];
  for (let i = 0; i < chain.length - 1; i++) d.push(d[i] + Math.round(Math.log2(W / chain[i].s.portal(chain[i].key).w)));
  return d;
}
// Draw a nested chain of scenes at zoom depth D (octaves). Holds at integer depths of a level.
function drawChain(ctx, t, chain, D) {
  const depths = depthsOf(chain);
  let i = 0; while (i < chain.length - 1 && D >= depths[i + 1] - 1e-6) i++;
  if (i === chain.length - 1) { drawGrid(ctx, { x: CX, y: CY }, 0); ctx.setTransform(1, 0, 0, 1, 0, 0); chain[i].s.draw(ctx, t, {}); return; }
  const P = chain[i], portal = P.s.portal(P.key), Z = W / portal.w;
  const f = (D - depths[i]) / (depths[i + 1] - depths[i]);
  const s = Math.pow(Z, f), F = { x: (Z * portal.x - CX) / (Z - 1), y: (Z * portal.y - CY) / (Z - 1) };
  drawGrid(ctx, F, frac(D - depths[i]));
  ctx.setTransform(s, 0, 0, s, F.x * (1 - s), F.y * (1 - s));
  alpha(ctx, 1 - sm(0.55, 0.97, f), () => P.s.draw(ctx, t, { skip: P.key, zf: f }));
  const kid = P.s.kids(P.key), k = s / Z;
  ctx.save();
  ctx.setTransform(k, 0, 0, k, s * (portal.x - CX / Z) + F.x * (1 - s), s * (portal.y - CY / Z) + F.y * (1 - s));
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  alpha(ctx, lerp(kid.a, 1, sm(0, 0.45, f)), () => kid.scene.draw(ctx, t, Object.assign({}, kid.opts, { depth: 1 })));
  ctx.restore();
}
function bloom(ctx, a, col = COL.OR) {
  if (a <= 0) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const b = ctx.createRadialGradient(CX, CY, 0, CX, CY, 1000);
  b.addColorStop(0, rgba(col, 0.5 * a)); b.addColorStop(0.45, rgba(col, 0.16 * a)); b.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = b; ctx.fillRect(0, 0, W, H);
}
function captions(ctx, t, list) {
  if (!S.text) return;
  for (const [t0, t1, s] of list) if (t > t0 - 0.01 && t < t1 + 0.3) caption(ctx, s, sm(t0, t0 + 0.25, t) * (1 - sm(t1, t1 + 0.25, t)));
}

// ------------------------------------------------------------------ clip 1: zoom down (9.5 s)
const C1 = {
  dur: 9.5,
  m: monotone([[0, 0], [1.8, 0], [2.3, 1], [2.6, 1], [3.05, 2], [3.3, 2], [3.75, 3]]),
  dA: monotone([[4.3, 4], [4.8, 0]]),
  chainA: () => [{ s: DIE, key: 'tile' }, { s: SEQ }],
  dB: monotone([[4.8, 0], [5.0, 0], [5.65, 7], [5.85, 7], [6.3, 10], [6.5, 10], [6.95, 13], [7.25, 13], [7.8, 17]]),
  chainB: () => [{ s: DIE, key: 'core' }, { s: MAC, key: 'add' }, { s: GATES, key: 'and1' }, { s: TRANS, key: 'chan' }, { s: ELEC }],
  levels: [[0, 1], [1.95, 2], [2.75, 3], [3.45, 4], [4.45, 5], [6.05, 6], [6.7, 7]],
  caps: [[7.95, 9.5, 'electrons flowing through one transistor']],
  frame(ctx, t) {
    S.mode = 'in'; S.coreChild = 'MAC'; S.siliconA = 0;
    S.sweep = Math.min(36, Math.max(0, (t - 3.72) * 26));
    S.gateOn = sm(6.95, 7.2, t);
    S.cue = null; S.cueA = 0;
    if (t < 5.3) { S.cue = 'core'; S.cueA = sm(4.75, 4.85, t) * (1 - sm(5.1, 5.25, t)); }
    else if (t < 6.1) { S.cue = 'add'; S.cueA = sm(5.62, 5.72, t) * (1 - sm(5.95, 6.05, t)); }
    else if (t < 6.75) { S.cue = 'and1'; S.cueA = sm(6.28, 6.38, t) * (1 - sm(6.58, 6.68, t)); }
    else { S.cue = 'chan'; S.cueA = sm(7.1, 7.18, t) * (1 - sm(7.35, 7.45, t)); }
    if (t < 4.3) {
      S.m = this.m(t);
      drawGrid(ctx, { x: CX, y: CY }, frac(S.m)); ctx.setTransform(1, 0, 0, 1, 0, 0);
      SEQ.draw(ctx, t, {});
    } else if (t < 4.8) { S.m = 3; drawChain(ctx, t, this.chainA(), this.dA(t)); }
    else drawChain(ctx, t, this.chainB(), this.dB(t));
    vignette(ctx);
    bloom(ctx, t < 7.8 ? 0.6 * sm(7.5, 7.8, t) : lerp(0.6, 0.12, sm(7.8, 8.6, t)) + 0.04 * Math.sin(t * 5));
    if (S.text) drawCounter(ctx, t, this.levels, { inA: sm(0.0, 0.3, t) });
    captions(ctx, t, this.caps);
  }
};

// ------------------------------------------------------------------ clip 2: zoom up, then back down (7 s)
const C2 = {
  dur: 7.0,
  dR: monotone([[0, 17], [0.25, 17], [0.62, 13], [0.97, 10], [1.32, 7], [1.85, 0]]),
  chainR: () => [{ s: DIE, key: 'core' }, { s: MAC, key: 'add' }, { s: GATES, key: 'and1' }, { s: TRANS, key: 'chan' }, { s: ELEC }],
  dT: monotone([[1.85, 0], [1.95, 0], [2.3, 4]]),
  chainT: () => [{ s: DIE, key: 'tile' }, { s: SEQ }],
  m: monotone([[2.3, 3], [2.68, 1], [3.02, 0]]),
  dD: monotone([[3.45, 0], [3.95, 4], [4.05, 4], [4.6, 11]]),
  chainD: () => [{ s: SEQ, key: 'silicon' }, { s: DIE, key: 'core' }, { s: BITS }],
  levels: [[0, 7], [0.8, 6], [1.15, 5], [2.05, 4], [2.45, 3], [2.62, 2], [2.85, 1], [3.7, 5], [4.35, 6]],
  caps: [[4.75, 7.0, '0s and 1s, flipping billions of times a second']],
  frame(ctx, t) {
    S.gateOn = 1; S.sweep = 36; S.cue = null; S.cueA = 0;
    S.coreChild = t < 3.0 ? 'MAC' : 'BITS';
    S.siliconA = sm(3.12, 3.4, t);
    if (t < 1.85) { S.mode = 'in'; S.m = 3; drawChain(ctx, t, this.chainR(), this.dR(t)); }
    else if (t < 2.3) { S.mode = 'in'; S.m = 3; drawChain(ctx, t, this.chainT(), this.dT(t)); }
    else if (t < 3.45) {
      S.mode = 'out'; S.m = this.m(t);
      drawGrid(ctx, { x: CX, y: CY }, frac(S.m)); ctx.setTransform(1, 0, 0, 1, 0, 0);
      SEQ.draw(ctx, t, {});
    } else {
      S.mode = 'out'; S.m = 0;
      drawChain(ctx, t, this.chainD(), this.dD(t));
    }
    vignette(ctx);
    bloom(ctx, 0.35 * (t < 0.3 ? 1 - sm(0, 0.3, t) : 0) + (t > 4.4 ? 0.3 * sm(4.4, 4.6, t) * (1 - sm(4.6, 5.2, t)) : 0));
    if (S.text) drawCounter(ctx, t, this.levels, { inA: 1 });
    captions(ctx, t, this.caps);
  }
};

// ------------------------------------------------------------------ clip 3: closing stat (21 s)
function fmtBig(L, seed) {
  // L = log10(value). leading digits real, the rest spin
  if (L < 3) return String(Math.floor(Math.pow(10, L)));
  const n = Math.floor(L) + 1, lead = String(Math.floor(Math.pow(10, L - Math.floor(L)) * 100)).slice(0, 3);
  let s = lead; for (let i = 3; i < n; i++) s += String(Math.floor(hash(seed * 1.37 + i * 7.1) * 10));
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
const C3 = {
  dur: 21.0,
  init(ctx) {
    ctx.font = font(52, 600);
    this.line = 'Shall minds of silicon one day be king,';
    this.pre = 'Shall minds of silicon one day be ';
    this.lw = ctx.measureText(this.line).width; this.pw = ctx.measureText(this.pre).width; this.kw = ctx.measureText('king,').width;
  },
  frame(ctx, t) {
    drawGrid(ctx, { x: CX, y: CY }, 0); vignette(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const B = eio(prog(t, 6.6, 0.7)); // phase A → B layout move
    // ---- line card (moves to the top in phase B)
    const cardW = this.lw + 96, cy0 = lerp(250, 150, B), sc = lerp(1, 0.8, B);
    const inA = eo(prog(t, 0, 0.45));
    ctx.save(); ctx.translate(CX, cy0); ctx.scale(sc * lerp(0.94, 1, inA), sc * lerp(0.94, 1, inA));
    alpha(ctx, inA, () => {
      card(ctx, -cardW / 2, -58, cardW, 116, 20);
      const x0 = -this.lw / 2;
      text(ctx, this.pre, x0, 18, { size: 52, w: 600, align: 'left', fill: '#D8D8DE' });
      const kx = x0 + this.pw, kg = sm(0.45, 0.9, t);
      if (kg > 0) {
        ctx.save(); rrect(ctx, kx - 12, -40, this.kw + 24, 80, 14); ctx.fillStyle = rgba(COL.OR, 0.2 * kg); ctx.fill();
        ctx.lineWidth = 2.5; ctx.strokeStyle = rgba(COL.OR, kg); glowOn(ctx, COL.OR, 22 * kg * (0.8 + 0.2 * Math.sin(t * 4))); ctx.stroke(); ctx.restore();
        alpha(ctx, sm(0.7, 1.0, t), () => text(ctx, '1 token', kx + this.kw / 2, -62, { size: 24, mono: true, w: 700, fill: COL.OR }));
      }
      text(ctx, 'king,', kx, 18, { size: 52, w: 700, align: 'left', fill: kg > 0.5 ? COL.TXT : '#D8D8DE' });
    });
    ctx.restore();
    const kingX = CX + (-this.lw / 2 + this.pw + this.kw / 2) * sc, kingY = cy0 + 40 * sc;
    // ---- electron stream: token → counter (phase A) → electrons column (phase B)
    const tgt = { x: lerp(CX, 300, B), y: lerp(500, 322, B) };
    const sA = sm(0.8, 1.2, t);
    for (let k = 0; k < 26; k++) {
      const f = frac(t * 0.55 + k / 26);
      const c1 = { x: kingX, y: kingY + 120 }, c2 = { x: tgt.x, y: tgt.y - 140 };
      const u = 1 - f, x = u * u * u * kingX + 3 * u * u * f * c1.x + 3 * u * f * f * c2.x + f * f * f * tgt.x, y = u * u * u * kingY + 3 * u * u * f * c1.y + 3 * u * f * f * c2.y + f * f * f * tgt.y;
      const a = sA * Math.min(1, f * 6, (1 - f) * 5) * (B > 0 && B < 1 ? 0.4 : 1);
      if (a <= 0.01) continue;
      const r = 7 + 3 * hash(k);
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
      rg.addColorStop(0, `rgba(255,226,210,${a})`); rg.addColorStop(0.3, rgba(COL.OR, 0.9 * a)); rg.addColorStop(1, rgba(COL.OR, 0));
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, 7); ctx.fill();
    }
    // ---- counter (phase A)
    const cp = prog(t, 0.9, 4.6), landed = t >= 5.5;
    const Lg = 19 * (1 - Math.pow(1 - cp, 2.4));
    const digits = landed ? '10,000,000,000,000,000,000' : fmtBig(Lg, Math.floor(t * 30));
    const aA = 1 - sm(6.6, 6.95, t);
    if (aA > 0) {
      const fly = eio(prog(t, 6.6, 0.55));
      const cx = lerp(CX, 300, fly), cy = lerp(600, 520, fly), s = lerp(1, 0.22, fly);
      const land = landed ? 1 - eo(prog(t, 5.5, 0.6)) : 0;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(s * (1 + 0.05 * land), s * (1 + 0.05 * land));
      alpha(ctx, sm(0.8, 1.0, t) * aA, () => {
        if (landed) glowOn(ctx, COL.OR, 30 + 40 * land);
        text(ctx, digits, 0, 34, { size: 96, mono: true, w: 700, fill: landed ? mixHex(COL.TXT, COL.OR, 0.35 + 0.5 * land) : COL.TXT });
        glowOff(ctx);
      });
      ctx.restore();
      alpha(ctx, sm(1.0, 1.4, t) * (1 - sm(6.6, 6.85, t)), () => text(ctx, 'electrons for one token', CX, 728, { size: 44, w: 600, fill: COL.SEC }));
      alpha(ctx, sm(5.55, 5.9, t) * (1 - sm(6.6, 6.85, t)), () => text(ctx, 'ten billion billion  ·  10^{19}', CX, 826 + 10 * (1 - eo(prog(t, 5.55, 0.4))), { size: 52, w: 700, fill: COL.OR }));
    }
    // ---- formula card (phase B)
    const fA = eo(prog(t, 6.75, 0.45));
    if (fA > 0) {
      const FY = 300, FH = 420;
      alpha(ctx, fA, () => card(ctx, 110, FY + 20 * (1 - fA), 1700, FH, 22));
      const term = (x, t0, sym, num, lab, opt = {}) => {
        const a = eo(prog(t, t0, 0.4)); if (a <= 0) return a;
        const dy = 18 * (1 - a);
        alpha(ctx, a, () => {
          text(ctx, sym, x, 432 + dy, { size: 44, w: 700, fill: COL.TXT });
          text(ctx, num, x, 530 + dy, { size: opt.numSize || 50, mono: true, w: 700, fill: opt.numCol || COL.TXT });
          text(ctx, lab, x, 604 + dy, { size: 30, w: 600, fill: COL.SEC });
        });
        return a;
      };
      const op = (x, t0, ch, size = 64) => { const a = eo(prog(t, t0, 0.3)); alpha(ctx, a, () => text(ctx, ch, x, 530, { size, w: 700, fill: COL.SEC })); };
      // joules-per-token highlight (on "joules per token" ~13.5 s)
      const hj = eo(prog(t, 13.45, 0.45));
      if (hj > 0) {
        ctx.save();
        rrect(ctx, 745 - 150, 370, 300 * hj, 270, 18); ctx.fillStyle = rgba(COL.AMB, 0.14); ctx.fill();
        rrect(ctx, 745 - 150, 370, 300, 270, 18); ctx.lineWidth = 3; ctx.strokeStyle = rgba(COL.OR, hj); glowOn(ctx, COL.OR, 16 * hj * (0.8 + 0.2 * Math.sin(t * 3.5))); ctx.stroke(); glowOff(ctx);
        // tag
        const tw = measure(ctx, 'joules per token', { size: 30, w: 700 }) + 44;
        rrect(ctx, 745 - tw / 2, 314 - 8 * (1 - hj), tw, 50, 25); ctx.fillStyle = rgba(COL.OR, 0.95 * hj); ctx.fill();
        alpha(ctx, hj, () => text(ctx, 'joules per token', 745, 350 - 8 * (1 - hj), { size: 30, w: 700, fill: '#1A0F0B' }));
        ctx.restore();
      }
      // A: electrons per token, carried over from the counter
      const aT = eo(prog(t, 6.95, 0.4));
      alpha(ctx, aT, () => {
        text(ctx, 'electrons', 300, 432, { size: 44, w: 700 });
        text(ctx, '≈ 10^{19}', 300, 530, { size: 56, mono: true, w: 700, fill: COL.OR });
        text(ctx, 'per token', 300, 604, { size: 30, w: 600, fill: COL.SEC });
      });
      op(515, 7.6, '=');
      term(745, 8.3, 'energy', '2–4 J', 'per token');
      op(975, 9.0, '÷');
      const pA = eo(prog(t, 9.5, 0.35));
      alpha(ctx, pA, () => { paren(ctx, 1062, 375, 640, 1); paren(ctx, 1752, 375, 640, -1); });
      term(1250, 9.6, 'charge e', '1.602×10^{−19} C', 'electron charge', { numSize: 44 });
      op(1478, 10.5, '×', 56);
      term(1622, 10.6, 'voltage V', '0.7 V', 'supply voltage', { numSize: 48 });
      // check: right-to-left sweep, then the refined range under A
      const ck = prog(t, 11.6, 0.9);
      if (ck > 0 && ck < 1) { // a glowing underline runs right→left through the numbers into the result
        const x = lerp(1700, 230, eio(ck)), tl = 260;
        const g = ctx.createLinearGradient(x, 0, x + tl, 0);
        g.addColorStop(0, rgba(COL.OR, 0.95)); g.addColorStop(1, rgba(COL.OR, 0));
        ctx.save(); ctx.fillStyle = g; glowOn(ctx, COL.OR, 14); ctx.fillRect(x, 552, tl, 4); ctx.restore();
      }
      alpha(ctx, eo(prog(t, 12.35, 0.4)), () => text(ctx, '(2–4 × 10^{19})', 300, 664, { size: 30, mono: true, w: 700, fill: '#E9A68C' }));
    }
    // ---- energy bar (phase C, "how much energy it takes to output one token")
    const eA = eo(prog(t, 16.6, 0.45));
    if (eA > 0) {
      const Y = 760;
      alpha(ctx, eA, () => {
        card(ctx, 110, Y + 16 * (1 - eA), 1700, 190, 22);
        text(ctx, 'energy per token', 160, Y + 64, { size: 32, w: 600, fill: COL.SEC, align: 'left' });
        text(ctx, '≈ 3 J', 160, Y + 150, { size: 72, mono: true, w: 700, fill: COL.OR, align: 'left' });
        const bx0 = 640, bx1 = 1740, by = Y + 84, bh = 40, xJ = j => bx0 + (bx1 - bx0) * j / 4;
        rrect(ctx, bx0, by, bx1 - bx0, bh, 20); ctx.fillStyle = '#23232A'; ctx.fill();
        // 2–4 J measured range
        rrect(ctx, xJ(2), by - 10, xJ(4) - xJ(2), bh + 20, 14); ctx.fillStyle = rgba(COL.AMB, 0.13); ctx.fill(); ctx.strokeStyle = rgba(COL.AMB, 0.45); ctx.lineWidth = 1.5; ctx.stroke();
        text(ctx, '2–4 J range', xJ(3), by - 22, { size: 24, w: 600, fill: '#C9A23A' });
        const fp = eio(prog(t, 16.9, 2.6)), fx = lerp(bx0, xJ(3), fp);
        const g = ctx.createLinearGradient(bx0, 0, xJ(3), 0); g.addColorStop(0, COL.AMB); g.addColorStop(1, COL.OR);
        if (fx > bx0 + 2) { rrect(ctx, bx0, by, fx - bx0, bh, 20); ctx.fillStyle = g; ctx.fill(); }
        // glowing tip (keeps moving gently after the fill lands)
        const pul = 0.75 + 0.25 * Math.sin(t * 5);
        ctx.save(); glowOn(ctx, COL.OR, 26 * pul); ctx.fillStyle = '#FFE2D2'; ctx.beginPath(); ctx.arc(fx, by + bh / 2, 13, 0, 7); ctx.fill(); ctx.restore();
        for (let j = 0; j <= 4; j++) text(ctx, j + ' J', xJ(j), by + bh + 40, { size: 24, mono: true, w: 500, fill: COL.SEC });
      });
    }
    // ---- caveat + sources (always visible after the opening second)
    const cA = sm(1.0, 1.5, t);
    alpha(ctx, cA, () => {
      text(ctx, 'Order-of-magnitude estimate · charge drawn through the supply · ~10× spread', 110, 1008, { size: 24, w: 500, fill: '#8A8A94', align: 'left' });
      text(ctx, 'Epoch AI · Samsi et al. 2023 · IRDS 2022', 1810, 1008, { size: 24, w: 500, fill: '#8A8A94', align: 'right' });
    });
  }
};
function paren(ctx, x, y0, y1, dir) {
  ctx.save(); ctx.strokeStyle = '#8A8A94'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 10 * dir, y0); ctx.quadraticCurveTo(x - 14 * dir, (y0 + y1) / 2, x + 10 * dir, y1); ctx.stroke(); ctx.restore();
}

const CLIPS = { down: C1, up: C2, stat: C3 };
