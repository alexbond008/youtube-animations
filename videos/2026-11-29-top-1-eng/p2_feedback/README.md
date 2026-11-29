# p2_feedback — v1 app card → user feedback loop → v4, then payment link → "Payment received" → Real

Two concept animations for "How to Become a Top 1% Engineer in the AI Era", point 2 ("build something real"). They use the AI layer: #0E0E10 background with a dotted grid, #16161A cards (radius 16), accent #D97757, Inter and JetBrains Mono. Both are 1920x1080 at 29.97 fps (30000/1001), H.264 CRF 14, yuv420p, bt709, with no audio. Each holds its last frame for 1 s. The camera is static and all motion comes from the elements. The UI is generic and fictional ("My App", a generic checkout, no brands).

They play back to back. The first frame of `payment_real` matches the last frame of `feedback_loop` (PSNR 50.8 dB, which is codec noise). Clip time 0 is the first spoken word.

| File | Length | Spoken over it |
|---|---|---|
| `feedback_loop_1080p.mp4` | 15.2 s + 1 s hold (16.22 s, 486 frames) | "And give it to someone… and you improve it. And then you get to a point that guess what…" |
| `payment_real_1080p.mp4` | 9.3 s + 1 s hold (10.31 s, 309 frames) | "Maybe you can put a payment link on it… All of a sudden you've made something real." |

## Key moments: feedback_loop

| Time (s) | Word | What happens |
|---|---|---|
| 0.0 | | The "My App" card is centred, with a v1 badge and a crooked grey UI with empty dashed slots. |
| 0.2–0.6 | | The card glides left. The "A user" avatar (blue) pops in at 0.55–0.9. |
| 0.6–1.0 | "someone" 1.0 | A mini v1 copy of the card slides along an arc and lands at the user at 1.0. |
| 1.6–4.1 | | Tap ripples on the mini card while the user tries it, and the avatar bobs. |
| 4.12–4.42 | "feedback" 4.42 | A speech bubble pops above the user with bouncing typing dots. |
| 5.46–6.06 | "it's bad" 6.06 | "honestly… it's bad" types in (orange caret) and a red ✗ badge lands at 6.06. |
| 6.55–6.95 | | A "Quality 18%" meter (red) fades in above the card. |
| 8.44–8.74 | "best thing you can get" 8.74 | The bubble turns orange and glows, and the ✗ becomes an orange gift icon (feedback = gift). |
| 9.4–9.7 | "when you have feedback" 9.70 | Loop arcs draw in: a grey arc from card to user and an orange arc from user to card, labelled "feedback". |
| 9.8–10.4 | "improve your product" 10.4 | The bubble collapses into a pellet that rides the orange arc into the card. At 10.4 the card bumps, the UI starts straightening and quality goes 18 → 38%. |
| 11.5 | "improve it" | The pellet lands, the card bumps and the badge goes **v2**. The UI aligns and the first tile fills in. Quality 58%, amber. |
| 12.2 | "improve it" | The badge goes **v3**. The button turns orange and all three tiles fill in. Quality 78%. |
| 13.2 | "improve it" | The badge goes **v4**. The tile icons get colour and ticks. Quality 95%, green. |
| 13.7–14.35 | | The user's new green bubble "honestly… love it" pops, and a green ✓ draws itself (lands at 14.35). |
| 14.35–15.2 | "guess what…" | Green halo on the user, flowing arc dashes, bob. Hold from 15.2. |

## Key moments: payment_real

| Time (s) | Word | What happens |
|---|---|---|
| 0.0 | | Identical to feedback_loop's last frame. |
| 0.05–0.5 | | The user, bubble, arcs and quality meter fade out. The v4 card stays put. |
| 0.75–1.05 | "payment link" 1.08 | A "Payment link" chip (link icon) rises and snaps onto the card's bottom edge with a ring flash. It breathes until 2.6. |
| 2.3–2.6 | "real test" 2.60 | A dashed grey frame surrounds the card and chip with marching dashes, plus a mono "real test?" tag. |
| 4.11–4.56 | "payment link" 4.56 | A dotted link line runs from the chip, and a generic "Checkout" panel opens on the right (My App · Pro, £9.00, "Pay £9"). |
| 4.7–5.3, 5.42 | "someone pays" 5.52 | A cursor glides to "Pay £9" and clicks at 5.42 (button press and ripple). |
| 5.55–6.6 | | A spinner shows on the button. At 6.6–6.85 it turns green: "✓ Paid". The cursor drifts off. |
| 6.73–7.0 | "Boom" 7.00 | A "Payment received · Pro plan · just now · £9.00" notification drops in at the top right, with an orange and amber ray burst and a glow flash peaking at 7.0. |
| 8.35–8.6 | "something real" 8.9 | The frame turns solid orange and glows, and the tag flips to a solid "✓ Real" badge. |
| 8.6 / 8.85 / 9.05 | | A "Revenue" counter appears at the top right of the frame and counts £9 → £18 → £27, with "+£9" floaters. Hold from 9.3. |

## Re-render
```bash
cd assets/p2_feedback/src
npm install                      # playwright-core 1.56.1
export CHROME="$HOME/Library/Caches/ms-playwright/chromium-1223/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"
# FFMPEG optional (defaults to /opt/homebrew/bin/ffmpeg if present, else ffmpeg)
nice -n 10 node render.mjs --scene loop --out ../feedback_loop_1080p.mp4
nice -n 10 node render.mjs --scene pay  --out ../payment_real_1080p.mp4
node render.mjs --scene loop --stills 1.0,6.06,15.2 --stilldir ../qa --prefix loop   # QA stills
```
Beat times are in `TL` (loop) and `TP` (pay) in `src/scene.html`. The pay scene renders the loop scene's end state (`r1(TL.end + t)`), so the seam stays matched if you change TL. Each render takes about 1 min. The QA stills in `qa/` are named `<scene>_<seconds>.png`.
