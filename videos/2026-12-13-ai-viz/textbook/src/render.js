// Frame-stepped headless Chrome render of the four "textbook before" clips.
// Usage: node render.js <transformer|motor|control|plot|all> [--qa]   (QA_T="0.5,1.5,4" picks still times)
// The plot clip needs its matplotlib frames first:  uv run --no-project --with matplotlib --with seaborn python plot.py
const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FRAMES = process.env.FRAMES_DIR || path.join(os.tmpdir(), 'textbook_frames');
const OUT = path.resolve(__dirname, '..');
const FPS = 30000 / 1001, HOLD = 30;
const clips = {
  transformer: { out: 'transformer_textbook_1080p.mp4', D: 6.0 },
  motor: { out: 'motor_textbook_1080p.mp4', D: 6.0 },
  control: { out: 'control_textbook_1080p.mp4', D: 6.0 },
  plot: { out: 'matplotlib_plot_1080p.mp4', D: 6.0 },
};

(async () => {
  const which = process.argv[2] || 'all', qaOnly = process.argv.includes('--qa');
  const launch = { headless: true, args: ['--allow-file-access-from-files'] };
  if (fs.existsSync(CHROME)) launch.executablePath = CHROME; // else playwright's own headless shell
  const browser = await chromium.launch(launch);
  for (const name of which === 'all' ? Object.keys(clips) : [which]) {
    const clip = clips[name], N = Math.round(clip.D * FPS);
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.on('pageerror', e => console.error('page error:', e.message));
    await page.goto('file://' + path.join(__dirname, 'page.html') + '?s=' + name);
    await page.evaluate(() => window.ready);
    const dir = path.join(FRAMES, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const list = qaOnly ? (process.env.QA_T || '0.5,1.5,3,4.5').split(',').map(s => Math.round(+s * FPS)) : [...Array(N).keys()];
    for (const f of list) {
      await page.evaluate(t => window.draw(t), f / FPS);
      await page.screenshot({ path: path.join(dir, `f_${String(f).padStart(4, '0')}.png`) });
    }
    await ctx.close();
    if (qaOnly) { console.log('qa frames in', dir); continue; }
    for (let f = N; f < N + HOLD; f++) fs.copyFileSync(path.join(dir, `f_${String(N - 1).padStart(4, '0')}.png`), path.join(dir, `f_${String(f).padStart(4, '0')}.png`));
    execFileSync('nice', ['-n', '10', FFMPEG, '-y', '-loglevel', 'error', '-framerate', '30000/1001', '-i', path.join(dir, 'f_%04d.png'),
      '-vf', 'scale=1920:1080:flags=lanczos:out_color_matrix=bt709,format=yuv420p', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p',
      '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0', '-movflags', '+faststart', path.join(OUT, clip.out)]);
    fs.rmSync(dir, { recursive: true, force: true });
    console.log('done', clip.out, ((N + HOLD) / FPS).toFixed(2) + ' s');
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
