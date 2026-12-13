# textbook — flat textbook-style "before" shots

Four deliberately plain clips: the dull, flat way engineering students usually meet these ideas (a grey scanned-looking textbook page, a default matplotlib window). They play right before the Anatomy versions. They're honest and legible at phone size, but boring on purpose. All content is generic: there are no real book titles, publishers or authors, and the plot uses synthetic data.

Each clip is 1920×1080, 29.97 fps, H.264 crf 14, bt709, with no audio. Motion runs for 6.0 s, then the last frame is held for 1 s (7.01 s total). The camera is static: only elements move.

| File | Duration | Key beats |
|---|---|---|
| `transformer_textbook_1080p.mp4` | 7.01 s | 0–1.1 s: the core, both windings, terminals, flux path and labels draw on. 0.9–1.35 s: the body line and **V_p / V_s = N_p / N_s (7.12)** wipe in. 1.45–3.1 s: a slow pencil double underline under the equation. **3.5 s: a grey "?" bubble pops** beside the figure, and the "?" softly blinks to the end. Caption "Fig. 7.3 The ideal transformer." |
| `motor_textbook_1080p.mp4` | 7.01 s | 0–1.15 s: the N/S pole pieces, field lines, armature coil, split-ring commutator, carbon brushes, + / − terminals and labels draw on. The paragraph wipes in by 1.3 s. 1.45–3.35 s: a pencil loop circles the commutator. 3.6–6 s: the bottom-right page corner lifts and settles (damped flutter). Caption "Fig. 9.1 Simple d.c. motor." |
| `control_textbook_1080p.mp4` | 7.01 s | 0–1.05 s: the block diagram draws in order (R(s) → ⊕ (+/−) → C(s) → G(s) → Y(s), with H(s) feedback). 1.1–1.7 s: the state-space equations ẋ = Ax + Bu (6.7) and y = Cx + Du (6.8). 1.65–2.2 s: the PID law u(t) = K_p e + K_i ∫e dt + K_d de/dt (6.9). 2.6–4.25 s: a pencil double underline under the PID law. 4.3–4.7 s: a pencil "?" is written beside the state-space equations, then blinks to the end. Caption "Fig. 6.4". |
| `matplotlib_plot_1080p.mp4` | 7.01 s | 0–0.33 s: a generic dark "Figure 1" window fades in. 0.35–2.35 s: **real matplotlib + seaborn** frames. The "CFD reference" line and the "GNN prediction" dots draw left → right, and the seaborn error histogram fills as the nodes arrive. 2.7–5.8 s: the mouse pointer enters and glides along the curve, while the toolbar shows matplotlib's own `(x, y) = (…)` readout. Default styles throughout. |

There is one `_key.png` per clip (the "money" frame) and QA stills in `qa/`.

## Re-render
```
cd src && npm install
uv run --no-project --with matplotlib --with seaborn python plot.py   # writes src/.plot/ (plot frames + meta.json)
node render.js all          # or: transformer | motor | control | plot ; add --qa for stills (QA_T="0.5,3,5")
```
`CHROME` overrides the browser (if it isn't set, the script uses /Applications/Google Chrome, then playwright's own shell). `FFMPEG` overrides ffmpeg. The fonts are STIX Two Text and STIX Two Math, which macOS ships with (fallback: Times). `src/fonts/` holds Inter for the window title and status bar.
