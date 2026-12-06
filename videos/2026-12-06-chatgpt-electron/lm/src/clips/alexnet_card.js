// alexnet_card — the real AlexNet paper (Krizhevsky, Sutskever & Hinton, NeurIPS 2012), page 2.
// 0.3–2.3 eased zoom onto the sentence; amber sweep over "two GTX 580 3GB GPUs" lands 3.0;
// 3.3 secondary sweeps "between five / and six days to train on"; 3.6 callout card.
const CLIP = {
  duration: 6.0,
  images: ['alex_p2_150', 'alex_p2_300', 'alex_p2_par'],
  init() {
    const M = DATA.pages, L = (n) => ({ img: IMG[n], rect: M[n].rect });
    this.pages = [{ rect: [0, 0, 612, 792], levels: [L('alex_p2_150'), L('alex_p2_300'), L('alex_p2_par')] }];
    this.cam = [
      { cx: 306, cy: 396, z: 1.27 },
      { at: 0.3, dur: 2.0, cx: 306, cy: 312, z: 3.9 },
    ];
  },
  draw(ctx, t) {
    const cam = camPath(this.cam, t);
    drawDoc(ctx, cam, this.pages);
    sweep(ctx, cam, [205.6, 304.4, 310.0, 314.4], eo(t, 2.45, 0.55), { pad: 2 });
    sweep(ctx, cam, [453.4, 293.5, 504.0, 303.4], eo(t, 3.3, 0.25), { pad: 1.5, a: 0.2 });
    sweep(ctx, cam, [108.0, 304.4, 202.7, 314.4], eo(t, 3.5, 0.3), { pad: 1.5, a: 0.2 });
    // callout under the paragraph
    const ca = eo(t, 3.65, 0.4);
    if (ca > 0) {
      const [, y] = d2s(cam, 0, 336);
      const s = 'two consumer gaming GPUs  ·  5–6 days of training';
      const w = measure(s, font(34, 700)) + 100, x = W / 2 - w / 2, yy = y + 40 + 20 * (1 - ca);
      card(ctx, x, yy, w, 86, { alpha: ca, stroke: hexA(C.or, 0.6), lw: 2 });
      txt(ctx, s, W / 2 + 14, yy + 44, { size: 34, weight: 700, alpha: ca });
      const pulse = 0.5 + 0.5 * Math.sin((t - 3.65) * 4);
      circle(ctx, x + 30, yy + 43, 7, hexA(C.or, ca * (0.5 + 0.5 * pulse)));
    }
    // source pill (top-left) with the paper title from page 1
    const pa = eo(t, 0.25, 0.4);
    if (pa > 0) {
      const t1 = 'Krizhevsky et al., NeurIPS 2012', t2 = 'ImageNet Classification with Deep Convolutional Neural Networks';
      const w = Math.max(measure(t1, font(30, 700)), measure(t2, font(22, 500))) + 76;
      card(ctx, 104, 66, w, 104, { alpha: pa, r: 16 });
      circle(ctx, 134, 100, 7, hexA(C.or, pa));
      txt(ctx, t1, 154, 101, { size: 30, weight: 700, align: 'left', alpha: pa });
      txt(ctx, t2, 134, 142, { size: 22, weight: 500, align: 'left', color: C.txt2, alpha: pa });
    }
  },
};
