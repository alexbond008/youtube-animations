// attention_paper — the real "Attention Is All You Need" PDF (arXiv 1706.03762v7), rendered with PyMuPDF.
// 0.4–3.9 zoom to the title, amber sweep lands 4.6 ("attention"); Google Brain / Google Research sweeps 4.9–5.6;
// 5.7–7.0 zoom out to the page + info card (arXiv id, NIPS 2017) + footer/arXiv-id sweeps; authors outlined 7.4;
// 9.0–11.4 scroll to page 3; 11.6–14.0 zoom onto Figure 1; stacks outlined + "N×" sweeps land 16.4 ("transformer");
// 17.8–18.8 figure slides left, Eq. (1) card (real crop, page 4) 19.0–25.0; a pulse climbs the decoder 26.4–28.9;
// 29.0 a single next-token chip pops out of "Output Probabilities".
const P3 = 1640; // doc y of page 3 (pages stacked with 28 pt gaps)
const CLIP = {
  duration: 32.5,
  images: ['attn_p1_150', 'attn_p1_300', 'attn_p1_head', 'attn_p2_150', 'attn_p3_150', 'attn_p3_300', 'attn_p3_fig', 'attn_p4_eq'],
  init() {
    const M = DATA.pages, off = (n, dy) => { const r = M[n].rect; return { img: IMG[n], rect: [r[0], r[1] + dy, r[2], r[3] + dy] }; };
    this.pages = [
      { rect: [0, 0, 612, 792], levels: [off('attn_p1_150', 0), off('attn_p1_300', 0), off('attn_p1_head', 0)] },
      { rect: [0, 820, 612, 1612], levels: [off('attn_p2_150', 820)] },
      { rect: [0, P3, 612, P3 + 792], levels: [off('attn_p3_150', P3), off('attn_p3_300', P3), off('attn_p3_fig', P3)] },
    ];
    this.cam = [
      { cx: 306, cy: 396, z: 1.27 },
      { at: 0.4, dur: 3.5, cx: 306, cy: 205, z: 4.0 },            // title
      { at: 5.7, dur: 1.3, cx: 306, cy: 396, z: 1.27 },           // page view
      { at: 9.0, dur: 2.4, cx: 306, cy: P3 + 396, z: 1.27 },      // scroll to page 3
      { at: 11.6, dur: 2.4, cx: 306, cy: P3 + 243, z: 2.6 },      // Figure 1
      { at: 17.8, dur: 1.0, cx: 429, cy: P3 + 222, z: 2.6 },     // slide left, make room
    ];
  },
  draw(ctx, t) {
    const cam = camPath(this.cam, t);
    drawDoc(ctx, cam, this.pages);
    // ---- page 1 sweeps ----
    sweep(ctx, cam, [211.5, 148.8, 399.9, 166.0], eo(t, 4.15, 0.45), { pad: 2.2 });
    [[139.4, 246, 193.3, 256], [242.9, 246, 296.9, 256], [331.5, 246, 399.8, 256], [424.5, 246, 492.9, 256]].forEach((r, k) =>
      sweep(ctx, cam, r, eo(t, 4.85 + k * 0.17, 0.25), { a: 0.26 }));
    sweep(ctx, cam, [327.9, 733.1, 367.5, 742.0], eo(t, 6.9, 0.35), { pad: 3 });
    // vertical arXiv id in the left margin (sweeps bottom -> top)
    const va = eo(t, 7.1, 0.45);
    if (va > 0) {
      const [x0, y1] = d2s(cam, 9.5, 556.5), [x1, y0] = d2s(cam, 39, 407.5);
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = hexA(C.amber, 0.52);
      rrPath(ctx, x0, y1 - (y1 - y0) * va, x1 - x0, (y1 - y0) * va, 4); ctx.fill(); ctx.restore();
    }
    // authors outline ("a few smart lads")
    const aa = life(t, 7.4, 0.4, 9.2, 0.4);
    if (aa > 0) {
      const [x0, y0] = d2s(cam, 126, 228), [x1, y1] = d2s(cam, 498, 346);
      ctx.save(); ctx.globalAlpha = aa; rrPath(ctx, x0, y0, x1 - x0, y1 - y0, 12); ctx.lineWidth = 4; ctx.strokeStyle = C.or; ctx.stroke(); ctx.restore();
    }
    // info card (left of the page)
    const ia = life(t, 6.0, 0.4, 9.4, 0.4);
    if (ia > 0) {
      const x = 150, y = 330, w = 380, h = 330, dx = -30 * (1 - ia);
      card(ctx, x + dx, y, w, h, { alpha: ia });
      txt(ctx, 'arXiv:1706.03762', x + dx + 34, y + 62, { size: 30, weight: 500, fam: MONO, color: C.or, align: 'left', alpha: ia });
      txt(ctx, 'Google Brain', x + dx + 34, y + 130, { size: 32, weight: 700, align: 'left', alpha: ia });
      txt(ctx, 'Google Research', x + dx + 34, y + 176, { size: 32, weight: 700, align: 'left', alpha: ia });
      txt(ctx, 'NIPS 2017', x + dx + 34, y + 236, { size: 32, weight: 700, align: 'left', alpha: ia, color: C.amber });
      txt(ctx, '8 authors', x + dx + 34, y + 284, { size: 28, weight: 500, align: 'left', alpha: ia * eo(t, 7.4, 0.4), color: C.txt2 });
    }
    // ---- Figure 1 ----
    const outline = (r, p, col = C.or) => {
      if (p <= 0) return;
      const [x0, y0] = d2s(cam, r[0], r[1] + P3), [x1, y1] = d2s(cam, r[2], r[3] + P3);
      ctx.save(); rrPath(ctx, x0, y0, x1 - x0, y1 - y0, 14); const per = 2 * ((x1 - x0) + (y1 - y0));
      ctx.setLineDash([per * p, per]); ctx.lineWidth = 5; ctx.strokeStyle = col; ctx.shadowColor = hexA(col, 0.5); ctx.shadowBlur = 16; ctx.stroke(); ctx.restore();
    };
    const sfade = 1 - 0.75 * eo(t, 25.6, 0.6);
    ctx.save(); ctx.globalAlpha = sfade;
    outline([218, 190, 302, 308], eo(t, 15.2, 0.8));
    outline([310, 137, 392, 308], eo(t, 15.4, 0.8));
    ctx.restore();
    sweep(ctx, cam, [202.0, 248.0, 215.0, 258.0], eo(t, 15.95, 0.3), { pad: 2.5, alpha: sfade });
    sweep(ctx, cam, [395.5, 220.5, 408.5, 230.5], eo(t, 16.15, 0.3), { pad: 2.5, alpha: sfade });
    const na = life(t, 16.3, 0.35, 17.7, 0.3);
    if (na > 0) {
      const [lx, ly] = d2s(cam, 408, 226 + P3);
      pill(ctx, lx + 34, ly, 'the transformer: N identical blocks', { size: 26, alpha: na, dot: C.or });
    }
    // ---- Eq. (1) card ----
    const ea = life(t, 19.0, 0.45, 25.0, 0.5);
    if (ea > 0) {
      const x = 1110 + 40 * (1 - ea), y = 360, w = 700, h = 320;
      card(ctx, x, y, w, h, { alpha: ea });
      txt(ctx, 'Eq. (1) · scaled dot-product attention', x + 34, y + 50, { size: 26, weight: 600, color: C.txt2, align: 'left', alpha: ea });
      const im = IMG.attn_p4_eq, iw = w - 68, ih = iw * im.naturalHeight / im.naturalWidth;
      ctx.save(); ctx.globalAlpha = ea; rrPath(ctx, x + 34, y + 86, iw, ih + 30, 10); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, x + 34, y + 101, iw, ih); ctx.restore();
      txt(ctx, 'page 4 · the maths inside every block', x + 34, y + h - 34, { size: 24, weight: 500, color: C.txt3, align: 'left', alpha: ea });
    }
    // ---- pulse climbing the decoder -> next token chip ----
    const path = [[344.7, 372], [344.7, 330], [344.7, 140], [344.7, 100], [344.7, 76]];
    const pp = prog(t, 26.4, 2.5);
    if (pp > 0 && pp < 1) {
      const e = EIO(pp), y = lerp(path[0][1], path[4][1], e);
      const [sx, sy] = d2s(cam, 344.7, y + P3);
      for (let k = 0; k < 10; k++) {
        const [tx, ty] = d2s(cam, 344.7, y + P3 + k * 5);
        circle(ctx, tx, ty, 16 - k, hexA(C.or, 0.32 * (1 - k / 10)));
      }
      ctx.save(); ctx.shadowColor = C.or; ctx.shadowBlur = 30; circle(ctx, sx, sy, 10, C.or); ctx.restore();
    }
    const ca = eo(t, 28.95, 0.35);
    if (ca > 0) {
      const [ox, oy] = d2s(cam, 344.7, 62 + P3);
      const glow = t > 29.4 ? 0.5 + 0.5 * Math.sin((t - 29.4) * 3.2) : 1;
      const s = lerp(0.6, 1, EO(clamp((t - 28.95) / 0.35)));
      const label = 'king', f = font(40, 700), w = measure(label, f) + 56, h = 68;
      ctx.save(); ctx.translate(ox, oy - 10); ctx.scale(s, s); ctx.globalAlpha = ca;
      ctx.shadowColor = hexA(C.or, 0.45 + 0.35 * glow); ctx.shadowBlur = 36;
      rrPath(ctx, -w / 2, -h / 2, w, h, 14); ctx.fillStyle = '#1A1A1F'; ctx.fill(); ctx.shadowColor = 'transparent';
      ctx.lineWidth = 3; ctx.strokeStyle = C.or; ctx.stroke();
      txt(ctx, label, 0, 1, { size: 40, weight: 700 });
      ctx.restore();
      txt(ctx, 'next token', ox + w / 2 + 24, oy - 10, { size: 30, weight: 700, color: C.or, align: 'left', alpha: eo(t, 29.2, 0.35) });
    }
    // the sentence it is continuing (right side)
    const sa = eo(t, 29.3, 0.45);
    if (sa > 0) {
      const x = 1130 + 30 * (1 - sa), y = 420, w = 660, h = 230;
      card(ctx, x, y, w, h, { alpha: sa });
      txt(ctx, 'Shall minds of silicon', x + 40, y + 70, { size: 40, weight: 600, align: 'left', alpha: sa });
      const pre = 'one day be ', pf = font(40, 600), pw = measure(pre, pf);
      txt(ctx, pre, x + 40, y + 140, { size: 40, weight: 600, align: 'left', alpha: sa });
      const fa = eo(t, 29.75, 0.35);
      const kw = measure('king', font(40, 700)) + 28;
      ctx.save(); ctx.globalAlpha = sa; rrPath(ctx, x + 40 + pw + 2, y + 108, kw, 64, 10);
      ctx.fillStyle = hexA(C.or, 0.18 * fa); ctx.fill(); ctx.setLineDash(fa > 0.5 ? [] : [8, 6]); ctx.lineWidth = 2.5; ctx.strokeStyle = fa > 0.5 ? C.or : C.txt3; ctx.stroke(); ctx.restore();
      txt(ctx, 'king', x + 40 + pw + 16, y + 141 - 12 * (1 - fa), { size: 40, weight: 700, align: 'left', alpha: sa * fa, color: C.txt });
      txt(ctx, 'one token at a time', x + 40, y + 200, { size: 24, weight: 500, color: C.txt3, align: 'left', alpha: sa * eo(t, 30.2, 0.4) });
    }
    // source pill
    pill(ctx, 1810, 1010, 'Vaswani et al., 2017 · arXiv:1706.03762', { size: 22, align: 'right', color: C.txt2, alpha: eo(t, 0.2, 0.4) * (1 - eo(t, 5.9, 0.3)) + eo(t, 11.0, 0.4), weight: 500 });
  },
};
