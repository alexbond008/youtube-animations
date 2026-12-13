// Fig 2: the journey of power from a UK power station to a house, as a model-railway diorama.
// node build.mjs [--light]  -> grid.html (or grid-light.html)
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { k, G, kitScript, helpers, WIDTH, HEIGHT, PAGE_WIDTH, EXTRA_CSS } from "../common.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";

// ---- the model: UK voltages (National Grid / DNO practice, ESQCR 230 V +10 % / -6 %)
const V_GEN = 20e3; // generator terminal voltage, typical of 11-25 kV
const STAGES = [
  { key: "gen", name: "GENERATOR", v: "20 kV", volts: V_GEN },
  { key: "gsu", name: "STEP-UP TRANSFORMER", v: "20 → 400 kV", volts: 400e3 },
  { key: "line", name: "TRANSMISSION PYLONS", v: "400 kV", volts: 400e3 },
  { key: "t1", name: "GRID SUPPLY POINT", v: "400 → 132 kV", volts: 132e3 },
  { key: "t2", name: "BULK SUPPLY POINT", v: "132 → 33 kV", volts: 33e3 },
  { key: "t3", name: "PRIMARY SUBSTATION", v: "33 → 11 kV", volts: 11e3 },
  { key: "pole", name: "POLE TRANSFORMER", v: "11 kV → 230 V", volts: 230 },
  { key: "house", name: "HOUSE", v: "230 V (216–253 V)", volts: 230 },
];
const CHAIN = ["20 kV", "400 kV", "132 kV", "33 kV", "11 kV", "230 V"];
const CHAIN_OF = { gen: 0, gsu: 1, line: 1, t1: 2, t2: 3, t3: 4, pole: 5, house: 5 };

// ---- world layout
const PLATE = { x: -362, y: -80, w: 724, d: 160, r: 8 };
const PLATE_H = 16;
const FOOT_H = 5;
const PYLONS = [-112, -14, 84];
const PYLON_Y = 0;
const ARMS = [
  { z: 76, len: 25 },
  { z: 90, len: 29 },
  { z: 104, len: 23 },
];
const INS = 9;
const GSU = { cx: -178, cy: 4.5, s: 1 };
const T1 = { cx: 140, cy: -4, s: 0.95 };
const T2 = { cx: 190, cy: -4, s: 0.72 };
const T3 = { cx: 228, cy: -4, s: 0.55 };
const POLE = [266, -2];
const HOUSE = { x: 300, y: -30, w: 50, d: 50, r: 0.6 };
const WALL_H = 34;

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [PYLONS[0], 0, 126], [PYLONS[2], 0, 126], [-258, -64, 112], [-318, -40, 70]],
  WIDTH,
  HEIGHT,
  { pad: 22, azimuth: 60 },
);
const { at, S, L, D, seg, poly, byDepth, faceRect, sag } = helpers(P);

// ---- base board
function board() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  const feet = [...k.corners(PLATE, 24), [0, PLATE.y + 24], [0, PLATE.y + PLATE.d - 24]];
  for (const [x, y] of byDepth(feet)) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid" }));
  const groove = k.insetPlan(PLATE, 5);
  out.push(L(k.planOutline(groove, 0, P), { tone: "lo" }));
  // zone borders: lines across the board from groove to groove
  for (const x of [-210, -150, 96, 246]) out.push(L(k.lineOnTop([x, groove.y], [x, groove.y + groove.d], 0, P), { tone: "faint" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  return out.join("");
}

// brass stage plates on the board's front face, one engraved value each
const PLATES = [
  { stage: "gen", x: -288, text: "20 kV" },
  { stage: "gsu", x: -180, text: "20→400 kV" },
  { stage: "line", x: -14, text: "400 kV" },
  { stage: "t1", x: 136, text: "400→132 kV" },
  { stage: "t2", x: 186, text: "→33 kV" },
  { stage: "t3", x: 222, text: "→11 kV" },
  { stage: "pole", x: 268, text: "11kV→230V" },
  { stage: "house", x: 326, text: "230 V" },
];
function plates() {
  const y = PLATE.y + PLATE.d;
  return PLATES.map((p) => {
    const w = p.text.length * 4.7 + 7;
    const plan = { x: p.x - w / 2, y, w, d: 0.9, r: 0.3 };
    const face = y + 0.9;
    return [
      S(k.slabOf(plan, -14.2, 12.4, P, 2), { tone: "lo", crease: "none" }),
      D([at([plan.x + 1.8, face, -8]), at([plan.x + w - 1.8, face, -8])], { size: 0.4 }),
      `<g data-plate="${p.stage}">${k.faceTextSvg(k.sideMatrix([p.x, face], -5.2, P, "left"), p.text, { size: 7.6, tone: "hi", anchor: "middle" })}</g>`,
    ].join("");
  }).join("");
}

// ---- zone A: power station
function station() {
  const out = [];
  // cooling tower: hyperboloid shell with an open top
  const tower = G.frameOf([-318, -40, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  const shell = (s) => 17.2 + 0.0042 * (s - 50) ** 2;
  const prof = Array.from({ length: 15 }, (_, i) => {
    const s = 2 + (i / 14) * 64;
    return [s, shell(s), 1];
  });
  out.push(S(G.solidOf([[0, 28.4], [2, 28.4], ...prof], tower, P, { smooth: { slope: (s) => 0.0084 * (s - 50), radius: shell } }), { tone: "mid", crease: "none" }));
  out.push(`<path class="gx-dark" style="fill:var(--anatomy-shade-0)" d="${G.circleOf(tower, 66, shell(66) - 1.2, P)}"/>`);
  out.push(L(G.circleOf(tower, 66, shell(66) - 1.2, P), { tone: "lo" }));
  out.push(L(G.arcOf(tower, 2, 28.4, P), { tone: "lo" }));
  out.push(D(G.dotsOf(tower, 1, 28.6, 24, P, { fade: [0.04, 0.42] }), { size: 0.45 }));
  // boiler house
  const boiler = { x: -306, y: -76, w: 36, d: 24, r: 0.6 };
  out.push(S(k.slabOf(boiler, 0, 50, P, 2, 0.6), { tone: "mid", inner: L(k.sideSeam(boiler, 25, P, 2), { tone: "faint" }) }));
  for (const z of [10, 32]) out.push(L(faceRect("y", boiler.y + boiler.d, boiler.x + 5, boiler.x + boiler.w - 5, z, z + 8), { tone: "lo" }));
  // chimney with bands
  const [chx, chy] = [-258, -64];
  out.push(S(k.cylinder(chx, chy, 6, 0, 3, P, 28), { tone: "lo" }));
  out.push(S(k.cylinder(chx, chy, 4.2, 3, 107, P, 28), { tone: "mid", inner: L([34, 66, 98].map((z) => k.sideArc(chx, chy, 4.2, z, P, 20)).join(""), { tone: "faint" }) }));
  out.push(S(k.cylinder(chx, chy, 4.8, 110, 2.4, P, 28), { tone: "mid" }));
  out.push(`<path style="fill:var(--anatomy-shade-0)" d="${k.ring(chx, chy, 3.4, 112.4, P, 24)}"/>`);
  // turbine hall
  const hall = { x: -304, y: -50, w: 64, d: 38, r: 0.6 };
  out.push(S(k.slabOf(hall, 0, 30, P, 2, 0.6), { tone: "mid" }));
  out.push(L(Array.from({ length: 10 }, (_, i) => k.lineOnTop([hall.x + 6 + i * 6, hall.y], [hall.x + 6 + i * 6, hall.y + hall.d], 30, P)).join(""), { tone: "faint" }));
  const fy = hall.y + hall.d;
  out.push(L(faceRect("y", fy, hall.x + 4, hall.x + hall.w - 4, 18, 25), { tone: "lo" }));
  out.push(L(Array.from({ length: 9 }, (_, i) => seg([hall.x + 10 + i * 6, fy, 18], [hall.x + 10 + i * 6, fy, 25])).join(""), { tone: "faint" }));
  out.push(L(faceRect("x", hall.x + hall.w, hall.y + 12, hall.y + 26, 0, 16), { tone: "lo" }));
  return out.join("");
}

// turbine-generator set on its plinth, in front of the hall
const SHAFT = { y: 18, z: 18 };
function turbineSet() {
  const out = [];
  const plinth = { x: -342, y: 3, w: 108, d: 30, r: 1 };
  out.push(`<path class="iso-halo" d="${k.haloOf(plinth, 0, 5, P)}" style="filter:blur(5px)"/>`);
  out.push(S(k.slabOf(plinth, 0, 5, P, 3, 0.6), { tone: "lo" }));
  out.push(D([at([plinth.x + 3, plinth.y + plinth.d - 2, 5]), at([plinth.x + plinth.w - 3, plinth.y + plinth.d - 2, 5])], { size: 0.45 }));
  const F = (x) => G.frameAlong([x, SHAFT.y, SHAFT.z], [1, 0, 0]);
  const pedestal = (x) => S(k.slabOf({ x: x - 2, y: SHAFT.y - 7, w: 4, d: 14, r: 0.5 }, 5, 7, P, 2), { tone: "mid" });
  out.push(pedestal(-337));
  out.push(S(G.solidOf([[0, 6.5], [16, 9]], F(-334), P), { tone: "mid" })); // HP
  out.push(pedestal(-315));
  out.push(S(G.solidOf([[0, 9.5], [15, 10.5]], F(-313), P), { tone: "mid" })); // IP
  out.push(pedestal(-295));
  out.push(S(G.solidOf([[0, 11.5], [20, 12.5]], F(-293), P), { tone: "mid", inner: L(G.arcOf(F(-293), 10, 12, P), { tone: "faint" }) })); // LP
  out.push(pedestal(-270));
  out.push(`<g data-body="gen">${S(G.disc(0, 22, 10.5, F(-268), P), { tone: "mid", inner: L([5, 11, 17].map((s) => G.arcOf(F(-268), s, 10.5, P)).join(""), { tone: "lo" }) })}</g>`);
  out.push(pedestal(-244));
  out.push(S(G.disc(0, 7, 5, F(-245), P), { tone: "mid" })); // exciter
  return out.join("");
}

// generator busduct to the step-up transformer's LV terminal
const DUCT = { x0: -254, x1: -165, y: 9, d: 5, z: 41.9, h: 4 };
function busduct() {
  const out = [];
  for (const x of [-226, -214]) out.push(S(k.slabOf({ x, y: DUCT.y + 1, w: 2.6, d: 3, r: 0.4 }, 0, DUCT.z, P, 2), { tone: "lo" }));
  out.push(S(k.slabOf({ x: DUCT.x0, y: DUCT.y, w: 5, d: DUCT.d, r: 0.5 }, 26, DUCT.z + DUCT.h - 26, P, 2), { tone: "mid" })); // riser off the generator
  out.push(S(k.slabOf({ x: DUCT.x0, y: DUCT.y, w: DUCT.x1 - DUCT.x0, d: DUCT.d, r: 0.5 }, DUCT.z, DUCT.h, P, 2, 0.4), { tone: "mid" }));
  return out.join("");
}

// ---- a power transformer: tank, radiators, conservator, HV and LV bushings
function transformer({ cx, cy, s }, key) {
  const out = [];
  const top = 2.5 + 28 * s;
  out.push(S(k.slabOf({ x: cx - 23 * s, y: cy - 17 * s, w: 46 * s, d: 40 * s, r: 1 }, 0, 2.5, P, 2, 0.4), { tone: "lo" }));
  // conservator on two stays at the back
  const Fc = G.frameAlong([cx - 13 * s, cy - 9 * s, top + 8 * s], [1, 0, 0]);
  for (const x of [cx - 9 * s, cx + 5 * s]) out.push(S(k.slabOf({ x, y: cy - 10 * s, w: 1.6, d: 2, r: 0.3 }, top, 8 * s - 2 * s, P, 2), { tone: "lo" }));
  out.push(S(G.disc(0, 22 * s, 4 * s, Fc, P), { tone: "mid" }));
  // tank
  const tank = { x: cx - 17 * s, y: cy - 12 * s, w: 34 * s, d: 24 * s, r: 2 * s };
  out.push(`<g data-body="${key}">${S(k.slabOf(tank, 2.5, 28 * s, P, 4, 0.6), { tone: "mid", inner: L(k.sideSeam(tank, 2.5 + 6 * s, P, 4), { tone: "lo" }) })}</g>`);
  out.push(S(k.slabOf(k.insetPlan(tank, -1), top, 1.4, P, 4, 0.4), { tone: "mid" }));
  // radiator fins on the near face
  for (let i = 0; i < 5; i++) out.push(S(k.slabOf({ x: cx - 14 * s + i * 6.6 * s, y: cy + 12 * s, w: 2 * s, d: 7 * s, r: 0.3 }, 2.5 + 4 * s, 20 * s, P, 2), { tone: "mid" }));
  // bushings: stacked sheds, bottom to top
  const bushing = (x, y, h, r) => {
    const parts = [S(k.cylinder(x, y, r * 1.5, top + 1.4, 1.4, P, 20), { tone: "lo" })];
    let z = top + 2.8;
    const sheds = Math.max(3, Math.round(h / (2.2 * Math.max(s, 0.6))));
    const step = h / sheds;
    for (let j = 0; j < sheds; j++) {
      parts.push(S(k.cylinder(x, y, r * 0.55, z, step * 0.45, P, 16), { tone: "mid", crease: "none" }));
      parts.push(S(k.cylinder(x, y, r, z + step * 0.45, step * 0.55, P, 20), { tone: "mid" }));
      z += step;
    }
    parts.push(S(k.cylinder(x, y, r * 0.5, z, 1.6, P, 16), { tone: "hi" }));
    return { svg: parts.join(""), tip: [x, y, z + 1.6] };
  };
  const hv = [-9, 0, 9].map((dx) => bushing(cx + dx * s, cy - 4 * s, 20 * s, 2.6 * s));
  const lv = [-9, 0, 9].map((dx) => bushing(cx + dx * s, cy + 7 * s, 7 * s, 2 * s));
  out.push(...hv.map((b) => b.svg), ...lv.map((b) => b.svg));
  return { svg: out.join(""), hv: hv.map((b) => b.tip), lv: lv.map((b) => b.tip) };
}

// ---- a 400 kV lattice pylon
const half = (z) => 8 - (8 - 2.6) * Math.min(1, Math.max(0, (z - 2.5) / 101.5));
function pylon(px, py) {
  const out = [];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [sx, sy] of byDepth(corners.map(([a, b]) => [px + a * 8, py + b * 8]))) out.push(S(k.cylinder(sx, sy, 2.2, 0, 2.5, P, 16), { tone: "lo" }));
  const C = (z, [a, b]) => [px + a * half(z), py + b * half(z), z];
  const lines = [];
  for (const c of corners) lines.push(seg(C(2.5, c), C(104, c)));
  const levels = [2.5, 22, 40, 56, 70, 76, 90, 104];
  for (const z of levels.slice(1)) for (let i = 0; i < 4; i++) lines.push(seg(C(z, corners[i]), C(z, corners[(i + 1) % 4])));
  for (let l = 0; l < levels.length - 1; l++)
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4];
      lines.push(seg(C(levels[l], a), C(levels[l + 1], b)), seg(C(levels[l], b), C(levels[l + 1], a)));
    }
  const peak = [px, py, 122];
  for (const c of corners) lines.push(seg(C(104, c), peak));
  const tips = [];
  for (const { z, len } of ARMS)
    for (const side of [-1, 1]) {
      const tip = [px, py + side * len, z];
      for (const a of [-1, 1]) {
        lines.push(seg(C(z, [a, side]), tip));
        lines.push(seg(C(z - 6, [a, side]), tip));
      }
      tips.push({ side, z, tip });
    }
  out.push(L(lines.join(""), { tone: "mid" }));
  out.push(D([peak].map(at), { size: 0.7, tone: "hi" }));
  // insulator strings hanging from each arm tip
  const strings = [];
  for (const { tip } of [...tips].sort((a, b) => a.side - b.side)) {
    const [x, y, z] = tip;
    strings.push(S(k.cylinder(x, y, 0.5, z - INS, INS, P, 12), { tone: "mid", crease: "none", inner: L([1.5, 3.5, 5.5, 7.5].map((h) => k.sideArc(x, y, 1.3, z - h, P, 10)).join(""), { tone: "hi" }) }));
  }
  return { svg: out.join(""), strings: strings.join(""), attach: (side, arm) => [px, py + side * ARMS[arm].len, ARMS[arm].z - INS] };
}

// ---- countryside under the line: a lane and trees
const TREES = [[-128, -52, 9], [-70, -58, 11], [-52, -46, 8], [22, -58, 10], [58, -50, 8], [-136, 52, 8], [-84, 50, 10], [-36, 58, 8], [58, 54, 9], [74, 44, 7]];
function tree([x, y, r]) {
  return [
    `<path class="iso-halo" d="${k.haloOf({ x: x - r, y: y - r, w: 2 * r, d: 2 * r, r }, 0, 1, P)}" style="filter:blur(4px)"/>`,
    S(k.cylinder(x, y, 1.3, 0, r * 1.2, P, 12), { tone: "mid" }),
    S(G.sphereOf([x, y, r * 1.2 + r * 0.8], r, P), { tone: "mid" }),
  ].join("");
}
const LANE = { x: 26, w: 14 };
function lane() {
  const g = k.insetPlan(PLATE, 5);
  const plan = { x: LANE.x, y: g.y, w: LANE.w, d: g.d, r: 0 };
  const dashes = [];
  for (let y = g.y + 6; y < g.y + g.d - 8; y += 14) dashes.push(k.planOutline({ x: LANE.x + LANE.w / 2 - 0.5, y, w: 1, d: 6, r: 0.4 }, 0.5, P, 2));
  return S(k.slabOf(plan, 0, 0.5, P, 1), { tone: "lo", crease: "none" }) + L(dashes.join(""), { tone: "mid" });
}

// ---- substation compound: gravel, fence, gantry
const YARD = { x: 100, y: -54, w: 142, d: 104, r: 1 };
function fencePosts(edge) {
  const pts = [];
  const { x, y, w, d } = YARD;
  const step = 11.8;
  if (edge === "back") {
    for (let px = x; px <= x + w + 0.1; px += step) pts.push([px, y]);
    for (let py = y + step; py <= y + d + 0.1; py += step) pts.push([x, py]);
  } else {
    for (let py = y + step; py <= y + d + 0.1; py += step) pts.push([x + w, py]);
    for (let px = x + step; px < x + w - 0.1; px += step) pts.push([px, y + d]);
  }
  return pts;
}
function fence(edge) {
  const pts = fencePosts(edge);
  const out = [];
  const rails = [];
  const chain = edge === "back"
    ? [[YARD.x + YARD.w, YARD.y], [YARD.x, YARD.y], [YARD.x, YARD.y + YARD.d]]
    : [[YARD.x + YARD.w, YARD.y], [YARD.x + YARD.w, YARD.y + YARD.d], [YARD.x, YARD.y + YARD.d]];
  for (const z of [4, 9]) rails.push(poly(chain.map(([x, y]) => [x, y, z])));
  if (edge === "back") out.push(L(rails.join(""), { tone: "lo" }));
  for (const [x, y] of byDepth(pts)) out.push(S(k.cylinder(x, y, 0.7, 1.5, 9.5, P, 10), { tone: "mid", crease: "none" }));
  if (edge !== "back") out.push(L(rails.join(""), { tone: "lo" }));
  return out.join("");
}
const GANTRY = { x: 112, z: 72, posts: [-34, 34] };
function gantry(part) {
  const out = [];
  const [ya, yb] = GANTRY.posts;
  const post = (y) => S(k.slabOf({ x: GANTRY.x - 1.6, y: y - 1.6, w: 3.2, d: 3.2, r: 0.3 }, 1.5, GANTRY.z - 1.5, P, 2), { tone: "mid" });
  if (part === "back") out.push(post(ya));
  if (part === "beam") {
    out.push(S(k.slabOf({ x: GANTRY.x - 1.8, y: ya - 2, w: 3.6, d: yb - ya + 4, r: 0.3 }, GANTRY.z, 3.4, P, 2, 0.3), { tone: "mid" }));
    const ins = [];
    for (const y of [-26, -18, -10, 10, 18, 26]) ins.push(S(k.cylinder(GANTRY.x, y, 0.5, GANTRY.z - 6, 6, P, 12), { tone: "mid", crease: "none", inner: L([1.5, 3.5, 5].map((h) => k.sideArc(GANTRY.x, y, 1.2, GANTRY.z - h, P, 10)).join(""), { tone: "hi" }) }));
    out.push(...ins);
  }
  if (part === "front") out.push(post(yb));
  return out.join("");
}
const gantryAt = (y) => [GANTRY.x, y, GANTRY.z - 6];

// ---- local distribution: wooden pole, pole-mounted transformer, house
const POT = { x: POLE[0] + 8.5, y: POLE[1], r: 6, z: 56, h: 14 };
function pole() {
  const out = [];
  const [x, y] = POLE;
  out.push(S(k.cylinder(x, y, 2.4, 0, 92, P, 18), { tone: "mid", inner: L([20, 40, 62].map((z) => k.sideArc(x, y, 2.4, z, P, 12)).join(""), { tone: "faint" }) }));
  out.push(S(k.slabOf({ x: x - 1.6, y: y - 15, w: 3.2, d: 30, r: 0.4 }, 84, 3, P, 2, 0.3), { tone: "mid" }));
  const pins = [-12, 0, 12].map((dy) => [x, y + dy]);
  for (const [px, py] of byDepth(pins)) {
    out.push(S(k.cylinder(px, py, 0.6, 87, 1.6, P, 10), { tone: "mid" }));
    out.push(S(k.cylinder(px, py, 1.4, 88.6, 2.4, P, 14), { tone: "mid", inner: L(k.sideArc(px, py, 1.4, 89.8, P, 10), { tone: "faint" }) }));
  }
  // hanger bracket and the pot transformer
  out.push(S(k.slabOf({ x: x + 1.5, y: y - 2, w: 2.2, d: 4, r: 0.3 }, POT.z + 4, 6, P, 2), { tone: "lo" }));
  out.push(`<g data-body="pole">${S(k.cylinder(POT.x, POT.y, POT.r, POT.z, POT.h, P, 32, 0.5), { tone: "mid", inner: L(k.knurl(POT.x, POT.y, POT.r, POT.z + 2, POT.z + POT.h - 3, 26, P) + k.sideArc(POT.x, POT.y, POT.r, POT.z + POT.h - 3, P, 20) + k.sideArc(POT.x, POT.y, POT.r, POT.z + 2, P, 20), { tone: "lo" }) })}</g>`);
  const bush = [[POT.x - 2.2, POT.y - 2.6], [POT.x - 2.2, POT.y + 2.6]];
  for (const [bx, by] of byDepth(bush)) {
    out.push(S(k.cylinder(bx, by, 1.1, POT.z + POT.h, 3.4, P, 12), { tone: "mid", inner: L(k.sideArc(bx, by, 1.1, POT.z + POT.h + 1.7, P, 8), { tone: "faint" }) }));
  }
  out.push(S(k.cylinder(POT.x + 4.8, POT.y + 2.5, 0.9, POT.z + 5, 2.2, P, 10), { tone: "mid" })); // LV terminal on the side
  return { svg: out.join(""), pins: pins.map(([px, py]) => [px, py, 91]), bush: bush.map(([bx, by]) => [bx, by, POT.z + POT.h + 3.4]), lv: [POT.x + 4.8, POT.y + 2.5, POT.z + 7.2] };
}

const ROOF_Z = WALL_H;
function house() {
  const out = [];
  const h = HOUSE;
  out.push(`<path class="iso-halo" d="${k.haloOf(h, 0, WALL_H, P)}" style="filter:blur(6px)"/>`);
  // garden path and a low front wall
  out.push(S(k.slabOf({ x: h.x + 6, y: h.y + h.d, w: 8, d: 22, r: 0.4 }, 0, 0.6, P, 2), { tone: "lo", crease: "none" }));
  const fy = h.y + h.d;
  out.push(`<g data-body="house">${S(k.slabOf(h, 0, WALL_H, P, 2, 0.5), { tone: "mid", inner: L(k.sideSeam(h, 17, P, 2), { tone: "faint" }) })}</g>`);
  const win = (face, c, a0, a1, z0, z1) => {
    const mid = (a0 + a1) / 2;
    const zm = (z0 + z1) / 2;
    const glass = `<path class="gx-glass" data-window="" d="${faceRect(face, c, a0, a1, z0, z1)}"/>`;
    const frame = L(faceRect(face, c, a0, a1, z0, z1), { tone: "mid" });
    const bars = face === "y" ? seg([mid, c, z0], [mid, c, z1]) + seg([a0, c, zm], [a1, c, zm]) : seg([c, mid, z0], [c, mid, z1]) + seg([c, a0, zm], [c, a1, zm]);
    return glass + frame + L(bars, { tone: "mid" });
  };
  out.push(win("y", fy, h.x + 22, h.x + 32, 5, 13), win("y", fy, h.x + 37, h.x + 46, 5, 13));
  out.push(win("y", fy, h.x + 6, h.x + 15, 21, 29), win("y", fy, h.x + 22, h.x + 32, 21, 29), win("y", fy, h.x + 37, h.x + 46, 21, 29));
  out.push(win("x", h.x + h.w, h.y + 10, h.y + 20, 21, 29), win("x", h.x + h.w, h.y + 30, h.y + 40, 21, 29), win("x", h.x + h.w, h.y + 30, h.y + 40, 5, 13));
  // door and meter box
  out.push(L(faceRect("y", fy, h.x + 7, h.x + 14, 0, 14), { tone: "mid" }));
  out.push(D([at([h.x + 12.6, fy, 7])], { size: 0.5, tone: "hi" }));
  out.push(S(k.slabOf({ x: h.x + 16, y: fy, w: 4, d: 1.2, r: 0.2 }, 6, 6, P, 2), { tone: "mid" }));
  // roof: a gable prism along x, then the chimney stack
  const F = G.frameOf([h.x - 2, h.y + h.d / 2, ROOF_Z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  out.push(S(G.prismOf(F, [[-h.d / 2 - 2.5, 0], [h.d / 2 + 2.5, 0], [0, 20]], 0, h.w + 4, P), { tone: "mid" }));
  const roofAt = (y) => ROOF_Z + 20 * (1 - Math.abs(y - (h.y + h.d / 2)) / (h.d / 2 + 2.5));
  const stack = { x: h.x + 34, y: h.y + 8, w: 7, d: 6, r: 0.3 };
  out.push(S(k.slabOf(stack, roofAt(stack.y + stack.d) - 0.5, 50 + ROOF_Z - roofAt(stack.y + stack.d) + 2, P, 2, 0.3), { tone: "mid" }));
  // service bracket on the front wall where the drop lands
  out.push(S(k.slabOf({ x: h.x + 3, y: fy, w: 3, d: 2.4, r: 0.3 }, 29.5, 2, P, 2), { tone: "mid" }));
  return { svg: out.join(""), bracket: [h.x + 4.5, fy + 2.4, 31.5] };
}

// ---- assemble, with the conductors and the power route
const gsu = transformer(GSU, "gsu");
const t1 = transformer(T1, "t1");
const t2 = transformer(T2, "t2");
const t3 = transformer(T3, "t3");
const pyl = PYLONS.map((x) => pylon(x, PYLON_Y));
const pl = pole();
const hs = house();

const wire = (pts, tone = "lo") => k.wireSvg(at(pts[0]), at(pts[pts.length - 1]), { via: pts.slice(1, -1).map(at), tone, size: 0.7 });
const spans = { back: [[], [], [], []], front: [[], [], [], []] };
// circuit on the near side (+y) is fed by the step-up transformer; the far side (-y) is a second circuit
const ROUTE_ARM = 1; // the token rides the middle arm on the near side
const lineRoute = [];
for (let arm = 0; arm < 3; arm++) {
  const near = [gsu.hv[arm], ...PYLONS.map((_, i) => pyl[i].attach(1, arm)), gantryAt([10, 18, 26][arm]), t1.hv[arm]];
  const far = [...PYLONS.map((_, i) => pyl[i].attach(-1, arm)), gantryAt([-10, -18, -26][arm]), t1.hv[arm]];
  for (let i = 0; i < near.length - 1; i++) {
    const dip = i === 0 || i >= near.length - 3 ? 4 : 9;
    const pts = sag(near[i], near[i + 1], dip);
    spans.front[Math.min(i, 3)].push(pts);
    if (arm === ROUTE_ARM) lineRoute.push(...(i === 0 ? pts : pts.slice(1)));
  }
  for (let i = 0; i < far.length - 1; i++) spans.back[Math.min(i + 1, 3)].push(sag(far[i], far[i + 1], i >= far.length - 3 ? 4 : 9));
}
const busbar = (a, b) => [a.lv.map((p, i) => sag(p, b.hv[i], 2.5, 10))];
const bus12 = busbar(t1, t2)[0];
const bus23 = busbar(t2, t3)[0];
const feed11 = t3.lv.map((p, i) => sag(p, pl.pins[i], 5, 14));
const drop11 = [sag(pl.pins[0], pl.bush[0], 1.5, 8), sag(pl.pins[2], pl.bush[1], 1.5, 8)];
const service = sag(pl.lv, hs.bracket, 3, 14);
const serviceN = sag([pl.lv[0], pl.lv[1] - 1.6, pl.lv[2] - 1.2], [hs.bracket[0] - 1.2, hs.bracket[1], hs.bracket[2] - 1], 3.2, 14);

const tankMid = (t, s) => [t.cx, t.cy, 2.5 + 14 * s];
const legs = [
  { stage: "gen", hidden: true, pts: [[-257, SHAFT.y, SHAFT.z], [DUCT.x0 + 2.5, DUCT.y + 2.5, DUCT.z + DUCT.h]] },
  { stage: "gen", pts: [[DUCT.x0 + 2.5, DUCT.y + 2.5, DUCT.z + DUCT.h], [GSU.cx, DUCT.y + 2.5, DUCT.z + DUCT.h]] },
  { stage: "gsu", hidden: true, pts: [[GSU.cx, DUCT.y + 2.5, DUCT.z], tankMid(GSU, 1), gsu.hv[ROUTE_ARM]] },
  { stage: "line", pts: lineRoute },
  { stage: "t1", hidden: true, pts: [t1.hv[ROUTE_ARM], tankMid(T1, T1.s), t1.lv[ROUTE_ARM]] },
  { stage: "t1", pts: bus12[ROUTE_ARM], tag: "132 kV busbar" },
  { stage: "t2", hidden: true, pts: [t2.hv[ROUTE_ARM], tankMid(T2, T2.s), t2.lv[ROUTE_ARM]] },
  { stage: "t2", pts: bus23[ROUTE_ARM], tag: "33 kV busbar" },
  { stage: "t3", hidden: true, pts: [t3.hv[ROUTE_ARM], tankMid(T3, T3.s), t3.lv[0]] },
  { stage: "t3", pts: [...feed11[0], ...drop11[0].slice(1)], tag: "11 kV line" },
  { stage: "pole", hidden: true, pts: [pl.bush[0], [POT.x, POT.y, POT.z + 7], pl.lv] },
  { stage: "pole", pts: service, tag: "230 V service cable" },
  { stage: "house", hidden: true, pts: [hs.bracket, [HOUSE.x + 25, HOUSE.y + 25, 12]] },
];
const SPEED = 95; // world units per second along visible conductors
const HIDDEN_S = 1.1;
for (const leg of legs) {
  const len = leg.pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - leg.pts[i][0], p[1] - leg.pts[i][1], p[2] - leg.pts[i][2]), 0);
  leg.dur = leg.hidden ? HIDDEN_S : len / SPEED;
  leg.scr = leg.pts.map(at).map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
  delete leg.pts;
}

const body = [
  board(),
  plates(),
  station(),
  turbineSet(),
  gsu.svg,
  busduct(),
  lane(),
  ...TREES.filter((t) => t[1] < 0).sort((a, b) => a[0] - b[0]).map(tree),
  ...pyl.flatMap((p, i) => [
    spans.back[i].map((pts) => wire(pts)).join(""),
    `<g data-pylon="${i}">${p.svg}${p.strings}</g>`,
    spans.front[i].map((pts) => wire(pts)).join(""),
  ]),
  ...TREES.filter((t) => t[1] > 0).sort((a, b) => a[0] - b[0]).map(tree),
  // substation
  `<path class="iso-halo" d="${k.haloOf(YARD, 0, 1.5, P)}" style="filter:blur(4px)"/>`,
  S(k.slabOf(YARD, 0, 1.5, P, 2), { tone: "lo", crease: "none" }),
  L(k.planOutline(k.insetPlan(YARD, 3), 1.5, P, 2), { tone: "faint" }),
  fence("back"),
  spans.back[3].map((pts) => wire(pts)).join(""),
  gantry("back"),
  gantry("beam"),
  spans.front[3].map((pts) => wire(pts)).join(""),
  t1.svg,
  t2.svg,
  bus12.map((pts) => wire(pts)).join(""),
  t3.svg,
  bus23.map((pts) => wire(pts)).join(""),
  gantry("front"),
  fence("front"),
  // local distribution
  pl.svg,
  feed11.map((pts) => wire(pts)).join(""),
  drop11.map((pts) => wire(pts)).join(""),
  hs.svg,
  wire(serviceN),
  wire(service),
  // live overlay: energised route and the power token
  `<g data-flow="">${legs.map((leg, i) => (leg.hidden ? "" : `<path class="gx-flow" data-leg="${i}" d=""/>`)).join("")}</g>`,
  `<g data-token="" opacity="0"><circle class="gx-glow" r="5"/><circle class="gx-token" r="1.7"/></g>`,
];

const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "A diorama of the UK electricity grid on a long board: a power station with cooling tower, chimney, turbine hall and turbine-generator; a step-up transformer; three 400 kV lattice pylons; a fenced substation with three transformers stepping 400 to 132, 33 and 11 kV; an 11 kV wooden pole with a pole-mounted transformer; and a house. A point of light travels the route and the readout gives the voltage at each stage.",
  body,
});

const readoutFor = (key) => {
  const st = STAGES.find((s) => s.key === key);
  const ratio = V_GEN / st.volts;
  const cur = ratio < 1 ? ratio.toFixed(2) : ratio < 10 ? ratio.toFixed(1) : Math.round(ratio).toString();
  return `${st.name} · ${st.v}`;
};

const live = `
const LEGS = ${JSON.stringify(legs)};
const STAGES = ${JSON.stringify(STAGES)};
const CHAIN = ${JSON.stringify(CHAIN)};
const CHAIN_OF = ${JSON.stringify(CHAIN_OF)};
const V_GEN = ${V_GEN};
const HOLD = 2.4;
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const readout = document.querySelector("[data-readout]");
const token = svg.querySelector("[data-token]");
const flows = [...svg.querySelectorAll(".gx-flow")];
const flowOf = new Map(flows.map((el) => [Number(el.dataset.leg), el]));
const windows = [...svg.querySelectorAll("[data-window]")];
const bodies = Object.fromEntries([...svg.querySelectorAll("[data-body]")].map((el) => [el.dataset.body, el.querySelector(".iso-solid")]));
const plates = Object.fromEntries([...svg.querySelectorAll("[data-plate]")].map((el) => [el.dataset.plate, el.querySelector("text")]));
const still = matchMedia("(prefers-reduced-motion: reduce)");
// cumulative timing along the route
let total = 0;
for (const leg of LEGS) {
  leg.t0 = total; total += leg.dur; leg.t1 = total;
  leg.len = [0];
  for (let i = 1; i < leg.scr.length; i++) leg.len.push(leg.len[i - 1] + Math.hypot(leg.scr[i][0] - leg.scr[i - 1][0], leg.scr[i][1] - leg.scr[i - 1][1]));
}
const END = total;
const CYCLE = END + HOLD;
const legAt = (t) => LEGS.find((leg) => t <= leg.t1) || LEGS[LEGS.length - 1];
function pointOn(leg, share) {
  const want = share * leg.len[leg.len.length - 1];
  let i = 1;
  while (i < leg.len.length - 1 && leg.len[i] < want) i++;
  const a = leg.scr[i - 1], b = leg.scr[i];
  const span = leg.len[i] - leg.len[i - 1] || 1;
  const f = Math.min(1, Math.max(0, (want - leg.len[i - 1]) / span));
  return { at: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], i, f };
}
const pathTo = (leg, share) => {
  const { at, i } = pointOn(leg, share);
  const pts = leg.scr.slice(0, i).concat([at]);
  return "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
};
const fullPath = (leg) => "M" + leg.scr.map((p) => p[0] + " " + p[1]).join("L");
// screen x of every route moment, for pointer scrubbing
const SAMPLES = [];
for (let t = 0; t <= END; t += END / 600) { const leg = legAt(t); SAMPLES.push([t, pointOn(leg, (t - leg.t0) / leg.dur).at[0]]); }
let shown = "";
let litKey = "";
function draw(t, clock) {
  const tt = Math.min(t, END);
  const leg = legAt(tt);
  const share = Math.min(1, Math.max(0, (tt - leg.t0) / leg.dur));
  const here = LEGS.indexOf(leg);
  LEGS.forEach((other, index) => {
    const el = flowOf.get(index);
    if (!el) return;
    const d = index < here ? fullPath(other) : index === here ? pathTo(other, share) : "";
    if (el.getAttribute("d") !== d) el.setAttribute("d", d);
    el.style.strokeDashoffset = (-clock * 22).toFixed(2);
  });
  const p = pointOn(leg, share).at;
  token.setAttribute("transform", "translate(" + p[0].toFixed(1) + " " + p[1].toFixed(1) + ")");
  const fade = leg.hidden ? Math.min(1, Math.abs(share - 0.5) * 2) ** 3 : 1;
  token.setAttribute("opacity", (fade * (0.85 + 0.15 * Math.sin(clock * 9))).toFixed(2));
  token.querySelector(".gx-glow").setAttribute("r", (4.5 + Math.sin(clock * 6) * 0.8).toFixed(2));
  const key = leg.stage;
  if (key !== litKey) {
    for (const [name, el] of Object.entries(bodies)) el && (name === key ? el.setAttribute("data-lit", "") : el.removeAttribute("data-lit"));
    for (const [name, el] of Object.entries(plates)) el.setAttribute("data-tone", name === key ? "lit" : "hi");
    litKey = key;
  }
  const home = key === "house" && share > 0.4;
  windows.forEach((w) => (home ? w.setAttribute("data-on", "") : w.removeAttribute("data-on")));
  const st = STAGES.find((s) => s.key === key);
  const ratio = V_GEN / st.volts;
  const cur = ratio < 1 ? ratio.toFixed(2) : ratio < 10 ? ratio.toFixed(1) : Math.round(ratio).toString();
  const top = st.name + " · " + st.v + "\\n";
  const chain = CHAIN.map((c, i) => (i === CHAIN_OF[key] ? "<b>" + c + "</b>" : "<i>" + c + "</i>")).join(" <i>›</i> ");
  const html = top + chain + "\\n<i>same power, current = " + cur + " × generator current</i>";
  if (html !== shown) { readout.innerHTML = html; shown = html; stage.setAttribute("aria-valuetext", st.name + ", " + st.v); }
}
let t = 0, target = 0, clock = 0, last = 0, frame = 0, visible = false, touring = !still.matches, idle = 0;
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  clock += dt;
  if (touring) { t += dt; if (t > CYCLE) t = 0; target = t; }
  else t = still.matches ? target : t + (target - t) * (1 - Math.exp(-dt / 0.35));
  draw(t, still.matches ? 0 : clock);
  frame = visible && !(still.matches && !touring) ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (to) => { touring = false; target = Math.max(0, Math.min(END, to)); clearTimeout(idle); idle = setTimeout(() => { touring = !still.matches; t = target; run(); }, 3600); run(); if (still.matches) draw(target, 0); };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
stage.addEventListener("pointermove", (event) => {
  const box = svg.getBoundingClientRect();
  const x = ((event.clientX - box.left) / box.width) * ${WIDTH};
  let best = SAMPLES[0];
  for (const s of SAMPLES) if (s[1] <= x + 0.5) best = s;
  steer(best[0]);
});
stage.addEventListener("click", () => { clearTimeout(idle); touring = !still.matches; t = 0; target = 0; run(); });
const starts = [...new Set(LEGS.map((leg) => leg.stage))].map((key) => LEGS.find((leg) => leg.stage === key).t0 + 0.05);
stage.addEventListener("keydown", (event) => {
  const here = starts.reduce((best, s, i) => (s <= target + 0.01 ? i : best), 0);
  let to = null;
  if (event.key === "ArrowRight" || event.key === "ArrowUp") to = Math.min(starts.length - 1, here + 1);
  if (event.key === "ArrowLeft" || event.key === "ArrowDown") to = Math.max(0, here - 1);
  if (event.key === "Home") to = 0;
  if (event.key === "End") to = starts.length - 1;
  if (to === null) return;
  event.preventDefault();
  steer(starts[to] + (to === starts.length - 1 ? 0.8 : 0.5));
});
window.__grid = { END, CYCLE, starts, steer, LEGS };
draw(0, 0);
`;

const plate = k.plateHtml({
  fig: "Fig 2",
  title: "From power station to plug",
  hint: "Hover to move the power · click to send it again",
  readout: readoutFor("gen"),
  keys: [
    { mark: "lit", label: "The power on its way, and the stage it is passing through" },
    { mark: "raised", label: "Transformers: one step-up, four step-down" },
  ],
  caption:
    "UK grid: a generator makes about 20 kV (11–25 kV); a step-up transformer lifts it to 400 kV so the same power flows as one-twentieth of the current, cutting I²R loss in the lines by 400×. Substations step it down to 132, 33 and 11 kV (shown here in one yard; in reality they are separate sites joined by lines), and a pole transformer gives the house 230 V, legally 216–253 V.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Electricity grid: arrow keys move the power from stage to stage" aria-valuemin="0" aria-valuemax="7" aria-valuenow="0">${svg}</div>`,
});
const name = theme === "light" ? "grid-light.html" : "grid.html";
const html = k.pageHtml({ title: "From power station to plug", theme, body: plate, script: kitScript() + live, width: PAGE_WIDTH }).replace("</style>", EXTRA_CSS + "</style>");
writeFileSync(join(HERE, name), html);
console.log("wrote", name, (html.length / 1024).toFixed(0) + " KB");
