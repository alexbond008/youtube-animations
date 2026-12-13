
// ---------- live: the loop model drives every moving part ----------
const { PLATE, ARC, DELTA, P, J, MOT, L1, W1, Z1, H1, L2, W2, Z2, H2, ELB, PUL_J, PUL_M, PUL_Z, PUL_H, DISC_R, DISC_Z, DISC_H, HEAD, KNOB, KNOB_R, CON_H, METER, METER_R, METER_TOP, FAR, BT, SLOTS, LED_PTS, SCR, SCOPE, BELT, RUNS, WIRES } = ST;

const atP = (p) => iso(p, P);
const SP_MIN = -45, SP_MAX = 35;
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const readout = document.querySelector("[data-readout]");
const G = Object.fromEntries([...svg.querySelectorAll("[data-live]")].map((n) => [n.dataset.live, n]));
const pulses = Object.fromEntries([...svg.querySelectorAll("[data-pulse]")].map((n) => [n.dataset.pulse, n]));
const still = matchMedia("(prefers-reduced-motion: reduce)");
const VIEW = towardViewer(P);

const loop = makeLoop(0, 0);
const trace = [];          // [t, θ°, sp°] for the scope
let lastCount = loop.count, ledGlow = 0;

const f1 = (v) => (Math.abs(v) < 0.05 ? "0.0" : (v > 0 ? "+" : "−") + Math.abs(v).toFixed(1));

function stadium(a, b, r, n = 12) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), pts = [];
  for (let i = 0; i <= n; i++) { const t = ang - Math.PI / 2 + (Math.PI * i) / n; pts.push([b[0] + r * Math.cos(t), b[1] + r * Math.sin(t)]); }
  for (let i = 0; i <= n; i++) { const t = ang + Math.PI / 2 + (Math.PI * i) / n; pts.push([a[0] + r * Math.cos(t), a[1] + r * Math.sin(t)]); }
  return pts;
}
const boxAt = (cx, cy, ang, hl, hw, z, h) => {
  const c = Math.cos(ang), s = Math.sin(ang);
  return extrude([[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([u, v]) => [cx + u * c - v * s, cy + u * s + v * c]), z, h, P);
};
const S = (paths, style = {}) => solidSvg(paths, { tone: "mid", ...style });
const L = (d, style) => lineSvg(d, style);
const dots = (pts, style) => dotsSvg(pts, style);
const cyl = (x, y, r, z, h, steps = 28, bevel = 0) => cylinder(x, y, r, z, h, P, steps, bevel);

function armGeom(theta) {
  const E = [J[0] + L1 * Math.cos(theta), J[1] + L1 * Math.sin(theta)];
  const phi = theta + ELB;
  const T = [E[0] + L2 * Math.cos(phi), E[1] + L2 * Math.sin(phi)];
  return { E, T, phi };
}

function armSvg(theta) {
  const { E, T, phi } = armGeom(theta);
  const top1 = Z1 + H1, top2 = Z2 + H2;
  // link 1
  const s1 = stadium(J, E, W1);
  let link1 = S(extrude(s1, Z1, H1, P, { bevel: 0.7 }), { tone: "hi", lit: true, crease: "lo", inner: L(ringSeam(s1, Z1 + 3, P), { tone: "faint" }) });
  link1 += L(onTop(stadium(J, E, W1 - 3.5), top1, P, true), { tone: "faint" });
  const along = (f, off = 0) => [J[0] + (E[0] - J[0]) * f - Math.sin(theta) * off, J[1] + (E[1] - J[1]) * f + Math.cos(theta) * off];
  link1 += dots([along(0.36, 5), along(0.36, -5), along(0.64, 5), along(0.64, -5)].map(([x, y]) => atP([x, y, top1])), { size: 0.5 });
  link1 += S(cyl(J[0], J[1], 8.5, top1, 2.6, 36, 0.4), { tone: "mid" });
  const bc = Array.from({ length: 6 }, (_, i) => [J[0] + 6.2 * Math.cos(theta + i * Math.PI / 3), J[1] + 6.2 * Math.sin(theta + i * Math.PI / 3)]);
  link1 += dots(bc.map(([x, y]) => atP([x, y, top1 + 2.6])), { size: 0.42 });
  // link 2
  const s2 = stadium(E, T, W2);
  let link2 = S(extrude(s2, Z2, H2, P, { bevel: 0.6 }), { tone: "hi", lit: true, crease: "lo" });
  link2 += L(onTop(stadium(E, T, W2 - 3), top2, P, true), { tone: "faint" });
  link2 += S(cyl(E[0], E[1], 8, top2, 3, 36, 0.4), { tone: "mid" });         // elbow brake cover
  link2 += L(ring(E[0], E[1], 5, top2 + 3, P, 24), { tone: "lo" });
  link2 += S(cyl(T[0], T[1], 6.5, top2, 4, 32, 0.4), { tone: "mid" });       // quill bearing cap
  link2 += S(cyl(T[0], T[1], 4.2, top2 + 4, 7, 24), { tone: "mid" });
  link2 += L(ring(T[0], T[1], 2, top2 + 11, P, 16), { tone: "lo" });
  // quill, gripper (hang under link 2)
  let quill = "";
  const fingers = [-1, 1].map((sg) => [T[0] - Math.sin(phi) * 3.6 * sg, T[1] + Math.cos(phi) * 3.6 * sg]).sort((a, b) => depthOf([a[0], a[1], 0], P) - depthOf([b[0], b[1], 0], P));
  for (const [x, y] of fingers) quill += S(boxAt(x, y, phi, 3.2, 1, 12, 10), { tone: "mid" });
  quill += S(boxAt(T[0], T[1], phi, 6, 6.5, 22, 7), { tone: "mid" });
  quill += S(cyl(T[0], T[1], 4.2, 29, Z2 - 29, 24), { tone: "mid", crease: "none", inner: L(sideArc(T[0], T[1], 4.2, 44, P, 14) + sideArc(T[0], T[1], 4.2, 62, P, 14), { tone: "faint" }) });
  // order: what hangs under link 2 goes before it; against link 1, whichever is farther goes first
  const nearest = (() => { const dx = E[0] - J[0], dy = E[1] - J[1]; const f = Math.max(0, Math.min(1, ((T[0] - J[0]) * dx + (T[1] - J[1]) * dy) / (dx * dx + dy * dy))); return [J[0] + dx * f, J[1] + dy * f]; })();
  const quillBehind = depthOf([T[0], T[1], 0], P) < depthOf([nearest[0], nearest[1], 0], P);
  return quillBehind ? quill + link1 + link2 : link1 + quill + link2;
}

function armShadow(theta) {
  const { E, T } = armGeom(theta);
  const d1 = extrude(stadium(J, E, W1 + 2), 0, 0.1, P).fill, d2 = extrude(stadium(E, T, W2 + 2), 0, 0.1, P).fill;
  return `<path class="iso-halo" d="${d1}${d2}" style="opacity:.45;filter:blur(7px)"/>`;
}

// teeth/marks on round things that turn
function sideMarks(cx, cy, r, z0, z1, count, phase) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = phase + (i * 2 * Math.PI) / count;
    const face = Math.cos(a) * VIEW[0] + Math.sin(a) * VIEW[1];
    if (face < 0.08) continue;
    const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    out.push([segment([x, y, z0], [x, y, z1], P), Math.min(1, (face - 0.08) / 0.35)]);
  }
  return fadedSvg(out, { tone: "lo" });
}

function render() {
  const th = loop.theta, sp = loop.sp, meas = loop.meas;
  const eDeg = loop.e / DEG, spDeg = sp / DEG, mDeg = meas / DEG;
  G.knob.innerHTML = L(knobPointer(spDeg), { tone: "lit", free: true }).replace('class="iso-line"', 'class="iso-line" style="stroke-width:1.4"') + dotsSvg([atP([KNOB[0] + (KNOB_R - 3.4) * Math.cos(sp), KNOB[1] + (KNOB_R - 3.4) * Math.sin(sp), CON_H + 11])], { size: 1.1, tone: "hi" });
  G.spMark.innerHTML = L(spMarker(spDeg), { tone: "lit" }).replace('class="iso-line"', 'class="iso-line" style="stroke-width:1.6"');
  G.meter.innerHTML = L(meterNeedle(eDeg), { tone: "lit", free: "start" }).replace('class="iso-line"', 'class="iso-line" style="stroke-width:1.1"');
  const terms = [loop.pTerm, loop.iTerm, loop.dTerm].map((v) => v / 0.3);
  G.slots.innerHTML = terms.map((v, i) => `<circle cx="${slotDot(i, v)[0].toFixed(2)}" cy="${slotDot(i, v)[1].toFixed(2)}" r="1.25" class="slot-dot"/>`).join("");
  const lit = Math.min(5, Math.ceil((Math.abs(loop.u) / 0.5) * 5 - 0.15));
  const on = [], off = [];
  LED_PTS.forEach((p, i) => { const fwd = i >= 5, n = fwd ? i - 4 : 5 - i; ((loop.u > 0) === fwd && n <= lit ? on : off).push(p); });
  G.leds.innerHTML = dotsSvg(off, { size: 0.9, tone: "lo" }) + `<g class="iso-dots led-on">${on.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.05"/>`).join("")}</g>`;
  // motor pulley turns 3× the joint, joint pulley with the joint
  const mp = th * (PUL_J / PUL_M);
  G.motorPulley.innerHTML = L(lineOnTop([MOT[0] + 2.6 * Math.cos(mp), MOT[1] + 2.6 * Math.sin(mp)], [MOT[0] + (PUL_M + 1) * Math.cos(mp), MOT[1] + (PUL_M + 1) * Math.sin(mp)], PUL_Z + PUL_H, P), { tone: "hi" }) +
    L(ring(MOT[0], MOT[1], 2.6, PUL_Z + PUL_H, P, 14), { tone: "lo" }) + sideMarks(MOT[0], MOT[1], PUL_M + 1, PUL_Z, PUL_Z + PUL_H, 14, mp);
  const holes = Array.from({ length: 6 }, (_, i) => th + (i * Math.PI) / 3);
  G.jointPulley.innerHTML = holes.map((a) => L(ring(J[0] + 16.5 * Math.cos(a), J[1] + 16.5 * Math.sin(a), 2.4, PUL_Z + PUL_H, P, 16), { tone: "lo" })).join("") +
    sideMarks(J[0], J[1], PUL_J + 1, PUL_Z, PUL_Z + PUL_H, 44, th);
  // belt teeth on the near run travel at the pulley's rim speed
  const run = RUNS[1], ux = run.to[0] - run.from[0], uy = run.to[1] - run.from[1], len = Math.hypot(ux, uy), pitch = 4.6;
  const nx = -uy / len, ny = ux / len, sgn = nx * VIEW[0] + ny * VIEW[1] > 0 ? 1 : -1;
  const travel = ((th * (PUL_J + 1)) % pitch + pitch) % pitch;
  const teeth = [];
  for (let s = travel; s < len; s += pitch) {
    const x = run.from[0] + (ux * s) / len + nx * 0.8 * sgn, y = run.from[1] + (uy * s) / len + ny * 0.8 * sgn;
    teeth.push(segment([x, y, PUL_Z + 1], [x, y, PUL_Z + PUL_H - 1], P));
  }
  G.beltNearTeeth.innerHTML = L(teeth.join(""), { tone: "mid" });
  // encoder code wheel: 128 marks drawn (the real wheel has 1024 lines, read ×4)
  const marks = [];
  for (let i = 0; i < 128; i++) { const a = th + (i * 2 * Math.PI) / 128; marks.push(lineOnTop([J[0] + (DISC_R - 5.5) * Math.cos(a), J[1] + (DISC_R - 5.5) * Math.sin(a)], [J[0] + (DISC_R - 1.2) * Math.cos(a), J[1] + (DISC_R - 1.2) * Math.sin(a)], DISC_Z + DISC_H, P)); }
  G.disc.innerHTML = L(marks.join(""), { tone: "mid" }) + L(ring(J[0], J[1], DISC_R - 6.5, DISC_Z + DISC_H, P, 56), { tone: "lo" });
  // read-head LED flickers with every count
  ledGlow = loop.count !== lastCount ? 1 : ledGlow * 0.6; lastCount = loop.count;
  const hp = atP([HEAD[0] + 7, HEAD[1] + 6, DISC_Z + DISC_H + 2]);
  G.headLed.innerHTML = `<circle cx="${hp[0].toFixed(1)}" cy="${hp[1].toFixed(1)}" r="1.1" class="head-led" style="opacity:${(0.25 + 0.75 * ledGlow).toFixed(2)}"/>`;
  // arm
  G.arm.innerHTML = armSvg(th);
  G.armShadow.innerHTML = armShadow(th);
  // wire pulses: speed fixed, brightness follows the signal each wire carries
  const t = loop.t;
  const amp = { sp: 1, fb: 1, err: Math.min(1, 0.12 + Math.abs(eDeg) / 8), cmd: Math.min(1, 0.12 + Math.abs(loop.u) / 0.12), pwr: Math.min(1, 0.12 + Math.abs(loop.u) / 0.12), psu: 0.55 };
  for (const [name, el] of Object.entries(pulses)) { el.style.strokeDashoffset = (-(t * 22) % 10.5).toFixed(2); el.style.opacity = amp[name].toFixed(2); }
  // scope: 10 s window, ±90° full scale; CH1 angle, CH2 setpoint
  const yF = SCOPE.y + SCOPE.d, win = 10, mid = (SCR.z0 + SCR.z1) / 2, half = (SCR.z1 - SCR.z0) / 2 - 1;
  const t0 = Math.max(0, t - win);
  const px = (tt) => SCR.x0 + ((tt - t0) / win) * (SCR.x1 - SCR.x0);
  const pz = (deg) => mid + Math.max(-1, Math.min(1, deg / 90)) * half;
  const ch = (idx) => pathOf(trace.filter((r) => r[0] >= t0).map((r) => atP([px(r[0]), yF, pz(r[idx])])));
  G.scopeTrace.innerHTML = `<path class="scope-trace" data-ch="2" d="${ch(2)}"/><path class="scope-trace" data-ch="1" d="${ch(1)}"/>`;
  const text = `setpoint ${f1(spDeg)}° · angle ${f1(mDeg)}° · error ${f1(eDeg)}° · drive ${Math.abs(loop.u) < 0.005 ? "0.00" : (loop.u < 0 ? "−" : "") + Math.abs(loop.u).toFixed(2)} A`;
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuenow", spDeg.toFixed(0));
}

let traceAt = -1;
function advance(dt) {
  stepLoop(loop, dt);
  if (loop.t - traceAt >= 1 / 60) { trace.push([loop.t, loop.meas / DEG, loop.sp / DEG]); traceAt = loop.t; while (trace.length && trace[0][0] < loop.t - 10.2) trace.shift(); }
}

// ---------- input ----------
let touring = !still.matches, tourClock = 0, tourIdx = 0, idleTimer = 0, drag = null;
const TOUR = [-35, 20, -15, 30, -35, 5];
const setSP = (deg) => { loop.sp = Math.max(SP_MIN, Math.min(SP_MAX, deg)) * DEG; };
const quiet = () => { touring = false; clearTimeout(idleTimer); idleTimer = setTimeout(() => { touring = !still.matches; tourClock = 0; }, 8000); };
function toSvg(ev) { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
function floorAt(sx, sy, z) {
  const { sinA, cosA, sinE, cosE, k: kk } = cameraOf(P);
  const u = (sx - P.origin[0]) / kk, v = ((sy - P.origin[1]) / kk + z * cosE) / sinE;
  return [u * sinA + v * cosA, -u * cosA + v * sinA];
}
function knobAngle(sx, sy) { const [x, y] = floorAt(sx, sy, CON_H + 11); return Math.atan2(y - KNOB[1], x - KNOB[0]) / DEG; }
stage.addEventListener("pointerdown", (ev) => {
  const p = toSvg(ev), kc = atP([KNOB[0], KNOB[1], CON_H + 11]);
  quiet();
  if (Math.hypot(p.x - kc[0], p.y - kc[1]) < 40) { drag = "knob"; setSP(knobAngle(p.x, p.y)); }
  else { const [x, y] = floorAt(p.x, p.y, Z1 + 5); setSP((Math.atan2(y - J[1], x - J[0]) - DELTA) / DEG); drag = "aim"; }
  try { stage.setPointerCapture(ev.pointerId); } catch {}
});
stage.addEventListener("pointermove", (ev) => { if (!drag) return; const p = toSvg(ev); quiet(); if (drag === "knob") setSP(knobAngle(p.x, p.y)); });
const end = () => { drag = null; };
stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
stage.addEventListener("keydown", (ev) => {
  const step = { ArrowRight: -5, ArrowDown: -5, ArrowLeft: 5, ArrowUp: 5 }[ev.key];
  if (step === undefined) return;
  ev.preventDefault(); quiet(); setSP(loop.sp / DEG + step);
});

// ---------- clock ----------
let frame = 0, last = 0, manual = false;
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60; last = now;
  if (touring) { tourClock += dt; if (tourClock > 5) { tourClock = 0; setSP(TOUR[tourIdx++ % TOUR.length]); } }
  advance(still.matches ? 3 : dt);
  render();
  frame = manual ? 0 : requestAnimationFrame(tick);
}
window.__anat = {
  manual(on = true) { manual = on; if (on) { cancelAnimationFrame(frame); frame = 0; touring = false; clearTimeout(idleTimer); } else { last = 0; frame = requestAnimationFrame(tick); } },
  advance(dt) { advance(dt); render(); },
  setSP(deg) { setSP(deg); },
  tour(on) { touring = on; tourClock = 0; },
  state: () => ({ t: loop.t, sp: loop.sp / DEG, theta: loop.theta / DEG, meas: loop.meas / DEG, e: loop.e / DEG, u: loop.u }),
  screenOf(p) { const m = svg.getScreenCTM(), q = atP(p); return [m.a * q[0] + m.c * q[1] + m.e, m.b * q[0] + m.d * q[1] + m.f]; },
  P, DELTA, J, Z1, knob: () => [KNOB[0], KNOB[1], CON_H + 11], knobR: KNOB_R,
  arm(theta) { const g = armGeom((theta ?? loop.theta / DEG) * DEG); return { J: [J[0], J[1], Z1 + H1], E: [g.E[0], g.E[1], Z2 + H2], T: [g.T[0], g.T[1], Z2 + H2] }; },
  W: { meter: [METER[0], METER[1], METER_TOP], scope: [SCOPE.x + 46, SCOPE.y + SCOPE.d, 25], pid: [-98, -6, BT], disc: [J[0], J[1], DISC_Z], motor: [MOT[0], MOT[1], 40], head: [HEAD[0] + 7, HEAD[1], DISC_Z] },
};
render();
frame = requestAnimationFrame(tick);
