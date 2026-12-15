# p2_amp — a guitar preamp taken from schematic to netlist to a real ngspice run, with an interactive results page

B-roll for "Claude Code for Engineers", point 2 (the audio-amplifier demo). Every number, curve and log line on screen is real `ngspice-47` output from `run/`. Nothing was downloaded except `brew install ngspice`.

## The engineering run

**Circuit** (`schematic.svg` / `schematic.png` = "the uploaded image", `run/amp.cir` = the netlist): single-supply common-emitter 2N3904 stage. 9 V, R1 47k / R2 10k divider, RC 4.7k, RE1 220 Ω (unbypassed) + RE2 820 Ω bypassed by CE 100 µF, COUT 10 µF into RL 10k, input through CIN.

**The deliberate beginner mistake:** `CIN = 100 nF`. With the stage's 6.8 kΩ input impedance it makes a high-pass at 237 Hz, so the low strings are cut.

**The fix comes from the sim:** `run/simulate.py` sweeps standard values (100n … 10u) and takes the smallest one whose −3 dB corner is at or under 20 Hz: **2.2 µF** (`run/amp_fixed.cir`).

| | as drawn (CIN 100 nF) | fixed (CIN 2.2 µF) |
|---|---|---|
| Gain at 1 kHz | 21.75 dB, ×12.2 | 21.99 dB, ×12.6 |
| −3 dB corner (low) | 236.6 Hz | 15.1 Hz |
| Gain at 82 Hz (low E) | 12.28 dB (−9.7 dB) | 21.86 dB (−0.1 dB) |
| Gain at 20 Hz / 20 kHz | 0.04 dB / 21.99 dB | 20.11 dB / 21.99 dB |
| 100 mV peak in, 1 kHz | +1.19 / −1.23 V out, THD 1.55 % | +1.23 / −1.27 V, THD 1.61 % |
| 500 mV peak in, 1 kHz | +2.57 / −3.98 V, THD 29.7 % (flat-topped) | +2.45 / −4.18 V, THD 34.4 % |
| Clipping onset (THD passes 5 %) | ≈ 212 mV in | ≈ 207 mV in |

- Operating point: V(b) 1.528 V, V(c) 5.103 V, V(e) 0.869 V, Ic 0.829 mA.
- The output tops out at about +2.7 V (cutoff) and −4.0 to −4.2 V (saturation). In the fixed circuit this is the same at 82 Hz, 330 Hz, 1.2 kHz and 5 kHz (THD 4.5–4.6 % at 200 mV, 12.6–13 % at 300 mV), so the answer to "does it clip at any frequency" is: above roughly 210 mV input, at every note.
- No upper −3 dB point in the audio band (model-limited at 22.8 MHz with an ideal source).
- Not shown on screen but real: 6.8 kΩ input impedance is low for a passive pickup.

**2N3904 model:** the `.model Q2N3904` card in `amp.cir` was written by hand from the standard published Gummel-Poon parameter set for the 2N3904 (IS 6.734f, BF 416.4, VAF 74.03, …). No model library was downloaded.

**Files in `run/`:** `amp.cir`, `amp_fixed.cir`, `simulate.py`, `run.log` (every command line with the untouched ngspice output), `results.json`, `data/*.csv` (raw `wrdata`), `variants/*.cir` (generated decks: 19 input levels 50–500 mV at 1 kHz for both circuits, a 4-frequency × 4-level clipping grid, the CIN sweep).

Honest notes: the source is ideal (no pickup impedance). The "claude — terminal" clip is a generic terminal; its tool-call framing is staged, its command lines and output lines are the real ones from `run.log`, and the four findings are formatted from `results.json`. Prices in the parts-order clip are illustrative.

## Interactive page

`page/index.html`: one self-contained file (fonts inlined, no CDN), built from the real data. Schematic with CIN highlighted (click it or the As drawn / Fixed toggle), Bode plot 20 Hz–20 kHz for both circuits with the guitar range shaded and a hover readout, input vs output waveforms with an input-level slider over the 19 simulated levels (clipped tops marked, CLEAN / CLIPPING, gain, THD), and the verdict card.

## Clips (1920×1080, 29.97 fps, H.264 crf 14, no audio, 1 s held last frame)

| File | Length | Beats |
|---|---|---|
| `p2_guitar_amp_1080p.mp4` | 9.6 s | guitar draws 0–0.9 · tiny signal 0.5 · amp box lands 1.0–1.25 · big waveform grows 2.6–4.0 · speaker 4.0 · "but what goes inside ?" 5.4 |
| `p2_parts_order_1080p.mp4` | 8.2 s | rows 0.2–1.3 · total 1.4 · "Place order" 1.7 · cursor arrives 2.95 · SIMULATE FIRST stamp 3.0, order paused · verify card 3.7 · ticks 4.3 / 5.0 / 5.7 |
| `p2_schematic_1080p.mp4` | 10.0 s | parts draw on one by one 0.2–5.7 (label pops after each) · `schematic.png` chip 5.9 · signal dots flow to the end |
| `p2_netlist_1080p.mp4` | 11.2 s | scan over the schematic 0.25–1.75 · first netlist line 2.0 · one line every 0.36 s, each lighting its part · complete 7.0 · `ngspice -b amp.cir` typed 7.35 · real output 8.25–9.9 |
| `p2_plots_1080p.mp4` | 14.0 s | "Gain" lands 1.5 (×12.2, 21.8 dB at 2.9) · "Frequency response" lands 5.5, curve draws to 7.6, −3 dB at 237 Hz 7.7, low E −9.7 dB 8.3 · "Clipping" lands 10.0, red marks 10.5, THD 29.7 % 11.2, clean to ≈ 210 mV 11.8 |
| `p2_run_1080p.mp4` | 12.0 s | prompt 0.2 · Read(schematic.png) 1.25 · Write(amp.cir) 2.3 · ngspice 3.5, output 4.2–5.2 · simulate.py sweep 5.8–7.2 · findings 7.9 / 8.45 / 9.0 · wrong part line 9.6 |
| `p2_page_tour_1080p.mp4` | 26.0 s | wide, curves draw 0–1.8 · zoom to Bode 3.0, hover 1 kHz → 237 Hz → 82 Hz by 6.6 · wave card 8.7 · slider grabbed 9.4, CLIPPING from ≈ 10.6, 500 mV at 12.0 · back to 300 mV and up again 12.5–14.6 · CIN close-up 16.8 · verdict card 19.5 · wide 22.6, click "Fixed" 22.8 |
| `p2_hero_1080p.mp4`, `p2_hero_notext_1080p.mp4` | 7.0 s | as-drawn curve 0.25–2.1 · fixed curve 1.3–3.1 · scrolling real output, level steps 50 → 500 mV over 2.6–5.2, clips from 225 mV |

QA stills are in `qa/`.

## Re-render

```
brew install ngspice
python3 run/simulate.py                 # all ngspice jobs, about 80 s -> run.log, results.json, data/
cd src && npm install
node build_data.mjs                     # results.json -> data.js, schematic.svg
node build_page.mjs                     # -> ../page/index.html
node render.mjs schematic_png           # -> ../schematic.png
nice -n 10 node render.mjs all          # every clip except the tour (or a comma list: netlist,plots)
nice -n 10 node tour.mjs                # p2_page_tour
node render.mjs plots --qa 1,3.5,6.5    # stills into ../qa instead of a video (tour.mjs takes --qa too)
```

`CHROME` and `FFMPEG` env vars override the browser and encoder (fallback: Playwright's headless shell, then the system Google Chrome; `ffmpeg` on PATH). Fonts: Inter and JetBrains Mono (OFL) in `src/fonts`.
