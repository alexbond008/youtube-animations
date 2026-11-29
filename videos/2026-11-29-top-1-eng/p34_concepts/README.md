# p34_concepts — four AI-layer concept animations (amplifier, brief vs lazy prompt, scale needs people, top 1% network)

B-roll for "How to Become a Top 1% Engineer in the AI Era". All four clips are one family on the AI layer:
- #0E0E10 background with a 24 px dotted grid.
- #16161A cards (radius 16), accent #D97757, and Inter + JetBrains Mono, bundled in `src/fonts`.
- Inter 800 headers with one orange accent word, and the same chip style throughout.
- 1920×1080 at 30000/1001 fps, H.264 CRF 14 (preset slow), yuv420p, bt709 (tagged in the VUI), no audio. Each clip holds its last frame for 1 s (30 frames).

The camera is static, and all motion comes from the elements. Nothing sits still for more than 0.5 s before the hold (checked with a 0.25 s-spaced frame difference). Every icon, tick, ✗ and arrow is drawn in SVG. All people are generic avatars, with no brands, logos or real people.

Clip time 0 = the first spoken word. A beat time is the frame where its entrance starts. Entrances run 10 frames (0.33 s) and ease out.

| File | Length |
|---|---|
| `amplifier_1080p.mp4` | 17.9 s + 1 s hold = 18.89 s (566 frames) |
| `brief_vs_lazy_1080p.mp4` | 21.0 s + 1 s hold = 21.99 s (659 frames) |
| `scale_people_1080p.mp4` | 16.7 s + 1 s hold = 17.68 s (530 frames) |
| `network_1080p.mp4` | 11.0 s + 1 s hold = 12.01 s (360 frames) |

## amplifier — "AI is now an amplifier for your own skills…"
The schematic is a non-inverting op-amp: a triangle labelled "AI", "+/−" pins, an Rf/Rg feedback network to ground, and a "gain ×10" label. Oscilloscope-style cards sit at the input and the output.

| t (s) | Beat | Word |
|---|---|---|
| 0.00 | "AI" label pops at centre, with a soft breathing glow | "AI" |
| 1.06–1.6 | Op-amp triangle draws, title "AI is an amplifier" pops, feedback network draws, "gain ×10" at 1.64 | "amplifier" 1.09 |
| 2.15 | Input card + wire, labelled "Your skills" (IN). The Output card follows at 2.75 | "skills" 2.15 |
| 4.58 | Tall clean blue sine on the input + "Lots of skills" chip | "lots of skills" 4.63 |
| 6.18–6.8 | Output swings to a huge clean orange sine, and signal dashes flow on the wires | "use AI" 6.23 |
| 8.90 | Orange "Superpower" chip (bolt icon) with a pulsing glow | "superpower" 8.93 |
| 11.15–11.65 | Input shrinks to near-zero grey fuzz. The chip becomes "No knowledge" (11.45), and the output decays to a flat grey line | "do not know anything" 11.15 |
| 15.05–15.9 | Output becomes amplified noise (grey, the same shape as the input fuzz ×gain) | "output" 15.1–15.87 |
| 16.90 | Red "Slop" chip with an SVG ✗. The output card border turns red | "…not going to be great" by 17.89 |
| 17.9–18.89 | Hold | |

## brief_vs_lazy — "If you was to speak to a human…"
The left half is "How you'd brief a human" and the right half is "How people brief AI". A dashed divider draws over 0–1.2 s. All on-screen text is clean.

| t (s) | Beat | Word |
|---|---|---|
| 1.30 | Left header pops | "human" 1.38 |
| 1.58 / 1.73 | Brief card + "To: your teammate" row. A green online dot pulses | |
| 3.22 | Orange block cursor starts blinking in the empty brief | "give him some work" 3.24 |
| 5.12–7.0 | Paragraph types (33 chars/s): "Hey, I need you to build our sign-up page. Here's what matters:" | "paragraph" 5.12 |
| 7.08 / 7.36 / 7.58 | Checklist rows pop and green ticks draw at 7.16 / 7.44 / 7.66: "Email + password login", "Works on mobile", "Clear error messages". The ticks shimmer while idle | "this / this / this" 7.18 / 7.46 / 7.68 |
| 10.25 | "Example" attachment chip (paperclip, `how_i_did_it.png`) | "example" 10.30 |
| 10.45–11.16 | Diagram thumbnail: Form → Check → Account boxes and arrows draw in turn. The arrows then flow | "how I did it" 11.36 |
| 12.30 | Right header pops | "But people…" |
| 12.90 / 13.10–13.6 | Voice-note bubble (mic + live waveform), and "“make me an app”" types | "speak into their phone" 13.62 |
| 16.50 | Empty dashed "no diagram" slot with marching dashes | "prior diagram" 16.64 |
| 18.40 / 18.65–18.93 | Messy output card ("Emial", "Sing up", misaligned boxes). A big red SVG ✗ draws, and the "Sloppy output" chip lands at 18.70 | "sloppy output" 18.68 |
| 20.05 / 20.20 | Grumpy generic face (with a small shake) + speech bubble "“AI is useless”" | "complaining…" by 21.02 |
| 21.0–21.99 | Hold | |

## scale_people — "It can be as small as a little SaaS…"
A "small → crazy" scale axis runs along the bottom (drawn 0–1.1). Its orange marker sits under the SaaS, then slides right to the rocket, so the scene shifts right while the camera stays still.

| t (s) | Beat | Word |
|---|---|---|
| 1.55 / 1.69 | "As small as a SaaS" header, then the SaaS app card (bar chart grows) | "SaaS" 1.72 |
| 4.20–4.36 | Three customer avatars pop, and dashed links draw to the app (then flow) | "customers" 4.32 |
| 5.25 / 5.75 / 6.25 | Speech bubbles: "Too slow", "Add export", "Login bug" (gentle bob) | 5.3–6.84 |
| 8.20 | "As crazy as a rocket" header. The left zone dims to 40% and the axis marker slides right (to 9.0) | "all the way crazy" 8.20 |
| 9.01 | Rocket rises onto the launch pad by its tower. Vent puffs follow | "rocket" 9.06 |
| 12.55 / 12.8 | "Government" building card (columns + pediment), and a dashed orange line from the rocket | "government" 12.60 |
| 14.50–14.72 | Green "LAUNCH LICENCE" stamp slams onto the building (−9°) | |
| 14.70–15.7 | Flame ignites and the rocket lifts ~60 px, then hovers | "get that rocket up" 14.80 |
| 16.00–16.50 | The government card flips (3D Y-rotation) to reveal 20 small people avatars, with an orange border glow and "Run by people" | "ran by people" 16.0–16.72 |
| 16.7–17.68 | Hold | |

## network — "A top 1% engineer has a top 1% network behind them…"

| t (s) | Beat | Word |
|---|---|---|
| 0.0–1.6 | Faint seed dots twinkle where the network will be | |
| 1.60 | "You" node (large avatar, orange ring) + label. A soft orange idle pulse follows | "engineer" 1.68 |
| 3.19–4.1 | Title "A top 1% network". 16 people nodes bloom outward from You and their edges draw | "network" 3.24 → "behind them" 4.22 |
| 5.69 | Red "Problem" chip above You, with a pulsing red ring | "problem" 5.72 |
| 6.30–8.15 | The path lights hop by hop (You → 2 contacts → target), in orange with a glow | "contact someone" 6.3–6.7 |
| 8.17–8.5 | Target node glows orange (ring + halo) + "Perfect person" chip at 8.19 | "perfect person" 8.22 |
| 8.6–10.75 | Light packets travel back along the path to You | |
| 10.45–10.8 | "Problem" morphs into a green "Solved" chip with an SVG ✓ drawn | by "problem" 10.92 |
| 11.0–12.01 | Hold | |

## Re-render
```
cd src && npm install            # playwright-core (+ fontsource, only the source of the bundled fonts)
export CHROME="$HOME/Library/Caches/ms-playwright/chromium-1223/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"   # any Chrome for Testing
nice -n 10 node render.js all                 # or: amplifier | brief_vs_lazy | scale_people | network
node render.js network --qa 1.9,6.0,8.5       # stills only -> qa/<clip>_<t>.png
```
How it works: each `<clip>.html` exposes `window.setT(t)`, which is a pure function of time. `render.js` steps it frame by frame in headless Chromium (DPR 1), screenshots PNGs into a temp dir, and encodes with ffmpeg (`$FFMPEG`, falling back to /opt/homebrew/bin/ffmpeg): `tpad` clones the last frame for 30 frames, and h264_metadata writes the bt709 VUI. Shared code is in `lib.js` (easing, pop, stroke draw-on, typewriter, avatars) and `base.css` (tokens, card and chip styles). Beat times are in the `T = {…}` object at the top of each clip's script. A render of all four takes about 80 s.

QA stills (taken from the final MP4s) are in `qa/`.
