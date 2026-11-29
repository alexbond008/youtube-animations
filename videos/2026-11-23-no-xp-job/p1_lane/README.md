# p1_lane — Point 1 "Decide what type of engineer you want to be"

These are three concept animations on the AI layer: #0E0E10 background with a dotted grid, #16161A cards (radius 16), accent #D97757, Inter and JetBrains Mono. Everything is generic and fictional, with no brands or logos. The "GitHub" chip uses a plain git-branch glyph.
- The camera is static. Only the elements move.
- Each clip holds its last frame for 1 s (its time is clamped after `T.end`).
- There is no audio.

| File | Spec |
|---|---|
| `spray_cv_1080p.mp4` | 1920×1080, 29.97 fps, H.264 CRF 14, bt709. 8.51 s (255 frames) = 7.5 s + 1 s hold |
| `align_1080p.mp4` | Same spec. 12.01 s (360 frames) = 11.0 s + 1 s hold |
| `skill_inflation_1080p.mp4` | Same spec. 15.02 s (450 frames) = 14.0 s + 1 s hold |
| `qa/` | QA stills (`<scene>_<t>.png`) |
| `src/` | `<scene>.html` (deterministic SVG, `render(t)`), `lib.js`/`head.css` (shared), `render.mjs` (frame-stepped headless Chrome → ffmpeg), `fonts/`, `package.json` |

## A. spray_cv (clip starts on "A lot of people start throwing in applications…")
| t (s) | Beat |
|---|---|
| 0.0–0.4 | Grey "Generic CV" card pops in centre-left, with an "Applications sent" counter below it |
| 0.75–2.1 | Seven copies of the CV are thrown out in every direction and fade. The counter runs 0→36, then keeps ticking slowly to the end (about 50) |
| **3.5 / 4.6 / 5.0** | Job cards land on their words: Software (blue, `</>`), Electrical (amber bolt), Mechanical (green gear, turning) |
| ~4.2 / 5.3 / 5.7 | The same CV copy finishes flying along a dashed trail into each card |
| **6.6 / 6.85 / 7.1** | Red "✗ No match" tags pop on each card, the card borders turn red, and the trails turn red-grey |
| 7.1–7.5 | The trails keep flowing and the gear keeps turning. 7.5–8.5 is the hold |

## B. align (clip starts on "your personal brand…")
| t (s) | Beat |
|---|---|
| **0.5 / 1.0 / 1.6 / 2.6 / 3.7** | Chips land on their words: Personal brand, CV, Portfolio, Website, GitHub. Each has an arrow badge pointing in a random direction, with a restless wobble |
| 4.6 | The grey "TARGET" card (bullseye with a placeholder) lands on the right |
| **6.1–7.5** | All five arrows rotate smoothly to point at the bullseye (staggered 0.12 s apart, each 0.9 s) |
| 7.45–8.2 | Dashed beams draw from each arrow to the target and flow from then on. Pulses ring the bullseye |
| **8.5** | The target reveals "Robotics engineer" (orange) and the bullseye turns orange. "what you want to become" follows at about 8.8 |
| **9.5–10.3** | Subtle orange glow over the aligned set: chip borders, icons, arrows and beams turn orange, with a soft halo |
| 10.3–11.0 | The halo breathes and the beams flow. 11–12 is the hold |

## C. skill_inflation (clip starts on "back in the days…")
| t (s) | Beat |
|---|---|
| 0.0–0.5 | The timeline axis draws and the "Then" label fades in |
| 0.85–2.0 | A tiny `script.py` card pops in and 3 lines type in (32 chars/s, orange cursor) |
| **3.0** | Green "✓ Hired" pill above the code |
| **4.5** | "↑ learn on the job" label |
| **5.0–8.8** | "Now": the dashed orange "Skill needed to get hired" bar rises like an inflation chart. A dotted curve with an arrow climbs from the "Then" level to its top |
| 7.7–8.1 | A red strike goes through "learn on the job" |
| **9.5 / 10.3 / 11.0** | Blocks drop in and land: Projects (blue), Real skills (green), Proof (orange) |
| 11.0+ | Orange glow breathes behind the full bar |
| 12.2 | "Skill inflation" chip on the curve (for "…natural inflation of skill") |
| 12.2–14.0 | Subtle motion only (dashes flow, the gear turns). 14–15 is the hold |

Usage: full layout. Trim the tails as needed. All beat times are in the `T` object at the top of each scene file.

## Re-render
```bash
cd assets/p1_lane/src
npm install                                   # playwright-core 1.56.1
export CHROME=<path to chrome-headless-shell> # e.g. ~/Library/Caches/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-mac-arm64/chrome-headless-shell
export FFMPEG=ffmpeg                          # optional
nice -n 10 node render.mjs --scene spray_cv --out ../spray_cv_1080p.mp4
nice -n 10 node render.mjs --scene align --out ../align_1080p.mp4
nice -n 10 node render.mjs --scene skill_inflation --out ../skill_inflation_1080p.mp4
node render.mjs --scene align --stills 4.0,6.6,8.2,11.0 --stilldir ../qa   # QA stills
```
Each render takes about 1 min.
