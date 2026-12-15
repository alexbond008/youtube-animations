// Builds (1) ../run/naca0012_cfd.html, the self-contained interactive page, and (2) data/data.js for the animation scenes,
// from the solver output in ../run (results.json, fields.json, mesh.json, run_log.txt).   node build.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const HERE = dirname(fileURLToPath(import.meta.url)), RUN = join(HERE, '..', 'run');
const rd = (f) => fs.readFileSync(f, 'utf8');
const results = JSON.parse(rd(join(RUN, 'results.json'))), fields = rd(join(RUN, 'fields.json')), mesh = rd(join(RUN, 'mesh.json'));
const font = (file, family, weight) => `@font-face { font-family: '${family}'; font-weight: ${weight}; src: url(data:font/woff2;base64,${fs.readFileSync(join(HERE, 'fonts', file)).toString('base64')}) format('woff2'); }`;
const fonts = [font('Inter-Medium.woff2', 'Inter', 500), font('Inter-SemiBold.woff2', 'Inter', 600), font('Inter-Bold.woff2', 'Inter', 700), font('Inter-ExtraBold.woff2', 'Inter', 800),
  font('JetBrainsMono-Medium.woff2', 'JetBrains Mono', 500), font('JetBrainsMono-Medium.woff2', 'JetBrains Mono', 600)].join('\n');
// the page only needs the summary, the verdict and per-angle surface Cp + outline
const slim = { ...results, detail: results.detail.map((d) => ({ surface_cp: d.surface_cp, outline_wind: d.outline_wind })) };
const html = rd(join(HERE, 'page', 'template.html')).replace('/*__FONTS__*/', () => fonts).replace('/*__LIB__*/', () => rd(join(HERE, 'lib', 'cfd.js')))
  .replace('/*__RESULTS__*/null', () => JSON.stringify(slim)).replace('/*__FIELDS__*/null', () => fields);
fs.writeFileSync(join(RUN, 'naca0012_cfd.html'), html);
fs.mkdirSync(join(HERE, 'data'), { recursive: true });
fs.writeFileSync(join(HERE, 'data', 'data.js'), 'window.CFD_DATA = { results: ' + JSON.stringify(results) + ',\n fields: ' + fields + ',\n mesh: ' + mesh + ',\n log: ' + JSON.stringify(rd(join(RUN, 'run_log.txt'))) + ' };\n');
console.log('page', (html.length / 1e6).toFixed(2), 'MB; data.js', (fs.statSync(join(HERE, 'data', 'data.js')).size / 1e6).toFixed(2), 'MB');
