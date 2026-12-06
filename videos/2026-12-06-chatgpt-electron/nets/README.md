# nets — how a neural network computes: layers, y = σ(Wx + b), real embeddings, training, the hidden-layer chaos

Seven concept clips for "How ChatGPT Works, Down to the Electron". House look (#0E0E10 dotted canvas, #16161A cards, accent #D97757, Inter / JetBrains Mono, STIX Two for maths). 1920×1080, 29.97 fps, H.264 CRF 14 yuv420p bt709, no audio. Static camera (element motion only). Every duration below includes a **1 s held last frame**; all times are clip-relative seconds and match the spoken lines in the brief.

| File | Duration | Key beats |
|---|---|---|
| `nn_layers_1080p.mp4` | 26.19 s | 0.25–2.2 nodes pop (4-6-6-3); 2.4–5.5 edges draw; 5.6+ forward-pass pulses; **7.5 "hidden layers"**, **8.6 "input"**, **10.4 "output"** labels; **12.0 input+output glow, hidden dims behind a fog box**; 14.3 fog lifts; **15.0–24 weights train** (edge thickness/colour = w, node tint = b), 15.6 `w =` tag ticking, 16.4 `b =` tag, 17.2 training-step counter; 22–23 output nodes settle green |
| `nn_linear_1080p.mp4` | 17.62 s | 0.6/1.4/2.2 nodes with `w₁x + b₁`, `w₂h₁ + b₂`, `w₃h₂ + b₃`; 3.2–5.6 each equation highlighted in turn; 6.2–7.1 chain moves left; **7.6 nested y = w₃(w₂(w₁x+b₁)+b₂)+b₃**; 8.7 plot card + curved (S-shaped) data; 9.2 expanded form, 9.9 braces → m, c; **10.6 y = mx + c**; **11.0 straight line draws**, wobbles to the least-squares fit by 14; **14.5 red residuals + ✗ (fails)** |
| `nn_activation_1080p.mp4` | 22.49 s | 0.2 `y = wx + b` (centred, large); **2.4–3.1 σ( ) wraps it** → y = σ(wx + b); 3.3 "activation" tag; 4.2–5.0 equation moves up; **5.0 tanh, 5.5 ReLU** mini plots; 7.0 plot card with S data, 8.0 straight line (blue, `mx + c`); **11.0–14.3 the line bends** into a real fitted tanh(wx + b); **14.4 lands: green + "non-linear"**; 15.4/16.0/16.6 stack of σ(W₁x+b₁), σ(W₂h₁+b₂), σ(W₃h₂+b₃); 15.8 complex data; **16.8–20.7 real 3-layer MLP fit improves** (training-step counter 0 → 6,000) |
| `embeddings_1080p.mp4` | 19.99 s | 0.1–5.3 A × B = C motif (row·column lights, product cells fill); **5.8 token chips** "Shall" "·minds" "·of" "·silicon"; **7.0/7.8/8.6/9.4 each becomes a column vector** (real first 6 of 384 dims); 10.3 "each token → a list of 384 numbers"; 11.9–13.6 vectors collapse to dots and fly into the map; **13.0–14.6 real embedding map** (people / poetry / hardware clusters), 13.6 " silicon" lands on "silicon"; 15.4–16.1 cluster halos |
| `matmul_layer_1080p.mp4` | 31.00 s | 0.2–1.9 four token columns with chips; **2.2–3.8 they gather into matrix X**; **5.9–6.8 X slides left into the input layer**; 8.3–12.6 forward pulses "go off" through the net; 13.3 W × X = □ layout; **13.6–15.4 first row·column, pairwise products accumulate in the cell**; 15.5 second cell; 16.4–19.0 the rest fill; **22.3–22.9 "+ b" slides in, results update (green flash)**; **24.3–25.0 σ( ) wraps W X + b**, 25.0–26.0 cells pass through σ (ReLU shown, negatives → 0); **27.0–28.8 collapses into a σ(WX + b) block that stacks × N** (no layer count shown) |
| `training_loop_1080p.mp4` | 35.50 s | 0.3 W card of "?" (centred); **4.4 fills with random numbers + "random" pill**; 6.1 W moves left; 6.8 output card: input "Shall minds of …"; 8.4 garbage output `qz%vbk!`; 9.3 target `silicon`; 10.0 error bar; **loop iterations (comet round the loop arrow, W cells adjust with amber flash, output one step closer, error shrinks): 11.6, 13.2, 16.0, 17.0, 18.0 ("continues"), 20.0, 21.0, 22.0 ("adjusted"), 24.0, 25.0, 26.0 ("closer")**; 26.4 `silicon ✓` green; **28.1 loss card, curve drops 28.6–32.6** |
| `hidden_chaos_1080p.mp4` | 20.49 s | 0.2 input/output nodes + frosted "hidden layers" box with a big "?" and faint churning inside (intensifies from 4.5); **8.6–9.9 dive: the box opens to full frame** onto a field of flickering numbers; **density builds at 11.0 (σ/×/Σ ops + connections), 12.5, 14.0**; 9.9 "?" probe chases an amber signal that hops faster and faster; 10.2 operations counter (→ hundreds of billions); **15.6 the signal splits into dozens, the probe gives up** |

## Correctness notes
- A layer is drawn as y = σ(Wx + b): σ wraps Wx + b (never multiplied). The stack in `nn_activation` is 3 tanh layers + a linear readout (exactly the net that was trained).
- `nn_linear`: the chain substitution is exact algebra (m = w₃w₂w₁, c = w₃w₂b₁ + w₃b₂ + b₃).
- `matmul_layer`: every number shown is exact for the displayed inputs (WX, + b, ReLU). The block stacks "× N"; no layer count is claimed.
- `embeddings`: real vectors from the open model **BAAI/bge-small-en-v1.5** (CLS pooling, L2-normalised, 384 dims), each word embedded on its own; PCA fit on the 13 words, tokens projected onto it (2D explains 19.8% + 14.9% of variance). The map's x axis is stretched ~1.28× relative to y to fill the frame. Data: `src/data/embeddings.json`.
- `nn_linear` / `nn_activation` fits are real (least squares; tanh(wx + b) fitted by Adam; MLP 1-16-16-16-1 trained 6,000 Adam steps). Data: `src/data/fits.json`.
- Training-loop strings, error values and the loss curve are illustrative.

## Re-render
```
cd src && npm install
node render.mjs <clip>              # clip = nn_layers | nn_linear | nn_activation | embeddings | matmul_layer | training_loop | hidden_chaos
node render.mjs <clip> --qa 3.5,12  # stills into ../qa/
```
Canvas drawing (`lib.js` + `clips/<clip>.js`) is a pure function of time, frame-stepped in headless Chromium (`CHROME` env, else the Playwright headless shell, else Google Chrome) and piped to ffmpeg (`FFMPEG` env). ~20–40 s per clip.
Data regeneration (optional, needs torch + transformers + numpy; the model must already be in the local HF cache): `HF_HUB_OFFLINE=1 python embed.py`, `python fit.py`.
