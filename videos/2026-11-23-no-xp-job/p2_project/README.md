# p2_project: "Build one fantastic project"

These are three full-screen concept animations for Point 2. They use the AI layer: a #0E0E10 background with a dotted grid, #16161A cards (radius 16), accent #D97757, Inter and JetBrains Mono. Everything shown is fictional and generic: "robot_arm_v3", "blink.c", "DEV-BOARD v1" and the project folder names. The camera is static, and only elements move.

All three files are 1920x1080 H.264 at 29.97 fps (30000/1001), CRF 14, yuv420p, tagged bt709, with no audio. Each ends with a 1 s held last frame. Times are in seconds from the clip start.

## robot_questions_1080p.mp4: 19.0 s + 1 s hold (19.99 s)
| t | Beat |
|---|---|
| 0.05–2.2 | Robot arm draws on as a blue CAD wireframe (base, 3 joints, gripper). Tag "robot_arm_v3.step". |
| **4.0** | "Design the **CAD**?" callout, pinned to link 1. Dimension lines (280 mm, 240 mm) and the elbow angle arc draw in. |
| 6.0–6.7 | Wireframe turns into the solid render. Dimensions clear. The cube appears. |
| **6.3** | "**Computer vision**?" callout. A camera module pops onto the gripper, and an FOV cone with a scan line reaches the cube. 6.8: green detection box with "cube 0.97". |
| **9.6** | "Align the **servos**?" callout. The joints glow orange with live θ1–θ3 readouts. 10.0–11.4: the arm reaches down to the cube. 12.2–13.4: it returns. |
| **14.5** | "Fix it when it **broke**?" callout. The elbow sags, flashes red and shows a ✗ badge. 15.2: a wrench works the joint. **16.5**: green ✓, and the arm recovers. |
| 17.2–19.0 | The arm keeps idling gently. |

## embedded_1080p.mp4: 11.0 s + 1 s hold (12.01 s)
| t | Beat |
|---|---|
| 0.25 | "**Embedded** software" heading. 0.35: the `blink.c` code card pops in. |
| 0.75–5.6 | The code types out at 30 chars/s with an orange block cursor. |
| 6.0 | The code card slides left. |
| **6.5** | The dev board pops in (MCU chip, headers, USB). The LED blinks every 0.5 s, in sync with the highlighted `gpio_toggle` line. 6.8: "Microcontroller" label. |
| 9.0 | The code card, heading and label exit, and the board moves down and shrinks. |
| **9.3** | The chip highlights and lifts, then morphs into the "**RISC-V** core" card (done at about 9.95). Exploded-view guides link it to the board. |
| 9.85–10.2 | Fetch → Decode → Execute → Memory → Writeback stages pop in. From **10.15**, a pulse loops through the pipeline (1.25 s period) to the end. |

## one_project_1080p.mp4: 14.0 s + 1 s hold (15.02 s)
| t | Beat |
|---|---|
| 0.4 | "**One** incredible project" heading. 0.9–2.2: ten half-finished project cards pop in (10–40% progress bars). 4.4: the heading pulses on "Just one". |
| **6.1** | Count "10 projects" appears on the right. |
| **6.9** | Cards drop to 5 (reflow into one row), and the count changes to 5. |
| **7.8** | Down to 3. |
| **8.1** | One big glowing "robot-arm/" card (4 green checks, bar fills to 100%). The count shows an orange "1 project". |
| 9.05 | Split view. Left: "10 projects". 9.3–10.9: ten short bars hang from the surface line. 10.9: a dashed line marks their max depth. |
| 11.0 | Right: "1 project". 11.3–12.9: one deep orange bar grows to the bottom, with a depth arrow following it down. **13.0**: the "Depth" label lands. The bar's stripes keep flowing, and the label bobs to the end. |

## Re-render
```bash
cd assets/p2_project/src
npm install                     # playwright-core 1.56.1 (package.json)
export CHROME=~/Library/Caches/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-mac-arm64/chrome-headless-shell
# optional: export FFMPEG=/path/to/ffmpeg   (default: ffmpeg on PATH)
nice -n 10 node render.mjs --scene robot_questions.html --out ../robot_questions_1080p.mp4
nice -n 10 node render.mjs --scene embedded.html        --out ../embedded_1080p.mp4
nice -n 10 node render.mjs --scene one_project.html     --out ../one_project_1080p.mp4
node render.mjs --scene one_project.html --stills 6.5,8.7,14 --stilldir ../qa --prefix one   # QA stills
```
- Each scene is a deterministic SVG with `render(t)`. Beat times are in the `T` object at the top of each scene file.
- Shared helpers are in `common.js` and `style.css`. The renderer adds the 1 s hold.
- Each render takes about 1–2 min.
- QA stills are in `qa/` (prefixes `robot_`, `emb_`, `one_`, named by time).
