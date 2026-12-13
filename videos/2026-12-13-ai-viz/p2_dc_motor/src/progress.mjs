// node src/progress.mjs NN  → run/progress/NN.png (1920x1080), page at its current build
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { FIT } from './layout.js';
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const nn = process.argv[2] || '00';
const extra = process.argv[3] || '';
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.goto('file://' + join(ROOT, 'run', 'dc-motor.html'));
await page.evaluate(FIT);
if (extra === 'apart') { await page.evaluate(() => window.__motor.setApart(true)); await page.waitForTimeout(2600); }
await page.waitForTimeout(1200);
await page.screenshot({ path: join(ROOT, 'run', 'progress', nn + '.png') });
await browser.close();
console.log('progress', nn);
