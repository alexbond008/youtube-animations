// sonnet_stream — starts on "Hit enter." · 0.7 "So what just happened?" · 3.4 "What is happening under the hood?"
// The sonnet streams one o200k_base token at a time (real boundaries, data/tokens.json) 0.35–3.40, freezing
// mid-line 5 after "chance". 3.4–4.6 a scan line passes over the text; a magnifier lands on the last tokens
// (~4.9) and shows them as token chips with their real o200k_base IDs ("under the hood").
const CLIP = {
  duration: 6.0,
  init() {
    const T = DATA.tokens;
    this.prompt = T.prompt.text;
    this.tokens = T.sonnet.tokens;
    this.stop = 46;                 // last visible token index (' chance')
    this.F = font(38, 500);
    this.lineH = 56;
    this.L = layoutTokens(this.tokens, this.F, 1200, this.lineH);
    this.t0 = 0.35; this.t1 = 3.40;
    this.PF = font(32, 500);
    // wrap the prompt for the bubble
    const words = this.prompt.split(' '); this.pl = ['']; 
    for (const w of words) { const c = this.pl[this.pl.length - 1]; const n = c ? c + ' ' + w : w; if (measure(n, this.PF) > 820 && c) this.pl.push(w); else this.pl[this.pl.length - 1] = n; }
  },
  age(i, t) { if (i > this.stop) return -1; return t - (this.t0 + i * (this.t1 - this.t0) / this.stop); },
  draw(ctx, t) {
    const X = 250, Y = 56, Wd = 1420, Hd = 912;
    chatWindow(ctx, X, Y, Wd, Hd);
    const ix = X + 40, iy = Y + Hd - 120, iw = Wd - 80, ih = 88;
    inputBox(ctx, ix, iy, iw, ih);
    txt(ctx, 'Ask anything…', ix + 32, iy + ih / 2 + 1, { size: 36, weight: 500, align: 'left', color: C.txt3 });
    const flash = Math.exp(-Math.pow(t / 0.16, 2));
    const bx = ix + iw - 68, by = iy + 15, bs = 58;
    ctx.save(); rrPath(ctx, bx, by, bs, bs, 14); ctx.fillStyle = mixHex('#2E2E36', C.or, flash); ctx.fill(); ctx.restore();
    arrow(ctx, bx + bs / 2, by + bs - 15, bx + bs / 2, by + 15, C.txt, 4, 15);
    // user bubble, just sent (settles in the first 0.3 s)
    const p = eo(t, 0, 0.3);
    const bw = Math.max(...this.pl.map((l) => measure(l, this.PF))) + 60, bh = this.pl.length * 46 + 34;
    const bxx = X + Wd - 48 - bw, byy = Y + 100 + 60 * (1 - p);
    bubble(ctx, bxx, byy, bw, bh, { alpha: 0.4 + 0.6 * p });
    this.pl.forEach((l, k) => txt(ctx, l, bxx + 30, byy + 40 + k * 46, { size: 32, weight: 500, align: 'left', alpha: 0.4 + 0.6 * p }));
    // streamed sonnet
    const rx = X + 130, ry = byy + bh + 74;
    const streaming = t > this.t0 && t < this.t1;
    botMark(ctx, X + 70, ry, 22, 1, streaming ? 0.5 + 0.5 * Math.sin(t * 14) : 0);
    const scanP = prog(t, 3.5, 1.1);
    const dim = 1 - 0.35 * eo(t, 3.45, 0.4);
    ctx.save(); ctx.globalAlpha = dim;
    drawStream(ctx, this.L, rx, ry, this.F, (i) => this.age(i, t), { h: 50 });
    ctx.restore();
    const vis = this.L.items.filter((it) => it.i <= this.stop && this.age(it.i, t) >= 0);
    const lastIt = vis[vis.length - 1];
    if (lastIt) { ctx.globalAlpha = t < this.t1 ? 1 : 1 - eo(t, 3.5, 0.3); cursorBlock(ctx, rx + lastIt.x + lastIt.w + 6, ry + lastIt.y, 42, 0); ctx.globalAlpha = 1; }
    // scan line over the reply
    if (scanP > 0 && scanP < 1) {
      const top = ry - 40, bot = ry + 4 * this.lineH + 40;
      const sy = lerp(top, bot, EIO(scanP));
      ctx.save(); ctx.globalAlpha = Math.sin(Math.PI * scanP);
      const g = ctx.createLinearGradient(0, sy - 70, 0, sy); g.addColorStop(0, hexA(C.or, 0)); g.addColorStop(1, hexA(C.or, 0.16));
      ctx.fillStyle = g; ctx.fillRect(rx - 40, sy - 70, 1260, 70);
      line(ctx, rx - 40, sy, rx + 1220, sy, C.or, 3); ctx.restore();
    }
    // magnifier over the last three tokens
    const la = eo(t, 4.35, 0.5);
    if (la > 0) {
      const tgt = this.L.items.filter((it) => it.i >= 44 && it.i <= 46);
      const cx = rx + (tgt[0].x + tgt[2].x + tgt[2].w) / 2 + 10, cy = ry + tgt[0].y + 24;
      const R = 215, s = 1.4;
      const lx = cx + 260 * (1 - la), ly = cy + 140 * (1 - la) + 4 * Math.sin(t * 2.4) * la;
      ctx.save(); ctx.globalAlpha = la;
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 16;
      circle(ctx, lx, ly, R, '#121216'); ctx.shadowColor = 'transparent';
      ctx.save(); ctx.beginPath(); ctx.arc(lx, ly, R - 3, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#121216'; ctx.fillRect(lx - R, ly - R, 2 * R, 2 * R);
      ctx.translate(lx, ly); ctx.scale(s, s); ctx.translate(-cx, -cy);
      // chips with IDs for the tokens around the lens
      for (const it of this.L.items) {
        if (it.i > this.stop || it.y !== tgt[0].y) continue;
        const lead = it.s.startsWith(' ') ? measure(' ', this.F) : 0;
        const x0 = rx + it.x + lead, w = it.w - lead, c = TOKC[it.i % TOKC.length];
        rrPath(ctx, x0 - 4, ry + it.y - 26, w + 8, 52, 8); ctx.fillStyle = hexA(c, 0.22); ctx.fill(); ctx.strokeStyle = hexA(c, 0.8); ctx.lineWidth = 1.5; ctx.stroke();
        txt(ctx, tokLabel(it.s), x0 + w / 2, ry + it.y, { size: 38, weight: 500, color: C.txt });
        txt(ctx, String(this.tokens[it.i].id), x0 + w / 2, ry + it.y + 50, { size: 22, weight: 500, fam: MONO, color: c, alpha: eo(t, 4.7, 0.35) });
      }
      ctx.restore();
      ctx.lineWidth = 6; ctx.strokeStyle = C.or; ctx.beginPath(); ctx.arc(lx, ly, R, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 16; ctx.lineCap = 'round'; const a = Math.PI * 0.25;
      ctx.beginPath(); ctx.moveTo(lx + Math.cos(a) * (R + 8), ly + Math.sin(a) * (R + 8)); ctx.lineTo(lx + Math.cos(a) * (R + 110), ly + Math.sin(a) * (R + 110)); ctx.strokeStyle = '#3A3A44'; ctx.stroke();
      ctx.restore();
      pill(ctx, lx + R + 36, ly, 'under the hood: tokens → numbers', { size: 26, align: 'left', alpha: eo(t, 4.85, 0.35), dot: C.or });
    }
  },
};
