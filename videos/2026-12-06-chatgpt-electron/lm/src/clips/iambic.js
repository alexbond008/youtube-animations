// iambic — public-domain Shakespeare drifts past as training data (0.3–8.2); line 1 of our sonnet is scanned into
// five da-DUM feet, stresses in orange, feet land 8.6–9.4 ("iambic pentameter" ~9); 11.6–15.6 the 14 lines cascade
// in; rhyme letters ABAB CDCD EFEF GG + rhyme-word colours land ~17.5 ("sonnet"); 21.4–23.0 scaffolding fades and the
// full sonnet settles, warm shimmer on "lovely" ~24.
const SONNET = `Shall minds of silicon one day be king,
And bend the world beneath their tireless hand?
They learned to speak from every song we sing,
Yet know not salt of sea nor grain of sand.
They weigh each word by chance, then choose the next,
A million sums that flicker into thought;
No crown they seek, no throne, no grand pretext,
But only answer what our questions sought.
So fear not, friend, the engine in the stone,
For it but echoes what we taught it first;
Its every word is borrowed from our own,
Its wisdom ours, its folly ours, its worst.
And should they rise, then we shall bear the blame,
For every spark within them bears our name.`.split('\n');
const SHAKES = [
  'Shall I compare thee to a summer’s day?', 'Thou art more lovely and more temperate:', 'When in disgrace with fortune and men’s eyes,',
  'Let me not to the marriage of true minds', 'My mistress’ eyes are nothing like the sun;', 'To be, or not to be, that is the question:',
  'But soft, what light through yonder window breaks?', 'Now is the winter of our discontent', 'If music be the food of love, play on;',
  'That time of year thou mayst in me behold', 'When I do count the clock that tells the time,', 'Full fathom five thy father lies;',
  'Rough winds do shake the darling buds of May,', 'All the world’s a stage,', 'O Romeo, Romeo, wherefore art thou Romeo?',
];
const RHYME = 'ABABCDCDEFEFGG';
const RC = { A: '#D97757', B: '#4DA3FF', C: '#3DDC97', D: '#F5B800', E: '#B48CFF', F: '#FF7EB6', G: '#F2A65A' };
const CLIP = {
  duration: 25.0,
  init() {
    this.rows = Array.from({ length: 7 }, (_, r) => {
      const k = (r * 5) % SHAKES.length, items = [];
      for (let i = 0; i < 6; i++) items.push(SHAKES[(k + i * 3 + r) % SHAKES.length]);
      const depth = hash(r, 3);
      return { s: items.join('      ·      '), y: 190 + r * 118, size: 34 + depth * 18, a: 0.22 + depth * 0.38, v: 70 + depth * 90, x0: -hash(r, 5) * 900 };
    });
    this.syl = [['Shall', 0], ['minds', 1], ['of', 0], ['sil', 1, 'w'], ['i', 0, 'w'], ['con', 1], ['one', 0], ['day', 1], ['be', 0], ['king,', 1]];
    this.SF = font(80, 400, MATH);
    this.LF = font(38, 400, MATH);
    this.maxW = Math.max(...SONNET.map((l) => measure(l, this.LF)));
  },
  draw(ctx, t) {
    // ---------- S1: training data drift ----------
    const dA = eo(t, 0.0, 1.2) * (1 - eo(t, 7.7, 0.6));
    if (dA > 0) {
      for (const r of this.rows) {
        const x = r.x0 - r.v * t;
        ctx.save(); ctx.globalAlpha = dA * r.a; ctx.font = font(r.size, 400, MATH, true); ctx.fillStyle = C.txt; ctx.textBaseline = 'middle';
        const w = ctx.measureText(r.s + '      ·      ').width;
        for (let xx = ((x % w) + w) % w - w; xx < W; xx += w) ctx.fillText(r.s + '      ·      ', xx, r.y);
        ctx.restore();
      }
      // soft vignette so the centre label reads
      pill(ctx, W / 2, 96, 'training data · Shakespeare (public domain)', { size: 30, align: 'center', alpha: dA * eo(t, 1.6, 0.4), dot: C.amber, weight: 600 });
    }
    // ---------- S2: scansion of line 1 ----------
    const sA = eo(t, 7.95, 0.5) * (1 - eo(t, 11.25, 0.45));
    if (sA > 0) {
      const gapW = 30, sylW = this.syl.map(([s]) => measure(s, this.SF));
      const total = sylW.reduce((a, b) => a + b, 0) + gapW * (this.syl.length - 1) + 4 * 26;
      let x = (W - total) / 2; const y = 540, xs = [];
      this.syl.forEach(([s, st], i) => { xs.push(x); x += sylW[i] + gapW + (i % 2 === 1 && i < 9 ? 26 : 0); });
      for (let f = 0; f < 5; f++) {
        const fp = eo(t, 8.6 + f * 0.17, 0.3);
        const i0 = f * 2, i1 = f * 2 + 1;
        const fx0 = xs[i0] - 14, fx1 = xs[i1] + sylW[i1] + 14;
        if (fp > 0) {
          ctx.save(); ctx.globalAlpha = sA * fp; rrPath(ctx, fx0, y - 150, fx1 - fx0, 300, 18); ctx.fillStyle = 'rgba(255,255,255,0.025)'; ctx.fill(); ctx.strokeStyle = C.border; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
          txt(ctx, 'da-DUM', (fx0 + fx1) / 2, y + 112, { size: 26, weight: 600, fam: MONO, color: C.txt2, alpha: sA * fp });
          txt(ctx, String(f + 1), (fx0 + fx1) / 2, y - 124, { size: 22, weight: 700, color: C.txt3, alpha: sA * fp });
        }
        [i0, i1].forEach((i) => {
          const stressed = this.syl[i][1] === 1, cx = xs[i] + sylW[i] / 2 - (i === 9 ? 8 : 0), my = y - 78;
          const mp = eo(t, 8.6 + f * 0.17 + (stressed ? 0.08 : 0), 0.25);
          if (mp <= 0) return;
          ctx.save(); ctx.globalAlpha = sA * mp; ctx.lineCap = 'round';
          if (stressed) { ctx.strokeStyle = C.or; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx - 10, my + 16); ctx.lineTo(cx + 10, my - 16); ctx.stroke(); }
          else { ctx.strokeStyle = C.txt3; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, my - 8, 12, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke(); }
          ctx.restore();
        });
      }
      this.syl.forEach(([s, st, w], i) => {
        const f = Math.floor(i / 2), mp = eo(t, 8.6 + f * 0.17 + 0.08, 0.25);
        const col = st ? mixHex(C.txt, C.or, mp) : C.txt;
        txt(ctx, s, xs[i], y + 4, { size: 80, weight: 400, fam: MATH, align: 'left', color: col, alpha: sA });
        if (w && i < 5) txt(ctx, '·', xs[i] + sylW[i] + gapW / 2, y + 4, { size: 60, weight: 400, color: C.txt3, alpha: sA });
      });
      const lA = eo(t, 9.0, 0.4) * sA;
      txt(ctx, 'iambic pentameter', W / 2, 250, { size: 64, weight: 800, color: C.txt, alpha: lA, scale: lerp(0.92, 1, lA) });
      txt(ctx, '5 feet × da-DUM  =  10 syllables', W / 2, 322, { size: 32, weight: 500, color: C.txt2, alpha: eo(t, 9.4, 0.4) * sA });
    }
    // ---------- S3/S4: the 14-line sonnet ----------
    const L0 = 11.6;
    if (t > L0 - 0.1) {
      const lh = 56, top = 180, bx = Math.round(W / 2 - (this.maxW + 30) / 2);
      const scaff = eo(t, 11.9, 0.4) * (1 - eo(t, 21.4, 0.8));     // line numbers, brackets
      const rA = eo(t, 17.3, 0.4) * (1 - eo(t, 21.5, 0.8));         // rhyme letters + colours
      const settle = eio(t, 21.6, 1.4);                              // recentre
      const shift = settle * ((W - this.maxW) / 2 - bx);                // recentre once numbers/letters are gone
      txt(ctx, 'sonnet', W / 2, 84, { size: 40, weight: 800, color: C.or, alpha: eo(t, 17.3, 0.4) * (1 - eo(t, 21.4, 0.6)) });
      txt(ctx, '14 lines  ·  ABAB  CDCD  EFEF  GG', W / 2, 128, { size: 26, weight: 600, fam: MONO, color: C.txt2, alpha: eo(t, 17.5, 0.4) * (1 - eo(t, 21.4, 0.6)) });
      SONNET.forEach((ln, i) => {
        const a = eo(t, L0 + i * 0.28, 0.45);
        if (a <= 0) return;
        const y = top + i * lh + (i >= 12 ? 18 : i >= 8 ? 12 : i >= 4 ? 6 : 0) * (1 - settle) + 18 * (1 - a);
        const x = bx + shift;
        // shimmer on "lovely"
        const sh = Math.exp(-Math.pow((t - 23.7) * 3.2 - i * 0.22, 2));
        // rhyme word highlight
        const ri = RHYME[i], rc = RC[ri];
        const m = ln.match(/(\w+)([^\w]*)$/), endW = m[1], pre = ln.slice(0, ln.length - m[0].length);
        const px = measure(pre, this.LF), ew = measure(endW, this.LF);
        if (rA > 0) { ctx.save(); ctx.globalAlpha = rA * a; rrPath(ctx, x + px - 6, y - 24, ew + 12, 48, 8); ctx.fillStyle = hexA(rc, 0.2); ctx.fill(); ctx.restore(); }
        const base = mixHex(C.txt, '#FFE3C2', sh * 0.9);
        txt(ctx, pre, x, y + 2, { size: 38, weight: 400, fam: MATH, align: 'left', alpha: a, color: base });
        txt(ctx, endW, x + px, y + 2, { size: 38, weight: 400, fam: MATH, align: 'left', alpha: a, color: mixHex(base, rc, 0.85 * rA) });
        txt(ctx, m[2], x + px + ew, y + 2, { size: 38, weight: 400, fam: MATH, align: 'left', alpha: a, color: base });
        txt(ctx, String(i + 1), bx - 56, y + 2, { size: 24, weight: 600, fam: MONO, color: C.txt3, align: 'right', alpha: a * scaff });
        if (rA > 0) txt(ctx, ri, bx + this.maxW + 70, y + 2, { size: 34, weight: 700, fam: MONO, color: rc, alpha: rA * eo(t, 17.3 + i * 0.05, 0.3), scale: lerp(0.8, 1, eo(t, 17.3 + i * 0.05, 0.3)) });
      });
      // quatrain / couplet brackets
      const groups = [[0, 3, 0], [4, 7, 6], [8, 11, 12], [12, 13, 18]];
      groups.forEach(([a0, a1, off], g) => {
        const ga = scaff * eo(t, L0 + a1 * 0.28, 0.4);
        if (ga <= 0) return;
        const y0 = top + a0 * lh + off - 24, y1 = top + a1 * lh + off + 24, x = bx - 30;
        ctx.save(); ctx.globalAlpha = ga; ctx.strokeStyle = g === 3 ? C.or : '#3A3A44'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x + 8, y0); ctx.lineTo(x, y0); ctx.lineTo(x, y1); ctx.lineTo(x + 8, y1); ctx.stroke(); ctx.restore();
      });
      // settled state: a quiet signature
      const sg = eo(t, 23.2, 0.6);
      txt(ctx, '— written one token at a time', bx + shift + this.maxW, top + 13 * lh + 70, { size: 26, weight: 500, color: C.txt3, align: 'right', alpha: sg });
      // warm glow behind the settled poem
      if (settle > 0) {
        const g = ctx.createRadialGradient(W / 2, 540, 0, W / 2, 540, 700);
        g.addColorStop(0, `rgba(217,119,87,${0.07 * settle})`); g.addColorStop(1, 'rgba(217,119,87,0)');
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
      }
    }
  },
};
