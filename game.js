// The Aeronaut's Meadow v0.4.0 — 3D balloon wind-layer puzzle.
// One readable verb: choose your air. Burn / vent / drift in
// discrete taps; altitude changes first, then that layer's wind
// carries you. The brass gauge, pennants and cloud streaks show
// every layer's wind — never a trajectory oracle: where you will
// finish is the player's own reckoning. Three valleys relit as the day
// turns — morning, midday, dusk — cream and crimson envelope, parchment chart, wax-seal ranks. Zero neon.
import * as THREE from 'three';
import { VERSION, LEVELS, MAX_ALT, initialState, applyAction, effectiveWinds } from './physics.js?v=0.4.0';

const CELL = 2;                       // world units per grid cell
const altY = (alt) => 1.15 + alt * 2.0;
const cellX = (x) => x * CELL;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
// Deterministic scenery scatter (never the sim).
let seed = 20261220;
const srand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

// ---------------- save / settings ----------------
const SAVE_KEY = 'aeronauts-meadow-save-v1';
let save = { unlocked: 1, ranks: {}, settings: { shake: 60, flash: false, sound: true, volume: 80 } };
try { const raw = localStorage.getItem(SAVE_KEY); if (raw) save = { ...save, ...JSON.parse(raw) }; } catch { /* fresh chart */ }
const settings = save.settings;
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ } }
const params = new URLSearchParams(location.search);
const unlockAll = params.get('unlock') === '1';

// ---------------- audio (synth, no assets) ----------------
let actx = null, master = null;
function audio() {
  if (!actx) {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    master = actx.createGain(); master.connect(actx.destination);
  }
  if (actx.state === 'suspended') actx.resume();
  master.gain.value = settings.sound ? settings.volume / 100 * 0.9 : 0;
  return actx;
}
function noiseBurst(dur, freq, gain, type = 'bandpass') {
  if (!settings.sound) return;
  const ctx = audio(); const n = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(f); f.connect(g); g.connect(master); src.start();
}
function tone(freq, dur, gain, slideTo) {
  if (!settings.sound) return;
  const ctx = audio(); const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g); g.connect(master); o.start(); o.stop(ctx.currentTime + dur);
}
const sfx = {
  burn: () => { noiseBurst(0.55, 420, 0.5, 'lowpass'); tone(90, 0.4, 0.18, 55); },
  vent: () => noiseBurst(0.45, 2600, 0.22),
  drift: () => noiseBurst(0.35, 900, 0.1),
  ballast: () => { noiseBurst(0.3, 1500, 0.16); tone(620, 0.45, 0.1, 240); },
  front: () => { noiseBurst(0.9, 600, 0.28); tone(196, 0.7, 0.12, 294); },
  denial: () => tone(180, 0.16, 0.14, 130),
  tick: () => tone(880, 0.05, 0.05),
  thump: () => { tone(110, 0.35, 0.4, 45); noiseBurst(0.25, 300, 0.3, 'lowpass'); },
  crash: () => { noiseBurst(0.7, 700, 0.5); tone(70, 0.6, 0.35, 38); },
  chime: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5, 0.16), i * 130)),
};

// ---------------- renderer / scene ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
$('scene').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xe6dcc2, 95, 230);
const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 400);
camera.position.set(-16, 12, 30);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
let contextLost = false;
renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); contextLost = true; });
renderer.domElement.addEventListener('webglcontextrestored', () => { contextLost = false; });

const hemi = new THREE.HemisphereLight(0xfff2d8, 0x6f7f52, 0.95);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffdfae, 2.6);
sun.position.set(-28, 38, 22); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -45; sun.shadow.camera.right = 45;
sun.shadow.camera.top = 35; sun.shadow.camera.bottom = -25;
sun.shadow.camera.far = 130; sun.shadow.bias = -0.0004;
scene.add(sun); scene.add(sun.target);
const rim = new THREE.DirectionalLight(0xbcd4e8, 0.55);
rim.position.set(30, 14, -26); scene.add(rim);

// Sky dome (canvas gradient), repainted per valley as the day turns.
const skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false });
scene.add(new THREE.Mesh(new THREE.SphereGeometry(220, 24, 16), skyMat));
function paintSky(stops) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'); const grad = g.createLinearGradient(0, 0, 0, 256);
  for (const [at, col] of stops) grad.addColorStop(at, col);
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  if (skyMat.map) skyMat.map.dispose();
  skyMat.map = new THREE.CanvasTexture(c); skyMat.needsUpdate = true;
}
// Three valleys, one day: morning gold, midday bright, dusk lanterns.
const THEMES = {
  'The Morning Valley': {
    sky: [[0, '#4d84b8'], [0.45, '#93bcd8'], [0.72, '#f0bc7e'], [1, '#f9e0b0']],
    fog: 0xe6dcc2, fogNear: 95, fogFar: 230, exposure: 1.12,
    sun: 0xffdfae, sunI: 2.6, sunPos: [-28, 38, 22],
    hemiSky: 0xfff2d8, hemiGround: 0x6f7f52, hemiI: 0.95, rim: 0xbcd4e8, rimI: 0.55,
    fieldTint: 0xf7ead2, hillTint: 0xffffff, cloud: 0xffffff, cloudGlow: 0x777777,
    windowGlow: 0.85, discGlow: 0.25, lanterns: false,
  },
  'The Midday Downs': {
    sky: [[0, '#2f6fb4'], [0.45, '#7db9e2'], [0.75, '#b8dfee'], [1, '#e8f0d0']],
    fog: 0xd8e8d2, fogNear: 110, fogFar: 260, exposure: 1.18,
    sun: 0xfff4dc, sunI: 3.0, sunPos: [-14, 52, 26],
    hemiSky: 0xeaf6ff, hemiGround: 0x7d9a58, hemiI: 1.05, rim: 0xd6ecff, rimI: 0.5,
    fieldTint: 0xffffff, hillTint: 0xe8f4ff, cloud: 0xffffff, cloudGlow: 0x999999,
    windowGlow: 0.35, discGlow: 0.18, lanterns: false,
  },
  'The Dusk Hollow': {
    sky: [[0, '#232f57'], [0.42, '#5d4678'], [0.7, '#c9663f'], [1, '#f2a65a']],
    fog: 0x9a7268, fogNear: 80, fogFar: 210, exposure: 1.06,
    sun: 0xff9a52, sunI: 2.0, sunPos: [-44, 16, 20],
    hemiSky: 0x8a7ab0, hemiGround: 0x4d4a3a, hemiI: 0.62, rim: 0xffc38a, rimI: 0.7,
    fieldTint: 0xd8ae88, hillTint: 0xd8c2e8, cloud: 0xf2c4a8, cloudGlow: 0x664455,
    windowGlow: 1.7, discGlow: 0.65, lanterns: true,
  },
};
let theme = THEMES['The Morning Valley'];
const windowMats = [];
function applyTheme(valleyName) {
  theme = THEMES[valleyName] || THEMES['The Morning Valley'];
  paintSky(theme.sky);
  scene.fog.color.set(theme.fog); scene.fog.near = theme.fogNear; scene.fog.far = theme.fogFar;
  renderer.toneMappingExposure = theme.exposure;
  sun.color.set(theme.sun); sun.intensity = theme.sunI;
  hemi.color.set(theme.hemiSky); hemi.groundColor.set(theme.hemiGround); hemi.intensity = theme.hemiI;
  rim.color.set(theme.rim); rim.intensity = theme.rimI;
  if (valley.userData.fields) valley.userData.fields.material.color.set(theme.fieldTint);
  if (valley.userData.hills) valley.userData.hills.forEach((m) => m.color.set(theme.hillTint).multiply(
    new THREE.Color(m.userData.base)));
  if (typeof cloudMesh !== 'undefined') {
    cloudMesh.material.color.set(theme.cloud);
    cloudMesh.material.emissive.set(theme.cloudGlow);
  }
  for (const m of windowMats) m.emissiveIntensity = theme.windowGlow;
}
const mat = (color, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02 });

// ---------------- valley (static, shared) ----------------
const valley = new THREE.Group(); scene.add(valley);
{ // patchwork fields, one instanced draw
  const cols = 30, rows = 16;
  const geo = new THREE.BoxGeometry(CELL * 0.98, 0.24, CELL * 0.98);
  const fields = new THREE.InstancedMesh(geo, mat(0xffffff, 1), cols * rows);
  const palette = [0x8aa45e, 0x74904f, 0xa8b96e, 0xd9c078, 0x93a86a, 0xcbb26a, 0x7d9a58].map((h) => new THREE.Color(h));
  const m = new THREE.Matrix4(); let i = 0;
  for (let cx = 0; cx < cols; cx++) for (let rz = 0; rz < rows; rz++) {
    m.setPosition(-22 + cx * CELL, -0.12, -20 + rz * CELL);
    fields.setMatrixAt(i, m);
    fields.setColorAt(i, palette[Math.floor(srand() * palette.length)]);
    i++;
  }
  fields.receiveShadow = true; valley.add(fields); valley.userData.fields = fields;
}
{ // hedgerows along field seams
  const geo = new THREE.BoxGeometry(CELL, 0.55, 0.4);
  const hedge = new THREE.InstancedMesh(geo, mat(0x4d6638, 1), 55);
  const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler();
  for (let i = 0; i < 55; i++) {
    e.set(0, srand() > 0.5 ? 0 : Math.PI / 2, 0); q.setFromEuler(e);
    m.compose(new THREE.Vector3(-20 + Math.floor(srand() * 28) * CELL, 0.28, -18 + Math.floor(srand() * 14) * CELL),
      q, new THREE.Vector3(1, 0.8 + srand() * 0.7, 1));
    hedge.setMatrixAt(i, m);
  }
  hedge.castShadow = true; valley.add(hedge);
}
{ // river ribbon in the foreground
  const c = document.createElement('canvas'); c.width = 256; c.height = 32;
  const g = c.getContext('2d'); g.fillStyle = '#4a7494'; g.fillRect(0, 0, 256, 32);
  g.strokeStyle = 'rgba(240,248,252,.55)'; g.lineWidth = 2;
  for (let i = 0; i < 26; i++) { const y = 3 + srand() * 26; g.beginPath(); g.moveTo(srand() * 200, y); g.lineTo(40 + srand() * 210, y); g.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = 6;
  const river = new THREE.Mesh(new THREE.PlaneGeometry(120, 3.4),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.1 }));
  river.rotation.x = -Math.PI / 2; river.position.set(8, 0.04, 13.2); river.receiveShadow = true;
  valley.add(river);
}
{ // distant blue hills + far ridge
  const hillMat = mat(0x6688a8, 1), hillMat2 = mat(0x86a8c2, 1);
  hillMat.userData.base = 0x6688a8; hillMat2.userData.base = 0x86a8c2;
  valley.userData.hills = [hillMat, hillMat2];
  [[-38, -52, 34, 15], [-4, -58, 44, 19], [34, -54, 38, 16], [66, -50, 30, 12]].forEach(([x, z, r, h], i) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), i % 2 ? hillMat2 : hillMat);
    hill.position.set(x, h / 2 - 1.5, z); hill.rotation.y = srand() * 3; valley.add(hill);
  });
}
const treeTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 1.1, 6), mat(0x6b4a2f, 1), 70);
const treeCrowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.95, 1), mat(0x55703c, 1), 70);
{
  const m = new THREE.Matrix4(); const col = new THREE.Color();
  for (let i = 0; i < 70; i++) {
    const fg = srand() > 0.82; const x = -20 + srand() * 62, z = fg ? 6.5 + srand() * 2 : -16 + srand() * 9;
    const s = (0.8 + srand() * 0.9) * (fg ? 0.62 : 1);
    m.makeScale(s, s, s); m.setPosition(x, 0.55 * s, z); treeTrunks.setMatrixAt(i, m);
    m.makeScale(s, s * 1.15, s); m.setPosition(x, (1.1 + 0.8) * s, z); treeCrowns.setMatrixAt(i, m);
    treeCrowns.setColorAt(i, col.setHSL(0.26 + srand() * 0.05, 0.42, 0.3 + srand() * 0.12));
  }
  treeCrowns.castShadow = true; valley.add(treeTrunks, treeCrowns);
}
function house(x, z, s, wall, roof) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.7, 2), mat(wall, 0.95));
  body.position.y = 0.85; body.castShadow = body.receiveShadow = true; g.add(body);
  const top = new THREE.Mesh(new THREE.ConeGeometry(2.05, 1.25, 4), mat(roof, 0.9));
  top.position.y = 2.32; top.rotation.y = Math.PI / 4; top.scale.z = 0.82; top.castShadow = true; g.add(top);
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.8, 0.34), mat(0x9a7a68, 1));
  chim.position.set(0.7, 2.7, 0.3); g.add(chim);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.55),
    new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffb84d, emissiveIntensity: 0.85 }));
  win.position.set(-0.55, 0.95, 1.01); g.add(win); windowMats.push(win.material);
  const win2 = win.clone(); win2.position.x = 0.55; g.add(win2);
  g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = (srand() - 0.5) * 0.5;
  valley.add(g); return g;
}
[[-14, -9.5], [-8, -11], [2, -10], [9, -11.5], [22, -10], [30, -11], [38, -9.5], [-20, -11]].forEach(([x, z], i) =>
  house(x, z, 0.95 + srand() * 0.5, [0xf0e2c4, 0xe8d3ac, 0xf5ead2][i % 3], [0x46525e, 0x7c4a3a, 0x55626e][i % 3]));

// ---------------- per-meadow dressing ----------------
let meadowGroup = null;
const pennants = [];   // mast pennants per layer (wind truth in world)
function buildMeadow(level) {
  applyTheme(level.valley);
  if (meadowGroup) { scene.remove(meadowGroup); }
  meadowGroup = new THREE.Group(); pennants.length = 0;
  // landing meadow: cream ring, gold disc, corner pennant flags
  const mx = cellX((level.meadow[0] + level.meadow[1]) / 2);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.55, 36),
    new THREE.MeshStandardMaterial({ color: 0xe9d98a, roughness: 0.85, emissive: 0x8a6d1f, emissiveIntensity: theme.discGlow }));
  disc.rotation.x = -Math.PI / 2; disc.position.set(mx, 0.06, 0); disc.receiveShadow = true;
  meadowGroup.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.09, 8, 40), mat(0xfdf3d8, 0.7));
  ring.rotation.x = Math.PI / 2; ring.position.set(mx, 0.1, 0); meadowGroup.add(ring);
  for (const [dx, dz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.3, 6), mat(0x8a6b45, 1));
    pole.position.set(mx + dx, 1.15, dz); pole.castShadow = true; meadowGroup.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x9e2b25, side: THREE.DoubleSide, roughness: 0.8 }));
    flag.position.set(mx + dx + 0.44, 2.05, dz); meadowGroup.add(flag);
    pennants.push({ mesh: flag, layer: 1, baseX: mx + dx });
    if (theme.lanterns) { // dusk: a lit lantern hangs on each flag pole
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffa63d, emissiveIntensity: 2.2 }));
      lamp.position.set(mx + dx, 1.78, dz); meadowGroup.add(lamp);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.24, 8), mat(0x46525e, 0.9));
      cap.position.set(mx + dx, 2.02, dz); meadowGroup.add(cap);
    }
  }
  // obstacles in the flight line (z=0): church spire / great tree
  for (const o of level.obstacles) {
    const topY = altY(o.height) + 1.1;
    if (o.kind === 'spire') {
      const g = new THREE.Group();
      const nave = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.1, 2.6), mat(0xe6d7b4, 0.95));
      nave.position.y = 1.05; nave.castShadow = nave.receiveShadow = true; g.add(nave);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.5, 4), mat(0x46525e, 0.9));
      roof.position.y = 2.85; roof.rotation.y = Math.PI / 4; roof.scale.z = 0.76; roof.castShadow = true; g.add(roof);
      const towerH = topY - 2.4;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.5, towerH, 1.5), mat(0xdcc9a2, 0.95));
      tower.position.set(0, 2.4 + towerH / 2, 0); tower.castShadow = true; g.add(tower);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.4, 6), mat(0x3d4a56, 0.85));
      spire.position.y = topY + 1.0; spire.castShadow = true; g.add(spire);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xd9b264, metalness: 0.75, roughness: 0.3 }));
      orb.position.y = topY + 2.35; g.add(orb);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.1),
        new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffb84d, emissiveIntensity: 0.9 }));
      win.position.set(0, 3.4, 0.76); g.add(win); windowMats.push(win.material);
      g.position.set(cellX(o.x), 0, 0); meadowGroup.add(g);
    } else {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, topY * 0.62, 7), mat(0x6b4a2f, 1));
      trunk.position.y = topY * 0.31; trunk.castShadow = true; g.add(trunk);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), mat(0x4d6638, 1));
      crown.position.y = topY * 0.62 + 1.1; crown.scale.y = 1.2; crown.castShadow = true; g.add(crown);
      const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 1), mat(0x5d7a44, 1));
      crown2.position.set(0.9, topY * 0.62 + 0.5, 0.4); crown2.castShadow = true; g.add(crown2);
      g.position.set(cellX(o.x), 0, 0); meadowGroup.add(g);
    }
  }
  // wind mast at the launch field: one pennant per layer, pointing
  // with that layer's wind, length by strength. Readable, no oracle.
  const mastX = cellX(level.start.x) - 4.4;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, altY(MAX_ALT) + 2.6, 7), mat(0x6b4a2f, 1));
  mast.position.set(mastX, (altY(MAX_ALT) + 2.6) / 2, 3.6); mast.castShadow = true; meadowGroup.add(mast);
  for (let alt = 1; alt <= MAX_ALT; alt++) {
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.34),
      new THREE.MeshStandardMaterial({ color: alt % 2 ? 0xf3e5c3 : 0x9e2b25, side: THREE.DoubleSide, roughness: 0.85 }));
    flag.position.set(mastX, altY(alt) + 1.4, 3.6);
    meadowGroup.add(flag);
    pennants.push({ mesh: flag, layer: alt, baseX: mastX, mast: true });
  }
  // launch field marker
  const launch = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.07, 8, 36), mat(0x8a6b45, 0.9));
  launch.rotation.x = Math.PI / 2; launch.position.set(cellX(level.start.x), 0.08, 0);
  meadowGroup.add(launch);
  scene.add(meadowGroup);
  updatePennants(level, 1);
}
function updatePennants(level, turn) {
  const winds = effectiveWinds(level, turn);
  for (const p of pennants) {
    const w = winds[p.layer] || 0;
    const len = 0.45 + Math.abs(w) * 0.42;
    p.mesh.scale.x = len;
    p.mesh.position.x = p.baseX + (w >= 0 ? len / 2 : -len / 2);
    p.mesh.rotation.y = w >= 0 ? 0 : Math.PI;
  }
}

// clouds + streaks drift with each layer's wind (instanced)
const CLOUDS_PER_LAYER = 3;
const cloudMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9),
  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92, emissive: 0x777777 }), MAX_ALT * CLOUDS_PER_LAYER * 3);
const streakMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.07, 0.07),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }), MAX_ALT * 5);
scene.add(cloudMesh, streakMesh);
const clouds = [], streaks = [];
for (let alt = 1; alt <= MAX_ALT; alt++) {
  for (let i = 0; i < CLOUDS_PER_LAYER; i++)
    clouds.push({ alt, x: -24 + srand() * 74, z: -14 + srand() * 16, s: 1.4 + srand() * 1.6 });
  for (let i = 0; i < 5; i++)
    streaks.push({ alt, x: -24 + srand() * 74, z: 2.5 + srand() * 3 });
}
// birds: two-wing silhouettes crossing the valley
const birds = [];
for (let i = 0; i < 5; i++) {
  const b = new THREE.Group();
  const wingGeo = new THREE.PlaneGeometry(0.85, 0.22);
  const wingMat = new THREE.MeshBasicMaterial({ color: 0x3d2c1c, side: THREE.DoubleSide });
  const wl = new THREE.Mesh(wingGeo, wingMat); wl.position.x = -0.42;
  const wr = new THREE.Mesh(wingGeo, wingMat); wr.position.x = 0.42;
  b.add(wl, wr); b.userData = { wl, wr, speed: 1.6 + srand() * 1.2, phase: srand() * 9 };
  b.position.set(-30 + srand() * 70, 15 + srand() * 6, -12 + srand() * 10);
  scene.add(b); birds.push(b);
}

// ---------------- the balloon (authored hero) ----------------
function envelopeTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? '#9e2b25' : '#f3e5c3';
    g.fillRect(i * 32, 0, 32, 256);
    g.fillStyle = 'rgba(61,44,28,.28)'; g.fillRect(i * 32, 0, 2, 256);
  }
  g.fillStyle = '#b08a3e'; g.fillRect(0, 150, 512, 10); g.fillRect(0, 196, 512, 7);
  g.fillStyle = 'rgba(124,31,26,.85)'; g.fillRect(0, 232, 512, 24);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
function wickerTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#a87f4f'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = (x + y) % 2 ? '#8a6b45' : '#c09a63';
    g.fillRect(x * 16 + 1, y * 16 + 1, 14, 14);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; return tex;
}
const balloon = new THREE.Group(); scene.add(balloon);
let flame, envelopeMesh;
{
  envelopeMesh = new THREE.Mesh(new THREE.SphereGeometry(1.72, 36, 26),
    new THREE.MeshStandardMaterial({ map: envelopeTexture(), roughness: 0.62 }));
  envelopeMesh.scale.set(1, 1.14, 1); envelopeMesh.position.y = 3.55;
  envelopeMesh.castShadow = true; balloon.add(envelopeMesh);
  const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.34, 0.7, 14), mat(0x7c1f1a, 0.8));
  throat.position.y = 1.72; balloon.add(throat);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xd9b264, metalness: 0.7, roughness: 0.35 }));
  crown.position.y = 5.55; balloon.add(crown);
  const ropeMat = mat(0x6b4a2f, 1);
  for (const [dx, dz] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.35, 5), ropeMat);
    rope.position.set(dx * 0.82, 1.18, dz * 0.82);
    rope.rotation.z = dx > 0 ? 0.16 : -0.16; rope.rotation.x = dz > 0 ? -0.16 : 0.16;
    balloon.add(rope);
  }
  const basket = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.85, 1.05),
    new THREE.MeshStandardMaterial({ map: wickerTexture(), roughness: 0.95 }));
  basket.position.y = 0.42; basket.castShadow = true; balloon.add(basket);
  const rimB = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.07, 8, 4), mat(0x6b4a2f, 1));
  rimB.rotation.x = Math.PI / 2; rimB.rotation.z = Math.PI / 4; rimB.position.y = 0.86; balloon.add(rimB);
  for (const [i, dx] of [-0.62, 0.62].entries()) {
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), mat(0xcbb26a, 1));
    bag.scale.y = 1.25; bag.position.set(dx, 0.35, 0); bag.castShadow = true;
    bag.name = 'bag' + i; balloon.add(bag);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), mat(0x8a6b45, 0.95));
    crate.position.set(dx * 1.15, 0.95, 0.28); crate.rotation.y = 0.4; crate.castShadow = true;
    crate.name = 'crate' + i; crate.visible = false; balloon.add(crate);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.56), mat(0x5f4630, 1));
    strap.position.copy(crate.position); strap.rotation.y = 0.4; strap.name = 'crate' + i + 's';
    strap.visible = false; balloon.add(strap);
  }
  const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.34, 10),
    new THREE.MeshStandardMaterial({ color: 0xb08a3e, metalness: 0.75, roughness: 0.35 }));
  burner.position.y = 1.12; balloon.add(burner);
  flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.05, 12),
    new THREE.MeshBasicMaterial({ color: 0xffa63d, transparent: true, opacity: 0.92 }));
  flame.position.y = 1.78; flame.visible = false; balloon.add(flame);
  const pennant = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x9e2b25, side: THREE.DoubleSide, roughness: 0.85 }));
  pennant.position.set(0.52, 5.42, 0); pennant.name = 'pennant'; balloon.add(pennant);
}
const blob = new THREE.Mesh(new THREE.CircleGeometry(1.35, 28),
  new THREE.MeshBasicMaterial({ color: 0x2e4020, transparent: true, opacity: 0.34 }));
blob.rotation.x = -Math.PI / 2; blob.position.y = 0.09; scene.add(blob);

// particles: landing dust / vent mist / petal celebration (pooled)
const P_COUNT = 240;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(P_COUNT * 3); const pVel = new Float32Array(P_COUNT * 3);
const pLife = new Float32Array(P_COUNT);
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
  color: 0xf3e5c3, size: 0.22, transparent: true, opacity: 0.9, depthWrite: false }));
particles.frustumCulled = false; scene.add(particles);
let pCursor = 0;
function burst(origin, n, spread, up, color) {
  particles.material.color.set(color);
  for (let k = 0; k < n; k++) {
    const i = pCursor; pCursor = (pCursor + 1) % P_COUNT;
    pPos.set([origin.x, origin.y, origin.z], i * 3);
    pVel.set([(Math.random() - 0.5) * spread, Math.random() * up, (Math.random() - 0.5) * spread], i * 3);
    pLife[i] = 0.7 + Math.random() * 0.8;
  }
}

// ---------------- game state / UI ----------------
let screen = 'menu';            // menu | playing | complete | fail
let overlay = null;             // howto | settings | pause | null
let paused = false;
let levelIndex = 0;
let level = LEVELS[0];
let state = initialState(level);
let anim = null;                // {from, to, t, dur, action, result}
let trauma = 0;
let toastTimer = 0;
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function toast(msg, ms = 2600) {
  const el = $('toast'); el.textContent = msg; el.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
}
const windArrows = (w) => w === 0 ? '· still ·' : (w > 0 ? '→'.repeat(w) : '←'.repeat(-w));
function gaugeHTML() {
  const winds = effectiveWinds(level, state.turnsUsed + 1);
  const frontPending = level.front && state.turnsUsed + 1 < level.front.turn;
  let html = '';
  for (let alt = MAX_ALT; alt >= 1; alt--) {
    const w = winds[alt];
    const cls = w > 0 ? 'fair' : w < 0 ? 'foul' : '';
    const preview = frontPending && level.front.winds[alt] !== w
      ? `<span class="gauge-front">front: ${windArrows(level.front.winds[alt])}</span>` : '';
    html += `<div class="gauge-row${alt === state.alt ? ' current' : ''}">`
      + `<span class="gauge-alt">Layer ${alt}</span>`
      + `<span class="gauge-wind ${cls}">${windArrows(w)}</span>${preview}</div>`;
  }
  return html;
}
function systemsHTML() {
  const chips = [];
  if (level.ballast > 0)
    chips.push(`<span class="system-chip">Ballast ×${state.ballast} — B drops a bag, rise gas-free</span>`);
  if (level.front) {
    const arrived = state.turnsUsed + 1 >= level.front.turn;
    chips.push(arrived
      ? '<span class="system-chip front arrived">The front has arrived — new air</span>'
      : `<span class="system-chip front">Front on turn ${level.front.turn} — in ${level.front.turn - state.turnsUsed - 1} turns</span>`);
  }
  if (level.cargo === 'heavy')
    chips.push('<span class="system-chip cargo">Heavy basket — burn 2 gas, vent 2 layers</span>');
  return chips.join('');
}
function syncBalloonLoad() {
  for (let i = 0; i < 2; i++) {
    const bag = balloon.getObjectByName('bag' + i);
    if (bag) bag.visible = state.ballast > i;
    for (const n of ['crate' + i, 'crate' + i + 's']) {
      const c = balloon.getObjectByName(n);
      if (c) c.visible = level.cargo === 'heavy';
    }
  }
}
function refreshHUD() {
  $('plaque-title').textContent = level.name;
  $('plaque-sub').textContent = `${level.valley} · Meadow ${ROMAN[levelIndex]}`;
  $('plaque-gas').textContent = state.gas;
  $('plaque-turns').textContent = level.turns - state.turnsUsed;
  $('plaque-gas').parentElement.classList.toggle('low', state.gas <= 1);
  $('plaque-turns').parentElement.classList.toggle('low', level.turns - state.turnsUsed <= 3);
  $('gauge').innerHTML = gaugeHTML();
  $('systems').innerHTML = systemsHTML();
  $('reading-bags').classList.toggle('hidden', !(level.ballast > 0));
  $('plaque-bags').textContent = state.ballast;
  $('btn-ballast').classList.toggle('hidden', !(level.ballast > 0));
  syncBalloonLoad();
  $('hint').textContent = level.hint;
}
function refreshMenu() {
  const cards = $('meadow-cards'); cards.innerHTML = '';
  LEVELS.forEach((lv, i) => {
    const locked = !unlockAll && i + 1 > save.unlocked;
    const b = document.createElement('button');
    b.className = 'meadow-card'; b.disabled = locked;
    b.innerHTML = `<div class="card-num">MEADOW ${ROMAN[i]}</div>`
      + `<div class="card-name">${locked ? 'Uncharted' : lv.name}</div>`
      + `<div class="card-meta">${locked ? 'Land the one before it.' : `${lv.valley} · gas ${lv.gas} · ${lv.turns} turns`
        + `${lv.ballast ? ' · ballast' : ''}${lv.front ? ' · front' : ''}${lv.cargo === 'heavy' ? ' · heavy' : ''}`}</div>`
      + (save.ranks[i] ? `<div class="card-rank">${save.ranks[i]}</div>` : '');
    b.addEventListener('click', () => { sfx.tick(); startLevel(i); });
    cards.appendChild(b);
  });
  const next = clamp((unlockAll ? LEVELS.length : save.unlocked) - 1, 0, LEVELS.length - 1);
  const firstUnranked = LEVELS.findIndex((_, i) => !save.ranks[i] && (unlockAll || i < save.unlocked));
  const cont = firstUnranked >= 0 ? firstUnranked : next;
  $('btn-continue').textContent = `Take Flight — Meadow ${ROMAN[cont]}: ${LEVELS[cont].name}`;
  $('btn-continue').onclick = () => { sfx.tick(); startLevel(cont); };
}
function showOverlay(name) {
  overlay = name;
  for (const id of ['howto', 'settings', 'pause']) $(id).classList.toggle('hidden', id !== name);
  paused = name === 'pause';
  if (name) { const first = $(name).querySelector('button, input'); if (first) first.focus(); }
}
function setScreen(next) {
  screen = next;
  $('menu').classList.toggle('hidden', next !== 'menu');
  const inGame = next !== 'menu';
  $('hud').classList.toggle('hidden', !inGame);
  $('controls').classList.toggle('hidden', !inGame);
  $('complete').classList.toggle('hidden', next !== 'complete');
  $('fail').classList.toggle('hidden', next !== 'fail');
}
function placeBalloon() {
  balloon.position.set(cellX(state.x), altY(state.alt) - 0.85, 0);
}
function startLevel(i) {
  levelIndex = clamp(i, 0, LEVELS.length - 1);
  level = LEVELS[levelIndex];
  state = initialState(level); anim = null; trauma = 0;
  buildMeadow(level); placeBalloon(); refreshHUD(); showOverlay(null); setScreen('playing');
  camTarget.set(cellX(state.x) + 3, altY(state.alt) + 1.6, 0);
}
function toMenu() {
  level = LEVELS[levelIndex]; state = initialState(level); anim = null;
  buildMeadow(level); placeBalloon(); refreshMenu(); showOverlay(null); setScreen('menu');
}

function act(action) {
  if (screen !== 'playing') return;
  if (overlay === 'pause' || paused) { toast('Held on the wind — press P to resume.'); sfx.denial(); return; }
  if (anim) { toast('She is still answering the last order — a breath, aeronaut.'); sfx.denial(); return; }
  const r = applyAction(level, state, action);
  if (r.denial) { toast(r.denial, 3400); sfx.denial(); return; }
  const from = balloon.position.clone();
  state = r.state;
  const to = new THREE.Vector3(cellX(state.x), altY(state.alt) - 0.85, 0);
  anim = { from, to, t: 0, dur: 0.62, action, result: r };
  flame.visible = action === 'burn';
  if (action === 'burn') sfx.burn();
  else if (action === 'ballast') {
    sfx.ballast();
    burst(balloon.position.clone().add(new THREE.Vector3(0, 0.2, 0)), 22, 1.2, -0.4, 0xcbb26a);
  } else if (action === 'vent') { sfx.vent(); burst(balloon.position.clone().add(new THREE.Vector3(0, 4.6, 0)), 16, 1.6, 0.7, 0xffffff); }
  else sfx.drift();
  if (level.front && state.turnsUsed === level.front.turn && state.phase === 'flying') {
    sfx.front();
    setTimeout(() => toast('The front arrives — the layers have shifted. Read the gauge anew.', 3200), 650);
  }
  refreshHUD(); updatePennants(level, state.turnsUsed + 1);
}
function finishAnim() {
  const { result } = anim; anim = null; flame.visible = false;
  placeBalloon();
  if (state.phase !== 'done') return;
  const won = state.outcome === 'landed';
  if (won) {
    sfx.thump(); setTimeout(() => sfx.chime(), 180);
    burst(balloon.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 70, 4.4, 3.4, 0xf6d98a);
    if (!settings.flash) trauma = Math.max(trauma, 0.22);
    save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, levelIndex + 2));
    const order = { S: 3, A: 2, B: 1 };
    if (!save.ranks[levelIndex] || order[state.rank] > order[save.ranks[levelIndex]])
      save.ranks[levelIndex] = state.rank;
    persist();
    $('complete-stamp').textContent = state.rank;
    $('complete-text').textContent = `${result.event} Gas to spare: ${state.gas}. `
      + (level.ballast ? `Bags kept: ${state.ballast}. ` : '')
      + `Turns to spare: ${level.turns - state.turnsUsed}. Rank ${state.rank} — sealed in wax.`;
    $('btn-next').classList.toggle('hidden', levelIndex >= LEVELS.length - 1);
    setTimeout(() => setScreen('complete'), 650);
  } else {
    if (state.outcome === 'crashed') { sfx.crash(); trauma = Math.max(trauma, settings.flash ? 0.25 : 0.65); }
    else sfx.thump();
    burst(balloon.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 36, 3, 1.6, 0xd9c9a3);
    $('fail-text').textContent = `${result.event} The meadow was at chart mark ${level.meadow[0]}`
      + `${level.meadow[1] !== level.meadow[0] ? '–' + level.meadow[1] : ''}; you finished at ${state.x}. `
      + 'Restarting is free — the wind keeps no grudges.';
    setTimeout(() => setScreen('fail'), 650);
  }
}

// ---------------- input ----------------
const KEYMAP = {
  ArrowUp: 'burn', KeyW: 'burn', ArrowDown: 'vent', KeyS: 'vent',
  ArrowRight: 'drift', Space: 'drift', KeyB: 'ballast', ArrowLeft: 'ballast',
};
addEventListener('keydown', (e) => {
  if (e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  if (KEYMAP[e.code] && screen === 'playing' && !overlay) { act(KEYMAP[e.code]); return; }
  if (e.code === 'KeyR' && screen !== 'menu') { sfx.tick(); startLevel(levelIndex); }
  else if (e.code === 'KeyP' && screen === 'playing') showOverlay(overlay === 'pause' ? null : 'pause');
  else if (e.code === 'KeyM') toggleMute();
  else if (e.code === 'Escape' && overlay) showOverlay(null);
});
function toggleMute() {
  settings.sound = !settings.sound; persist(); syncSettings();
  $('btn-mute').classList.toggle('muted', !settings.sound);
  toast(settings.sound ? 'Sound on — hear the burner.' : 'Sound off — the valley goes quiet.', 1400);
}
$('btn-burn').addEventListener('click', () => act('burn'));
$('btn-vent').addEventListener('click', () => act('vent'));
$('btn-drift').addEventListener('click', () => act('drift'));
$('btn-ballast').addEventListener('click', () => act('ballast'));
$('btn-restart').addEventListener('click', () => startLevel(levelIndex));
$('btn-pause').addEventListener('click', () => showOverlay(overlay === 'pause' ? null : 'pause'));
$('btn-mute').addEventListener('click', toggleMute);
$('btn-menu').addEventListener('click', toMenu);
$('btn-how').addEventListener('click', () => { sfx.tick(); showOverlay('howto'); });
$('btn-settings').addEventListener('click', () => { sfx.tick(); showOverlay('settings'); });
document.querySelectorAll('.overlay-close').forEach((b) =>
  b.addEventListener('click', () => showOverlay(null)));
$('btn-resume').addEventListener('click', () => showOverlay(null));
$('btn-pause-restart').addEventListener('click', () => startLevel(levelIndex));
$('btn-pause-menu').addEventListener('click', toMenu);
$('btn-next').addEventListener('click', () => startLevel(levelIndex + 1));
$('btn-retry').addEventListener('click', () => startLevel(levelIndex));
$('btn-complete-menu').addEventListener('click', toMenu);
$('btn-fail-retry').addEventListener('click', () => startLevel(levelIndex));
$('btn-fail-menu').addEventListener('click', toMenu);
for (const b of document.querySelectorAll('button'))
  b.addEventListener('mouseenter', () => { if (settings.sound && actx) sfx.tick(); });

// settings wiring
function syncSettings() {
  $('set-shake').value = settings.shake;
  $('set-flash').checked = settings.flash;
  $('set-sound').checked = settings.sound;
  $('set-volume').value = settings.volume;
  $('btn-mute').classList.toggle('muted', !settings.sound);
  if (master) master.gain.value = settings.sound ? settings.volume / 100 * 0.9 : 0;
}
$('set-shake').addEventListener('input', (e) => { settings.shake = +e.target.value; persist(); });
$('set-flash').addEventListener('change', (e) => { settings.flash = e.target.checked; persist(); });
$('set-sound').addEventListener('change', (e) => { settings.sound = e.target.checked; persist(); syncSettings(); });
$('set-volume').addEventListener('input', (e) => { settings.volume = +e.target.value; persist(); syncSettings(); });

// ---------------- main loop ----------------
const camTarget = new THREE.Vector3(3, 7, 0);
const clock = new THREE.Clock();
let elapsed = 0;
const dummy = new THREE.Object3D();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (contextLost) return;
  if (!paused) elapsed += dt;
  const winds = effectiveWinds(level, state.turnsUsed + 1);

  // turn animation: altitude + wind carry, eased, with a settle bob
  if (anim && !paused) {
    anim.t += dt / anim.dur;
    const t = clamp(anim.t, 0, 1);
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    balloon.position.lerpVectors(anim.from, anim.to, ease);
    balloon.position.y += Math.sin(t * Math.PI) * 0.35;
    flame.scale.y = anim.action === 'burn' ? 0.7 + Math.sin(elapsed * 40) * 0.35 : 1;
    if (anim.t >= 1) finishAnim();
  } else if (!paused) {
    const menuPose = screen === 'menu';
    balloon.position.y = (menuPose ? altY(3) + 0.6 : altY(state.alt) - 0.85)
      + Math.sin(elapsed * 1.4) * 0.14;
    balloon.position.x = (menuPose ? cellX(9) : cellX(state.x))
      + Math.sin(elapsed * 0.6) * 0.12;
  }
  const windHere = winds[clamp(state.alt, 1, MAX_ALT)] || 0;
  balloon.rotation.z = lerp(balloon.rotation.z, clamp(-windHere * 0.045, -0.16, 0.16)
    + Math.sin(elapsed * 1.1) * 0.02, 0.06);
  balloon.rotation.y = Math.sin(elapsed * 0.4) * 0.1;
  const pennant = balloon.getObjectByName('pennant');
  if (pennant) { pennant.scale.x = 0.5 + Math.abs(windHere) * 0.3; pennant.rotation.y = windHere < 0 ? Math.PI : 0; }
  blob.position.x = balloon.position.x;
  const blobScale = clamp(1.5 - state.alt * 0.13, 0.55, 1.5);
  blob.scale.setScalar(blobScale);
  blob.material.opacity = clamp(0.38 - state.alt * 0.035, 0.12, 0.38);

  // clouds + streaks tell each layer's wind
  if (!paused) {
    let ci = 0;
    for (const c of clouds) {
      c.x += winds[c.alt] * dt * 1.5;
      if (c.x > 56) c.x = -28; if (c.x < -30) c.x = 54;
      for (let k = 0; k < 3; k++) {
        dummy.position.set(c.x + (k - 1) * c.s * 0.85, altY(c.alt) + 3.4 + (k === 1 ? 0.35 : 0), c.z);
        dummy.scale.set(c.s * (k === 1 ? 1.25 : 0.9), c.s * 0.56, c.s * 0.85);
        dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
        cloudMesh.setMatrixAt(ci++, dummy.matrix);
      }
    }
    cloudMesh.instanceMatrix.needsUpdate = true;
    let si = 0;
    for (const s of streaks) {
      s.x += winds[s.alt] * dt * 3.2;
      if (s.x > 56) s.x = -28; if (s.x < -30) s.x = 54;
      dummy.position.set(s.x, altY(s.alt) + 1.5, s.z);
      dummy.scale.set(0.6 + Math.abs(winds[s.alt]) * 0.9, 1, 1);
      dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
      streakMesh.setMatrixAt(si++, dummy.matrix);
    }
    streakMesh.instanceMatrix.needsUpdate = true;
    for (const b of birds) {
      b.position.x += b.userData.speed * dt;
      if (b.position.x > 58) b.position.x = -34;
      const flap = Math.sin(elapsed * 7 + b.userData.phase) * 0.55;
      b.userData.wl.rotation.z = flap; b.userData.wr.rotation.z = -flap;
    }
    for (let i = 0; i < P_COUNT; i++) {
      if (pLife[i] <= 0) { pPos[i * 3 + 1] = -50; continue; }
      pLife[i] -= dt;
      pVel[i * 3 + 1] -= dt * 1.6;
      pPos[i * 3] += pVel[i * 3] * dt;
      pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt;
      pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
    }
    pGeo.attributes.position.needsUpdate = true;
  }

  // camera: menu drifts over the valley; play follows the balloon
  trauma = Math.max(0, trauma - dt * 1.7);
  const shakeAmp = trauma * trauma * (settings.shake / 100) * 0.55;
  const shake = new THREE.Vector3(
    (Math.random() - 0.5) * shakeAmp, (Math.random() - 0.5) * shakeAmp, 0);
  if (screen === 'menu') {
    const t = elapsed * 0.045;
    camera.position.lerp(new THREE.Vector3(6 + Math.sin(t) * 13, 10.5 + Math.sin(elapsed * 0.23) * 1.6, 30), 0.03);
    camTarget.lerp(new THREE.Vector3(9, 6.5, 0), 0.04);
  } else {
    const focus = new THREE.Vector3(balloon.position.x + 3.4, balloon.position.y + 2.4, 0);
    camTarget.lerp(focus, 0.055);
    const portrait = innerWidth < innerHeight;
    const desired = new THREE.Vector3(
      camTarget.x - (portrait ? 7 : 10.5), camTarget.y + (portrait ? 6.5 : 4.6), portrait ? 34 : 27);
    camera.position.lerp(desired, 0.055);
  }
  camera.position.add(shake);
  camera.lookAt(camTarget);
  sun.position.set(balloon.position.x + theme.sunPos[0], theme.sunPos[1], theme.sunPos[2]);
  sun.target.position.set(balloon.position.x, 0, 0);
  renderer.render(scene, camera);
}

// ---------------- boot + test hook ----------------
buildMeadow(level); placeBalloon(); refreshMenu(); syncSettings();
const startParam = parseInt(params.get('level') || '', 10);
if (startParam >= 1 && startParam <= LEVELS.length && (unlockAll || startParam <= save.unlocked)) {
  startLevel(startParam - 1);
} else {
  setScreen('menu');
}
animate();
window.__aeronaut = {
  version: VERSION,
  state: () => ({
    screen, overlay, paused, levelIndex,
    phase: anim ? 'animating' : state.phase,
    x: state.x, alt: state.alt, gas: state.gas, ballast: state.ballast,
    turnsUsed: state.turnsUsed, turnsLeft: level.turns - state.turnsUsed,
    outcome: state.outcome, rank: state.rank, cargo: level.cargo,
    frontTurn: level.front ? level.front.turn : null,
    unlocked: save.unlocked, ranks: { ...save.ranks },
    settings: { ...settings },
    drawCalls: renderer.info.render.calls,
  }),
  act, start: startLevel, showOverlay,
};
