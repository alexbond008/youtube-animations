// Step 1 of setup_site: capture the public Claude Code product page as full-page PNG chunks (no recording, no clicks).
// Usage: node capture.mjs   -> $STATES_DIR (default ./.states): site_<i>.png + states.js
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const STATES = process.env.STATES_DIR || path.join(here, '.states');
fs.mkdirSync(STATES, { recursive: true });
const URL_ = process.env.SITE_URL || 'https://claude.com/product/claude-code';
const DSF = +(process.env.DSF || 2), VW = 1920, VH = 1080, CH = 1500;
// cookie banner is hidden with CSS only; nothing is clicked.
const CSS = `
  *{scroll-behavior:auto!important;caret-color:transparent!important}
  ::-webkit-scrollbar{display:none!important} html{scrollbar-width:none!important}
  [class*="ConsentBanner" i],[class*="cookie" i],[id*="cookie" i],[class*="consent" i],[id*="consent" i],.cb-root{display:none!important}
`;
const launch = async () => { try { return await chromium.launch({ executablePath: process.env.CHROME || undefined, headless: true }); }
  catch { return await chromium.launch({ channel: 'chrome', headless: true }); } };
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, colorScheme: 'dark', locale: 'en-GB' });
const p = await ctx.newPage();
const r = await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 90000 });
if (r.status() >= 400) throw new Error(URL_ + ' -> ' + r.status());
await p.waitForTimeout(4000);
await p.addStyleTag({ content: CSS });
let H = await p.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < H; y += 600) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(250); }
await p.evaluate(() => scrollTo(0, 0)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1500);
H = await p.evaluate(() => document.documentElement.scrollHeight);
const rects = await p.evaluate(() => {
  const out = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) { const n = tw.currentNode, s = n.nodeValue.trim(), e = n.parentElement;
    if (!e || !/install\.sh|^Download|macOS/.test(s) || s.length > 90) continue;
    const q = e.getBoundingClientRect(); if (q.width < 1) continue;
    out.push({ text: s, x: q.x, y: q.y + scrollY, w: q.width, h: q.height }); }
  return out; });
const MAXH = +(process.env.MAX_H || H);
const chunks = [];
for (let y = 0, i = 0; y < Math.min(H, MAXH); y += CH, i++) { const h = Math.min(CH, H - y);
  await p.screenshot({ path: path.join(STATES, `site_${i}.png`), fullPage: true, clip: { x: 0, y, width: VW, height: h } });
  chunks.push({ src: `site_${i}.png`, y0: y, h }); }
fs.writeFileSync(path.join(STATES, 'states.js'), 'window.STATES = ' + JSON.stringify({ url: URL_, H, dsf: DSF, chunks, rects }, null, 1) + ';\n');
console.log(URL_, 'H', H, chunks.length, 'chunks'); console.log(rects.map(q => JSON.stringify(q)).join('\n'));
await browser.close();
