// Frame-stepped recorder for the p1_fea clips.
//   node record.mjs <part|resonance|fem|run|hero|hero_notext|tour|all> [--qa t1,t2,...]
// Scenes are pure functions of time (window.__frame(t)); the tour drives the real interactive page with
// Playwright's fake clock, a synthetic cursor, click ripples and an eased cursor-following zoom.
// CHROME / FFMPEG env vars override the defaults (system Google Chrome, ffmpeg on PATH).
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..');
const SYS_CHROME = { darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', linux: '/usr/bin/google-chrome', win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' }[process.platform];
const CHROME = process.env.CHROME || (fs.existsSync(SYS_CHROME) ? SYS_CHROME : undefined);
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const FPS = 30000 / 1001, STEP = 1000 / FPS, HOLD = 30;
const CLIPS = { part: ['part', 'p1_part_1080p.mp4'], resonance: ['resonance', 'p1_resonance_1080p.mp4'], fem: ['fem', 'p1_fem_setup_1080p.mp4'], run: ['run', 'p1_run_1080p.mp4'],
  hero: ['hero', 'p1_mode_hero_1080p.mp4'], hero_notext: ['hero&notext=1', 'p1_mode_hero_notext_1080p.mp4'], tour: [null, 'p1_modes_tour_1080p.mp4'] };
const which = process.argv[2] || 'all';
const qi = process.argv.indexOf('--qa'), QA = qi > 0 ? process.argv[qi + 1].split(',').map(Number) : null;

function encoder(out) {
  const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30000/1001', '-c:v', 'png', '-i', '-',
    '-vf', `tpad=stop_mode=clone:stop=${HOLD},scale=1920:1080:flags=lanczos:out_color_matrix=bt709,format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-an', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (c) => (c ? rej(new Error('ffmpeg exit ' + c)) : res())));
  return { write: (buf) => new Promise((res) => (ff.stdin.write(buf) ? res() : ff.stdin.once('drain', res))), end: () => { ff.stdin.end(); return done; } };
}
async function run(page, name, out, D, perFrame) {
  const N = Math.round(D * FPS), wanted = QA ? new Set(QA.map((s) => Math.min(N - 1, Math.round(s * FPS)))) : null;
  const enc = QA ? null : encoder(join(ROOT, out));
  for (let f = 0; f < N; f++) {
    await perFrame(f / FPS, f);
    if (wanted) { if (wanted.has(f)) await page.screenshot({ path: join(ROOT, 'qa', `draft_${name}_${(f / FPS).toFixed(1)}s.png`) }); }
    else await enc.write(await page.screenshot({ type: 'png' }));
    if (f % 90 === 0) console.log(name, f, '/', N);
  }
  if (enc) { await enc.end(); console.log('wrote', out, (D + HOLD / FPS).toFixed(2) + ' s'); }
}

// ---------- tour of the interactive page
const E = { io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2, lin: (t) => t, out: (t) => 1 - Math.pow(1 - t, 3) };
function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) { const [t1, v1, e = 'io'] = keys[i], [t0, v0] = keys[i - 1];
    if (t <= t1) { const u = E[e]((t - t0) / (t1 - t0)); return Array.isArray(v0) ? v0.map((a, j) => a + (v1[j] - a) * u) : v0 + (v1 - v0) * u; } }
  return keys[keys.length - 1][1];
}
const clampCam = (z, c) => { const hw = 960 / z, hh = 540 / z; return [Math.max(hw, Math.min(1920 - hw, c[0])), Math.max(hh, Math.min(1080 - hh, c[1]))]; };
const OVERLAY = String.raw`(() => {
  const o = document.createElement('div'); o.style.cssText = 'position:fixed;left:0;top:0;width:1920px;height:1080px;pointer-events:none;z-index:99';
  o.innerHTML = '<svg width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible"><circle id="rip" r="0" fill="none" stroke-width="3"/>' +
    '<g id="cur" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))"><path d="M0 0L0 17.5L4.3 13.6L7.2 20.2L10.2 18.9L7.4 12.5L13 12.5Z" fill="#000"/><path d="M1.4 3.3L1.4 14.2L4.7 11.2L7.8 18.1L8.9 17.6L5.9 11L10.1 11Z" fill="#fff"/></g></svg>';
  document.body.appendChild(o);
  window.__ov = (s) => {
    document.getElementById('cam').style.transform = 'translate(' + (960 - s.cx * s.z) + 'px,' + (540 - s.cy * s.z) + 'px) scale(' + s.z + ')';
    const cur = document.getElementById('cur');
    if (s.cur) { cur.style.display = ''; cur.setAttribute('transform', 'translate(' + s.cur[0] + ' ' + s.cur[1] + ') scale(' + (1.9 * s.k) + ')'); } else cur.style.display = 'none';
    const r = document.getElementById('rip');
    if (s.rip) { const e = 1 - Math.pow(1 - s.rip.p, 3); r.setAttribute('cx', s.rip.x); r.setAttribute('cy', s.rip.y); r.setAttribute('r', 10 + 44 * e); r.setAttribute('fill', 'rgba(255,255,255,' + (0.2 * (1 - s.rip.p)) + ')'); r.setAttribute('stroke', 'rgba(255,255,255,' + (0.8 * (1 - s.rip.p)) + ')'); }
    else r.setAttribute('r', 0);
  };
})()`;
const TARGETS = String.raw`(() => { const c = (sel, i = 0) => { const r = document.querySelectorAll(sel)[i].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; };
  return { view: c('.view'), m: [0, 1, 2, 3, 4, 5].map((i) => c('.mode', i)), rows: [0, 1, 2, 3, 4, 5].map((i) => c('tr.row', i)), table: c('.table'), check: c('.check'), chip: c('#vchip'), band: c('#band'), hz: c('.readout') }; })()`;

export const TOUR_BEATS = { open: 0, cursorIn: 1.5, zoomView: 2.6, click1: 3.9, click2: 7.4, click3: 10.9, toTable: 14.2, tableLanded: 15.5, toCheck: 18.6, checkLanded: 20.0, backWide: 24.6, wide: 26.0, click1Again: 26.9, end: 29.0 };
function tourSpec(T) {
  const B = TOUR_BEATS, W = [960, 540], D = B.end;
  const m = T.m.map((p) => [p[0], p[1] + 6]);
  const part = [T.view[0] + 20, T.view[1] - 20];
  const tc = [T.table[0] - 30, T.table[1]], cc = [T.check[0] - 20, T.check[1] + 10];
  const rowF = (i) => [T.rows[i][0] - 60, T.rows[i][1] + 4];
  const vLow = [T.view[0], 690], vHigh = [T.view[0], 470], cyc = (tc) => [[tc - 0.35, vLow], [tc + 0.35, vLow, 'lin'], [tc + 1.45, vHigh]];
  const zKeys = [[0, 1], [B.zoomView, 1, 'lin'], [B.click1 - 0.35, 1.5], [B.click3 + 3.0, 1.5, 'lin'], [B.tableLanded, 1.95], [B.toCheck, 2.0, 'lin'], [B.checkLanded, 1.9], [B.backWide, 1.95, 'lin'], [B.wide, 1], [D, 1, 'lin']];
  const cKeys = [[0, W], [B.zoomView, W, 'lin'], ...cyc(B.click1), [B.click2 - 1.35, vHigh, 'lin'], ...cyc(B.click2), [B.click3 - 1.35, vHigh, 'lin'], ...cyc(B.click3), [B.toTable, vHigh, 'lin'], [B.tableLanded, tc], [B.toCheck, [tc[0], tc[1] + 12], 'lin'], [B.checkLanded, cc], [B.backWide, [cc[0] + 8, cc[1]], 'lin'], [B.wide, W], [D, W, 'lin']];
  const curKeys = [[B.cursorIn, [1240, 1130]], [B.zoomView + 0.3, part], [B.click1 - 0.15, m[0]], [B.click1 + 0.5, m[0], 'lin'], [B.click1 + 1.6, [part[0] - 60, part[1] + 60]], [B.click2 - 1.0, [part[0] + 40, part[1] + 10], 'sine'], [B.click2 - 0.15, m[1]], [B.click2 + 0.5, m[1], 'lin'],
    [B.click2 + 1.6, [part[0] + 70, part[1] - 40]], [B.click3 - 1.0, [part[0] - 20, part[1] + 50], 'sine'], [B.click3 - 0.15, m[2]], [B.click3 + 0.5, m[2], 'lin'], [B.click3 + 1.6, [part[0] + 30, part[1] + 20]], [B.toTable, [part[0] + 90, part[1] - 30], 'sine'],
    [B.tableLanded, rowF(0)], [B.tableLanded + 0.5, rowF(0), 'lin'], [B.toCheck - 0.2, rowF(5), 'sine'], [B.checkLanded - 0.2, [T.band[0] + 10, T.band[1] + 70]], [B.checkLanded + 0.5, [T.band[0] + 10, T.band[1] + 70], 'lin'], [B.checkLanded + 2.2, [T.chip[0] + 40, T.chip[1] + 16]], [B.backWide, [T.chip[0] + 110, T.chip[1] + 30], 'sine'],
    [B.click1Again - 0.15, m[0]], [B.click1Again + 0.5, m[0], 'lin'], [D, [part[0] - 30, part[1] + 130], 'io']];
  const clicks = [B.click1, B.click2, B.click3, B.click1Again];
  return { D, spec: (t) => {
    const z = kf(t, zKeys), c = clampCam(z, kf(t, cKeys));
    let cur = t < B.cursorIn ? null : kf(t, curKeys);
    if (cur) cur = [cur[0] + 2.4 * Math.sin(t * 1.9), cur[1] + 1.7 * Math.sin(t * 2.7 + 1)];
    const toS = (p) => [(p[0] - c[0]) * z + 960, (p[1] - c[1]) * z + 540];
    const k = clicks.some((tc) => t > tc - 0.06 && t < tc + 0.08) ? 0.86 : 1;
    const rc = clicks.find((tc) => t >= tc && t < tc + 0.42);
    const click = clicks.find((tc) => t >= tc && t - 1 / FPS < tc);
    const s = cur ? toS(cur) : null;
    return { z, cx: c[0], cy: c[1], cur: s, k, rip: rc !== undefined && s ? { x: s[0], y: s[1], p: (t - rc) / 0.42 } : null, click };
  } };
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-color-profile=srgb'] });
const list = which === 'all' ? Object.keys(CLIPS) : [which];
for (const name of list) {
  const [scene, out] = CLIPS[name];
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('pageerror:', e.message));
  if (scene) {
    await page.goto('file://' + join(HERE, '.build', 'clips.html') + '?scene=' + scene);
    await page.waitForFunction('window.__ready === true');
    const D = await page.evaluate('window.__dur');
    await run(page, name, out, D, (t) => page.evaluate((t) => window.__frame(t), t));
  } else {
    await page.clock.install({ time: 0 });
    await page.goto('file://' + join(ROOT, 'run', 'modal_report.html'));
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(OVERLAY);
    const T = await page.evaluate(TARGETS);
    const { D, spec } = tourSpec(T);
    let last = null;
    await run(page, name, out, D, async (t) => {
      const s = spec(t);
      await page.evaluate((s) => window.__ov(s), s);
      if (s.cur) { const m = s.cur.map((v) => Math.round(v * 10) / 10); if (!last || m[0] !== last[0] || m[1] !== last[1]) { await page.mouse.move(m[0], m[1]); last = m; }
        if (s.click !== undefined) { await page.mouse.down(); await page.mouse.up(); } }
      await page.clock.runFor(STEP);
    });
  }
  await ctx.close();
}
await browser.close();
