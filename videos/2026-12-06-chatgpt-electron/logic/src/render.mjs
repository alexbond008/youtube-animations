#!/usr/bin/env node
// Frame-stepped renderer: loads index.html?scene=<name> in headless Chromium, calls drawFrame(t)
// for every frame at 30000/1001 fps, pipes PNGs into ffmpeg (H.264 CRF 14, yuv420p, bt709).
//   nice -n 10 node render.mjs into_core            # full clip  -> ../into_core_1080p.mp4
//   node render.mjs into_core --stills=1,2.5,8      # QA stills  -> ../qa/into_core_t2.5.png
// Env: FFMPEG (default "ffmpeg"), CHROME (default: Playwright's cached headless shell).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ASSET = path.resolve(HERE, '..');
const FPS_NUM = 30000, FPS_DEN = 1001, FPS = FPS_NUM / FPS_DEN;
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

// Total clip durations (s). The last 1 s holds the final animated frame.
const DUR = { into_core: 19.5, gates_adder: 22.0, cmos_switch: 27.0, binary_multiply: 16.5, nmos_electrons: 21.0 };

const args = process.argv.slice(2);
const scene = args.find((a) => !a.startsWith('--'));
const stillsArg = (args.find((a) => a.startsWith('--stills=')) || '').slice(9);
if (!scene || !DUR[scene]) { console.error('scene must be one of', Object.keys(DUR).join(', ')); process.exit(1); }

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  try { const p = chromium.executablePath(); if (p && fs.existsSync(p)) return p; } catch {}
  const cache = path.join(os.homedir(), process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright');
  const dirs = fs.existsSync(cache) ? fs.readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell')).sort().reverse() : [];
  for (const d of dirs) {
    const root = path.join(cache, d);
    for (const sub of fs.readdirSync(root)) {
      const cand = path.join(root, sub, 'chrome-headless-shell');
      if (fs.existsSync(cand)) return cand;
    }
  }
  const sys = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
  return sys.find((p) => fs.existsSync(p));
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(HERE, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(HERE) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await chromium.launch({ executablePath: findChrome(), args: ['--force-color-profile=srgb', '--disable-lcd-text'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
await page.goto(`http://127.0.0.1:${port}/index.html?scene=${scene}`);
await page.waitForFunction(() => window.READY === true, null, { timeout: 30000 });

const total = DUR[scene];
const animEnd = total - 1.0;
const shot = async (t) => { await page.evaluate((tt) => window.drawFrame(tt), t); return page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1920, height: 1080 } }); };

if (stillsArg) {
  fs.mkdirSync(path.join(ASSET, 'qa'), { recursive: true });
  for (const s of stillsArg.split(',').map(Number)) {
    const buf = await shot(Math.min(s, animEnd));
    const out = path.join(ASSET, 'qa', `${scene}_t${s.toFixed(1)}.png`);
    fs.writeFileSync(out, buf); console.log('still', out);
  }
} else {
  const out = path.join(ASSET, `${scene}_1080p.mp4`);
  const ff = spawn(FFMPEG, [
    '-y', '-v', 'error', '-f', 'image2pipe', '-framerate', `${FPS_NUM}/${FPS_DEN}`, '-c:v', 'png', '-i', '-',
    '-an', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
    '-movflags', '+faststart', out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((r) => ff.on('close', r));
  const N = Math.round(total * FPS);
  let held = null;
  for (let n = 0; n < N; n++) {
    const t = n / FPS;
    let buf;
    if (t >= animEnd) { if (!held) held = await shot(animEnd); buf = held; } else buf = await shot(t);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (n % 30 === 0) process.stdout.write(`\r${scene} ${n}/${N}   `);
  }
  ff.stdin.end();
  const code = await done;
  process.stdout.write('\n');
  if (code !== 0) { console.error('ffmpeg failed'); process.exit(1); }
  console.log('video', out);
}
await browser.close();
server.close();
