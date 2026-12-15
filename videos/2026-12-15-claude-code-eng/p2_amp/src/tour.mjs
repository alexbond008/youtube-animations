// p2_page_tour: frame-stepped tour of the real interactive page (page/index.html).
// The page clock is driven through window.__t; hover, slider drag and clicks are real Playwright mouse events;
// the cursor + click ripple are a screen-space overlay; the cursor-following zoom is a CSS transform on #app.
//   node tour.mjs [--qa 1,5,12]
import fs from 'node:fs'; import { join } from 'node:path';
import { launch, framesDir, fname, encode, qaArg, FPS, ROOT } from './common.mjs';
await import('./lib.js'); const { kf, clamp, E } = globalThis.L;
const D = 25.0, N = Math.round(D * FPS), QA = qaArg();
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: QA ? 1 : 2 });
await ctx.addInitScript(() => { window.__noFit = true; window.__t = 0; });
const page = await ctx.newPage(); page.on('pageerror', e => { console.error(e); process.exitCode = 1; });
await page.goto('file://' + join(ROOT, 'page', 'index.html')); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
await page.evaluate(() => {
  const o = document.createElement('div'); o.style.cssText = 'position:fixed;left:0;top:0;width:1920px;height:1080px;pointer-events:none;z-index:99';
  o.innerHTML = '<svg width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible"><circle id="rip" r="0" fill="none"/>' +
    '<g id="cur" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))"><path d="M0 0L0 17.5L4.3 13.6L7.2 20.2L10.2 18.9L7.4 12.5L13 12.5Z" fill="#000"/><path d="M1.4 3.3L1.4 14.2L4.7 11.2L7.8 18.1L8.9 17.6L5.9 11L10.1 11Z" fill="#fff"/></g></svg>';
  document.body.appendChild(o);
  window.__ov = s => { document.getElementById('app').style.transform = `translate(${960 - s.cx * s.z}px,${540 - s.cy * s.z}px) scale(${s.z})`;
    document.getElementById('cur').setAttribute('transform', `translate(${s.sx} ${s.sy}) scale(${2.0 * s.k})`);
    const r = document.getElementById('rip'); if (s.rip != null) { const e = 1 - Math.pow(1 - s.rip, 3); r.setAttribute('cx', s.sx); r.setAttribute('cy', s.sy); r.setAttribute('r', 10 + 44 * e);
      r.setAttribute('fill', `rgba(255,255,255,${0.18 * (1 - s.rip)})`); r.setAttribute('stroke', `rgba(255,255,255,${0.8 * (1 - s.rip)})`); r.setAttribute('stroke-width', 3); } else r.setAttribute('r', 0); };
});
// page-space targets, measured from the live DOM (camera at identity)
const Tg = await page.evaluate(() => { const c = id => { const r = document.querySelector(id).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; };
  return { track: c('#track'), bode: c('#bode'), cin: c('#sch-CIN'), verdict: c('#verdict'), fixed: c('#t-fixed'), wave: c('#wavecard'), bodecard: c('#bodecard') }; });
const lg = Math.log10, bx = f => Tg.bode.x + 70 + (lg(f) - lg(20)) / 3 * (1012 - 92), by = db => Tg.bode.y + 14 + (26 - db) / 28 * 320;
const sl = fr => [Tg.track.x + Tg.track.w * fr, Tg.track.cy], L100 = 2 / 18, L300 = 10 / 18;
const cinP = [Tg.cin.cx + 6, Tg.cin.cy + 26], V = Tg.verdict, fixP = [Tg.fixed.cx, Tg.fixed.cy];
// ---- keyframes (seconds)
const CAM_Z = [[0, 1], [1.8, 1, 'lin'], [3.0, 1.75], [7.2, 1.75, 'lin'], [8.7, 1.75], [15.0, 1.75, 'lin'], [16.8, 1.95], [18.5, 1.95, 'lin'], [19.5, 1.75], [21.2, 1.75, 'lin'], [22.6, 1], [25, 1, 'lin']];
const CAM_C = [[0, [960, 540]], [1.8, [960, 540], 'lin'], [3.0, [Tg.bodecard.cx, Tg.bodecard.cy]], [7.2, [Tg.bodecard.cx, Tg.bodecard.cy], 'lin'], [8.7, [Tg.wave.cx, Tg.wave.cy]], [15.0, [Tg.wave.cx, Tg.wave.cy], 'lin'],
  [16.8, [cinP[0] + 150, cinP[1] + 10]], [18.5, [cinP[0] + 150, cinP[1] + 10], 'lin'], [19.5, [V.cx, V.cy - 30]], [21.2, [V.cx, V.cy - 30], 'lin'], [22.6, [960, 540]], [25, [960, 540], 'lin']];
const CUR = [[0, [1500, 760]], [1.7, [bx(4000), by(19)], 'io'], [3.0, [bx(3000), by(20.5)], 'io'], [4.2, [bx(1000), by(20.5)], 'io'], [5.3, [bx(237), by(17.5)], 'io'], [5.8, [bx(230), by(17.3)], 'sine'],
  [6.6, [bx(82), by(14)], 'io'], [7.3, [bx(84), by(13.6)], 'sine'], [8.9, sl(L100), 'io'], [9.4, sl(L100), 'lin'], [12.0, sl(1), 'io'], [12.5, sl(1), 'lin'], [13.6, sl(L300), 'io'], [13.9, sl(L300), 'lin'], [14.6, sl(1), 'io'], [15.0, sl(1), 'lin'],
  [16.9, cinP, 'io'], [17.6, [cinP[0] + 34, cinP[1] + 18], 'sine'], [18.4, [cinP[0] + 6, cinP[1] + 4], 'sine'], [19.6, [V.x + 420, V.y + 62], 'io'], [20.4, [V.x + 560, V.y + 196], 'sine'], [21.2, [V.x + 600, V.y + 286], 'sine'],
  [22.5, fixP, 'io'], [23.0, fixP, 'lin'], [24.2, [fixP[0] - 230, fixP[1] + 170], 'io'], [25, [fixP[0] - 300, fixP[1] + 230], 'sine']];
const DOWN = 9.4, UP = 14.85, CLICK = 22.8;                       // slider press / release, click "Fixed"
const cam = t => { const z = kf(t, CAM_Z), c = kf(t, CAM_C), hw = 960 / z, hh = 540 / z; return { z, cx: clamp(c[0], hw, 1920 - hw), cy: clamp(c[1], hh, 1080 - hh) }; };
const ripAt = t => { for (const tc of [DOWN, CLICK]) if (t >= tc && t < tc + 0.42) return (t - tc) / 0.42; return null; };
const pressed = t => (t > DOWN - 0.05 && t < UP) || (t > CLICK - 0.06 && t < CLICK + 0.09);

let down = false, clicked = false;
async function step(t) {
  const c = cam(t), p = kf(t, CUR), sx = (p[0] - c.cx) * c.z + 960, sy = (p[1] - c.cy) * c.z + 540;
  await page.evaluate(([t, s]) => { window.__t = t; window.__ov(s); }, [t, { ...c, sx, sy, k: pressed(t) ? 0.86 : 1, rip: ripAt(t) }]);
  await page.mouse.move(sx, sy);
  if (!down && t >= DOWN && t < UP) { await page.mouse.down(); down = true; }
  if (down && t >= UP) { await page.mouse.up(); down = false; }
  if (!clicked && t >= CLICK) { await page.mouse.down(); await page.mouse.up(); clicked = true; }
  await page.evaluate(() => window.__render());
}
if (QA) { fs.mkdirSync(join(ROOT, 'qa'), { recursive: true }); let qi = 0;      // states depend on history, so step through every frame up to each still
  for (let f = 0; f < N && qi < QA.length; f++) { await step(f / FPS); if (f / FPS >= QA[qi] - 1e-6) { await page.screenshot({ path: join(ROOT, 'qa', `page_tour_${QA[qi].toFixed(1).padStart(4, '0')}s.png`) }); qi++; } }
  console.log('qa page_tour', QA.join(' ')); }
else { const dir = framesDir('page_tour');
  for (let f = 0; f < N; f++) { await step(f / FPS); await page.screenshot({ path: fname(dir, f) }); }
  encode(dir, N, 'p2_page_tour_1080p.mp4'); }
await browser.close();
