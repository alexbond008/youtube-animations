// quick still of the interactive page: node shot.mjs out.png [fixed] [lvl]
import { launch, ROOT } from './common.mjs'; import { join } from 'node:path';
const b = await launch(), p = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
p.on('pageerror', e => console.error(e)); p.on('console', m => m.type() === 'error' && console.error(m.text()));
await p.goto('file://' + join(ROOT, 'page', 'index.html')); await p.waitForTimeout(2200);
if (process.argv[3] === 'fixed') await p.click('#t-fixed');
if (process.argv[4]) { const r = await p.evaluate(() => { const r = document.getElementById('track').getBoundingClientRect(); return [r.left, r.top + 28, r.width]; }); await p.mouse.move(r[0] + r[2] * 0.11, r[1]); await p.mouse.down(); await p.mouse.move(r[0] + r[2] * +process.argv[4], r[1], { steps: 8 }); await p.mouse.up(); }
await p.mouse.move(1150, 300); await p.waitForTimeout(100);
await p.screenshot({ path: process.argv[2] }); await b.close();
