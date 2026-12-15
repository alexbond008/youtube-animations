# p1_fea — a real FreeCAD + CalculiX modal analysis of a steel motor bracket, its interactive report page, and six b-roll clips

Everything on screen comes from one genuine run: the bracket is modelled in FreeCAD Python and exported as `bracket.step`, that STEP is meshed with gmsh and solved with CalculiX `*FREQUENCY` through FreeCAD's FEM workbench (headless), and the page and clips read the solver output.

## Clips

All: 1920×1080, 30000/1001 fps, H.264 crf 14 preset slow, yuv420p, bt709, no audio, last frame held 1 s. Static camera (the tour's zoom is a designed, beat-tied move).

| File | Length | What |
|---|---|---|
| `p1_part_1080p.mp4` | 7.5 s | The real STEP geometry as a steel render, turning slowly. Label `bracket.step`. |
| `p1_resonance_1080p.mp4` | 10.0 s | Concept: generic suspension bridge, then the bracket, driven onto resonance. |
| `p1_fem_setup_1080p.mp4` | 14.0 s | The part, then Mesh / Material: steel / Fixed faces / Solver: CalculiX. |
| `p1_run_1080p.mp4` | 14.0 s | Plain terminal ("claude — terminal") replaying `run/run.log`, sped up. |
| `p1_modes_tour_1080p.mp4` | 30.0 s | Screen tour of the real interactive page. |
| `p1_mode_hero_1080p.mp4` | 8.0 s | Mode 1 animating, "592.7 Hz" in big type. |
| `p1_mode_hero_notext_1080p.mp4` | 8.0 s | Same, part centred, no text. |

### Beats

**p1_part** — 0.0 part fades in already turning (13°/s) · 0.5 `bracket.step` chip pops · turns until 6.5 · hold 6.5–7.5.

**p1_resonance** — 0.0 bridge + response-curve card in · 0.7–3.5 "driving frequency" marker slides up the curve, deck swing grows · **3.5 marker on the "natural frequency" peak, deck red, "Resonance" pops** · 5.0–5.6 bridge out, bracket in (real FE mode 1), marker resets · 5.9–7.3 marker slides onto the peak again · 7.3 "Resonance" on the bracket · shaking until 9.0 · hold 9.0–10.0.

**p1_fem_setup** — 0.0 part (plain grey), slow sway · 0.5 `bracket.step` chip · 3.5 "FEM setup" panel in · **4.0 "Mesh"** (real gmsh surface wires grow from the base up, done 5.25) · **5.6 "Material: steel"** (grey turns to steel) · **7.2 "Fixed faces"** (4 base bolt holes light up orange, pulse) · **8.8 "Solver: CalculiX"** (progress bar runs 9.1–12.2 with the solver's own stages, ends "job finished · 6 modes") · sway and pulse until 13.0 · hold 13.0–14.0.

**p1_run** — 0.0 window in · 0.55 prompt pasted · 1.75 "# write 02_modal_fem.py" · 2.25 `$ freecadcmd 02_modal_fem.py` · 2.7–3.4 step / material / fixed lines · **4.0 gmsh line (44309 nodes, 23719 volume elements)** · 4.8–7.8 CalculiX output (equations, factoring, eigenmodes 1–6, job finished) · 8.4 `$ freecadcmd 03_extract_results.py` · 8.75 frequencies line · 9.05 operating check → CLEAR · **9.67–10.52 the six mode lines land** · 10.95–12.75 closing line types · cursor blinks until 13.0 · hold 13.0–14.0.

**p1_modes_tour** — 0.0–1.2 page opens (cards rise in), mode 1 animating · 1.5 cursor enters · 2.6–3.55 zoom to the 3D view (1.5×) · **3.9 click Mode 1** · 5.35 view pans up to the 592.7 Hz readout · **7.4 click Mode 2** (1567.2 Hz) · **10.9 click Mode 3** (2166.1 Hz) · 14.2–15.5 zoom to the frequency table (1.95×), cursor runs down the six rows until 18.4 · 18.6–**20.0 lands on the operating-frequency band + green CLEAR chip** (1.9×), cursor band → chip by 22.2 · 24.6–26.0 back wide · 26.9 click Mode 1 · wide with mode 1 animating until 29.0 · hold 29.0–30.0.

**p1_mode_hero** — 0.0 in, amplitude ramps up by 0.9 · 0.3 text pops ("Mode 1 / 592.7 Hz / first natural frequency") · mode 1 swings (1.25 s period) until 7.0 · hold 7.0–8.0.

## The real numbers (from `run/results.json`, `run/run.log`)

- **Part:** L-shaped NEMA-17 motor mount, 50 × 50 × 58 mm, 3 mm steel, 22.5 mm centre bore, 4 × M3 holes on a 31 mm square, 4 × M4 base holes, 3 mm bend fillet. 112.2 g.
- **Material:** steel, E 210 GPa, ν 0.3, ρ 7850 kg/m³.
- **Mesh (gmsh, 2nd-order tets C3D10, 0.6–2.0 mm):** 44,309 nodes, 23,719 elements, 12,548 surface triangles.
- **Fixed:** the cylindrical walls of the 4 base bolt holes (Face19–22, 780 nodes).
- **Solver:** CalculiX 2.23 `*FREQUENCY`, 130,587 equations, 16.3 s.

| Mode | Frequency | × 50 Hz | Within ±20%? |
|---|---|---|---|
| 1 | 592.7 Hz | 11.9 | no |
| 2 | 1567.2 Hz | 31.3 | no |
| 3 | 2166.1 Hz | 43.3 | no |
| 4 | 2766.4 Hz | 55.3 | no |
| 5 | 5136.0 Hz | 102.7 | no |
| 6 | 6957.0 Hz | 139.1 | no |

- **Operating frequency:** 3000 rpm = 50 Hz, ±20% band 40–60 Hz. **Verdict: CLEAR.** No mode is in the band; the nearest (mode 1) is 11.9× higher. The part was not tuned to get this result.
- **Hand check (mode 1):** wall as a clamped-free strip, f₁ = (1.875²/2π)·√(E t²/12ρ)/L². L = 55 mm (rigid base) gives 829 Hz; L = 71.5 mm (clamped at the first bolt row) gives 490 Hz. FE mode 1 = 592.7 Hz sits between the two, as it should (the base flexes, the bore removes stiffness).
- **Caveats:** bare bracket only; the motor's mass is not modelled and would lower these frequencies. No stepper step-rate line was added: at 3000 rpm a 200-step motor excites 10 kHz, above the six modes computed, so six modes cannot answer it. gmsh is not deterministic here: a re-run moves the node count by a few tens and the frequencies by about ±0.1 Hz.

## Files

- `run/01_make_bracket.py` → `run/bracket.step`
- `run/02_modal_fem.py` (FEM workbench: analysis, material, fixed constraint, gmsh mesh, CalculiX) → `run/ccx/FEMMeshGmsh.inp`, `.dat`, `.frd`, `ccx_stdout.log`, `run/bracket_modal.FCStd`, `run/setup.json`
- `run/03_extract_results.py` → `run/results.json`, `run/viz_data.json` (surface mesh, mode shapes, CAD tessellation)
- `run/run_all.sh` → `run/run.log` (real command lines, real output, wall times)
- `run/modal_report.html`: the interactive page, one self-contained file (three.js, data and fonts inlined, no network). Drag to orbit, scroll to zoom, click a mode or press 1–6, Space to pause.
- `src/`: `lib/viz.js` (three.js scene pieces), `page/` (report page), `clips/` (clip scenes), `build.mjs`, `record.mjs`
- `qa/`: stills from the final encodes

`run/ccx/*.frd` (71 MB) is git-ignored; `run_all.sh` regenerates it.

## Re-render

```sh
sh run/run_all.sh                 # optional: redo the analysis (FREECAD_BIN = folder with freecadcmd, gmsh, ccx)
cd src && npm install
node build.mjs                    # run/modal_report.html + .build/clips.html
nice -n 10 node record.mjs all    # or: part | resonance | fem | run | hero | hero_notext | tour
node record.mjs tour --qa 4,20    # draft stills at given seconds -> qa/draft_*.png
sh qa_stills.sh                   # stills + contact sheets from the final encodes -> qa/
```

`CHROME` and `FFMPEG` env vars override the defaults (system Google Chrome, `ffmpeg` on PATH). Recorded headless at deviceScaleFactor 2, downscaled with lanczos. Clip scenes are pure functions of time; the tour steps the page with Playwright's fake clock (29.97 fps), a synthetic cursor, click ripples and an eased zoom. If the analysis is re-run, the numbers in the page and clips update on the next build; the numbers in this README do not.
