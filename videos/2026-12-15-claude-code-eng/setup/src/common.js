// Shared helpers for the setup scenes (AI layer of the graphics spec).
const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 1920), H = +(Q.get('h') || 1080);
const stage = document.getElementById('stage');
stage.style.width = W + 'px'; stage.style.height = H + 'px';
const svg = document.getElementById('svg');
svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 1920 1080');

const C = {bg:'#0E0E10', card:'#16161A', border:'#2A2A30', text:'#F5F5F7', sec:'#A1A1AA',
  acc:'#D97757', blue:'#4DA3FF', green:'#3DDC97', red:'#FF5A4E', amber:'#F5B800', row:'#1C1C21', edge:'#3A3A44'};
const NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs = {}, parent = svg) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; }
function txt(parent, s, attrs) { const e = el('text', attrs, parent); e.textContent = s; return e; }
// rich text: parts = [[string, color], ...]
function rich(parent, parts, attrs) { const e = el('text', attrs, parent); for (const [s, c] of parts) { const sp = el('tspan', {fill: c}, e); sp.textContent = s; } return e; }
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, u) => a + (b - a) * u;
function bez(x1, y1, x2, y2) { return function (x) { if (x <= 0) return 0; if (x >= 1) return 1; let t = x; for (let i = 0; i < 12; i++) { const cx = 3*x1*t*(1-t)**2 + 3*x2*t*t*(1-t) + t**3 - x; const dx = 3*x1*(1-t)**2 + 6*(x2-x1)*t*(1-t) + 3*(1-x2)*t*t; if (Math.abs(dx) < 1e-6) break; t -= cx/dx; t = clamp(t); } return 3*y1*t*(1-t)**2 + 3*y2*t*t*(1-t) + t**3; }; }
const ease = bez(.2, .8, .2, 1);
const easeIO = bez(.65, 0, .35, 1);
const FR = 1001 / 30000;
const prog = (t, s, d) => clamp((t - s) / d);
const E = (t, s, d) => ease(prog(t, s, d));
const IO = (t, s, d) => easeIO(prog(t, s, d));
// entrance (10 frames) and exit (7 frames) envelope
const IN = 10 * FR, OUT = 7 * FR;
function env(t, tin, tout = 1e9) { return E(t, tin, IN) * (1 - E(t, tout, OUT)); }
function mix(a, b, u) { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const r = Math.round(lerp(A>>16, B>>16, u)), g = Math.round(lerp((A>>8)&255, (B>>8)&255, u)), bl = Math.round(lerp(A&255, B&255, u)); return '#' + ((1<<24) + (r<<16) + (g<<8) + bl).toString(16).slice(1); }
function rrect(x, y, w, h, r) { r = Math.min(r, w/2, h/2); return `M${x+r},${y}H${x+w-r}A${r},${r} 0 0 1 ${x+w},${y+r}V${y+h-r}A${r},${r} 0 0 1 ${x+w-r},${y+h}H${x+r}A${r},${r} 0 0 1 ${x},${y+h-r}V${y+r}A${r},${r} 0 0 1 ${x+r},${y}Z`; }
function circ(cx, cy, r) { return `M${cx-r},${cy}A${r},${r} 0 1 0 ${cx+r},${cy}A${r},${r} 0 1 0 ${cx-r},${cy}Z`; }
// pop transform about a centre: scale .92 -> 1
function popT(cx, cy, u, extra = '') { const s = lerp(.92, 1, u); return `translate(${cx} ${cy}) scale(${s}) translate(${-cx} ${-cy}) ${extra}`; }

const defs = el('defs');
defs.innerHTML = `
<filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="20" stdDeviation="30" flood-color="#000" flood-opacity=".55"/></filter>
<filter id="shadowS" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#000" flood-opacity=".5"/></filter>
<filter id="blur8" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="blur16" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="16"/></filter>
<radialGradient id="glowO"><stop offset="0" stop-color="${C.acc}" stop-opacity=".6"/><stop offset=".45" stop-color="${C.acc}" stop-opacity=".2"/><stop offset="1" stop-color="${C.acc}" stop-opacity="0"/></radialGradient>
<radialGradient id="glowR"><stop offset="0" stop-color="${C.red}" stop-opacity=".6"/><stop offset=".45" stop-color="${C.red}" stop-opacity=".2"/><stop offset="1" stop-color="${C.red}" stop-opacity="0"/></radialGradient>
<radialGradient id="glowG"><stop offset="0" stop-color="${C.green}" stop-opacity=".55"/><stop offset=".45" stop-color="${C.green}" stop-opacity=".18"/><stop offset="1" stop-color="${C.green}" stop-opacity="0"/></radialGradient>
<radialGradient id="glowB"><stop offset="0" stop-color="${C.blue}" stop-opacity=".45"/><stop offset="1" stop-color="${C.blue}" stop-opacity="0"/></radialGradient>
`;
const fontsReady = Promise.all(['400 20px Inter','500 20px Inter','600 20px Inter','700 20px Inter','800 20px Inter','400 20px JBM','500 20px JBM'].map(f => document.fonts.load(f))).then(() => document.fonts.ready);

// ---- extras for the setup scenes
const MONO = 0.6; // JetBrains Mono advance / font-size
const typedN = (t, t0, n, cps = 32) => Math.floor(clamp((t - t0) * cps, 0, n));
const blink = t => (Math.floor(t / 0.5) % 2 === 0) ? 1 : 0;
const show = (e, a) => { e.setAttribute('opacity', a); e.setAttribute('visibility', a <= 0.001 ? 'hidden' : 'visible'); };
// isometric projection (x right-down, y left-down, z up), returns [X, Y] in px
const ISO = (s) => (x, y, z = 0) => [(x - y) * 0.866 * s, (x + y) * 0.5 * s - z * s];
const pathOf = (pts, close = true) => 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + (close ? 'Z' : '');

// ---- line styles + tiny isometric kit (used by disciplines.html and coding_vs_eng.html)
const ST = {fill: C.card, stroke: C.text, 'stroke-width': 3.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'};
const LN = {fill: 'none', stroke: C.text, 'stroke-width': 3.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'};
const AC = {...LN, stroke: C.acc};

const poly = (g, P, pts, st = ST) => el('path', {...st, d: pathOf(pts.map(p => P(...p)))}, g);
const line = (g, P, pts, st = LN) => el('path', {...st, d: pathOf(pts.map(p => P(...p)), false)}, g);
const depth = q => q.reduce((a, p) => a + p[0] + p[1] + p[2], 0) / q.length;
// solid between two matching outlines A (far cap) and B (near cap): side quads back-to-front, then cap B
function solid(g, P, A, B, st = ST) { const quads = A.map((a, i) => { const j = (i + 1) % A.length; return [a, A[j], B[j], B[i]]; });
  quads.sort((p, q) => depth(p) - depth(q)).forEach(q => poly(g, P, q, st)); return poly(g, P, B, st); }
const prism = (g, P, xy, z0, z1, st) => solid(g, P, xy.map(([x, y]) => [x, y, z0]), xy.map(([x, y]) => [x, y, z1]), st);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const ring = (cx, cy, r, n = 40, a0 = 0, a1 = Math.PI * 2) => Array.from({length: n}, (_, k) => { const a = a0 + (a1 - a0) * k / (a1 - a0 >= 6.28 ? n : n - 1); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const at = (xy, z) => xy.map(([x, y]) => [x, y, z]);

