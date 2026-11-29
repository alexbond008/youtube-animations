# p1_judgment — AI output gets judged and rejected, and yes-spamming drains thinking and learning

These are concept b-roll clips for "How to Become a Top 1% Engineer in the AI Era", point 1 ("your learning rate is your edge").
- They use the AI layer: a #0E0E10 background with a dotted grid, #16161A cards at radius 16, accent #D97757, and Inter / JetBrains Mono.
- Format: 1920x1080 at 30000/1001 fps, H.264 CRF 14, yuv420p, bt709, no audio.
- The camera is static. All motion comes from the elements, and each clip holds its last frame for 1 s.
- Every label is generic. The terminal is a generic window titled "claude — terminal", per house convention.

**Clip time 0 = the first spoken word.** Place each clip so that 0.00 sits on that word.

| File | Length | Spoken over it |
|---|---|---|
| `reject_feedback_1080p.mp4` | 11.75 s + 1 s hold (12.75 s, 382 fr) | "But there's more to it. You get an output… nah, this doesn't look good." |
| `yes_spam_1080p.mp4` | 6.6 s + 1 s hold (7.61 s, 228 fr) | "If you're clicking yes yes yes yes on Claude… not going to make it far." |

## Key moments: reject_feedback

| t (s) | Word | What happens |
|---|---|---|
| 0.08–1.25 | "But there's more to it" | The prompt "Build me my own personal finance book." types in at mid-frame. |
| 1.32 | | The "thinking" dots appear. |
| 1.90–2.22 | | The prompt slides up to the top. |
| **2.20–2.54** | **"output" 2.27** | The output card "Your personal finance book" pops in. |
| 2.36–3.37 | | Six chapter rows stream in. |
| **3.80 / 4.15 / 4.50** | "not going to be the best" | One amber sweep and one flag each, on rows 01 "generic", 03 "outdated" (Stock tips from 1972) and 06 "too long". After that the flags breathe gently. |
| 7.50 | | The magnifier slides in. |
| **7.79** | **"judgment"** | The magnifier lands on row 01. |
| 7.79–9.46 | "looking at the output" 9.11 | The magnifier scans row by row. Each row under the lens highlights, and each flag pulses as the lens passes. |
| **9.73–9.85** | **"nah" 9.85** | The red ✗ REJECTED stamp slams in and hits at 9.85. A rectangular shock ring follows, the card dims and its border turns red. |
| 9.92 | | The feedback box fades in under the card. |
| 10.00–11.56 | "this doesn't look good" | "Too generic. Only chapters 8 and 20, with 2027 examples." types at 36 chars/s. |
| 11.75 | | End. The hold frame has the full feedback line and the cursor on. |

Note: the brief asked for about 11.3 s. Typing that line at house speed (28–35 chars/s) needs about 1.6 s, so typing ends at 11.56 and the clip at 11.75. If the cut has to leave at 11.3, the line is readable up to "…with 2027" by then.

## Key moments: yes_spam

| t (s) | Word | What happens |
|---|---|---|
| 0.00 | "If you're clicking" | Already on screen: the terminal with an "Edit src/budget.ts … Apply this change? ❯ Yes  No" prompt, the Thinking and Learning meters at 100% (a sheen runs across them), and Progress at 0%. |
| **0.50 / 0.78 / 1.00 / 1.30** | **"yes" ×4** | On each "yes", Yes flashes orange and the ⏎ keycap depresses, both peaking on the word. The prompt then collapses to "✓ Edited …" and the next prompt scrolls in. The scroll gets faster each time (0.18 → 0.10 s). |
| 1.30–2.46 | "on Claude" | The next prompt waits. Its Yes pulses, the cursor blinks and the keycap breathes. |
| **2.46–2.76** | **"hitting enter" 2.54** | The orange "auto-approved" counter pops in showing 4. |
| 2.60–3.36 | | 19 more auto-approvals fire, accelerating. The log streams and the counter spins 4 → 23. |
| **3.26–4.06** | **"not thinking"** | Thinking drains from 100% to 0%, blue turning to soft red. |
| **4.14–4.94** | **"not learning"** | Learning drains from 100% to 0%, green turning to soft red. |
| 4.92–6.22 | "not going to make it" | Progress crawls to 31% and decelerates. |
| **6.24–6.54** | **"far" 6.30** | The fill greys and the red "Stalled" pill pops in. The leading edge flickers until 6.6. |
| 6.6 | | End, then the hold. |

## Re-render
```bash
cd assets/p1_judgment/src
npm install                                   # playwright-core (see package.json)
export CHROME=<Chrome for Testing / headless shell executable>  # e.g. ~/Library/Caches/ms-playwright/chromium-1223/...
export FFMPEG=ffmpeg                          # optional
nice -n 10 node render.mjs --scene reject --out ../reject_feedback_1080p.mp4
nice -n 10 node render.mjs --scene yes    --out ../yes_spam_1080p.mp4
node render.mjs --scene yes --stills 0.5,3.0 --stilldir ../qa   # QA stills
```
- Beat times live in the `T` object of `sceneReject()` and `sceneYes()` in `src/scene.html`.
- Each render takes under 30 s.
- QA stills are in `qa/` (`reject_frame_01–06`, `yes_frame_01–06`, taken from the final MP4s).
