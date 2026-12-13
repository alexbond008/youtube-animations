// One joint of a SCARA arm under PID position control.
// Pure model: the page and the physics check both run exactly this code.
//
// Plant (joint side):  J·θ'' = N·Kt·i − b·θ'
//   J  = 0.05 kg·m²   arm inertia about the shoulder
//   b  = 0.05 N·m·s/rad viscous friction (bearing + gearbox), fc = 0.005 N·m Coulomb friction
//   Kt = 0.05 N·m/A   motor torque constant
//   N  = 48           16:1 planetary gearbox × 3:1 timing belt (7 → 21 tooth-radius pulleys)
//   Imax = 3 A        driver current limit (current-mode H-bridge)
// Sensor: incremental encoder on the joint, 1024 lines × 4 = 4096 counts/rev.
// Controller: PID at 1 kHz, derivative on the measurement (no kick on a setpoint step),
//   derivative filtered (τ = 8 ms), integrator runs only within ±5° of target and is clamped to 1 A.
// Outside the integrator zone the loop is s² + (b/J + N·Kt·Kd/J)·s + N·Kt·Kp/J = s² + 2.92 s + 14.4
// (ωn ≈ 3.8 rad/s, ζ ≈ 0.38): about 25 % overshoot, as a lightly damped lab joint should show.
export const MODEL = {
  J: 0.05, b: 0.05, Kt: 0.05, N: 48, Imax: 3,
  Kp: 0.30, Ki: 0.20, Kd: 0.040,
  Ts: 0.001, counts: 4096, dTau: 0.008, iMaxA: 1, iZone: 5 * Math.PI / 180, fc: 0.005,
};

export function makeLoop(sp = 0, theta = 0) {
  return { t: 0, acc: 0, sp, theta, omega: 0, integ: 0, meas: theta, count: 0, dF: 0, u: 0, e: 0, pTerm: 0, iTerm: 0, dTerm: 0, motorTurns: 0, jointTurns: 0 };
}

const DEG = Math.PI / 180;

// Advance the loop by dt seconds in fixed 1 ms controller ticks. Angles in radians.
export function stepLoop(s, dt, m = MODEL) {
  s.acc += dt;
  const q = (2 * Math.PI) / m.counts;
  while (s.acc >= m.Ts) {
    s.acc -= m.Ts;
    s.t += m.Ts;
    // sensor: the encoder reports whole counts
    const count = Math.round(s.theta / q);
    const meas = count * q;
    const rate = (meas - s.meas) / m.Ts;
    s.meas = meas;
    s.count = count;
    s.dF += (rate - s.dF) * (m.Ts / (m.dTau + m.Ts));
    // controller
    s.e = s.sp - meas;
    // conditional integration: the integrator only runs inside ±5° of the target (no wind-up on a big step)
    if (Math.abs(s.e) < m.iZone) s.integ = Math.max(-m.iMaxA / m.Ki, Math.min(m.iMaxA / m.Ki, s.integ + s.e * m.Ts));
    s.pTerm = m.Kp * s.e;
    s.iTerm = m.Ki * s.integ;
    s.dTerm = -m.Kd * s.dF;
    s.u = Math.max(-m.Imax, Math.min(m.Imax, s.pTerm + s.iTerm + s.dTerm));
    // plant
    // Coulomb friction fc (gearbox), smoothed through zero speed
    const accel = (m.N * m.Kt * s.u - m.b * s.omega - m.fc * Math.tanh(s.omega / 0.02)) / m.J;
    s.omega += accel * m.Ts;
    s.theta += s.omega * m.Ts;
    s.jointTurns += (s.omega * m.Ts) / (2 * Math.PI);
    s.motorTurns += (s.omega * m.N * m.Ts) / (2 * Math.PI);
  }
  return s;
}

// Step-response summary for the README physics check.
export function stepStats(fromDeg, toDeg, seconds = 6, m = MODEL) {
  const s = makeLoop(fromDeg * DEG, fromDeg * DEG);
  s.sp = toDeg * DEG;
  const span = (toDeg - fromDeg) * DEG;
  let peak = -Infinity, peakT = 0, uPeak = 0, wPeak = 0, settle = 0, rise = null;
  const n = Math.round(seconds / m.Ts);
  for (let i = 0; i < n; i++) {
    stepLoop(s, m.Ts, m);
    const x = (s.theta - fromDeg * DEG) / span;
    if (x > peak) { peak = x; peakT = s.t; }
    if (rise === null && x >= 0.9) rise = s.t;
    if (Math.abs(x - 1) > 0.02) settle = s.t;
    uPeak = Math.max(uPeak, Math.abs(s.u));
    wPeak = Math.max(wPeak, Math.abs(s.omega));
  }
  return {
    overshootPct: (peak - 1) * 100, peakT, rise, settle2pct: settle,
    uPeakA: uPeak, jointPeakDegS: wPeak / DEG, motorPeakRpm: (wPeak * m.N * 60) / (2 * Math.PI),
    finalErrDeg: (s.sp - s.meas) / DEG, countDeg: 360 / m.counts,
  };
}
