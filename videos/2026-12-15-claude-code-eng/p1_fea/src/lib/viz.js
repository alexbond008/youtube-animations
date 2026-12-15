// Shared three.js pieces: the real CAD tessellation of bracket.step and the real FE surface mesh
// with CalculiX mode shapes (all from run/viz_data.json, written by run/03_extract_results.py).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import DATA from '../../run/viz_data.json';

export { THREE, DATA };
export const RES = DATA.results;
export const C = { bg: '#0E0E10', card: '#16161A', border: '#2A2A30', text: '#F5F5F7', sub: '#A1A1AA', accent: '#D97757', blue: '#4DA3FF', green: '#3DDC97', red: '#FF5A4E', amber: '#F5B800' };

const bin = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
const f32 = (s) => new Float32Array(bin(s)), u32 = (s) => new Uint32Array(bin(s)), i16 = (s) => new Int16Array(bin(s)), u8 = (s) => new Uint8Array(bin(s));
export const CENTER = new THREE.Vector3(25, 25, 27);

// blue -> cyan -> green -> amber -> red, the usual FE displacement ramp in house colours
const RAMP = ['#2F5BD0', '#4DA3FF', '#3DDC97', '#F5B800', '#FF5A4E'].map((h) => new THREE.Color(h));
export const RAMP_CSS = 'linear-gradient(90deg,#2F5BD0,#4DA3FF,#3DDC97,#F5B800,#FF5A4E)';
function ramp(v, out) {
  const x = Math.min(0.9999, Math.max(0, v)) * (RAMP.length - 1), i = Math.floor(x);
  return out.copy(RAMP[i]).lerp(RAMP[i + 1], x - i);
}

export function makeStage(canvas, { w = 1920, h = 1080, pixelRatio = window.devicePixelRatio || 1, fov = 26 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(pixelRatio); renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-60, 120, 90); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fc4ff, 0.7); rim.position.set(90, 40, -80); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1a22, 0.55));
  const camera = new THREE.PerspectiveCamera(fov, w / h, 10, 2000);
  // model is z-up in mm; pivot turns about the vertical axis, part is centred on CENTER
  const pivot = new THREE.Group(); scene.add(pivot);
  const root = new THREE.Group(); root.rotation.x = -Math.PI / 2; pivot.add(root);
  const part = new THREE.Group(); part.position.copy(CENTER).multiplyScalar(-1); root.add(part);
  const stage = { renderer, scene, camera, pivot, root, part, w, h,
    setCam(yawDeg, elevDeg, dist, target = [0, 0, 0]) {
      const y = THREE.MathUtils.degToRad(yawDeg), e = THREE.MathUtils.degToRad(elevDeg);
      camera.position.set(target[0] + dist * Math.cos(e) * Math.sin(y), target[1] + dist * Math.sin(e), target[2] + dist * Math.cos(e) * Math.cos(y));
      camera.lookAt(target[0], target[1], target[2]);
    },
    resize(w2, h2) { stage.w = w2; stage.h = h2; renderer.setSize(w2, h2, false); camera.aspect = w2 / h2; camera.updateProjectionMatrix(); for (const m of stage.lineMats) m.resolution.set(w2, h2); },
    lineMats: [],
    render() { renderer.render(scene, camera); } };
  stage.setCam(180 + 38, 24, 330);
  return stage;
}

// soft contact shadow under the part (a radial-gradient disc on the ground plane)
export function makeShadow(stage, { z = -0.5, r = 62, opacity = 0.55 } = {}) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { o: { value: opacity } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 v; uniform float o; void main(){ float d = length(v - 0.5) * 2.0; gl_FragColor = vec4(0.0, 0.0, 0.0, o * pow(clamp(1.0 - d, 0.0, 1.0), 1.7)); }' });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r), mat); m.position.set(25, 25, z); stage.part.add(m); m.renderOrder = -1;
  return m;
}

export function fatLines(stage, segs, { color = '#000', width = 2, opacity = 1 } = {}) {
  const g = new LineSegmentsGeometry(); g.setPositions(segs);
  const m = new LineMaterial({ color, linewidth: width, transparent: opacity < 1, opacity, depthTest: true });
  m.resolution.set(stage.w, stage.h); stage.lineMats.push(m);
  const l = new LineSegments2(g, m); l.userData.count = segs.length / 6;
  return l;
}

// ---- the real CAD geometry (bracket.step tessellated in FreeCAD with analytic normals)
export function makeCad(stage, { color = '#b9bec7', metalness = 0.92, roughness = 0.34, edgeColor = '#0b0b0d', edgeWidth = 2.2, edgeOpacity = 0.85 } = {}) {
  const cad = DATA.cad, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(f32(cad.pos_f32), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(f32(cad.nrm_f32), 3));
  const tri = u32(cad.tri_u32), face = u8(cad.face_u8);
  g.setIndex(new THREE.BufferAttribute(tri, 1));
  const mat = new THREE.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity: 1.0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const mesh = new THREE.Mesh(g, mat);
  const segs = [];
  for (const e of cad.edges) for (let i = 0; i + 5 < e.length; i += 3) segs.push(e[i], e[i + 1], e[i + 2], e[i + 3], e[i + 4], e[i + 5]);
  const edges = fatLines(stage, segs, { color: edgeColor, width: edgeWidth, opacity: edgeOpacity });
  // the fixed faces (base bolt-hole walls) as their own mesh, for the highlight
  const fset = new Set(cad.fixed_faces), fi = [];
  for (let t = 0; t < tri.length; t += 3) if (fset.has(face[tri[t]])) fi.push(tri[t], tri[t + 1], tri[t + 2]);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', g.getAttribute('position')); fg.setAttribute('normal', g.getAttribute('normal')); fg.setIndex(fi);
  const fixedMat = new THREE.MeshBasicMaterial({ color: C.accent, transparent: true, opacity: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const fixed = new THREE.Mesh(fg, fixedMat);
  const group = new THREE.Group(); group.add(mesh, edges, fixed); stage.part.add(group);
  return { group, mesh, mat, edges, fixed, fixedMat, holes: cad.holes };
}

// rings that mark the fixed bolt holes (top face of the base)
export function makeFixedRings(stage, { color = C.accent } = {}) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, depthTest: false });
  for (const h of DATA.cad.holes.filter((h) => h.fixed)) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(h.r + 0.9, h.r + 2.0, 48), mat); ring.position.set(h.center[0], h.center[1], 3.06); g.add(ring);
  }
  g.renderOrder = 5; stage.part.add(g);
  return { group: g, mat };
}

// ---- the real FE surface mesh + mode shapes
export function makeFe(stage, { wireColor = '#0b0b0d', wireOpacity = 0.32, baseColor = null } = {}) {
  const M = DATA.mesh, base = f32(M.pos_f32), n = M.n_nodes;
  const pos = new Float32Array(base), col = new Float32Array(n * 3);
  const g = new THREE.BufferGeometry();
  const pa = new THREE.BufferAttribute(pos, 3); pa.setUsage(THREE.DynamicDrawUsage);
  const ca = new THREE.BufferAttribute(col, 3);
  g.setAttribute('position', pa); g.setAttribute('color', ca); g.setIndex(new THREE.BufferAttribute(u32(M.tri_u32), 1));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, metalness: 0.15, roughness: 0.55, envMapIntensity: 0.55, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const mesh = new THREE.Mesh(g, mat);
  // wire segments sorted by height so a draw range "grows" the mesh from the base up
  const w = u32(M.wire_u32), order = [];
  for (let i = 0; i < w.length; i += 2) order.push([i, base[w[i] * 3 + 2] + base[w[i + 1] * 3 + 2] + 0.35 * (base[w[i] * 3 + 1] + base[w[i + 1] * 3 + 1])]);
  order.sort((a, b) => a[1] - b[1]);
  const ws = new Uint32Array(w.length); order.forEach(([i], k) => { ws[2 * k] = w[i]; ws[2 * k + 1] = w[i + 1]; });
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', pa); wg.setIndex(new THREE.BufferAttribute(ws, 1));
  const wireMat = new THREE.LineBasicMaterial({ color: wireColor, transparent: true, opacity: wireOpacity });
  const wire = new THREE.LineSegments(wg, wireMat);
  const group = new THREE.Group(); group.add(mesh, wire); stage.part.add(group);
  const modes = DATA.modes.map((m) => { const q = i16(m.u_i16), u = new Float32Array(q.length), mag = new Float32Array(n);
    for (let i = 0; i < q.length; i++) u[i] = q[i] / 32767;
    for (let i = 0; i < n; i++) mag[i] = Math.hypot(u[3 * i], u[3 * i + 1], u[3 * i + 2]);
    return { n: m.n, freq: m.freq_hz, u, mag }; });
  const tmp = new THREE.Color(), flat = baseColor ? new THREE.Color(baseColor) : null;
  const fe = { group, mesh, mat, wire, wireMat, modes, n, wireCount: ws.length, mode: -1, tint: 1,
    // tint 0 = flat colour (plain mesh), 1 = displacement colours of the mode
    setMode(k, tint = 1) {
      fe.mode = k; fe.tint = tint; const mg = modes[k].mag, f = flat || tmp.set('#c9cdd4');
      const fr = f.r, fgr = f.g, fb = f.b;
      for (let i = 0; i < n; i++) { ramp(mg[i], tmp); col[3 * i] = fr + (tmp.r - fr) * tint; col[3 * i + 1] = fgr + (tmp.g - fgr) * tint; col[3 * i + 2] = fb + (tmp.b - fb) * tint; }
      ca.needsUpdate = true;
    },
    // a = signed amplitude in mm at the point of maximum displacement
    setAmp(a) { const u = modes[Math.max(0, fe.mode)].u; for (let i = 0; i < pos.length; i++) pos[i] = base[i] + a * u[i]; pa.needsUpdate = true; },
    setWireFraction(f) { wg.setDrawRange(0, Math.floor(Math.max(0, Math.min(1, f)) * ws.length / 2) * 2); } };
  if (flat) { fe.mode = 0; fe.setMode(0, 0); } else fe.setMode(0, 1);
  return fe;
}

export const ease = { io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), out: (t) => 1 - Math.pow(1 - t, 3), sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2, lin: (t) => t };
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const prog = (t, a, b, e = 'out') => ease[e](clamp01((t - a) / (b - a)));
export const fmtHz = (f) => f.toFixed(1);
export const fmtInt = (n) => n.toLocaleString('en-GB');
