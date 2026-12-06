# levels — Powers-of-Ten dive from a ChatGPT prompt down to electrons (and back), plus the electrons-per-token closing stat

Canvas 2D drawn frame by frame in headless Chromium (Playwright), encoded with ffmpeg: H.264 CRF 14, yuv420p, bt709, 1920x1080, 29.97 fps (30000/1001), no audio. Every clip holds its last frame for 1 s (30 frames).
How it works: each level is drawn in its own 1920x1080 space and nests inside a 16:9 "portal" of its parent (a matrix tile on the die, one core, the adder, an AND gate, the channel). The camera zooms exponentially about a fixed point between levels, so each dive is one continuous move. Each level holds still (no drift) while elements keep animating. The dot grid zooms with the camera (infinite-zoom crossfade).

All times below are clip-relative seconds.

## zoom_down_1080p.mp4 (9.5 s + 1 s hold = 10.51 s, 315 frames), plus zoom_down_notext_1080p.mp4
Same timing in both. The no-text version drops the LEVEL counter, the caption and the diagram labels (W/X/Y, a/b/acc, gate names, source/gate/drain…).
- 0.0–0.36: the prompt bubble pops into a generic "chat" window, and the counter "LEVEL 1 / 7 · Prompt" appears top-right. The prompt is fully legible and holds to 1.8 (cursor blink, border shimmer).
- 1.8–2.3: the bubble shatters into 20 coloured token chips, each with a token id under it. At 1.95 the counter ticks to 2/7 Tokens.
- 2.6–3.05: the first 6 tokens each drop a vector column of numbers (the rest collapse into "+14"). At 2.75 the counter shows 3/7 Vectors.
- 3.3–3.75: the columns slide together into matrix X, W slides in, and "W × X = Y" forms. At 3.45 the counter shows 4/7 Matrix maths. From 3.72, Y fills cell by cell as each row × column lights up. The values are the real products of the numbers on screen.
- 4.3–4.8: the camera pulls back and the matrix becomes one glowing tile on a GPU die (4,096 twinkling cores, HBM stacks). At 4.45 the counter shows 5/7 GPU. From 4.75 to 5.2 the target core pings.
- 5.0–5.65: dive ×128 into one core, a multiply-accumulate unit (a × b → + → acc, with values flowing). It holds to 5.85.
- 5.85–6.3: dive into the adder, which reveals a 1-bit full adder (XOR/AND/OR) with live 0/1 bits. At 6.05 the counter shows 6/7 Logic.
- 6.5–6.95: dive into one AND gate, which reveals a MOSFET cross-section. At 6.7 the counter shows 7/7 Transistor → electrons. From 6.95 to 7.2 the gate turns on (+0.7 V) and the channel glows.
- 7.25–7.8: dive into the channel, where glowing orange electrons stream through. **The arrival bloom peaks at 7.8** ("electron").
- 7.8–9.5: electrons keep streaming. From 7.95 the caption reads "electrons flowing through one transistor".
- 9.5–10.51: held last frame.

## zoom_up_1080p.mp4 (7.0 s + 1 s hold = 8.01 s, 240 frames), plus zoom_up_notext_1080p.mp4 (bonus)
- 0–0.25: electrons stream through the channel.
- 0.25–1.85: one continuous zoom out through the transistor (~0.6), the gates (~0.95) and the core (~1.3) to the GPU die (1.85). The counter ticks 7 → 6 (0.8) → 5 (1.15).
- 1.95–2.3: zoom into the die's matrix tile. At 2.05 the counter shows 4.
- 2.3–3.02: output tokens fly out of Y and assemble into the chat reply: "Shall minds of silicon one day be king, / And bend the world beneath their tireless hand?" **It lands about 3.0** ("ChatGPT"). The counter shows 1/7 Prompt at 2.85.
- 3.12–3.45: the word "silicon" is outlined in orange.
- 3.45–3.95: dive into the word "silicon", which turns into the GPU die (5/7 at 3.7). It holds briefly to 4.05.
- 4.05–4.6: dive into one core, a field of flipping 0/1 bits (register row outlined). **It lands at 4.6** ("zeros or ones"), and the counter shows 6/7 at 4.35.
- 4.75–7.0: the caption reads "0s and 1s, flipping billions of times a second" while the bits keep flipping.
- 7.0–8.01: held last frame.

## electron_stat_1080p.mp4 (21.0 s + 1 s hold = 21.99 s, 659 frames)
Numbers (fact-checked in the brief):
- 2–4 J per token (Epoch AI: ~0.3 Wh per query ÷ ~500 tokens; Samsi et al. 2023: 3–4 J/token on LLaMA-65B).
- Supply 0.7 V (IRDS 2022) and e = 1.602×10⁻¹⁹ C.
- So 2–4 J ÷ (e × V) ≈ 2–4×10¹⁹, which shown as an order of magnitude is ≈ 10¹⁹ ("ten billion billion").
Beats:
- 0–0.45: the card "Shall minds of silicon one day be king," pops in. From 0.45 to 0.9 "king," glows and gets a "1 token" tag.
- 0.8 onwards: a stream of electrons flows out of the token, and does so for the whole clip.
- 0.9–5.5: the electron counter races up and **lands exactly on 10,000,000,000,000,000,000 at 5.5** ("electrons"), with an orange glow. The label "electrons for one token" appears at 1.0, and "ten billion billion · 10¹⁹" at 5.55.
- 1.0 to the end: a grey caveat sits bottom-left ("Order-of-magnitude estimate · charge drawn through the supply · ~10× spread") and the sources bottom-right ("Epoch AI · Samsi et al. 2023 · IRDS 2022").
- 6.6–7.3: the sonnet card moves to the top and the counter flies into the formula card. The formula then builds term by term:
  - 6.95: "electrons ≈ 10¹⁹ per token"
  - 7.6: "="
  - 8.3: "energy 2–4 J per token"
  - 9.0: "÷"
  - 9.5: brackets
  - 9.6: "charge e 1.602×10⁻¹⁹ C"
  - 10.5: "×"
  - 10.6: "voltage V 0.7 V"
- 11.6–12.5: a glowing underline runs right → left through the numbers into the result. At 12.35 "(2–4 × 10¹⁹)" appears under the result.
- **13.45: the energy term is highlighted** with an orange box and a "joules per token" tag, which stay to the end.
- 16.6: the energy-per-token bar card appears. From 16.9 to 19.5 the bar fills to "≈ 3 J" inside the shaded 2–4 J range. The tip keeps pulsing to the end.
- 21.0–21.99: held last frame.

## Files
- `qa/`: QA stills (`frame_<clip>[_nt]_<t>.png`).
- `src/`: the renderer.
  - `lib.js`: palette, text with hand-drawn ≈ → ⋮ and superscripts, the zoom grid and the counter.
  - `scenes.js`: each level.
  - `clips.js`: timelines and the stat clip.
  - `render.mjs`: the frame stepper.

## Re-render
```
cd src && npm i
nice -n 10 node render.mjs down ../zoom_down_1080p.mp4 [--notext] [--qa ../qa 0.6,4.1]
nice -n 10 node render.mjs up   ../zoom_up_1080p.mp4   [--notext]
nice -n 10 node render.mjs stat ../electron_stat_1080p.mp4
node render.mjs down x --stills-only --qa /tmp/st 2.0,5.75   # stills only
```
The renderer finds a browser in this order: `CHROME`, then a Playwright headless shell in the default cache, then system Chrome. `FFMPEG` overrides the ffmpeg binary. Timings live in `clips.js` (`levels`, the `monotone([...])` keyframes).
