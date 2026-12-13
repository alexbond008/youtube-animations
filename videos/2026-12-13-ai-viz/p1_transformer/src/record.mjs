// OpenScreen-style recorder for the Anatomy figures: deterministic frame stepping, synthetic cursor,
// click ripple and eased zooms (CSS transform on the page wrapper), piped straight into ffmpeg.
// node record.mjs <grid|transformer> <tour|wide|stills> [--out dir] [--draft]
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { SCRIPTS } from "./scripts.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ASSET = resolve(HERE, "..");
const [fig, mode] = process.argv.slice(2);
const draft = process.argv.includes("--draft");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const FPS = 30000 / 1001;
const DT = 1000 / FPS;
const PAGE = join(ASSET, "run", fig, `${fig}.html`);
const OUT = join(ASSET, `p1_${fig}_${mode}_1080p.mp4`);
const DSF = draft ? 1 : 2;

const browser = await chromium.launch({ executablePath: CHROME, args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--hide-scrollbars"] });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DSF });
const page = await context.newPage();
page.on("pageerror", (e) => console.error("pageerror", e.message));
if (process.env.DEBUG) page.on("console", (m) => console.log("console", m.text()));
await page.clock.install({ time: 0 });
await page.goto(pathToFileURL(PAGE).href);
await page.clock.pauseAt(1000); // stop natural time: from here the page only moves when we step it
await page.addStyleTag({
  content: `html,body{background:#0E0E10!important;margin:0;overflow:hidden}
.iso{--anatomy-page:#0E0E10}
.iso-page{position:absolute!important;left:0;top:0;margin:0!important;width:820px!important;transform-origin:0 0}
.iso-legend{display:none!important}
#rec-cursor{position:fixed;left:0;top:0;width:40px;height:44px;pointer-events:none;z-index:20;will-change:transform;filter:drop-shadow(0 2px 4px rgba(0,0,0,.55))}
#rec-ripple{position:fixed;left:0;top:0;width:100px;height:100px;margin:-50px 0 0 -50px;border-radius:50%;pointer-events:none;z-index:19;opacity:0;border:3px solid rgba(255,255,255,.8);background:rgba(255,255,255,.16)}`,
});
await page.evaluate(() => {
  const c = document.createElement("div");
  c.id = "rec-cursor";
  c.innerHTML = `<svg viewBox="0 0 26 29" width="40" height="44"><path d="M1 1 L1 23 L6.6 17.7 L10.4 26.4 L14.3 24.7 L10.6 16.2 L17.9 16.2 Z" fill="#000"/><path d="M2.8 4.4 L2.8 18.8 L7.1 14.9 L11.2 23.9 L12.6 23.3 L8.6 14.4 L14.1 14.4 Z" fill="#fff"/></svg>`;
  document.body.appendChild(c);
  const r = document.createElement("div");
  r.id = "rec-ripple";
  document.body.appendChild(r);
});
// base fit: the card fills the frame height
const fit = await page.evaluate(() => {
  const r = document.querySelector(".iso-plate").getBoundingClientRect();
  const s = Math.min(1840 / r.width, 1040 / r.height);
  return { s, tx: (1920 - r.width * s) / 2 - r.left * s, ty: (1080 - r.height * s) / 2 - r.top * s };
});
async function camera(c) {
  const S = fit.s * c.z;
  const tx = fit.tx * c.z - c.cx * c.z + 960;
  const ty = fit.ty * c.z - c.cy * c.z + 540;
  await page.evaluate(([S, tx, ty]) => { document.querySelector(".iso-page").style.transform = `matrix(${S},0,0,${S},${tx},${ty})`; }, [S, tx, ty]);
}
await camera({ cx: 960, cy: 540, z: 1 });
await page.clock.runFor(200);
// anchors in base (z = 1) frame coordinates
const anchors = await page.evaluate((sels) => {
  const out = {};
  for (const [name, sel] of Object.entries(sels)) {
    const els = [...document.querySelectorAll(sel)];
    if (!els.length) continue;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const el of els) { const r = el.getBoundingClientRect(); x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); }
    out[name] = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
  }
  return out;
}, SCRIPTS[fig].anchors);
const plan = SCRIPTS[fig][mode](anchors);
console.log(fig, mode, plan.duration.toFixed(1) + " s", Object.keys(anchors).join(","));

const toScreen = (p, c) => [(p[0] - c.cx) * c.z + 960, (p[1] - c.cy) * c.z + 540];
let ff = null;
const stillsDir = join(ASSET, "qa");
if (mode !== "stills" && mode !== "key") {
  ff = spawn(FFMPEG, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30000/1001", "-i", "-",
    "-vf", "scale=1920:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p",
    "-c:v", "libx264", "-crf", "14", "-preset", draft ? "veryfast" : "slow", "-pix_fmt", "yuv420p",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-an", "-movflags", "+faststart", OUT], { stdio: ["pipe", "inherit", "inherit"] });
} else mkdirSync(stillsDir, { recursive: true });
const write = (buf) => new Promise((ok) => (ff.stdin.write(buf) ? ok() : ff.stdin.once("drain", ok)));

const frames = Math.round(plan.duration * FPS);
let mouse = null, down = false, last = null;
let follow = null;
const fired = new Set();
for (let f = 0; f < frames; f++) {
  const t = f / FPS;
  let cam = plan.camera(t);
  if (plan.follow && plan.follow(t)) {
    const tok = await page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, plan.follow(t).sel);
    // token position in base coordinates, from the current camera
    const prev = follow || { cx: cam.cx, cy: cam.cy };
    const bx = (tok[0] - 960) / last.z + last.cx, by = (tok[1] - 540) / last.z + last.cy;
    const k = 1 - Math.exp(-(1 / FPS) / 0.55);
    follow = { cx: prev.cx + (bx - prev.cx) * k, cy: prev.cy + (by - prev.cy) * k };
    const w = plan.follow(t).w;
    cam = { z: cam.z, cx: cam.cx + (follow.cx - cam.cx) * w, cy: cam.cy + (follow.cy - cam.cy) * w };
  } else follow = null;
  await camera(cam);
  last = cam;
  const cur = plan.cursor(t);
  if (cur) {
    let [sx, sy] = toScreen(cur, cam);
    if (plan.pinAfter !== undefined && t > plan.pinAfter && mouse) [sx, sy] = mouse; // cursor rests on screen while the camera moves
    if (!mouse || Math.hypot(sx - mouse[0], sy - mouse[1]) > 0.05) { await page.mouse.move(sx, sy); mouse = [sx, sy]; }
    await page.evaluate(([x, y]) => { const c = document.getElementById("rec-cursor"); c.style.display = "block"; c.style.transform = `translate(${x - 2}px,${y - 2}px)`; }, [sx, sy]);
  } else await page.evaluate(() => { document.getElementById("rec-cursor").style.display = "none"; });
  for (const ev of plan.events || []) {
    if (t >= ev.t && !fired.has(ev)) {
      fired.add(ev);
      if (ev.type === "down") { await page.mouse.down(); down = true; }
      if (ev.type === "up") { await page.mouse.up(); down = false; }
      if (ev.type === "click") { await page.mouse.down(); await page.mouse.up(); }
      if (process.env.DEBUG) console.log("event", ev.type, t.toFixed(2), mouse, await page.evaluate(() => document.querySelector("[data-readout]").textContent.split("\n")[0]));
    }
  }
  // click ripple
  const rip = (plan.events || []).filter((ev) => (ev.type === "click" || ev.type === "down") && t >= ev.t && t < ev.t + 0.55).pop();
  if (rip && mouse) {
    const p = (t - rip.t) / 0.55, e = 1 - (1 - p) ** 3;
    await page.evaluate(([x, y, e, p]) => { const r = document.getElementById("rec-ripple"); r.style.transform = `translate(${x}px,${y}px) scale(${0.16 + 0.84 * e})`; r.style.opacity = String(1 - p); }, [mouse[0], mouse[1], e, p]);
  } else await page.evaluate(() => { document.getElementById("rec-ripple").style.opacity = "0"; });
  await page.clock.runFor(DT);
  if (mode === "stills" || mode === "key") {
    if (plan.stills.some((s) => Math.abs(s.t - t) < 0.5 / FPS)) {
      const s = plan.stills.find((s) => Math.abs(s.t - t) < 0.5 / FPS);
      await page.screenshot({ path: join(s.dir ? join(ASSET, s.dir) : stillsDir, s.name), type: "png" });
      console.log("still", s.name);
    }
  } else {
    const buf = await page.screenshot({ type: "jpeg", quality: 95 });
    await write(buf);
    if (f === frames - 1) for (let i = 0; i < Math.round(FPS); i++) await write(buf);
  }
  if (f % 150 === 0) console.log(`frame ${f}/${frames}`);
  if (process.env.DEBUG && f % 15 === 0 && fig === "transformer") console.log(t.toFixed(2), JSON.stringify(await page.evaluate(() => window.__xfmr.state())));
}
await browser.close();
if (ff) {
  ff.stdin.end();
  await new Promise((ok) => ff.on("close", ok));
  console.log("wrote", OUT);
}
