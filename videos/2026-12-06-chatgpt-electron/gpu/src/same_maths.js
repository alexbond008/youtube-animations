// same_maths: graphics (rotate every pixel with a matrix) and a neural net (weights x tokens) turn out to be
// the SAME matrix multiply (8.0 s); AlexNet fact chip (12.5 s); a GPU labelled "Games + AI" (20.0 s).
const T = {
  left: 0.35, right: 2.6, adding: 5.2, hl: 6.9, fly: 7.35, same: 8.0, fact: 12.5, llm: 15.9,
  factOut: 17.2, mid: 18.9, gpu: 19.4, label: 20.0, end: 22.0,
};
const DURATION = T.end + 1;

const LC = { x: 110, y: 190, w: 580, h: 560 };
const RC = { x: 1230, y: 190, w: 580, h: 560 };
const MC = { x: 730, y: 300, w: 460, h: 360 };
const LEQ = { x: 360, y: 400, w: 312, h: 150 };   // graphics equation region
const REQ = { x: 1258, y: 345, w: 524, h: 318 };  // NN equation region

// 9x9 pixel sprite (a little arrow-ship), 1 = body, 2 = accent
const SPR = [
  '....2....',
  '...222...',
  '...111...',
  '..11111..',
  '..11111..',
  '.1111111.',
  '111.1.111',
  '11..1..11',
  '1...2...1',
];

function grid(x, y, n, m, cs, gap, colFn) {
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { rr(x + i * (cs + gap), y + j * (cs + gap), cs, cs, 5); ctx.fillStyle = colFn(i, j); ctx.fill(); }
}
function opText(s, x, y, col = C.sec, size = 44) { text(s, x, y, { size, weight: 500, mono: true, color: col, align: 'center' }); }

function drawLeft(t, hl) {
  card(LC.x, LC.y, LC.w, LC.h, { stroke: mix(C.border, C.acc, hl * 0.6) });
  icon('gamepad', LC.x + 36, LC.y + 30, 54, C.text, 3.6);
  text('Graphics', LC.x + 104, LC.y + 70, { size: 42, weight: 800 });
  // rotating sprite: every pixel position multiplied by the 2x2 rotation matrix
  const th = 0.55 * t, c = Math.cos(th), s = Math.sin(th), ps = 16, cx = LC.x + 140, cy = LC.y + 285;
  for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
    const v = SPR[j][i]; if (v === '.') continue;
    const px = (i - 4) * ps, py = (j - 4) * ps;
    const x = cx + c * px - s * py, y = cy + s * px + c * py;
    ctx.save(); ctx.translate(x, y); ctx.rotate(th); ctx.fillStyle = v === '2' ? C.acc : C.blue; ctx.fillRect(-ps / 2 + 1, -ps / 2 + 1, ps - 2, ps - 2); ctx.restore();
  }
  // equation: R(theta) x p
  const ex = LEQ.x + 12, ey = LEQ.y + 62;
  brackets(ex, ey - 36, 214, 104, 1, C.sec, 4, 14);
  const f = (v) => (v < 0 ? '' : ' ') + v.toFixed(2);
  const no = { size: 28, weight: 500, mono: true };
  text(f(c), ex + 12, ey + 2, no); text(f(-s), ex + 116, ey + 2, no);
  text(f(s), ex + 12, ey + 48, no); text(f(c), ex + 116, ey + 48, no);
  text('× p', ex + 230, ey + 26, { size: 30, weight: 500, mono: true, color: C.acc });
  text('rotate every pixel', LC.x + 36, LC.y + LC.h - 40, { size: 28, weight: 600, color: C.sec });
}
const WV = Array.from({ length: 16 }, (_, k) => hash(k, 1));
function drawRight(t, hl, llm) {
  card(RC.x, RC.y, RC.w, RC.h, { stroke: mix(C.border, C.acc, hl * 0.6) });
  icon('net', RC.x + 36, RC.y + 30, 54, C.text, 3.4);
  text('Neural network', RC.x + 104, RC.y + 70, { size: 42, weight: 800 });
  const cs = 48, g = 6, wx = RC.x + 44, wy = RC.y + 190;
  const row = Math.floor((t * 2.4) % 4), rp = (t * 2.4) % 1;
  grid(wx, wy, 4, 4, cs, g, (i, j) => mix('#2A2A33', C.blue, 0.25 + 0.6 * WV[j * 4 + i] + (j === row ? 0.15 : 0)));
  ctx.save(); ctx.strokeStyle = C.acc; ctx.lineWidth = 3; rr(wx - 5, wy + row * (cs + g) - 5, 4 * (cs + g) - g + 10, cs + 10, 8); ctx.stroke(); ctx.restore();
  opText('×', wx + 236, wy + 116);
  const xx = wx + 276;
  grid(xx, wy, 4, 1, cs, g, (i, j) => mix('#2A2A33', C.acc, 0.35 + 0.5 * hash(j, 2)));
  ctx.save(); ctx.strokeStyle = C.text; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(rp * Math.PI); rr(xx - 4, wy - 4, cs + 8, 4 * (cs + g) - g + 8, 8); ctx.stroke(); ctx.restore();
  opText('=', xx + 92, wy + 116);
  const yx = xx + 134;
  grid(yx, wy, 4, 1, cs, g, (i, j) => (j < row || (j === row && rp > 0.5)) ? mix('#2A2A33', C.green, 0.4 + 0.5 * hash(j, 3)) : '#24242B');
  const lab = { size: 24, weight: 600, color: C.dim, align: 'center' };
  text('weights', wx + 99, wy + 252, lab); text('token', xx + 24, wy + 252, lab); text('output', yx + 24, wy + 252, lab);
  fade(1 - llm, () => text('weights × tokens', RC.x + 36, RC.y + RC.h - 40, { size: 28, weight: 600, color: C.sec }));
  pop(llm, RC.x + 170, RC.y + RC.h - 50, () => pill("→ today's LLMs", RC.x + 170, RC.y + RC.h - 50, { size: 30, weight: 700, color: C.acc, fill: rgba(C.acc, 0.12), stroke: rgba(C.acc, 0.6) }));
}
function drawMid(t) {
  card(MC.x, MC.y, MC.w, MC.h, { stroke: rgba(C.acc, 0.7), lw: 2 });
  text('same maths', MC.x + MC.w / 2, MC.y + 70, { size: 38, weight: 800, color: C.acc, align: 'center' });
  const cs = 30, g = 5, gw = 3 * cs + 2 * g, y = MC.y + 130;
  const ax = MC.x + 30, bx = ax + gw + 50, cx = bx + gw + 50;
  const k = Math.floor((t - T.same) * 3) % 9, ci = k % 3, cj = Math.floor(k / 3);
  grid(ax, y, 3, 3, cs, g, (i, j) => j === cj ? mix('#2A2A33', C.blue, 0.75) : mix('#2A2A33', C.blue, 0.3));
  opText('×', ax + gw + 25, y + 66, C.sec, 40);
  grid(bx, y, 3, 3, cs, g, (i, j) => i === ci ? mix('#2A2A33', C.acc, 0.8) : mix('#2A2A33', C.acc, 0.3));
  opText('=', bx + gw + 25, y + 66, C.sec, 40);
  grid(cx, y, 3, 3, cs, g, (i, j) => { const idx = j * 3 + i; return idx < k ? mix('#2A2A33', C.green, 0.55) : idx === k ? C.green : '#24242B'; });
  text('matrix multiply', MC.x + MC.w / 2, MC.y + MC.h - 48, { size: 30, weight: 500, mono: true, color: C.text, align: 'center' });
}

function frame(tt) {
  const t = Math.min(tt, T.end);
  bg();
  const addHl = Math.exp(-Math.abs(t - T.adding - 0.25) * 4) * 0.8;
  const hl = Math.max(addHl, E(t, T.hl, 0.35) * OUT(t, T.same + 0.4, 0.4));
  const gpuOn = E(t, T.gpu, 0.3);
  pop(L_IN(t, T.left, 0.33), LC.x + LC.w / 2, LC.y + LC.h / 2, () => drawLeft(t, Math.max(hl, gpuOn * 0.5)));
  pop(L_IN(t, T.right, 0.33), RC.x + RC.w / 2, RC.y + RC.h / 2, () => drawRight(t, Math.max(hl, gpuOn * 0.5), L_IN(t, T.llm, 0.3)));
  // highlight boxes on both equations
  if (hl > 0.01) fade(hl, () => {
    ctx.save(); ctx.strokeStyle = C.acc; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 40;
    rr(LEQ.x, LEQ.y, LEQ.w, LEQ.h, 12); ctx.stroke(); rr(REQ.x, REQ.y, REQ.w, REQ.h, 12); ctx.stroke(); ctx.restore();
  });
  // the two equations fly to the middle and become one
  const fu = easeIO(prog(t, T.fly, T.same - T.fly - 0.05));
  if (fu > 0 && fu < 1) {
    [LEQ, REQ].forEach(r => {
      const x = lerp(r.x, MC.x + 40, fu), y = lerp(r.y, MC.y + 110, fu), w = lerp(r.w, MC.w - 80, fu), h = lerp(r.h, 150, fu);
      ctx.save(); ctx.globalAlpha = 1 - fu * 0.4; ctx.fillStyle = rgba(C.acc, 0.12); rr(x, y, w, h, 12); ctx.fill();
      ctx.strokeStyle = C.acc; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    });
  }
  const ma = L_IN(t, T.same, 0.3) * OUT(t, T.mid, 0.25);
  pop(ma, MC.x + MC.w / 2, MC.y + MC.h / 2, () => drawMid(t));
  // AlexNet fact chip
  const fa = L_IN(t, T.fact, 0.33) * OUT(t, T.factOut, 0.25);
  pop(fa, 960, 850, () => {
    const s1 = '2012', s2 = '  ·  AlexNet trained on 2 gaming GPUs (GTX 580)';
    const o1 = { size: 34, weight: 800, color: C.acc }, o2 = { size: 34, weight: 600 };
    const w1 = measure(s1, o1), w2 = measure(s2, o2), w = w1 + w2 + 64;
    card(960 - w / 2, 850 - 38, w, 76, { r: 38, fill: C.card2, stroke: C.edge, blur: 30, sy: 10 });
    text(s1, 960 - w / 2 + 32, 862, o1); text(s2, 960 - w / 2 + 32 + w1, 862, o2);
  });
  // GPU = games + AI
  const ga = L_IN(t, T.gpu, 0.33);
  const GPK = { x: 745, y: 300, w: 430, h: 360 };
  pop(ga, 960, 480, () => {
    const d = chipPackage(GPK.x, GPK.y, GPK.w, GPK.h, { pins: 10, stroke: mix(C.edge, C.acc, 0.5), inset: 30 });
    gpuCores(d, { core: 5, gap: 2, per: 6, cgap: 8, pad: 12, lit: (gi, gj) => 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 8 + hash(gi, gj) * 6.283)) });
  });
  if (ga > 0.5) { // data flowing in from both sides
    fade(ga, () => {
      for (let k = 0; k < 3; k++) {
        const u = ((t * 1.4 + k / 3) % 1);
        ctx.fillStyle = rgba(C.blue, Math.sin(u * Math.PI)); ctx.beginPath(); ctx.arc(lerp(LC.x + LC.w + 6, GPK.x - 22, u), 480, 7, 0, 7); ctx.fill();
        ctx.fillStyle = rgba(C.acc, Math.sin(u * Math.PI)); ctx.beginPath(); ctx.arc(lerp(RC.x - 6, GPK.x + GPK.w + 22, u), 480, 7, 0, 7); ctx.fill();
      }
    });
  }
  pop(L_IN(t, T.label, 0.33), 960, 840, () => {
    const o = { size: 64, weight: 800 }, a = measure('Games', o), p = measure(' + ', o), b = measure('AI', o), x0 = 960 - (a + p + b) / 2;
    text('Games', x0, 862, o); text(' + ', x0 + a, 862, Object.assign({}, o, { color: C.sec })); text('AI', x0 + a + p, 862, Object.assign({}, o, { color: C.acc }));
  });
}
