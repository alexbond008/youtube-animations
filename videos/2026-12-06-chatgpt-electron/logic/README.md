# logic — from one GPU core down to gates, adders, CMOS NAND and the electrons in an nMOS channel

Five full-screen concept clips for "How ChatGPT Works, Down to the Electron". 1920×1080, 29.97 fps (30000/1001), H.264 CRF 14 yuv420p bt709, no audio. In every clip the last 1 s holds the final frame. Static camera: the only camera moves are two eased zooms between scenes (into_core 12.25–14.25 s, cmos_switch 0.45–1.35 s). All times below are clip-relative.

## into_core_1080p.mp4 (19.5 s, hold 18.5–19.5) — v2
- 0.0–12.25 is unchanged from v1.
- 0.0–1.4: GPU die builds (grid of tiny cores, shared-cache band). Labels "GPU die · thousands of tiny cores".
- 2.0: one core lights up orange and pulses. At 2.35 the "one core" callout opens. From 3.0 the cores flicker, and "what is it doing?" appears at 3.4.
- 7.7: 0/1 bits rain inside the core. At 8.1 "it's all 0s and 1s" appears.
- 12.25–14.25: smooth eased dive (log-scale, 2.0 s). The core square grows continuously until it fills the frame, and the bits fade out on the way in. The dotted canvas returns from 13.6 to 14.2.
- 13.75–14.35: the "MAC: multiply + accumulate" card settles (0.94 → 1).
- 14.5–18.5: eight MAC ticks every 0.5 s, with data pulses. a ← a + w·x counts 6, 10, 20, 29, 37, 49, 54, 66.

## gates_adder_1080p.mp4 (22.0 s, hold 21.0–22.0)
- 0.15: "inside the MAC unit" chip. From 0.3 a faint netlist of gates fills in.
- 6.3: AND pops, with a live truth table (inputs cycle 00/01/10/11 every 0.6 s, current row highlighted).
- 7.2: XOR pops, with its own live truth table.
- 11.4–12.8: the gates slide together. Shared A/B wiring draws from 12.8 to 13.6. Inputs go 00 (13.6) → 01 (14.2) → 10 (14.8).
- 15.3: dashed "adder" frame. Labels sum = A XOR B, carry = A AND B.
- 15.55: inputs 1, 1. At 15.7 carry = 1 and sum = 0. At 15.95 "1 + 1 = 10 (binary)".
- 16.9: the adder shrinks away. From 17.05 to 17.9 an array of 12 adders, each fed by an AND, pops in. At 17.45 "ANDs + rows of adders → a multiplier".
- 18.5–19.6: a signal wave runs through the array. At 18.9 one cell turns into a pulsing "?" ("How are we doing this?"), which stays to the end.

## cmos_switch_1080p.mp4 (27.0 s, hold 26.0–27.0) — v2
- 0.0–17.6 is unchanged from v1.
- 0.45–1.35: quick eased dive into the adder's AND gate. At 1.2 the breadcrumb appears: GPU › core › MAC › adder › gate › **transistor**.
- 2.2: "GPUs are built from".
- 3.5: **CMOS**.
- 3.9: "complementary metal-oxide-semiconductor", with C/M/O/S underlined.
- 4.4: "complementary = pMOS and nMOS transistors, in pairs".
- 5.6: "metal-oxide" is marker-highlighted.
- 7.3–7.85: the CMOS block shrinks to a header. At 7.6 "nMOS transistor ≈ switch" appears, both OFF.
- 10.0: gate goes to 1, the switch closes and the state reads ON.
- 11.6: drain and source labels.
- 14.0: the gate glows amber.
- 15.5 / 16.0 / 16.5 / 17.0: off / on / off / on.
- 17.6–17.9: the single transistor fades.
- 18.0: pMOS (A) is placed.
- 18.6: pMOS (B) is placed.
- 18.95: "2 pMOS · parallel / pull up to V_DD". The V_DD rail wires in from 18.95 to 19.45.
- 19.2: nMOS (A) is placed.
- 19.8: nMOS (B) is placed.
- 20.15: "2 nMOS · series / pull down to ground". The output node, series link and ground wire in from 20.25 to 20.85.
- 20.9: the circuit goes live with A = 0, B = 0 → Y = 1.
- 21.0: "= NAND", with the standard NAND symbol and Y = NOT(A AND B).
- 21.5 / 22.6 / 23.7 / 24.8: inputs 00 / 01 / 10 / 11 → Y = 1 / 1 / 1 / 0. The transistors switch: a pMOS is on when its input is 0, an nMOS when its input is 1. Each truth-table row fills about 0.15 s after its input change.
- 23.0: "Boolean logic" pill.
- 24.8–26.0: the 11 row stays highlighted and pulsing, with the series nMOS conducting.

## binary_multiply_1080p.mp4 (16.5 s, hold 15.5–16.5)
- 0.2: "Boolean logic" panel (AND / OR / NOT symbols). At 0.6 "everything = 0s and 1s" appears over a bit stream.
- 2.8 / 3.1 / 3.4: AND, then OR, then NOT glow ("boolean logic").
- 5.6: "multiply two 8-bit numbers". The operands flip in: 00101101 (45) at 5.75 and × 00010110 (22) at 6.3. The rule draws at 7.1, and a scan runs over the multiplier bits from 7.6 to 8.8.
- 9.0–12.5: eight shift-and-add partial-product rows, one every 0.5 s. The multiplier bit for each row is boxed, the rows for 1-bits are highlighted, and the AND chip pulses on each. At 9.15 the tag "partial products = AND of bits" appears.
- 12.85: rule. At 13.15 "add the rows = adders".
- 13.45–14.2: the result bits flip in right to left: 0000001111011110. At 14.3 "= 990". At 14.6 a shimmer sweeps the result.

## nmos_electrons_1080p.mp4 (21.0 s, hold 20.0–21.0)
- 0.1–1.6: the cross-section builds: p-type substrate, n+ source and drain, thin oxide, gate, and the source / V_gate / drain terminals. Electrons (orange dots) jiggle in the n+ wells. A footnote reads "simplified planar nMOS · GPUs use FinFETs, same principle".
- 1.8: V_gate meter (0–0.8 V) with a dashed V_th line at 0.35 V. At 2.0 the digit card appears.
- 5.9–7.1: V_gate rises from 0.10 to 0.70 V and crosses V_th at **6.47**. The inversion channel glows, + charge shows on the gate, and electrons stream from source to drain. At 7.0 the label "inversion channel / electrons flow →" appears.
- 9.8: big orange **1** + ON.
- 11.9–12.6: V_gate falls and crosses V_th at **12.27**. The channel fades and the electrons stop. At 13.3 a **0** + OFF. At 13.7 the rule "V_gate > V_th → 1, V_gate < V_th → 0".
- 14.0–15.2: hold beat while the electrons shimmer in the wells.
- 15.4: clock strip. From 15.6 the clock (starting at ~1 Hz) drives the gate: the meter, channel and digit follow it. It speeds up to a blur by ~18.6; the digit card turns into scrolling bits and the meter reads "on / off".
- 18.0: chip "GHz · billions of times a second".

## Re-render
Code lives in `src/`: `lib.js` is the shared kit, `scenes/*.js` hold one scene each, and `render.mjs` steps headless Chromium frame by frame and pipes the frames to ffmpeg.
```
cd src && npm install
nice -n 10 node render.mjs <into_core|gates_adder|cmos_switch|binary_multiply|nmos_electrons>
node render.mjs nmos_electrons --stills=6.5,9.8     # QA stills -> qa/
```
Env vars: `FFMPEG`, `CHROME`. The renderer falls back to Playwright's cached headless shell, then to system Chrome. Fonts are Inter and JetBrains Mono (OFL, in `src/fonts`). QA stills are in `qa/`.
