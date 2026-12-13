// Deterministic b-roll recorder for the p3_robot_arm figure.
// node record.mjs still <out.png> [seconds]   one 1920x1080 frame after <seconds> of idle tour
// node record.mjs wide                         ~15 s, idle motion only
// node record.mjs tour [--qa]                  ~55 s scripted tour with cursor + zooms (--qa: stills only)
// The page is put in manual clock mode (window.__anat.manual) and advanced 1/29.97 s per frame.
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ASSET = join(HERE, "..");
const PAGE = pathToFileURL(join(ASSET, "run", "robot-arm-loop.html")).href;
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const FPS = 30000 / 1001, DT = 1 / FPS;
const mode = process.argv[2] || "tour";
const QA = process.argv.includes("--qa");

const E = { io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), out: (t) => 1 - Math.pow(1 - t, 3), lin: (t) => t, sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e = "io"] = keys[i], [t0, v0] = keys[i - 1];
    if (t <= t1) { const u = E[e]((t - t0) / (t1 - t0 || 1)); return Array.isArray(v0) ? v0.map((a, j) => a + (v1[j] - a) * u) : v0 + (v1 - v0) * u; }
  }
  return keys[keys.length - 1][1];
}

const CSS = `
html,body{background:#0E0E10!important;margin:0!important;overflow:hidden!important}
.iso{--anatomy-page:#0E0E10}
#cam{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;will-change:transform}
.iso-page{width:1715px!important;margin:0!important;position:absolute;left:102px;top:20px}
.iso-figure{margin:0!important}.iso-legend{display:none!important}
.iso-plate{padding:70px 24px!important}
.iso-plate-corners{inset:28px 32px!important}
.iso-plate-corner{font-size:19px!important}
#cur{position:fixed;left:0;top:0;width:34px;height:34px;pointer-events:none;z-index:9;transform-origin:3px 2px;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6))}
#rip{position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:8}
#rip i{position:absolute;border-radius:50%;border:2.5px solid rgba(255,255,255,.9);transform:translate(-50%,-50%)}
`;
const CURSOR = `<svg id="cur" viewBox="0 0 24 24"><path d="M3 2 L3 19.5 L7.6 15.4 L10.6 22 L13.6 20.7 L10.7 14.2 L16.8 14.2 Z" fill="#fff" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/></svg><div id="rip"></div>`;

async function open(url = PAGE) {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--force-color-profile=srgb", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2, reducedMotion: "no-preference" });
  await page.goto(url);
  await page.waitForFunction(() => window.__anat);
  await page.evaluate(({ css, cursor }) => {
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    const cam = document.createElement("div"); cam.id = "cam";
    const main = document.querySelector(".iso-page"); main.parentNode.insertBefore(cam, main); cam.appendChild(main);
    document.body.insertAdjacentHTML("beforeend", cursor);
    window.__anat.manual(true);
    document.activeElement && document.activeElement.blur();
  }, { css: CSS, cursor: CURSOR });
  // viewBox -> frame affine at identity camera
  const geo = await page.evaluate(() => {
    const svg = document.querySelector(".iso-stage svg"), m = svg.getScreenCTM();
    const ro = document.querySelector("[data-readout]").getBoundingClientRect();
    return { M: [m.a, m.b, m.c, m.d, m.e, m.f], P: window.__anat.P, DELTA: window.__anat.DELTA, J: window.__anat.J, Z1: window.__anat.Z1, knob: window.__anat.knob(), knobR: window.__anat.knobR, W: window.__anat.W, readout: [ro.left + ro.width / 2, ro.top + ro.height / 2, ro.width] };
  });
  return { browser, page, geo };
}

// world -> frame (identity camera), same projection as the kit's iso()
function makeFrameOf(geo) {
  const { P, M } = geo, a = (P.azimuth ?? 45) * Math.PI / 180, e = (P.elevation ?? 30) * Math.PI / 180, k = P.scale * Math.sqrt(1.6);
  return ([x, y, z]) => {
    const sx = P.origin[0] + (x * Math.sin(a) - y * Math.cos(a)) * k, sy = P.origin[1] + ((x * Math.cos(a) + y * Math.sin(a)) * Math.sin(e) - z * Math.cos(e)) * k;
    return [M[0] * sx + M[2] * sy + M[4], M[1] * sx + M[3] * sy + M[5]];
  };
}

function camTransform(z, c) {
  const hw = 960 / z, hh = 540 / z;
  const cx = clamp(c[0], hw, 1920 - hw), cy = clamp(c[1], hh, 1080 - hh);
  return { z, tx: 960 - cx * z, ty: 540 - cy * z };
}

async function applyFrame(page, cam, cursor, ripple) {
  await page.evaluate(({ cam, cursor, ripple }) => {
    document.getElementById("cam").style.transform = `translate(${cam.tx}px,${cam.ty}px) scale(${cam.z})`;
    const cur = document.getElementById("cur");
    if (cursor && cursor.vis > 0) { cur.style.display = "block"; cur.style.opacity = cursor.vis; cur.style.transform = `translate(${cursor.x - 3}px,${cursor.y - 2}px) scale(${cursor.k})`; }
    else cur.style.display = "none";
    const rip = document.getElementById("rip");
    rip.innerHTML = ripple ? `<i style="left:${ripple.x}px;top:${ripple.y}px;width:${16 + 70 * ripple.p}px;height:${16 + 70 * ripple.p}px;opacity:${(1 - ripple.p).toFixed(3)}"></i>` : "";
  }, { cam, cursor, ripple });
}

async function shoot(page, file) { await page.screenshot({ path: file, type: "jpeg", quality: 93 }); }

function encode(dir, out, n) {
  // hold the last frame 1 s
  execFileSync(FFMPEG, ["-y", "-loglevel", "error", "-framerate", "30000/1001", "-i", join(dir, "f%05d.jpg"),
    "-vf", `scale=1920:1080:flags=lanczos:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,tpad=stop_mode=clone:stop_duration=1,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709`,
    "-c:v", "libx264", "-crf", "14", "-preset", "slow", "-pix_fmt", "yuv420p",
    "-color_range", "tv", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-movflags", "+faststart", "-an", out], { stdio: "inherit" });
  console.log("wrote", out, n, "frames + 1 s hold");
}

// ---------- modes ----------
async function still(out, seconds = 7) {
  const { browser, page } = await open();
  await page.evaluate(() => window.__anat.setSP(-30));
  const n = Math.round(seconds * FPS);
  for (let i = 0; i < n; i++) await page.evaluate((dt) => window.__anat.advance(dt), DT);
  await applyFrame(page, camTransform(1, [960, 540]), null, null);
  await page.screenshot({ path: out.replace(/\.png$/, ".tmp.png") });
  execFileSync(FFMPEG, ["-y", "-loglevel", "error", "-i", out.replace(/\.png$/, ".tmp.png"), "-vf", "scale=1920:1080:flags=lanczos", out]);
  rmSync(out.replace(/\.png$/, ".tmp.png"));
  console.log("wrote", out);
  await browser.close();
}

async function wide() {
  const { browser, page } = await open();
  const dir = join(ASSET, ".frames_wide"); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const D = 15, n = Math.round(D * FPS);
  const steps = [[0.4, 25], [5.2, -30], [10.0, 10]];
  await applyFrame(page, camTransform(1, [960, 540]), null, null);
  for (let i = 0; i < n; i++) {
    const t = i * DT;
    for (const [ts, sp] of steps) if (t >= ts && t - DT < ts) await page.evaluate((v) => window.__anat.setSP(v), sp);
    await page.evaluate((dt) => window.__anat.advance(dt), DT);
    await shoot(page, join(dir, `f${String(i).padStart(5, "0")}.jpg`));
  }
  await browser.close();
  encode(dir, join(ASSET, "p3_robot_arm_wide_1080p.mp4"), n);
  rmSync(dir, { recursive: true, force: true });
}

async function tour() {
  const { browser, page, geo } = await open();
  const F = makeFrameOf(geo);
  const knobTip = (sp) => F([geo.knob[0] + (geo.knobR - 3.4) * Math.cos(sp * Math.PI / 180), geo.knob[1] + (geo.knobR - 3.4) * Math.sin(sp * Math.PI / 180), geo.knob[2]]);
  const aimAt = (sp, r = 128) => { const b = sp * Math.PI / 180 + geo.DELTA; return F([geo.J[0] + r * Math.cos(b), geo.J[1] + r * Math.sin(b), 0.8]); };
  const W = Object.fromEntries(Object.entries(geo.W).map(([n, p]) => [n, F(p)]));
  const RO = [geo.readout[0], geo.readout[1]];
  const ARM = F([geo.J[0] + 70, geo.J[1] - 10, 60]);
  console.log("frame points", JSON.stringify({ W, RO, ARM, knob: F(geo.knob) }));

  // ---- beats (seconds) ----
  const T = { autoStep: 0.5, aim1: 7.0, drag0: 15.2, drag1: 16.0, aim2: 24.0, drag2a: 32.0, drag2b: 32.7, aim3: 41.5, aim4: 48.5, D: 56.0 };
  const SP = { a: 20, b: -35, c: 25, d: -10, e: 30, f: -30, g: 10 };
  // camera framing centres (frame px at identity) — measured on the identity still
  const C_ARM = [1285, 700], C_RIG = [720, 465], C_BASE = [1255, 560], C_SCOPE = [600, 305], MID = [960, 540];
  const camKeys = {
    z: [[0, 1], [4.2, 1], [6.4, 1.5], [12.6, 1.5, "lin"], [14.4, 1.95], [21.6, 1.95, "lin"], [23.4, 2.1], [29.6, 2.1, "lin"], [31.3, 2.0], [37.0, 2.0, "lin"], [39.0, 1], [T.D, 1, "lin"]],
    c: [[0, MID], [4.2, MID], [6.4, C_ARM], [12.6, C_ARM, "lin"], [14.4, C_RIG], [21.6, C_RIG, "lin"], [23.4, C_BASE], [29.6, C_BASE, "lin"], [31.3, C_SCOPE], [37.0, C_SCOPE, "lin"], [39.0, MID], [T.D, MID, "lin"]],
  };
  const aim1 = aimAt(SP.b, 120), aim2 = aimAt(SP.d, 66), aim3 = aimAt(SP.f, 120), aim4 = aimAt(SP.g, 120);
  const off = [2000, 1000];
  const kt = (sp, dx = 0, dy = 0) => { const p = knobTip(sp); return [p[0] + dx, p[1] + dy]; };
  const curKeys = [
    [0, off], [4.0, off], [6.8, aim1, "io"], [7.3, aim1, "lin"], [9.0, [aim1[0] + 90, aim1[1] + 110], "io"], [12.8, [aim1[0] + 60, aim1[1] + 140], "sine"],
    [14.9, kt(SP.b), "io"], [15.2, kt(SP.b), "lin"], [16.0, kt(SP.c), "lin"], [16.5, kt(SP.c), "lin"], [18.4, kt(SP.c, 140, 270), "io"], [22.0, kt(SP.c, 190, 250), "sine"],
    [23.7, aim2, "io"], [24.3, aim2, "lin"], [26.4, [aim2[0] + 70, aim2[1] + 60], "io"], [29.8, [aim2[0] + 90, aim2[1] + 50], "sine"],
    [31.7, kt(SP.d), "io"], [32.0, kt(SP.d), "lin"], [32.7, kt(SP.e), "lin"], [33.2, kt(SP.e), "lin"], [35.0, kt(SP.e, -30, 230), "io"], [38.5, kt(SP.e, 40, 300), "sine"],
    [41.2, aim3, "io"], [41.8, aim3, "lin"], [44.5, [aim3[0] - 90, aim3[1] + 120], "io"], [48.2, aim4, "io"], [48.8, aim4, "lin"], [51.0, [aim4[0] + 120, aim4[1] + 120], "io"], [53.0, off, "io"],
  ];
  const clicks = [T.aim1, T.drag0, T.aim2, T.drag2a, T.aim3, T.aim4];
  const drags = [[T.drag0, T.drag1, SP.b, SP.c], [T.drag2a, T.drag2b, SP.d, SP.e]];
  const pressed = (t) => drags.some(([a, b]) => t >= a && t <= b) || clicks.some((c) => t > c - 0.05 && t < c + 0.1);

  const dir = join(ASSET, QA ? ".frames_qa" : ".frames_tour"); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const n = Math.round(T.D * FPS);
  const qaAt = [3.0, 8.0, 11.8, 16.6, 20.8, 25.0, 28.8, 33.4, 36.5, 43.0, 50.0].map((s) => Math.round(s * FPS));
  const beats = [];
  const fire = async (t, at, sp, label) => { if (t >= at && t - DT < at) { await page.evaluate((v) => window.__anat.setSP(v), sp); beats.push([t, label]); } };
  for (let i = 0; i < n; i++) {
    const t = i * DT;
    await fire(t, T.autoStep, SP.a, `idle step to ${SP.a}°`);
    await fire(t, T.aim1, SP.b, `click on the workspace: setpoint ${SP.b}°`);
    await fire(t, T.aim2, SP.d, `click: setpoint ${SP.d}°`);
    await fire(t, T.aim3, SP.f, `click: setpoint ${SP.f}°`);
    await fire(t, T.aim4, SP.g, `click: setpoint ${SP.g}°`);
    await fire(t, T.drag1 + DT / 2, SP.c, `knob drag ends at ${SP.c}°`);
    await fire(t, T.drag2b + DT / 2, SP.e, `knob drag ends at ${SP.e}°`);
    let cur = kf(t, curKeys);
    for (const [a, b, s0, s1] of drags) if (t >= a && t <= b) { if (t - DT < a) beats.push([t, `knob drag starts: ${s0}° → ${s1}°`]); const sp = s0 + (s1 - s0) * E.io((t - a) / (b - a)); cur = knobTip(sp); await page.evaluate((v) => window.__anat.setSP(v), sp); }
    await page.evaluate((dt) => window.__anat.advance(dt), DT);
    const z = kf(t, camKeys.z), c = kf(t, camKeys.c), cam = camTransform(z, c);
    const scr = [cam.tx + cur[0] * cam.z, cam.ty + cur[1] * cam.z];
    const vis = clamp(Math.min((t - 4.0) / 0.4, (53.0 - t) / 0.6), 0, 1);
    let ripple = null;
    for (const tc of clicks) if (t >= tc && t < tc + 0.45) ripple = { x: scr[0], y: scr[1], p: (t - tc) / 0.45 };
    await applyFrame(page, cam, { x: scr[0], y: scr[1], vis, k: pressed(t) ? 0.86 : 1 }, ripple);
    if (QA) { if (qaAt.includes(i)) { await shoot(page, join(dir, `qa_${t.toFixed(1)}.jpg`)); console.log("qa", t.toFixed(1), JSON.stringify(await page.evaluate(() => window.__anat.state()))); } }
    else await shoot(page, join(dir, `f${String(i).padStart(5, "0")}.jpg`));
    if (i % 150 === 0) console.log("frame", i, "/", n, JSON.stringify(await page.evaluate(() => window.__anat.state())));
  }
  await browser.close();
  writeFileSync(join(ASSET, ".tour_beats.json"), JSON.stringify(beats, null, 1));
  if (!QA) { encode(dir, join(ASSET, "p3_robot_arm_tour_1080p.mp4"), n); rmSync(dir, { recursive: true, force: true }); }
}

async function key(out) {
  // a rich moment: two steps so the scope holds a full response, shot as the arm swings through the setpoint
  const { browser, page } = await open();
  const steps = [[0, 25], [5.0, -30]], n = Math.round(5.62 * FPS);
  for (let i = 0; i < n; i++) {
    const t = i * DT;
    for (const [ts, sp] of steps) if (t >= ts && t - DT < ts) await page.evaluate((v) => window.__anat.setSP(v), sp);
    await page.evaluate((dt) => window.__anat.advance(dt), DT);
  }
  await applyFrame(page, camTransform(1, [960, 540]), null, null);
  const tmp = out.replace(/\.png$/, ".tmp.png");
  await page.screenshot({ path: tmp });
  execFileSync(FFMPEG, ["-y", "-loglevel", "error", "-i", tmp, "-vf", "scale=1920:1080:flags=lanczos", out]);
  rmSync(tmp);
  console.log("wrote", out, JSON.stringify(await page.evaluate(() => window.__anat.state())));
  await browser.close();
}

async function assembly() {
  // the figure put together in its build order, one stage per still (run/robot-arm-loop-steps.html)
  const PAGE_STEPS = pathToFileURL(join(ASSET, "run", "robot-arm-loop-steps.html")).href;
  const { browser, page } = await open(PAGE_STEPS);
  const dir = join(ASSET, "run", "progress", "assembly");
  mkdirSync(dir, { recursive: true });
  await page.evaluate(() => window.__anat.setSP(-20));
  for (let i = 0; i < Math.round(2.5 * FPS); i++) await page.evaluate((dt) => window.__anat.advance(dt), DT);
  await applyFrame(page, camTransform(1, [960, 540]), null, null);
  for (let st = 0; st <= 14; st++) {
    await page.evaluate((st) => document.querySelectorAll("[data-step]").forEach((g) => (g.style.display = +g.dataset.step <= st ? "" : "none")), st);
    for (let i = 0; i < 6; i++) await page.evaluate((dt) => window.__anat.advance(dt), DT);
    const tmp = join(dir, "tmp.png"), out = join(dir, String(st).padStart(2, "0") + ".png");
    await page.screenshot({ path: tmp });
    execFileSync(FFMPEG, ["-y", "-loglevel", "error", "-i", tmp, "-vf", "scale=1920:1080:flags=lanczos", out]);
    rmSync(tmp);
  }
  console.log("wrote", dir);
  await browser.close();
}

if (mode === "assembly") await assembly();
else if (mode === "key") await key(process.argv[3]);
else if (mode === "still") await still(process.argv[3], Number(process.argv[4] || 7));
else if (mode === "wide") await wide();
else await tour();
