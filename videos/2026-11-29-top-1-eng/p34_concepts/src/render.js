// Frame-stepped renderer: loads <clip>.html, calls window.setT(t) per frame, screenshots, encodes.
// Usage: node render.js <clip|all>                 -> ../<clip>_1080p.mp4  (+1 s held last frame)
//        node render.js <clip> --qa 0,4.6,8.9       -> ../qa/<clip>_<t>.png stills only
const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const FFMPEG = process.env.FFMPEG || '/opt/homebrew/bin/ffmpeg';
const FPS = 30000 / 1001, HOLD = 30;
const CLIPS = { amplifier: 17.9, brief_vs_lazy: 21.0, scale_people: 16.7, network: 11.0 };
const OUT = path.resolve(__dirname, '..');

async function renderClip(browser, name, qaTimes) {
  const dur = CLIPS[name]; if (!dur) throw new Error('unknown clip ' + name);
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(__dirname, name + '.html'));
  await page.evaluate(async () => { await document.fonts.ready; });
  const N = Math.round(dur * FPS);
  if (qaTimes) {
    fs.mkdirSync(path.join(OUT, 'qa'), { recursive: true });
    for (const s of qaTimes) {
      const t = Math.min(+s, (N - 1) / FPS);
      await page.evaluate(t => window.setT(t), t);
      await page.screenshot({ path: path.join(OUT, 'qa', `${name}_${(+s).toFixed(2)}.png`) });
    }
    await page.close(); console.log('qa', name, qaTimes.join(',')); return;
  }
  const FR = path.join(os.tmpdir(), 'p34_frames_' + name);
  fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR, { recursive: true });
  for (let f = 0; f < N; f++) {
    await page.evaluate(t => window.setT(t), f / FPS);
    await page.screenshot({ path: path.join(FR, `f_${String(f).padStart(4, '0')}.png`) });
    if (f % 120 === 0) console.log(name, f, '/', N);
  }
  await page.close();
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-framerate', '30000/1001', '-i', path.join(FR, 'f_%04d.png'),
    '-vf', `tpad=stop_mode=clone:stop=${HOLD},scale=1920:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
    '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0',
    '-an', '-movflags', '+faststart', path.join(OUT, `${name}_1080p.mp4`)]);
  fs.rmSync(FR, { recursive: true, force: true });
  console.log('done', `${name}_1080p.mp4`, ((N + HOLD) / FPS).toFixed(2) + ' s', N + HOLD, 'frames');
}

(async () => {
  const [name, flag, list] = process.argv.slice(2);
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, headless: true, args: ['--allow-file-access-from-files'] });
  const names = name === 'all' ? Object.keys(CLIPS) : [name];
  for (const n of names) await renderClip(browser, n, flag === '--qa' ? (list || '0,2,5,8,11,15').split(',') : null);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
