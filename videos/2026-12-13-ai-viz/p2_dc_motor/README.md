# p2_dc_motor — Anatomy run: a half-sectioned DC motor on a bench base that spins, shows its current path, and comes apart

**Prompt (verbatim, Anatomy skill):** "I'm studying about DC motors. Show me what a DC motor looks like inside with every part labeled, and how it actually spins."

- **Run:** started Sat Dec 12 15:02:52 GMT 2026, ended Sat Dec 12 16:03:05 GMT 2026 (total about 1 h 0 min).
- **Size:** Figure tier. 68 static solids plus the live rotor (2 laminated pole shoes, hub, 2 coils in 6 pieces, 2 commutator segments, rebuilt every frame) ≈ 78 solids, ~990 SVG paths, 21 named hoverable parts.
- **Page:** `run/dc-motor.html` (dark), `run/dc-motor-light.html`. Build: `node run/build.mjs [--light]` (kit path from `$ANATOMY_SKILL`, defaults to the installed skill).

## Files

| File | What |
|---|---|
| `p2_dc_motor_tour_1080p.mp4` | 57.5 s guided tour: cursor, hover names, eased zooms, explode, reassemble |
| `p2_dc_motor_wide_1080p.mp4` | 16.0 s whole figure, idle spin only, no cursor or zoom |
| `p2_dc_motor_build_1080p.mp4` | 7.6 s build time-lapse of `run/progress/01–08.png` (0.4 s each), ends on the finished figure |
| `p2_dc_motor_key.png` | best full-frame still |
| `qa/` | 13 stills from the tour (checked at phone size) |
| `src/record.mjs` | frame-stepped recorder (`node src/record.mjs tour\|wide\|targets [--qa t1,t2]`) |
| `src/layout.js`, `src/progress.mjs` | 1920×1080 framing, progress shots |

All videos: 1920×1080, 30000/1001 fps, H.264 crf 14 preset slow, yuv420p, bt709 tags, no audio, last frame held 1 s. Recorded headless Chrome at deviceScaleFactor 2 with Playwright's fake clock (`runFor(1000/29.97)` per frame), downscaled with lanczos.

## What it shows

A two-pole permanent-magnet DC motor, cut in half along its axis (near half removed), sitting in two cradles on a base plate with a ruler strip and a 6 V label plate, wired to a small 6 V supply block.

- **Stator:** steel can (half shell, also the flux return path), N field magnet on top (red edge), S field magnet below (blue edge).
- **Armature:** laminated iron core (lamination lines on both pole shoes), two copper coils wound on it, shaft through two sintered bronze bearings in the end caps.
- **Commutator:** split ring of two copper segments with a visible gap, on the shaft at the brush end, turning with the rotor (an index dot marks segment 1).
- **Brushes:** carbon brush above and below, each in a brass holder on an insulating brush card, pressed on by a coil spring, with a braided pigtail lead.
- **Housing / terminals:** front and back end caps, + and − terminal tabs on the brush end cap, two flexible leads to the supply posts.
- **Current:** lit marching dashes run supply → + terminal → top brush → segment → coil → segment → bottom brush; the coil dashes reverse direction each half turn and dim to zero as the current passes through zero during commutation. Sparks flash at the brushes at each commutation.
- **Labels:** words stay out of the drawing (Anatomy rule). Every part is named by the legend under the card (8 keys) and by the hover readout, which replaces the bottom-left hint with the name of the part under the cursor (e.g. "SPLIT-RING COMMUTATOR: 2 COPPER SEGMENTS", "BRUSH SPRING: PRESSES THE BRUSH ON").
- **Readout (bottom right), live from the model:** `coil A→B +0.50 A · torque 7.8 mN·m · 3,000 rpm`; when apart: `supply off · rotor out · 0 rpm`.
- **Explode (click / Space):** springs with 0.32 s stagger: brush-end cap with brush gear slides right, rotor slides out of the can, drive-end cap slides left. Supply cuts, rotor coasts to a stop. Click again: reassembles and spins back up.

## Physics check

Model (`run/motor.mjs`, the same module drives the drawing and the readout): 6 V supply, 4 Ω armature, steady coil current 0.5 A, k = 0.02 N·m/A (peak), 70 turns/pole, B ≈ 0.4 T.

| Item | Shown | Reference | Verdict |
|---|---|---|---|
| Parts checklist: stator magnets N/S, armature windings on laminated core, split-ring commutator on shaft, carbon brushes + springs, shaft + bearings, housing/end caps, terminals | all present, all hoverable | textbook PMDC motor | right |
| Current path | brush → segment → coil → segment → brush, + at top brush | textbook | right |
| Commutation | segment gap passes under the brushes every half turn; coil current reverses (readout A→B ↔ B→A), torque never reverses sign | split-ring commutator reverses coil current each 180° | right |
| Dead spots | gaps sit under the brushes when the coil plane is perpendicular to the field (θ = 0, π): torque → 0 there | 2-segment motor has zero torque at those angles | right |
| Torque | τ = k·I·\|sin θ\|, peak 10 mN·m, average 6.4 mN·m (= 2/π · peak) | single-coil textbook motor | right |
| Speed | ω = (V − IR)/k̄ = (6 − 2)/((2/π)·0.02) = 314 rad/s = 3,000 rpm | steady state, back-EMF balances supply | right (number is a plausible hobby-motor value, not from a datasheet) |
| Motion | drawn at 1/100 speed (0.5 rev/s) so commutation is visible | real 3,000 rpm would blur | stated in caption |

Simplifications (deliberate, stated): 2-pole / 2-segment textbook motor (real small motors use 3+ slots and segments to remove dead spots); coil current treated as constant magnitude with linear reversal over ±12° of commutation (inductance smooths it); no armature reaction or brush drop. Missing/approximate: the brush card is mostly hidden behind the end cap; wire turns are drawn as ring lines rather than individual wires; the apart pose leaves the leads attached to the cap.

## Checks run

- `capture.mjs` desktop (dark) and 390 px phone (light): console clean, no sideways scroll, readout live.
- `lines.mjs`: `line ends: 0 of 684 ends on 63 lines float`.
- Motion contact sheet: rotation direction matches torque sign, painter order holds through a full turn, sparks only at commutation.
- The kit's `--audit` does not apply: the motor uses a custom face-sorted prism renderer (`run/geom.mjs`) for the half-sectioned shells, not the recorder/lathe/tube helpers, and has no pipes.

## Tour beats (`p2_dc_motor_tour_1080p.mp4`)

- 0.0 s whole framed figure (card, title, legend, live readout), rotor spinning, current dashes marching.
- 4.3 s cursor glides in; hovers 5.6 s can, 6.7 s N magnet, 7.8 s S magnet, 8.7 s coil, 9.6 s commutator.
- 10.0 s zoom 1.55× lands between commutator and the hover name "SPLIT-RING COMMUTATOR: 2 COPPER SEGMENTS" (line 2).
- 14.6 s zoom 2.2× lands on the commutator, held to 19.2 s: segments turn, gap passes the brushes, sparks, coil dashes reverse every 1.0 s.
- 20.4 s zoom 1.9× on the readout, held to 24.0 s: "coil A→B +0.50 A" flips to "B→A −0.50 A", torque dips to 0 and recovers.
- 25.4 s zoom 1.55× on the top brush with "CARBON BRUSH" named; 27.1 s spring ("BRUSH SPRING: PRESSES THE BRUSH ON"); 29.0 s lower brush (line 3).
- 29.9 s zoom 2.2× on brushes + springs + holders, held to 33.6 s.
- 34.8 s back out to the whole figure.
- 35.5 s click: explode, part by part (line 4); 38.2 s zoom 1.25× on the apart view, cursor names coil 37.6 s, commutator 39.6 s, brush spring 41.6 s, brush-end cap 43.6 s, drive-end cap 45.4 s.
- 47.2 s zoom out to the whole figure; 48.1 s click: reassembles (springs, reverse order), supply back on, spins up; 50.5 s supply, 53.5 s base.
- 56.5 s end, last frame held to 57.5 s.

For line 1 ("Claude creates something incredible") use `p2_dc_motor_build_1080p.mp4` then the tour's first 4 s.
