// tokenizer — "Next token prediction is predicting tokens, not actual text… it's a number. How do we get to a number?
// We use something called a tokenizer… that number representation is a vector, or… a matrix, it's a box full of numbers…"
// Real o200k_base boundaries + IDs (data/tokens.json). Beats: split on "tokenizer" ~12.5, IDs drop 13.9–16.9,
// IDs line up as a column vector ~20.5 ("vector"), rows expand into a matrix ~23.5 ("matrix"), box drawn ~25.
const CLIP = {
  duration: 30.0,
  init() {
    this.tok = DATA.tokens.prompt.tokens; // 22 tokens
    this.FS = 50; this.F = font(this.FS, 500);
    this.space = measure(' ', this.F);
    this.dotW = 22; this.pad = 12; this.gap = 10;
    const b1 = this.tok.findIndex((t) => t.s === ' i'), b2 = this.tok.findIndex((t) => t.s === ' will');
    const lines = [this.tok.slice(0, b1), this.tok.slice(b1, b2), this.tok.slice(b2)];
    this.items = [];
    lines.forEach((ln, li) => {
      const y = 390 + li * 140;
      // plain layout (normal text) and split layout (chunks)
      const plainW = ln.reduce((a, t) => a + measure(t.s, this.F), 0) - (li ? this.space : 0);
      const chunks = ln.map((t) => {
        const sp = t.s.startsWith(' '), core = sp ? t.s.slice(1) : t.s;
        const tw = measure(core, this.F), iw = measure(String(t.id), font(28, 500, MONO));
        return { t, sp, core, tw, w: Math.max(this.pad * 2 + (sp ? this.dotW : 0) + tw, iw + 16) };
      });
      const splitW = chunks.reduce((a, c) => a + c.w, 0) + this.gap * (chunks.length - 1);
      let xp = (W - plainW) / 2 - (li ? this.space : 0), xs = (W - splitW) / 2;
      for (const c of chunks) {
        const plainX = xp + (c.sp ? this.space : 0);
        const inner = c.w - (c.sp ? this.dotW : 0) - c.tw; // centre text (+dot) inside chunk
        this.items.push({ ...c, li, y, plainX, boxX: xs, splitX: xs + inner / 2 + (c.sp ? this.dotW : 0) });
        xp += measure(c.t.s, this.F); xs += c.w + this.gap;
      }
    });
    this.items.forEach((it, i) => { it.i = i; it.col = TOKC[i % TOKC.length]; });
    // column vector + matrix layout
    this.rowY = (k) => 156 + k * 37;
    this.vals = this.items.map((_, k) => Array.from({ length: 9 }, (_, j) => (hash(k + 3, j + 11) * 2 - 1) * 0.9));
  },
  draw(ctx, t) {
    const sumIn = eo(t, 0, 0.45);
    // ---- phase A: the string ----
    txt(ctx, 'text  (a string)', W / 2, 262, { size: 28, weight: 500, fam: MONO, color: C.txt2, alpha: sumIn * (1 - eo(t, 11.3, 0.4)) });
    // placeholder "numbers?" row
    const ph = life(t, 7.0, 0.4, 11.2, 0.4);
    if (ph > 0) {
      const pulse = t > 8.8 ? 0.5 + 0.5 * Math.sin((t - 8.8) * 7) : 0;
      const s = '[ ?,  ?,  ?,  ?,  ?,  … ]';
      txt(ctx, s, W / 2, 850, { size: 46, weight: 500, fam: MONO, color: mixHex(C.txt3, C.or, pulse * clamp((t - 8.8) * 3)), alpha: ph });
      txt(ctx, 'the model only sees numbers', W / 2, 918, { size: 28, weight: 500, color: C.txt2, alpha: ph });
      arrow(ctx, W / 2, 700, W / 2, 795, hexA(C.txt3, ph), 3, 14);
    }
    // tokenizer pill + blade
    const tp = life(t, 11.1, 0.35, 18.2, 0.4);
    pill(ctx, W / 2, 262, 'tokenizer', { size: 34, align: 'center', alpha: tp, dot: C.or, weight: 700 });
    const bladeX = (tt) => lerp(220, 1700, EIO(prog(tt, 11.75, 0.9)));
    const bp = prog(t, 11.75, 0.9);
    if (bp > 0 && bp < 1) {
      const bx = bladeX(t);
      ctx.save(); ctx.globalAlpha = Math.sin(Math.PI * bp);
      const g = ctx.createLinearGradient(bx - 90, 0, bx, 0); g.addColorStop(0, hexA(C.or, 0)); g.addColorStop(1, hexA(C.or, 0.18));
      ctx.fillStyle = g; ctx.fillRect(bx - 90, 320, 90, 380); line(ctx, bx, 320, bx, 700, C.or, 3); ctx.restore();
    }
    // ---- tokens: plain -> split -> column ----
    for (const it of this.items) {
      // when does the blade pass this token
      const cx = it.boxX + it.w / 2;
      const px = it.plainX + it.tw / 2;
      let tSplit = 12.65; for (let k = 0; k <= 30; k++) { const tt = 11.75 + 0.9 * k / 30; if (bladeX(tt) >= px) { tSplit = tt; break; } }
      const hl = eo(t, tSplit, 0.25);          // box lights up as the blade passes
      const sp = eio(t, 12.75, 0.55);           // then all chunks spread apart together
      const fly = eio(t, 18.4 + it.i * 0.05, 0.85);
      const idA = eo(t, 13.9 + it.i * 0.135, 0.3);
      // split-row geometry
      let tx = lerp(it.plainX, it.splitX, sp), ty = it.y, size = this.FS;
      let bx0 = lerp(it.plainX - (it.sp ? this.space * 0.7 : 0) - 2, it.boxX, sp), by0 = it.y - 40, bw = lerp(it.tw + 4 + (it.sp ? this.space * 0.7 : 0), it.w, sp), bh = 80;
      const dxc = 345 * (1 - eio(t, 22.5, 0.6));
      // column geometry
      const ry = this.rowY(it.i);
      const colFs = 26, colTw = measure(it.core, font(colFs, 500)), colDot = it.sp ? 12 : 0;
      const cbw = colTw + colDot + 22, cbx = 610 - cbw + dxc;
      if (fly > 0) {
        size = lerp(this.FS, colFs, fly);
        bx0 = lerp(bx0, cbx, fly); by0 = lerp(by0, ry - 15, fly); bw = lerp(bw, cbw, fly); bh = lerp(bh, 30, fly);
        tx = lerp(tx, cbx + 11 + colDot, fly); ty = lerp(ty, ry, fly);
      }
      const alpha = sumIn;
      // chunk box
      if (hl > 0) {
        ctx.save(); ctx.globalAlpha = alpha * hl;
        rrPath(ctx, bx0, by0, bw, bh, lerp(12, 7, fly)); ctx.fillStyle = hexA(it.col, 0.18); ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = hexA(it.col, 0.75); ctx.stroke(); ctx.restore();
        if (it.sp) txt(ctx, '·', tx - lerp(this.dotW * 0.55, 8, fly), ty, { size, weight: 700, color: C.txt3, alpha: alpha * hl, align: 'center' });
      }
      txt(ctx, it.core, tx, ty + 1, { size, weight: 500, align: 'left', alpha, color: C.txt });
      // ID
      if (idA > 0) {
        const ix = lerp(it.boxX + it.w / 2, 700 + dxc, fly), iy = lerp(it.y + 74 - 18 * (1 - idA), ry, fly);
        txt(ctx, String(it.t.id), ix, iy + 1, { size: lerp(28, 26, fly), weight: 500, fam: MONO, color: mixHex(it.col, C.txt, fly * 0.7), alpha: idA });
        if (fly < 1) line(ctx, it.boxX + it.w / 2, it.y + 44, it.boxX + it.w / 2, it.y + 52, hexA(it.col, idA * (1 - fly)), 2);
      }
    }
    txt(ctx, 'each chunk = a token → a token ID', W / 2, 860, { size: 30, weight: 600, color: C.txt2, alpha: life(t, 14.2, 0.4, 18.3, 0.3) });
    // ---- vector ----
    const va = eo(t, 20.1, 0.4), dxc = 345 * (1 - eio(t, 22.5, 0.6));
    if (va > 0) {
      const top = this.rowY(0) - 26, bot = this.rowY(21) + 26;
      ctx.save(); ctx.globalAlpha = va; brackets(ctx, 640 + dxc, top, 120, bot - top, C.txt, 3, 14); ctx.restore();
      txt(ctx, 'vector', 700 + dxc, 92, { size: 40, weight: 800, color: C.or, alpha: va, scale: lerp(0.92, 1, va) });
    }
    // ---- matrix ----
    const ma = eo(t, 23.2, 0.4);
    if (t > 22.9) {
      const x0 = 850, dx = 98;
      for (let k = 0; k < 22; k++) {
        const ry = this.rowY(k);
        for (let j = 0; j < 10; j++) {
          const a = eo(t, 22.95 + k * 0.035 + j * 0.03, 0.3);
          if (a <= 0) continue;
          const shimmer = t > 25.6 ? Math.exp(-Math.pow(((t - 25.6) * 260 % 1700) - (j * dx + k * 22), 2) / 9000) : 0;
          if (j === 9) { txt(ctx, '…', x0 + j * dx - 20, ry, { size: 26, weight: 600, color: C.txt3, alpha: a }); continue; }
          const v = this.vals[k][j];
          const s = (v < 0 ? '−' : ' ') + Math.abs(v).toFixed(2);
          txt(ctx, s, x0 + j * dx, ry + 1, { size: 24, weight: 500, fam: MONO, color: mixHex(v < 0 ? '#8FB8E8' : '#E8B39F', C.txt, 0.35 + 0.65 * shimmer), alpha: a * (0.85 + 0.15 * shimmer) });
        }
        // row link from ID to its row
        const la = eo(t, 22.95 + k * 0.035, 0.3) * (1 - 0.6 * eo(t, 24.6, 0.5));
        if (la > 0) line(ctx, 772, ry, 800, ry, hexA(C.txt3, la), 2);
      }
      ctx.save(); ctx.globalAlpha = ma; brackets(ctx, 808, this.rowY(0) - 26, 937, this.rowY(21) - this.rowY(0) + 52, C.txt, 3, 14); ctx.restore();
      txt(ctx, 'matrix', 1250, 92, { size: 40, weight: 800, color: C.or, alpha: ma, scale: lerp(0.92, 1, ma) });
      // "box full of numbers"
      const bp2 = eo(t, 24.8, 0.7);
      if (bp2 > 0) {
        const bx = 625, by = this.rowY(0) - 40, bw = 1795 - 625, bh = this.rowY(21) - this.rowY(0) + 80;
        ctx.save(); rrPath(ctx, bx, by, bw, bh, 18); const per = 2 * (bw + bh);
        ctx.setLineDash([per * bp2, per]); ctx.lineWidth = 4; ctx.strokeStyle = C.or;
        ctx.shadowColor = hexA(C.or, 0.6); ctx.shadowBlur = 20; ctx.stroke(); ctx.restore();
      }
      txt(ctx, 'each ID → a row of numbers  ·  values illustrative', 1250, 1000, { size: 24, weight: 500, color: C.txt3, alpha: eo(t, 24.0, 0.4) });
    }
    // honesty label
    const la = eo(t, 12.6, 0.4) * (1 - eo(t, 18.2, 0.3));
    pill(ctx, W / 2, 968, 'real tokenisation · o200k_base (GPT-4o tokenizer)', { size: 24, align: 'center', alpha: la, color: C.txt2, dot: C.green, weight: 500 });
    txt(ctx, 'o200k_base IDs', 700 + dxc, 1000, { size: 22, weight: 500, color: C.txt3, alpha: va * eo(t, 20.6, 0.4) });
  },
};
