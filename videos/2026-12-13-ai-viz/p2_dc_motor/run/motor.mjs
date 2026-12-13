// Motor model + rotating armature, shared by build.mjs (Node) and the page (inlined,
// `export` stripped). Depends on geom.mjs and the kit's `iso`.

// ---- the model (true numbers, used by readout and motion) ----
export const M = {
  volts: 6.0, // supply
  ohms: 4.0, // armature resistance (two coils + brushes)
  amps: 0.5, // steady coil current magnitude (inductance smooths it)
  kPeak: 0.02, // N·m/A = V·s/rad, peak torque / back-EMF constant of the single coil pair
  turns: 70, // turns per coil
  tesla: 0.4, // gap flux density under a pole
  commHalf: (12 * Math.PI) / 180, // brush bridges both segments for ±12°
  slow: 100, // drawn at 1/100 speed
};
// steady state: V = I·R + (2/π)·k·ω  →  ω = (V − I·R) / ((2/π)·k)
M.omega = (M.volts - M.amps * M.ohms) / ((2 / Math.PI) * M.kPeak); // rad/s
M.rpm = (M.omega * 60) / (2 * Math.PI); // 3000
M.drawnRate = M.omega / M.slow; // rad/s on screen

// Rotor angle θ: pole A points at angle θ from +z toward −y (rotation about +x).
// The + brush is at the top; it rides segment 1 for θ in (0, π).
export function motorState(theta) {
  const t = ((theta % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  let d = t % Math.PI;
  if (d > Math.PI / 2) d -= Math.PI;
  const sigma = Math.cos(t) > 0 ? 1 : -1;
  const share = Math.max(-1, Math.min(1, d / M.commHalf));
  const coil = M.amps * share * sigma; // + means current runs A→B
  const torque = M.kPeak * coil * Math.sin(t); // N·m, never negative
  const commutating = Math.abs(d) < M.commHalf;
  return { t, coil, torque, commutating, spark: commutating ? 1 - Math.abs(d) / M.commHalf : 0, segment: t < Math.PI ? 1 : 2 };
}

// ---- geometry (world units; axis along x at height ZA) ----
export const D = {
  ZA: 52,
  shaftR: 3.5,
  core: [-32, 32],
  shoe: { p0: 14.5, r: 22, half: Math.acos(14.5 / 22) },
  hub: { p: 5.5, q: 4.5 },
  coil: { p0: 5.5, p1: 14.4, hx: 36, hq: 10.5, rc: 4 },
  comm: { x0: 42, x1: 54, r: 9, rIn: 6 },
};

const rotFrame = (theta) => {
  const p = [0, -Math.sin(theta), Math.cos(theta)];
  const q = [0, Math.cos(theta), Math.sin(theta)];
  return { p, q };
};

// Build the armature at angle θ. Returns { far, near } SVG strings for the core and
// coils (far side drawn before the shaft, near side after), and current-path lines.
export function armature(theta, P, shaftSvg, flowSign) {
  const { V } = gCam(P);
  const { p, q } = rotFrame(theta);
  const O = [0, 0, D.ZA];
  const X = [1, 0, 0];
  const FX = gFrame(O, X, p, q); // (u, v) = (p, q), s along x
  const laminations = [];
  for (let s = D.core[0] + 2.5; s < D.core[1] - 1; s += 2.5) laminations.push(s);
  const items = {};
  // pole shoes (circular segment, convex)
  const shoePoly = (sign) => {
    const h = D.shoe.half;
    const arc = gArc(D.shoe.r, -h, h, 16);
    arc[0][2] = 0;
    arc[arc.length - 1][2] = 0;
    return arc.map(([x, y, sm]) => [sign * x, sign * y, sm]);
  };
  items.shoeA = gPrism(FX, shoePoly(1), D.core[0], D.core[1], P, { tone: "hi", crease: "lo", rings: laminations, ringTone: "faint", attrs: 'data-name="core"' });
  items.shoeB = gPrism(FX, shoePoly(-1), D.core[0], D.core[1], P, { tone: "hi", crease: "lo", rings: laminations, ringTone: "faint", attrs: 'data-name="core"' });
  const hub = [[D.hub.p, -D.hub.q], [D.hub.p, D.hub.q], [-D.hub.p, D.hub.q], [-D.hub.p, -D.hub.q]];
  items.hub = gPrism(FX, hub, D.core[0], D.core[1], P, { tone: "hi", crease: "lo", rings: laminations, ringTone: "faint", attrs: 'data-name="core"' });
  // coils: prisms along ±p, cross-section rounded rect in (x, q), split in x into back
  // end-turn, middle and front end-turn so each orders cleanly against the shoe.
  const c = D.coil;
  const coilParts = (sign) => {
    const axis = gMul(p, sign);
    const F = gFrame(O, axis, X, gMul(q, sign));
    const rr = gRoundRect(c.hx, c.hq, c.rc, 4);
    const clipX = (lo, hi) => {
      // cut the rounded rect to lo ≤ x ≤ hi (convex clip against two lines)
      const clip = (poly, keep) => {
        const out = [];
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length];
          const ka = keep(a), kb = keep(b);
          if (ka) out.push(a);
          if (ka !== kb) {
            const fa = ka ? keep.f(a) : keep.f(a), fb = keep.f(b);
            const t = fa / (fa - fb);
            out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0]);
          }
        }
        return out;
      };
      const kLo = (pt) => pt[0] >= lo - 1e-9;
      kLo.f = (pt) => pt[0] - lo;
      const kHi = (pt) => pt[0] <= hi + 1e-9;
      kHi.f = (pt) => hi - pt[0];
      return clip(clip(rr, kLo), kHi);
    };
    const turns = [];
    for (let s = c.p0 + 1.1; s < c.p1 - 0.5; s += 1.1) turns.push(s);
    const style = (piece) => ({ tone: "hi", crease: "lo", rings: turns, ringTone: "lo", cls: "coil", attrs: `data-name="coil" data-piece="${piece}"` });
    return {
      back: gPrism(F, clipX(-c.hx, D.core[0]), c.p0, c.p1, P, style("back")),
      mid: gPrism(F, clipX(D.core[0], D.core[1]), c.p0, c.p1, P, style("mid")),
      front: gPrism(F, clipX(D.core[1], c.hx), c.p0, c.p1, P, style("front")),
      flow: flowRing(F, rr, (c.p0 + c.p1) / 2 + 0.3, P),
    };
  };
  const A = coilParts(1), B = coilParts(-1);
  const aNear = gDot(p, V) > 0;
  const near = aNear ? { coil: A, shoe: items.shoeA, dir: 1 } : { coil: B, shoe: items.shoeB, dir: -1 };
  const far = aNear ? { coil: B, shoe: items.shoeB, dir: -1 } : { coil: A, shoe: items.shoeA, dir: 1 };
  // risers (coil → commutator hooks) and the series link at the back
  const local = (x, pp, qq) => [x, pp * p[1] + qq * q[1], D.ZA + pp * p[2] + qq * q[2]];
  const polar = (x, r, a) => local(x, r * Math.cos(a), r * Math.sin(a));
  const riserA = [local(36, 9, 6.5), local(39, 9.6, 7.4), polar(41.4, 9.6, 0.95), polar(43.2, 9.6, 0.95)];
  const riserB = riserA.map(([x, y, z]) => [x, -y, 2 * D.ZA - z]);
  const link = [local(-36, 9, -6.5)];
  const a0 = Math.atan2(-6.5, 9);
  for (let i = 0; i <= 12; i++) link.push(polar(-37.5, 8.2, a0 - (Math.PI * i) / 12));
  link.push(local(-36, -9, 6.5));
  const proj = (pts) => gPath(pts.map((pt) => iso(pt, P)));
  const wire = (pts, cls = "") => `<path class="iso-line mt-wire ${cls}" data-tone="mid" d="${proj(pts)}"/>`;
  const flow = (d, dir) => (d ? `<path class="iso-line mt-flow" data-tone="lit" data-dir="${dir}" d="${d}"/>` : "");
  const sideOf = (pts) => gDot(gAdd(pts[Math.floor(pts.length / 2)], [0, 0, -D.ZA]), V) > 0;
  const rA = { svg: wire(riserA) + flow(proj(riserA.slice().reverse()), 1), near: sideOf(riserA) };
  const rB = { svg: wire(riserB) + flow(proj(riserB), 1), near: sideOf(riserB) };
  const lk = { svg: wire(link) + flow(proj(link), 1), near: sideOf(link) };
  const coilSvg = (C, flowDir) => ({ back: C.back.svg, mid: C.mid.svg + flow(C.flow, flowDir), front: C.front.svg });
  const fc = coilSvg(far.coil, far.dir), nc = coilSvg(near.coil, near.dir);
  const wires = [rA, rB, lk];
  const farStr = far.shoe.svg + fc.back + fc.mid + fc.front + wires.filter((w) => !w.near).map((w) => w.svg).join("");
  const nearStr = wires.filter((w) => w.near).map((w) => w.svg).join("") + nc.back + nc.mid + near.shoe.svg + nc.front;
  return farStr + shaftSvg + items.hub.svg + nearStr;
}

// One representative turn round a coil, on its visible faces only, ordered so that
// increasing path length runs counter-clockwise about the coil axis (+p for A).
function flowRing(F, rr, s, P) {
  const { V } = gCam(P);
  const n = rr.length;
  let area = 0;
  for (let j = 0; j < n; j++) area += rr[j][0] * rr[(j + 1) % n][1] - rr[(j + 1) % n][0] * rr[j][1];
  const runs = [];
  let run = [];
  for (let j = 0; j < n; j++) {
    const a = rr[j], b = rr[(j + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const nx = area > 0 ? dy : -dy, ny = area > 0 ? -dx : dx;
    const n3 = gAdd(gMul(F.u, nx), gMul(F.v, ny));
    if (gDot(n3, V) > 1e-6) {
      if (!run.length) run.push(iso(gAt(F, s, a[0], a[1]), P));
      run.push(iso(gAt(F, s, b[0], b[1]), P));
    } else if (run.length) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length) runs.push(run);
  // merge a run that wraps past index 0
  if (runs.length > 1) {
    const first = runs[0], last = runs[runs.length - 1];
    const f0 = first[0], lN = last[last.length - 1];
    if (Math.hypot(f0[0] - lN[0], f0[1] - lN[1]) < 0.01) {
      runs[0] = [...last, ...first.slice(1)];
      runs.pop();
    }
  }
  return runs.map((r) => gPath(r)).join("");
}

// The split ring: two copper half-shells separated by mica slots along the pole axis
// (local angles 0 and π). Segment 1 spans local angles (0, π), the q > 0 side.
export function commutatorSvg(theta, P) {
  const { V } = gCam(P);
  const { p, q } = rotFrame(theta);
  const F = gFrame([0, 0, D.ZA], [1, 0, 0], p, q);
  const c = D.comm;
  const g = 0.13;
  const inner = (j, poly) => Math.hypot(poly[j][0], poly[j][1]) < c.rIn + 0.01 && Math.hypot(poly[(j + 1) % poly.length][0], poly[(j + 1) % poly.length][1]) < c.rIn + 0.01;
  const seg = (a0, a1, name) => gPrism(F, gSector(c.rIn, c.r, a0, a1, 24), c.x0, c.x1, P, { tone: "hi", crease: "lo", hide: inner, cls: "copper", attrs: `data-seg="${name}"` });
  const s1 = seg(g, Math.PI - g, 1), s2 = seg(Math.PI + g, 2 * Math.PI - g, 2);
  // the side whose middle faces the viewer is nearer
  const s1Near = gDot(q, V) > 0;
  const mid = (a) => iso(gAt(F, c.x1, (c.r + c.rIn) / 2 * Math.cos(a), (c.r + c.rIn) / 2 * Math.sin(a)), P);
  const dot = `<circle class="mt-index" cx="${mid(Math.PI / 2)[0].toFixed(1)}" cy="${mid(Math.PI / 2)[1].toFixed(1)}" r="0.7"/>`;
  return (s1Near ? s2.svg + s1.svg : s1.svg + s2.svg) + dot;
}
