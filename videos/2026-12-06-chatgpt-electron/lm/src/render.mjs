// Frame-stepped renderer: canvas page in headless Chromium -> PNG frames -> ffmpeg (H.264 CRF 14, bt709).
// usage: node render.mjs <clip> [--qa 1.0,5.2,...] [--workers 3]
//   clip = file name in clips/ without .js. Output: ../<clip>_1080p.mp4 (content + 1 s held last frame).
// Assets are served from a fake origin (https://lm.local/) so canvas.toDataURL is never tainted:
//   /src/...  -> this folder,  /img/... -> ../work/img (PDF renders made by py/pages.py)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const clip = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const qa = opt('--qa', null);
const workers = parseInt(opt('--workers', '3'), 10);
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  for (const b of [path.join(os.homedir(), 'Library/Caches/ms-playwright'), path.join(os.homedir(), '.cache/ms-playwright')]) {
    if (!fs.existsSync(b)) continue;
    const dirs = fs.readdirSync(b).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse();
    for (const d of dirs) for (const sub of ['chrome-headless-shell-mac-arm64/chrome-headless-shell', 'chrome-headless-shell-mac-x64/chrome-headless-shell', 'chrome-headless-shell-linux64/chrome-headless-shell']) {
      const p = path.join(b, d, sub); if (fs.existsSync(p)) return p;
    }
  }
  for (const p of ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/google-chrome']) if (fs.existsSync(p)) return p;
  return undefined;
}

const FONTS = [
  ['Inter', 'node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2', 400],
  ['Inter', 'node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2', 500],
  ['Inter', 'node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2', 600],
  ['Inter', 'node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2', 700],
  ['Inter', 'node_modules/@fontsource/inter/files/inter-latin-800-normal.woff2', 800],
  ['JetBrains Mono', 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2', 400],
  ['JetBrains Mono', 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2', 500],
  ['JetBrains Mono', 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2', 700],
  ['STIX Two Text', 'fonts/STIXTwoText.ttf', 400, 'normal'],
  ['STIX Two Text', 'fonts/STIXTwoText-Italic.ttf', 400, 'italic'],
];
const MIME = { '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.html': 'text/html', '.js': 'text/javascript' };

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.route('https://lm.local/**', (route) => {
    const u = new URL(route.request().url()).pathname;
    if (u === '/index.html') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body style="margin:0;background:#0E0E10"><canvas id="c" width="1920" height="1080"></canvas></body></html>' });
    const f = u.startsWith('/img/') ? path.join(here, '..', 'work', 'img', u.slice(5)) : path.join(here, u.replace(/^\/src\//, ''));
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'missing ' + u });
    return route.fulfill({ path: f, contentType: MIME[path.extname(f)] || 'application/octet-stream' });
  });
  await page.goto('https://lm.local/index.html');
  await page.evaluate(async (fonts) => {
    for (const [fam, f, w, st] of fonts) {
      const ff = new FontFace(fam, `url(https://lm.local/src/${f})`, { weight: String(w), style: st || 'normal' });
      await ff.load(); document.fonts.add(ff);
    }
  }, FONTS);
  const dataDir = path.join(here, 'data');
  let pre = '';
  for (const f of fs.readdirSync(dataDir).filter((f) => f.endsWith('.json')))
    pre += `window.DATA=window.DATA||{};DATA[${JSON.stringify(f.replace('.json', ''))}]=${fs.readFileSync(path.join(dataDir, f), 'utf8')};\n`;
  await page.addScriptTag({ content: pre + fs.readFileSync(path.join(here, 'lib.js'), 'utf8') + '\n' + fs.readFileSync(path.join(here, 'clips', clip + '.js'), 'utf8') +
    `\nwindow.__ctx=document.getElementById('c').getContext('2d');` +
    `\nwindow.__frame=(t)=>{const ctx=__ctx;ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,1920,1080);drawBG(ctx);CLIP.draw(ctx,t);return document.getElementById('c').toDataURL('image/png');};` });
  await page.evaluate(async () => {
    window.IMG = {};
    for (const n of (CLIP.images || [])) { const im = new Image(); im.src = `https://lm.local/img/${n}.png`; await im.decode(); IMG[n] = im; }
    if (CLIP.init) CLIP.init();
  });
  return page;
}

const browser = await chromium.launch({ executablePath: findChrome(), args: ['--force-color-profile=srgb', '--disable-lcd-text'] });
const pages = [];
for (let i = 0; i < (qa ? 1 : workers); i++) pages.push(await openPage(browser));
const dur = await pages[0].evaluate(() => CLIP.duration);
const FPS = 30000 / 1001;

if (qa) {
  const out = path.join(here, '..', 'qa'); fs.mkdirSync(out, { recursive: true });
  for (const ts of qa.split(',')) {
    const t = parseFloat(ts);
    const url = await pages[0].evaluate((t) => __frame(t), t);
    const f = path.join(out, `${clip}_${t.toFixed(2).padStart(5, '0')}s.png`);
    fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f);
  }
  await browser.close(); process.exit(0);
}

const nContent = Math.round(dur * FPS);
const nHold = 30;
const outFile = path.join(here, '..', `${clip}_1080p.mp4`);
const ff = spawn(FFMPEG, ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'png', '-framerate', '30000/1001', '-i', '-',
  '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', '-an', outFile], { stdio: ['pipe', 'inherit', 'inherit'] });
const write = (buf) => new Promise((res) => { if (!ff.stdin.write(buf)) ff.stdin.once('drain', res); else res(); });

const results = new Map(); let next = 0, done = 0; const t0 = Date.now();
let flushing = Promise.resolve(); let written = 0; let last = null;
async function flush() {
  while (results.has(written)) { const b = results.get(written); results.delete(written); last = b; await write(b); written++; }
}
async function worker(page) {
  while (true) {
    const i = next++; if (i >= nContent) return;
    const url = await page.evaluate((t) => __frame(t), i / FPS);
    results.set(i, Buffer.from(url.split(',')[1], 'base64')); done++;
    flushing = flushing.then(flush);
    if (done % 90 === 0) process.stdout.write(`\r${clip}: ${done}/${nContent} (${(done / ((Date.now() - t0) / 1000)).toFixed(1)} fps)`);
    while (results.size > 24) await new Promise((r) => setTimeout(r, 20));
  }
}
await Promise.all(pages.map(worker));
await flushing; await flush();
for (let k = 0; k < nHold; k++) await write(last);
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
await browser.close();
console.log(`\n${outFile}  ${((nContent + nHold) / FPS).toFixed(2)}s  in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
