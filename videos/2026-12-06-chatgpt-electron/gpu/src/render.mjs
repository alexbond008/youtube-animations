// Frame-stepped headless Chromium renderer for the gpu scenes.
// Usage (from this folder, after `npm i`):
//   node render.mjs --scene cpu_vs_gpu --out ../cpu_vs_gpu_1080p.mp4
//   node render.mjs --scene cpu_vs_gpu --stills 1,12,24 --stilldir ../qa
// Env: CHROME = Chromium / headless-shell binary (default: newest playwright headless shell in the
//      user's ms-playwright cache, else system Google Chrome), FFMPEG (default "ffmpeg").
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const scene = opt('scene');
if (!scene) { console.error('--scene required'); process.exit(1); }
const out = opt('out'), stills = opt('stills');
const here = path.dirname(fileURLToPath(import.meta.url));
const FR = 1001 / 30000, W = 1920, H = 1080;

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const roots = [path.join(os.homedir(), 'Library/Caches/ms-playwright'), path.join(os.homedir(), '.cache/ms-playwright')];
  for (const r of roots) {
    if (!fs.existsSync(r)) continue;
    const dirs = fs.readdirSync(r).filter(d => d.startsWith('chromium_headless_shell-')).sort().reverse();
    for (const d of dirs) for (const sub of fs.readdirSync(path.join(r, d))) {
      const exe = path.join(r, d, sub, process.platform === 'win32' ? 'chrome-headless-shell.exe' : 'chrome-headless-shell');
      if (fs.existsSync(exe)) return exe;
    }
  }
  const sys = { darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', linux: '/usr/bin/google-chrome' }[process.platform];
  if (sys && fs.existsSync(sys)) return sys;
  return undefined; // let playwright decide
}

const browser = await chromium.launch({ executablePath: findChrome(), args: ['--force-color-profile=srgb', '--font-render-hinting=none'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('PAGE ERROR', e.message));
page.on('console', m => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
await page.goto(pathToFileURL(path.join(here, 'scene.html')).href + `?s=${scene}`);
await page.waitForFunction(() => window.ready);
await page.evaluate(() => window.ready);
const dur = await page.evaluate(() => window.DURATION);

async function shot(t) {
  await page.evaluate((t) => window.render(t), t);
  return page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: W, height: H } });
}

if (stills) {
  const dir = opt('stilldir', path.join(here, '..', 'qa'));
  fs.mkdirSync(dir, { recursive: true });
  for (const s of stills.split(',')) {
    const t = +s, name = `${scene}_${t.toFixed(2).replace('.', 'p')}.png`;
    fs.writeFileSync(path.join(dir, name), await shot(t));
    console.log('wrote', path.join(dir, name));
  }
} else {
  const n = Math.round(dur / FR);
  const ff = spawn(process.env.FFMPEG || 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30000/1001', '-i', '-',
    '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p',
    '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
    '-r', '30000/1001', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) {
    const buf = await shot(i * FR);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log(`${scene} frame ${i}/${n}`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  console.log('done', out, n, 'frames');
}
await browser.close();
