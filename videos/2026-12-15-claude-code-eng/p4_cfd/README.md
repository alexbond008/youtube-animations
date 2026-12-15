# p4_cfd — real OpenFOAM RANS sweep of a NACA 0012 wing section (0–10°), an interactive results page, and 8 b-roll clips built from that data

Everything on screen that looks like a result is a result: the mesh, fields, surface pressure,
residuals, coefficients and terminal text all come from the solver run stored in `run/`.

## Clips (1920x1080, 29.97 fps, H.264 crf 14, yuv420p bt709, no audio, last second held)

| File | Length | Beats (seconds) |
|---|---|---|
| `p4_plane_wing_1080p.mp4` | 10.2 | 0.1 line-art aircraft fades in · 2.5 wing highlights + "wing" label · 3.5 slice plane drops · 4.1 section outline appears · 4.7–5.9 section slides to centre, plane shrinks · 5.95 label "wing section · NACA 0012" · 6.4 flow streaks · 6.7 chord 1.5 m dimension · 7.7 12% thickness mark |
| `p4_conditions_1080p.mp4` | 10.0 | 0.15–1.0 airfoil draws · 1.0 chip "Geometry" · 2.0–2.9 small trio pressure 1013 hPa / temperature 15 °C / wind still air · 4.0 chip "Speed 50 m/s", particles speed up · 6.0 chip "Angle of attack 0–10°", section pitches 0→10→ back through real cases |
| `p4_mesh_1080p.mp4` | 9.0 | 0.25–2.6 real mesh draws outward from the wall · 1.1 "46,800 cells" · 3.0–4.7 zoom to leading-edge boundary-layer cells · 4.6 "Boundary-layer cells, first cell 0.8 mm" · 5.2 simpleFoam residual panel, curves fall 5.55–7.85 (real 4° history) |
| `p4_fields_1080p.mp4` | 14.0 | 0.25 pressure field + Cp legend · ~1.5–4.5 suction / stagnation labels · 5.0 crossfade to velocity + streamlines · 7.55 readout card · ~8–12.5 sweep 0→10° with CL and CD counting up |
| `p4_run_1080p.mp4` | 12.2 | terminal "claude — terminal": 0 gen_mesh · ~1.5 blockMesh/checkMesh · ~3.5 sweep, live residual ticker, six "finished" lines · ~8.3 post-process table · ~9.3 lift-slope line highlighted, cursor blinks to the hold |
| `p4_page_tour_1080p.mp4` | 28.0 | 0 wide page · 2.6 cursor at slider · 3.0–8.5 drag 4→10→0→6° (zoom 1.42) · 9.7 click Velocity · 13.0 landed on CL chart (zoom 1.9) · 20.0 landed on table + verdict (zoom 1.45) · 21.2 click the 10° row · 26.0 back wide |
| `p4_hero_1080p.mp4` | 7.0 | full-frame velocity field at 8° with streak particles, small label + legend |
| `p4_hero_notext_1080p.mp4` | 7.0 | same, no text at all |

QA stills (5+ per clip, taken from the final mp4s): `qa/`.

## The run (real numbers)

- Geometry: NACA 0012 from the 4-digit thickness equation (closed trailing edge, −0.1036 coefficient), chord 1.5 m. Nothing downloaded.
- Conditions: 50 m/s, sea-level air (rho 1.225 kg/m3, nu 1.5e-5 m2/s), Re = 5.0e6. Angle of attack set by rotating the free stream; one mesh for all angles.
- Mesh: blockMesh C-mesh, 6 blocks, **46,800 hex cells** (94,660 points), far field 15 chords, wake 20 chords, first cell 0.8 mm, y+ average ~46 (range ~3–91), so wall functions are used. checkMesh: max non-orthogonality 50.9°, max skewness 1.55; it reports 1 failed check (aspect ratio up to 2810 in 184 far-wake cells).
- Solver: **OpenFOAM v2606 simpleFoam** (steady incompressible RANS, SIMPLEC), **k-omega SST**, potentialFoam initialisation, linearUpwind for U, residual control p 1e-5, U/k/omega 1e-6, iteration cap 2500.
- Machine: 6 cases, 4 at a time, 1 core each, `nice -n 10`, on a laptop that was busy with other jobs. Sweep wall time 648 s; whole pipeline (mesh + 6 solves + post-processing) 655 s.

| alpha | CL | CD | L/D | iterations | wall s | CL = 2·pi·alpha | diff |
|---|---|---|---|---|---|---|---|
| 0° | 0.0000 | 0.00797 | – | 2500 (cap) | 648 | 0.000 | – |
| 2° | 0.2131 | 0.00831 | 25.6 | 1587 | 571 | 0.219 | −2.8% |
| 4° | 0.4255 | 0.00935 | 45.5 | 887 | 372 | 0.439 | −3.0% |
| 6° | 0.6343 | 0.01119 | 56.7 | 393 | 133 | 0.658 | −3.6% |
| 8° | 0.8368 | 0.01387 | 60.3 | 442 | 171 | 0.877 | −4.6% |
| 10° | 1.0288 | 0.01766 | 58.3 | 555 | 205 | 1.097 | −6.2% |

**Lift slope 0–6°: 0.1058 /deg vs thin-airfoil 2·pi = 0.1097 /deg, i.e. −3.5%** (0–10°: 0.1032 /deg, −5.9%).
Peak suction Cp goes from −0.41 (0°) to −5.14 (10°); peak speed 60 → 124 m/s.

### Honest notes

- The only reference shown on screen is thin-airfoil theory (2·pi·alpha). No measured data is shown or implied.
- From memory, **approximate and to be verified before quoting**: fully turbulent NACA 0012 results at Re ~6e6 (Ladson, NASA TM-4074; the NASA turbulence-modelling validation case) are about CD ≈ 0.008 at 0° and CL ≈ 1.09, CD ≈ 0.012 at 10°; Abbott & von Doenhoff give a lift slope near 0.11 /deg. Against those, this run's CL at 10° is roughly 6% low and **CD at 10° is over-predicted by roughly 40%** (coarse mesh, wall functions, first-order turbulence convection). CD at 0° is about right for a fully turbulent boundary layer, and high versus a clean tunnel model with laminar flow.
- The 0° case hit the 2500-iteration cap without meeting the residual targets (p residual ~7e-6, forces flat to 4 digits). The other five converged.
- The first mesh layout (vertical far-field block edges) diverged; the far-field seams were fanned out and the run repeated. Only the working set-up is in `run/`.
- Post-processing was re-run once after a parser fix; `run/run_log.txt` says so.
- Solver logs in `run/cases/*/log.*` have the host name and absolute paths removed.
- The terminal clip shortens the logged sweep command to `for a in 0 2 4 6 8 10: potentialFoam && simpleFoam`, exactly as it is written in `run_log.txt`; the grey residual ticker lines are real values from the 4° log.

### What was installed

`brew tap gerlero/openfoam && brew install gerlero/openfoam/openfoam` (cask openfoam 2.3.0 → `/Applications/OpenFOAM-v2606.app`, command `openfoam`), about 47 s. Nothing else was downloaded: no meshes, datasets or web assets. Fonts (Inter, JetBrains Mono) were copied from sibling asset folders of this workspace.

## Files

- `run/run_all.sh` – whole pipeline; `run/scripts/` – mesh generator, angle setter, post-processing, mesh-edge export; `run/case_template/` – OpenFOAM case
- `run/cases/a00 … a10` – solved cases (final time step, logs, postProcessing)
- `run/run_log.txt` – commands, solver excerpts, wall times; `run/install_openfoam.log`
- `run/results.json` – coefficients, residual and force histories, surface Cp, verdict; `run/fields.json` – p and U on a 560x315 grid per angle; `run/mesh.json` – mesh edges near the section
- `run/naca0012_cfd.html` – the self-contained interactive page (2.2 MB, no network needed)
- `src/` – page template, scene code, renderer

## Re-render

```
cd run && ./run_all.sh            # optional: re-run the CFD (needs the `openfoam` command, python3 with numpy)
cd ../src && npm install
node build.mjs                    # rebuilds run/naca0012_cfd.html and src/data/data.js
node render.mjs all               # or: plane_wing | conditions | mesh | fields | run | hero | hero_notext | tour
node render.mjs fields --qa 0.6,5.2,9.6   # stills only, into qa/
```

Environment: `CHROME` (path to a Chrome/Chromium binary; falls back to the installed Google Chrome) and `FFMPEG` (falls back to `ffmpeg` on PATH).

## Not in this repo

To keep the repo small, the solved time directories and `constant/polyMesh` of each case in `run/cases/` are left out. `run/run_all.sh` regenerates them (mesh + solve); the force coefficients, logs and `results.json` / `fields.json` the page and clips read are included.
