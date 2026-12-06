# lm — how a language model writes: chat stream, real tokens + IDs, real next-token probabilities, the Transformer & AlexNet papers, iambic scansion

Seven full-screen concept clips for "How ChatGPT Works, Down to the Electron". All 1920×1080, 29.97 fps (30000/1001), H.264 CRF 14 slow, yuv420p, bt709, no audio. Every clip = stated content + **1.0 s held last frame** (30 frames). Static camera: element motion only; the paper clips use deliberate eased zooms onto the title/figure/sentence. House look (#0E0E10 dotted canvas, #16161A cards r16, accent #D97757, Inter + JetBrains Mono; STIX Two Text for poetry). The chat window is generic (titled "chat"), not any real product's UI.

Times below are clip-relative seconds (as anchored to the VO lines in the brief).

## hook_chat_1080p.mp4 — 6.51 s (5.5 + hold)
"You type in a prompt. You hit enter and magically some text appears on the screen."
| t | beat |
|---|---|
| 0.15–0.95 | "How do you actually work?" types into the input (31 chars/s, orange cursor) |
| 1.05 | Enter keycap pops below the window; **1.40 key press + send-button flash + ripple** |
| 1.45–1.85 | prompt rises into a user bubble |
| **1.85–4.55** | reply streams token by token (24 real o200k_base tokens), each flashing a faint token colour then settling white |
| 4.55–5.5 | done; cursor blinks at the end of the reply |

## sonnet_stream_1080p.mp4 — 7.01 s (6.0 + hold)
Starts on "Hit enter." · 0.7 "So what just happened?" · 3.4 "What is happening under the hood?"
| t | beat |
|---|---|
| 0.0–0.3 | send flash, the full prompt bubble settles |
| **0.35–3.40** | the sonnet streams one real o200k_base token at a time (~15 tok/s, alternating token colours → white): lines 1–4 and "They weigh each word by chance" |
| **3.40** | stream freezes mid-line 5 |
| 3.5–4.6 | orange scan line passes down the text, text dims slightly |
| 4.35–4.85 | magnifier glides onto "word by chance"; inside: token chips with their real IDs (2195 · 656 · 8058) at ~4.9; pill "under the hood: tokens → numbers" |
| 4.9–6.0 | lens idles (gentle bob) |

## attention_paper_1080p.mp4 — 33.50 s (32.5 + hold)
Real PDF: arXiv 1706.03762v7 (`dl/1706.03762.pdf`), pages rendered with PyMuPDF at 150/300 dpi + 600 dpi crops for every zoomed region.
| t | beat |
|---|---|
| 0.0–0.4 | full title page |
| 0.4–3.9 | eased zoom onto the title block |
| **4.15–4.60** | amber sweep over "Attention Is All You Need" (lands on "attention") |
| 4.85–5.55 | sweeps over the four "Google Brain" / "Google Research" affiliations |
| 5.7–7.0 | zoom back out to the page; info card (arXiv:1706.03762 · Google Brain · Google Research · NIPS 2017) |
| 6.9 / 7.1 | sweeps over the footer "(NIPS 2017)" and the vertical arXiv id in the margin |
| 7.4–9.2 | author block outlined ("a few smart lads"), "8 authors" |
| 9.0–11.4 | scroll down through page 2 to page 3 |
| 11.6–14.0 | eased zoom onto Figure 1 (The Transformer) |
| 15.2–16.2 | both N× stacks outlined in orange |
| **15.95–16.45** | amber sweeps on the two "N×" labels; pill "the transformer: N identical blocks" at 16.3 (lands on "transformer") |
| 17.8–18.8 | figure slides left |
| 19.0–25.0 | Eq. (1) card — real crop from page 4: Attention(Q,K,V) = softmax(QKᵀ/√d_k)V ("maths and computer science") |
| 26.4–28.9 | a glowing pulse climbs the decoder stack to "Output Probabilities" |
| **28.95** | a single next-token chip ("king") pops out of the output, label "next token" ("next token prediction" ~29) |
| 29.3–30.2 | card "Shall minds of silicon / one day be [king]" — "one token at a time" |
| 30.2–32.5 | chip glows gently |
The "king" chip is illustrative (it is the sonnet's next word), not a model output.

## tokenizer_1080p.mp4 — 31.00 s (30.0 + hold)
Real o200k_base (GPT-4o tokenizer) boundaries and IDs for the prompt — 22 tokens (`src/data/tokens.json`).
| t | beat |
|---|---|
| 0.0–0.45 | the prompt as plain text, label "text (a string)" |
| 7.0 | "[ ?, ?, ?, … ]" + "the model only sees numbers" ("it's a number") |
| 8.8–10.6 | the ?s pulse orange ("How do we get to a number?") |
| 11.1 | "tokenizer" pill |
| **11.75–12.65** | orange blade sweeps the text; each token lights up in its colour as it passes; 12.75–13.3 chunks spread apart (leading spaces shown as faint "·") — lands on "tokenizer" ~12.5 |
| 12.6 | pill "real tokenisation · o200k_base (GPT-4o tokenizer)" |
| **13.9–16.9** | each chunk drops its real token ID underneath (10930, 261, 55031, …), "each chunk = a token → a token ID" |
| 18.4–20.3 | chunks + IDs fly into a single column |
| **20.1–20.5** | bracket closes → **"vector"** (22 o200k_base IDs) |
| 22.5–23.1 | vector slides left |
| **22.95–24.2** | every ID expands into a row of numbers → **"matrix"** (~23.5) |
| **24.8–25.5** | orange box draws around everything ("box full of numbers" ~25) |
| 25.6–30.0 | a shimmer wave travels across the numbers |
Matrix values are illustrative (labelled on screen: "each ID → a row of numbers · values illustrative").

## next_token_1080p.mp4 — 45.00 s (44.0 + hold)
One continuous file; if you want it split: **pretrain part = 0–19.0 s, probs part = 19.0–44.0 s** (scene changes there, so either srcIn works).
| t | beat |
|---|---|
| 0.0–5.5 | "Shall minds of silicon one [ ? ]" with a pulsing slot; "how does it know what comes next?" |
| 5.7–6.3 | the line moves up |
| **8.3 / 9.6** | chips "pre-training" / "post-training" build |
| 10.7–11.4 | "pre-training" becomes the header; LLM block appears at 11.4 |
| 12.2–19.0 | generic web pages / books / code / forum cards stream into the LLM; density ramps up and pill "the whole internet: web pages · books · code · forums" at **13.7** ("whole internet" ~14) |
| 19.6–20.6 | four text snippets (web, book, code, forum) |
| **23.0 / 23.8 / 24.6 / 25.4** | "one → day" highlighted + arc in each snippet; a dot flows into the LLM each time ("when this word appears, the next word usually appears") |
| 26.9 | the line "Shall minds of silicon one [ ]" returns |
| **28.5** | real top-5 bars grow ("distribution"); pill "real next-token probabilities · Qwen2.5-0.5B (open model)" |
| 33.2–35.0 | the winning bar glows |
| **35.0** | winner "·day" (79.9%) slides into the line ("most statistically probable token") |
| 35.75 / **36.95** | next real distribution (axis rescales to 0–10%), winner "·be" slides in |
| 37.55 / **38.75** | next real distribution, winner "·so" slides in |
| **39.6** | "models sample from these — so you get a new poem each time"; 40.2 small note: "our sonnet's next word, 'king': 0.29%" |
| 39.6–44.0 | line reads "Shall minds of silicon one day be so", cursor blinks |

**Real probabilities** (`src/data/probs.json`; Qwen2.5-0.5B-Instruct-4bit via mlx-lm, chat template, user = the prompt, assistant = sonnet prefix; softmax of the final logits, no temperature):
- after "Shall minds of silicon one": **·day 79.89%**, day 2.34%, ·will 1.66%, ·may 0.77%, ·night 0.53% (sonnet's "day" = rank 1)
- after "…one day": **·be 6.41%**, ↵ 5.48%, ·rule 3.74%, ·take 3.35%, ·become 2.06% (sonnet's "be" = rank 1)
- after "…one day be": **·so 3.67%**, ·crowned 2.11%, ·cast 1.93%, ·the 1.83%, ·confined 1.79% (sonnet's "king" = 0.29%, rank 49)
So the greedy (most-probable) path diverges from our sonnet at the third pick — the clip shows the model's real choice ("so") and says so honestly. Also measured but not shown: after "Shall minds of" the top token is ·the 11.9% (sonnet's "silicon" 0.51%, rank 26); after "…silicon" ·be 12.7% (sonnet's "one" 0.03%, rank 350).

## iambic_1080p.mp4 — 26.00 s (25.0 + hold)
| t | beat |
|---|---|
| 0.0–8.2 | public-domain Shakespeare lines (Sonnets 18, 29, 116, 130, 73, 12; Hamlet, R&J, Richard III, Twelfth Night, Tempest, As You Like It) drift past in parallax rows; pill "training data · Shakespeare (public domain)" at 1.6 |
| 7.95 | line 1 appears big: Shall · minds · of · sil·i·con · one · day · be · king |
| **8.6–9.4** | five feet box in one by one, ˘ / marks, stressed syllables turn orange, "da-DUM" under each foot |
| **9.0** | "iambic pentameter" + "5 feet × da-DUM = 10 syllables" |
| 11.25–11.7 | scansion fades |
| 11.6–15.6 | the 14 lines cascade in with line numbers + quatrain/couplet brackets |
| **17.3–18.0** | "sonnet" + "14 lines · ABAB CDCD EFEF GG"; rhyme letters pop in, rhyme words tinted per pair (lands on "sonnet" ~17.5) |
| 21.4–23.0 | numbers, letters, brackets fade; the poem recentres with a warm glow |
| 23.2 | "— written one token at a time" |
| **~23.6–24.6** | warm shimmer runs down the lines ("lovely" ~24) |

## alexnet_card_1080p.mp4 — 7.01 s (6.0 + hold)
Real PDF: Krizhevsky, Sutskever & Hinton, NeurIPS 2012 (`dl/alexnet_neurips2012.pdf`), page 2.
| t | beat |
|---|---|
| 0.0–0.3 | full page; source card "Krizhevsky et al., NeurIPS 2012 / ImageNet Classification with Deep Convolutional Neural Networks" fades in |
| 0.3–2.3 | eased zoom onto the paragraph |
| **2.45–3.0** | amber sweep over "two GTX 580 3GB GPUs" (lands 3.0) |
| 3.3 / 3.5 | lighter sweeps over "between five / and six days to train on" |
| 3.65 | callout "two consumer gaming GPUs · 5–6 days of training" (dot pulses to the end) |

## Re-render
```
cd src && npm install                       # playwright-core + @fontsource/inter + @fontsource/jetbrains-mono
python -m pip install -r py/requirements.txt   # tiktoken, mlx-lm (Apple silicon), pymupdf
python py/tokens.py      # -> data/tokens.json (o200k_base; downloads the encoding once)
python py/probs.py       # -> data/probs.json (downloads mlx-community/Qwen2.5-0.5B-Instruct-4bit, ~300 MB)
python py/pages.py       # -> ../work/img/*.png + data/pages.json (needs ../dl/1706.03762.pdf, ../dl/alexnet_neurips2012.pdf)
node render.mjs <clip> --qa 1.0,4.6          # QA stills -> ../qa/
nice -n 10 node render.mjs <clip>            # -> ../<clip>_1080p.mp4
```
Clips: `hook_chat sonnet_stream attention_paper tokenizer next_token iambic alexnet_card` (`src/clips/*.js`; shared helpers in `src/lib.js`). Renderer: canvas page in headless Chromium, frame-stepped (`CHROME=` optional; falls back to the Playwright headless shell or a system Chrome), PNG frames piped to `FFMPEG` (default `ffmpeg`). Sources: PDFs from arxiv.org/pdf/1706.03762 and proceedings.neurips.cc; Shakespeare lines are public domain; the sonnet is original.
