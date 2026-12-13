// Shot scripts for the two figures: camera and cursor keyframes in base (1920x1080) frame coordinates.
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const lerp = (a, b, f) => {
  if (a === null || b === null) return f < 1 ? a : b;
  if (typeof a === "number") return a + (b - a) * f;
  if (Array.isArray(a)) return a.map((v, i) => v + (b[i] - v) * f);
  return Object.fromEntries(Object.keys(a).map((key) => [key, a[key] + (b[key] - a[key]) * f]));
};
// keys: [t, value] — the value is reached at t, eased from the previous key
function track(keys) {
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1] = keys[i];
      const [t0, v0] = keys[i - 1];
      if (t <= t1) return lerp(v0, v1, ease((t - t0) / (t1 - t0 || 1)));
    }
    return keys[keys.length - 1][1];
  };
}
const WHOLE = { cx: 960, cy: 540, z: 1 };
const P = (a) => [a.x, a.y];
const mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
const cam = (p, z, dx = 0, dy = 0) => ({ cx: p[0] + dx, cy: p[1] + dy, z });
const drift = (t, amp = 5) => [Math.sin(t * 1.3) * amp, Math.cos(t * 0.9) * amp * 0.6];
const OFF = [2010, 1180];

export const SCRIPTS = {
  grid: {
    anchors: {
      gen: '[data-body="gen"]', genPlate: '[data-plate="gen"]', gsu: '[data-body="gsu"]',
      p0: '[data-pylon="0"]', p1: '[data-pylon="1"]', p2: '[data-pylon="2"]', linePlate: '[data-plate="line"]',
      t1: '[data-body="t1"]', t2: '[data-body="t2"]', t3: '[data-body="t3"]', t1Plate: '[data-plate="t1"]', t3Plate: '[data-plate="t3"]',
      pole: '[data-body="pole"]', house: '[data-body="house"]', housePlate: '[data-plate="house"]', polePlate: '[data-plate="pole"]',
    },
    tour(a) {
      const station = mix(mix(P(a.gen), P(a.gsu), 0.4), P(a.genPlate), 0.3);
      const pylons = mix(P(a.p1), P(a.linePlate), 0.3);
      const subs = mix(P(a.t2), P(a.t1Plate), 0.25);
      const home = mix(mix(P(a.house), P(a.pole), 0.35), P(a.housePlate), 0.3);
      const camera = track([
        [0, WHOLE], [5.0, WHOLE],
        [6.8, cam(station, 1.95, 50, -10)], [10.6, cam(station, 1.95, 70, -10)],
        [12.4, cam(pylons, 1.7)], [16.4, cam(pylons, 1.7, 30, 0)],
        [18.2, cam(subs, 1.95)], [22.4, cam(subs, 1.95, 20, 0)],
        [24.2, cam(home, 2.0)], [28.0, cam(home, 2.0, 10, 0)],
        [29.8, WHOLE], [33.5, WHOLE],
        [35.0, { ...WHOLE, z: 1.6 }], [47.0, { ...WHOLE, z: 1.6 }],
        [48.8, WHOLE], [53, WHOLE],
      ]);
      const cursorPath = track([
        [0, OFF], [4.0, OFF],
        [6.2, P(a.gen)], [7.0, P(a.gen)], [10.4, mix(P(a.gsu), P(a.gen), 0.15)],
        [12.2, P(a.p0)], [16.2, P(a.p2)],
        [18.0, P(a.t1)], [19.6, P(a.t1)], [20.8, P(a.t2)], [22.2, P(a.t3)],
        [23.9, P(a.pole)], [25.4, P(a.pole)], [27.6, P(a.house)],
        [30.0, P(a.house)], [33.0, P(a.gen)], [34.0, P(a.gen)], [53, P(a.gen)],
      ]);
      return {
        duration: 53,
        camera,
        cursor: (t) => {
          const p = cursorPath(t);
          if (t < 4 || t > 32.4) return p;
          const d = drift(t, 4);
          return [p[0] + d[0], p[1] + d[1]];
        },
        events: [{ t: 33.4, type: "click" }],
        pinAfter: 33.1,
        follow: (t) => (t > 34.0 && t < 48.8 ? { sel: "[data-token]", w: Math.min(1, (t - 34) / 1.2) * Math.min(1, (48.8 - t) / 1.6) } : null),
        beats: [
          [6.8, 'zoom lands on the power station: generator, "20 kV" plate'],
          [10.4, 'token in the step-up transformer, readout "20 → 400 kV"'],
          [12.4, 'zoom on the pylons, "400 kV" plate and line'],
          [18.2, 'zoom on the substations, plates "400→132 kV", "→33 kV", "→11 kV"'],
          [24.2, 'zoom on pole transformer and house, "230 V"; windows light at ~27 s'],
          [29.8, "back to the whole diorama"],
          [33.4, "click sends power from the station again"],
          [35.0, "1.6× camera follows the power token from station to house"],
          [48.8, "zoom out to the whole figure"],
        ],
      };
    },
    wide() {
      return { duration: 15, camera: () => WHOLE, cursor: () => null, events: [] };
    },
    key() {
      return { duration: 3.6, camera: () => WHOLE, cursor: () => null, events: [], stills: [{ t: 3.4, name: "key_raw.png", dir: "." }] };
    },
    stills(a) {
      const plan = this.tour(a);
      return { ...plan, stills: [[2.5, "grid_01_whole.png"], [8.5, "grid_02_station.png"], [14.5, "grid_03_pylons.png"], [20.5, "grid_04_substations.png"], [27.5, "grid_05_house.png"], [40, "grid_06_follow.png"], [51, "grid_07_whole.png"]].map(([t, name]) => ({ t, name })), duration: 51.2 };
    },
  },
  transformer: {
    anchors: {
      wiper: '[data-part="wiper"]', coilR: "[data-band]", fluxR: '[data-flux="right"]', fluxTop: '[data-flux="top"]',
      tap0: '[data-tap="0"]', tap6: '[data-tap="6"]', readout: "[data-readout]", scopeR: '[data-trace="s-v"]', scopeL: '[data-trace="p-v"]', coilL: '[data-flux="left"]',
    },
    tour(a) {
      const wind = mix(P(a.coilR), P(a.wiper), 0.4);
      const read = mix(P(a.readout), P(a.scopeR), 0.45);
      const prim = mix(P(a.scopeL), P(a.coilL), 0.45);
      const knob = [a.wiper.x + a.wiper.w * 0.15, a.wiper.y + a.wiper.h * 0.25];
      const camera = track([
        [0, WHOLE], [5.0, WHOLE],
        [6.8, cam(wind, 2.0, -40, 10)], [15.4, cam(wind, 2.0, -40, 10)],
        [17.2, cam(read, 2.0)], [25.6, cam(read, 2.0)],
        [27.4, cam(prim, 1.8)], [31.0, cam(prim, 1.8, 10, 0)],
        [32.8, WHOLE], [36.0, WHOLE],
        [37.8, cam(P(a.fluxTop), 1.8, 0, 30)], [42.0, cam(P(a.fluxTop), 1.8, 20, 30)],
        [43.8, WHOLE], [50.5, WHOLE],
      ]);
      // drag: the tour sits on tap 4 (300 turns) at 7.8 s; drag down past tap 0, then up past tap 6
      const sp = (a.tap0.y - a.tap6.y) / 6;
      knob[1] -= 2 * sp; // the anchor was read with the wiper on tap 2; at 7.8 s it sits on tap 4
      const yTap = (i) => knob[1] + (4 - i) * sp;
      const cursorPath = track([
        [0, OFF], [4.0, OFF], [6.2, knob], [7.6, knob],
        [10.2, [knob[0], yTap(-0.25)]], [10.8, [knob[0], yTap(-0.25)]],
        [13.4, [knob[0], yTap(6.25)]], [14.0, [knob[0], yTap(6.25)]],
        [16.8, mix(P(a.scopeR), P(a.readout), 0.1)], [26.0, mix(P(a.scopeR), P(a.readout), 0.1)],
        [28.0, OFF], [50.5, OFF],
      ]);
      return {
        duration: 50.5,
        camera,
        cursor: (t) => {
          const p = cursorPath(t);
          if (t > 27.9) return null;
          if (t < 4 || (t > 7.4 && t < 14.2)) return p;
          const d = drift(t, 3);
          return [p[0] + d[0], p[1] + d[1]];
        },
        events: [{ t: 7.8, type: "down" }, { t: 14.1, type: "up" }, { t: 17.0, type: "click" }, { t: 21.0, type: "click" }],
        beats: [
          [6.8, "zoom lands on the tapped secondary winding, tap strip and flux in the right limb"],
          [7.8, "cursor grabs the wiper; drag down to step-down (Ns 100), then up to step-up (Ns 400)"],
          [17.2, "zoom on the readout and secondary scope: formulas Vs/Vp = Ns/Np, Is/Ip = Np/Ns"],
          [17.0, 'click: switches to STEP-DOWN, "Vs = 115 V", "Is = 2.00 A"'],
          [21.0, 'click: back to STEP-UP, "Vs = 460 V", "Is = 0.50 A"'],
          [27.4, "zoom on the primary side: supply scope and primary winding"],
          [32.8, "whole figure, idle tour"],
          [37.8, "zoom on the top yoke: laminations and the alternating flux"],
          [43.8, "zoom out to the whole figure"],
        ],
      };
    },
    wide() {
      return { duration: 15, camera: () => WHOLE, cursor: () => null, events: [] };
    },
    key() {
      return { duration: 5.2, camera: () => WHOLE, cursor: () => null, events: [], stills: [{ t: 5.0, name: "key_raw.png", dir: "." }] };
    },
    stills(a) {
      const plan = this.tour(a);
      return { ...plan, stills: [[2.5, "transformer_01_whole.png"], [10.6, "transformer_02_stepdown_drag.png"], [13.8, "transformer_03_stepup_drag.png"], [19.6, "transformer_04_readout_stepdown.png"], [23.8, "transformer_05_readout_stepup.png"], [30.0, "transformer_06_primary.png"], [40.5, "transformer_07_yoke.png"]].map(([t, name]) => ({ t, name })), duration: 41 };
    },
  },
};
