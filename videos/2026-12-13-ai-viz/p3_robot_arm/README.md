# p3_robot_arm — a SCARA arm joint and its PID loop, built as one bench rig that runs in sync

Real Anatomy run (skill at `~/.claude/skills/anatomy`, SKILL.md workflow followed) on Aleks's prompt, verbatim:

> "I'm a control engineering student building a robotic arm. Show me the arm and its control loop visually, so I can see how the controller, the motors and the feedback work together as it moves. Can you create the diagram so that we can see the robotic arm and the control loop operating visually in sync."

- **Run start:** Sat 12 Dec 2026 15:02:52 GMT (`date` before loading the skill)
- **Working page in the browser:** 15:12 (first capture), ~10 min in
- **Figure finished (lines check at 0, both themes built):** ~15:25
- **Run end (videos encoded, README written):** Sat 12 Dec 2026 15:43 GMT (≈ 40 min total)
- **Size:** named a **Figure** (one mechanism) at the start; the parts count landed at the Hero end: **109 static solids + ~10 live solids (arm, caps, quill, gripper) ≈ 119 solids**, ~780 checked line ends.

## What the figure shows
One bench plate, the loop laid out as real lab hardware, left to right, and the feedback cable running back along the front edge, so the loop is literally a loop on the bench:

1. **Setpoint console** — a knurled knob over a −90…+90° scale; its lit pointer is the target joint angle (same angle convention as the arm, so knob and arm point the same way).
2. **Comparator board** — op-amp difference board, `+` input from the knob, `−` input from the encoder cable; a centre-zero panel meter shows the **error** (±30° full scale).
3. **PID controller board** — microcontroller (1 kHz loop), three trim pots (Kp, Ki, Kd), and three slider tracks whose lit dots show the live **P, I and D terms** (±0.3 A full scale).
4. **Motor driver** — H-bridge with heatsink and four MOSFETs, a centre-zero 10-LED bar showing the commanded current (±0.5 A full scale), 24 V from a **bench PSU** with an E-stop.
5. **Geared motor → 3:1 timing belt → shoulder joint** — the motor pulley turns 3× the joint (its key mark spins), belt teeth travel at rim speed.
6. **Encoder** — a code wheel on the joint (128 marks drawn; the modelled wheel is 1024 lines read ×4 = 4096 counts/rev) through a fixed optical read head whose LED flickers on every count; its cable (lit pulses) is the **negative feedback** back to the comparator.
7. **SCARA arm** (lit) — link 1 is the controlled shoulder joint, link 2 is held by its elbow brake; a joint-angle scale on the bench under the gripper's path carries a lit **setpoint marker**, so overshoot past the marker is visible.
8. **Oscilloscope** — live CH1 measured angle (green) and CH2 setpoint (dashed), 10 s window, ±90° full scale: the step response a supervisor wants to see.

Readout (card, bottom right), live: `setpoint · angle (encoder, quantised) · error · drive current`.
Interaction: drag the knob, click where the arm should point, or arrow keys (±5°); idle tour steps the setpoint every 5 s. Files: `run/build.mjs` (geometry), `run/live.js` (motion), `run/model.mjs` (the one model everything reads), pages `run/robot-arm-loop.html` (dark, recorded) and `run/robot-arm-loop-light.html`.

## Physics check
Model (`run/model.mjs`, pure, used by both the page and this check): `J·θ'' = N·Kt·i − b·θ' − fc·sgn(θ')` with J = 0.05 kg·m², b = 0.05 N·m·s/rad, fc = 0.005 N·m, Kt = 0.05 N·m/A, N = 48 (16:1 gearbox × 3:1 belt), driver current limit 3 A. PID at 1 kHz on the quantised encoder angle (4096 counts/rev = 0.088°), Kp 0.30 A/rad, Ki 0.20 A/(rad·s), Kd 0.040 A·s/rad, derivative on the measurement (filtered, τ 8 ms) so a setpoint step gives no derivative kick, integrator only inside ±5° of target (anti-windup).

Step responses computed from the same code (`stepStats`):

| step | overshoot | peak at | 2 % settle | peak current | peak motor speed | final error |
|---|---|---|---|---|---|---|
| 0 → +55° | 25.8 % | 0.89 s | 3.0 s | 0.29 A | 1020 rpm | −0.02° |
| +55 → −35° | 26.1 % | 0.89 s | 2.8 s | 0.47 A | 1675 rpm | −0.02° |
| −35 → +20° | 25.8 % | 0.89 s | 3.0 s | 0.29 A | 1020 rpm | −0.04° |

What is right: the arm really is a lightly damped second-order joint (outside the integrator zone s² + 2.92 s + 14.4: ωn ≈ 3.8 rad/s, ζ ≈ 0.38, so ~25 % overshoot), the overshoot, settling, error-to-zero and the scope trace all come from that one simulation; the error is computed from the *quantised* encoder angle (so the readout settles to within one count); the motor/belt/encoder speeds are all kinematically tied to the joint (motor 48×, motor pulley 3×, encoder 1×); a SCARA shoulder axis is vertical, so ignoring gravity is correct for this joint; the loop sign is negative feedback (error = setpoint − measured).

Simplifications / not modelled: only the shoulder is controlled (elbow held); the comparator is drawn as its own analog board for clarity — in a real build with a quadrature encoder the subtraction happens in firmware on the MCU; motor electrical dynamics and motor rotor inertia are lumped into the current-source driver and J; the code wheel shows 128 marks, not 1024; wire pulses move at a fixed speed (their brightness follows the signal each wire carries); peak current (≤0.5 A) never reaches the 3 A limit, so saturation never shows.

## Deliverables (all 1920×1080, 29.97 fps, H.264 crf 14, bt709, no audio, last frame held 1 s)
- `p3_robot_arm_tour_1080p.mp4` — 57.0 s (56 s of live motion + 1 s hold), 4 zooms 1.5–2.1×, 6 setpoint changes (2 knob drags, 4 clicks) plus the idle step
- `p3_robot_arm_wide_1080p.mp4` — 16.0 s (15 s + hold), whole figure, idle steps (+25°, −30°, +10°), no cursor/zoom
- `p3_robot_arm_build_1080p.mp4` — 7.4 s: the figure assembled stage by stage in its painter's/build order (plate → protractor → PSU → scope → console → comparator → PID board → driver → motor + belt → base + joint pulley → encoder → arm → wires → live marks), 0.4 s per stage, ending on the finished key frame. The stages come from `node run/build.mjs --steps` (same geometry, each part wrapped in its stage) and `node rec/record.mjs assembly`; stills in `run/progress/assembly/`, progress time-lapse
- `p3_robot_arm_key.png` — best full-frame still
- `qa/` — tour stills
- `run/progress/NN.png` — real progress shots during the run (01–02 are the 15:15 card captures from Anatomy's `capture.mjs`, letterboxed to 1080p; 03–06 are recorder stills from 15:18–15:25)
- `rec/record.mjs` — the deterministic recorder (Playwright, `__anat.manual()` + `advance(1/29.97)` per frame, CSS camera on a wrapper, DOM cursor + click ripple). Modes: `tour [--qa]`, `wide`, `key <png>`, `still <png> [sec]`, `assembly`.

## Checks run
- Anatomy `scripts/capture.mjs` desktop + 4× close-ups (read): console clean, readout live, no sideways scroll.
- Anatomy `scripts/lines.mjs`: **0 floating line ends** on the final dark and light pages (0 of 773 ends on 105 lines each; earlier passes also at rest at +30° and −45° and while moving). The audit (`A.settle`/`auditOrExit`) does not apply: no pipes, tubes or lathe parts; all rotation is about vertical axes and painter's order is by hand.
- Tour: no frozen stretch (ffmpeg freezedetect 1 s: none); all mp4s 1920×1080, 30000/1001, yuv420p tv-range, bt709 primaries/transfer/matrix, no audio.

## Tour beats (`p3_robot_arm_tour_1080p.mp4`)
Camera: CSS zoom on the page wrapper, eased (smoothstep) between holds; cursor and click ripple are DOM overlays. Every setpoint change below is a real input to the running simulation.

| time | beat |
|---|---|
| 0.0–4.2 | wide, idle; at 0.5 the idle tour steps the setpoint 0 → +20°, arm overshoots and settles |
| 4.2–6.4 | ease in to **1.5×** on the arm + readout |
| 7.0 | **click on the bench: setpoint −35°**; arm swings, overshoots to ≈ −49° (error +14° on the readout), settles by ~10 s (error ≤ 0.4°) |
| 6.4–12.6 | hold on arm + protractor + readout (≈6 s, motion alive) |
| 12.6–14.4 | glide to the rig |
| 14.4–21.6 | hold **1.95×** on knob / comparator meter / PID slots / driver LEDs / scope |
| 15.2–16.0 | **knob drag −35° → +25°**: meter swings full, P/I/D dots and LED bar jump, scope shows the step; error returns to ≈ 0 by ~20 s |
| 21.6–23.4 | glide to the robot base |
| 23.4–29.6 | hold **2.1×** on encoder wheel, read head, belt, motor, arm |
| 24.0 | **click: setpoint −10°**; encoder marks stream past the read head, belt teeth run |
| 29.6–31.3 | glide to the scope |
| 31.3–37.0 | hold **2.0×** on scope + knob + meter |
| 32.0–32.7 | **knob drag −10° → +30°**; trace draws the overshoot live |
| 37.0–39.0 | ease back out to **1×** — whole figure, arm and loop in sync |
| 41.5 | click: setpoint −30° (wide) |
| 48.5 | click: setpoint +10° (wide) |
| 53.0 | cursor leaves; figure keeps settling |
| 56.0–57.0 | last frame held 1 s |

QA stills in `qa/` (taken from the final mp4): 2.0 wide · 7.9 overshoot past −35° · 10.5 settled · 16.8 knob just dragged · 19.5 rig settled · 25.0 base zoom mid-swing · 28.5 base settled · 33.6 scope after drag · 36.5 scope settled · 44.0 / 50.0 wide.
