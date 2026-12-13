// Shared geometry for the DC motor figure. No imports: the page inlines this file
// (with `export` stripped) after the kit, so `iso` is the kit's projection.
// In Node, build.mjs sets globalThis.iso = k.iso before calling anything here.

export const GT = Math.PI * 2;
export const gDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const gAdd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const gMul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const gUnit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export function gCam(P) {
  const a = ((P.azimuth ?? 45) * Math.PI) / 180;
  const e = ((P.elevation ?? 30) * Math.PI) / 180;
  return {
    V: [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)],
    L: gUnit([-Math.sin(a), Math.cos(a), 1.2]),
  };
}

const G_BANDS = [0, 0.2, 0.42, 0.62];
export function gBand(score) {
  let t = 0;
  while (t < G_BANDS.length && score >= G_BANDS[t]) t++;
  return t;
}

const gF = (v) => (Math.round(v * 10) / 10).toString();
export const gPath = (pts, closed) => (pts.length ? "M" + pts.map((p) => gF(p[0]) + " " + gF(p[1])).join("L") + (closed ? "Z" : "") : "");

// A frame: origin o, axis a, radial u and v (any handedness).
export const gFrame = (o, a, u, v) => ({ o, a, u, v });
export const gAt = (F, s, x, y) => [
  F.o[0] + F.a[0] * s + F.u[0] * x + F.v[0] * y,
  F.o[1] + F.a[1] * s + F.u[1] * x + F.v[1] * y,
  F.o[2] + F.a[2] * s + F.u[2] * x + F.v[2] * y,
];

// Arc points in a frame's (u, v) plane, flagged smooth (third value 1).
export function gArc(r, a0, a1, steps, smooth = 1) {
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = a0 + ((a1 - a0) * i) / steps;
    out.push([r * Math.cos(t), r * Math.sin(t), smooth]);
  }
  return out;
}

// Annular sector polygon (outer arc a0→a1, inner arc back). Ends are sharp.
export function gSector(r0, r1, a0, a1, steps) {
  const outer = gArc(r1, a0, a1, steps);
  const inner = r0 > 0 ? gArc(r0, a1, a0, Math.max(2, Math.round((steps * r0) / r1))) : [[0, 0, 0]];
  outer[0][2] = 0;
  outer[outer.length - 1][2] = 0;
  inner[0][2] = 0;
  inner[inner.length - 1][2] = 0;
  return [...outer, ...inner];
}

export function gRoundRect(hx, hy, r, steps = 4) {
  const out = [];
  const corners = [[hx - r, hy - r, 0], [-hx + r, hy - r, Math.PI / 2], [-hx + r, -hy + r, Math.PI], [hx - r, -hy + r, 1.5 * Math.PI]];
  for (const [cx, cy, a] of corners) for (let i = 0; i <= steps; i++) {
    const t = a + ((Math.PI / 2) * i) / steps;
    out.push([cx + r * Math.cos(t), cy + r * Math.sin(t), i > 0 && i < steps ? 1 : 1]);
  }
  return out;
}

// A prism of any polygon along F.a, painted face by face in true order.
// options: tone (edge tone), crease, cls (extra class), lit, rings: [s...] (lines round
// the visible faces, e.g. laminations or winding turns), ringTone, attrs.
export function gPrism(F, poly, s0, s1, P, o = {}) {
  const { V, L } = gCam(P);
  const n = poly.length;
  let area = 0;
  for (let j = 0; j < n; j++) {
    const a = poly[j], b = poly[(j + 1) % n];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const lo3 = poly.map((p) => gAt(F, s0, p[0], p[1]));
  const hi3 = poly.map((p) => gAt(F, s1, p[0], p[1]));
  const lo = lo3.map((p) => iso(p, P));
  const hi = hi3.map((p) => iso(p, P));
  const faces = [];
  for (let j = 0; j < n; j++) {
    const a = poly[j], b = poly[(j + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const nx = area > 0 ? dy : -dy, ny = area > 0 ? -dx : dx;
    const n3 = gUnit(gAdd(gMul(F.u, nx), gMul(F.v, ny)));
    const c = gMul(gAdd(gAdd(lo3[j], lo3[(j + 1) % n]), gAdd(hi3[j], hi3[(j + 1) % n])), 0.25);
    faces.push({ vis: gDot(n3, V) > 1e-6 && !(o.hide && o.hide(j, poly)), tone: gBand(gDot(n3, L)), depth: gDot(c, V) });
  }
  const capN = [gMul(F.a, -1), F.a];
  const capVis = capN.map((nn) => gDot(nn, V) > 1e-6);
  const capTone = capN.map((nn) => gBand(gDot(nn, L)));
  const smoothAt = (j) => Boolean(poly[j][2]);
  // group runs of visible side faces that join smoothly with the same tone
  let start = 0;
  for (let j = 0; j < n; j++) if (!(faces[j].vis && faces[(j - 1 + n) % n].vis && smoothAt(j) && faces[j].tone === faces[(j - 1 + n) % n].tone)) { start = j; break; }
  const groups = [];
  for (let m = 0; m < n; m++) {
    const j = (start + m) % n;
    if (!faces[j].vis) continue;
    const prev = (j - 1 + n) % n;
    const last = groups[groups.length - 1];
    if (last && last.end === prev && smoothAt(j) && faces[prev].tone === faces[j].tone) {
      last.end = j;
      last.list.push(j);
    } else groups.push({ begin: j, end: j, list: [j], tone: faces[j].tone });
  }
  const ringS = (o.rings || []).filter((s) => s > Math.min(s0, s1) + 0.05 && s < Math.max(s0, s1) - 0.05);
  const cls = (t) => (t === 4 ? `class="iso-top"` : `class="iso-shade" data-shade="${t}"`);
  const edgeTone = o.tone || "hi";
  const creaseTone = o.crease || "faint";
  const edge = (d, kind) => (d ? `<path class="iso-line ${kind === "o" ? "iso-edge" : "iso-crease"}" data-tone="${kind === "o" ? edgeTone : creaseTone}" d="${d}"/>` : "");
  const groupSvg = (g) => {
    const pts = [];
    g.list.forEach((j) => pts.push(lo[j]));
    pts.push(lo[(g.end + 1) % n]);
    const top = [];
    g.list.forEach((j) => top.push(hi[j]));
    top.push(hi[(g.end + 1) % n]);
    let s = `<path ${cls(g.tone)} d="${gPath([...pts, ...top.reverse()], true)}"/>`;
    // rings across this strip
    if (ringS.length) {
      const d = ringS.map((rs) => {
        const ring = [];
        g.list.forEach((j) => ring.push(iso(gAt(F, rs, poly[j][0], poly[j][1]), P)));
        const e = (g.end + 1) % n;
        ring.push(iso(gAt(F, rs, poly[e][0], poly[e][1]), P));
        return gPath(ring);
      }).join("");
      s += `<path class="iso-line" data-tone="${o.ringTone || "lo"}" d="${d}"/>`;
    }
    // longitudinal edges at the group's two ends
    const jb = g.begin, je = (g.end + 1) % n;
    const pb = (jb - 1 + n) % n;
    if (!faces[pb].vis) s += edge(gPath([lo[jb], hi[jb]]), "o");
    else if (!smoothAt(jb)) s += edge(gPath([lo[jb], hi[jb]]), "c");
    if (!faces[je].vis) s += edge(gPath([lo[je], hi[je]]), "o");
    // cap edges along an invisible cap
    g.list.forEach((j) => {
      const k2 = (j + 1) % n;
      if (!capVis[0]) s += edge(gPath([lo[j], lo[k2]]), "o");
      if (!capVis[1]) s += edge(gPath([hi[j], hi[k2]]), "o");
    });
    return s;
  };
  // painter: groups by depth, cap last
  const depthOfGroup = (g) => g.list.reduce((acc, j) => acc + faces[j].depth, 0) / g.list.length;
  groups.sort((a, b) => depthOfGroup(a) - depthOfGroup(b));
  let body = groups.map(groupSvg).join("");
  [0, 1].forEach((ci) => {
    if (!capVis[ci]) return;
    const pts = ci ? hi : lo;
    body += `<path ${cls(capTone[ci])} d="${gPath(pts, true)}"/>`;
    if (o.capLines) body += o.capLines(ci ? s1 : s0);
    let outl = "", cre = "";
    for (let j = 0; j < n; j++) {
      const seg = gPath([pts[j], pts[(j + 1) % n]]);
      if (faces[j].vis) cre += seg;
      else outl += seg;
    }
    body += edge(cre, "c") + edge(outl, "o");
  });
  const centre = gMul(gAdd(gAt(F, s0, 0, 0), gAt(F, s1, 0, 0)), 0.5);
  const extra = o.attrs ? " " + o.attrs : "";
  return { svg: `<g class="iso-solid${o.cls ? " " + o.cls : ""}" data-seamless${o.lit ? " data-lit" : ""}${extra}>${body}</g>`, depth: gDot(centre, V) };
}

// Visible line along the side of a cylinder (axis F.a) at angle t, from s0 to s1.
// Returns "" when the line is round the back.
export function gSideLine(F, r, t, s0, s1, P, least = 0.03) {
  const { V } = gCam(P);
  const nrm = gAdd(gMul(F.u, Math.cos(t)), gMul(F.v, Math.sin(t)));
  if (gDot(nrm, V) < least) return "";
  return gPath([iso(gAt(F, s0, r * Math.cos(t), r * Math.sin(t)), P), iso(gAt(F, s1, r * Math.cos(t), r * Math.sin(t)), P)]);
}

export const gFacing = (F, t, P) => gDot(gAdd(gMul(F.u, Math.cos(t)), gMul(F.v, Math.sin(t))), gCam(P).V);

// A helix round F.a from s0 to s1; returns { back, front } path strings.
export function gHelix(F, r, s0, s1, turns, P, steps = 18) {
  const { V } = gCam(P);
  const total = Math.round(turns * steps);
  const back = [], front = [];
  let run = [], runFront = null;
  for (let i = 0; i <= total; i++) {
    const f = i / total;
    const t = f * turns * GT;
    const s = s0 + (s1 - s0) * f;
    const p = iso(gAt(F, s, r * Math.cos(t), r * Math.sin(t)), P);
    const isFront = gDot(gAdd(gMul(F.u, Math.cos(t)), gMul(F.v, Math.sin(t))), V) >= 0;
    if (runFront === null) runFront = isFront;
    if (isFront !== runFront) {
      run.push(p);
      (runFront ? front : back).push(gPath(run));
      run = [p];
      runFront = isFront;
    } else run.push(p);
  }
  if (run.length > 1) (runFront ? front : back).push(gPath(run));
  return { back: back.join(""), front: front.join("") };
}
