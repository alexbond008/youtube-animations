# gpu — why GPUs run AI: CPU vs GPU, parallel tiles, frames are matrices, same maths, ASIC systolic array

Five concept animations on the AI layer: a #0E0E10 dotted canvas, #16161A cards (radius 16), accent #D97757, Inter and JetBrains Mono.
- The camera is static; only the elements move. Each clip holds its last frame for 1 s (time is clamped after `T.end`), and something keeps moving until then.
- All chips are generic, with no logos. The voxel landscape is original (noise terrain, blocky trees, clouds) and contains no game IP.
- There is no audio.
- Spec: 1920×1080, 29.97 fps (30000/1001), H.264 CRF 14, yuv420p, bt709.
- Times below are clip-relative and match the brief's line timings.

| File | Duration | Covers |
|---|---|---|
| `cpu_vs_gpu_1080p.mp4` | 29.20 s (875 fr) = 28.2 + 1 s hold | "So all these matrix multiplications…" to "…this is where we get to GPUs." |
| `parallel_tiles_1080p.mp4` | 26.99 s (809 fr) = 26.0 + 1 s hold | "So how does a GPU do this?…" to "…really really quickly." |
| `frames_matrices_1080p.mp4` | 42.21 s (1265 fr) = 41.2 + 1 s hold | "So GPUs are fantastic…" to "Whoa." This is **one file**; a natural cut point is the hard cut at 30.3 (see below) |
| `same_maths_1080p.mp4` | 22.99 s (689 fr) = 22.0 + 1 s hold | "And you see how I was talking a lot about matrices…" to "…games and for AI." |
| `asic_systolic_1080p.mp4` | 30.0 s (899 fr) = 29.0 + 1 s hold | "So this is what's going on. We have this ASIC…" to "…training LLMs." |

## 1. cpu_vs_gpu
| t (s) | Beat |
|---|---|
| 0.35 | The "Matrix multiplications" card lands, with a TO DO counter |
| 0.6–8.8 | 48 matrix-multiply tiles fall into the pile, accelerating. The counter climbs to about 1 billion by 9.6 and keeps rising |
| 9.1 | Glow on the counter ("a lot of matrix multiplication") |
| 11.45–12.5 | "by hand": paper and pencil get a red strike-through (11.9), then fade |
| 12.75 | A generic chip lands ("Computers are doing it"); its cores are dark |
| **15.8** | The cores power on and the label "CPU · 8 big, smart cores" lands. A DONE counter appears |
| 16.25 → | Tiles fly one at a time into the 8 cores. Each takes 2.5 s (slow progress bars, then a ✓). DONE ticks up slowly |
| 19.9 | "General-purpose" pill |
| 22.5 | Red "Too slow for this" pill; DONE turns red |
| 23.42 | CPU-only content until here; the CPU dims |
| **23.8** | A GPU die with about 4,000 tiny cores lands over it: "GPU · thousands of tiny cores". The cores light in a diagonal wave |
| 24.02–27.06 | The queue drains: tiles fly from the pile into the die one every 55 ms (0.45 s flights). TO DO races to 0, the CPU's DONE fades out, and a green GPU "DONE" counter under the label jumps by billions (to about 2.38 B) |
| 24.3 → end | Diagonal waves of light sweep across the thousands of tiny cores, over a constant twinkle |
| **27.06** | Drain complete: TO DO shows "0 ✓" in green. Waves keep running until 28.2, then the 1 s hold. 0–23.8 is unchanged from v1 |

## 2. parallel_tiles
| t (s) | Beat |
|---|---|
| 0.35 | The GPU chip lands at centre, with its cores idly twinkling |
| 3.6 | Chip label "16,896 CUDA cores · H100 SXM" |
| 4.75–5.4 | The GPU slides right. 5.7: the "C = A × B" matrix card (32×32 cells) lands on the left |
| 8.2–8.9 | The matrix splits into 8×8 tiles ("same process") |
| 9.85 | 64 dashed beams connect the GPU to every tile |
| **10.3** | Every tile computes at the same instant ("in parallel"). Flash, all cores light, DONE 1 |
| 14.9 / 18.5 | Pill "matrix multiplication", then "matrix transformations" (out at 20.9) |
| **21.76 / 22.08 / 22.34** | Three more matrices complete back to back (colour waves, DONE 2→3→4) |
| 23.5 → **24.0** | Bars: CPU fills to 3%, GPU to 100% (green). A shimmer keeps running to the end |

## 3. frames_matrices (single file)
| t (s) | Beat |
|---|---|
| 0.3 | A monitor lands with an original isometric voxel landscape, a HUD (FPS + frame-time graph) and a crosshair. The motion is choppy (about 9 fps) and FPS reads around 20–27 in red |
| 7.8 | A generic graphics card (two spinning fans) appears beside it ("why did we get a GPU?") |
| 8.6 → **9.5** | FPS climbs to **144** (green). Motion goes smooth, the frame-time graph goes flat, the fans spin up ("not be lagging") |
| 14.25–15.3 | The card exits and the monitor slides left |
| 17.6 / 20.6 | Shutter flash: frame 1, then frame 2, peel off the screen into a stack ("rendering it… rendering again") |
| 22.8 → 24.0 | The stack becomes a flipbook, flipping faster and faster. **24.0–28.8: about 14 pages/s** ("very very very quickly"); the frame counter climbs |
| 24.2 | Pill "144 images every second" |
| 28.8–30.0 | The flipbook slows and stops on one frame |
| **30.3** | HARD CUT (cut-zoom): that frame, big. 30.45: a zoom box closes on a 9×5 region ("what is an image?") |
| **31.0** | HARD CUT to 9×5 big pixels, with colours taken from that region of the frame. Label "9 × 5 pixels of that frame" |
| 31.3–32.1 | Each pixel shows its R, G, B numbers, typed in a diagonal wave |
| **32.2–32.6** | Square brackets draw around the grid ("matrix"). 32.6: pill "an image = a matrix of numbers" |
| 33.2–33.8 | The colours drain, leaving a pure matrix of numbers ("a bunch of numbers inside of it") |
| **36.6–37.2** | The colours return behind the numbers ("pixels") |
| 37.6 → | An orange cursor scans pixel by pixel to the end (40.5 "Whoa"), then the hold |

## 4. same_maths
| t (s) | Beat |
|---|---|
| 0.35 | "Graphics" card: a pixel sprite rotated by a live 2×2 rotation matrix "× p" ("rotate every pixel") |
| 2.6 | "Neural network" card: weights (4×4) × token = output, with a row sweep filling the outputs |
| 5.2 | Both equations pulse ("adding up, huh?"). 6.9: dashed orange boxes appear on both |
| 7.35 → **8.0** | Both equations fly to the middle and become one card: "same maths" A × B = C, "matrix multiply" ("same thing") |
| **12.5** | Fact chip "2012 · AlexNet trained on 2 gaming GPUs (GTX 580)" (out at 17.2) |
| 15.9 | Pill "→ today's LLMs" on the neural-network card |
| 18.9 | The middle card exits. **19.4**: a GPU chip lands in the middle, with data dots flowing in from both cards |
| **20.0** | "Games + AI" |

## 5. asic_systolic
| t (s) | Beat |
|---|---|
| **1.8** | A chip lands with "ASIC · one job" |
| 2.75–3.35 | It opens into a wide card. 3.2–3.6: an 8×8 grid of multiply-accumulate (×+) cells appears |
| 3.7 → | Systolic flow: A values (blue) move right along rows, B values (orange) move down columns. Each cell fires as the diagonal wavefront passes, and green accumulator bars fill. The pass completes at about 9.6 (all cells outlined green), then loops |
| 4.0 | Legend: "Each cell: multiply, then add" |
| 5.6 | Card: "e.g. Google TPU · 256×256 systolic array" |
| 8.5 | Note: "GPUs have tensor cores: matrix multiply-accumulate units" |
| 10.45–11.6 | The notes fade; the ASIC card shrinks to the right half, still pulsing |
| **13.0** | Left: the "CPU · general purpose" card. Six task icons (branch, file, network, maths, image, video) orbit a CPU chip, with the front one linked to it |
| 21.0 | Pill "a bit of everything" (line "really good at doing a bunch of things… like our brains") |
| **25.8** | Row "Rendering graphics": CPU bar crawls ("slow", red), ASIC bar fills fast ("fast", green) |
| **26.9** | Row "Training LLMs": same pattern |

## Re-render
```
cd src && npm i
node render.mjs --scene <cpu_vs_gpu|parallel_tiles|frames_matrices|same_maths|asic_systolic> --out ../<scene>_1080p.mp4
node render.mjs --scene frames_matrices --stills 9.5,24,32.6 --stilldir ../qa
```
- `CHROME` is optional. The default is the newest Playwright headless shell in the ms-playwright cache, falling back to the system Google Chrome.
- `FFMPEG` is optional; the default is `ffmpeg`.
- Each scene is `src/<scene>.js`: deterministic canvas drawing, `frame(t)`, with beat times in its `T` object at the top. Shared helpers are in `src/lib.js`; the page template is `src/scene.html`.
- Fonts in `src/fonts/` are under the OFL.
- QA stills are in `qa/<scene>_<t>.png`.
