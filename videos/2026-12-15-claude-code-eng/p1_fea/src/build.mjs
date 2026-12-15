// Bundles the interactive page (-> ../run/modal_report.html, one self-contained file: three.js, data and fonts inlined)
// and the clip scenes (-> .build/clips.html). No CDN, no network.
import { build } from 'esbuild';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const HERE = dirname(fileURLToPath(import.meta.url));
const font = (pkg, file, family, weight) => `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(join(HERE, 'node_modules/@fontsource', pkg, 'files', file)).toString('base64')}) format('woff2')}`;
const FONTS = [...[400, 500, 600, 700, 800].map((w) => font('inter', `inter-latin-${w}-normal.woff2`, 'Inter', w)),
  ...[400, 500, 700].map((w) => font('jetbrains-mono', `jetbrains-mono-latin-${w}-normal.woff2`, 'JetBrains Mono', w))].join('\n');
async function page(entry, css, title, out) {
  const r = await build({ entryPoints: [join(HERE, entry)], bundle: true, minify: true, format: 'iife', write: false, loader: { '.json': 'json', '.log': 'text' }, target: 'es2020', legalComments: 'none' });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  const html = `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>\n<style>\n${FONTS}\n${fs.readFileSync(join(HERE, css), 'utf8')}\n</style></head>\n<body>\n<script>${js}</script>\n</body></html>\n`;
  fs.mkdirSync(dirname(out), { recursive: true }); fs.writeFileSync(out, html);
  console.log('built', out, (html.length / 1e6).toFixed(2) + ' MB');
}
await page('page/page.js', 'page/page.css', 'Modal analysis: bracket.step', join(HERE, '..', 'run', 'modal_report.html'));
await page('clips/clips.js', 'clips/clips.css', 'p1_fea clips', join(HERE, '.build', 'clips.html'));
