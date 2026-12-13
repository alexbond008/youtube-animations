# p1_transformer — Anatomy run for the transformer prompt: Fig 1 inside a transformer, Fig 2 power station to plug

## Prompt (verbatim, given to the `anatomy` skill)
"I'm studying step up and step down transformers. Show me what a transformer looks like inside, the magnetic side and the electric side, with the formulas for stepping up and stepping down voltage. Then show me the whole journey from the power plant to the pylons, through the transformers, all the way to the house, and how the voltage changes at each stage."

The prompt asks for two things, so the run built two Anatomy figures on the same card size (760 × 420 viewBox, 820 px page), dark theme, recorded separately. The grid was built first.

## Run time
- Start: Sat 12 Dec 2026 15:02:51 GMT (`date` before loading the skill)
- First working page in the browser (grid): 15:10 (about 8 min in)
- Second figure (transformer) first working page: 15:15
- Both figures finished and line-checked: 15:27; recordings started 15:31
- End: Sat 12 Dec 2026 15:36:56 GMT

## Files
| File | What |
|---|---|
| `p1_grid_tour_1080p.mp4` | 54.0 s. Whole diorama, then cursor-driven zooms: power station → pylons → substations → house, then a click re-sends the power and a 1.6× camera follows it to the house |
| `p1_grid_wide_1080p.mp4` | 16.0 s. Whole figure, idle tour only, no cursor or zoom |
| `p1_grid_build_1080p.mp4` | 7.1 s. Progress shots of the grid build, ending on the finished figure |
| `p1_grid_key.png` | Best full-frame still (power on the 400 kV line) |
| `p1_transformer_tour_1080p.mp4` | 51.5 s. Whole figure, then zoom on the windings + flux while dragging the tap (step-down → step-up), zoom on the formula readout while clicking step-down / step-up, primary side, top-yoke laminations |
| `p1_transformer_wide_1080p.mp4` | 16.0 s. Whole figure, idle tour only |
| `p1_transformer_build_1080p.mp4` | 7.0 s. Progress shots of the transformer build |
| `p1_transformer_key.png` | Best full-frame still (step-up, Ns 400) |
| `qa/` | Stills from both tours at every beat |
| `run/grid/build.mjs`, `run/transformer/build.mjs`, `run/common.mjs` | Anatomy build scripts (kit from `$ANATOMY_DIR`, default `~/.claude/skills/anatomy`); `node build.mjs [--light]` writes the standalone page |
| `run/grid/grid.html`, `run/transformer/transformer.html` (+ `-light`) | The standalone interactive pages |
| `run/progress/01–07.png` | 01–02 grid iterations, 03–05 transformer iterations, 06/07 finished grid/transformer (1920×1080). Only 2–3 real iterations per figure, so the build clips hold each shot ~1.7–2.2 s with 0.35 s crossfades |
| `src/record.mjs`, `src/scripts.mjs` | Recorder: playwright-core, Chrome headless, fake clock paused and stepped 1/29.97 s per frame, DSF 2 → lanczos 1080p, synthetic cursor + click ripple + eased CSS-transform zooms; `node record.mjs <grid|transformer> <tour|wide|stills|key>` |

## Size and parts
- **Fig 2 grid**: sized as a Figure (one mechanism: power flowing along one route), but the diorama is dense: 537 drawn solids, 4,143 paths, 41 conductors/cables. Distinct parts ≈ 110: base board on 6 feet, groove, zone lines, 8 brass stage plates; power station (hyperboloid cooling tower, boiler house, banded chimney, turbine hall with roof ribs and windows, HP/IP/LP turbine + generator + exciter on pedestals and a plinth, isolated-phase busduct on two posts); generator step-up transformer (pad, tank with seam, lid, 5 radiator fins, conservator on stays, 3 HV + 3 LV shedded bushings); lane with dashes, 10 trees; 3 lattice 400 kV pylons (4 concrete feet, legs, 7 bracing levels with X-bracing, 3 cross-arms per side, 6 insulator strings, earth peak), 18 sagging conductor spans (double circuit); substation (gravel yard, fence posts and rails, gantry with 6 strain insulators, three transformers 400/132, 132/33, 33/11 kV with busbars); 11 kV wooden pole (crossarm, 3 pin insulators, hanger, finned pot transformer, 2 bushings, LV terminal), service cable + neutral; house (walls, gable roof, chimney stack, 8 windows with frames and glazing bars, door, meter box, service bracket, garden path).
- **Fig 1 transformer**: Figure, 51 solids, 532 paths, 11 wires. Base plate on 4 feet, groove, corner screws, ruler strip, engraved rating plate ("1 kVA · 230 V · 50 Hz"); core feet channels; laminated core in 4 pieces (15 sheets drawn on top and side, mitred joints, 4 clamp bolts); primary winding 10 drawn turns (= 200) with bobbin flanges; tapped secondary 20 drawn turns (= 400) split into 7 tap bands; tap strip with 7 terminals and 7 tap leads; lit wiper carriage with knurled knob; AC supply box and load box, each with a live scope window (graticule, V solid trace, I dotted trace), two knurled 4 mm terminals and a knob; 4 leads.

## What the figures show
- **Fig 1**: AC on the primary drives an alternating flux (lit dashed loop in the core's front face, marching one way then the other and fading at the zero crossings). The same flux links every secondary turn. Drag the wiper (or arrow keys) to choose the tap: Ns = 100…400 with Np = 200; the active part of the secondary lights, the inactive turns go faint. Click (space) flips between step-down (Ns 100) and step-up (Ns 400). Readout, live:
  `STEP-UP · Np 200 : Ns 400 = 1 : 2` / `Vs/Vp = Ns/Np  Vs = 230 × 400/200 = 460 V` / `Is/Ip = Np/Ns  Is = 1.00 × 200/400 = 0.50 A`. The two scopes share one vertical scale, so stepping up visibly grows the secondary voltage trace and shrinks its current trace.
- **Fig 2**: a point of light (with a lit, flowing trail) runs generator → busduct → step-up transformer → 400 kV line over three pylons → gantry → three substation transformers → 11 kV line → pole transformer → service cable → house, whose windows light. The transformer the power is inside is lit and its brass plate turns white. Hover scrubs the power along the route; click re-sends it; arrow keys step stage to stage. Readout: stage and voltage, the chain `20 kV › 400 kV › 132 kV › 33 kV › 11 kV › 230 V` with the current stage bright, and `same power, current = N × generator current`.

## Physics check
Right:
- Ideal-transformer relations used everywhere: Vs/Vp = Ns/Np and Is/Ip = Np/Ns. Load fixed at 230 W, so Ip = 1.00 A at every tap and Is = 2.00, 1.33, 1.00, 0.80, 0.67, 0.57, 0.50 A for Ns = 100…400; Vs = 115, 172.5, 230, 287.5, 345, 402.5, 460 V. Current goes down when voltage goes up (checked in the QA stills: 115 V / 2.00 A, 460 V / 0.50 A).
- Flux lags the primary voltage by 90° (Φ ∝ −cos ωt while v ∝ sin ωt), and its amplitude does not change with the tap (it is set by Vp / 4.44 f Np).
- Laminations are stacked across the core depth, sheets parallel to the flux path (the right orientation to cut eddy currents).
- UK voltages: generator 20 kV (typical of 11–25 kV), step-up to 400 kV transmission, grid supply point 400/132 kV, bulk supply point 132/33 kV, primary substation 33/11 kV, pole transformer 11 kV → 230 V; house 230 V with the ESQCR limits +10 %/−6 % (216–253 V) in the readout.
- "same power, current = …": I ∝ 1/V for equal power: 0.05× at 400 kV, 0.15× at 132 kV, 0.61× at 33 kV, 1.8× at 11 kV, 87× at 230 V (ideal, no losses). Caption: 1/20 of the current means I²R line loss falls 400×.
Simplified or missing (said in the captions where it matters):
- Ideal transformer: no magnetising current, core loss, copper loss or leakage; AC is shown 100× slower than 50 Hz. One drawn turn stands for 20 real turns, and the windings are drawn as an open single-layer helix so the core shows (real ones are layer-wound and insulated).
- The three step-down substations sit in one fenced yard; in reality they are separate sites joined by 132 kV and 33 kV lines (stated in the caption). 275 kV transmission is not shown.
- The grid is three-phase; the route follows one phase. 400 kV conductors are really twin/quad bundles and insulator strings are ~3–4 m long; drawn as single wires and short strings. Urban houses are usually fed underground from ground-mounted 11 kV/400 V substations; the overhead pole and pot transformer is the rural style.
- The power token moves at a readable speed; real energy flow along the line travels at close to the speed of light.

## Checks run
- `scripts/lines.mjs`: **line ends 0** on both pages (grid 1,114 ends, transformer 558 ends).
- `scripts/capture.mjs` desktop shots and 3× close-ups of the station, substation, house, tap strip and scopes, read and fixed (busduct alignment, lead routing, body tones, scope graticule ends).
- `--audit` (kit/audit.mjs) was **not** run: the figures were built with the core kit primitives and string helpers rather than the `A.recorder` pipeline, so depth order between overlapping round parts was set by hand-ordered painting, not proved. Known spots: the lit route overlay is drawn on top of the pylon lattice; the busduct crosses in front of the step-up transformer's HV bushings (correct in depth, but not proved).
- Light-theme pages were built (`grid-light.html`, `transformer-light.html`) but not reviewed in detail; the videos use the dark theme.

## Tour beats
**p1_grid_tour_1080p.mp4** (0–5 s whole figure with the idle tour running; cursor enters at 4 s)
- 6.8 s zoom lands on the power station: generator, "20 kV" plate
- 10.4 s token in the step-up transformer, readout "20 → 400 kV"
- 12.4 s zoom on the pylons, "400 kV" plate and line
- 18.2 s zoom on the substations, plates "400→132 kV", "→33 kV", "→11 kV"
- 24.2 s zoom on pole transformer and house, "230 V"; windows light at ~27 s
- 29.8 s back to the whole diorama
- 33.4 s click sends power from the station again
- 35.0 s 1.6× camera follows the power token from station to house
- 48.8 s zoom out to the whole figure
- 53.0–54.0 s last frame held

**p1_transformer_tour_1080p.mp4** (0–5 s whole figure with the idle tour running; cursor enters at 4 s)
- 6.8 s zoom lands on the tapped secondary winding, tap strip and flux in the right limb
- 7.8 s cursor grabs the wiper; 10.2 s dragged down to step-down (Ns 100); 13.4 s dragged up to step-up (Ns 400)
- 17.2 s zoom on the readout and secondary scope: formulas Vs/Vp = Ns/Np, Is/Ip = Np/Ns
- 17.0 s click: switches to STEP-DOWN, "Vs = 115 V", "Is = 2.00 A"
- 21.0 s click: back to STEP-UP, "Vs = 460 V", "Is = 0.50 A"
- 27.4 s zoom on the primary side: supply scope and primary winding
- 32.8 s whole figure, idle tour
- 37.8 s zoom on the top yoke: laminations and the alternating flux
- 43.8 s zoom out to the whole figure
- 50.5–51.5 s last frame held
