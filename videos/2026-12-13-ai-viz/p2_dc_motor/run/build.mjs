// Fig: a permanent-magnet DC motor, half-sectioned, on a mounting base.
// node build.mjs [--light]   → dc-motor.html (or dc-motor-light.html)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL = process.env.ANATOMY_SKILL || join(homedir(), ".claude", "skills", "anatomy");
const k = await import(pathToFileURL(join(SKILL, "kit", "iso-kit.mjs")).href);
const G = await import(pathToFileURL(join(SKILL, "kit", "lathe.mjs")).href);
const TB = await import(pathToFileURL(join(SKILL, "kit", "tube.mjs")).href);
const { kitScript } = await import(pathToFileURL(join(SKILL, "scripts", "inline-kit.mjs")).href);
globalThis.iso = k.iso;
const geom = await import(pathToFileURL(join(HERE, "geom.mjs")).href);
Object.assign(globalThis, geom);
const motor = await import(pathToFileURL(join(HERE, "motor.mjs")).href);
const { M, D, armature, commutatorSvg, motorState } = motor;
const { gPrism, gSector, gFrame, gAt, gHelix, gPath, gCam } = geom;

const theme = process.argv.includes("--light") ? "light" : "dark";
const W = 640, H = 400;
const ZA = D.ZA;

// ---------- camera ----------
const PLATE = { x: -98, y: -46, w: 222, d: 104, r: 8 };
const P = k.fitProjection(
  [...k.boxCorners(PLATE, -17, 0), [0, 0, ZA + 42], [0, -42, ZA + 30], [-96, 0, ZA + 8], [-90, -40, ZA], [163, -30, ZA + 26], [150, -40, ZA], [150, 0, ZA - 42]],
  W, H, { pad: 22, azimuth: 62, elevation: 30 },
);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const Dt = (pts, style) => k.dotsSvg(pts, style);
const named = (name, inner, extra = "") => `<g class="pt" data-name="${name}"${extra}>${inner}</g>`;

// stator frame: angle φ from +z toward −y (the back half is φ ∈ [0, π])
const FS = gFrame([0, 0, ZA], [1, 0, 0], [0, 0, 1], [0, -1, 0]);
const FX = G.frameOf([0, 0, ZA], [1, 0, 0], [0, 0, 1], [0, 1, 0]);
const radiusOf = (pt) => Math.hypot(pt[0], pt[1]);
const hideR = (r) => (j, poly) => Math.abs(radiusOf(poly[j]) - r) < 0.01 && Math.abs(radiusOf(poly[(j + 1) % poly.length]) - r) < 0.01;
const half = (r0, r1, steps) => gSector(r0, r1, 0, Math.PI, steps);

// ---------- base ----------
function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -17, 12, P)}"/>`];
  const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
  for (const [x, y] of byDepth(k.corners(PLATE, 20))) {
    out.push(S(k.cylinder(x, y, 7, -17, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -15.4, 3.4, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -12, 12, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(Dt(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // ruler strip along the front edge
  const strip = { x: -80, y: PLATE.y + PLATE.d - 13, w: 146, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(Dt([at([strip.x + 2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2, strip.y + 3.5, 0.6])], { size: 0.45 }));
  // label plate (the one engraved label)
  const plate = { x: 76, y: PLATE.y + PLATE.d - 28, w: 36, d: 16, r: 1.2 };
  out.push(S(k.slabOf(plate, 0, 0.8, P, 3, 0.4), { tone: "mid", crease: "faint" }));
  out.push(k.faceTextSvg(k.topMatrix([plate.x + 18, plate.y + 6.2], 0.8, P, "x"), "6 V DC", { size: 3.4, tone: "mid", anchor: "middle" }));
  for (const yy of [9.4, 11.4, 13.2]) out.push(L(k.lineOnTop([plate.x + 4, plate.y + yy], [plate.x + (yy > 13 ? 20 : 32), plate.y + yy], 0.8, P), { tone: "faint", free: true }));
  out.push(Dt([[plate.x + 2, plate.y + 2], [plate.x + plate.w - 2, plate.y + 2], [plate.x + 2, plate.y + plate.d - 2], [plate.x + plate.w - 2, plate.y + plate.d - 2]].map(([x, y]) => at([x, y, 0.8])), { size: 0.45 }));
  return named("base", out.join(""));
}

// ---------- cradles ----------
const CR = { xs: [-28, 28], half: 34, w: 12, z0: 2.5, rr: 40.4 };
function cradleFlanges() {
  const out = [];
  for (const xc of CR.xs) {
    const plan = { x: xc - 10, y: -40, w: 20, d: 80, r: 2 };
    out.push(S(k.slabOf(plan, 0, 2.5, P, 3, 0.5), { tone: "lo" }));
    out.push(L([-36, 36].map((y) => k.ring(xc, y, 1.9, 2.5, P, 14)).join(""), { tone: "lo" }));
    out.push(Dt([-36, 36].map((y) => at([xc, y, 2.5])), { size: 0.5 }));
  }
  return named("cradle", out.join(""));
}
function cradleHalf(xc, sign) {
  const F = gFrame([xc, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const pts = [[0, CR.z0, 0], [sign * CR.half, CR.z0, 0]];
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const y = sign * CR.half * (1 - i / steps);
    pts.push([y, ZA - Math.sqrt(CR.rr * CR.rr - y * y), i > 0 && i < steps ? 1 : 0]);
  }
  return gPrism(F, pts, -CR.w / 2, CR.w / 2, P, { tone: "mid", crease: "faint" }).svg;
}

// ---------- housing (half-sectioned) ----------
function backCap() {
  const out = [];
  out.push(gPrism(FS, half(6, 10, 16), -62, -56, P, { tone: "mid", hide: hideR(6) }).svg);
  out.push(gPrism(FS, half(6, 40, 48), -56, -50, P, { tone: "mid", hide: hideR(6) }).svg);
  out.push(named("bearing", gPrism(FS, half(3.5, 6, 12), -62, -50, P, { tone: "hi", crease: "lo", hide: hideR(3.5) }).svg));
  return named("capB", out.join(""));
}
function can() {
  return named("can", gPrism(FS, half(37, 40, 64), -50, 58, P, { tone: "mid", rings: [50] }).svg);
}
function magnets() {
  const n = gPrism(FS, gSector(23.5, 37, 0, Math.PI / 3, 18), -36, 36, P, { tone: "red", crease: "faint", cls: "mag-n" }).svg;
  const s = gPrism(FS, gSector(23.5, 37, (2 * Math.PI) / 3, Math.PI, 18), -36, 36, P, { tone: "blue", crease: "faint", cls: "mag-s" }).svg;
  return named("magS", s) + named("magN", n);
}
function frontBearing() {
  const out = [];
  out.push(gPrism(FS, half(6, 10, 16), 64, 70, P, { tone: "mid", hide: hideR(6) }).svg);
  out.push(named("bearing", gPrism(FS, half(3.5, 6, 12), 58, 70, P, { tone: "hi", crease: "lo", hide: hideR(3.5) }).svg));
  return out.join("");
}
const TERM = [{ phi: (40 * Math.PI) / 180, sign: "+" }, { phi: (140 * Math.PI) / 180, sign: "-" }];
const termPoint = (phi, r, x) => [x, -r * Math.sin(phi), ZA + r * Math.cos(phi)];
function frontCap() {
  const out = [];
  out.push(named("card", gPrism(FS, half(5, 35, 40), 55, 57, P, { tone: "lo", crease: "faint", hide: hideR(5) }).svg));
  out.push(gPrism(FS, half(6, 40, 48), 58, 64, P, { tone: "mid", hide: hideR(6) }).svg);
  // through-bolt head and two cap screws on the end face
  out.push(S(G.disc(64, 66.2, 3.2, G.frameOf(termPoint(Math.PI / 2, 33, 0), [1, 0, 0], [0, 0, 1], [0, 1, 0]), P), { tone: "mid" }));
  const pts = [Math.PI * 0.18, Math.PI * 0.82].map((a) => at(termPoint(a, 36, 64)));
  out.push(Dt(pts, { size: 0.5 }));
  return named("capF", out.join(""));
}
function terminals() {
  const out = [];
  for (const t of TERM) {
    const rad = [0, -Math.sin(t.phi), Math.cos(t.phi)];
    const tan = [0, -Math.cos(t.phi), -Math.sin(t.phi)];
    const F = gFrame([0, 0, ZA], [1, 0, 0], rad, tan);
    // insulating grommet on the cap face
    out.push(S(G.disc(64, 65.4, 3.4, G.frameOf(termPoint(t.phi, 28, 0), [1, 0, 0], rad, tan), P), { tone: "lo" }));
    out.push(gPrism(F, [[25, -0.5], [31, -0.5], [31, 0.5], [25, 0.5]], 65.4, 75, P, { tone: "hi", crease: "lo" }).svg);
    out.push(L(gPath(Array.from({ length: 17 }, (_, i) => at(termPoint(t.phi, 28 + 1.2 * Math.cos((i / 16) * Math.PI * 2), 72 + 1.2 * Math.sin((i / 16) * Math.PI * 2))).map((v, idx) => v + (idx === 0 ? 0 : 0))), true), { tone: "lo" }));
  }
  return named("terminal", out.join(""));
}

// ---------- rotor statics ----------
function shaftSvg() {
  const out = [];
  out.push(S(G.solidOf([[-80, 2.9], [-79.4, D.shaftR], [68, D.shaftR]], FX, P), { tone: "hi", crease: "lo", inner: L(G.arcOf(FX, -74, D.shaftR, P), { tone: "lo" }) }));
  return named("shaft", out.join(""));
}
function commutatorBody() {
  const out = [];
  out.push(S(G.disc(39.5, 42, 6.2, FX, P), { tone: "lo" }));
  out.push(S(G.disc(42, 54, D.comm.rIn, FX, P), { tone: "lo" }));
  return out.join("");
}

// ---------- brush gear ----------
function brushGear(up) {
  const F = up ? gFrame([48, 0, ZA], [0, 0, 1], [1, 0, 0], [0, 1, 0]) : gFrame([48, 0, ZA], [0, 0, -1], [1, 0, 0], [0, 1, 0]);
  const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const cheekBack = gPrism(F, rect(-5, -3.7, -4.2, 4.2), 11.5, 29, P, { tone: "mid" }).svg;
  const cheekFront = gPrism(F, rect(3.7, 5, -4.2, 4.2), 11.5, 29, P, { tone: "mid" }).svg;
  const bridge = gPrism(F, rect(-5, 5, -4.2, 4.2), 29, 30.8, P, { tone: "mid" }).svg;
  const foot = gPrism(F, rect(5, 7, -4.2, 4.2), 22, 29, P, { tone: "mid" }).svg;
  const brush = gPrism(F, rect(-3.6, 3.6, -3, 3), 9, 19.5, P, { tone: "hi", crease: "lo", cls: "carbon" }).svg;
  const cap = gPrism(F, rect(-2.6, 2.6, -2.6, 2.6), 19.5, 20.3, P, { tone: "mid" }).svg;
  const helix = gHelix(F, 2.2, 20.3, 29, 5.5, P);
  const spring = named("spring", L(helix.back, { tone: "lo" }) + L(helix.front, { tone: "hi" }));
  // braided pigtail from the brush top to the holder foot
  const pig = [gAt(F, 18.4, 1.4, 3), gAt(F, 19.8, 3.2, 5), gAt(F, 23.2, 5.8, 5.1), gAt(F, 25.4, 6.4, 4.2)].map(at);
  const pigD = gPath(pig);
  const pigtail = named("pigtail", L(pigD, { tone: "mid" }) + `<path class="iso-line mt-flow mt-ext" data-tone="lit" data-dir="${up ? -1 : 1}" d="${pigD}"/>` + Dt([pig[0], pig[3]], { size: 0.45, tone: "hi" }));
  const holder = (s) => named("holder", s);
  const parts = up
    ? [holder(cheekBack), named("brush", brush + cap), spring, holder(cheekFront + bridge + foot), pigtail]
    : [holder(bridge), holder(cheekBack), spring, named("brush", cap + brush), holder(cheekFront + foot), pigtail];
  return parts.join("");
}

// ---------- supply block and flexible leads ----------
const PSU = { x: 92, y: -40, w: 26, d: 30, r: 2 };
const POSTS = [[100, -31], [100, -17]];
function supply() {
  const out = [];
  out.push(S(k.slabOf(PSU, 0, 3, P, 4, 0.5), { tone: "lo" }));
  out.push(S(k.slabOf(k.insetPlan(PSU, 1.5), 3, 15, P, 4, 0.8), { tone: "mid" }));
  const top = 18;
  out.push(L(k.planOutline(k.insetPlan(PSU, 4.5), top, P, 4), { tone: "faint" }));
  // vent slots on the lid, closed slots
  for (let i = 0; i < 4; i++) out.push(L(k.planOutline({ x: 108, y: PSU.y + 7 + i * 4.6, w: 6, d: 1.6, r: 0.8 }, top, P, 3), { tone: "lo" }));
  for (const [x, y] of POSTS) {
    out.push(S(k.cylinder(x, y, 3.2, top, 1.4, P, 20), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 1.3, top + 1.4, 3.6, P, 14), { tone: "hi", crease: "none" }));
    out.push(S(k.cylinder(x, y, 2.5, top + 3.4, 2.2, P, 20), { tone: "mid" }));
    out.push(L(k.knurl(x, y, 2.5, top + 3.4, top + 5.6, 16, P), { tone: "lo" }));
  }
  out.push(Dt([[PSU.x + 3, PSU.y + 3], [PSU.x + PSU.w - 3, PSU.y + PSU.d - 3]].map(([x, y]) => at([x, y, 3])), { size: 0.45 }));
  return named("supply", out.join(""));
}
// a lead from a supply post to a terminal tab tip, as a cubic in 3D; dx = cap offset
const leadPts = (i, dx) => {
  const t = TERM[i];
  const a = 0;
  const tip = termPoint(t.phi, 28, 73.6 + dx);
  const post = [POSTS[i][0], POSTS[i][1], 23.6];
  const mix = (p, q) => p.map((v, j) => v + (q[j] - v) * a);
  const c1 = mix([post[0], post[1], post[2] + 26 + i * 4], [post[0], post[1], 62 + i * 6]);
  const c2 = mix([tip[0] + 16 + i * 3, tip[1], tip[2]], [tip[0] + 18 + i * 4, tip[1], tip[2] + 14 + i * 4]);
  const out = [];
  for (let j = 0; j <= 24; j++) {
    const u = j / 24, v = 1 - u;
    out.push([0, 1, 2].map((k2) => v * v * v * post[k2] + 3 * v * v * u * c1[k2] + 3 * v * u * u * c2[k2] + u * u * u * tip[k2]));
  }
  return out;
};

// ---------- leads, plug and socket (unused) ----------
const SOCK = { x: 80, y: -27, w: 12, d: 22, r: 1.2 };
function socket() {
  const out = [];
  out.push(S(k.slabOf(SOCK, 0, 17, P, 3, 0.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(SOCK, 2.2), 17, P, 3), { tone: "faint" }));
  out.push(Dt([at([SOCK.x + 6, SOCK.y + 4, 17]), at([SOCK.x + 6, SOCK.y + SOCK.d - 4, 17])], { size: 0.5 }));
  return named("socket", out.join(""));
}
function plugAndLeads() {
  const out = [];
  const plug = { x: 92, y: -24, w: 9, d: 16, r: 1.6 };
  const routes = [
    [termPoint(TERM[0].phi, 28, 75), [112, -18, termPoint(TERM[0].phi, 28, 75)[2]], [112, -20, 9.5], [101, -20, 9.5]],
    [termPoint(TERM[1].phi, 28, 75), [107, -18, termPoint(TERM[1].phi, 28, 75)[2]], [107, -12, 9.5], [101, -12, 9.5]],
  ];
  const pieces = [];
  routes.forEach((route) => {
    const pts = G.fillet(route, 6, 7, { P, tube: 1.2 });
    TB.tubePieces(pts, 1.2, P, { maxLength: 14 }).forEach((pc) => pieces.push(pc));
  });
  const V = G.viewOf(P);
  pieces.sort((a, b) => G.dot3(a.mid, V) - G.dot3(b.mid, V));
  // spade receptacles on the tab tips
  for (const t of TERM) {
    const rad = [0, -Math.sin(t.phi), Math.cos(t.phi)];
    const tan = [0, -Math.cos(t.phi), -Math.sin(t.phi)];
    const F = gFrame([0, 0, ZA], [1, 0, 0], rad, tan);
    out.push(gPrism(F, [[25.4, -1.6], [30.6, -1.6], [30.6, 1.6], [25.4, 1.6]], 75, 79, P, { tone: "mid" }).svg);
  }
  out.push(pieces.map((pc) => TB.tubeSvg(pc, { tone: "mid" })).join(""));
  out.push(named("plug", S(k.slabOf(plug, 3, 13, P, 3, 0.5), { tone: "mid" }) + L(k.sideSeam(plug, 8, P, 3), { tone: "faint" })));
  return named("lead", out.join(""));
}

// ---------- assemble ----------
const cradleBack = named("cradle", CR.xs.map((x) => cradleHalf(x, -1)).join(""));
const cradleFront = named("cradle", CR.xs.map((x) => cradleHalf(x, 1)).join(""));
const SHAFT = shaftSvg();
const theta0 = 0.9;
const MOVE = { cap: [84, 0, 0], rotor: [56, 0, 0], capB: [-28, 0, 0] };
const tr = (v) => k.translateAlong(P, v);
const svg = k.figureSvg({
  width: W,
  height: H,
  label: "A permanent-magnet DC motor, cut in half along its axis, sitting in two cradles on a base. Inside the steel can are an N field magnet on top and an S field magnet below. Between them the armature turns: a laminated iron core with two copper coils on a shaft. On the shaft the split-ring commutator carries two copper segments; a carbon brush pressed on by a coil spring touches it from above and another from below. The brushes connect through the end cap's terminals and two leads to a 6 V supply block. Current flows brush, segment, coil; the commutator swaps the coil's ends every half turn so the force keeps turning the rotor the same way.",
  body: [
    base(),
    cradleFlanges(),
    `<g data-move="capB">${backCap()}</g>`,
    cradleBack,
    can(),
    magnets(),
    cradleFront,
    `<g data-move="cap">${named("capF", frontBearing())}</g>`,
    `<g data-move="rotor"><g data-part="armature">${armature(theta0, P, SHAFT)}</g></g>`,
    `<g data-move="cap">${brushGear(false)}</g>`,
    `<g data-move="rotor">${named("comm", commutatorBody() + `<g data-part="comm">${commutatorSvg(theta0, P)}</g>`)}${named("shaft", S(G.disc(54, 58, D.shaftR, FX, P, { rims: "last" }), { tone: "hi", crease: "lo" }))}</g>`,
    `<g data-move="cap">${brushGear(true)}</g>`,
    `<g data-move="cap">${frontCap()}${terminals()}</g>`,
    supply(),
    named("lead", [0, 1].map((i) => `<path class="iso-line mt-lead" data-tone="mid" data-lead="${i}" d="${gPath(leadPts(i, 0).map(at))}"/><path class="iso-line mt-flow mt-ext" data-tone="lit" data-dir="${i ? -1 : 1}" data-leadflow="${i}" d="${gPath(leadPts(i, 0).map(at))}"/>`).join("") + `<g data-part="leadends">${Dt([0, 1].map((i) => at(leadPts(i, 0)[0])), { size: 0.9, tone: "hi" })}</g>`),
    `<g data-move="cap"><g data-part="sparks"></g></g>`,
  ],
});

// ---------- live ----------
const strip = (file) => readFileSync(join(HERE, file), "utf8").replace(/^export /gm, "");
const live = `
${strip("geom.mjs")}
${strip("motor.mjs")}
const P = ${JSON.stringify(P)};
const SHAFT = ${JSON.stringify(SHAFT)};
const MOVE = ${JSON.stringify(MOVE)};
const ZA = D.ZA;
const TERM = ${JSON.stringify(TERM)};
const POSTS = ${JSON.stringify(POSTS)};
const termPoint = ${termPoint.toString()};
const leadPts = ${leadPts.toString()};

const NAMES = ${JSON.stringify({
  can: "Housing: steel can, also the magnets' return path",
  magN: "Field magnet, N pole (stator)",
  magS: "Field magnet, S pole (stator)",
  core: "Armature core: laminated iron (rotor)",
  coil: "Armature winding: 70 turns per pole",
  shaft: "Shaft (drive end on the left)",
  comm: "Split-ring commutator: 2 copper segments",
  brush: "Carbon brush",
  spring: "Brush spring: presses the brush on",
  holder: "Brush holder (brass)",
  pigtail: "Brush lead (braided copper)",
  card: "Brush card (insulating)",
  capF: "End cap, brush end",
  capB: "End cap, drive end",
  bearing: "Sintered bronze bearing",
  terminal: "Terminals: 6 V in, + top brush, − bottom brush",
  lead: "Supply leads",
  supply: "6 V DC supply",
  plug: "Supply plug",
  socket: "Supply socket",
  cradle: "Mounting cradle",
  base: "Base plate",
})};
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const arm = svg.querySelector('[data-part="armature"]');
const comm = svg.querySelector('[data-part="comm"]');
const sparks = svg.querySelector('[data-part="sparks"]');
const movers = [...svg.querySelectorAll("[data-move]")];
const leadNodes = [0, 1].map((i) => [svg.querySelector('[data-lead="' + i + '"]'), svg.querySelector('[data-leadflow="' + i + '"]')]);
let leadDx = -1;
const leadEnds = svg.querySelector('[data-part="leadends"]');
const readout = document.querySelector("[data-readout]");
const hint = document.querySelector('[data-corner="hint"]');
const HINT = hint.textContent;
const still = matchMedia("(prefers-reduced-motion: reduce)");
const SPARK_AT = [[48, 3, D.ZA + 9.2], [48, 3, D.ZA - 9.2]].map((p) => iso(p, P));
let theta = ${theta0}, rate = M.drawnRate, flow = 0, ext = 0, last = 0, frame = 0, visible = false;
const springs = { cap: { x: 0, v: 0, target: 0, at: 0 }, rotor: { x: 0, v: 0, target: 0, at: 0 }, capB: { x: 0, v: 0, target: 0, at: 0 } };
const ORDER = ["cap", "rotor", "capB"];
let apart = false, clock = 0, onLevel = 1;
function setApart(next) {
  apart = next;
  const list = next ? ORDER : [...ORDER].reverse();
  list.forEach((name, i) => { springs[name].target = next ? 1 : 0; springs[name].at = clock + i * 0.32; springs[name].pending = true; });
  stage.setAttribute("aria-pressed", String(next));
}
const fmt = (v, d) => v.toFixed(d);
function draw() {
  const st = motorState(theta);
  const powered = springs.cap.x < 0.02 && springs.rotor.x < 0.02;
  arm.innerHTML = armature(theta, P, SHAFT);
  comm.innerHTML = commutatorSvg(theta, P);
  const sp = powered ? st.spark : 0;
  sparks.innerHTML = sp > 0.02 ? SPARK_AT.map(([x, y]) => '<circle class="mt-spark" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (0.6 + 1.6 * sp).toFixed(2) + '" style="opacity:' + (0.9 * sp).toFixed(2) + '"/>').join("") : "";
  svg.style.setProperty("--flow", (powered ? flow : 0).toFixed(2));
  svg.style.setProperty("--ext", (powered ? ext : 0).toFixed(2));
  onLevel += ((powered ? 1 : 0) - onLevel) * 0.12;
  svg.style.setProperty("--on", onLevel.toFixed(3));
  svg.style.setProperty("--icoil", (onLevel * Math.min(1, Math.abs(st.coil) / M.amps)).toFixed(3));
  for (const node of movers) {
    const s = springs[node.dataset.move];
    const v = MOVE[node.dataset.move];
    if (s.x === 0) node.removeAttribute("transform");
    else node.setAttribute("transform", translateAlong(P, [v[0] * s.x, v[1] * s.x, v[2] * s.x]));
  }
  const dx = MOVE.cap[0] * springs.cap.x;
  if (Math.abs(dx - leadDx) > 0.01) {
    leadDx = dx;
    leadNodes.forEach(([a, b], i) => { const d = gPath(leadPts(i, dx).map((p) => iso(p, P))); a.setAttribute("d", d); b.setAttribute("d", d); });
    leadEnds.innerHTML = [0, 1].flatMap((i) => [leadPts(i, dx)[0], leadPts(i, dx)[24]]).map((p) => iso(p, P)).map(([x, y]) => '<circle class="mt-end" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="0.9"/>').join("");
  }
  let text;
  if (!powered) text = "supply off · rotor " + (springs.rotor.x > 0.5 ? "out" : "coasting") + " · " + Math.round((rate / M.drawnRate) * M.rpm).toLocaleString("en-GB") + " rpm";
  else {
    const dir = Math.abs(st.coil) < 0.03 ? "A⇄B" : st.coil > 0 ? "A→B" : "B→A";
    text = "coil " + dir + " " + (st.coil >= 0 ? "+" : "−") + fmt(Math.abs(st.coil), 2) + " A · torque " + fmt(st.torque * 1000, 1) + " mN·m · " + Math.round(M.rpm).toLocaleString("en-GB") + " rpm";
  }
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuetext", text);
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
  last = now;
  clock += dt;
  for (const name of ORDER) {
    const s = springs[name];
    if (clock < s.at) continue;
    for (let i = 0; i < 4; i++) { s.v += ((s.target - s.x) * 64 - s.v * 14.2) * dt / 4; s.x += s.v * dt / 4; }
    if (Math.abs(s.target - s.x) < 0.0005 && Math.abs(s.v) < 0.001) { s.x = s.target; s.v = 0; }
    s.x = Math.max(-0.05, Math.min(1.05, s.x));
  }
  const powered = springs.cap.x < 0.02 && springs.rotor.x < 0.02 && !apart;
  const want = powered && !still.matches ? M.drawnRate : 0;
  rate += (want - rate) * (1 - Math.exp(-dt / (powered ? 0.9 : 0.6)));
  if (want === 0 && Math.abs(rate) < 0.01 * M.drawnRate) rate = 0;
  theta += rate * dt;
  const st = motorState(theta);
  flow -= (st.coil / M.amps) * 9 * dt * (rate / M.drawnRate);
  ext -= 9 * dt * (rate / M.drawnRate);
  draw();
  frame = visible ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
stage.addEventListener("click", () => setApart(!apart));
stage.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); setApart(!apart); } });
let lastOn = null;
stage.addEventListener("pointermove", (e) => {
  const el = e.target.closest && e.target.closest("[data-name]");
  const name = el ? el.dataset.name : null;
  if (name === lastOn) return;
  lastOn = name;
  svg.querySelectorAll("[data-on]").forEach((n) => n.removeAttribute("data-on"));
  if (name) { svg.dataset.focus = name; svg.querySelectorAll('[data-name="' + name + '"]').forEach((n) => n.setAttribute("data-on", "")); }
  else delete svg.dataset.focus;
  hint.textContent = name ? NAMES[name] : HINT;
});
stage.addEventListener("pointerleave", () => { lastOn = null; svg.querySelectorAll("[data-on]").forEach((n) => n.removeAttribute("data-on")); delete svg.dataset.focus; hint.textContent = HINT; });
window.__motor = { iso: (p) => iso(p, P), ZA: D.ZA, MOVE, setApart, get apart() { return apart; }, get theta() { return theta; }, springs, M };
draw();
`;

const CSS = `
<style>
.iso{--mt-n-0:#1c0f10;--mt-n-1:#221213;--mt-n-2:#281516;--mt-n-3:#2e1819;--mt-n-top:#341b1c;
--mt-s-0:#0f1320;--mt-s-1:#121726;--mt-s-2:#151b2c;--mt-s-3:#181f33;--mt-s-top:#1c2439;
--mt-c-0:#0b0b0b;--mt-c-1:#0d0d0d;--mt-c-2:#0f0f0f;--mt-c-3:#111;--mt-c-top:#141414;
--mt-cu-0:#2a2019;--mt-cu-1:#33271d;--mt-cu-2:#3d2e22;--mt-cu-3:#473628;--mt-cu-top:#52402f}
.iso[data-theme="light"]{--mt-n-0:#f0cfcf;--mt-n-1:#f4d9d9;--mt-n-2:#f7e2e2;--mt-n-3:#faeaea;--mt-n-top:#fdf2f2;
--mt-s-0:#cdd6f0;--mt-s-1:#d8dff4;--mt-s-2:#e1e7f7;--mt-s-3:#e9eefa;--mt-s-top:#f2f5fd;
--mt-c-0:#a9a9a6;--mt-c-1:#b4b4b1;--mt-c-2:#bfbfbc;--mt-c-3:#c9c9c6;--mt-c-top:#d3d3d0;
--mt-cu-0:#e6d6c6;--mt-cu-1:#ecdfd1;--mt-cu-2:#f1e7dc;--mt-cu-3:#f5eee6;--mt-cu-top:#faf5ef}
.mag-n>.iso-shade[data-shade="0"]{fill:var(--mt-n-0);stroke:var(--mt-n-0)}.mag-n>.iso-shade[data-shade="1"]{fill:var(--mt-n-1);stroke:var(--mt-n-1)}
.mag-n>.iso-shade[data-shade="2"]{fill:var(--mt-n-2);stroke:var(--mt-n-2)}.mag-n>.iso-shade[data-shade="3"]{fill:var(--mt-n-3);stroke:var(--mt-n-3)}.mag-n>.iso-top{fill:var(--mt-n-top);stroke:var(--mt-n-top)}
.mag-s>.iso-shade[data-shade="0"]{fill:var(--mt-s-0);stroke:var(--mt-s-0)}.mag-s>.iso-shade[data-shade="1"]{fill:var(--mt-s-1);stroke:var(--mt-s-1)}
.mag-s>.iso-shade[data-shade="2"]{fill:var(--mt-s-2);stroke:var(--mt-s-2)}.mag-s>.iso-shade[data-shade="3"]{fill:var(--mt-s-3);stroke:var(--mt-s-3)}.mag-s>.iso-top{fill:var(--mt-s-top);stroke:var(--mt-s-top)}
.carbon>.iso-shade[data-shade="0"]{fill:var(--mt-c-0);stroke:var(--mt-c-0)}.carbon>.iso-shade[data-shade="1"]{fill:var(--mt-c-1);stroke:var(--mt-c-1)}
.carbon>.iso-shade[data-shade="2"]{fill:var(--mt-c-2);stroke:var(--mt-c-2)}.carbon>.iso-shade[data-shade="3"]{fill:var(--mt-c-3);stroke:var(--mt-c-3)}.carbon>.iso-top{fill:var(--mt-c-top);stroke:var(--mt-c-top)}
.mt-flow{stroke-width:.95;stroke-dasharray:1.4 2.6;stroke-dashoffset:calc(var(--flow,0) * 1px)}
.mt-flow[data-dir="-1"]{stroke-dashoffset:calc(var(--flow,0) * -1px)}
.mt-flow{opacity:var(--icoil,1)}.mt-flow.mt-ext{opacity:var(--on,1)}
.mt-flow.mt-ext{stroke-dashoffset:calc(var(--ext,0) * 1px)}
.mt-flow.mt-ext[data-dir="-1"]{stroke-dashoffset:calc(var(--ext,0) * -1px)}
.mt-wire{stroke-width:.9}
.mt-lead{stroke-width:1.6;stroke-linecap:round}
.mt-spark{fill:var(--anatomy-lit)}
.mt-index{fill:var(--anatomy-hi)}
.mt-end{fill:var(--anatomy-paper);stroke:var(--anatomy-hi);stroke-width:.6}
.copper>.iso-shade[data-shade="0"]{fill:var(--mt-cu-0);stroke:var(--mt-cu-0)}.copper>.iso-shade[data-shade="1"]{fill:var(--mt-cu-1);stroke:var(--mt-cu-1)}
.copper>.iso-shade[data-shade="2"]{fill:var(--mt-cu-2);stroke:var(--mt-cu-2)}.copper>.iso-shade[data-shade="3"]{fill:var(--mt-cu-3);stroke:var(--mt-cu-3)}.copper>.iso-top{fill:var(--mt-cu-top);stroke:var(--mt-cu-top)}
.iso-stage{cursor:pointer;outline:none}
.pt[data-on] .iso-edge{stroke:var(--anatomy-lit)}
.pt[data-on] .iso-top{fill:var(--anatomy-lit-top)}
svg[data-focus] .pt:not([data-on]) .iso-edge[data-tone="hi"]{stroke:var(--anatomy-mid)}
svg[data-focus] .pt:not([data-on]) .iso-edge[data-tone="mid"]{stroke:var(--anatomy-lo)}
</style>`;

const body = k.plateHtml({
  fig: "Fig 2",
  title: "DC motor, half section",
  hint: "Hover a part · click to take apart",
  readout: "coil A→B +0.50 A · torque 7.8 mN·m · 3,000 rpm",
  keys: [
    { mark: "red", label: "N field magnet" },
    { mark: "blue", label: "S field magnet" },
    { mark: "raised", label: "Armature: laminated iron core, two copper coils, shaft" },
    { mark: "edge", label: "Split-ring commutator: two copper segments on the shaft" },
    { mark: "flat", label: "Carbon brushes, springs, brass holders, brush card" },
    { mark: "dim", label: "Steel can, two end caps, bronze bearings" },
    { mark: "dotted", label: "Terminals: 6 V DC in, + to the top brush" },
    { mark: "lit", label: "Current: brush → segment → coil → segment → brush" },
  ],
  caption:
    "Half section of a two-pole permanent-magnet DC motor. Current enters at the top brush, flows through one commutator segment into the coils and leaves by the other segment and the bottom brush. The field pushes the coil sides sideways, so the armature turns; every half turn the gap between the segments passes under the brushes and the coil current reverses, so the push keeps turning it the same way. Model: 6 V, 4 Ω, 0.5 A, k = 0.02 N·m/A: torque = k·I·|sin θ| (peak 10 mN·m), 3,000 rpm; motion drawn at 1/100 speed.",
  body: `<div class="iso-stage" tabindex="0" role="button" aria-pressed="false" aria-label="DC motor: Space takes it apart">${svg}</div>`,
});

const name = theme === "light" ? "dc-motor-light.html" : "dc-motor.html";
writeFileSync(join(HERE, name), k.pageHtml({ title: "DC motor", theme, body: CSS + body, script: kitScript() + live, width: 720 }));
console.log("wrote", name, "P=", JSON.stringify(P));
