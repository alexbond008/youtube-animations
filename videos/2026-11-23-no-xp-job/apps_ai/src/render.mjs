// Frame-stepped headless Chrome renderer for scene.html (deterministic render(t)).
// Usage (from this folder):
//   node render.mjs --scene void       --out ../apps_void_1080p.mp4
//   node render.mjs --scene void_short --out ../apps_void_short_1080p.mp4
//   node render.mjs --scene ai         --out ../ai_vs_ai_1080p.mp4
//   node render.mjs --scene f2f        --out ../face_to_face_1080p.mp4
//   node render.mjs --scene ai --stills 1.1,2.6,5.0 --stilldir ../qa --prefix ai
// Env: CHROME = Chromium / headless-shell executable (required), FFMPEG (default "ffmpeg"),
//      PW = optional path to playwright-core (default: local node_modules, see package.json).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'playwright-core');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const W = +opt('w', 1920), H = +opt('h', 1080);
const scene = opt('scene', 'void');
const out = opt('out');
const stills = opt('stills');
const here = path.dirname(fileURLToPath(import.meta.url));
const FR = 1001 / 30000;
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--force-color-profile=srgb', '--font-render-hinting=none'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(path.join(here, 'scene.html')).href + `?w=${W}&h=${H}&scene=${scene}`);
await page.evaluate(() => window.ready);
const dur = await page.evaluate(() => window.DURATION);

async function shot(t) {
  await page.evaluate((t) => window.render(t), t);
  return page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: W, height: H } });
}

if (stills) {
  const dir = opt('stilldir', path.join(here, '..', 'qa'));
  const prefix = opt('prefix', scene);
  fs.mkdirSync(dir, { recursive: true });
  for (const s of stills.split(',')) {
    const t = +s;
    fs.writeFileSync(path.join(dir, `${prefix}_${t.toFixed(2).replace('.', 'p')}.png`), await shot(t));
  }
  console.log('stills done');
} else {
  const n = Math.round(dur / FR);
  const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30000/1001', '-i', '-',
    '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p',
    '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv',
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
