// Fig 3 — a SCARA arm joint and its PID position loop, built as one bench rig.
// Build: ANATOMY=<path to the anatomy skill> node build.mjs [--light]
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SKILL = process.env.ANATOMY || join(process.env.HOME || "", ".claude/skills/anatomy");
const k = await import(pathToFileURL(join(SKILL, "kit/iso-kit.mjs")).href);
const { kitScript } = await import(pathToFileURL(join(SKILL, "scripts/inline-kit.mjs")).href);
const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const modelSrc = readFileSync(join(HERE, "model.mjs"), "utf8").replace(/^export /gm, "");

const WIDTH = 1000;
const AZ = 49;
const HEIGHT = 540;
const DEG = Math.PI / 180;

// ---------- world layout (units ≈ mm) ----------
const PLATE = { x: -300, y: -162, w: 600, d: 262, r: 10 };
const PLATE_H = 12, FOOT_H = 5;
const J = [148, -20];                 // shoulder axis
const MOT = [148, -93];               // motor axis (behind the column)
const L1 = 78, W1 = 12, Z1 = 74, H1 = 10;      // link 1
const L2 = 62, W2 = 10, Z2 = 84, H2 = 8;       // link 2 (sits on link 1 at the elbow)
const ELB = -40 * DEG;                // elbow held by its brake
const PUL_J = 21, PUL_M = 7, PUL_Z = 46, PUL_H = 8;  // 3:1 timing belt
const DISC_R = 26, DISC_Z = 59, DISC_H = 1.4;        // encoder code wheel
const HEAD = [J[0] - 32.5, J[1]];     // encoder read-head post
const KNOB = [-255, -9], KNOB_R = 13, CON = { x: -287, y: -42, w: 64, d: 66, r: 4 }, CON_H = 14;
const CMP = { x: -205, y: -40, w: 62, d: 58, r: 2 };
const PID = { x: -125, y: -42, w: 86, d: 62, r: 2 };
const DRV = { x: -25, y: -42, w: 72, d: 60, r: 2 };
const BOARD_Z = 6, BOARD_T = 1.6, BT = BOARD_Z + BOARD_T;
const METER = [-178, -16], METER_R = 15, METER_TOP = BT + 7;
const SLOTS = [4, 10.5, 17].map((y) => ({ x: -119, y: y - 1.6, w: 44, d: 3.2, r: 1.6 }));
const TRIMS = [[-66, -30], [-55, -30], [-44, -30]];
const LED = { x: -14, y: 3, w: 44, d: 6, r: 1 };
const SCOPE = { x: -238, y: -116, w: 118, d: 44, r: 3 }, SCOPE_H = 46;
const PSU = { x: 160, y: 46, w: 62, d: 40, r: 3 }, PSU_H = 26;
const DELTA = Math.atan2(L2 * Math.sin(ELB), L1 + L2 * Math.cos(ELB));   // gripper bearing relative to link 1
const ARC = { r0: 133, r1: 141, from: -60, to: 45 };                        // joint-angle scale under the gripper path (degrees of θ)

const P = k.fitProjection(
  [
    ...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0),
    ...Array.from({ length: 24 }, (_, i) => { const t = (-62 + (i * 112) / 23) * DEG; return [J[0] + L1 * Math.cos(t) + L2 * Math.cos(t + ELB), J[1] + L1 * Math.sin(t) + L2 * Math.sin(t + ELB), 100]; }),
    ...Array.from({ length: 24 }, (_, i) => { const t = (-62 + (i * 112) / 23) * DEG; return [J[0] + L1 * Math.cos(t) + L2 * Math.cos(t + ELB), J[1] + L1 * Math.sin(t) + L2 * Math.sin(t + ELB), 14]; }),
    [SCOPE.x, SCOPE.y, SCOPE_H + 4],
  ],
  WIDTH, HEIGHT, { pad: 22, azimuth: AZ },
);

let solids = 0;
const at = (p) => k.iso(p, P);
const S = (paths, style = {}) => { solids++; return k.solidSvg(paths, { tone: "mid", ...style }); };
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const depth = (x, y, z = 0) => k.depthOf([x, y, z], P);
const byDepth = (pts) => [...pts].sort((a, b) => depth(a[0], a[1]) - depth(b[0], b[1]));
const cyl = (x, y, r, z, h, steps = 28, bevel = 0) => k.cylinder(x, y, r, z, h, P, steps, bevel);
const slab = (plan, z, h, steps = 3, bevel = 0) => k.slabOf(plan, z, h, P, steps, bevel);
// a thin box at any angle about z (centre, half-length, half-width)
const boxAt = (cx, cy, ang, hl, hw, z, h) => {
  const c = Math.cos(ang), s = Math.sin(ang);
  const ring = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([u, v]) => [cx + u * c - v * s, cy + u * s + v * c]);
  return k.extrude(ring, z, h, P);
};
// arc ticks on a horizontal face, world angle a from +x toward +y
const arcTicks = (cx, cy, r, z, from, to, step, every, [minor, major]) => {
  const out = { minor: [], major: [] };
  let i = 0;
  for (let a = from; a <= to + 1e-6; a += step, i++) {
    const big = i % every === 0, len = big ? major : minor, t = a * DEG;
    const d = k.lineOnTop([cx + r * Math.cos(t), cy + r * Math.sin(t)], [cx + (r - len) * Math.cos(t), cy + (r - len) * Math.sin(t)], z, P);
    (big ? out.major : out.minor).push(d);
  }
  return { minor: out.minor.join(""), major: out.major.join("") };
};
const screws = (pts, z, size = 0.5) => D(pts.map(([x, y]) => at([x, y, z])), { size });

// ---------- base plate ----------
function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 24))) {
    out.push(S(cyl(x, y, 8, -PLATE_H - FOOT_H, 1.6), { tone: "lo" }));
    out.push(S(cyl(x, y, 6, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6), { tone: "mid" }));
  }
  out.push(S(slab(PLATE, -PLATE_H, PLATE_H, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const sc = k.corners(PLATE, 11);
  out.push(L(sc.map(([x, y]) => k.ring(x, y, 2.4, 0, P, 16)).join(""), { tone: "lo" }), screws(sc, 0));
  // ruler strip along the front edge
  const strip = { x: -280, y: PLATE.y + PLATE.d - 16, w: 300, d: 7, r: 1 };
  out.push(S(slab(strip, 0, 0.6), { tone: "lo", crease: "none" }));
  const t = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.8], P);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  out.push(screws([[strip.x + 2, strip.y + 3.5], [strip.x + strip.w - 2, strip.y + 3.5]], 0.6, 0.45));
  // label plate
  const lab = { x: 60, y: PLATE.y + PLATE.d - 26, w: 46, d: 16, r: 1.5 };
  out.push(S(slab(lab, 0, 0.8, 4), { tone: "lo", crease: "none" }));
  out.push(L(k.planOutline(k.insetPlan(lab, 1.6), 0.8, P, 4), { tone: "faint" }));
  [[30, 4.6], [22, 8], [26, 11.4]].forEach(([w, y]) => out.push(L(k.lineOnTop([lab.x + 6, lab.y + y], [lab.x + 6 + w, lab.y + y], 0.8, P), { tone: "lo", free: true })));
  out.push(screws([[lab.x + 3, lab.y + 8], [lab.x + lab.w - 3, lab.y + 8]], 0.8, 0.45));
  return out.join("");
}

// ---------- signal wires lying on / bridging the bench ----------
// Each wire: a dark core plus a live pulse overlay whose dash offset the page advances.
const WIRES = {
  sp: { pts: [[-223, -6, 8], [-214, -6, 3], [-206, -10, 3], [-203, -10, BT + 2.2]], tone: "mid" },
  err: { pts: [[-145, -16, BT + 2.2], [-136, -16, BT + 6], [-130, -16, BT + 6], [-123, -16, BT + 2.2]], tone: "mid" },
  cmd: { pts: [[-41, -16, BT + 2.2], [-34, -16, BT + 6], [-28, -16, BT + 6], [-23, -16, BT + 2.2]], tone: "mid" },
  pwr: { pts: [[44, -24, BT + 4], [52, -24, 0.8], [90, -64, 0.8], [MOT[0] - 26, MOT[1], 0.8], [MOT[0] - 19, MOT[1], 20]], tone: "mid" },
  psu: { pts: [[PSU.x + 54.5, PSU.y + PSU.d, 9], [PSU.x + 54.5, PSU.y + PSU.d + 6, 0.8], [PSU.x - 10, PSU.y + PSU.d + 6, 0.8], [70, 24, 0.8], [52, 24, 0.8], [43.5, 14, BT + 4.4]], tone: "lo" },
  fb: { pts: [[J[0] - 34, J[1], 58], [J[0] - 36.5, J[1], 0.8], [J[0] - 36.5, 72, 0.8], [-174, 72, 0.8], [-174, 26, 0.8], [-174, 18.5, BT + 2]], tone: "hi" },
};
const wirePath = (pts) => k.pathOf(pts.map(at));
function wireLen(pts) { let s = 0; const q = pts.map(at); for (let i = 1; i < q.length; i++) s += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); return s; }
function wire(name) {
  const w = WIRES[name], d = wirePath(w.pts), a = at(w.pts[0]), b = at(w.pts[w.pts.length - 1]);
  return `<g class="iso-wire" data-tone="${w.tone}"><path class="iso-line" data-tone="lo" d="${d}" style="stroke-width:1.6"/>` +
    `<path class="iso-line" data-pulse="${name}" data-tone="${w.tone}" d="${d}" style="stroke-width:1.1;stroke-dasharray:1.5 9"/>` +
    `<circle class="iso-wire-end" cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="1.3"/><circle class="iso-wire-end" cx="${b[0].toFixed(1)}" cy="${b[1].toFixed(1)}" r="1.3"/></g>`;
}

// ---------- PCB on standoffs ----------
function board(plan, holes = 4) {
  const out = [];
  for (const [x, y] of byDepth(k.corners(plan, 4))) out.push(S(cyl(x, y, 2.2, 0, BOARD_Z, 14), { tone: "lo" }));
  out.push(S(slab(plan, BOARD_Z, BOARD_T, 2, 0.4), { tone: "lo", crease: "faint" }));
  out.push(L(k.corners(plan, 4).map(([x, y]) => k.ring(x, y, 1.4, BT, P, 12)).join(""), { tone: "lo" }));
  out.push(screws(k.corners(plan, 4), BT, 0.45));
  return out.join("");
}
const header = (x, y, along, n = 3) => {
  // a pin header: a small black block with pin dots
  const plan = along === "x" ? { x: x - n * 1.4, y: y - 1.6, w: n * 2.8, d: 3.2, r: 0.4 } : { x: x - 1.6, y: y - n * 1.4, w: 3.2, d: n * 2.8, r: 0.4 };
  const pins = Array.from({ length: n }, (_, i) => along === "x" ? [plan.x + 1.4 + i * 2.8, y] : [x, plan.y + 1.4 + i * 2.8]);
  return S(slab(plan, BT, 2.4, 2), { tone: "lo" }) + screws(pins, BT + 2.4, 0.42);
};
const chip = (cx, cy, w, d, pinsX, pinsY) => {
  const plan = { x: cx - w / 2, y: cy - d / 2, w, d, r: 0.5 };
  const pins = [];
  for (let i = 0; i < pinsX; i++) { const x = plan.x + ((i + 0.5) * w) / pinsX; pins.push([x, plan.y - 0.8], [x, plan.y + d + 0.8]); }
  for (let i = 0; i < pinsY; i++) { const y = plan.y + ((i + 0.5) * d) / pinsY; pins.push([plan.x - 0.8, y], [plan.x + w + 0.8, y]); }
  return screws(pins, BT, 0.38) + S(slab(plan, BT, 1.6, 2, 0.3), { tone: "lo" }) + D([at([plan.x + 1.6, plan.y + 1.6, BT + 1.6])], { size: 0.5, tone: "mid" });
};

// ---------- 1 · setpoint console ----------
function consoleBox() {
  const out = [];
  out.push(`<path class="iso-halo" d="${k.haloOf(CON, 0, CON_H, P)}" style="filter:blur(5px)"/>`);
  out.push(S(slab(CON, 0, CON_H, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(CON, 4, P, 4), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(CON, 3), CON_H, P, 4), { tone: "faint" }));
  out.push(screws(k.corners(CON, 4.5), CON_H, 0.45));
  // dial scale: −90…+90°, minor every 10°, major every 30°
  out.push(L(k.ring(KNOB[0], KNOB[1], 24, CON_H, P, 64), { tone: "lo" }));
  const t = arcTicks(KNOB[0], KNOB[1], 24, CON_H, -90, 90, 10, 3, [2.4, 3.8]);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  out.push(L(arcTicks(KNOB[0], KNOB[1], 24, CON_H, 0, 0, 10, 1, [0, 4.4]).major, { tone: "hi" }));
  // output jack on the +x face
  out.push(S(cyl(-221.5, -6, 2.6, 5, 6, 16), { tone: "lo" }));
  // knob
  out.push(S(cyl(KNOB[0], KNOB[1], KNOB_R + 2, CON_H, 2, 40), { tone: "lo" }));
  out.push(S(cyl(KNOB[0], KNOB[1], KNOB_R, CON_H + 2, 9, 48, 0.6), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(KNOB[0], KNOB[1], KNOB_R, CON_H + 2, CON_H + 11, 56, P), { tone: "lo" }));
  out.push(L(k.ring(KNOB[0], KNOB[1], KNOB_R - 2.2, CON_H + 11, P, 40), { tone: "lo" }));
  out.push(k.faceTextSvg(k.topMatrix([CON.x + 6, CON.y + CON.d - 7], CON_H, P, "x"), "SET θ", { size: 3.4, tone: "lo" }));
  return out.join("");
}
const knobPointer = (spDeg) => {
  const t = spDeg * DEG, z = CON_H + 11;
  return k.lineOnTop([KNOB[0] - 3 * Math.cos(t), KNOB[1] - 3 * Math.sin(t)], [KNOB[0] + (KNOB_R - 1.2) * Math.cos(t), KNOB[1] + (KNOB_R - 1.2) * Math.sin(t)], z, P);
};

// ---------- 2 · comparator (summing junction) with centre-zero error meter ----------
function comparator() {
  const out = [board(CMP)];
  out.push(header(-201, -10, "y", 3));                           // + input: setpoint
  out.push(header(-174, 16.5, "x", 3));                          // − input: encoder feedback
  out.push(header(-147, -16, "y", 3));                           // output: error
  out.push(chip(-156, -32, 9, 6, 4, 0));                         // dual op-amp (difference amplifier)
  for (const [x, y] of [[-196, -32], [-190, -32], [-166, 8], [-160, 8]]) out.push(S(slab({ x: x - 2, y: y - 0.9, w: 4, d: 1.8, r: 0.5 }, BT, 1.2, 2), { tone: "lo" }));
  // meter: a face-up panel meter on its own bezel
  const [x, y] = METER;
  out.push(S(slab({ x: x - METER_R - 3, y: y - METER_R - 3, w: 2 * METER_R + 6, d: 2 * METER_R + 6, r: 3 }, BT, 2.2, 4, 0.5), { tone: "mid" }));
  out.push(S(cyl(x, y, METER_R, BT + 2.2, METER_TOP - BT - 2.2, 56, 0.6), { tone: "hi", crease: "lo" }));
  out.push(L(k.ring(x, y, METER_R - 2, METER_TOP, P, 56), { tone: "lo" }));
  const far = Math.atan2(-Math.sin(AZ * DEG), -Math.cos(AZ * DEG)) / DEG;   // needle zero points away from the viewer
  const t = arcTicks(x, y, METER_R - 2.6, METER_TOP, far - 60, far + 60, 10, 3, [1.4, 2.8]);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  out.push(L(arcTicks(x, y, METER_R - 2.6, METER_TOP, far, far, 10, 1, [0, 3.8]).major, { tone: "hi" }));
  out.push(L(k.ring(x, y, 1.6, METER_TOP, P, 16), { tone: "mid" }));
  return out.join("");
}
const FAR = Math.atan2(-Math.sin(AZ * DEG), -Math.cos(AZ * DEG));
const meterNeedle = (eDeg) => {
  // ±30° of error swings the needle ±60° (clamped at the stops)
  const swing = Math.max(-1, Math.min(1, eDeg / 30)) * 60 * DEG;
  const t = FAR - swing, [x, y] = METER;
  return k.lineOnTop([x - 2.6 * Math.cos(t), y - 2.6 * Math.sin(t)], [x + (METER_R - 3) * Math.cos(t), y + (METER_R - 3) * Math.sin(t)], METER_TOP + 0.2, P);
};

// ---------- 3 · PID controller board ----------
function controller() {
  const out = [board(PID)];
  out.push(header(-121, -16, "y", 3));
  out.push(header(-43, -16, "y", 3));
  out.push(chip(-98, -24, 18, 18, 8, 8));                        // microcontroller, 1 kHz loop
  out.push(S(slab({ x: -78, y: -36, w: 6, d: 3, r: 1.4 }, BT, 1.8, 3), { tone: "mid" }));   // crystal
  out.push(S(slab({ x: -78, y: -14, w: 4, d: 2, r: 0.5 }, BT, 1.2, 2), { tone: "lo" }));
  // three trim pots: Kp, Ki, Kd (their settings are the gains in the model)
  TRIMS.forEach(([x, y], i) => {
    out.push(S(slab({ x: x - 4.2, y: y - 4.2, w: 8.4, d: 8.4, r: 1 }, BT, 2.4, 2, 0.3), { tone: "lo" }));
    out.push(S(cyl(x, y, 3.2, BT + 2.4, 2.2, 24), { tone: "mid", crease: "lo" }));
    const a = [-40, 25, -10][i] * DEG;
    out.push(L(k.lineOnTop([x - 2.4 * Math.cos(a), y - 2.4 * Math.sin(a)], [x + 2.4 * Math.cos(a), y + 2.4 * Math.sin(a)], BT + 4.6, P), { tone: "mid" }));
  });
  // P, I, D term tracks: a slot each, centre mark, a live slider dot
  SLOTS.forEach((s) => {
    out.push(S(slab(k.insetPlan(s, -1.2), BT, 0.8, 3), { tone: "lo", crease: "none" }));
    out.push(L(k.planOutline(s, BT + 0.8, P, 3), { tone: "mid" }));
    const cx = s.x + s.w / 2;
    out.push(L(k.lineOnTop([cx, s.y - 1.2], [cx, s.y], BT + 0.8, P), { tone: "mid" }));
  });
  return out.join("");
}
const slotDot = (i, value) => {
  const s = SLOTS[i], cx = s.x + s.w / 2, half = s.w / 2 - 1.8;
  return at([cx + Math.max(-1, Math.min(1, value)) * half, s.y + s.d / 2, BT + 0.8]);
};

// ---------- 4 · motor driver (H-bridge) ----------
function driver() {
  const out = [board(DRV)];
  out.push(header(-21, -16, "y", 3));
  // heatsink with fins
  const hs = { x: -14, y: -38, w: 34, d: 22, r: 0.6 };
  out.push(S(slab(hs, BT, 2.4, 2, 0.3), { tone: "mid" }));
  for (let i = 0; i < 7; i++) out.push(S(slab({ x: hs.x, y: hs.y + 0.6 + i * 3.4, w: hs.w, d: 1.1, r: 0.3 }, BT + 2.4, 12, 2), { tone: "mid", crease: "none" }));
  // four MOSFETs standing in front of the sink
  for (let i = 0; i < 4; i++) {
    const x = -12 + i * 8.6;
    out.push(S(slab({ x, y: -14.6, w: 6, d: 2, r: 0.3 }, BT, 8, 2), { tone: "lo" }));
    out.push(D([at([x + 3, -14.6 + 1, BT + 7])], { size: 0.45, tone: "mid" }));
  }
  // centre-zero LED bar: 5 reverse, 5 forward
  out.push(S(slab(LED, BT, 1.4, 2, 0.3), { tone: "lo" }));
  out.push(L(k.lineOnTop([LED.x + LED.w / 2, LED.y + 0.8], [LED.x + LED.w / 2, LED.y + LED.d - 0.8], BT + 1.4, P), { tone: "faint" }));
  // terminal block to the motor
  const tb = { x: 34, y: -32, w: 9, d: 16, r: 0.6 };
  out.push(S(slab(tb, BT, 6, 2, 0.3), { tone: "mid" }));
  out.push(L([-28, -20].map((y) => k.ring(38.5, y, 2.2, BT + 6, P, 14)).join(""), { tone: "lo" }), screws([[38.5, -28], [38.5, -20]], BT + 6, 0.5));
  out.push(S(slab({ x: 41, y: 9, w: 5, d: 10, r: 0.6 }, BT, 4.4, 2, 0.3), { tone: "mid" }));   // 24 V input terminal
  out.push(S(cyl(30, 10, 4, BT, 7, 24), { tone: "mid" }));          // bulk capacitor
  out.push(L(k.ring(30, 10, 2.4, BT + 7, P, 20), { tone: "faint" }));
  return out.join("");
}
const LED_PTS = Array.from({ length: 10 }, (_, i) => at([LED.x + 3 + i * 4.2 + (i >= 5 ? 1 : 0), LED.y + LED.d / 2, BT + 1.4]));

// ---------- bench oscilloscope (back row): live θ and setpoint traces ----------
const SCR = { x0: SCOPE.x + 8, x1: SCOPE.x + 84, z0: 10, z1: 40 };   // screen on the +y face
function scope() {
  const out = [];
  out.push(`<path class="iso-halo" d="${k.haloOf(SCOPE, 0, SCOPE_H, P)}" style="filter:blur(6px)"/>`);
  for (const [x, y] of byDepth([[SCOPE.x + 6, SCOPE.y + SCOPE.d - 4], [SCOPE.x + SCOPE.w - 6, SCOPE.y + SCOPE.d - 4], [SCOPE.x + 6, SCOPE.y + 4], [SCOPE.x + SCOPE.w - 6, SCOPE.y + 4]])) out.push(S(cyl(x, y, 3, 0, 3, 14), { tone: "lo" }));
  out.push(S(slab(SCOPE, 3, SCOPE_H - 3, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(SCOPE, 8, P, 4), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(SCOPE, 4), SCOPE_H, P, 4), { tone: "faint" }));
  const vents = Array.from({ length: 8 }, (_, i) => k.planOutline({ x: SCOPE.x + 14 + i * 11, y: SCOPE.y + 10, w: 6, d: 22, r: 1.5 }, SCOPE_H, P, 3)).join("");
  out.push(L(vents, { tone: "lo" }));
  const yF = SCOPE.y + SCOPE.d;
  const face = (pts) => k.pathOf(pts.map(([x, z]) => at([x, yF, z])), true);
  // bezel and screen
  out.push(`<path class="iso-line" data-tone="mid" d="${face([[SCR.x0 - 2, SCR.z0 - 2], [SCR.x1 + 2, SCR.z0 - 2], [SCR.x1 + 2, SCR.z1 + 2], [SCR.x0 - 2, SCR.z1 + 2]])}"/>`);
  out.push(`<path class="scope-glass" d="${face([[SCR.x0, SCR.z0], [SCR.x1, SCR.z0], [SCR.x1, SCR.z1], [SCR.x0, SCR.z1]])}"/>`);
  const glassEdge = `<path class="iso-line" data-tone="lo" d="${face([[SCR.x0, SCR.z0], [SCR.x1, SCR.z0], [SCR.x1, SCR.z1], [SCR.x0, SCR.z1]])}"/>`;
  // graticule: 8 × 4 divisions, faint, edge to edge
  const g = [];
  for (let i = 1; i < 8; i++) { const x = SCR.x0 + ((SCR.x1 - SCR.x0) * i) / 8; g.push(k.segment([x, yF, SCR.z0], [x, yF, SCR.z1], P)); }
  for (let i = 1; i < 4; i++) { const z = SCR.z0 + ((SCR.z1 - SCR.z0) * i) / 4; g.push(k.segment([SCR.x0, yF, z], [SCR.x1, yF, z], P)); }
  out.push(L(g.join(""), { tone: "faint" }), glassEdge);
  // knobs on the right of the face: sideRing circles
  for (const [x, z] of [[SCOPE.x + 96, 34], [SCOPE.x + 108, 34], [SCOPE.x + 96, 20], [SCOPE.x + 108, 20]]) out.push(L(k.sideRing([x, yF, z], 3.4, "y", P, 20), { tone: "mid" }), D([at([x, yF, z])], { size: 0.6, tone: "mid" }));
  for (const x of [SCOPE.x + 94, SCOPE.x + 102, SCOPE.x + 110]) out.push(L(k.sideRing([x, yF, 9], 1.6, "y", P, 14), { tone: "lo" }));
  // probe leads from the scope front down to the bench: CH1 (θ, from the encoder line) CH2 (setpoint)
  return out.join("");
}

// ---------- robot: base, column, belt drive, encoder ----------
const BELT = (() => {
  // external tangents of the two pulley circles (centres MOT → J), belt on radius + 1
  const ra = PUL_M + 1, rb = PUL_J + 1, dx = J[0] - MOT[0], dy = J[1] - MOT[1], dist = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx), off = Math.acos((ra - rb) / dist);
  const mk = (sgn) => { const a = ang + sgn * off; return { a, from: [MOT[0] + ra * Math.cos(a), MOT[1] + ra * Math.sin(a)], to: [J[0] + rb * Math.cos(a), J[1] + rb * Math.sin(a)] }; };
  return { ra, rb, runs: [mk(1), mk(-1)] };
})();
const beltRun = (run) => {
  const [a, b] = [run.from, run.to], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return boxAt(cx, cy, Math.atan2(b[1] - a[1], b[0] - a[0]), len / 2, 0.8, PUL_Z + 1, PUL_H - 2);
};
const runs = BELT.runs.slice().sort((p, q) => depth((p.from[0] + p.to[0]) / 2, (p.from[1] + p.to[1]) / 2) - depth((q.from[0] + q.to[0]) / 2, (q.from[1] + q.to[1]) / 2));

function motor() {
  const out = [];
  const [x, y] = MOT;
  const fl = { x: x - 17, y: y - 17, w: 34, d: 34, r: 3 };
  out.push(`<path class="iso-halo" d="${k.haloOf(fl, 0, 40, P)}" style="filter:blur(5px)"/>`);
  out.push(S(slab(fl, 0, 5, 4, 0.6), { tone: "mid" }));
  out.push(L(k.corners(fl, 4).map(([a, b]) => k.ring(a, b, 1.8, 5, P, 12)).join(""), { tone: "lo" }), screws(k.corners(fl, 4), 5));
  out.push(S(cyl(x, y, 15, 5, 30, 48, 0.6), { tone: "mid", inner: L(k.sideArc(x, y, 15, 9, P, 32) + k.sideArc(x, y, 15, 31, P, 32), { tone: "faint" }) }));
  out.push(L(k.knurl(x, y, 15, 9, 31, 40, P, 0.5), { tone: "lo" }));          // cooling ribs end on the two seams
  out.push(S(cyl(x, y, 12, 35, 9, 40), { tone: "mid", inner: L(k.sideArc(x, y, 12, 39.5, P, 28), { tone: "faint" }) }));   // 16:1 planetary gearbox
  out.push(S(slab({ x: x - 19, y: y - 4, w: 6, d: 8, r: 1 }, 14, 10, 2, 0.3), { tone: "lo" }));   // motor connector on the −x side
  out.push(S(cyl(x, y, 2.4, 44, 2, 14), { tone: "mid" }));
  return out.join("");
}
function beltFar() { return S(beltRun(runs[0]), { tone: "lo", crease: "lo" }); }
function motorPulley() {
  const [x, y] = MOT;
  return S(cyl(x, y, PUL_M + 1.8, PUL_Z - 0.6, 0.6, 24), { tone: "lo" }) + S(cyl(x, y, PUL_M + 1, PUL_Z, PUL_H, 28), { tone: "mid", crease: "lo" }) + S(cyl(x, y, PUL_M + 1.8, PUL_Z + PUL_H, 0.6, 24), { tone: "lo" });
}
function robotBase() {
  const out = [];
  const [x, y] = J;
  out.push(`<path class="iso-halo" d="${k.haloOf({ x: x - 30, y: y - 30, w: 60, d: 60, r: 30 }, 0, 10, P)}"/>`);
  out.push(S(cyl(x, y, 30, 0, 6, 64, 1), { tone: "mid" }));
  const bolts = Array.from({ length: 6 }, (_, i) => [x + 25 * Math.cos((i * 60 + 30) * DEG), y + 25 * Math.sin((i * 60 + 30) * DEG)]);
  out.push(L(bolts.map(([a, b]) => k.ring(a, b, 1.8, 6, P, 12)).join(""), { tone: "lo" }), screws(bolts, 6));
  out.push(S(cyl(x, y, 17, 6, PUL_Z - 6 - 0.6, 48, 0.6), { tone: "mid", inner: L(k.sideArc(x, y, 17, 12, P, 32) + k.sideArc(x, y, 17, 38, P, 32), { tone: "faint" }) }));
  return out.join("");
}
function jointPulley() {
  const [x, y] = J;
  return S(cyl(x, y, PUL_J + 2.2, PUL_Z - 0.6, 0.6, 56), { tone: "lo" }) + S(cyl(x, y, PUL_J + 1, PUL_Z, PUL_H, 64), { tone: "mid", crease: "lo" }) + S(cyl(x, y, PUL_J + 2.2, PUL_Z + PUL_H, 0.6, 56), { tone: "lo" });
}
function beltNear() { return S(beltRun(runs[1]), { tone: "lo", crease: "lo" }); }
function headLow() {
  const out = [];
  const [x, y] = HEAD;
  out.push(S(cyl(x, y, 5, 0, 3, 20), { tone: "lo" }));
  out.push(S(cyl(x, y, 2.6, 3, 50, 16), { tone: "mid", crease: "none", inner: L(k.sideArc(x, y, 2.6, 30, P, 12), { tone: "faint" }) }));
  out.push(S(slab({ x: x - 1.5, y: y - 6, w: 3.5, d: 12, r: 0.6 }, 52, 12.4, 2, 0.3), { tone: "mid" }));   // spine
  out.push(S(slab({ x: x + 2, y: y - 6, w: 10, d: 12, r: 0.8 }, PUL_Z + PUL_H + 0.6, DISC_Z - PUL_Z - PUL_H - 1.2, 2, 0.3), { tone: "mid" }));   // lower jaw (LED side)
  return out.join("");
}
function headHigh() {
  const [x, y] = HEAD;
  return S(slab({ x: x + 2, y: y - 6, w: 10, d: 12, r: 0.8 }, DISC_Z + DISC_H + 0.6, 3.2, 2, 0.4), { tone: "mid" }) + screws([[x + 5, y - 3], [x + 5, y + 3]], DISC_Z + DISC_H + 3.8, 0.45);
}
function hubLow() { return S(cyl(J[0], J[1], 11, PUL_Z + PUL_H + 0.6, DISC_Z - PUL_Z - PUL_H - 0.6, 36), { tone: "mid" }); }
function disc() { return S(cyl(J[0], J[1], DISC_R, DISC_Z, DISC_H, 72), { tone: "hi", crease: "lo" }); }
function hubHigh() {
  const [x, y] = J;
  return S(cyl(x, y, 11, DISC_Z + DISC_H, 4, 36), { tone: "mid" }) + S(cyl(x, y, 16, DISC_Z + DISC_H + 4, Z1 - DISC_Z - DISC_H - 4, 48, 0.6), { tone: "mid", inner: L(k.sideArc(x, y, 16, Z1 - 4, P, 32), { tone: "faint" }) });
}

// ---------- bench power supply (24 V for the driver) with an E-stop on top ----------
function psu() {
  const out = [];
  out.push(`<path class="iso-halo" d="${k.haloOf(PSU, 0, PSU_H, P)}" style="filter:blur(5px)"/>`);
  for (const [x, y] of byDepth(k.corners(PSU, 6))) out.push(S(cyl(x, y, 2.6, 0, 2.4, 14), { tone: "lo" }));
  out.push(S(slab(PSU, 2.4, PSU_H - 2.4, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(PSU, 7, P, 4), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(PSU, 3.5), PSU_H, P, 4), { tone: "faint" }));
  out.push(L(Array.from({ length: 6 }, (_, i) => k.planOutline({ x: PSU.x + 30 + i * 4.6, y: PSU.y + 6, w: 2.2, d: 14, r: 1.1 }, PSU_H, P, 3)).join(""), { tone: "lo" }));
  // +y face: display window, set knobs, output posts
  const yF = PSU.y + PSU.d, f = (pts) => k.pathOf(pts.map(([x, z]) => at([x, yF, z])), true);
  out.push(`<path class="iso-line" data-tone="mid" d="${f([[PSU.x + 6, 13], [PSU.x + 26, 13], [PSU.x + 26, 21], [PSU.x + 6, 21]])}"/>`);
  out.push(`<path class="scope-glass" d="${f([[PSU.x + 7, 14], [PSU.x + 25, 14], [PSU.x + 25, 20], [PSU.x + 7, 20]])}"/>`);
  out.push(k.faceTextSvg(k.sideMatrix([PSU.x + 9, yF], 15.4, P, "left"), "24.0V", { size: 4.4, tone: "hi" }).replace('class="iso-face-text"', 'class="iso-face-text psu-digits"'));
  for (const x of [PSU.x + 34, PSU.x + 44]) out.push(L(k.sideRing([x, yF, 17], 3, "y", P, 20), { tone: "mid" }), D([at([x, yF, 17])], { size: 0.55, tone: "mid" }));
  for (const x of [PSU.x + 52, PSU.x + 57]) out.push(L(k.sideRing([x, yF, 9], 1.8, "y", P, 14), { tone: "mid" }));
  // E-stop: yellow-less, monochrome mushroom on a collar
  const es = [PSU.x + 14, PSU.y + 18];
  out.push(S(cyl(es[0], es[1], 7, PSU_H, 2.4, 32, 0.4), { tone: "lo" }));
  out.push(S(cyl(es[0], es[1], 3.6, PSU_H + 2.4, 2.6, 20), { tone: "mid" }));
  out.push(S(cyl(es[0], es[1], 6, PSU_H + 5, 3.4, 36, 0.6), { tone: "hi", crease: "lo", inner: L(k.sideArc(es[0], es[1], 6, PSU_H + 6.4, P, 24), { tone: "faint" }) }));
  // output terminals on the −x face, where the 24 V leads leave
  return out.join("");
}

// ---------- joint-angle scale on the bench, under the gripper's path ----------
function protractor() {
  const out = [];
  const b0 = ARC.from * DEG + DELTA - 0.03, b1 = ARC.to * DEG + DELTA + 0.03, n = 72;
  const outer = Array.from({ length: n + 1 }, (_, i) => { const b = b0 + ((b1 - b0) * i) / n; return [J[0] + ARC.r1 * Math.cos(b), J[1] + ARC.r1 * Math.sin(b)]; });
  const inner = Array.from({ length: n + 1 }, (_, i) => { const b = b1 - ((b1 - b0) * i) / n; return [J[0] + ARC.r0 * Math.cos(b), J[1] + ARC.r0 * Math.sin(b)]; });
  out.push(S(k.extrude([...outer, ...inner], 0, 0.7, P, { convex: false }), { tone: "lo", crease: "lo" }));
  const minor = [], major = [];
  for (let th = ARC.from; th <= ARC.to; th += 5) {
    const b = th * DEG + DELTA, big = th % 15 === 0, len = th === 0 ? 4.4 : big ? 3.8 : 2.4;
    const d = k.lineOnTop([J[0] + (ARC.r1 - 0.6) * Math.cos(b), J[1] + (ARC.r1 - 0.6) * Math.sin(b)], [J[0] + (ARC.r1 - 0.6 - len) * Math.cos(b), J[1] + (ARC.r1 - 0.6 - len) * Math.sin(b)], 0.7, P);
    (th === 0 ? out : big ? major : minor).push(th === 0 ? L(d, { tone: "hi" }) : d);
  }
  out.push(L(minor.join(""), { tone: "lo" }), L(major.join(""), { tone: "mid" }));
  const ends = [b0 + 0.012, b1 - 0.012].map((b) => [J[0] + ((ARC.r0 + ARC.r1) / 2) * Math.cos(b), J[1] + ((ARC.r0 + ARC.r1) / 2) * Math.sin(b)]);
  out.push(screws(ends, 0.7, 0.5));
  return out.join("");
}
const spMarker = (spDeg) => {
  const b = spDeg * DEG + DELTA, r = (u) => [J[0] + u * Math.cos(b), J[1] + u * Math.sin(b)];
  return k.lineOnTop(r(ARC.r0), r(ARC.r1), 0.8, P);
};

// ---------- assemble ----------
const live = (name, inner = "") => `<g data-live="${name}">${inner}</g>`;
const body = [
  plate(),
  protractor(),
  psu(),
  live("spMark"),
  live("armShadow"),
  wire("fb"),
  scope(),
  live("scopeTrace"),
  consoleBox(),
  live("knob"),
  wire("sp"),
  comparator(),
  live("meter"),
  wire("err"),
  controller(),
  live("slots"),
  wire("cmd"),
  driver(),
  live("leds"),
  wire("pwr"),
  wire("psu"),
  motor(),
  beltFar(),
  motorPulley(),
  live("motorPulley"),
  robotBase(),
  headLow(),
  jointPulley(),
  live("jointPulley"),
  beltNear(),
  live("beltNearTeeth"),
  hubLow(),
  disc(),
  live("disc"),
  headHigh(),
  live("headLed"),
  hubHigh(),
  live("arm"),
];

// --steps: wrap each item in its assembly stage, for the build time-lapse
const STAGE = [1, 2, 3, 14, 12, 13, 4, 14, 5, 5, 13, 6, 6, 13, 7, 7, 13, 8, 8, 13, 13, 9, 9, 9, 9, 10, 10, 10, 10, 10, 10, 11, 11, 11, 11, 14, 11, 12];
const STEPS = process.argv.includes("--steps");
if (STEPS && STAGE.length !== body.length) throw new Error(`STAGE ${STAGE.length} vs body ${body.length}`);
const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "A SCARA robot arm on a bench, wired as a closed position loop. A setpoint knob feeds a comparator board whose meter shows the error; a PID controller board drives an H-bridge, which turns a geared motor; a timing belt turns the shoulder joint; an optical encoder on the joint feeds the measured angle back along the front of the bench to the comparator's minus input. An oscilloscope traces setpoint and angle.",
  body: STEPS ? body.map((b, i) => `<g data-step="${STAGE[i]}">${b}</g>`) : body,
});

const STATIC = { PLATE, DELTA, ARC, P, J, MOT, L1, W1, Z1, H1, L2, W2, Z2, H2, ELB, PUL_J, PUL_M, PUL_Z, PUL_H, DISC_R, DISC_Z, DISC_H, HEAD, KNOB, KNOB_R, CON_H, METER, METER_R, METER_TOP, FAR, BT, SLOTS, LED_PTS, SCR, SCOPE, BELT, RUNS: runs, WIRES: Object.fromEntries(Object.entries(WIRES).map(([n, w]) => [n, wireLen(w.pts)])) };

const liveJs = readFileSync(join(HERE, "live.js"), "utf8");
const script = kitScript() + "\n" + modelSrc + `\nconst ST = ${JSON.stringify(STATIC)};\n` +
  `const knobPointer = ${knobPointer.toString().replace(/k\./g, "")};\nconst spMarker = ${spMarker.toString().replace(/k\./g, "")};\nconst meterNeedle = ${meterNeedle.toString().replace(/k\./g, "")};\nconst slotDot = ${slotDot.toString().replace(/k\./g, "")};\n`.replace(/\bat\(/g, "atP(") +
  liveJs;

const bodyHtml = k.plateHtml({
  fig: "Fig 3",
  title: "Joint position loop",
  hint: "Drag the knob, or click where the arm should point",
  readout: "setpoint 0.0° · angle 0.0° · error 0.0° · drive 0.00 A",
  keys: [
    { mark: "lit", label: "Arm: the joint under control" },
    { mark: "raised", label: "Knob → comparator → PID → driver → motor → belt → joint" },
    { mark: "edge", label: "Encoder cable: the negative feedback" },
  ],
  caption: "The knob sets the target angle. The comparator subtracts the encoder's measured angle (4096 counts per turn) to get the error; the PID board turns it into a motor current, 1000 times a second; the motor, through a 16:1 gearbox and a 3:1 belt, turns the joint. With Kp 0.30 A/rad, Ki 0.20 A/(rad·s) and Kd 0.040 A·s/rad on a 0.05 kg·m² arm the joint overshoots about 25 % and settles inside 2 % in about 3 s.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Joint setpoint: arrow keys change the target angle" aria-valuemin="-45" aria-valuemax="35" aria-valuenow="0">${svg}</div>`,
});
const EXTRA_CSS = `<style>
.scope-glass{fill:#0a0d0b;stroke:none}
.iso[data-theme="light"] .scope-glass{fill:#1b1f1c}
.scope-trace{fill:none;stroke-width:1;stroke-linecap:round;stroke-linejoin:round}
.scope-trace[data-ch="1"]{stroke:#9fe8b9}
.scope-trace[data-ch="2"]{stroke:#e8d79f;stroke-dasharray:2 2}
.led-on circle{fill:#ffffff;opacity:1}
.iso[data-theme="light"] .led-on circle{fill:#000}
.iso-stage{cursor:crosshair;touch-action:none}
.slot-dot{fill:var(--anatomy-lit)}
.psu-digits{fill:#9fe8b9!important}
.head-led{fill:var(--anatomy-lit)}
.iso-page{width:min(1100px,100% - 32px)}
</style>`;
const html = k.pageHtml({ title: "Joint position loop", theme, body: EXTRA_CSS + bodyHtml, script, width: 1100 });
const out = STEPS ? "robot-arm-loop-steps.html" : theme === "light" ? "robot-arm-loop-light.html" : "robot-arm-loop.html";
writeFileSync(join(HERE, out), html);
console.log("wrote", out, "static solids:", solids);
