# apps_ai: applications void, AI-to-AI hiring, face to face

Concept animations for "How to Get an Engineering Job With No Experience". They use the AI layer: #0E0E10 background with a dotted grid, #16161A cards, accent #D97757, and Inter / JetBrains Mono. Every clip is 1920x1080 at 29.97 fps, H.264 CRF 14, bt709, with no audio. Each one holds its last frame for 1 s. The camera is static, and all motion comes from the elements. All labels are generic, with no brands and no real people.

| File | Length | Spoken over it |
|---|---|---|
| `apps_void_1080p.mp4` | 13.0 s + 1 s hold (14.01 s) | "So we're all sending applications… nobody's answering you… in front of people's faces" |
| `apps_void_short_1080p.mp4` | 5.0 s + 1 s hold (6.01 s) | Hook: "Are you sending applications… You're not alone." |
| `ai_vs_ai_1080p.mp4` | 7.0 s + 1 s hold (8.01 s) | "It's like an AI speaking to AIs and the humans are not even interacting…" |
| `face_to_face_1080p.mp4` | 5.0 s + 1 s hold (6.01 s) | "…the best thing you can do is meet people face to face" |

## Key moments (seconds from clip start)

**apps_void**
- 0.0: the "Your CV" card pops in. The six tiles stagger in from 0.3 s and the counters from 0.8 s.
- 1.5–7.5: 47 envelopes fly from the CV to the tiles, speeding up as they go. "Applications sent" climbs 0 → 47 and each tile shows its own "N sent".
- 5.0 / 5.7 / 6.8: in turn, the Job board, Job site and DMs tiles flash orange, landing on "LinkedIn / Indeed / DMs".
- 8.0 (and again at 8.5): the "Replies 0" counter turns orange and pulses with an expanding ring. At 8.2 each tile's status flips to "No reply".
- 9.0–10.3: the tiles desaturate, blur and sink into a grey fog with a vignette, and grey envelopes drift away.
- 10.3–13.0: grey envelopes keep drifting and the Replies counter keeps a soft pulse, so nothing sits static.

**apps_void_short**: the CV and tiles are on screen from frame 0. Sends run 0.35–3.0 (47 by 3.0). The Replies pulse fires at 3.6 and 4.0, "No reply" appears at 3.75, and the void runs 4.0–5.0.

**ai_vs_ai**
- 0.2 / 0.75 / 1.3: the robot chips pop in, labelled "AI writes the CV", "AI screens the CV" and "AI interviewer". The second chip lands at about 1.1 s, on "AIs".
- From 1.15: message bubbles start passing between the chips.
- 1.95: the grey "Candidate" and "Recruiter" avatars fade in at the far ends.
- 2.2–2.6: a dashed arc grows from both humans and stops with a gap at the top. It never connects.
- 2.6–7.0: bubble traffic keeps looping, the robots blink, the chips bob gently and the arc ends breathe. The humans stay grey throughout.

**face_to_face** (its first frame matches the end state of ai_vs_ai)
- 0.0–1.0: the chips drop away and fade, and the dashed arc fades out.
- 0.35–1.65: the humans glide to the centre, grow, and take on colour (Candidate blue, Recruiter green).
- 1.55–2.0: an orange link grows from both sides and meets in the middle at 2.0, with a glow flash.
- 2.3: the "In person" pill fades in. Until 5.0, pulses travel along the link, the warm glow breathes and the avatars bob.

## Re-render
```bash
cd assets/apps_ai/src
npm install                       # playwright-core (package.json)
export CHROME=<path to chromium or chrome-headless-shell>   # e.g. from `npx playwright install chromium-headless-shell`
export FFMPEG=ffmpeg              # optional
nice -n 10 node render.mjs --scene void       --out ../apps_void_1080p.mp4
nice -n 10 node render.mjs --scene void_short --out ../apps_void_short_1080p.mp4
nice -n 10 node render.mjs --scene ai         --out ../ai_vs_ai_1080p.mp4
nice -n 10 node render.mjs --scene f2f        --out ../face_to_face_1080p.mp4
node render.mjs --scene ai --stills 1.1,2.6,5.0 --stilldir ../qa   # QA stills
```
Beat times live in the `T` object inside each scene function in `src/scene.html` (`sceneVoid`, `sceneAI`, `sceneF2F`). Each render takes under 1 min. QA stills are in `qa/`.
