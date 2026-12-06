// Scenes. Each draws in its own 1920x1080 space; a child scene lives inside a parent "portal"
// (a 16:9 rect, width W/Z with Z a power of two) so the zoom between them is one continuous move.
// Global per-frame state S is set by the clip timeline (clips.js).
const S = { t: 0, text: true, m: 0, mode: 'in', sweep: 0, gateOn: 0, bloom: 0, coreChild: 'MAC', cue: null, cueA: 0, siliconA: 0 };

function drawChildIn(ctx, portal, child, t, o) {
  if ((o.depth || 0) > 2) return;
  const k = portal.w / W;
  ctx.save();
  ctx.translate(portal.x - CX * k, portal.y - CY * k); ctx.scale(k, k);
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  child.draw(ctx, t, Object.assign({}, o.childOpts || {}, { depth: (o.depth || 0) + 1, mini: true }));
  ctx.restore();
}
function cueRect(ctx, portal, key, t) {
  if (S.cue !== key || S.cueA <= 0) return;
  const pw = portal.w, ph = portal.w * 9 / 16, pulse = 0.5 + 0.5 * Math.sin(t * 14);
  ctx.save(); ctx.lineWidth = Math.max(1, pw / 60); ctx.strokeStyle = rgba(COL.OR, S.cueA * (0.55 + 0.45 * pulse));
  glowOn(ctx, COL.OR, pw / 6);
  rrect(ctx, portal.x - pw / 2 - pw * .08, portal.y - ph / 2 - pw * .08, pw * 1.16, ph + pw * .16, pw / 10); ctx.stroke();
  if (pw < 60) { // tiny target: sonar pings so the eye finds it
    for (let k = 0; k < 2; k++) {
      const f = frac(t * 1.6 + k * 0.5), r = lerp(10, 46, eo(f));
      ctx.lineWidth = 2.5; ctx.strokeStyle = rgba(COL.OR, S.cueA * (1 - f));
      ctx.beginPath(); ctx.arc(portal.x, portal.y, r, 0, 7); ctx.stroke();
    }
  }
  ctx.restore();
}

// =============================================================== SEQ: prompt → tokens → vectors → matrix
const PROMPT = 'Write a Shakespeare-style sonnet in iambic pentameter about whether AI will take over the world.';
const TOK_IN = ['Write', ' a', ' Shakespeare', '-style', ' sonnet', ' in', ' i', 'amb', 'ic', ' pent', 'ameter', ' about', ' whether', ' AI', ' will', ' take', ' over', ' the', ' world', '.'];
const TOK_OUT = [['Shall', ' minds', ' of', ' silicon', ' one', ' day', ' be', ' king', ','], ['And', ' bend', ' the', ' world', ' beneath', ' their', ' tireless', ' hand', '?']];
const TCOL = [COL.OR, COL.BLUE, COL.GREEN, COL.AMB, COL.PUR];
const WIN = { x: 250, y: 215, w: 1420, h: 730 };
const L = {}; // layout, built in initLayout()

const r1 = v => Math.round(v * 10) / 10;
const fmt1 = v => { const r = r1(v); return (r < 0 ? '−' : '') + Math.abs(r).toFixed(1); };
const VX = [], WM = [], YM = [];
for (let i = 0; i < 6; i++) { VX.push([]); WM.push([]); for (let k = 0; k < 6; k++) { let v = r1((hash(i * 13 + k * 7 + 1) * 2 - 1) * 0.95); if (v === 0) v = 0.2; VX[i].push(v); let w = r1((hash(i * 31 + k * 11 + 5) * 2 - 1) * 0.95); if (w === 0) w = -0.3; WM[i].push(w); } }
// X[k][j] = VX[j][k] (column j = token j). Y = W·X
for (let i = 0; i < 6; i++) { YM.push([]); for (let j = 0; j < 6; j++) { let s = 0; for (let k = 0; k < 6; k++) s += WM[i][k] * VX[j][k]; YM[i].push(s); } }

function wrapTokens(ctx, toks, fnt, maxW) {
  ctx.font = fnt;
  const lines = [{ toks: [], str: '' }];
  toks.forEach((tk, i) => {
    let cur = lines[lines.length - 1];
    if (tk.startsWith(' ')) {
      let word = tk; for (let j = i + 1; j < toks.length && !toks[j].startsWith(' '); j++) word += toks[j];
      if (cur.str && ctx.measureText(cur.str + word).width > maxW) { cur = { toks: [], str: '' }; lines.push(cur); }
    }
    const shown = cur.str === '' ? tk.trimStart() : tk;
    const lead = shown.length - shown.trimStart().length;
    const x = ctx.measureText(cur.str + shown.slice(0, lead)).width;
    const w = ctx.measureText(shown.trimStart()).width;
    cur.toks.push({ i, x, w, s: shown.trimStart() });
    cur.str += shown;
  });
  lines.forEach(l => { l.w = ctx.measureText(l.str).width; });
  return lines;
}
function chipLayout(ctx, labels, size, maxW, cy, rowPitch, fixedRows) {
  ctx.font = font(size, 500, true);
  const padX = 18, gap = 14, out = [];
  const rows = fixedRows || (() => { const rr = [[]]; let rw = 0; labels.forEach((s, i) => { const w = ctx.measureText(s).width + padX * 2; if (rw && rw + gap + w > maxW) { rr.push([]); rw = 0; } rr[rr.length - 1].push(i); rw += (rw ? gap : 0) + w; }); return rr; })();
  rows.forEach((row, r) => {
    const ws = row.map(i => ctx.measureText(labels[i]).width + padX * 2);
    const tot = ws.reduce((a, b) => a + b, 0) + gap * (row.length - 1);
    let x = CX - tot / 2; const y = cy + (r - (rows.length - 1) / 2) * rowPitch;
    row.forEach((i, k) => { out[i] = { x: x + ws[k] / 2, y, w: ws[k], h: size * 1.7 }; x += ws[k] + gap; });
  });
  return out;
}
function initLayout(ctx) {
  // --- IN: prompt bubble
  const bf = font(46, 600), bl = wrapTokens(ctx, TOK_IN, bf, 1000);
  const bw = Math.max(...bl.map(l => l.w)) + 72, lh = 64, bh = bl.length * lh + 44;
  const bx = WIN.x + WIN.w - 70 - bw, by = 505 - bh / 2;
  L.bubble = { x: bx, y: by, w: bw, h: bh };
  L.inText = [];
  bl.forEach((line, li) => line.toks.forEach(o => { L.inText[o.i] = { x: bx + 36 + o.x, base: by + 22 + 46 + li * lh, w: o.w, s: o.s }; }));
  L.inLabels = TOK_IN.map(s => s.trimStart());
  L.inChips = chipLayout(ctx, L.inLabels, 40, 1480, 548, 124);
  L.inIds = TOK_IN.map((s, i) => String(1000 + Math.floor(hash(i * 7.7 + 3) * 98000)));
  // vectors stage
  L.vecX = i => CX + (i - 2.5) * 230;
  L.vecHeadY = 262; L.vecCardY = 318; L.vecCardH = 520;
  L.vecNumY = k => 392 + k * 66;
  L.more = { x: 1736, y: 262 };
  // matrix stage
  L.mPitch = 76; L.mRow = k => 560 + (k - 2.5) * 64;
  L.mW = j => 360 + (j - 2.5) * 76; L.mX = j => CX + (j - 2.5) * 76; L.mY = j => 1560 + (j - 2.5) * 76;
  // --- OUT: reply
  const of = font(50, 700); ctx.font = of;
  L.outText = []; L.outLabels = []; let n = 0;
  TOK_OUT.forEach((line, li) => {
    let s = '';
    line.forEach(tk => {
      const shown = s === '' ? tk.trimStart() : tk, lead = shown.length - shown.trimStart().length;
      const x = ctx.measureText(s + shown.slice(0, lead)).width, w = ctx.measureText(shown.trimStart()).width;
      L.outText[n] = { x: 392 + x, base: 586 + li * 74, w, s: shown.trimStart() }; L.outLabels[n] = shown.trimStart(); n++; s += shown;
    });
  });
  L.outChips = chipLayout(ctx, L.outLabels, 40, 1600, 548, 124, [[0, 1, 2, 3, 4, 5, 6, 7, 8], [9, 10, 11, 12, 13, 14, 15, 16, 17]]);
  const sil = L.outText[3]; L.silicon = { x: sil.x + sil.w / 2, y: sil.base - 18, w: 120 };
  const uf = font(28, 600), ul = wrapTokens(ctx, TOK_IN, uf, 820);
  const uw = Math.max(...ul.map(l => l.w)) + 48;
  L.userSmall = { x: WIN.x + WIN.w - 70 - uw, y: 312, w: uw, h: ul.length * 40 + 30, lines: ul };
}

function vtile(ctx, x, y, w, h, v, a, hot) {
  if (a <= 0) return;
  alpha(ctx, a, () => {
    rrect(ctx, x - w / 2, y - h / 2, w, h, Math.min(10, h / 4));
    ctx.fillStyle = v >= 0 ? rgba(COL.OR, 0.07 + 0.26 * Math.abs(v)) : rgba(COL.BLUE, 0.07 + 0.24 * Math.abs(v)); ctx.fill();
    if (hot) { ctx.lineWidth = 2.5; ctx.strokeStyle = COL.OR; ctx.stroke(); }
  });
}
function drawChip(ctx, x, y, w, h, label, color, size, chipA, textA, rot = 0, ink) {
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
  if (chipA > 0) {
    alpha(ctx, chipA, () => {
      rrect(ctx, -w / 2, -h / 2, w, h, 14); ctx.fillStyle = rgba(color, 0.16); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = rgba(color, 0.75); ctx.stroke();
    });
  }
  if (textA > 0) alpha(ctx, textA, () => text(ctx, label, 0, size * 0.36, { size, mono: true, w: 500, fill: ink || COL.TXT }));
  ctx.restore();
}
function chatWindow(ctx, a, t, title = 'chat') {
  alpha(ctx, a, () => {
    card(ctx, WIN.x, WIN.y, WIN.w, WIN.h, 22, COL.CARD, COL.BORDER, true);
    ctx.fillStyle = '#1A1A1F'; ctx.beginPath(); ctx.roundRect(WIN.x, WIN.y, WIN.w, 64, [22, 22, 0, 0]); ctx.fill();
    ctx.fillStyle = COL.BORDER; ctx.fillRect(WIN.x, WIN.y + 64, WIN.w, 1.5);
    ['#3A3A44', '#3A3A44', '#3A3A44'].forEach((c, i) => { ctx.beginPath(); ctx.arc(WIN.x + 36 + i * 26, WIN.y + 32, 7.5, 0, 7); ctx.fillStyle = c; ctx.fill(); });
    text(ctx, title, CX, WIN.y + 42, { size: 26, w: 600, fill: COL.SEC });
    // input bar
    const iy = WIN.y + WIN.h - 98;
    rrect(ctx, WIN.x + 50, iy, WIN.w - 100, 66, 33); ctx.fillStyle = '#1F1F25'; ctx.fill(); ctx.strokeStyle = COL.BORDER; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, 'Message', WIN.x + 92, iy + 43, { size: 26, w: 500, fill: '#6A6A74', align: 'left' });
    if (Math.floor(t * 2.2) % 2 === 0) { ctx.fillStyle = COL.OR; ctx.fillRect(WIN.x + 82, iy + 18, 3, 30); }
    ctx.beginPath(); ctx.arc(WIN.x + WIN.w - 86, iy + 33, 22, 0, 7); ctx.fillStyle = COL.OR; ctx.fill();
    ctx.save(); ctx.strokeStyle = COL.BG; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const ax = WIN.x + WIN.w - 86, ay = iy + 33; ctx.beginPath(); ctx.moveTo(ax, ay + 10); ctx.lineTo(ax, ay - 10); ctx.moveTo(ax - 8, ay - 3); ctx.lineTo(ax, ay - 11); ctx.lineTo(ax + 8, ay - 3); ctx.stroke(); ctx.restore();
  });
}
function bracket(ctx, xL, xR, yT, yB, p, a) {
  if (p <= 0) return;
  alpha(ctx, a, () => {
    ctx.save(); ctx.strokeStyle = '#9A9AA4'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const hh = (yB - yT) * p, ym = (yT + yB) / 2;
    for (const [x, d] of [[xL, 1], [xR, -1]]) {
      ctx.beginPath(); ctx.moveTo(x + 14 * d, ym - hh / 2); ctx.lineTo(x, ym - hh / 2); ctx.lineTo(x, ym + hh / 2); ctx.lineTo(x + 14 * d, ym + hh / 2); ctx.stroke();
    }
    ctx.restore();
  });
}
function opSign(ctx, ch, x, y, a) { alpha(ctx, a, () => text(ctx, ch, x, y + 22, { size: 64, w: 700, fill: COL.SEC })); }

const SEQ = {
  id: 'SEQ',
  draw(ctx, t, o = {}) {
    const m = o.m != null ? o.m : S.m, mode = o.mode || S.mode;
    if (mode === 'out') return this.drawOut(ctx, t, m, o);
    // ---------- IN
    const a = clamp(m), b = clamp(m - 1), c = clamp(m - 2);
    // chat window + bubble
    const winA = 1 - sm(0, 0.45, a);
    if (winA > 0) {
      chatWindow(ctx, winA, t);
      const B = L.bubble, fillA = 1 - sm(0, 0.3, a), pin = o.depth ? 1 : eo(prog(t, 0.03, 0.33));
      ctx.save(); ctx.translate(B.x + B.w, B.y + B.h); ctx.scale(lerp(0.92, 1, pin), lerp(0.92, 1, pin)); ctx.translate(-B.x - B.w, -B.y - B.h);
      ctx.globalAlpha *= pin;
      alpha(ctx, fillA * winA, () => {
        rrect(ctx, B.x, B.y, B.w, B.h, 26); ctx.fillStyle = rgba(COL.OR, 0.15); ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = rgba(COL.OR, 0.5 + 0.12 * Math.sin(t * 3)); ctx.stroke();
        text(ctx, 'sent', B.x + B.w - 10, B.y + B.h + 36, { size: 22, w: 600, fill: COL.SEC, align: 'right' });
      });
      ctx.restore();
    }
    // shards when the bubble shatters
    if (a > 0 && a < 0.7) {
      const B = L.bubble;
      for (let k = 0; k < 46; k++) {
        const per = 2 * (B.w + B.h), d = hash(k * 3.3) * per;
        let sx, sy; if (d < B.w) { sx = B.x + d; sy = B.y; } else if (d < B.w + B.h) { sx = B.x + B.w; sy = B.y + d - B.w; } else if (d < 2 * B.w + B.h) { sx = B.x + (d - B.w - B.h); sy = B.y + B.h; } else { sx = B.x; sy = B.y + d - 2 * B.w - B.h; }
        const dx = sx - (B.x + B.w / 2), dy = sy - (B.y + B.h / 2), L0 = Math.hypot(dx, dy) || 1;
        const p = eo(a / 0.7), sp = 120 + 260 * hash(k * 9.1);
        const px = sx + dx / L0 * sp * p, py = sy + dy / L0 * sp * p + 80 * p * p, sz = 6 + 12 * hash(k * 1.7);
        alpha(ctx, (1 - p) * 0.9, () => {
          ctx.save(); ctx.translate(px, py); ctx.rotate(hash(k) * 6 + p * 5 * (hash(k * 2) - 0.5));
          ctx.beginPath(); ctx.moveTo(-sz / 2, -sz / 3); ctx.lineTo(sz / 2, -sz / 2); ctx.lineTo(0, sz / 2); ctx.closePath();
          ctx.fillStyle = rgba(COL.OR, 0.55); ctx.fill(); ctx.restore();
        });
      }
    }
    // tokens
    const N = TOK_IN.length;
    for (let i = 0; i < N; i++) {
      const T0 = L.inText[i], C1 = L.inChips[i], col = TCOL[i % 5];
      const p1 = eio(clamp((a - 0.04 - i * 0.02) / 0.55));
      let x = lerp(T0.x + T0.w / 2, C1.x, p1), y = lerp(T0.base - 16, C1.y, p1);
      const bump = Math.sin(Math.PI * p1);
      y += -70 * bump * (0.4 + hash(i * 5.1)); x += 40 * bump * (hash(i * 2.3) - 0.5);
      let rot = 0.35 * bump * (hash(i * 4.4) - 0.5);
      let w = lerp(T0.w + 8, C1.w, p1), h = lerp(50, C1.h, p1), size = 40, chipA = sm(0.25, 1, p1), textA = 1;
      if (b > 0) {
        if (i < 6) {
          const p2 = eio(clamp((b - i * 0.04) / 0.55));
          x = lerp(x, L.vecX(i), p2); y = lerp(y, L.vecHeadY, p2); size = lerp(40, 34, p2);
          ctx.font = font(34, 500, true); w = lerp(w, ctx.measureText(L.inLabels[i]).width + 30, p2); h = lerp(h, 60, p2);
          if (c > 0) { const p3 = eo(clamp(c / 0.5)); y -= 40 * p3; chipA *= 1 - p3; textA = 1 - p3; }
        } else {
          const p2 = eio(clamp((b - 0.04 - (i - 6) * 0.015) / 0.5));
          x = lerp(x, L.more.x, p2); y = lerp(y, L.more.y, p2); w = lerp(w, 60, p2); chipA *= 1 - p2; textA = 1 - p2; size = lerp(40, 20, p2);
        }
      }
      if (p1 < 1) {
        // crossfade from bubble text (Inter) to chip text (mono)
        const pinT = o.depth ? 1 : eo(prog(t, 0.03, 0.33)), B = L.bubble;
        ctx.save();
        if (pinT < 1) { ctx.translate(B.x + B.w, B.y + B.h); ctx.scale(lerp(0.92, 1, pinT), lerp(0.92, 1, pinT)); ctx.translate(-B.x - B.w, -B.y - B.h); }
        ctx.translate(x, y); ctx.rotate(rot);
        alpha(ctx, pinT * (1 - sm(0.05, 0.3, p1)), () => text(ctx, T0.s, 0, 16, { size: 46, w: 600 }));
        ctx.restore();
        drawChip(ctx, x, y, w, h, L.inLabels[i], col, size, chipA, sm(0.12, 0.35, p1), rot);
      } else drawChip(ctx, x, y, w, h, L.inLabels[i], col, size, chipA, textA, 0);
      // token ids
      const idA = sm(0.75, 1, a) * (1 - sm(0, 0.3, b));
      if (idA > 0) alpha(ctx, idA, () => text(ctx, L.inIds[i], C1.x, C1.y + 60, { size: 22, mono: true, w: 500, fill: COL.SEC }));
    }
    if (b > 0) {
      const mA = sm(0.45, 0.8, b) * (1 - sm(0, 0.4, c));
      drawChip(ctx, L.more.x, L.more.y, 116, 60, '+14', COL.DIM, 30, mA, mA);
    }
    // vector columns
    if (b > 0) {
      for (let i = 0; i < 6; i++) {
        const g = eo(clamp((b - 0.25 - i * 0.05) / 0.45)), cardA = 1 - sm(0, 0.4, c), x = L.vecX(i), col = TCOL[i % 5];
        if (g > 0 && cardA > 0) alpha(ctx, cardA, () => {
          rrect(ctx, x - 92, L.vecCardY, 184, L.vecCardH * g, 16); ctx.fillStyle = COL.CARD; ctx.fill();
          ctx.lineWidth = 1.5; ctx.strokeStyle = rgba(col, 0.45); ctx.stroke();
          if (g > 0.95) { ctx.fillStyle = COL.SEC; drawSym(ctx, '⋮', x - 12, L.vecCardY + 500, 44, 24, 700); }
        });
        for (let k = 0; k < 6; k++) {
          const na = sm(0, 1, clamp((b - 0.35 - i * 0.05 - k * 0.04) / 0.25));
          if (na <= 0) continue;
          const p3 = eio(clamp((c - i * 0.025 - k * 0.012) / 0.6));
          const nx = lerp(x, L.mX(i), p3), ny = lerp(L.vecNumY(k), L.mRow(k) + 9, p3), size = lerp(34, 24, p3);
          const v = VX[i][k];
          // live shimmer: one cell glows at a time
          const hot = c < 0.01 && Math.floor(t * 7 + i * 1.7) % 6 === k ? 1 : 0;
          vtile(ctx, nx, ny - size * 0.36, lerp(132, 68, p3), lerp(54, 48, p3), v, na, hot);
          alpha(ctx, na, () => text(ctx, fmt1(v), nx, ny, { size, mono: true, w: 500, fill: COL.TXT }));
        }
      }
    }
    // matrix maths
    if (c > 0) this.drawMatrix(ctx, t, c, o);
  },
  drawMatrix(ctx, t, c, o, keepX = false) {
    const wa = sm(0.3, 0.8, c), slide = -140 * (1 - eo(clamp((c - 0.3) / 0.5)));
    const yT = L.mRow(0) - 36, yB = L.mRow(5) + 30;
    const n = c >= 1 ? (o.sweep != null ? o.sweep : S.sweep) : 0;
    const cur = Math.floor(n), active = n > 0 && n < 36;
    // highlight bands
    if (active) {
      const i = Math.floor(cur / 6), j = cur % 6;
      ctx.save(); ctx.strokeStyle = rgba(COL.AMB, 0.95); ctx.lineWidth = 3; glowOn(ctx, COL.AMB, 12);
      rrect(ctx, L.mW(0) - 40, L.mRow(i) - 30, 76 * 5 + 80, 60, 12); ctx.stroke();
      rrect(ctx, L.mX(j) - 40, L.mRow(0) - 30, 80, 64 * 5 + 60, 12); ctx.stroke(); ctx.restore();
    } else if (n >= 36) {
      const q = Math.floor(t * 5) % 36, i = Math.floor(q / 6), j = q % 6;
      ctx.save(); ctx.strokeStyle = rgba(COL.AMB, 0.45); ctx.lineWidth = 2;
      rrect(ctx, L.mW(0) - 40, L.mRow(i) - 30, 76 * 5 + 80, 60, 12); ctx.stroke();
      rrect(ctx, L.mX(j) - 40, L.mRow(0) - 30, 80, 64 * 5 + 60, 12); ctx.stroke();
      rrect(ctx, L.mY(j) - 38, L.mRow(i) - 28, 76, 56, 12); ctx.stroke(); ctx.restore();
    }
    // W
    alpha(ctx, wa, () => {
      ctx.save(); ctx.translate(slide, 0);
      for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) { vtile(ctx, L.mW(k), L.mRow(i), 68, 48, WM[i][k] * 0.6, 1); text(ctx, fmt1(WM[i][k]), L.mW(k), L.mRow(i) + 9, { size: 24, mono: true, w: 500, fill: '#C9C9D0' }); }
      bracket(ctx, L.mW(0) - 48, L.mW(5) + 48, yT, yB, 1, 1);
      ctx.restore();
    });
    bracket(ctx, L.mX(0) - 48, L.mX(5) + 48, yT, yB, sm(0.4, 0.9, c), 1);
    bracket(ctx, L.mY(0) - 48, L.mY(5) + 48, yT, yB, sm(0.5, 1, c), 1);
    opSign(ctx, '×', 660, CY + 8, sm(0.5, 0.9, c));
    opSign(ctx, '=', 1260, CY + 8, sm(0.55, 0.95, c));
    if (keepX) for (let j = 0; j < 6; j++) for (let k = 0; k < 6; k++) { vtile(ctx, L.mX(j), L.mRow(k), 68, 48, VX[j][k], 1); text(ctx, fmt1(VX[j][k]), L.mX(j), L.mRow(k) + 9, { size: 24, mono: true, w: 500, fill: COL.TXT }); }
    // Y cells
    const ya = sm(0.6, 1, c);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const idx = i * 6 + j, done = n > idx, pop = done ? eo((n - idx) / 2.5) : 0;
      if (!done) {
        alpha(ctx, ya * 0.6, () => { ctx.save(); ctx.setLineDash([5, 6]); ctx.strokeStyle = '#3A3A44'; ctx.lineWidth = 1.5; rrect(ctx, L.mY(j) - 34, L.mRow(i) - 24, 68, 48, 10); ctx.stroke(); ctx.restore(); });
      } else {
        const hot = idx === cur && active;
        ctx.save(); ctx.translate(L.mY(j), L.mRow(i)); ctx.scale(lerp(1.35, 1, pop), lerp(1.35, 1, pop));
        vtile(ctx, 0, 0, 68, 48, YM[i][j] / 2.2, 1, hot);
        text(ctx, fmt1(YM[i][j]), 0, 9, { size: 24, mono: true, w: 700, fill: hot || pop < 0.6 ? COL.OR : COL.TXT });
        ctx.restore();
      }
    }
    const la = sm(0.7, 1, c) * (S.text ? 1 : 0);
    if (la > 0) alpha(ctx, la, () => {
      text(ctx, 'W', L.mW(2.5) + slide, yB + 74, { size: 38, mono: true, w: 700, fill: COL.SEC });
      text(ctx, 'X', L.mX(2.5), yB + 74, { size: 38, mono: true, w: 700, fill: COL.SEC });
      text(ctx, 'Y', L.mY(2.5), yB + 74, { size: 38, mono: true, w: 700, fill: COL.SEC });
    });
  },
  drawOut(ctx, t, m, o) {
    const d = clamp((3 - m) / 2), e = clamp(1 - m); // d: matrix→tokens, e: tokens→chat
    if (d < 1) {
      ctx.save();
      const p = eio(d), s = lerp(1, 0.86, p);
      ctx.translate(CX, CY); ctx.scale(s, s); ctx.translate(-CX, -CY);
      alpha(ctx, 1 - sm(0, 0.55, d), () => this.drawMatrix(ctx, t, 1, { sweep: 36 }, true));
      ctx.restore();
    }
    const winA = sm(0, 0.5, e);
    if (winA > 0) {
      chatWindow(ctx, winA, t);
      const U = L.userSmall, ua = sm(0.25, 0.8, e);
      alpha(ctx, ua * winA, () => {
        rrect(ctx, U.x, U.y, U.w, U.h, 20); ctx.fillStyle = rgba(COL.OR, 0.13); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = rgba(COL.OR, 0.4); ctx.stroke();
        U.lines.forEach((ln, li) => text(ctx, ln.str, U.x + 24, U.y + 44 + li * 40, { size: 28, w: 600, fill: '#D8D8DE', align: 'left' }));
        ctx.beginPath(); ctx.arc(WIN.x + 92, 560, 20, 0, 7); ctx.fillStyle = COL.OR; ctx.fill();
        ctx.beginPath(); ctx.arc(WIN.x + 92, 560, 8, 0, 7); ctx.fillStyle = COL.BG; ctx.fill();
      });
    }
    // tokens
    const N = 18;
    for (let k = 0; k < N; k++) {
      const C1 = L.outChips[k], T0 = L.outText[k], col = TCOL[k % 5];
      const yi = k % 6, yj = Math.floor(k / 3) % 6;
      const p1 = eio(clamp((d - 0.15 - k * 0.018) / 0.55));
      if (p1 <= 0) continue;
      let x = lerp(L.mY(yj) * lerp(1, 0.86, eio(d)) + CX * (1 - lerp(1, 0.86, eio(d))), C1.x, p1);
      let y = lerp(L.mRow(yi), C1.y, p1);
      const bump = Math.sin(Math.PI * p1); y -= 50 * bump * hash(k * 3.1);
      let w = lerp(60, C1.w, p1), h = lerp(38, C1.h, p1), chipA = sm(0, 0.5, p1), textA = sm(0.3, 0.8, p1);
      const p2 = eio(clamp((e - k * 0.02) / 0.6));
      if (p2 > 0) {
        x = lerp(x, T0.x + T0.w / 2, p2); y = lerp(y, T0.base - 18, p2); w = lerp(w, T0.w + 8, p2); h = lerp(h, 56, p2);
        y -= 40 * Math.sin(Math.PI * p2) * (0.3 + hash(k * 6.6));
        chipA *= 1 - sm(0.4, 1, p2);
        drawChip(ctx, x, y, w, h, L.outLabels[k], col, 40, chipA, textA * (1 - sm(0.2, 0.7, p2)));
        // reply text (Inter 700) fades in
        const isSil = k === 3;
        const fadeSil = isSil ? 1 - sm(0, 0.22, o.skip === 'silicon' ? (o.zf || 0) : 0) : 1;
        alpha(ctx, sm(0.2, 0.7, p2) * fadeSil, () => text(ctx, T0.s, x, y + 18, { size: 50, w: 700, fill: isSil && S.siliconA > 0 ? COL.OR : COL.TXT }));
      } else drawChip(ctx, x, y, w, h, L.outLabels[k], col, 40, chipA, textA);
    }
    if (e >= 1) {
      // cursor + skeleton of the next lines (the reply is still streaming)
      const last = L.outText[17];
      if (Math.floor(t * 2.4) % 2 === 0) { ctx.fillStyle = COL.OR; ctx.fillRect(last.x + last.w + 10, last.base - 38, 22, 44); }
      [[0, 0.62], [1, 0.48]].forEach(([r, wf], i) => {
        const yy = 690 + r * 46, sh = 0.5 + 0.5 * Math.sin(t * 4 - i);
        rrect(ctx, 392, yy, 1100 * wf, 20, 10); ctx.fillStyle = rgba('#3A3A44', 0.55 + 0.25 * sh); ctx.fill();
      });
    }
    // "silicon" portal → GPU die lives inside the word
    if (S.siliconA > 0) {
      const P = L.silicon, ph = P.w * 9 / 16;
      alpha(ctx, S.siliconA * (1 - (o.zf || 0)), () => { rrect(ctx, P.x - 98, P.y - 34, 196, 70, 12); ctx.strokeStyle = rgba(COL.OR, 0.9); ctx.lineWidth = 2.5; glowOn(ctx, COL.OR, 14); ctx.stroke(); glowOff(ctx); });
    }
  },
  portal(key) { if (key === 'silicon') return L.silicon; },
  kids(key) { return { scene: DIE, opts: {}, a: 0 }; }
};

// =============================================================== DIE: GPU package, die, 4,096 cores
const DIE_X = 640, DIE_Y = 250, DIE_S = 640, BLK = 78, CP = 8.5;
const coreXY = (bx, by, cx, cy) => [DIE_X + 8 + bx * BLK + 3.25 + cx * CP + 3, DIE_Y + 8 + by * BLK + 3.25 + cy * CP + 3];
const TGT = { bx: 5, by: 4, cx: 3, cy: 4 };
const DIE_P = {};
(() => { const [x, y] = coreXY(TGT.bx, TGT.by, TGT.cx, TGT.cy); DIE_P.core = { x, y, w: 15 }; DIE_P.tile = { x: 780, y: 372, w: 120 }; })();
const DIE = {
  id: 'DIE',
  draw(ctx, t, o = {}) {
    // package substrate
    card(ctx, 410, 200, 1100, 740, 28, '#141418', COL.BORDER, true);
    ctx.save(); ctx.strokeStyle = '#22222A'; ctx.lineWidth = 2; rrect(ctx, 428, 218, 1064, 704, 20); ctx.stroke(); ctx.restore();
    // HBM stacks + traces with data
    const hbm = [[450, 290], [450, 640], [1320, 290], [1320, 640]];
    hbm.forEach(([x, y], k) => {
      rrect(ctx, x, y, 150, 210, 12); ctx.fillStyle = 'rgba(77,163,255,0.10)'; ctx.fill(); ctx.strokeStyle = rgba(COL.BLUE, 0.6); ctx.lineWidth = 2; ctx.stroke();
      for (let l = 0; l < 4; l++) { ctx.fillStyle = rgba(COL.BLUE, 0.22); ctx.fillRect(x + 16, y + 22 + l * 46, 118, 30); }
      for (let r = 0; r < 4; r++) {
        const yy = y + 37 + r * 46, x0 = k < 2 ? x + 150 : DIE_X + DIE_S, x1 = k < 2 ? DIE_X : x;
        ctx.strokeStyle = '#2C2C35'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x1, yy); ctx.stroke();
        const f = frac(t * 1.3 + r * 0.27 + k * 0.4), px = k < 2 ? lerp(x0, x1, f) : lerp(x0, x1, 1 - f);
        ctx.fillStyle = rgba(COL.BLUE, Math.min(1, f * 6, (1 - f) * 6)); ctx.fillRect(px - 6, yy - 3, 12, 6);
      }
    });
    // die
    rrect(ctx, DIE_X, DIE_Y, DIE_S, DIE_S, 10); ctx.fillStyle = '#1A1A20'; ctx.fill(); ctx.strokeStyle = '#3A3A44'; ctx.lineWidth = 2; ctx.stroke();
    // cores: activity wave + random twinkle
    const tw = Math.floor(t * 9);
    for (let by = 0; by < 8; by++) for (let bx = 0; bx < 8; bx++) {
      const X0 = DIE_X + 8 + bx * BLK, Y0 = DIE_Y + 8 + by * BLK;
      ctx.fillStyle = '#1F1F26'; ctx.fillRect(X0, Y0, 72, 72);
      for (let cy = 0; cy < 8; cy++) for (let cx = 0; cx < 8; cx++) {
        const id = ((by * 8 + bx) * 64) + cy * 8 + cx;
        const gx = bx * 8 + cx, gy = by * 8 + cy;
        const wave = Math.exp(-Math.pow(((gx + gy) - frac(t * 0.45) * 160 + 20) / 7, 2));
        const r = hash(id * 1.37 + tw * 0.71 + Math.floor(hash(id) * 5));
        let c = '#2B2B33';
        if (r > 0.86 || wave > 0.5) c = (hash(id * 3.1) > 0.25) ? mixHex('#2B2B33', COL.OR, 0.55 + 0.45 * Math.max(wave, r > .86 ? .6 : 0)) : mixHex('#2B2B33', COL.GREEN, 0.7);
        ctx.fillStyle = c;
        ctx.fillRect(X0 + 3.25 + cx * CP, Y0 + 3.25 + cy * CP, 6, 6);
      }
    }
    // matrix tile (the matmul is running on this patch of cores)
    const P = DIE_P.tile, ph = P.w * 9 / 16;
    ctx.fillStyle = '#121216'; rrect(ctx, P.x - P.w / 2 - 4, P.y - ph / 2 - 4, P.w + 8, ph + 8, 6); ctx.fill();
    ctx.strokeStyle = rgba(COL.OR, 0.85); ctx.lineWidth = 2; glowOn(ctx, COL.OR, 10); ctx.stroke(); glowOff(ctx);
    if (o.skip !== 'tile') drawChildIn(ctx, P, SEQ, t, Object.assign({}, o, { childOpts: { m: 3, mode: 'in' } }));
    // target core
    const Q = DIE_P.core;
    const kid = S.coreChild === 'BITS' ? BITS : MAC;
    ctx.fillStyle = mixHex('#2B2B33', COL.OR, 0.9); ctx.fillRect(Q.x - 3, Q.y - 3, 6, 6);
    if (o.skip !== 'core') drawChildIn(ctx, Q, kid, t, o);
    cueRect(ctx, Q, 'core', t);
    cueRect(ctx, P, 'tile', t);
    // bumps around edge
    ctx.fillStyle = '#26262E';
    for (let k = 0; k < 26; k++) { ctx.beginPath(); ctx.arc(445 + k * 40.6, 230, 4, 0, 7); ctx.arc(445 + k * 40.6, 910, 4, 0, 7); ctx.fill(); }
  },
  portal(key) { return DIE_P[key]; },
  kids(key) { return key === 'tile' ? { scene: SEQ, opts: { m: 3, mode: 'in' }, a: 1 } : { scene: S.coreChild === 'BITS' ? BITS : MAC, opts: {}, a: 1 }; }
};

// =============================================================== MAC: one core = multiply-accumulate
const MAC_P = { add: { x: 1180, y: 495, w: 240 } };
function wire(ctx, pts, on, t, speed = 1, col = COL.OR) {
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = '#3A3A44'; ctx.lineWidth = 5; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
  if (on > 0) { ctx.strokeStyle = rgba(col, 0.75 * on); ctx.lineWidth = 5; glowOn(ctx, col, 12); ctx.stroke(); glowOff(ctx); }
  ctx.restore();
}
function polyPoint(pts, f) {
  let tot = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); tot += l; }
  let d = f * tot; for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const u = d / seg[i]; return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]; } d -= seg[i]; }
  return pts[pts.length - 1];
}
function pulse(ctx, pts, f, col = COL.OR, r = 9) {
  if (f < 0 || f > 1) return; const [x, y] = polyPoint(pts, f);
  ctx.save(); ctx.fillStyle = col; glowOn(ctx, col, 18); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
}
function regBox(ctx, x, y, w, h, label, val, hot) {
  rrect(ctx, x, y, w, h, 14); ctx.fillStyle = '#1C1C22'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = hot > 0 ? mixHex('#4A4A55', COL.OR, hot) : '#4A4A55'; ctx.stroke();
  if (S.text) text(ctx, label, x + 16, y + 30, { size: 22, mono: true, w: 700, fill: COL.SEC, align: 'left' });
  text(ctx, val, x + w / 2, y + h / 2 + 22, { size: 42, mono: true, w: 700, fill: hot > 0.3 ? COL.OR : COL.TXT });
}
const MAC_SEQ = [[0.4, -0.7], [0.9, 0.3], [-0.6, -0.8], [0.7, 0.5], [-0.3, 0.9], [0.8, -0.2]];
const MAC = {
  id: 'MAC',
  draw(ctx, t, o = {}) {
    card(ctx, 260, 190, 1400, 700, 26, COL.CARD, COL.BORDER, true);
    ctx.save(); ctx.strokeStyle = '#24242B'; ctx.lineWidth = 2; rrect(ctx, 282, 212, 1356, 656, 18); ctx.stroke(); ctx.restore();
    if (S.text) text(ctx, 'core', 312, 258, { size: 26, mono: true, w: 700, fill: COL.SEC, align: 'left' });
    const per = 0.95, cyc = Math.floor(t / per), ph = frac(t / per);
    const [av, bv] = MAC_SEQ[cyc % MAC_SEQ.length];
    let acc = 1.2; for (let k = 0; k < cyc; k++) acc += MAC_SEQ[k % MAC_SEQ.length][0] * MAC_SEQ[k % MAC_SEQ.length][1];
    const accShown = ph > 0.78 ? acc + av * bv : acc;
    const wA = [[530, 350], [600, 350], [600, 470], [680, 470]], wB = [[530, 640], [600, 640], [600, 520], [680, 520]];
    const wM = [[920, 495], [1060, 495]], wO = [[1300, 495], [1410, 495]], wF = [[1510, 545], [1510, 650], [1000, 650], [1000, 520], [1060, 520]];
    const f1 = ph / 0.3, f2 = (ph - 0.3) / 0.25, f3 = (ph - 0.6) / 0.18, f4 = (ph - 0.05) / 0.4;
    wire(ctx, wA, f1 > 0 && f1 < 1.2 ? 0.6 : 0, t); wire(ctx, wB, f1 > 0 && f1 < 1.2 ? 0.6 : 0, t);
    wire(ctx, wM, f2 > 0 && f2 < 1.2 ? 0.6 : 0, t); wire(ctx, wO, f3 > 0 && f3 < 1.2 ? 0.6 : 0, t); wire(ctx, wF, 0.25, t, 1, COL.BLUE);
    regBox(ctx, 330, 300, 200, 100, 'a', fmt1(av), f1 < 0.3 ? 1 - f1 / 0.3 : 0);
    regBox(ctx, 330, 590, 200, 100, 'b', fmt1(bv), f1 < 0.3 ? 1 - f1 / 0.3 : 0);
    regBox(ctx, 1410, 445, 200, 100, 'acc', (accShown < 0 ? '−' : '') + Math.abs(accShown).toFixed(2), ph > 0.78 ? 1 - (ph - 0.78) / 0.22 : 0);
    // multiplier + adder blocks
    const blk = (cx, cy, sym, hot, fadeSym) => {
      rrect(ctx, cx - 120, cy - 67.5, 240, 135, 18); ctx.fillStyle = '#1E1E25'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = hot > 0 ? mixHex('#5A5A66', COL.OR, hot) : '#5A5A66'; ctx.stroke();
      alpha(ctx, fadeSym, () => text(ctx, sym, cx, cy + 32, { size: 96, w: 700, fill: hot > 0.4 ? COL.OR : COL.TXT }));
    };
    const blk2 = (cx, cy, sym, hot, a) => alpha(ctx, a, () => text(ctx, sym, cx, cy + 32, { size: 96, w: 700, fill: hot > 0.4 ? COL.OR : COL.TXT }));
    blk(800, 495, '×', f2 > -0.2 && f2 < 0.3 ? 1 : 0, 1);
    const addHot = f3 > -0.3 && f3 < 0.3 ? 1 : 0;
    const zf = o.skip === 'add' ? (o.zf || 0) : 0;
    rrect(ctx, 1060, 427.5, 240, 135, 18); ctx.fillStyle = '#1E1E25'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = addHot ? COL.OR : '#5A5A66'; ctx.stroke();
    if (o.skip !== 'add') alpha(ctx, 0.4, () => drawChildIn(ctx, MAC_P.add, GATES, t, o));
    ctx.save(); glowOn(ctx, '#000', 18); blk2(1180, 495, '+', addHot, 1 - sm(0, 0.3, zf)); ctx.restore();
    if (S.text) text(ctx, '1 of thousands of cores · multiply-accumulate', 312, 840, { size: 24, mono: true, w: 500, fill: '#7A7A84', align: 'left' });
    cueRect(ctx, MAC_P.add, 'add', t);
    pulse(ctx, wA, f1); pulse(ctx, wB, f1); pulse(ctx, wM, f2); pulse(ctx, wO, f3); pulse(ctx, wF, f4, COL.BLUE, 7);
    if (S.text) {
      text(ctx, 'multiply', 800, 610, { size: 26, w: 600, fill: COL.SEC });
      text(ctx, 'add', 1180, 610, { size: 26, w: 600, fill: COL.SEC });
      text(ctx, 'accumulate', 1510, 610, { size: 26, w: 600, fill: COL.SEC });
    }
  },
  portal(key) { return MAC_P[key]; },
  kids(key) { return { scene: GATES, opts: {}, a: 0.4 }; }
};

// =============================================================== GATES: a 1-bit full adder
const GATES_P = { and1: { x: 720, y: 600, w: 240 } };
function gatePath(ctx, type, cx, cy) {
  const x0 = cx - 95, y0 = cy - 62, y1 = cy + 62;
  ctx.beginPath();
  if (type === 'AND') { ctx.moveTo(x0, y0); ctx.lineTo(cx - 5, y0); ctx.arc(cx - 5, cy, 62, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x0, y1); ctx.closePath(); }
  else { // OR / XOR body
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx + 15, y0, cx + 68, cy); ctx.quadraticCurveTo(cx + 15, y1, x0, y1); ctx.quadraticCurveTo(x0 + 34, cy, x0, y0); ctx.closePath();
  }
}
function drawGate(ctx, type, cx, cy, out, label) {
  ctx.save();
  gatePath(ctx, type, cx, cy); ctx.fillStyle = out ? '#2A1E1A' : '#1C1C22'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = out ? COL.OR : '#8A8A94'; if (out) glowOn(ctx, COL.OR, 14); ctx.stroke(); glowOff(ctx);
  if (type === 'XOR') { ctx.beginPath(); ctx.moveTo(cx - 113, cy - 62); ctx.quadraticCurveTo(cx - 79, cy, cx - 113, cy + 62); ctx.stroke(); }
  if (S.text && label) text(ctx, label, cx - 22, cy + 10, { size: 26, mono: true, w: 700, fill: out ? COL.OR : COL.SEC });
  ctx.restore();
}
const ADD_SEQ = [[1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1], [1, 0, 0], [0, 1, 0]];
const GATES = {
  id: 'GATES',
  draw(ctx, t, o = {}) {
    const per = 0.7, cyc = Math.floor(t / per), ph = frac(t / per);
    const cur = ADD_SEQ[cyc % ADD_SEQ.length], prv = ADD_SEQ[(cyc + ADD_SEQ.length - 1) % ADD_SEQ.length];
    const sig = (bits) => { const [A, B, Ci] = bits, x1 = A ^ B, s = x1 ^ Ci, a1 = A & B, a2 = x1 & Ci, co = a1 | a2; return { A, B, Ci, x1, s, a1, a2, co }; };
    const nw = sig(cur), od = sig(prv);
    const stage = { A: 0, B: 0, Ci: 0, x1: 1, a1: 1, s: 2, a2: 2, co: 3 };
    const val = k => (ph > 0.1 + stage[k] * 0.12 ? nw[k] : od[k]);
    const W_ = (pts, k) => wire(ctx, pts, val(k) ? 1 : 0, t);
    // wires
    W_([[330, 340], [620, 340]], 'A'); W_([[450, 340], [450, 570], [620, 570]], 'A');
    W_([[330, 440], [620, 440]], 'B'); W_([[520, 440], [520, 630], [620, 630]], 'B');
    W_([[330, 800], [960, 800], [960, 470], [1060, 470]], 'Ci'); W_([[960, 730], [1060, 730]], 'Ci');
    W_([[800, 390], [900, 390], [900, 410], [1060, 410]], 'x1'); W_([[900, 410], [900, 670], [1060, 670]], 'x1');
    W_([[1240, 440], [1600, 440]], 's');
    W_([[790, 600], [1300, 600], [1300, 640], [1380, 640]], 'a1');
    W_([[1230, 700], [1380, 700]], 'a2');
    W_([[1520, 670], [1600, 670]], 'co');
    drawGate(ctx, 'XOR', 720, 390, val('x1'), 'XOR');
    drawGate(ctx, 'AND', 720, 600, val('a1'), 'AND');
    drawGate(ctx, 'XOR', 1160, 440, val('s'), 'XOR');
    drawGate(ctx, 'AND', 1160, 700, val('a2'), 'AND');
    drawGate(ctx, 'OR', 1450, 670, val('co'), 'OR');
    cueRect(ctx, GATES_P.and1, 'and1', t);
    // pins
    const pin = (x, y, lab, v, right) => {
      rrect(ctx, x - 34, y - 34, 68, 68, 12); ctx.fillStyle = v ? 'rgba(217,119,87,0.22)' : '#1C1C22'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = v ? COL.OR : '#4A4A55'; ctx.stroke();
      text(ctx, String(v), x, y + 15, { size: 42, mono: true, w: 700, fill: v ? COL.OR : COL.SEC });
      if (S.text) text(ctx, lab, right ? x + 54 : x - 54, y + 11, { size: 30, mono: true, w: 700, fill: COL.SEC, align: right ? 'left' : 'right' });
    };
    pin(300, 340, 'A', val('A')); pin(300, 440, 'B', val('B')); pin(300, 800, 'Cin', val('Ci'));
    pin(1634, 440, 'Sum', val('s'), true); pin(1634, 670, 'Cout', val('co'), true);
  },
  portal(key) { return GATES_P[key]; },
  kids(key) { return { scene: TRANS, opts: {}, a: 0 }; }
};

// =============================================================== TRANS: MOSFET cross-section
const TRANS_P = { chan: { x: 960, y: 582, w: 120 } };
const TRANS = {
  id: 'TRANS',
  draw(ctx, t, o = {}) {
    const on = S.gateOn;
    // substrate
    rrect(ctx, 300, 560, 1320, 340, 22); ctx.fillStyle = '#17171D'; ctx.fill(); ctx.strokeStyle = COL.BORDER; ctx.lineWidth = 2; ctx.stroke();
    // lattice dots texture
    ctx.fillStyle = '#25252D'; for (let i = 0; i < 26; i++) for (let j = 0; j < 6; j++) { ctx.beginPath(); ctx.arc(340 + i * 50 + (j % 2) * 25, 620 + j * 46, 3.2, 0, 7); ctx.fill(); }
    if (S.text) text(ctx, 'p-type silicon', 340, 876, { size: 26, mono: true, w: 500, fill: COL.SEC, align: 'left' });
    // n+ wells
    const well = (x0, x1) => { ctx.beginPath(); ctx.moveTo(x0, 560); ctx.lineTo(x0, 660); ctx.quadraticCurveTo(x0, 712, x0 + 52, 712); ctx.lineTo(x1 - 52, 712); ctx.quadraticCurveTo(x1, 712, x1, 660); ctx.lineTo(x1, 560); ctx.closePath(); ctx.fillStyle = 'rgba(77,163,255,0.16)'; ctx.fill(); ctx.strokeStyle = rgba(COL.BLUE, 0.7); ctx.lineWidth = 2.5; ctx.stroke(); };
    well(380, 720); well(1200, 1540);
    if (S.text) { text(ctx, 'n+', 470, 690, { size: 30, mono: true, w: 700, fill: COL.BLUE }); text(ctx, 'n+', 1450, 690, { size: 30, mono: true, w: 700, fill: COL.BLUE }); }
    // channel inversion layer
    if (on > 0) {
      const g = ctx.createLinearGradient(0, 562, 0, 610); g.addColorStop(0, rgba(COL.OR, 0.55 * on)); g.addColorStop(1, rgba(COL.OR, 0));
      ctx.fillStyle = g; ctx.fillRect(700, 562, 520, 48);
    }
    // electrons in wells and channel
    for (let k = 0; k < 70; k++) {
      const lane = hash(k * 2.7), sp = 0.35 + 0.4 * hash(k * 5.3);
      let x, y, a;
      if (k < 40) { const f = frac(t * sp * 0.6 + hash(k)); x = lerp(600, 1320, f); y = 572 + lane * 22; a = on * Math.min(1, f * 10, (1 - f) * 10); }
      else { const left = k % 2; x = (left ? 400 : 1220) + hash(k * 3.3) * 300 + Math.sin(t * 2 + k) * 8; y = 590 + hash(k * 7.7) * 100; a = 0.8; }
      if (a <= 0.02) continue;
      ctx.fillStyle = rgba(COL.OR, a); ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill();
    }
    if (o.skip !== 'chan') drawChildIn(ctx, TRANS_P.chan, ELEC, t, o);
    // oxide + gate
    ctx.fillStyle = '#6A6A74'; ctx.fillRect(700, 540, 520, 20);
    rrect(ctx, 700, 420, 520, 120, [14, 14, 0, 0]); ctx.fillStyle = mixHex('#2A2A32', '#4A2C22', on); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = on > 0 ? mixHex('#5A5A66', COL.OR, on) : '#5A5A66'; if (on > 0) glowOn(ctx, COL.OR, 22 * on); ctx.stroke(); glowOff(ctx);
    // metal contacts + leads
    ctx.fillStyle = '#4A4A55'; ctx.fillRect(500, 500, 100, 60); ctx.fillRect(1320, 500, 100, 60);
    ctx.strokeStyle = '#4A4A55'; ctx.lineWidth = 6;
    [[550, 500], [960, 420], [1370, 500]].forEach(([x, y], i) => { ctx.strokeStyle = i === 1 && on > 0 ? mixHex('#4A4A55', COL.OR, on) : '#4A4A55'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, 330); ctx.stroke(); ctx.beginPath(); ctx.arc(x, 322, 10, 0, 7); ctx.fillStyle = ctx.strokeStyle; ctx.fill(); });
    if (S.text) {
      text(ctx, 'source', 550, 290, { size: 34, w: 600, fill: COL.SEC });
      text(ctx, 'drain', 1370, 290, { size: 34, w: 600, fill: COL.SEC });
      text(ctx, 'gate', 960, 290, { size: 34, w: 600, fill: on > 0.5 ? COL.TXT : COL.SEC });
      alpha(ctx, sm(0.3, 1, on), () => text(ctx, '+0.7 V', 1040, 392, { size: 30, mono: true, w: 700, fill: COL.OR, align: 'left' }));
    }
    cueRect(ctx, TRANS_P.chan, 'chan', t);
  },
  portal(key) { return TRANS_P[key]; },
  kids(key) { return { scene: ELEC, opts: {}, a: 1 }; }
};

// =============================================================== ELEC: electrons streaming through the channel
const ELEC = {
  id: 'ELEC',
  draw(ctx, t, o = {}) {
    // silicon lattice (fades in as we get close)
    ctx.save();
    const la = sm(0.1, 0.35, curScale(ctx));
    if (la > 0) alpha(ctx, la, () => { for (let j = 0; j < 9; j++) for (let i = 0; i < 17; i++) {
      const x = 60 + i * 120 + (j % 2) * 60, y = 60 + j * 120;
      ctx.strokeStyle = '#22222A'; ctx.lineWidth = 3;
      if (i < 16) { ctx.beginPath(); ctx.moveTo(x + 16, y); ctx.lineTo(x + 104, y); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fillStyle = '#1B1B22'; ctx.fill(); ctx.strokeStyle = '#2C2C35'; ctx.lineWidth = 2; ctx.stroke();
    } });
    // channel band glow
    const g = ctx.createLinearGradient(0, 300, 0, 780);
    g.addColorStop(0, 'rgba(217,119,87,0)'); g.addColorStop(0.5, 'rgba(217,119,87,0.13)'); g.addColorStop(1, 'rgba(217,119,87,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 300, W, 480);
    // electrons
    const N = 48;
    for (let k = 0; k < N; k++) {
      const sp = 300 + 330 * hash(k * 4.1), r = 15 + 10 * hash(k * 8.3);
      const x = ((hash(k * 1.9) * 2400 + t * sp) % 2400) - 240;
      const y = 340 + hash(k * 6.7) * 400 + Math.sin(t * 2.4 + k * 1.3) * 14;
      // trail
      const tl = sp * 0.22;
      const tg = ctx.createLinearGradient(x - tl, 0, x, 0); tg.addColorStop(0, 'rgba(217,119,87,0)'); tg.addColorStop(1, 'rgba(217,119,87,0.35)');
      ctx.fillStyle = tg; ctx.beginPath(); ctx.roundRect(x - tl, y - r * 0.45, tl, r * 0.9, r * 0.45); ctx.fill();
      // glow body
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r * 2.8);
      rg.addColorStop(0, 'rgba(255,226,210,1)'); rg.addColorStop(0.22, 'rgba(240,150,110,0.95)'); rg.addColorStop(0.36, 'rgba(217,119,87,0.55)'); rg.addColorStop(1, 'rgba(217,119,87,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r * 2.8, 0, 7); ctx.fill();
      if (r > 19) { ctx.strokeStyle = 'rgba(40,20,14,0.85)'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(x - r * 0.38, y); ctx.lineTo(x + r * 0.38, y); ctx.stroke(); }
    }
    ctx.restore();
  }
};

// =============================================================== BITS: 0s and 1s flipping inside a core
const BITS = {
  id: 'BITS',
  draw(ctx, t, o = {}) {
    card(ctx, 200, 200, 1520, 700, 26, COL.CARD, COL.BORDER, true);
    if (S.text) text(ctx, 'core · registers', 240, 256, { size: 26, mono: true, w: 700, fill: COL.SEC, align: 'left' });
    const cols = 20, rows = 8, px = 70, py = 72, x0 = CX - (cols - 1) * px / 2, y0 = 330;
    const regRow = 3;
    rrect(ctx, x0 - 46, y0 + regRow * py - 50, (cols - 1) * px + 92, 74, 14); ctx.strokeStyle = rgba(COL.OR, 0.6); ctx.lineWidth = 2; ctx.stroke();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const id = j * cols + i;
      // clock-edge wave sweeps left→right; each pass may flip the bit
      const rate = 1.6 + 1.6 * hash(id * 2.2);
      const tick = Math.floor(t * rate + hash(id) * 10 - i * 0.05);
      const v = hash(id * 9.7 + tick * 3.1) > 0.5 ? 1 : 0;
      const since = frac(t * rate + hash(id) * 10 - i * 0.05) / rate;
      const flip = since < 0.12 && hash(id * 9.7 + (tick - 1) * 3.1) > 0.5 !== (v === 1) ? 1 - since / 0.12 : 0;
      const x = x0 + i * px, y = y0 + j * py;
      ctx.save(); ctx.translate(x, y - 15); ctx.scale(1, 1 - 0.6 * flip);
      if (v) { glowOn(ctx, COL.OR, 16); }
      text(ctx, String(v), 0, 15, { size: 44, mono: true, w: 700, fill: flip > 0 ? '#FFFFFF' : v ? COL.OR : '#4E4E58' });
      glowOff(ctx); ctx.restore();
    }
  }
};
const SCENES = { SEQ, DIE, MAC, GATES, TRANS, ELEC, BITS };
