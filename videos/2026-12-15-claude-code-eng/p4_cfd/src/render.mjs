// Frame-stepped renderer for the p4_cfd clips.
//   node render.mjs <plane_wing|conditions|mesh|fields|run|hero|hero_notext|tour|all> [--qa t1,t2,...]
// Canvas scenes (scenes.html) are drawn frame by frame; the tour records the real interactive page
// (../run/naca0012_cfd.html) with Playwright's fake clock, a synthetic cursor + click ripple and an eased zoom.
// env: CHROME (browser binary; default: the system Google Chrome channel), FFMPEG (default: ffmpeg on PATH).
import { chromium } from 'playwright-core';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const FPS = 30000 / 1001, STEP = 1000 / FPS, HOLD = 30;
const which = process.argv[2] || 'all';
const qi = process.argv.indexOf('--qa'), QA = qi > 0 ? process.argv[qi + 1].split(',').map(Number) : null;
const SCENES = ['plane_wing', 'conditions', 'mesh', 'fields', 'run', 'hero', 'hero_notext'];

function encoder(out) {
  const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30000/1001', '-c:v', 'mjpeg', '-i', '-',
    '-vf', 'scale=1920:1080:flags=lanczos:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
    '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0', '-movflags', '+faststart', '-an', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (c) => (c ? rej(new Error('ffmpeg ' + c)) : res())));
  return { write: (buf) => new Promise((res) => (ff.stdin.write(buf) ? res() : ff.stdin.once('drain', res))), end: async () => { ff.stdin.end(); await done; } };
}
const shot = (page) => page.screenshot({ type: 'jpeg', quality: 96 });
const qaShot = (page, name, t) => page.screenshot({ path: join(ROOT, 'qa', `${name}_${t.toFixed(2).padStart(5, '0')}s.png`), scale: 'css' });

async function scene(browser, name) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); page.on('pageerror', (e) => console.error('page error:', e.message)); page.on('console', (m) => m.type() === 'error' && console.error(m.text()));
  await page.goto(pathToFileURL(join(HERE, 'scenes.html')).href);
  const D = await page.evaluate((n) => window.setup(n), name), N = Math.round(D * FPS);
  if (QA) { const fr = QA.map((t) => Math.min(N - 1, Math.round(t * FPS))); for (let f = 0; f <= Math.max(...fr); f++) { await page.evaluate((k) => window.frame(k), f); if (fr.includes(f)) await qaShot(page, name, f / FPS); } await ctx.close(); return; }
  const out = join(ROOT, `p4_${name}_1080p.mp4`), enc = encoder(out); let last;
  for (let f = 0; f < N; f++) { await page.evaluate((k) => window.frame(k), f); last = await shot(page); await enc.write(last); }
  for (let i = 0; i < HOLD; i++) await enc.write(last);
  await enc.end(); await ctx.close(); console.log('done', `p4_${name}_1080p.mp4`, ((N + HOLD) / FPS).toFixed(2) + ' s');
}

// ---------------------------------------------------------------------------------------- page tour
const E = { io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), lin: (t) => t, out: (t) => 1 - Math.pow(1 - t, 3), sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2 };
function kf(t, keys) { if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) { const [t1, v1, e = 'io'] = keys[i], [t0, v0] = keys[i - 1];
    if (t <= t1) { const u = E[e]((t - t0) / (t1 - t0)); return Array.isArray(v0) ? v0.map((a, j) => a + (v1[j] - a) * u) : v0 + (v1 - v0) * u; } }
  return keys[keys.length - 1][1]; }
const OVERLAY = String.raw`(() => {
  const o = document.createElement('div'); o.style.cssText = 'position:fixed;left:0;top:0;width:1920px;height:1080px;pointer-events:none;z-index:99';
  o.innerHTML = '<svg width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible"><circle id="rip" r="0" fill="none"/>' +
    '<g id="cur" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))"><path d="M0 0L0 17.5L4.3 13.6L7.2 20.2L10.2 18.9L7.4 12.5L13 12.5Z" fill="#000"/><path d="M1.4 3.3L1.4 14.2L4.7 11.2L7.8 18.1L8.9 17.6L5.9 11L10.1 11Z" fill="#fff"/></g></svg>';
  document.body.appendChild(o); document.body.style.overflow = 'hidden';
  window.__ov = (s) => { document.getElementById('cam').style.transform = 'translate(' + (960 - s.cx * s.z) + 'px,' + (540 - s.cy * s.z) + 'px) scale(' + s.z + ')';
    document.getElementById('cur').setAttribute('transform', 'translate(' + s.cur[0] + ' ' + s.cur[1] + ') scale(' + (1.7 * s.k) + ')');
    const r = document.getElementById('rip'); if (s.rip) { const e = 1 - Math.pow(1 - s.rip.p, 3); r.setAttribute('cx', s.rip.x); r.setAttribute('cy', s.rip.y); r.setAttribute('r', 8 + 40 * e);
      r.setAttribute('fill', 'rgba(255,255,255,' + (0.18 * (1 - s.rip.p)) + ')'); r.setAttribute('stroke', 'rgba(255,255,255,' + (0.8 * (1 - s.rip.p)) + ')'); r.setAttribute('stroke-width', 3); } else r.setAttribute('r', 0); };
})()`;
const TARGETS = String.raw`(() => { const q = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; };
  const rows = [...document.querySelectorAll('#tb tr')].map((r) => { const b = r.getBoundingClientRect(); return [b.left + 70, b.top + b.height / 2]; });
  return { slider: q('#alpha'), vel: q('#toggle button[data-k=velocity]'), field: q('#fieldCard'), cl: q('#clCard'), cd: q('#cdCard'), table: q('#tableCard'), verdict: q('#verdictCard'), rows }; })()`;

async function tour(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.goto(pathToFileURL(join(ROOT, 'run', 'naca0012_cfd.html')).href);
  await page.waitForFunction(() => window.__cfd && window.__cfd.ready);
  await page.evaluate(OVERLAY); const T = await page.evaluate(TARGETS);
  await page.clock.install({ time: 0 }); await page.clock.pauseAt(1000);
  const sx = (a) => T.slider.x + 15 + (T.slider.w - 30) * a / 10, sy = T.slider.cy;
  const D = 27;
  // slider drag: 4 -> 10 -> 0 -> 6 (degrees), in page coordinates
  const drag = [[3.0, 4], [4.7, 10, 'io'], [5.0, 10, 'lin'], [7.2, 0, 'io'], [7.5, 0, 'lin'], [8.5, 6, 'io']];
  const vel = [T.vel.cx, T.vel.cy], row10 = T.rows[5], clC = [T.cl.cx, T.cl.cy], tv = [(T.table.x + T.verdict.x + T.verdict.w) / 2, T.table.cy];
  const clicks = [[9.7, vel], [21.2, row10]];           // real clicks (page coordinates)
  const cur = (t) => { if (t >= 3.0 && t <= 8.5) return [sx(kf(t, drag)), sy];
    return kf(t, [[0, [1500, 1010]], [0.5, [1500, 1010], 'lin'], [2.6, [sx(4), sy]], [3.0, [sx(4), sy], 'lin'], [8.5, [sx(6), sy], 'lin'], [8.75, [sx(6), sy], 'lin'], [9.55, vel], [9.9, vel, 'lin'], [11.2, [760, 330]],
      [12.9, [T.cl.x + 120, T.cl.y + 235]], [13.4, [T.cl.x + 120, T.cl.y + 235], 'lin'], [16.0, [T.cl.x + 540, T.cl.y + 82], 'sine'], [16.6, [T.cl.x + 540, T.cl.y + 82], 'lin'], [17.6, [T.cl.x + 330, T.cl.y + 60]],
      [19.8, [T.table.x + 330, T.table.y + 30]], [20.3, [T.table.x + 330, T.table.y + 30], 'lin'], [21.05, row10], [21.5, row10, 'lin'], [22.9, [T.verdict.x + 250, T.verdict.y + 96]], [24.2, [T.verdict.x + 520, T.verdict.y + 104], 'sine'],
      [26.2, [1240, 610]], [27, [1180, 560], 'sine']]); };
  const fz = 1.42, fc = [T.field.cx + 40, T.field.cy + 60];
  const zoom = (t) => kf(t, [[0, 1], [1.3, 1, 'lin'], [2.8, fz], [10.9, fz, 'lin'], [13.0, 1.9], [17.0, 1.9, 'lin'], [20.0, 1.45], [24.4, 1.45, 'lin'], [26.0, 1]]);
  const centre = (t) => kf(t, [[0, [960, 540]], [1.3, [960, 540], 'lin'], [2.8, fc], [10.9, fc, 'lin'], [13.0, [clC[0] - 10, clC[1]]], [17.0, [clC[0] - 10, clC[1]], 'lin'], [20.0, tv], [24.4, tv, 'lin'], [26.0, [960, 540]]]);
  const N = Math.round(D * FPS); let down = false; const fired = new Set();
  const enc = QA ? null : encoder(join(ROOT, 'p4_page_tour_1080p.mp4')); const qaF = QA ? QA.map((t) => Math.min(N - 1, Math.round(t * FPS))) : []; let last;
  for (let f = 0; f < N; f++) { const t = f / FPS, z = zoom(t); let c = centre(t); const hw = 960 / z, hh = 540 / z; c = [Math.max(hw, Math.min(1920 - hw, c[0])), Math.max(hh, Math.min(1080 - hh, c[1]))];
    const p = cur(t), S = (q) => [(q[0] - c[0]) * z + 960, (q[1] - c[1]) * z + 540], ps = S(p);
    let rip = null, k = 1; for (const [tc, q] of [[3.0, [sx(4), sy]], ...clicks]) { if (t >= tc && t < tc + 0.42) { const s = S(q); rip = { x: s[0], y: s[1], p: (t - tc) / 0.42 }; } if (t > tc - 0.06 && t < tc + 0.09) k = 0.86; }
    if (t >= 3.0 && t <= 8.5) k = 0.9;
    await page.evaluate((s) => window.__ov(s), { z, cx: c[0], cy: c[1], cur: ps, k, rip });
    await page.mouse.move(ps[0], ps[1]);
    if (t >= 3.0 && !down && t < 8.5) { await page.mouse.down(); down = true; }
    if (t > 8.5 && down) { await page.mouse.up(); down = false; }
    for (const [tc] of clicks) if (t >= tc && !fired.has(tc)) { fired.add(tc); await page.mouse.down(); await page.mouse.up(); }
    await page.clock.runFor(STEP);
    if (QA) { if (qaF.includes(f)) await qaShot(page, 'page_tour', t); if (f >= Math.max(...qaF)) break; continue; }
    last = await shot(page); await enc.write(last);
  }
  if (!QA) { for (let i = 0; i < HOLD; i++) await enc.write(last); await enc.end(); console.log('done p4_page_tour_1080p.mp4', ((N + HOLD) / FPS).toFixed(2) + ' s'); }
  await ctx.close();
}

const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), headless: true, args: ['--allow-file-access-from-files'] });
fs.mkdirSync(join(ROOT, 'qa'), { recursive: true });
try { for (const n of which === 'all' ? [...SCENES, 'tour'] : [which]) { if (n === 'tour') await tour(browser); else await scene(browser, n); } } finally { await browser.close(); }
