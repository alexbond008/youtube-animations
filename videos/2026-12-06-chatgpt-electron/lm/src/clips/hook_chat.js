// hook_chat — "You type in a prompt. You hit enter and magically some text appears on the screen."
// Generic dark chat window. Prompt types 0.15–0.95, Enter flash 1.40, reply streams token-by-token 1.85–4.55
// (real o200k_base token boundaries from data/tokens.json).
const CLIP = {
  duration: 5.5,
  init() {
    const T = DATA.tokens;
    this.prompt = T.hook_prompt.text;
    this.F = font(40, 500);
    this.L = layoutTokens(T.hook_reply.tokens, this.F, 1120, 60);
    this.n = T.hook_reply.tokens.length;
    this.t0 = 1.85; this.t1 = 4.55;
  },
  draw(ctx, t) {
    const X = 250, Y = 84, Wd = 1420, Hd = 800;
    chatWindow(ctx, X, Y, Wd, Hd);
    // ---- input box ----
    const ix = X + 40, iy = Y + Hd - 124, iw = Wd - 80, ih = 92;
    const typed = Math.max(0, Math.min(this.prompt.length, Math.floor((t - 0.15) * 31)));
    const sent = t >= 1.45;
    inputBox(ctx, ix, iy, iw, ih, { glow: sent ? 0 : 0.6 + 0.2 * Math.sin(t * 6) });
    const fIn = font(38, 500);
    if (!sent) {
      const s = this.prompt.slice(0, typed);
      txt(ctx, s, ix + 32, iy + ih / 2 + 1, { size: 38, weight: 500, align: 'left' });
      if (typed === 0) txt(ctx, 'Ask anything…', ix + 32, iy + ih / 2 + 1, { size: 38, weight: 500, align: 'left', color: C.txt3 });
      ctx.globalAlpha = 1; cursorBlock(ctx, ix + 34 + measure(s, fIn), iy + ih / 2, 44, typed < this.prompt.length ? 0 : t);
    } else {
      txt(ctx, 'Ask anything…', ix + 32, iy + ih / 2 + 1, { size: 38, weight: 500, align: 'left', color: C.txt3, alpha: eo(t, 1.6, 0.3) });
    }
    // send button
    const flash = Math.exp(-Math.pow((t - 1.42) / 0.12, 2));
    const bx = ix + iw - 70, by = iy + 16, bs = 60;
    ctx.save(); rrPath(ctx, bx, by, bs, bs, 14);
    ctx.fillStyle = typed > 0 && !sent ? C.or : mixHex('#2E2E36', C.or, flash); ctx.fill();
    if (flash > 0.05) { ctx.shadowColor = hexA(C.or, 0.8 * flash); ctx.shadowBlur = 40; ctx.fill(); }
    ctx.restore();
    arrow(ctx, bx + bs / 2, by + bs - 16, bx + bs / 2, by + 15, C.txt, 4, 16);
    // Enter keycap pops below the window
    const ka = life(t, 1.05, 0.22, 2.1, 0.3);
    const press = Math.exp(-Math.pow((t - 1.42) / 0.09, 2));
    const kx = X + Wd - 150, ky = Y + Hd + 84;
    keycap(ctx, kx, ky, 'Enter', { alpha: ka, press, w: 200, h: 84, size: 34 });
    const rp = prog(t, 1.4, 0.45);
    if (rp > 0 && rp < 1) {
      ctx.save(); ctx.globalAlpha = (1 - rp) * 0.6; ctx.strokeStyle = C.or; ctx.lineWidth = 3;
      rrPath(ctx, kx - 100 - 20 * rp, ky - 42 + 10 - 20 * rp, 200 + 40 * rp, 84 + 40 * rp, 20); ctx.stroke(); ctx.restore();
    }
    // ---- user bubble (slides up from the input) ----
    if (sent) {
      const p = eo(t, 1.45, 0.4);
      const bw = measure(this.prompt, fIn) + 64, bh = 82;
      const bxx = X + Wd - 48 - bw, byy = lerp(iy, Y + 110, p);
      bubble(ctx, bxx, byy, bw, bh, { alpha: clamp(p * 1.6) });
      txt(ctx, this.prompt, bxx + 32, byy + bh / 2 + 1, { size: 38, weight: 500, align: 'left', alpha: clamp(p * 1.6) });
    }
    // ---- streamed reply ----
    const ry = Y + 300, rx = X + 130;
    const ba = eo(t, 1.7, 0.3);
    const streaming = t > this.t0 && t < this.t1 + 0.2;
    botMark(ctx, X + 70, ry, 22, ba, streaming ? 0.5 + 0.5 * Math.sin(t * 14) : 0);
    const dt = (this.t1 - this.t0) / (this.n - 1);
    const age = (i) => t - (this.t0 + i * dt);
    drawStream(ctx, this.L, rx, ry, this.F, age, { h: 50 });
    let lastIt = null; for (const it of this.L.items) if (age(it.i) >= 0) lastIt = it;
    if (lastIt) { ctx.globalAlpha = 1; cursorBlock(ctx, rx + lastIt.x + lastIt.w + 6, ry + lastIt.y, 42, t > this.t1 + 0.1 ? t : 0); }
  },
};
