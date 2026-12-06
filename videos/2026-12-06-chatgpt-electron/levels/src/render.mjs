// Frame-stepped render of one clip.
// node render.mjs <down|up|stat> <out.mp4> [--notext] [--qa dir t1,t2,...] [--stills-only]
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const [clip, out] = args;
const notext = args.includes('--notext'), stillsOnly = args.includes('--stills-only');
const qi = args.indexOf('--qa');
const qaDir = qi > 0 ? args[qi + 1] : null, qaTimes = qi > 0 ? args[qi + 2].split(',').map(Number) : [];
const FPS = 30000 / 1001, HOLD = 30;

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(os.homedir(), process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright');
  const sys = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
  if (!fs.existsSync(cache)) { for (const p of sys) if (fs.existsSync(p)) return p; }
  for (const d of fs.readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().reverse()) {
    for (const sub of ['chrome-headless-shell-mac-arm64/chrome-headless-shell', 'chrome-headless-shell-mac-x64/chrome-headless-shell', 'chrome-headless-shell-linux64/chrome-headless-shell']) {
      const exe = path.join(cache, d, sub); if (fs.existsSync(exe)) return exe;
    }
  }
  for (const p of sys) if (fs.existsSync(p)) return p;
  throw new Error('No headless Chromium found: set CHROME=/path/to/chrome');
}
const browser = await chromium.launch({ headless: true, executablePath: findChrome() });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text()); });
page.on('pageerror', e => { console.error('[pageerror]', e.message); process.exitCode = 1; });
await page.goto(`file://${here}/index.html?clip=${clip}&text=${notext ? 0 : 1}`);
const dur = await page.evaluate(() => window.ready);
const frames = Math.round(dur * FPS);
const shot = async t => { await page.evaluate(t => window.renderAt(t), t); return page.screenshot({ type: 'png' }); };
if (qaDir) fs.mkdirSync(qaDir, { recursive: true });
if (stillsOnly) {
  for (const t of qaTimes) fs.writeFileSync(path.join(qaDir, `${clip}${notext ? '_nt' : ''}_${t.toFixed(2)}.png`), await shot(t));
  await browser.close(); process.exit(0);
}
const qaFrames = new Map(qaTimes.map(t => [Math.min(frames - 1, Math.round(t * FPS)), t]));
const ff = spawn(process.env.FFMPEG || 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30000/1001', '-c:v', 'png', '-i', '-',
  '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', '30000/1001', '-movflags', '+faststart', out],
  { stdio: ['pipe', 'inherit', 'inherit'] });
const write = async buf => { if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); };
let last;
for (let i = 0; i < frames; i++) {
  last = await shot(i / FPS);
  if (qaFrames.has(i)) fs.writeFileSync(path.join(qaDir, `frame_${clip}${notext ? '_nt' : ''}_${qaFrames.get(i).toFixed(2)}.png`), last);
  await write(last);
  if (i % 60 === 0) console.error(`${clip}${notext ? ' notext' : ''}: frame ${i}/${frames}`);
}
for (let k = 0; k < HOLD; k++) await write(last);
ff.stdin.end();
await new Promise(r => ff.on('close', r));
await browser.close();
console.error('done', out, frames + HOLD, 'frames');
