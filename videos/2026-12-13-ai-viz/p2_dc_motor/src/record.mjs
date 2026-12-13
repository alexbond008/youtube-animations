// Frame-stepped recording of the Anatomy DC-motor page.
// node src/record.mjs tour|wide|targets [--qa t1,t2,...]
// Deterministic: Playwright's fake clock advances 1/29.97 s per frame; the page's own
// rAF loop drives the model. Synthetic cursor + click ripple are an overlay in screen
// space; the cursor-following zoom is a CSS transform on a wrapper around the card.
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { FIT } from './layout.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const FPS = 30000 / 1001, STEP = 1000 / FPS, HOLD = 30;
const mode = process.argv[2] || 'tour';
const qaArg = process.argv.indexOf('--qa');
const QA = qaArg > 0 ? process.argv[qaArg + 1].split(',').map(Number) : null;

const E = { io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2, lin: (t) => t, out: (t) => 1 - Math.pow(1 - t, 3) };
function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e = 'io'] = keys[i], [t0, v0] = keys[i - 1];
    if (t <= t1) { const u = E[e]((t - t0) / (t1 - t0)); return Array.isArray(v0) ? v0.map((a, j) => a + (v1[j] - a) * u) : v0 + (v1 - v0) * u; }
  }
  return keys[keys.length - 1][1];
}
const clampCam = (z, c) => { const hw = 960 / z, hh = 540 / z; return [Math.max(hw, Math.min(1920 - hw, c[0])), Math.max(hh, Math.min(1080 - hh, c[1]))]; };
const mid = (a, b, w = 0.5) => [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w];
const wig = (p, t, a = 3) => [p[0] + a * Math.sin(t * 1.9), p[1] + a * 0.7 * Math.sin(t * 2.7 + 1)];

const OVERLAY = String.raw`(() => {
  const o = document.createElement('div'); o.id = 'ov';
  o.style.cssText = 'position:fixed;left:0;top:0;width:1920px;height:1080px;pointer-events:none;z-index:99';
  o.innerHTML = '<svg width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible">' +
    '<circle id="rip" cx="0" cy="0" r="0" fill="rgba(255,255,255,0)" stroke="rgba(255,255,255,0)" stroke-width="3"/>' +
    '<g id="cur" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))"><path d="M0 0L0 17.5L4.3 13.6L7.2 20.2L10.2 18.9L7.4 12.5L13 12.5Z" fill="#000"/>' +
    '<path d="M1.4 3.3L1.4 14.2L4.7 11.2L7.8 18.1L8.9 17.6L5.9 11L10.1 11Z" fill="#fff"/></g></svg>';
  document.body.appendChild(o);
  window.__ov = (s) => {
    const cam = document.getElementById('cam');
    cam.style.transform = 'translate(' + (960 - s.cx * s.z) + 'px,' + (540 - s.cy * s.z) + 'px) scale(' + s.z + ')';
    const cur = document.getElementById('cur');
    if (s.cur) { cur.style.display = ''; cur.setAttribute('transform', 'translate(' + s.cur[0] + ' ' + s.cur[1] + ') scale(' + (1.55 * s.k) + ')'); } else cur.style.display = 'none';
    const r = document.getElementById('rip');
    if (s.rip) { const e = 1 - Math.pow(1 - s.rip.p, 3); r.setAttribute('cx', s.rip.x); r.setAttribute('cy', s.rip.y); r.setAttribute('r', 8 + 38 * e);
      r.setAttribute('fill', 'rgba(255,255,255,' + (0.18 * (1 - s.rip.p)) + ')'); r.setAttribute('stroke', 'rgba(255,255,255,' + (0.75 * (1 - s.rip.p)) + ')'); }
    else r.setAttribute('r', 0);
  };
})()`;

const TARGETS = String.raw`(() => {
  const m = window.__motor, svg = document.querySelector('.iso-stage svg'), Z = m.ZA;
  const S = (p) => { const [x, y] = m.iso(p); const pt = svg.createSVGPoint(); pt.x = x; pt.y = y; const q = pt.matrixTransform(svg.getScreenCTM()); return [q.x, q.y]; };
  const rect = (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; };
  const R = m.MOVE.rotor[0], C = m.MOVE.cap[0];
  return {
    can: S([-44, -0.6, Z + 38.5]), magN: S([-12, -22, Z + 26]), magS: S([10, 0.5, Z - 32]), coil: S([34, 12, Z + 4]),
    comm: S([48, 2, Z]), brushTop: S([48, 3.2, Z + 14]), springTop: S([48, 2.4, Z + 24]), brushBot: S([48, 3.2, Z - 14]), holder: S([52.5, 0, Z + 20]),
    rotor: S([0, 12, Z]), rotorApart: S([R, 12, Z]), coilApart: S([R - 6, 14, Z + 6]), commApart: S([48 + R, 2, Z]),
    brushApart: S([48 + C, 2.4, Z + 24]), capApart: S([61 + C, -30, Z + 4]), capB: S([-53 - 28, -20, Z + 20]), base: S([40, 30, 0]),
    supply: S([105, -25, 12]),
    hint: rect('[data-corner="hint"]'), readout: rect('[data-readout]'), plate: rect('.iso-plate'),
  };
})()`;

function tourSpec(T) {
  const W = [960, 540];
  const hintL = [T.hint[0] - T.hint[2] / 2 + 210, T.hint[1]];
  const commHint = mid(T.comm, hintL, 0.5);
  const brushHint = mid(T.comm, hintL, 0.5);
  const readC = [T.readout[0] - 40, T.readout[1] - 60];
  const D = 56.5;
  const zKeys = [[0, 1], [8.8, 1, 'lin'], [10.0, 1.55], [13.4, 1.6, 'lin'], [14.6, 2.2], [19.2, 2.25, 'lin'], [20.4, 1.9], [24.0, 1.95, 'lin'], [25.4, 1.55], [28.8, 1.6, 'lin'], [29.9, 2.15], [33.6, 2.2, 'lin'], [34.8, 1], [36.6, 1, 'lin'], [38.2, 1.25], [46.0, 1.32, 'lin'], [47.2, 1], [D, 1, 'lin']];
  const apartC = mid(T.rotorApart, T.capApart, 0.45);
  const cKeys = [[0, W], [8.8, W, 'lin'], [10.0, commHint], [13.4, mid(commHint, T.comm, 0.06), 'lin'], [14.6, T.comm], [19.2, [T.comm[0] + 4, T.comm[1] + 2], 'lin'], [20.4, readC], [24.0, [readC[0] - 6, readC[1]], 'lin'], [25.4, brushHint], [28.8, mid(brushHint, T.comm, 0.06), 'lin'], [29.9, T.comm], [33.6, [T.comm[0] - 4, T.comm[1]], 'lin'], [34.8, W], [36.6, W, 'lin'], [38.2, apartC], [46.0, [apartC[0] + 10, apartC[1]], 'lin'], [47.2, W], [D, W, 'lin']];
  const curKeys = [[4.3, [2010, 820]], [5.6, T.can], [6.7, T.magN], [7.8, T.magS], [8.7, T.coil], [9.6, T.comm], [19.3, T.comm, 'lin'], [20.3, [T.readout[0] - T.readout[2] * 0.12, T.readout[1] - 28]], [24.2, [T.readout[0] + T.readout[2] * 0.2, T.readout[1] - 30], 'sine'], [25.3, T.brushTop], [27.1, T.springTop], [29.0, T.brushBot], [31.4, T.holder], [33.2, T.brushTop], [34.8, T.rotor], [35.6, T.rotor, 'lin'],
    [37.6, T.coilApart], [39.6, T.commApart], [41.6, T.brushApart], [43.6, T.capApart], [45.4, T.capB], [46.6, [T.rotorApart[0] - 120, T.rotorApart[1] - 50]], [48.05, T.rotorApart, 'sine'], [48.2, T.rotorApart, 'lin'], [50.5, T.supply], [53.5, [T.base[0] + 160, T.base[1] + 40]], [D, [T.base[0] + 190, T.base[1] + 46], 'sine']];
  const clicks = [35.5, 48.1];
  const spec = (t) => {
    let z = kf(t, zKeys);
    let c = clampCam(z, kf(t, cKeys));
    let cur = t < 4.3 ? null : kf(t, curKeys);
    // keep the hovering cursor alive on a part (small drift), not during clicks
    const still = [[9.6, 19.3], [35.0, 35.6]];
    if (cur) for (const [a, b] of still) if (t > a && t < b && !clicks.some((tc) => Math.abs(t - tc) < 0.25)) cur = wig(cur, t, 2.2);
    const k = clicks.some((tc) => t > tc - 0.06 && t < tc + 0.08) ? 0.86 : 1;
    const rc = clicks.find((tc) => t >= tc && t < tc + 0.4);
    const toS = (p) => [(p[0] - c[0]) * z + 960, (p[1] - c[1]) * z + 540];
    return { z, cx: c[0], cy: c[1], curScene: cur, cur: cur ? toS(cur) : null, k, rip: rc !== undefined ? { ...(() => { const s = toS(kf(rc, curKeys)); return { x: s[0], y: s[1] }; })(), p: (t - rc) / 0.4 } : null, click: clicks.find((tc) => t >= tc && t - 1 / FPS < tc), want: t < 40 };
  };
  return { D, spec };
}

function wideSpec() {
  return { D: 15, spec: () => ({ z: 1, cx: 960, cy: 540, cur: null, k: 1, rip: null }) };
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.clock.install({ time: 0 });
  await page.goto('file://' + join(ROOT, 'run', 'dc-motor.html'));
  await page.evaluate(FIT);
  await page.evaluate(OVERLAY);
  await page.waitForTimeout(400);
  const T = await page.evaluate(TARGETS);
  if (mode === 'targets' && process.argv.includes('apart')) { await page.evaluate(() => window.__motor.setApart(true)); await page.clock.runFor(4000); }
  if (mode === 'targets') {
    const names = await page.evaluate((T) => Object.fromEntries(Object.entries(T).filter(([, v]) => v.length === 2).map(([k, [x, y]]) => { const el = document.elementFromPoint(x, y); const n = el && el.closest('[data-name]'); return [k, [Math.round(x), Math.round(y), n ? n.dataset.name : '-']]; })), T);
    console.log(names);
    await browser.close();
    return;
  }
  const { D, spec } = mode === 'wide' ? wideSpec() : tourSpec(T);
  const N = Math.round(D * FPS);
  const out = mode === 'wide' ? 'p2_dc_motor_wide_1080p.mp4' : 'p2_dc_motor_tour_1080p.mp4';
  const dir = QA ? join(ROOT, 'qa') : join(os.tmpdir(), 'p2_dc_motor_frames_' + mode);
  if (!QA) { fs.rmSync(dir, { recursive: true, force: true }); }
  fs.mkdirSync(dir, { recursive: true });
  const wanted = QA ? new Set(QA.map((s) => Math.round(s * FPS))) : null;
  let lastMouse = null;
  for (let f = 0; f < N; f++) {
    const t = f / FPS;
    const s = spec(t);
    await page.evaluate((s) => window.__ov(s), s);
    if (s.cur) {
      const m = s.cur.map((v) => Math.round(v * 10) / 10);
      if (!lastMouse || m[0] !== lastMouse[0] || m[1] !== lastMouse[1]) { await page.mouse.move(m[0], m[1]); lastMouse = m; }
      if (s.click !== undefined) { await page.mouse.down(); await page.mouse.up(); await page.evaluate((w) => { if (window.__motor.apart !== w) window.__motor.setApart(w); }, s.want); }
    }
    await page.clock.runFor(STEP);
    if (!wanted || wanted.has(f)) {
      const name = QA ? `qa_${mode}_${t.toFixed(1)}s.png` : `f_${String(f).padStart(5, '0')}.png`;
      await page.screenshot({ path: join(dir, name) });
    }
    if (f % 150 === 0) console.log(mode, f, '/', N);
  }
  await browser.close();
  if (QA) { console.log('qa stills in', dir); return; }
  for (let f = N; f < N + HOLD; f++) fs.copyFileSync(join(dir, `f_${String(N - 1).padStart(5, '0')}.png`), join(dir, `f_${String(f).padStart(5, '0')}.png`));
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-framerate', '30000/1001', '-i', join(dir, 'f_%05d.png'),
    '-vf', 'scale=1920:1080:flags=lanczos:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0', '-an', '-movflags', '+faststart', join(ROOT, out)]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('done', out, ((N + HOLD) / FPS).toFixed(2) + ' s');
})().catch((e) => { console.error(e); process.exit(1); });
