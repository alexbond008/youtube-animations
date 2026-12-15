// Frame-stepped render of the HTML clips: every clip page exposes window.DUR (s of motion) and window.draw(t).
//   node render.mjs <name|all> [--qa 0.5,2,4]      (--qa writes stills to ../qa instead of a video)
import fs from 'node:fs'; import { join } from 'node:path';
import { launch, framesDir, fname, encode, qaArg, FPS, HERE, ROOT } from './common.mjs';
const CLIPS = { // name -> [page, query, output]
  guitar_amp: ['guitar_amp.html', '', 'p2_guitar_amp_1080p.mp4'], parts_order: ['parts_order.html', '', 'p2_parts_order_1080p.mp4'],
  schematic: ['schematic.html', '', 'p2_schematic_1080p.mp4'], netlist: ['netlist.html', '', 'p2_netlist_1080p.mp4'],
  plots: ['plots.html', '', 'p2_plots_1080p.mp4'], run: ['run.html', '', 'p2_run_1080p.mp4'],
  hero: ['hero.html', '', 'p2_hero_1080p.mp4'], hero_notext: ['hero.html', '?notext=1', 'p2_hero_notext_1080p.mp4'],
  schematic_png: ['schematic.html', '?still=1', 'schematic.png'] };
const which = process.argv[2] || 'all', QA = qaArg();
const browser = await launch();
for (const name of which === 'all' ? Object.keys(CLIPS) : which.split(',')) {
  const [html, q, out] = CLIPS[name], still = name === 'schematic_png';
  const ctx = await browser.newContext({ viewport: still ? { width: 1960, height: 1480 } : { width: 1920, height: 1080 }, deviceScaleFactor: QA || still ? 1 : 2 });
  const page = await ctx.newPage(); page.on('pageerror', e => { console.error(name, e); process.exitCode = 1; });
  await page.goto('file://' + join(HERE, 'clips', html) + q); await page.evaluate(() => document.fonts.ready);
  await page.evaluate(async () => { for (const f of ['400 20px Inter', '500 20px Inter', '600 20px Inter', '700 20px Inter', '800 20px Inter', '400 20px "JetBrains Mono"', '500 20px "JetBrains Mono"']) await document.fonts.load(f, 'AaΩµ×'); });
  if (still) { await page.screenshot({ path: join(ROOT, out) }); console.log('done', out); await ctx.close(); continue; }
  const D = await page.evaluate(() => window.DUR), N = Math.round(D * FPS);
  if (QA) { fs.mkdirSync(join(ROOT, 'qa'), { recursive: true });
    for (const t of QA) { await page.evaluate(t => window.draw(t), Math.min(t, (N - 1) / FPS)); await page.screenshot({ path: join(ROOT, 'qa', `${name}_${t.toFixed(1).padStart(4, '0')}s.png`) }); }
    console.log('qa', name, QA.join(' ')); await ctx.close(); continue; }
  const dir = framesDir(name);
  for (let f = 0; f < N; f++) { await page.evaluate(t => window.draw(t), f / FPS); await page.screenshot({ path: fname(dir, f) }); }
  await ctx.close(); encode(dir, N, out);
}
await browser.close();
