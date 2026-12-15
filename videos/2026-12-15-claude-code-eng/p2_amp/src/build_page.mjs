// Builds the self-contained interactive page (no CDN, fonts inlined): page/index.html
import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..');
const b64 = f => fs.readFileSync(join(HERE, 'fonts', f)).toString('base64');
const face = (fam, w, f) => `@font-face{font-family:'${fam}';font-weight:${w};src:url(data:font/woff2;base64,${b64(f)}) format('woff2')}`;
const fonts = [face('Inter', 500, 'Inter-Medium.woff2'), face('Inter', 600, 'Inter-SemiBold.woff2'), face('Inter', 700, 'Inter-Bold.woff2'), face('Inter', 800, 'Inter-ExtraBold.woff2'), face('JetBrains Mono', 500, 'JetBrainsMono-Medium.woff2')].join('\n');
let html = fs.readFileSync(join(HERE, 'page_template.html'), 'utf8');
html = html.replace('/*FONTS*/', () => fonts).replace('/*LIB*/', () => fs.readFileSync(join(HERE, 'lib.js'), 'utf8')).replace('/*DATA*/', () => fs.readFileSync(join(HERE, 'data.js'), 'utf8'));
fs.mkdirSync(join(ROOT, 'page'), { recursive: true }); fs.writeFileSync(join(ROOT, 'page', 'index.html'), html);
console.log('page/index.html', (html.length / 1024).toFixed(0) + ' kB');
