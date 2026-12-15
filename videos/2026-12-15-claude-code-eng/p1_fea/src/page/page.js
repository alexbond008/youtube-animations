// Interactive modal-analysis report for bracket.step. All numbers and shapes come from the CalculiX run
// (run/viz_data.json, inlined at build time). Drag to orbit, scroll to zoom, click a mode (or keys 1-6).
import { THREE, RES, C, RAMP_CSS, makeStage, makeFe, makeFixedRings, makeShadow, fatLines, DATA, fmtHz, fmtInt, ease, clamp01 } from '../lib/viz.js';

const F_OP = RES.operating.hz, [LO, HI] = RES.operating.band_hz, F = RES.frequencies_hz;
const within = (f) => f >= LO && f <= HI;
const ok = RES.verdict === 'clear';
const tick = (c, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 22 22"><path d="M4.5 11.5l4.2 4.2 8.8-9.4" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const cross = (c) => `<svg width="22" height="22" viewBox="0 0 22 22"><path d="M5 5l12 12M17 5L5 17" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/></svg>`;

// ---- frequency axis (log, 10 Hz .. 10 kHz)
const SW = 640, SH = 250, X0 = 34, X1 = SW - 34, AX = 150;
const fx = (f) => X0 + (Math.log10(f) - 1) / 3 * (X1 - X0);
function axisSvg() {
  let s = `<svg viewBox="0 0 ${SW} ${SH}" preserveAspectRatio="xMidYMid meet">`;
  s += `<rect id="band" x="${fx(LO)}" y="${AX - 78}" width="${fx(HI) - fx(LO)}" height="78" rx="4" fill="${C.red}" opacity=".26"/>`;
  s += `<rect x="${fx(LO)}" y="${AX - 78}" width="${fx(HI) - fx(LO)}" height="78" rx="4" fill="none" stroke="${C.red}" stroke-width="1.5" stroke-dasharray="5 4" opacity=".9"/>`;
  s += `<text x="${fx(F_OP)}" y="${AX - 116}" text-anchor="middle" font-size="23" font-weight="700" fill="${C.text}">motor: 3000 rpm = 50 Hz</text>`;
  s += `<text x="${fx(F_OP)}" y="${AX - 90}" text-anchor="middle" font-size="20" font-weight="600" fill="${C.red}">±20% band, ${LO}–${HI} Hz</text>`;
  s += `<line x1="${fx(F_OP)}" y1="${AX - 78}" x2="${fx(F_OP)}" y2="${AX + 8}" stroke="${C.accent}" stroke-width="4" stroke-linecap="round"/>`;
  s += `<line x1="${X0}" y1="${AX}" x2="${X1}" y2="${AX}" stroke="#4a4a55" stroke-width="2"/>`;
  for (const [f, l] of [[10, '10 Hz'], [100, '100 Hz'], [1000, '1 kHz'], [10000, '10 kHz']]) {
    s += `<line x1="${fx(f)}" y1="${AX}" x2="${fx(f)}" y2="${AX + 10}" stroke="#4a4a55" stroke-width="2"/><text x="${fx(f)}" y="${AX + 34}" text-anchor="middle" font-size="18" fill="${C.sub}" font-family="JetBrains Mono">${l}</text>`;
  }
  for (const d of [1, 2]) for (let k = 2; k <= 9; k++) { const f = k * 10 ** d; s += `<line x1="${fx(f)}" y1="${AX}" x2="${fx(f)}" y2="${AX + 5}" stroke="#34343c" stroke-width="1.5"/>`; }
  for (let k = 2; k <= 9; k++) { const f = k * 1000; s += `<line x1="${fx(f)}" y1="${AX}" x2="${fx(f)}" y2="${AX + 5}" stroke="#34343c" stroke-width="1.5"/>`; }
  F.forEach((f, i) => {
    const col = within(f) ? C.red : C.green;
    s += `<g class="mt" data-k="${i}"><line x1="${fx(f)}" y1="${AX - 44}" x2="${fx(f)}" y2="${AX}" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/><circle cx="${fx(f)}" cy="${AX - 44}" r="5.5" fill="${col}"/>` +
      `<text x="${fx(f)}" y="${AX - 58}" text-anchor="middle" font-size="21" font-weight="700" fill="${col}">${i + 1}</text></g>`;
  });
  const xa = fx(HI) + 12, xb = fx(F[0]) - 12, ya = AX + 62;
  s += `<path d="M${xa} ${ya}H${xb}M${xa} ${ya - 7}V${ya + 7}M${xb} ${ya - 7}V${ya + 7}" stroke="${C.sub}" stroke-width="1.8" fill="none"/><text x="${(xa + xb) / 2}" y="${ya + 27}" text-anchor="middle" font-size="21" font-weight="600" fill="${C.sub}">gap: ${(F[0] / F_OP).toFixed(1)}× the operating frequency</text>`;
  s += `<text x="${fx(2400)}" y="${AX - 88}" text-anchor="middle" font-size="20" font-weight="600" fill="${C.green}">natural frequencies 1–6</text>`;
  return s + '</svg>';
}

document.body.innerHTML = `<div id="cam"><div class="app">
<header class="in"><h1>Modal analysis</h1><span class="file mono">bracket.step</span>
  <div class="chips"><span class="chip"><b>Steel</b> · E 210 GPa · ρ 7850 kg/m³</span><span class="chip"><b>${fmtInt(RES.mesh.nodes)}</b> nodes · <b>${fmtInt(RES.mesh.elements)}</b> tets</span><span class="chip">FreeCAD FEM · <b>CalculiX</b></span></div></header>
<main>
  <section class="card view in"><canvas id="gl"></canvas>
    <div class="readout"><div class="lab" id="lab">Mode 1</div><div class="hz"><b id="hz"></b><span>Hz</span></div></div>
    <div class="legend"><div class="t">Displacement (relative)</div><div class="bar" style="background:${RAMP_CSS}"></div><div class="ends"><span>0</span><span>max</span></div><div class="note">Shape exaggerated. Orange rings: fixed bolt holes.</div></div>
    <div class="tools"><button class="tool on" id="bplay">Pause</button><button class="tool on" id="bwire">Mesh</button></div>
    <div class="modes">${F.map((f, i) => `<button class="mode" data-k="${i}"><span class="n">Mode ${i + 1}</span><span class="f">${fmtHz(f)} Hz</span></button>`).join('')}</div>
  </section>
  <div class="col">
    <section class="card table in"><h2>First six natural frequencies</h2>
      <table><thead><tr><th>Mode</th><th>Frequency</th><th>vs 50 Hz</th><th>±20% band</th></tr></thead><tbody>
      ${F.map((f, i) => `<tr class="row" data-k="${i}"><td class="m">${i + 1}</td><td class="f">${fmtHz(f)} Hz</td><td class="x">${(f / F_OP).toFixed(1)}×</td><td>${within(f) ? `<span class="pill bad">${cross(C.red)}inside</span>` : `<span class="pill ok">${tick(C.green)}clear</span>`}</td></tr>`).join('')}
      </tbody></table></section>
    <section class="card check in"><h2>Operating frequency check</h2>${axisSvg()}
      <div class="verdict"><span class="vchip ${ok ? 'ok' : 'bad'}" id="vchip">${ok ? tick('#0E0E10', 38) + 'CLEAR' : 'TOO CLOSE'}</span>
      <span class="vtext">${ok ? `<b>No mode within 20% of 50 Hz.</b><br>Nearest is mode 1 at ${fmtHz(F[0])} Hz.` : `<b>Mode ${RES.modes_within_band.join(', ')} inside the band.</b><br>Stiffen the part or move the speed.`}</span></div></section>
  </div>
</main>
<footer class="in"><span><b>Hand check:</b> wall as a cantilever strip gives ${Math.round(RES.hand_check['lower_clamped_at_first_bolt_row_L_71.5mm_hz'])}–${Math.round(RES.hand_check.upper_rigid_base_L_55mm_hz)} Hz; FE mode 1 is ${fmtHz(F[0])} Hz.</span><span><b>Fixed:</b> 4 base bolt holes.</span><span><b>Not modelled:</b> the motor's own mass (it would lower these).</span></footer>
</div></div>`;

// ---- 3D view
const canvas = document.getElementById('gl'), view = canvas.parentElement;
const stage = makeStage(canvas, { w: 100, h: 100, fov: 24 });
const fe = makeFe(stage);
makeShadow(stage, { opacity: 0.5 });
makeFixedRings(stage);
// undeformed outline (CAD edges), faint, so the motion reads against the rest shape
const segs = []; for (const e of DATA.cad.edges) for (let i = 0; i + 5 < e.length; i += 3) segs.push(e[i], e[i + 1], e[i + 2], e[i + 3], e[i + 4], e[i + 5]);
const ghost = fatLines(stage, segs, { color: '#ffffff', width: 1.4, opacity: 0.22 }); stage.part.add(ghost);

const cam = { yaw: 180 + 40, elev: 22, dist: 292, ty: -7 };
const applyCam = () => stage.setCam(cam.yaw, cam.elev, cam.dist, [0, cam.ty, 0]);
function fit() { const r = view.getBoundingClientRect(); stage.resize(Math.max(50, Math.round(r.width)), Math.max(50, Math.round(r.height))); }
new ResizeObserver(fit).observe(view); fit();

const AMP = 7, PERIOD = 1500;
const st = { mode: 0, playing: true, phase: 0, env: 1, last: performance.now(), t0: performance.now() };
const $ = (s) => [...document.querySelectorAll(s)];
function setMode(k) {
  st.mode = k; st.env = 0; fe.setMode(k, 1);
  document.getElementById('lab').textContent = 'Mode ' + (k + 1);
  document.getElementById('hz').textContent = fmtHz(F[k]);
  $('.mode').forEach((b) => b.classList.toggle('on', +b.dataset.k === k));
  $('tr.row').forEach((b) => b.classList.toggle('on', +b.dataset.k === k));
  $('.mt').forEach((g) => { const on = +g.dataset.k === k; g.querySelector('circle').setAttribute('r', on ? 8.5 : 5.5); g.querySelector('text').setAttribute('font-size', on ? 27 : 21); });
}
$('.mode, tr.row').forEach((b) => b.addEventListener('click', () => setMode(+b.dataset.k)));
addEventListener('keydown', (e) => { if (e.key >= '1' && e.key <= '6') setMode(+e.key - 1); if (e.key === ' ') document.getElementById('bplay').click(); });
document.getElementById('bplay').addEventListener('click', (e) => { st.playing = !st.playing; e.target.textContent = st.playing ? 'Pause' : 'Play'; });
document.getElementById('bwire').addEventListener('click', (e) => { fe.wire.visible = !fe.wire.visible; e.target.classList.toggle('on', fe.wire.visible); });
let drag = null;
canvas.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY, cam.yaw, cam.elev]; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
canvas.addEventListener('pointermove', (e) => { if (!drag) return; cam.yaw = drag[2] - (e.clientX - drag[0]) * 0.35; cam.elev = Math.max(-10, Math.min(80, drag[3] + (e.clientY - drag[1]) * 0.3)); });
canvas.addEventListener('pointerup', () => { drag = null; canvas.style.cursor = 'grab'; });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); cam.dist = Math.max(160, Math.min(700, cam.dist * Math.exp(e.deltaY * 0.001))); }, { passive: false });
setMode(0); st.env = 1;

const ins = $('.in'), band = document.getElementById('band');
function frame(now) {
  const dt = Math.min(100, now - st.last); st.last = now;
  if (st.playing) st.phase += dt / PERIOD;
  st.env = Math.min(1, st.env + dt / 350);
  fe.setAmp(AMP * ease.out(st.env) * Math.sin(2 * Math.PI * st.phase));
  applyCam(); stage.render();
  // intro: cards rise in, staggered (JS-driven so a stepped clock records it exactly)
  ins.forEach((el, i) => { const p = ease.out(clamp01((now - st.t0 - 120 - i * 130) / 520)); el.style.opacity = p; el.style.transform = p < 1 ? `translateY(${(1 - p) * 26}px)` : ''; });
  band.setAttribute('opacity', 0.24 + 0.1 * Math.sin(now / 420));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__viz = { setMode, st, cam, fe };
