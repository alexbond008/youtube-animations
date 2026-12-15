# setup — Claude Code setup b-roll: real product-page capture, terminal install → /init, the 5-step pattern, and two hook concept clips

B-roll for "Claude Code for Engineers". All clips: 1920×1080, 29.97 fps, H.264 CRF 14, bt709, no audio,
static camera (except the designed zoom in `setup_site`), last frame held 1 s. Times below are seconds from clip start.

| File | Length | What |
|---|---|---|
| `setup_site_1080p.mp4` | 9.01 s | Real capture of https://claude.com/product/claude-code (public page, captured 2026-12-13, cookie banner hidden with CSS, nothing clicked) |
| `setup_site_key.png` | still | Frame at 5.2 s: zoomed on the install command |
| `setup_terminal_1080p.mp4` | 16.02 s | Generic "claude — terminal": install → `cd` → `claude` → `/init` → CLAUDE.md |
| `setup_pattern_1080p.mp4` | 9.81 s | Folder → Files → Clear task → Let it run → You check |
| `hook_disciplines_1080p.mp4` | 9.81 s | Five isometric discipline icons + labels connect to a `claude` terminal chip |
| `hook_disciplines_notext_1080p.mp4` | 9.81 s | Same, icons only (no labels, chip shows `>_`) |
| `hook_coding_vs_eng_1080p.mp4` | 9.51 s | "AI writes code ✓" (dims) vs Simulations / Calculations / Datasheets / Designs |

## Beats

**setup_site** ("go to Claude Code's website… download the app on macOS or Windows")
- 0.20–0.50 page fades in (generic browser bar with the URL); hero shows "Download for macOS" + "Available for macOS, Linux, and Windows."
- 0.35–1.20 cursor glides onto **Download for macOS**, rests until 1.60
- 1.50–3.90 eased scroll down to the install area
- 3.70–4.70 cursor glides to the install command; 3.90–**5.00** gentle 1.5× cursor-following zoom lands on `curl -fsSL https://claude.ai/install.sh | bash`
- 4.85 orange ring on the command (pulses to the end); 5.3–6.5 cursor to the copy icon; 6.8–7.9 cursor to "Get Claude Code"
- 8.00 motion ends, hold to 9.01

**setup_terminal**
- 0.50–**1.94** install line types (`curl -fsSL https://claude.ai/install.sh | bash`): **install line done 1.94**
- 2.10–3.30 progress bar; **3.40** green tick "Claude Code installed"
- 4.00–4.94 `cd ~/engineering/motor-bracket` types
- 5.40–**5.59** `claude` types: **`claude` typed 5.59**; 5.75 screen clears; 5.85 "Claude Code" welcome box (text only)
- 6.80–7.40 terminal slides left; 7.20 folder card `motor-bracket/`; files land 7.5 (bracket.step), 7.8 (spec.pdf), 8.1 (notes.md)
- 8.50–**8.66** `/init` types: **`/init` typed 8.66**; 9.00 enter
- 9.2 / 9.7 / 10.2 "Reading bracket.step / spec.pdf / notes.md" (matching row highlights in the tree); 10.7 "Writing CLAUDE.md"
- **11.00 CLAUDE.md appears** in the tree (orange highlight + NEW, keeps pulsing)
- 11.30 preview card; 11.60–14.1 project summary writes in; 14.30 "CLAUDE.md created"
- 15.00 motion ends, hold to 16.02

**setup_pattern**
- 0–1.0 five empty slots shimmer
- chips land: Folder **1.0**, Files **2.2**, Clear task **3.4**, Let it run **4.6**, You check **5.8** (dashed connector draws in the 0.55 s before each)
- **6.9**–7.9 the chain pulses once, left to right; dashes keep flowing; 8.80 motion ends, hold to 9.81

**hook_disciplines** (and `_notext`)
- icons land: Mechanical **0.6**, Electrical **1.7**, Aerospace **2.8**, Computer **3.9**, Electronics **5.0** (each keeps a small idle motion)
- **5.7** `claude` terminal chip; **5.9**–6.7 five dashed lines connect into it; pulses travel down the lines to the end
- 8.80 motion ends, hold to 9.81

**hook_coding_vs_eng**
- 0.2–2.8 code types in the editor; **1.5** "AI writes code ✓" badge
- 3.4–3.9 left half dims; 3.85 "Real engineering work" heading
- tiles tick in: Simulations **4.0**, Calculations **4.5**, Datasheets **5.0**, Designs **5.5** (animated icons keep running)
- 8.50 motion ends, hold to 9.51

The three concept clips run ~0.5–1.5 s over their nominal 8–9 s so that there are 3 s of motion after the last reveal; trim from the tail.

## Re-render

```sh
cd src
npm install                      # playwright-core only
export CHROME=/path/to/chrome    # optional: else the playwright headless shell, else system Google Chrome
export FFMPEG=ffmpeg             # optional
node capture.mjs                 # setup_site only: re-captures the public page into src/.states (git-ignored)
./render_all.sh                  # all clips + setup_site_key.png (uses nice -n 10)
# one clip / stills:
node render.mjs --scene terminal.html --out ../setup_terminal_1080p.mp4
node render.mjs --scene disciplines.html --query notext=1 --out ../hook_disciplines_notext_1080p.mp4
node render.mjs --scene pattern.html --stills 1.3,5.9,7.1 --stilldir ../qa --prefix pattern
```

Scenes are plain HTML/SVG (`site.html` is a canvas compositor) exposing `window.render(t)`, `window.DURATION`, `window.BEATS`;
`render.mjs` steps them frame by frame in headless Chrome and pipes PNGs to ffmpeg. Beat times live in the `T` object at the top of each scene.
`site.html` finds the install command by text in `.states/states.js`, so it survives small page changes; a redesign of the page needs new targets.

QA stills (frames pulled from the final MP4s): `qa/`.

## Not in this repo

`setup_site` is a capture of a third-party public web page, so its render and key frame are not published. `capture.mjs` re-captures it.
