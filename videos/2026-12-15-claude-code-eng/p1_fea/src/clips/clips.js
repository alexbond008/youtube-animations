// Clip scenes for p1_fea. One page, ?scene=part|resonance|fem|run|hero[&notext=1].
// Every scene is a pure function of time: window.__frame(tSeconds); window.__dur = motion length (s).
import { THREE, RES, C, DATA, makeStage, makeCad, makeFe, makeFixedRings, makeShadow, fatLines, ease, clamp01, prog, fmtHz, fmtInt } from '../lib/viz.js';
import LOG from '../../run/run.log';

const Q = new URLSearchParams(location.search), SCENE = Q.get('scene') || 'part', NOTEXT = Q.get('notext') === '1';
const rad = (d) => d * Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t;
const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const n = d.firstChild; document.body.appendChild(n); return n; };
const pop = (n, p, s0 = 0.92) => { n.style.opacity = p; n.style.transform = `scale(${s0 + (1 - s0) * p})`; };
const F = RES.frequencies_hz;
const fileIcon = `<svg width="34" height="40" viewBox="0 0 34 40"><path d="M4 2h17l9 9v25a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="none" stroke="${C.accent}" stroke-width="2.6" stroke-linejoin="round"/><path d="M21 2v9h9" fill="none" stroke="${C.accent}" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
function gl(opts) { el(`<div id="glow"></div>`); const c = document.createElement('canvas'); c.id = 'gl'; document.body.appendChild(c); return makeStage(c, { w: 1920, h: 1080, pixelRatio: window.devicePixelRatio, ...opts }); }
const glow = (x, y, r = 620) => { document.getElementById('glow').style.background = `radial-gradient(circle ${r}px at ${x}px ${y}px,rgba(58,60,74,.55),rgba(14,14,16,0) 70%)`; };
const ghostSegs = () => { const s = []; for (const e of DATA.cad.edges) for (let i = 0; i + 5 < e.length; i += 3) s.push(e[i], e[i + 1], e[i + 2], e[i + 3], e[i + 4], e[i + 5]); return s; };

const scenes = {
  // ---- 1. the part: real STEP geometry, slow turn
  part() {
    const st = gl({ fov: 24 }); glow(960, 540, 700);
    const cad = makeCad(st); makeShadow(st, { opacity: 0.6, r: 70 });
    const chip = el(`<div class="abs chipfile mono" style="left:120px;bottom:104px;transform-origin:0 100%">${fileIcon}bracket.step</div>`);
    const cv = document.getElementById('gl');
    return { dur: 6.5, frame(t) {
      st.setCam(214, 21, 228, [0, -7, 0]);
      st.pivot.rotation.y = rad(-34 + 13 * t);
      const p = prog(t, 0, 0.36); cv.style.opacity = p; st.pivot.scale.setScalar(0.94 + 0.06 * p);
      pop(chip, prog(t, 0.45, 0.8));
      st.render();
    } };
  },

  // ---- 6. hero: mode 1 full frame, frequency in big type
  hero() {
    const st = gl({ fov: 24 }); glow(NOTEXT ? 960 : 1250, 530, 700);
    const fe = makeFe(st); makeShadow(st, { opacity: 0.55, r: 70 }); makeFixedRings(st);
    const ghost = fatLines(st, ghostSegs(), { color: '#ffffff', width: 1.6, opacity: 0.2 }); st.part.add(ghost);
    st.camera.setViewOffset(1920, 1080, NOTEXT ? 0 : -300, 0, 1920, 1080);
    const txt = NOTEXT ? null : el(`<div class="abs" style="left:128px;top:330px;transform-origin:0 50%;text-shadow:0 4px 24px rgba(0,0,0,.45)">
      <div style="font-size:50px;font-weight:700;color:${C.sub}">Mode 1</div>
      <div style="font-size:218px;font-weight:800;line-height:1.02;letter-spacing:-.03em">${fmtHz(F[0])}<span style="font-size:112px;color:${C.accent};margin-left:18px;letter-spacing:0">Hz</span></div>
      <div style="font-size:40px;font-weight:600;color:${C.sub};margin-top:6px">first natural frequency</div></div>`);
    const cv = document.getElementById('gl');
    return { dur: 7, frame(t) {
      st.setCam(222, 20, 238, [0, -4, 0]);
      const p = prog(t, 0, 0.36); cv.style.opacity = p;
      fe.setAmp(8.5 * prog(t, 0.1, 0.9, 'io') * Math.sin(2 * Math.PI * (t - 0.1) / 1.25));
      if (txt) pop(txt, prog(t, 0.3, 0.66));
      st.render();
    } };
  },

  // ---- 3. FEM setup: part, then Mesh / Material / Fixed faces / Solver
  fem() {
    const st = gl({ fov: 24 }); glow(590, 540, 640);
    st.camera.setViewOffset(1920, 1080, 370, 0, 1920, 1080);
    const clay = new THREE.Color('#8d939e'), steel = new THREE.Color('#c6cbd3');
    const cad = makeCad(st, { color: '#8d939e', metalness: 0, roughness: 0.78 });
    makeShadow(st, { opacity: 0.6, r: 70 });
    const fe = makeFe(st, { wireColor: '#101014', wireOpacity: 0.62 }); fe.mesh.visible = false; fe.setAmp(0);
    const rings = makeFixedRings(st);
    const BEATS = [4.0, 5.6, 7.2, 8.8], DONE = 12.2;
    const ic = { mesh: `<svg width="38" height="38" viewBox="0 0 38 38" fill="none" stroke="${C.blue}" stroke-width="2.6" stroke-linejoin="round"><path d="M4 31L19 5l15 26zM11.5 18h15L19 31z"/></svg>`,
      mat: `<svg width="38" height="38" viewBox="0 0 38 38" fill="none" stroke="#c6cbd3" stroke-width="2.6" stroke-linejoin="round"><path d="M19 4l13 7.5v15L19 34 6 26.5v-15zM6 11.5L19 19l13-7.5M19 19v15"/></svg>`,
      fix: `<svg width="38" height="38" viewBox="0 0 38 38" fill="none" stroke="${C.accent}" stroke-width="2.8" stroke-linecap="round"><rect x="8" y="17" width="22" height="16" rx="3.5"/><path d="M12.5 17v-5a6.5 6.5 0 0 1 13 0v5"/></svg>`,
      solve: `<svg width="38" height="38" viewBox="0 0 38 38" fill="none" stroke="${C.green}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19h6l4-11 6 22 5-15 3 4h8"/></svg>` };
    const panel = el(`<div class="abs card" style="left:1122px;top:176px;width:690px;transform-origin:50% 40%">
      <div style="padding:22px 36px 18px;font-size:26px;font-weight:600;color:${C.sub};border-bottom:1px solid #232329;display:flex;justify-content:space-between"><span>FEM setup</span><span class="mono" style="color:#71717A">FreeCAD</span></div>
      <div class="row"><div class="ic">${ic.mesh}</div><div><div class="tt">Mesh</div><div class="ss">${fmtInt(RES.mesh.nodes)} nodes · ${fmtInt(RES.mesh.elements)} tets</div></div></div>
      <div class="row"><div class="ic">${ic.mat}</div><div><div class="tt">Material: steel</div><div class="ss">E 210 GPa · ρ 7850 kg/m³</div></div></div>
      <div class="row"><div class="ic">${ic.fix}</div><div><div class="tt">Fixed faces</div><div class="ss">4 base bolt holes</div></div></div>
      <div class="row"><div class="ic">${ic.solve}</div><div style="flex:1"><div class="tt">Solver: CalculiX</div><div class="ss" id="sline">frequency analysis</div>
        <div style="height:14px;border-radius:7px;background:#232329;margin-top:16px;overflow:hidden"><div id="pbar" style="height:100%;width:0;border-radius:7px;background:${C.green}"></div></div></div></div></div>`);
    const rows = [...panel.querySelectorAll('.row')], pbar = panel.querySelector('#pbar'), sline = panel.querySelector('#sline');
    const chip = el(`<div class="abs chipfile mono" style="left:120px;bottom:104px;transform-origin:0 100%">${fileIcon}bracket.step</div>`);
    const steps = [[0, 'frequency analysis'], [0.22, 'factoring the equations'], [0.48, 'calculating eigenmodes'], [0.62, 'eigenmode 1'], [0.68, 'eigenmode 2'], [0.74, 'eigenmode 3'], [0.8, 'eigenmode 4'], [0.86, 'eigenmode 5'], [0.92, 'eigenmode 6'], [1, 'job finished · 6 modes']];
    const cv = document.getElementById('gl');
    return { dur: 13, frame(t) {
      st.setCam(222, 23, 266, [0, -9, 0]);
      st.pivot.rotation.y = rad(-9 + 13 * Math.sin(2 * Math.PI * (t - 0.6) / 10.5));
      const p0 = prog(t, 0, 0.36); cv.style.opacity = p0; st.pivot.scale.setScalar(0.94 + 0.06 * p0);
      pop(chip, prog(t, 0.45, 0.8));
      panel.style.opacity = prog(t, 3.5, 3.9); panel.style.transform = `translateY(${(1 - prog(t, 3.5, 3.9)) * 24}px)`;
      rows.forEach((r, i) => pop(r, prog(t, BEATS[i], BEATS[i] + 0.36), 0.9));
      // mesh: the real gmsh surface wires grow from the base up
      fe.wire.visible = t >= BEATS[0]; fe.setWireFraction(prog(t, BEATS[0], BEATS[0] + 1.25, 'io'));
      // material: clay -> steel
      const m = prog(t, BEATS[1], BEATS[1] + 0.8, 'io');
      cad.mat.color.copy(clay).lerp(steel, m); cad.mat.metalness = 0.92 * m; cad.mat.roughness = lerp(0.78, 0.34, m); cad.mat.envMapIntensity = 1 + 0.9 * Math.sin(Math.PI * m);
      // fixed faces: bolt-hole walls + rings in accent, then a slow pulse
      const f = prog(t, BEATS[2], BEATS[2] + 0.4), pulse = t > BEATS[2] ? 0.5 + 0.5 * Math.sin(2 * Math.PI * (t - BEATS[2]) / 1.3 - Math.PI / 2) : 0;
      cad.fixedMat.opacity = f * (0.7 + 0.3 * pulse); rings.mat.opacity = f * (0.62 + 0.38 * pulse);
      rings.group.children.forEach((r) => r.scale.setScalar(f * (1 + 0.16 * pulse) + (1 - f) * 2.2));
      rings.group.visible = t >= BEATS[2];
      // solver progress
      const s = clamp01((t - BEATS[3] - 0.3) / (DONE - BEATS[3] - 0.3));
      pbar.style.width = (s * 100).toFixed(2) + '%';
      let lab = 'frequency analysis'; if (t > BEATS[3] + 0.3) for (const [a, l] of steps) if (s >= a) lab = l;
      sline.textContent = lab; sline.style.color = s >= 1 ? C.green : C.sub;
      st.render();
    } };
  },

  // ---- 2. resonance: bridge deck, then the bracket; driving frequency slides onto the natural frequency
  resonance() {
    const st = gl({ fov: 24 }); el; glow(600, 560, 600);
    st.camera.setViewOffset(1920, 1080, 360, -70, 1920, 1080);
    const fe = makeFe(st); makeShadow(st, { opacity: 0.55, r: 70 }); makeFixedRings(st);
    st.part.add(fatLines(st, ghostSegs(), { color: '#ffffff', width: 1.6, opacity: 0.2 }));
    const cv = document.getElementById('gl');
    // response curve, single degree of freedom: |H| = 1 / sqrt((1 - r^2)^2 + (2 zeta r)^2)
    const Z = 0.085, H = (r) => 1 / Math.sqrt((1 - r * r) ** 2 + (2 * Z * r) ** 2), HP = H(1);
    const PX = 1190, PY = 170, PW = 636, PH = 740, gx0 = 70, gx1 = PW - 44, gy0 = PH - 150, gy1 = 150;
    const X = (r) => gx0 + (r - 0.2) / 1.6 * (gx1 - gx0), Y = (h) => gy0 - h / HP * (gy0 - gy1);
    let path = ''; for (let i = 0; i <= 200; i++) { const r = 0.2 + 1.6 * i / 200; path += (i ? 'L' : 'M') + X(r).toFixed(1) + ' ' + Y(H(r)).toFixed(1); }
    const card = el(`<div class="abs card" style="left:${PX}px;top:${PY}px;width:${PW}px;height:${PH}px">
      <div style="padding:26px 34px 0;font-size:33px;font-weight:700">How hard it shakes</div>
      <svg width="${PW}" height="${PH}" style="position:absolute;left:0;top:0;overflow:visible">
        <line x1="${gx0}" y1="${gy0}" x2="${gx1}" y2="${gy0}" stroke="#4a4a55" stroke-width="2.5"/><line x1="${gx0}" y1="${gy0}" x2="${gx0}" y2="${gy1 - 30}" stroke="#4a4a55" stroke-width="2.5"/>
        <line x1="${X(1)}" y1="${gy0}" x2="${X(1)}" y2="${gy1 - 16}" stroke="${C.sub}" stroke-width="2" stroke-dasharray="7 7"/>
        <text x="${X(1)}" y="${gy1 - 32}" text-anchor="middle" font-size="30" font-weight="700" fill="${C.text}">natural frequency</text>
        <path d="${path}" fill="none" stroke="${C.blue}" stroke-width="5" stroke-linejoin="round"/>
        <g id="mk"><line id="mkl" x1="0" y1="${gy0 + 14}" x2="0" y2="0" stroke="${C.accent}" stroke-width="4" stroke-linecap="round"/><circle id="mkd" cx="0" cy="0" r="13" fill="${C.accent}" stroke="#16161A" stroke-width="4"/>
          <path d="M0 ${gy0 + 16}l-13 20h26z" fill="${C.accent}"/><text id="mkt" x="0" y="${gy0 + 76}" text-anchor="middle" font-size="30" font-weight="700" fill="${C.accent}">driving frequency</text></g>
        <text x="${gx1}" y="${gy0 + 122}" text-anchor="end" font-size="23" fill="#71717A" class="mono">frequency →</text>
      </svg></div>`);
    const mk = card.querySelector('#mk'), mkl = card.querySelector('#mkl'), mkd = card.querySelector('#mkd'), mkt = card.querySelector('#mkt');
    // bridge (generic suspension bridge, drawn)
    const BX0 = 96, BX1 = 1086, TA = 336, TB = 846, DY = 650, TOP = 330;
    const cableY = (x) => { if (x < TA) return lerp(DY - 46, TOP, (x - BX0) / (TA - BX0)) + 40 * Math.sin(Math.PI * (x - BX0) / (TA - BX0)); if (x > TB) return lerp(TOP, DY - 46, (x - TB) / (BX1 - TB)) + 40 * Math.sin(Math.PI * (x - TB) / (BX1 - TB)); const s = (x - TA) / (TB - TA); return TOP + (DY - 70 - TOP) * 4 * s * (1 - s); };
    const br = el(`<div class="abs" style="left:0;top:0;width:1180px;height:1080px"><svg width="1180" height="1080" style="overflow:visible">
      <g id="water"></g>
      <path d="M${TA - 13} ${TOP - 26}V${DY + 150}M${TA + 13} ${TOP - 26}V${DY + 150}M${TA - 13} ${TOP + 40}H${TA + 13}M${TA - 13} ${TOP + 150}H${TA + 13}M${TB - 13} ${TOP - 26}V${DY + 150}M${TB + 13} ${TOP - 26}V${DY + 150}M${TB - 13} ${TOP + 40}H${TB + 13}M${TB - 13} ${TOP + 150}H${TB + 13}" stroke="#8b8d96" stroke-width="9" stroke-linecap="round" fill="none"/>
      <path id="cable" fill="none" stroke="#C9CBD1" stroke-width="5"/><path id="hang" fill="none" stroke="#6b6d76" stroke-width="2.2"/>
      <path id="deck" fill="none" stroke="${C.text}" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M${BX0 - 60} ${DY + 6}h64v60h-64zM${BX1 - 4} ${DY + 6}h64v60h-64z" fill="#2A2A30"/></svg></div>`);
    const deck = br.querySelector('#deck'), hang = br.querySelector('#hang'), cable = br.querySelector('#cable'), water = br.querySelector('#water');
    let cp = ''; for (let x = BX0; x <= BX1; x += 10) cp += (x === BX0 ? 'M' : 'L') + x + ' ' + cableY(x).toFixed(1); cable.setAttribute('d', cp);
    const label = el(`<div class="abs mono" style="left:120px;bottom:100px;font-size:30px;color:${C.sub}"></div>`);
    const boom = el(`<div class="abs" style="left:0;width:1180px;top:112px;text-align:center;font-size:92px;font-weight:800;color:${C.red};letter-spacing:.01em;text-shadow:0 4px 24px rgba(0,0,0,.45)">Resonance</div>`);
    // marker position r(t): slide onto the peak twice (bridge, then bracket)
    const R0 = 0.42;
    const rOf = (t) => t < 5 ? lerp(R0, 1, prog(t, 0.7, 3.5, 'io')) : t < 5.7 ? lerp(1, R0, prog(t, 5.0, 5.6, 'io')) : lerp(R0, 1, prog(t, 5.9, 7.3, 'io'));
    // deterministic phase: integrate the visual drive frequency (Hz on screen) with a fixed step
    const fvis = (r) => 0.75 + 1.35 * r, PH_ = []; { let ph = 0; for (let i = 0; i <= 1200; i++) { PH_.push(ph); ph += 2 * Math.PI * fvis(rOf(i / 100)) / 100; } }
    const phase = (t) => { const x = Math.min(1199, t * 100), i = Math.floor(x); return lerp(PH_[i], PH_[i + 1], x - i); };
    return { dur: 9, frame(t) {
      const r = rOf(t), a = H(r) / HP, ph = phase(t);
      // marker
      mk.setAttribute('transform', `translate(${X(r).toFixed(2)} 0)`); mkl.setAttribute('y2', Y(H(r))); mkd.setAttribute('cy', Y(H(r))); mkd.setAttribute('r', 13 + 5 * a * (0.5 + 0.5 * Math.sin(ph * 2)));
      mkt.setAttribute('text-anchor', r < 0.62 ? 'start' : 'middle'); mkt.setAttribute('x', r < 0.62 ? -20 : 0);
      card.style.opacity = prog(t, 0.1, 0.5); card.style.transform = `translateY(${(1 - prog(t, 0.1, 0.5)) * 24}px)`;
      // bridge
      const out = prog(t, 5.0, 5.5, 'io'), bin = prog(t, 0, 0.4);
      br.style.opacity = bin * (1 - out); br.style.transform = `translateX(${-out * 260}px)`;
      const amp = 78 * a, sway = Math.sin(ph);
      const dy = (x) => { if (x <= TA) return -0.22 * amp * sway * Math.sin(Math.PI * (x - BX0) / (TA - BX0)); if (x >= TB) return 0.22 * amp * sway * Math.sin(Math.PI * (x - TB) / (BX1 - TB)); return amp * sway * Math.sin(2 * Math.PI * (x - TA) / (TB - TA)); };
      let d = '', h = ''; for (let x = BX0; x <= BX1; x += 10) d += (x === BX0 ? 'M' : 'L') + x + ' ' + (DY + dy(x)).toFixed(1);
      for (let x = BX0 + 30; x < BX1; x += 30) if (Math.abs(x - TA) > 14 && Math.abs(x - TB) > 14) h += `M${x} ${cableY(x).toFixed(1)}L${x} ${(DY + dy(x) - 7).toFixed(1)}`;
      deck.setAttribute('d', d); hang.setAttribute('d', h);
      const hot = clamp01((a - 0.45) / 0.5); deck.setAttribute('stroke', `rgb(${Math.round(lerp(245, 255, hot))},${Math.round(lerp(245, 90, hot))},${Math.round(lerp(247, 78, hot))})`);
      let w = ''; for (let k = 0; k < 3; k++) { w += `<path d="M${BX0 - 40} ${DY + 170 + k * 26}`; for (let x = BX0 - 40; x <= BX1 + 40; x += 20) w += `L${x} ${(DY + 170 + k * 26 + 4 * Math.sin(x / 46 + t * 1.6 + k * 1.7)).toFixed(1)}`; w += `" fill="none" stroke="#2c3a55" stroke-width="3" opacity="${0.9 - k * 0.25}"/>`; }
      water.innerHTML = w;
      // bracket (real FE mode 1) takes over
      const bi = prog(t, 5.25, 5.8);
      cv.style.opacity = bi; cv.style.transform = `translateX(${(1 - bi) * 200}px)`; document.getElementById('glow').style.opacity = bi;
      st.setCam(222, 21, 318, [0, -4, 0]);
      if (t > 5.1) { fe.setAmp(11 * a * Math.sin(ph)); st.render(); }
      label.textContent = t < 5.25 ? 'suspension bridge' : 'motor bracket'; label.style.opacity = t < 5.25 ? bin * (1 - out) : bi;
      const on = t < 5.25 ? prog(t, 3.45, 3.75) * (1 - prog(t, 4.9, 5.1)) : prog(t, 7.25, 7.55);
      pop(boom, on, 0.9); 
    } };
  },

  // ---- 4. the run, replayed from run/run.log in a plain terminal
  run() {
    const L = LOG.split('\n'), find = (re) => { const l = L.find((x) => re.test(x)); if (!l) throw new Error('log line missing: ' + re); return l; };
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/-> \w+/g, (m) => `<span style="white-space:nowrap">${m}</span>`);
    const hi = (s, re) => esc(s).replace(re, (m) => `<b>${m}</b>`);
    const PROMPT = "Hey Claude, here is a STEP file of a replacement part. Set up a frequency modal analysis in FreeCAD's finite element methods workbench. The material is steel. Give me the first six natural frequencies and tell me if they are anywhere within 20% of the operating frequency. Then build me an interactive page.";
    const eq = L[L.findIndex((x) => /number of equations/.test(x)) + 1].trim();
    const items = [
      [0.55, 'pr', esc('> ' + PROMPT + '  [bracket.step]')],
      [1.75, 'cm', '# write 02_modal_fem.py: STEP, mesh, steel, fixed bolt holes, CalculiX'],
      [2.25, 'cmd', '$ freecadcmd 02_modal_fem.py'],
      [2.7, '', hi(find(/^\[step\]/), /22 faces/)],
      [3.05, '', hi(find(/^\[material\]/), /steel/)],
      [3.4, '', hi(find(/^\[fixed\]/), /4 base bolt-hole faces/)],
      [4.0, '', hi(find(/^\[gmsh\]/), /\d+ nodes, \d+ volume elements/)],
      [4.5, '', esc(find(/^\[inp\]/))],
      [4.8, 'dim', esc(find(/^CalculiX Version/))],
      [5.0, 'dim', esc(find(/Frequency analysis was selected/))],
      [5.2, 'dim', ' number of equations ' + eq],
      [5.5, 'dim', esc(find(/Factoring the system/))],
      [6.3, 'dim', esc(find(/Calculating the eigenvalues/))],
      ...[1, 2, 3, 4, 5, 6].map((k) => [6.75 + k * 0.14, 'dim', esc(find(new RegExp('for eigenmode ' + k)))]),
      [7.8, 'dim', esc(find(/Job finished/))],
      [8.0, '', esc(find(/^\[ccx\] exit/))],
      [8.4, 'cmd', '$ freecadcmd 03_extract_results.py'],
      [8.75, '', hi(find(/^frequencies \[Hz\]/), /^frequencies \[Hz\]/).replace('<b>', '').replace('</b>', '')],
      [9.05, '', esc(find(/^operating 3000 rpm/)).replace('CLEAR', '<span class="g">CLEAR</span>')],
      [9.35, '', esc(find(/^hand check/))],
      ...[1, 2, 3, 4, 5, 6].map((k) => [9.5 + k * 0.17, 'big', hi(find(new RegExp('^mode ' + k + ' ')).replace(/ dominant.*/, ''), /[\d.]+ Hz/).replace(/^mode (\d) /, 'mode $1   ')]),
    ];
    const FINAL = 'Nothing within 20% of 50 Hz. Building the interactive page...', T_TYPE = 10.95, CPS = 34;
    const term = el(`<div class="term" style="transform-origin:50% 50%"><div class="bar"><div class="dots"><i></i><i></i><i></i></div>claude — terminal</div><div class="body"><div class="lines"></div></div></div>`);
    const box = term.querySelector('.lines');
    const nodes = items.map(([, cls, html]) => { const d = document.createElement('div'); d.className = 'ln ' + cls; d.innerHTML = html; d.style.display = 'block'; box.appendChild(d); return d; });
    const fin = document.createElement('div'); fin.className = 'ln cmd'; fin.style.display = 'block'; fin.style.color = C.accent; fin.innerHTML = '&gt; <span id="ft"></span><span class="cursor"></span>'; box.appendChild(fin);
    const ft = fin.querySelector('#ft'), cur = fin.querySelector('.cursor');
    // measure once with everything visible, then reveal by time
    ft.textContent = FINAL;
    const VIS = 960 - 58 - 44, bottoms = [...nodes, fin].map((n) => n.offsetTop + n.offsetHeight);
    ft.textContent = '';
    const times = [...items.map((i) => i[0]), T_TYPE - 0.25];
    return { dur: 13, frame(t) {
      pop(term, prog(t, 0, 0.36), 0.95);
      let scroll = 0;
      [...nodes, fin].forEach((n, i) => { const on = t >= times[i]; n.style.display = on ? 'block' : 'none'; if (on) { const need = Math.max(0, bottoms[i] - VIS), prev = i ? Math.max(0, bottoms[i - 1] - VIS) : 0; scroll = lerp(prev, need, prog(t, times[i], times[i] + 0.16)); } });
      box.style.transform = `translateY(${-scroll.toFixed(1)}px)`;
      nodes[0].style.background = `rgba(217,119,87,${(0.3 * (1 - prog(t, 0.55, 1.2))).toFixed(3)})`; if (t > 1.2) nodes[0].style.background = '';
      const n = Math.max(0, Math.min(FINAL.length, Math.floor((t - T_TYPE) * CPS)));
      ft.textContent = FINAL.slice(0, n);
      const typing = t >= T_TYPE && n < FINAL.length; cur.style.opacity = typing || Math.floor(t * 2.5) % 2 === 0 ? 1 : 0;
    } };
  },
};

document.fonts.ready.then(() => Promise.all(['400 20px Inter', '500 20px Inter', '600 20px Inter', '700 20px Inter', '800 20px Inter', '400 20px "JetBrains Mono"', '500 20px "JetBrains Mono"', '700 20px "JetBrains Mono"'].map((f) => document.fonts.load(f)))).then(() => {
  const s = scenes[SCENE](); window.__dur = s.dur; window.__frame = (t) => s.frame(t);
  if (Q.get('t')) s.frame(+Q.get('t')); else if (Q.get('play')) { const t0 = performance.now(); const loop = () => { s.frame(((performance.now() - t0) / 1000) % (s.dur + 1)); requestAnimationFrame(loop); }; loop(); }
  window.__ready = true;
});
