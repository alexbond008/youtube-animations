// Shared by render.mjs and tour.mjs: browser launch, frame stepping, encode.
import { chromium } from 'playwright-core'; import fs from 'node:fs'; import os from 'node:os'; import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
export const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..');
export const FPS = 30000 / 1001, HOLD = 30;
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const SYS_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export async function launch() { // CHROME env, else playwright's headless shell, else the system Google Chrome
  if (process.env.CHROME) return chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--allow-file-access-from-files'] });
  try { return await chromium.launch({ headless: true, args: ['--allow-file-access-from-files'] }); }
  catch { return chromium.launch({ executablePath: SYS_CHROME, headless: true, args: ['--allow-file-access-from-files'] }); } }
export const framesDir = name => { const d = join(process.env.FRAMES_DIR || join(os.tmpdir(), 'p2_amp_frames'), name); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); return d; };
export const fname = (dir, f) => join(dir, `f_${String(f).padStart(5, '0')}.png`);
export function encode(dir, N, out) { // N motion frames + 1 s held last frame, H.264 crf 14, bt709
  for (let f = N; f < N + HOLD; f++) fs.copyFileSync(fname(dir, N - 1), fname(dir, f));
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-framerate', '30000/1001', '-i', join(dir, 'f_%05d.png'),
    '-vf', 'scale=1920:1080:flags=lanczos:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0',
    '-an', '-movflags', '+faststart', join(ROOT, out)]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('done', out, ((N + HOLD) / FPS).toFixed(2) + ' s'); }
export const qaArg = () => { const i = process.argv.indexOf('--qa'); return i > 0 ? process.argv[i + 1].split(',').map(Number) : null; };
