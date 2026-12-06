// asic_systolic: an ASIC ("one job") opens into a systolic array: A flows right, B flows down, every
// multiply-accumulate cell fires as the diagonal wavefront passes. Then a general-purpose CPU juggles
// many kinds of work; rendering graphics / training LLMs are slow on the CPU, fast on the ASIC.
const T = {
  asic: 1.8, open: 2.75, arr: 3.7, legend: 4.0, tpu: 5.6, tensor: 8.5, notesOut: 10.45, compact: 10.9,
  cpu: 13.0, bunch: 21.0, r1: 25.8, r2: 26.9, end: 29.0,
};
const DURATION = T.end + 1;

const PKG = { x: 760, y: 250, w: 400, h: 400 };
const BIGC = { x: 160, y: 130, w: 1600, h: 770 };
const SMALLC = { x: 1000, y: 150, w: 800, h: 660 };
const N = 8, K = 8, CS = 60, CG = 10, PITCH = CS + CG, AW = N * PITCH - CG;
const DT = 0.28, PASS = 2 * (N - 1) + K + 2; // steps per pass incl. a short rest
const lerpR = (a, b, u) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

function systolic(t, ox, oy, sc, alpha) {
  // ox, oy = top-left of the array; sc = scale
  const s = Math.max(0, (t - T.arr) / DT);
  const pass = Math.floor(s / PASS), sp = s - pass * PASS;
  ctx.save(); ctx.translate(ox, oy); ctx.scale(sc, sc); ctx.globalAlpha *= alpha;
  const appear = (i, j) => E(t, T.open + 0.45 + (i + j) * 0.025, 0.2);
  // cells
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * PITCH, y = j * PITCH, ap = appear(i, j); if (ap <= 0) continue;
    let fire = 0, acc = 0;
    for (let k = 0; k < K; k++) { const d = sp - (i + j + k); fire = Math.max(fire, Math.exp(-d * d * 7) * (t >= T.arr ? 1 : 0)); if (d >= 0) acc++; }
    const done = acc === K ? 0.45 + 0.55 * Math.exp(-(sp - (i + j + K - 1)) * 1.5) : 0;
    ctx.save(); ctx.globalAlpha *= ap;
    rr(x, y, CS, CS, 9); ctx.fillStyle = mix('#1C1C22', '#5A2E1E', fire); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = mix(mix('#34343C', C.acc, fire), C.green, done * 0.9); rr(x + 1, y + 1, CS - 2, CS - 2, 9); ctx.stroke();
    text('×+', x + CS / 2, y + 36, { size: 22, weight: 600, mono: true, color: mix('#55555F', '#FFE3D6', fire), align: 'center' });
    // accumulator bar
    rr(x + 8, y + CS - 12, CS - 16, 5, 2.5); ctx.fillStyle = '#2A2A33'; ctx.fill();
    if (acc > 0) { rr(x + 8, y + CS - 12, (CS - 16) * acc / K, 5, 2.5); ctx.fillStyle = C.green; ctx.fill(); }
    ctx.restore();
  }
  if (t >= T.arr - 0.3) {
    const tok = 18;
    // A tokens: row i, element k at column c = sp - i - k  (enter from the left)
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) {
      const c = sp - i - k; if (c < -2.6 || c > N - 0.4) continue;
      const a = clamp((c + 2.6) / 1.0) * clamp((N - 0.4 - c) / 0.5) * E(t, T.arr - 0.3, 0.3);
      const x = c * PITCH - CG / 2, y = i * PITCH + CS / 2;
      ctx.save(); ctx.globalAlpha *= a; rr(x - tok / 2, y - tok / 2, tok, tok, 6); ctx.fillStyle = C.blue; ctx.fill(); ctx.restore();
    }
    // B tokens: column j, element k at row r = sp - j - k  (enter from the top)
    for (let j = 0; j < N; j++) for (let k = 0; k < K; k++) {
      const r = sp - j - k; if (r < -1.4 || r > N - 0.4) continue;
      const a = clamp((r + 1.4) / 0.8) * clamp((N - 0.4 - r) / 0.5) * E(t, T.arr - 0.3, 0.3);
      const x = j * PITCH + CS / 2, y = r * PITCH - CG / 2;
      ctx.save(); ctx.globalAlpha *= a; rr(x - tok / 2, y - tok / 2, tok, tok, 6); ctx.fillStyle = C.acc; ctx.fill(); ctx.restore();
    }
  }
  ctx.restore();
}

const ORB = ['branch', 'file', 'globe', 'sigma', 'image', 'play'];
function drawCPU(t, a) {
  const cx = 520, cy = 455;
  pop(a, cx, 480, () => {
    card(120, 150, 800, 660);
    text('CPU', 160, 222, { size: 46, weight: 800 });
    text('  ·  general purpose', 160 + measure('CPU', { size: 46, weight: 800 }), 222, { size: 36, weight: 600, color: C.sec });
    const items = ORB.map((k, n) => {
      const ang = t * 0.85 + n * Math.PI * 2 / ORB.length;
      return { k, n, x: cx + Math.cos(ang) * 270, y: cy + Math.sin(ang) * 140, z: Math.sin(ang) };
    });
    const drawItem = (it) => {
      const s = lerp(0.78, 1.05, (it.z + 1) / 2), al = lerp(0.5, 1, (it.z + 1) / 2);
      ctx.save(); ctx.globalAlpha *= al; ctx.translate(it.x, it.y); ctx.scale(s, s);
      card(-40, -40, 80, 80, { r: 18, fill: C.row, stroke: C.edge, lw: 2, blur: 20, sy: 6 });
      const col = [C.blue, C.text, C.green, C.acc, C.amber, '#C08BFF'][it.n];
      icon(it.k, -26, -26, 52, col, 3.6);
      ctx.restore();
    };
    items.filter(i => i.z < 0).forEach(drawItem);
    // the item nearest the front gets "picked": a link to the chip
    const front = items.reduce((m, i) => (i.z > m.z ? i : m));
    line(front.x, front.y, cx, cy, rgba(C.acc, 0.5 * front.z), 3, [6, 8], -t * 60);
    const d = chipPackage(cx - 95, cy - 95, 190, 190, { pins: 6, inset: 26, pinL: 12, pinW: 7, r: 16 });
    text('CPU', cx, cy + 12, { size: 32, weight: 700, mono: true, color: C.sec, align: 'center' });
    items.filter(i => i.z >= 0).forEach(drawItem);
    const ba = L_IN(t, T.bunch, 0.3);
    pop(ba, cx, 748, () => pill('a bit of everything', cx, 748, { size: 32, weight: 600, stroke: C.edge, dot: C.blue }));
  });
}

function frame(tt) {
  const t = Math.min(tt, T.end);
  bg();
  const pa = L_IN(t, T.asic, 0.33);
  const ou = easeIO(prog(t, T.open, 0.6));
  const cu = easeIO(prog(t, T.compact, 0.7));
  if (pa > 0) {
    const R = cu > 0 ? lerpR(BIGC, SMALLC, cu) : lerpR(PKG, BIGC, ou);
    pop(pa, R.x + R.w / 2, R.y + R.h / 2, () => {
      if (ou < 1) { // package look fades as it opens
        fade(1 - ou, () => {
          const d = chipPackage(R.x, R.y, R.w, R.h, { pins: 10, stroke: mix(C.edge, C.acc, 0.5), r: 22 });
          for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { rr(d.x + 26 + i * 46, d.y + 26 + j * 46, 36, 36, 6); ctx.fillStyle = '#24242B'; ctx.fill(); }
        });
      }
      if (ou > 0) fade(ou, () => card(R.x, R.y, R.w, R.h, { stroke: rgba(C.acc, 0.55), lw: 2 }));
      // title
      const ta = ou;
      fade(ta, () => {
        text('ASIC', R.x + 40, R.y + 72, { size: 46, weight: 800, color: C.acc });
        text('  ·  one job', R.x + 40 + measure('ASIC', { size: 46, weight: 800 }), R.y + 72, { size: 38, weight: 600, color: C.sec });
      });
      // systolic array
      const ax = lerp(BIGC.x + 300, SMALLC.x + 250, cu), ay = lerp(BIGC.y + 180, SMALLC.y + 165, cu), sc = lerp(1, 0.8, cu);
      if (ou > 0.7) {
        systolic(t, ax, ay, sc, 1);
        // flow labels
        fade(E(t, T.arr, 0.4) * (1 - cu), () => {
          text('A →', ax - 150, ay - 26, { size: 28, weight: 600, mono: true, color: C.blue });
          text('B ↓', ax + AW - 70, ay - 26, { size: 28, weight: 600, mono: true, color: C.acc });
        });
      }
    });
    // label under the closed package
    pop(pa * clamp(1 - ou * 3), 960, 730, () => {
      const a = measure('ASIC', { size: 50, weight: 800 }), b = measure('  ·  one job', { size: 40, weight: 600 });
      text('ASIC', 960 - (a + b) / 2, 745, { size: 50, weight: 800, color: C.acc });
      text('  ·  one job', 960 - (a + b) / 2 + a, 745, { size: 40, weight: 600, color: C.sec });
    });
  }
  // notes column (full ASIC view only)
  const notesA = OUT(t, T.notesOut, 0.3);
  const NX = 1110;
  pop(L_IN(t, T.legend, 0.3) * notesA, NX + 280, 360, () => {
    rr(NX, 318, 64, 64, 10); ctx.fillStyle = '#5A2E1E'; ctx.fill(); ctx.save(); rr(NX + 1, 319, 62, 62, 10); ctx.strokeStyle = C.acc; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    text('×+', NX + 32, 358, { size: 24, weight: 600, mono: true, color: '#FFE3D6', align: 'center' });
    text('Each cell: multiply, then add', NX + 90, 348, { size: 32, weight: 700 });
    text('data pulses through, no waiting', NX + 90, 386, { size: 26, weight: 500, color: C.sec });
  });
  pop(L_IN(t, T.tpu, 0.33) * notesA, NX + 280, 520, () => {
    card(NX, 450, 580, 150, { fill: C.card2, stroke: C.edge, blur: 30, sy: 10 });
    text('e.g. Google TPU', NX + 32, 504, { size: 30, weight: 600, color: C.sec });
    text('256×256 systolic array', NX + 32, 562, { size: 42, weight: 800 });
  });
  pop(L_IN(t, T.tensor, 0.33) * notesA, NX + 280, 700, () => {
    text('GPUs have tensor cores:', NX + 4, 690, { size: 30, weight: 700, color: C.text });
    text('matrix multiply-accumulate units', NX + 4, 732, { size: 30, weight: 500, color: C.sec });
  });

  // CPU (left)
  drawCPU(t, L_IN(t, T.cpu, 0.33));

  // slow vs fast rows
  const rows = [{ s: 'Rendering graphics', t0: T.r1 }, { s: 'Training LLMs', t0: T.r2 }];
  rows.forEach((r, k) => {
    const a = L_IN(t, r.t0, 0.3), y = 868 + k * 78;
    [[160, 760, false], [1040, 760, true]].forEach(([x, w, fast]) => pop(a, x + w / 2, y + 20, () => {
      text(r.s, x, y, { size: 28, weight: 700, color: C.text });
      const bx = x, by = y + 16, bw = w - 110;
      rr(bx, by, bw, 16, 8); ctx.fillStyle = '#26262D'; ctx.fill();
      const p = fast ? easeIO(prog(t, r.t0 + 0.05, 0.5)) : Math.min(0.09, (t - r.t0) * 0.03);
      if (p > 0) { rr(bx, by, Math.max(16, bw * p), 16, 8); ctx.fillStyle = fast ? C.acc : C.dim; ctx.fill(); }
      const tag = fast ? (p >= 0.99 ? 'fast' : '') : 'slow';
      const tagA = fast ? E(t, r.t0 + 0.5, 0.2) : E(t, r.t0 + 0.4, 0.3);
      if (tag) fade(tagA, () => text(tag, x + w, by + 15, { size: 28, weight: 800, color: fast ? C.green : C.red, align: 'right' }));
    }));
  });
}
