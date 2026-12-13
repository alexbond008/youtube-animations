// Fig 1: a single-phase core-type transformer, windings cut open, with a tapped secondary.
// node build.mjs [--light]  -> transformer.html (or transformer-light.html)
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { k, G, kitScript, helpers, WIDTH, HEIGHT, PAGE_WIDTH, EXTRA_CSS } from "../common.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";

// ---- the model: ideal transformer, Vs/Vp = Ns/Np, Is/Ip = Np/Ns, load takes a constant 230 W
const VP = 230; // primary RMS volts, 50 Hz mains
const NP = 200;
const TAPS = [100, 150, 200, 250, 300, 350, 400]; // secondary turns at each tap
const POWER = 230; // W, so Ip = 1.00 A at every tap
const NS_MAX = 400;

// ---- world layout
const PLATE = { x: -156, y: -60, w: 312, d: 124, r: 8 };
const PLATE_H = 12;
const FOOT_H = 5;
const CORE = { x0: -70, x1: 70, z0: 10, z1: 120, limb: 22, y0: -16, y1: 16 };
const WIN = { x0: CORE.x0 + CORE.limb, x1: CORE.x1 - CORE.limb, z0: CORE.z0 + CORE.limb, z1: CORE.z1 - CORE.limb };
const LIMB_X = [(CORE.x0 + WIN.x0) / 2, (WIN.x1 + CORE.x1) / 2]; // -59, 59
const MEAN = { x: LIMB_X[1], z0: (CORE.z0 + WIN.z0) / 2, z1: (WIN.z1 + CORE.z1) / 2 }; // flux mean path
const FL = { lo: [WIN.z0 + 2, WIN.z0 + 4], hi: [WIN.z1 - 4, WIN.z1 - 2], r: 19 };
const COIL = { z0: FL.lo[1] + 1.2, z1: FL.hi[0] - 1.2, r: 16.5 };
const PRI_TURNS = 10; // drawn turns: one drawn turn = 20 real turns
const SEC_TURNS = 20;
const BOX_L = { x: -150, y: 10, w: 46, d: 40, r: 1.2 };
const BOX_R = { x: 104, y: 10, w: 46, d: 40, r: 1.2 };
const BOX_H = 26;
const STRIP = { x: 88, y: 16, w: 5, d: 5, z0: 26, z1: 100 };

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [CORE.x0, CORE.y0, CORE.z1], [CORE.x1, CORE.y1, CORE.z1], [0, 0, CORE.z1 + 6]],
  WIDTH,
  HEIGHT,
  { pad: 26, azimuth: 62 },
);
const { at, S, L, D, seg, poly, byDepth, faceRect } = helpers(P);
const [VX, VY] = k.towardViewer(P);
const FACING = Math.atan2(VY, VX);
const tapZ = (ns) => COIL.z0 + (ns / NS_MAX) * (COIL.z1 - COIL.z0);

// ---- base plate
function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 22))) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // ruler strip along the front edge
  const strip = { x: -92, y: PLATE.y + PLATE.d - 14, w: 184, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2, strip.y + 3.5, 0.6])], { size: 0.45 }));
  // label plate at the back
  const label = { x: -40, y: PLATE.y + 8, w: 80, d: 12, r: 1 };
  out.push(S(k.slabOf(label, 0, 0.8, P, 4), { tone: "lo", crease: "none" }));
  out.push(L(k.planOutline(k.insetPlan(label, 1.6), 0.8, P, 3), { tone: "faint" }));
  out.push(k.faceTextSvg(k.topMatrix([label.x + 5, label.y + 7.6], 0.8, P), "1 kVA · 230 V · 50 Hz", { size: 4.6, tone: "mid" }));
  out.push(D([at([label.x + 2.6, label.y + 6, 0.8]), at([label.x + label.w - 2.6, label.y + 6, 0.8])], { size: 0.4 }));
  return out.join("");
}

// core feet: two steel channels under the bottom yoke
function feet() {
  return [CORE.y0 - 7, CORE.y1 - 1]
    .map((y) => {
      const plan = { x: CORE.x0 - 10, y, w: CORE.x1 - CORE.x0 + 20, d: 8, r: 0.6 };
      return S(k.slabOf(plan, 0, CORE.z0, P, 2, 0.5), { tone: "lo" }) + D([CORE.x0 - 5, CORE.x1 + 5].map((x) => at([x, y + 4, CORE.z0])), { size: 0.5 });
    })
    .join("");
}

// laminations: one line per sheet on the top and the +x side; mitred joints on the front face
const SHEETS = 15;
const sheetY = (i) => CORE.y0 + ((i + 0.5) / SHEETS) * (CORE.y1 - CORE.y0);
function laminTop(x0, x1, z) {
  return L(Array.from({ length: SHEETS }, (_, i) => k.lineOnTop([x0, sheetY(i)], [x1, sheetY(i)], z, P)).join(""), { tone: "lo" });
}
function laminSide(x, z0, z1) {
  return L(Array.from({ length: SHEETS }, (_, i) => seg([x, sheetY(i), z0], [x, sheetY(i), z1])).join(""), { tone: "lo" });
}
const FY = CORE.y1;
function bolt(x, z) {
  return L(k.sideRing([x, FY, z], 2.2, "y", P, 16), { tone: "mid" }) + D([at([x, FY, z])], { size: 0.6, tone: "hi" });
}

// flux path in four pieces, painted with the core piece that holds it
const FLUX = {
  bottom: [[-MEAN.x, WIN.z0], [-MEAN.x, MEAN.z0], [MEAN.x, MEAN.z0], [MEAN.x, WIN.z0]],
  right: [[MEAN.x, WIN.z0], [MEAN.x, WIN.z1]],
  top: [[MEAN.x, WIN.z1], [MEAN.x, MEAN.z1], [-MEAN.x, MEAN.z1], [-MEAN.x, WIN.z1]],
  left: [[-MEAN.x, WIN.z1], [-MEAN.x, WIN.z0]],
};
const FLUX_ORDER = ["bottom", "right", "top", "left"];
const fluxScreen = {};
let fluxRun = 0;
for (const key of FLUX_ORDER) {
  const pts = FLUX[key].map(([x, z]) => at([x, FY + 0.01, z]));
  const len = pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  fluxScreen[key] = { d: k.pathOf(pts), start: fluxRun };
  fluxRun += len;
}
const fluxSvg = (key) => `<path class="gx-flux" data-flux="${key}" data-start="${fluxScreen[key].start.toFixed(1)}" d="${fluxScreen[key].d}"/>`;

function yoke(which) {
  const z = which === "bottom" ? CORE.z0 : WIN.z1;
  const plan = { x: CORE.x0, y: CORE.y0, w: CORE.x1 - CORE.x0, d: CORE.y1 - CORE.y0, r: 0.5 };
  const out = [S(k.slabOf(plan, z, CORE.limb, P, 2, 0.5), { tone: "mid" })];
  if (which === "top") out.push(laminTop(CORE.x0, CORE.x1, CORE.z1));
  out.push(laminSide(CORE.x1, z, z + CORE.limb));
  // mitred joints where the limbs meet the yoke
  const zi = which === "bottom" ? WIN.z0 : WIN.z1;
  const zo = which === "bottom" ? CORE.z0 : CORE.z1;
  out.push(L(seg([WIN.x0, FY, zi], [CORE.x0, FY, zo]) + seg([WIN.x1, FY, zi], [CORE.x1, FY, zo]) + seg([WIN.x0, FY, zi], [WIN.x1, FY, zi]), { tone: "lo" }));
  out.push(fluxSvg(which));
  out.push(bolt(-30, which === "bottom" ? z + 5 : z + CORE.limb - 5), bolt(30, which === "bottom" ? z + 5 : z + CORE.limb - 5));
  return out.join("");
}

// a helical winding around a vertical limb, split into the half behind the limb and the half in front
function helix(cx, z0, z1, r, turns, a0, bands = null) {
  const steps = Math.round(turns * 36);
  const back = [];
  const front = [];
  let prev = null;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = a0 + t * turns * Math.PI * 2;
    const p = [cx + r * Math.cos(angle), r * Math.sin(angle), z0 + t * (z1 - z0)];
    const near = Math.cos(angle - FACING) > 0;
    const band = bands ? bands.findIndex((limit) => p[2] <= limit + 1e-6) : 0;
    if (prev && prev.near === near && prev.band === band) prev.list.push(p);
    else {
      const list = prev ? [prev.list[prev.list.length - 1], p] : [p];
      prev = { near, band, list };
      (near ? front : back).push(prev);
    }
  }
  const draw = (runs) => runs.map((run) => ({ band: run.band, d: k.pathOf(run.list.map(at)) }));
  return { back: draw(back), front: draw(front), start: [cx + r * Math.cos(a0), r * Math.sin(a0), z0], end: [cx + r * Math.cos(a0 + turns * Math.PI * 2), r * Math.sin(a0 + turns * Math.PI * 2), z1] };
}
const wireRuns = (runs, tone, extra = "") => runs.map((run) => `<path class="iso-line" data-tone="${tone}" style="stroke-width:1.15"${extra ? ` data-band="${run.band}"` : ""} d="${run.d}"/>`).join("");

const LEAD = 3 * Math.PI / 4; // windings start and end facing front-left
const primary = helix(LIMB_X[0], COIL.z0, COIL.z1, COIL.r, PRI_TURNS, LEAD);
const SEC_START = Math.PI / 4;
const secondary = helix(LIMB_X[1], COIL.z0, COIL.z1, COIL.r, SEC_TURNS, SEC_START, TAPS.map(tapZ));

function limbAssembly(side) {
  const cx = LIMB_X[side];
  const x0 = side === 0 ? CORE.x0 : WIN.x1;
  const plan = { x: x0, y: CORE.y0, w: CORE.limb, d: CORE.y1 - CORE.y0, r: 0.4 };
  const coil = side === 0 ? primary : secondary;
  const out = [];
  out.push(S(k.slabOf(plan, WIN.z0, FL.lo[0] - WIN.z0, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(cx, 0, FL.r, FL.lo[0], 2, P, 48, 0.4), { tone: "lo" }));
  out.push(S(k.cylinder(cx, 0, COIL.r - 1.4, FL.lo[1], 0.6, P, 40), { tone: "lo", crease: "none" }));
  out.push(side === 0 ? wireRuns(coil.back, "lo") : wireRuns(coil.back, "lo", "band"));
  out.push(S(k.slabOf(plan, FL.lo[1], FL.hi[0] - FL.lo[1], P, 2), { tone: "mid", crease: "none", inner: (side === 1 ? laminSide(CORE.x1, FL.lo[1], FL.hi[0]) : "") }));
  out.push(fluxSvg(side === 0 ? "left" : "right"));
  out.push(side === 0 ? wireRuns(coil.front, "hi") : wireRuns(coil.front, "hi", "band"));
  out.push(S(k.cylinder(cx, 0, FL.r, FL.hi[0], 2, P, 48, 0.4), { tone: "lo" }));
  out.push(S(k.slabOf(plan, FL.hi[1], WIN.z1 - FL.hi[1], P, 2), { tone: "mid", crease: "none", inner: side === 1 ? laminSide(CORE.x1, FL.hi[1], WIN.z1) : "" }));
  return out.join("");
}

// ---- instruments: AC supply on the left, load meter on the right, each with a scope window
const SCREEN = { a0: 6, a1: 40, z0: 6, z1: 21 };
function box(plan, side) {
  const out = [];
  out.push(`<path class="iso-halo" d="${k.haloOf(plan, 0, BOX_H, P)}" style="filter:blur(5px)"/>`);
  out.push(S(k.slabOf(plan, 0, BOX_H, P, 3, 0.8), { tone: "mid", inner: L(k.sideSeam(plan, 3, P, 3), { tone: "faint" }) }));
  const fy = plan.y + plan.d;
  const x0 = plan.x + SCREEN.a0, x1 = plan.x + SCREEN.a1;
  out.push(`<path style="fill:var(--anatomy-shade-0)" d="${faceRect("y", fy, x0, x1, SCREEN.z0, SCREEN.z1)}"/>`);
  // graticule: centre line and divisions, edge to edge in the window
  const grid = [seg([x0, fy, (SCREEN.z0 + SCREEN.z1) / 2], [x1, fy, (SCREEN.z0 + SCREEN.z1) / 2])];
  for (let i = 1; i < 6; i++) grid.push(seg([x0 + (i * (x1 - x0)) / 6, fy, SCREEN.z0], [x0 + (i * (x1 - x0)) / 6, fy, SCREEN.z1]));
  out.push(L(grid.join(""), { tone: "faint" }));
  out.push(`<path class="iso-line" data-tone="hi" data-trace="${side}-v" data-free="" style="stroke-width:0.9" d=""/>`);
  out.push(`<path class="iso-line" data-tone="mid" data-trace="${side}-i" data-free="" data-dotted="" style="stroke-width:0.9;stroke-dasharray:1 1.6" d=""/>`);
  out.push(L(faceRect("y", fy, x0, x1, SCREEN.z0, SCREEN.z1), { tone: "mid" }));
  // two 4 mm terminal posts on top
  const posts = [[plan.x + 12, plan.y + 14], [plan.x + 30, plan.y + 14]];
  for (const [x, y] of byDepth(posts)) {
    out.push(S(k.cylinder(x, y, 3.2, BOX_H, 1, P, 20), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 2.4, BOX_H + 1, 4, P, 20), { tone: "mid" }));
    out.push(L(k.knurl(x, y, 2.4, BOX_H + 1, BOX_H + 5, 16, P), { tone: "lo" }));
  }
  // a knurled knob and two screws on the top
  const knob = [plan.x + plan.w - 8, plan.y + 9];
  out.push(S(k.cylinder(knob[0], knob[1], 4, BOX_H, 3, P, 28), { tone: "mid" }));
  out.push(L(k.knurl(knob[0], knob[1], 4, BOX_H, BOX_H + 3, 24, P), { tone: "lo" }));
  out.push(L(k.lineOnTop(knob, [knob[0] + 3, knob[1] - 2], BOX_H + 3, P), { tone: "hi" }));
  out.push(D(k.corners(plan, 3).map(([x, y]) => at([x, y, BOX_H])), { size: 0.45 }));
  return { svg: out.join(""), posts: posts.map(([x, y]) => [x, y, BOX_H + 5]) };
}

// tap strip beside the secondary: one terminal per tap, a wiper carriage that slides between them
function tapStrip() {
  const out = [];
  const { x, y, w, d, z0, z1 } = STRIP;
  out.push(S(k.slabOf({ x: x - 3, y: y - 3, w: w + 6, d: d + 6, r: 0.6 }, 0, 3, P, 2, 0.4), { tone: "lo" }));
  out.push(S(k.slabOf({ x, y, w, d, r: 0.4 }, 3, z1 - 3, P, 2, 0.4), { tone: "mid" }));
  const fy = y + d;
  out.push(L(seg([x + w / 2, fy, 3], [x + w / 2, fy, z1]), { tone: "faint" }));
  TAPS.forEach((ns, i) => {
    const z = tapZ(ns);
    out.push(`<g data-tap="${i}">${S(k.slabOf({ x: x + 0.6, y: fy, w: w - 1.2, d: 1.4, r: 0.3 }, z - 1.1, 2.2, P, 2), { tone: "mid" })}</g>`);
  });
  return out.join("");
}
// tap leads: from the coil's front surface out to each terminal
function tapLeads() {
  const out = [];
  const ang = SEC_START;
  TAPS.forEach((ns, i) => {
    const z = tapZ(ns);
    const from = [LIMB_X[1] + COIL.r * Math.cos(ang), COIL.r * Math.sin(ang), z];
    const to = [STRIP.x - 0.2, STRIP.y + STRIP.d * 0.6, z];
    out.push(`<g data-lead="${i}">${k.wireSvg(at(from), at(to), { via: [at([from[0] + 4, from[1] + 3, z])], tone: "lo", size: 0.6 })}</g>`);
  });
  return out.join("");
}
function wiper() {
  const { x, y, w, d } = STRIP;
  const fy = y + d + 1.4;
  const plan = { x: x - 1, y: fy, w: w + 2, d: 3, r: 0.5 };
  const out = [];
  out.push(S(k.slabOf(plan, -2.2, 4.4, P, 2, 0.4), { tone: "hi", lit: true }));
  out.push(S(k.slabOf({ x: x + w / 2 - 0.9, y: fy + 3, w: 1.8, d: 2, r: 0.3 }, -0.9, 1.8, P, 2), { tone: "mid" }));
  out.push(S(k.cylinder(x + w / 2, fy + 7, 2.4, -2.4, 4.8, P, 20), { tone: "mid" }));
  out.push(L(k.knurl(x + w / 2, fy + 7, 2.4, -2.4, 2.4, 16, P), { tone: "lo" }));
  return out.join("");
}

// ---- assemble
const left = box(BOX_L, "p");
const right = box(BOX_R, "s");
// leads run out from the winding, drop to just above the terminal, then across and down into it
const leadTo = (from, post, out) => {
  const o = [from[0] + out[0], from[1] + out[1], from[2]];
  const hz = post[2] + 7;
  return k.wireSvg(at(from), at(post), { via: [at(o), at([o[0], o[1], hz]), at([post[0], post[1], hz])], tone: "mid", size: 0.8 });
};
const pStart = primary.start, pEnd = primary.end;
const primaryLeads = leadTo(pEnd, left.posts[1], [-9, 9]) + leadTo(pStart, left.posts[0], [-13, 13]);
const sStart = secondary.start;
const commonLead = leadTo(sStart, right.posts[0], [12, 12]);
const WIPER_REST = tapZ(TAPS[2]);
const wiperOut = (z) => [STRIP.x + STRIP.w / 2, STRIP.y + STRIP.d + 1.4 + 3, z];

const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "A single-phase transformer on a base plate, its windings open to view. A laminated iron core forms a closed rectangle; the primary winding of 200 turns sits on the left limb and a tapped secondary of up to 400 turns on the right. A light dashed loop shows the alternating flux in the core. An AC supply on the left and a load meter on the right each show voltage and current traces; a wiper on the tap strip picks how many secondary turns are used.",
  body: [
    plate(),
    feet(),
    yoke("bottom"),
    limbAssembly(0),
    limbAssembly(1),
    yoke("top"),
    primaryLeads,
    left.svg,
    tapLeads(),
    tapStrip(),
    commonLead,
    right.svg,
    `<path class="iso-line" data-tone="hi" data-wiper-lead="" style="stroke-width:0.8" d=""/>`,
    `<circle class="iso-wire-end" data-wiper-end="" r="0.8" cx="${at(right.posts[1])[0].toFixed(1)}" cy="${at(right.posts[1])[1].toFixed(1)}" style="stroke:var(--anatomy-hi)"/>`,
    `<g data-part="wiper" transform="${k.translateAlong(P, [0, 0, WIPER_REST])}">${wiper()}</g>`,
  ],
});

const SCREEN_DEF = {
  p: { x0: BOX_L.x + SCREEN.a0, x1: BOX_L.x + SCREEN.a1, y: BOX_L.y + BOX_L.d },
  s: { x0: BOX_R.x + SCREEN.a0, x1: BOX_R.x + SCREEN.a1, y: BOX_R.y + BOX_R.d },
};

const live = `
const P = ${JSON.stringify(P)};
const VP = ${VP}, NP = ${NP}, POWER = ${POWER};
const TAPS = ${JSON.stringify(TAPS)};
const TAP_Z = ${JSON.stringify(TAPS.map(tapZ))};
const SCREEN = ${JSON.stringify(SCREEN)};
const SCREEN_DEF = ${JSON.stringify(SCREEN_DEF)};
const WIPER_OUT = ${JSON.stringify(wiperOut(0))};
const POST = ${JSON.stringify(right.posts[1])};
const FLUX_LEN = ${fluxRun.toFixed(1)};
const AC_HZ = 0.5; // 50 Hz shown 100 x slower
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const readout = document.querySelector("[data-readout]");
const wiperEl = svg.querySelector('[data-part="wiper"]');
const wiperLead = svg.querySelector("[data-wiper-lead]");
const flux = [...svg.querySelectorAll("[data-flux]")];
const bands = [...svg.querySelectorAll("[data-band]")];
const taps = [...svg.querySelectorAll("[data-tap] .iso-solid")];
const leads = [...svg.querySelectorAll("[data-lead] .iso-wire")];
const traces = Object.fromEntries([...svg.querySelectorAll("[data-trace]")].map((el) => [el.dataset.trace, el]));
const still = matchMedia("(prefers-reduced-motion: reduce)");
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
let tapIndex = 2, z = TAP_Z[2], clock = 0, phase = 0, fluxRun = 0;
const nearest = (zz) => TAP_Z.reduce((best, tz, i) => (Math.abs(tz - zz) < Math.abs(TAP_Z[best] - zz) ? i : best), 0);
function trace(def, amp, kind) {
  const pts = [];
  const zc = (SCREEN.z0 + SCREEN.z1) / 2, half = (SCREEN.z1 - SCREEN.z0) / 2 - 0.8;
  for (let i = 0; i <= 48; i++) {
    const f = i / 48;
    const x = def.x0 + f * (def.x1 - def.x0);
    const th = phase - (1 - f) * 2 * Math.PI * 2;
    pts.push(iso([x, def.y + 0.02, zc + amp * half * Math.sin(th)], P));
  }
  return "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
}
let shownTap = -1, shown = "";
function draw() {
  wiperEl.setAttribute("transform", translateAlong(P, [0, 0, z]));
  const oy = WIPER_OUT[1] + 4;
  const pts = [[WIPER_OUT[0], WIPER_OUT[1], z], [WIPER_OUT[0], oy, z], [POST[0], oy, z], [POST[0], POST[1], z], POST].map((p) => iso(p, P));
  wiperLead.setAttribute("d", "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L"));
  const on = nearest(z);
  const ns = TAPS[on];
  if (on !== shownTap) {
    bands.forEach((el) => el.setAttribute("data-tone", Number(el.dataset.band) <= on ? el.dataset.tone0 : "faint"));
    taps.forEach((el, i) => (i === on ? el.setAttribute("data-lit", "") : el.removeAttribute("data-lit")));
    leads.forEach((el, i) => { el.setAttribute("data-tone", i === on ? "hi" : "lo"); el.querySelector("path").setAttribute("data-tone", i === on ? "hi" : "lo"); });
    shownTap = on;
  }
  const vs = VP * ns / NP, ip = POWER / VP, is = ip * NP / ns;
  const g = gcd(NP, ns);
  const mode = ns > NP ? "STEP-UP" : ns < NP ? "STEP-DOWN" : "1 : 1 (NO STEP)";
  const html = mode + " · Np " + NP + " : Ns " + ns + " = " + NP / g + " : " + ns / g + "\\n" +
    "<i>Vs/Vp = Ns/Np</i>  Vs = " + VP + " × " + ns + "/" + NP + " = <b>" + vs.toFixed(0) + " V</b>\\n" +
    "<i>Is/Ip = Np/Ns</i>  Is = " + ip.toFixed(2) + " × " + NP + "/" + ns + " = <b>" + is.toFixed(2) + " A</b>";
  if (html !== shown) { readout.innerHTML = html; shown = html; stage.setAttribute("aria-valuetext", mode + ", " + vs.toFixed(0) + " volts, " + is.toFixed(2) + " amps"); stage.setAttribute("aria-valuenow", String(ns)); }
  // scopes: same vertical scale both sides (650 V peak fills, 2.83 A peak fills)
  const VFULL = 460 * Math.SQRT2, IFULL = 2 * Math.SQRT2;
  traces["p-v"].setAttribute("d", trace(SCREEN_DEF.p, (VP * Math.SQRT2) / VFULL, "v"));
  traces["p-i"].setAttribute("d", trace(SCREEN_DEF.p, (ip * Math.SQRT2) / IFULL, "i"));
  traces["s-v"].setAttribute("d", trace(SCREEN_DEF.s, (vs * Math.SQRT2) / VFULL, "v"));
  traces["s-i"].setAttribute("d", trace(SCREEN_DEF.s, (is * Math.SQRT2) / IFULL, "i"));
  // flux: dashes march round the core one way, then the other, as the flux alternates (it lags the voltage by 90 degrees)
  const phi = -Math.cos(phase);
  flux.forEach((el) => { el.style.strokeDashoffset = (Number(el.dataset.start) - fluxRun).toFixed(2); el.style.opacity = (0.25 + 0.75 * Math.abs(phi)).toFixed(2); });
}
bands.forEach((el) => (el.dataset.tone0 = el.getAttribute("data-tone")));
const TOUR = [[2, 2.5], [6, 4.5], [4, 3], [0, 4.5], [1, 2.5], [2, 2.5]];
let touring = !still.matches, tourClock = 0, frame = 0, last = 0, visible = false, idle = 0;
function tourTap(t) {
  const total = TOUR.reduce((s, [, d]) => s + d, 0);
  let r = t % total;
  for (const [i, d] of TOUR) { if (r < d) return i; r -= d; }
  return 2;
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  const calm = still.matches;
  if (touring) { tourClock += dt; tapIndex = tourTap(tourClock); }
  const want = TAP_Z[tapIndex];
  z = calm ? want : z + (want - z) * (1 - Math.exp(-dt / 0.22));
  if (Math.abs(want - z) < 0.01) z = want;
  if (!calm) { phase += dt * 2 * Math.PI * AC_HZ; fluxRun += dt * 34 * -Math.cos(phase) * 1.0; }
  draw();
  frame = visible && !calm ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (i) => { touring = false; tapIndex = Math.max(0, Math.min(TAPS.length - 1, i)); clearTimeout(idle); idle = setTimeout(() => { touring = !still.matches; tourClock = 0; run(); }, 3600); run(); if (still.matches) { z = TAP_Z[tapIndex]; draw(); } };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
// drag the wiper up or down the strip (it follows the pointer to the nearest tap); a click without a drag flips step-up / step-down
const TAP_SY = TAP_Z.map((tz) => iso([WIPER_OUT[0], WIPER_OUT[1], tz], P)[1]);
const svgY = (event) => { const box = svg.getBoundingClientRect(); return ((event.clientY - box.top) / box.height) * ${HEIGHT}; };
let press = null;
stage.addEventListener("pointerdown", (event) => {
  press = { x: event.clientX, y: event.clientY, offset: iso([WIPER_OUT[0], WIPER_OUT[1], z], P)[1] - svgY(event), moved: false };
  try { stage.setPointerCapture(event.pointerId); } catch (e) {}
});
stage.addEventListener("pointermove", (event) => {
  if (!press) return;
  if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 5) press.moved = true;
  if (!press.moved) return;
  const want = svgY(event) + press.offset;
  steer(TAP_SY.reduce((best, sy, i) => (Math.abs(sy - want) < Math.abs(TAP_SY[best] - want) ? i : best), 0));
});
const release = (event) => {
  if (press && !press.moved && event.type === "pointerup") steer(TAPS[tapIndex] > NP ? 0 : TAPS.length - 1);
  press = null;
};
stage.addEventListener("pointerup", release);
stage.addEventListener("pointercancel", release);
stage.addEventListener("keydown", (event) => {
  let to = null;
  if (event.key === "ArrowRight" || event.key === "ArrowUp") to = tapIndex + 1;
  if (event.key === "ArrowLeft" || event.key === "ArrowDown") to = tapIndex - 1;
  if (event.key === "Home") to = 0;
  if (event.key === "End") to = TAPS.length - 1;
  if (event.key === " " || event.key === "Enter") to = TAPS[tapIndex] > NP ? 0 : TAPS.length - 1;
  if (to === null) return;
  event.preventDefault();
  steer(to);
});
window.__xfmr = { steer, TAPS, state: () => ({ tapIndex, z, tourClock, touring, now: performance.now() }) };
draw();
`;

const plateBody = k.plateHtml({
  fig: "Fig 1",
  title: "Inside a transformer",
  hint: "Drag to move the tap · click: step-up / step-down",
  readout: "",
  keys: [
    { mark: "lit", label: "Magnetic side: alternating flux in the laminated iron core" },
    { mark: "raised", label: "Electric side: primary 200 turns, secondary tapped 100–400 turns" },
    { mark: "dotted", label: "Scope traces: voltage (solid) and current (dotted)" },
  ],
  caption:
    "AC in the primary drives an alternating flux round the iron core; the same flux links every secondary turn, so each turn gets the same volts: Vs/Vp = Ns/Np. Power in equals power out (ideal), so current goes the other way: Is/Ip = Np/Ns. Here the load takes 230 W, so Ip stays 1.00 A; AC shown 100× slower than 50 Hz.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Transformer: arrow keys move the tap; space switches between step-up and step-down" aria-valuemin="100" aria-valuemax="400" aria-valuenow="200">${svg}</div>`,
});
const name = theme === "light" ? "transformer-light.html" : "transformer.html";
const html = k.pageHtml({ title: "Inside a transformer", theme, body: plateBody, script: kitScript() + live, width: PAGE_WIDTH }).replace("</style>", EXTRA_CSS + "</style>");
writeFileSync(join(HERE, name), html);
console.log("wrote", name, (html.length / 1024).toFixed(0) + " KB");
