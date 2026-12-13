// Shared setup for the two p1_transformer figures: kit import, helpers, page CSS.
import { homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const ANATOMY = process.env.ANATOMY_DIR || join(homedir(), ".claude", "skills", "anatomy");
export const k = await import(pathToFileURL(join(ANATOMY, "kit", "iso-kit.mjs")).href);
export const G = await import(pathToFileURL(join(ANATOMY, "kit", "lathe.mjs")).href);
export const { kitScript } = await import(pathToFileURL(join(ANATOMY, "scripts", "inline-kit.mjs")).href);

export const WIDTH = 760;
export const HEIGHT = 420;
export const PAGE_WIDTH = 820;

export function helpers(P) {
  const at = (p) => k.iso(p, P);
  return {
    at,
    S: (paths, o) => k.solidSvg(paths, o),
    L: (d, o) => k.lineSvg(d, o),
    D: (pts, o) => k.dotsSvg(pts, o),
    seg: (a, b) => k.segment(a, b, P),
    poly: (pts, closed = false) => k.pathOf(pts.map(at), closed),
    byDepth: (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], a[2] || 0], P) - k.depthOf([b[0], b[1], b[2] || 0], P)),
    depth: (p) => k.depthOf(p, P),
    // a closed rectangle on a vertical face: face "y" at y = c spans x0..x1, face "x" at x = c spans y0..y1
    faceRect: (face, c, a0, a1, z0, z1) =>
      face === "y"
        ? k.pathOf([[a0, c, z0], [a1, c, z0], [a1, c, z1], [a0, c, z1]].map(at), true)
        : k.pathOf([[c, a0, z0], [c, a1, z0], [c, a1, z1], [c, a0, z1]].map(at), true),
    sag: (a, b, dip, n = 18) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n;
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - dip * 4 * t * (1 - t)];
      }),
  };
}

// Extra page CSS: a multi-line readout, a lit stage plate, glowing windows, the power token.
export const EXTRA_CSS = `
.iso-plate{padding:56px 26px 74px}
.iso-plate-corner[data-corner="readout"]{white-space:pre;text-align:right;line-height:1.55}
.iso-plate-corner[data-corner="readout"] b{font-weight:400;color:var(--anatomy-lit)}
.iso-plate-corner[data-corner="readout"] i{font-style:normal;color:var(--anatomy-muted)}
.iso-face-text[data-tone="lit"]{fill:var(--anatomy-lit)}
.iso-face-text{font-family:var(--anatomy-mono)}
.gx-glass{fill:var(--anatomy-shade-0);transition:none}
.gx-glass[data-on]{fill:var(--anatomy-lit);fill-opacity:.82}
.gx-token{fill:var(--anatomy-lit)}
.gx-glow{fill:var(--anatomy-lit);opacity:.18;filter:blur(2.5px)}
.gx-flow{fill:none;stroke:var(--anatomy-lit);stroke-width:1.1;stroke-linecap:round;stroke-dasharray:3 5}
.gx-flux{fill:none;stroke:var(--anatomy-lit);stroke-width:1;stroke-linecap:round;stroke-dasharray:4 6}
.iso-stage:focus-visible{outline:1px solid var(--anatomy-muted);outline-offset:6px}
`;
