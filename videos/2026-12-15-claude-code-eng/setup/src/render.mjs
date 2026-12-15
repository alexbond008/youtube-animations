// Frame-stepped headless Chrome renderer -> ffmpeg (H.264 CRF 14, bt709, 29.97 fps).
// Each scene file defines window.render(t), window.DURATION (content seconds) and window.ready.
// The last content frame is held for an extra 1 s.
// Usage:
//   node render.mjs --scene pattern.html --out ../setup_pattern_1080p.mp4
//   node render.mjs --scene pattern.html --stills 1,4.5,7 --stilldir ../qa --prefix pattern
//   node render.mjs --scene disciplines.html --query notext=1 --out ../hook_disciplines_notext_1080p.mp4
// Env: CHROME (browser binary; falls back to the playwright headless shell, then system Google Chrome), FFMPEG (default "ffmpeg").
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const W = 1920, H = 1080;
const scene = opt('scene'), out = opt('out'), stills = opt('stills'), query = opt('query', '');
const here = path.dirname(fileURLToPath(import.meta.url));
const FR = 1001 / 30000, HOLD = 1.0;

const launchArgs = ['--force-color-profile=srgb', '--font-render-hinting=none', '--allow-file-access-from-files'];
async function launch() {
  if (process.env.CHROME) return chromium.launch({ executablePath: process.env.CHROME, args: launchArgs });
  try { return await chromium.launch({ args: launchArgs }); } catch { return chromium.launch({ channel: 'chrome', args: launchArgs }); }
}
const browser = await launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(here, scene)).href + (query ? '?' + query : ''));
await page.evaluate(() => window.ready);
const dur = await page.evaluate(() => window.DURATION);

async function shot(t) {
  await page.evaluate((t) => window.render(t), t);
  return page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: W, height: H } });
}

if (stills) {
  const dir = opt('stilldir', path.join(here, '..', 'qa'));
  const prefix = opt('prefix', 'frame');
  fs.mkdirSync(dir, { recursive: true });
  for (const s of stills.split(',')) {
    const t = +s;
    const name = `${prefix}_${t.toFixed(2).replace('.', 'p')}.png`;
    fs.writeFileSync(path.join(dir, name), await shot(t));
    console.log('wrote', name);
  }
} else {
  const n = Math.round(dur / FR), hold = Math.round(HOLD / FR);
  const ff = spawn(process.env.FFMPEG || 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30000/1001', '-i', '-',
    '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p',
    '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
    '-r', '30000/1001', '-an', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const write = async (b) => { if (!ff.stdin.write(b)) await new Promise(r => ff.stdin.once('drain', r)); };
  let last;
  for (let i = 0; i < n; i++) {
    last = await shot(i * FR);
    await write(last);
    if (i % 150 === 0) console.log(`frame ${i}/${n}`);
  }
  for (let i = 0; i < hold; i++) await write(last);
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  console.log('done', out, n + hold, 'frames', ((n + hold) * FR).toFixed(2) + ' s');
}
await browser.close();
