import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { createCup, objects } from './model.js';

const MAX_STICKERS = 8;
const DEFAULT_STICKER_CM = 4;
const GLAZE_RUN_CM = .3;             // the melt runs about 3 mm in the firing
const PATTERN_FILL = .65;            // how much of its cell a drawn pattern covers
const COLS = 4, ROWS = 3, CELL = 256;

/* ---------------------------------------------------------------- pieces */
// Real heights, measured off the pots, so the studio can talk in centimetres.
const REAL_HEIGHT_CM = { 1: 9.5, 2: 9.0, 3: 10.5, 4: 10.0, 5: 7.5 };

/* ---------------------------------------------------------------- glazes */
// raw: the chalky slurry straight out of the bucket. fired: how it comes out.
const GLAZES = [
  { name: 'Plum',     raw: 0xcfc3cf, fired: 0x7f5f93, note: 'Plum — the one on my fin cup. Breaks paler over edges.' },
  { name: 'Lagoon',   raw: 0xc3d4ce, fired: 0x3f9b92, note: 'Lagoon — the turquoise. Pools very dark where it is thick.' },
  { name: 'Oatmeal',  raw: 0xdcd5c4, fired: 0xcdc3a8, note: 'Oatmeal — the speckled one. Iron specks come through in the firing.' },
  { name: 'Iron',     raw: 0xcdbca9, fired: 0x7a5435, note: 'Iron — the brown tumbler. Goes almost black where it runs.' },
  { name: 'Sage',     raw: 0xd2d3c3, fired: 0x95a37d, note: 'Sage — a thin celadon. The clay shows through on the ridges.' }
];

/* ------------------------------------------------- resist sticker atlas */
const PATTERNS = [
  ['Dot',      c => { c.beginPath(); c.arc(0, 0, 76, 0, 7); c.fill(); }],
  ['Ring',     c => { c.lineWidth = 26; c.beginPath(); c.arc(0, 0, 64, 0, 7); c.stroke(); }],
  ['Star',     c => { poly(c, 5, 88, 38); c.fill(); }],
  ['Heart',    c => { heart(c); c.fill(); }],
  ['Leaf',     c => { leaf(c); c.fill(); }],
  ['Flower',   c => { for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.ellipse(0, -48, 25, 44, 0, 0, 7); c.fill(); c.restore(); } c.beginPath(); c.arc(0, 0, 21, 0, 7); c.fill(); }],
  ['Triangle', c => { c.beginPath(); c.moveTo(0, -82); c.lineTo(74, 60); c.lineTo(-74, 60); c.closePath(); c.fill(); }],
  ['Moon',     c => { c.beginPath(); c.arc(0, 0, 80, 0, 7); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(46, -18, 70, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; }],
  ['Fish',     c => { c.beginPath(); c.ellipse(6, 0, 66, 38, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-52, 0); c.lineTo(-92, -40); c.lineTo(-92, 40); c.closePath(); c.fill(); }],
  ['Paw',      c => { c.beginPath(); c.ellipse(0, 30, 48, 38, 0, 0, 7); c.fill(); for (const [x, y, r] of [[-50, -22, 21], [-18, -52, 22], [20, -52, 22], [52, -22, 21]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }],
  ['Wave',     c => { c.lineWidth = 24; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 60; i++) { const x = -84 + 168 * i / 60; const y = 46 * Math.sin(i / 60 * Math.PI * 2.2); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }],
  ['Cat',      c => {
    c.beginPath(); c.moveTo(-34, 86); c.quadraticCurveTo(-54, 22, -30, -12);
    c.lineTo(34, -12); c.quadraticCurveTo(56, 24, 40, 86); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(4, -44, 42, 35, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(-34, -64); c.lineTo(-27, -104); c.lineTo(2, -73); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(41, -64); c.lineTo(37, -104); c.lineTo(11, -75); c.closePath(); c.fill();
    c.lineWidth = 17; c.lineCap = 'round';
    c.beginPath(); c.moveTo(38, 80); c.quadraticCurveTo(88, 60, 70, 14); c.stroke();
  }]
];
function poly(c, points, outer, inner) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = i / (points * 2) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? inner : outer;
    i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
}
function heart(c) {
  c.beginPath(); c.moveTo(0, 74);
  c.bezierCurveTo(-96, 6, -62, -84, 0, -34);
  c.bezierCurveTo(62, -84, 96, 6, 0, 74);
  c.closePath();
}
function leaf(c) {
  c.beginPath(); c.moveTo(0, -86);
  c.bezierCurveTo(70, -40, 66, 48, 0, 86);
  c.bezierCurveTo(-66, 48, -70, -40, 0, -86);
  c.closePath();
}

const atlasCanvas = document.createElement('canvas');
atlasCanvas.width = COLS * CELL; atlasCanvas.height = ROWS * CELL;
const actx = atlasCanvas.getContext('2d', { willReadFrequently: true });
actx.fillStyle = '#fff'; actx.strokeStyle = '#fff';
const MASKS = [];                                   // 48×48 alpha grids for hit testing
PATTERNS.forEach(([, draw], i) => {
  const col = i % COLS, rowTop = Math.floor(i / COLS);
  actx.save();
  actx.translate(col * CELL + CELL / 2, rowTop * CELL + CELL / 2);
  actx.fillStyle = '#fff'; actx.strokeStyle = '#fff'; actx.lineWidth = 20;
  draw(actx);
  actx.restore();
  const data = actx.getImageData(col * CELL, rowTop * CELL, CELL, CELL).data;
  const m = new Uint8Array(48 * 48);
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
    const sx = Math.floor((x + .5) / 48 * CELL), sy = Math.floor((y + .5) / 48 * CELL);
    m[y * 48 + x] = data[(sy * CELL + sx) * 4 + 3];
  }
  MASKS.push(m);
});
// cell(i) → [column, row counted from the bottom], because the texture is flipped
const cellOf = i => [i % COLS, ROWS - 1 - Math.floor(i / COLS)];
const atlas = new THREE.CanvasTexture(atlasCanvas);
atlas.anisotropy = 8;

/* ------------------------------------------------------------ the shader */
const U = {
  uCupInverse: { value: new THREE.Matrix4() },
  uClayRaw:    { value: new THREE.Color(0xc89471) },
  uClayFired:  { value: new THREE.Color(0xb06d4c) },
  uGlazeRaw:   { value: new THREE.Color(0xcfc3cf) },
  uGlazeFired: { value: new THREE.Color(0x7f5f93) },
  uDip:        { value: 999 },
  uGlazed:     { value: 0 },
  uWet:        { value: 0 },
  uFired:      { value: 0 },
  uRun:        { value: 0 },        // how far the melt creeps down, in model units
  uCount:      { value: 0 },
  uHover:      { value: -1 },
  uAtlas:      { value: atlas },
  uGrid:       { value: new THREE.Vector2(COLS, ROWS) },
  uStickerA:   { value: Array.from({ length: MAX_STICKERS }, () => new THREE.Vector4()) },
  uStickerB:   { value: Array.from({ length: MAX_STICKERS }, () => new THREE.Vector4()) }
};

const clayMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .92, metalness: 0, clearcoat: 1, clearcoatRoughness: .2 });
clayMat.onBeforeCompile = shader => {
  Object.assign(shader.uniforms, U);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      varying vec3 vCupPos; varying vec3 vCupNrm; uniform mat4 uCupInverse;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 cupWorld = modelMatrix * vec4(transformed, 1.0);
      vCupPos = (uCupInverse * cupWorld).xyz;
      vCupNrm = normalize(mat3(uCupInverse) * (mat3(modelMatrix) * objectNormal));`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vCupPos; varying vec3 vCupNrm;
      uniform vec3 uClayRaw, uClayFired, uGlazeRaw, uGlazeFired;
      uniform float uDip, uGlazed, uWet, uFired, uRun;
      uniform int uCount, uHover;
      uniform vec4 uStickerA[${MAX_STICKERS}];
      uniform vec4 uStickerB[${MAX_STICKERS}];
      uniform sampler2D uAtlas; uniform vec2 uGrid;
      float cupHash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float cupTheta = atan(vCupPos.z, vCupPos.x);
      vec2 cupRadial = vec2(vCupPos.x, vCupPos.z);
      // Stickers only take on the outside wall, where the normal points away from the axis.
      float cupOut = step(0.12, dot(normalize(vec2(vCupNrm.x, vCupNrm.z) + 1e-5), normalize(cupRadial + 1e-5)));
      float resist = 0.0, vinyl = 0.0, lift = 0.0;
      for (int i = 0; i < ${MAX_STICKERS}; i++) {
        if (i >= uCount) break;
        vec4 sa = uStickerA[i], sb = uStickerB[i];
        float dth = cupTheta - sa.x; dth = atan(sin(dth), cos(dth));
        vec2 lp = vec2(dth * sa.w, vCupPos.y - sa.y) / sa.z + 0.5;
        if (lp.x < 0.0 || lp.x > 1.0 || lp.y < 0.0 || lp.y > 1.0) continue;
        float al = texture2D(uAtlas, (vec2(sb.x, sb.y) + lp) / uGrid).a * cupOut;
        resist = max(resist, al * sb.w);
        vinyl  = max(vinyl,  al * sb.z);
        if (i == uHover) lift = max(lift, al * sb.z);
      }
      // The dipped line is never perfectly level.
      float cupLine = uDip + 0.017 * sin(cupTheta * 5.0 + 1.1) + 0.009 * sin(cupTheta * 11.0 + 0.4);
      // In the kiln the glaze melts and runs down the pot — further in some places than others.
      float cupDrip = pow(max(0.0, 0.5 + 0.5 * sin(cupTheta * 4.0 + 1.3) * sin(cupTheta * 1.7 + 0.2)), 1.6);
      cupLine -= uRun * uFired * (0.55 + 0.9 * cupDrip);
      float cupGlaze = uGlazed * smoothstep(cupLine - 0.012, cupLine + 0.012, vCupPos.y) * (1.0 - resist);
      float cupGrain = cupHash(floor(vCupPos * 165.0));
      vec3 cupClay = mix(uClayRaw, uClayFired, uFired) * (0.93 + 0.14 * cupGrain);
      vec3 cupGl = mix(uGlazeRaw, uGlazeFired, uFired);
      cupGl *= 1.0 - 0.34 * step(0.988, cupGrain) * uFired;
      cupGl = mix(cupGl, cupGl * 0.82, smoothstep(cupLine + 0.12, cupLine + 0.01, vCupPos.y) * 0.6);
      vec3 cupCol = mix(cupClay, cupGl, cupGlaze);
      cupCol = mix(cupCol, vec3(0.955, 0.945, 0.925), vinyl * 0.94);
      cupCol = mix(cupCol, vec3(0.98, 0.60, 0.33), lift * 0.40);
      diffuseColor.rgb = cupCol;`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float cupUnfired = mix(0.84, 0.30, uWet);
      roughnessFactor = mix(0.93, mix(cupUnfired, 0.17, uFired), cupGlaze);
      roughnessFactor = mix(roughnessFactor, 0.34, vinyl);`)
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      #ifdef USE_CLEARCOAT
        material.clearcoat = cupGlaze * max(uFired, uWet * 0.8) * 0.62;
        material.clearcoatRoughness = mix(0.26, 0.07, uFired);
      #endif`);
};
clayMat.customProgramCacheKey = () => 'pk-glaze-studio';

/* ------------------------------------------------------------- the scene */
const host = document.querySelector('#viewer');
const scene = new THREE.Scene();
const PAPER = new THREE.Color(0xe9e8e1), KILN = new THREE.Color(0x14100d);
scene.background = PAPER.clone();

const camera = new THREE.PerspectiveCamera(32, 1, .01, 200);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
host.append(renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
scene.environment = pmrem.fromScene(room, .04).texture; room.dispose(); pmrem.dispose();

const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(-3, 6, 4);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = key.shadow.camera.bottom = -5; key.shadow.camera.right = key.shadow.camera.top = 5;
key.shadow.bias = -.0002; key.shadow.normalBias = .02; scene.add(key);
const fill = new THREE.DirectionalLight(0xe9f0ff, .9); fill.position.set(4, 3, -3); scene.add(fill);
const ember = new THREE.PointLight(0xff5a14, 0, 18, 2); ember.position.set(0, 1.2, 0); scene.add(ember);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: .10 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.enablePan = false; controls.enableZoom = false;

/* the glaze bucket: a surface disc at y = 0 and a bucket seen from inside */
const bath = new THREE.Group(); bath.visible = false; scene.add(bath);
const liquidMat = new THREE.MeshPhysicalMaterial({ color: 0xcfc3cf, roughness: .28, metalness: 0, clearcoat: .3, clearcoatRoughness: .3, transparent: true, opacity: .93, depthWrite: false, side: THREE.DoubleSide });
const liquid = new THREE.Mesh(new THREE.CircleGeometry(2.05, 72), liquidMat);
liquid.rotation.x = -Math.PI / 2; liquid.renderOrder = 2; bath.add(liquid);
const bucket = new THREE.Mesh(new THREE.CylinderGeometry(2.08, 1.8, 2.7, 72, 1, true),
  new THREE.MeshStandardMaterial({ color: 0x9a9289, roughness: .72, metalness: .08, side: THREE.BackSide }));
bucket.position.y = -1.35; bath.add(bucket);
const bucketFloor = new THREE.Mesh(new THREE.CircleGeometry(1.8, 72), new THREE.MeshStandardMaterial({ color: 0x7d766d, roughness: .8 }));
bucketFloor.rotation.x = -Math.PI / 2; bucketFloor.position.y = -2.7; bath.add(bucketFloor);
const rim = new THREE.Mesh(new THREE.TorusGeometry(2.08, .05, 10, 90),
  new THREE.MeshStandardMaterial({ color: 0x6f6861, roughness: .55, metalness: .25 }));
rim.rotation.x = Math.PI / 2; bath.add(rim);

/* ------------------------------------------------------------ cup fitting */
const cupRoot = new THREE.Group(); scene.add(cupRoot);
const inner = new THREE.Group(); cupRoot.add(inner);
let model = null, unitHeight = 1, worldScale = 1, unitsPerCm = 1, meshes = [], cupRadius = 1.6;

function disposeModel() {
  if (!model) return;
  inner.remove(model);
  model.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  model = null; meshes = [];
}
// Surface decoration that only exists because a piece was already glazed:
// a resist motif or a painted silhouette. In the studio every piece is bare
// bisque, so these come off — the wall has to read as smooth, not carved.
const DECORATION = /resist motif|^Painted /;

function loadCup(id) {
  disposeModel();
  model = createCup(THREE, id, { textures: false });
  const applied = [];
  model.traverse(o => { if (o.isMesh && DECORATION.test(o.name)) applied.push(o); });
  for (const o of applied) { o.removeFromParent(); o.geometry.dispose(); }
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
  model.position.set(-centre.x, -box.min.y, -centre.z);
  inner.add(model);
  unitHeight = size.y;
  cupRadius = size.length() / 2;
  worldScale = 3 / Math.max(size.x, size.y, size.z);
  inner.scale.setScalar(worldScale);
  unitsPerCm = unitHeight / REAL_HEIGHT_CM[id];
  U.uRun.value = GLAZE_RUN_CM * unitsPerCm;
  meshes = [];
  model.traverse(o => { if (o.isMesh) { o.material = clayMat; o.castShadow = true; o.receiveShadow = true; meshes.push(o); } });
  floor.position.y = -.004;
}
const cmToUnits = cm => cm * unitsPerCm / PATTERN_FILL;
const unitsToCm = u => u * PATTERN_FILL / unitsPerCm;

/* ------------------------------------------------------------ framing */
let wantTarget = new THREE.Vector3(0, 1.5, 0), wantDistance = 9, wantFlip = 0, wantLift = 0, viewRadius = 2.1;
function resize() {
  const w = Math.max(host.clientWidth, 1), h = Math.max(host.clientHeight, 1);
  camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
  const half = THREE.MathUtils.degToRad(camera.fov / 2);
  const angle = Math.min(half, Math.atan(Math.tan(half) * camera.aspect));
  wantDistance = viewRadius / Math.sin(angle) * 1.1;
}
function setView(name) {
  if (name === 'bench') {
    wantFlip = 0; wantLift = 0;
    wantTarget.set(0, worldScale * unitHeight / 2, 0);
    viewRadius = worldScale * cupRadius * 1.08;
  } else if (name === 'bath') {
    wantFlip = Math.PI; wantTarget.set(0, -.75, 0); viewRadius = 3.15;
  }
  resize();
}

/* --------------------------------------------------------------- state */
const state = { step: 'pick', cupId: 1, stickers: [], pattern: 0, selected: -1, fromList: false, glaze: 0, dipUnits: 0, fired: false };

function syncStickers() {
  U.uCount.value = state.stickers.length;
  state.stickers.forEach((s, i) => {
    U.uStickerA.value[i].set(s.theta, s.y, s.size, s.radius);
    const [cx, cy] = cellOf(s.pattern);
    U.uStickerB.value[i].set(cx, cy, s.attached ? 1 : 0, s.masked ? 1 : 0);
  });
}
function setGlaze(i) {
  state.glaze = i;
  U.uGlazeRaw.value.setHex(GLAZES[i].raw);
  U.uGlazeFired.value.setHex(GLAZES[i].fired);
  liquidMat.color.setHex(GLAZES[i].raw);
}

/* ----------------------------------------------------------- the panels */
const panels = {}, rail = [...document.querySelectorAll('#steps li')];
for (const el of document.querySelectorAll('.panel-body')) panels[el.id.replace('panel-', '')] = el;
const ORDER = ['pick', 'stickers', 'glaze', 'dip', 'dry', 'peel', 'fire', 'done'];

function go(step) {
  state.step = step;
  for (const k in panels) panels[k].hidden = k !== step;
  const at = ORDER.indexOf(step);
  rail.forEach((li, i) => { li.classList.toggle('now', i === at); li.classList.toggle('done', i < at); });
  document.body.classList.toggle('placing', step === 'stickers');
  document.body.classList.toggle('picking', step === 'peel');
  controls.enabled = true;
  if (step === 'pick' || step === 'stickers' || step === 'glaze') setView('bench');
  if (step === 'dip') setView('bath');
  if (step === 'dry' || step === 'peel' || step === 'fire' || step === 'done') { setView('bench'); wantFlip = 0; }
  const hints = { pick: 'Drag to turn the piece', stickers: 'Turn it, then click where the sticker goes',
    glaze: 'Drag to turn the piece', dip: 'Use the slider to lower it in', dry: 'Hands off',
    peel: 'Click a sticker to pick it out', fire: 'Stand back', done: 'Drag to turn it over' };
  document.querySelector('#hint').textContent = hints[step] || '';
  if (step === 'dry') runDry();
  if (step === 'peel') startPeel();
  if (step === 'done') finish();
}
function toast(message) {
  const t = document.querySelector('#toast');
  t.textContent = message; t.classList.add('show');
  clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('show'), 2200);
}

/* 1 — piece */
document.querySelectorAll('#cup-choices button').forEach(b => b.onclick = () => {
  state.cupId = Number(b.dataset.cup);
  document.querySelectorAll('#cup-choices button').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
  loadCup(state.cupId); setView('bench');
});
document.querySelector('#pick-next').onclick = () => go('stickers');

/* 2 — resist */
const patternBox = document.querySelector('#sticker-patterns');
PATTERNS.forEach(([name], i) => {
  const [cx] = [i % COLS], ry = Math.floor(i / COLS);
  const tile = document.createElement('canvas'); tile.width = tile.height = 64;
  const tctx = tile.getContext('2d');
  tctx.drawImage(atlasCanvas, cx * CELL, ry * CELL, CELL, CELL, 0, 0, 64, 64);
  // white-on-transparent → ink-on-transparent, for the palette thumbnails
  const d = tctx.getImageData(0, 0, 64, 64);
  for (let p = 0; p < d.data.length; p += 4) { d.data[p] = 42; d.data[p + 1] = 38; d.data[p + 2] = 34; }
  tctx.putImageData(d, 0, 0);
  const b = document.createElement('button');
  b.title = name; b.setAttribute('aria-label', name + ' resist');
  b.setAttribute('aria-pressed', String(i === 0));
  b.innerHTML = '<img alt="" src="' + tile.toDataURL() + '">';
  b.onclick = () => {
    state.pattern = i;
    [...patternBox.children].forEach((o, j) => o.setAttribute('aria-pressed', String(j === i)));
    if (state.selected >= 0 && state.fromList) { state.stickers[state.selected].pattern = i; syncStickers(); refreshStickerUI(); }
  };
  patternBox.append(b);
});
const sizeWrap = document.querySelector('#size-wrap'), sizeInput = document.querySelector('#size');
function refreshStickerUI() {
  document.querySelector('#sticker-count').textContent = state.stickers.length + ' of ' + MAX_STICKERS + ' placed';
  const list = document.querySelector('#placed-list'); list.textContent = '';
  state.stickers.forEach((s, i) => {
    const li = document.createElement('li');
    li.dataset.sel = String(i === state.selected);
    li.append(PATTERNS[s.pattern][0] + ' ' + unitsToCm(s.size).toFixed(1) + ' cm');
    const x = document.createElement('button');
    x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'Remove ' + PATTERNS[s.pattern][0]);
    x.onclick = e => { e.stopPropagation(); state.stickers.splice(i, 1); state.selected = -1; syncStickers(); refreshStickerUI(); };
    li.onclick = () => { state.selected = i; state.fromList = true; sizeInput.value = String(Math.round(unitsToCm(s.size) * 100)); refreshStickerUI(); };
    li.append(x); list.append(li);
  });
  sizeWrap.hidden = state.selected < 0;
  if (state.selected >= 0) document.querySelector('#size-val').textContent = unitsToCm(state.stickers[state.selected].size).toFixed(1) + ' cm';
}
sizeInput.oninput = () => {
  if (state.selected < 0) return;
  state.stickers[state.selected].size = cmToUnits(Number(sizeInput.value) / 100);
  syncStickers(); refreshStickerUI();
};
document.querySelector('#stickers-next').onclick = () => { state.selected = -1; syncStickers(); go('glaze'); };
document.querySelector('#stickers-skip').onclick = () => { state.stickers = []; state.selected = -1; syncStickers(); refreshStickerUI(); go('glaze'); };

/* 3 — glaze */
const swatchBox = document.querySelector('#glaze-swatches');
GLAZES.forEach((g, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.setAttribute('aria-pressed', String(i === 0)); b.setAttribute('aria-label', g.name + ' glaze');
  b.innerHTML = '<span class="pot" style="background:#' + g.fired.toString(16).padStart(6, '0') + '"></span><span class="nm">' + g.name + '</span>';
  b.onclick = () => {
    setGlaze(i);
    [...swatchBox.children].forEach((o, j) => o.setAttribute('aria-pressed', String(j === i)));
    document.querySelector('#glaze-note').textContent = g.note;
  };
  swatchBox.append(b);
});
document.querySelector('#glaze-next').onclick = () => { bath.visible = true; go('dip'); updateDip(); };

/* 4 — dip */
const dipInput = document.querySelector('#dip');
function updateDip() {
  const maxCm = REAL_HEIGHT_CM[state.cupId] * .97;
  const inCm = Number(dipInput.value) / 100 * maxCm;            // how far the rim is under
  const bareCm = Math.max(0, REAL_HEIGHT_CM[state.cupId] - inCm);
  state.dipUnits = bareCm * unitsPerCm;
  document.querySelector('#dip-val').textContent = inCm.toFixed(1) + ' cm in';
  document.querySelector('#base-val').textContent = bareCm.toFixed(1) + ' cm';
  const warn = document.querySelector('#dip-warn'), ok = document.querySelector('#dip-ok'), btn = document.querySelector('#dip-go');
  const tooDeep = bareCm < .5, tooShallow = inCm < .8;
  warn.hidden = !(tooDeep || tooShallow); ok.hidden = tooDeep || tooShallow;
  if (tooDeep) warn.textContent = 'Too deep. In the kiln the glaze melts and runs about 3 mm further down, onto the foot and then onto the shelf, and the pot is stuck there forever — leave at least 0.5 cm of dry base.';
  else if (tooShallow) warn.textContent = 'Barely wet. Lower it in far enough to be worth firing.';
  btn.disabled = tooDeep || tooShallow;
  // Upside down above the bucket: the surface of the glaze sits at y = 0.
  wantLift = worldScale * state.dipUnits;
  U.uDip.value = state.dipUnits;
}
dipInput.oninput = updateDip;
document.querySelector('#dip-go').onclick = () => {
  U.uGlazed.value = 1; U.uWet.value = 1;
  for (const s of state.stickers) s.masked = s.attached;
  syncStickers();
  dipInput.disabled = true;
  lift(1.1).then(() => { bath.visible = false; dipInput.disabled = false; go('dry'); });
};
// Raise the pot clear of the bucket, then set it back on the bench.
function lift(seconds) {
  return new Promise(resolve => {
    const from = wantLift, start = performance.now();
    (function tick(now) {
      const t = Math.min(1, (now - start) / (seconds * 1000));
      wantLift = from + (worldScale * unitHeight + 1.6) * Math.sin(t * Math.PI * .5);
      if (t < 1) requestAnimationFrame(tick); else resolve();
    })(start);
  });
}

/* 5 — dry */
function runDry() {
  const bar = document.querySelector('#dry-bar'), label = document.querySelector('#dry-timer'), start = performance.now();
  (function tick(now) {
    const t = Math.min(1, (now - start) / 3000);
    bar.style.width = (t * 100) + '%';
    label.textContent = String(Math.max(0, Math.ceil(3 - t * 3)));
    U.uWet.value = 1 - t;
    if (t < 1) requestAnimationFrame(tick);
    else { U.uWet.value = 0; go(state.stickers.length ? 'peel' : 'fire'); }
  })(start);
}

/* 6 — peel */
function startPeel() { refreshPeel(); }
function refreshPeel() {
  const left = state.stickers.filter(s => s.attached).length;
  document.querySelector('#peel-count').textContent = left === 0 ? 'All out' : left + (left === 1 ? ' sticker left' : ' stickers left');
  document.querySelector('#peel-next').disabled = left > 0;
}
document.querySelector('#peel-next').onclick = () => go('fire');

/* 7 — fire */
document.querySelector('#fire-go').onclick = () => {
  const btn = document.querySelector('#fire-go'); btn.disabled = true;
  const bar = document.querySelector('#fire-bar'), label = document.querySelector('#fire-timer'), start = performance.now();
  controls.autoRotate = true; controls.autoRotateSpeed = 1.6;
  (function tick(now) {
    const t = Math.min(1, (now - start) / 3000);
    bar.style.width = (t * 100) + '%';
    label.textContent = String(Math.max(0, Math.ceil(3 - t * 3)));
    const heat = Math.sin(Math.min(1, t / .82) * Math.PI);          // up and back down
    scene.background.copy(PAPER).lerp(KILN, heat);
    ember.intensity = heat * 46;
    clayMat.emissive.setRGB(heat * .85, heat * .26, heat * .05);
    U.uFired.value = THREE.MathUtils.smoothstep(t, .22, .80);
    inner.scale.setScalar(worldScale * (1 - .035 * U.uFired.value));  // clay shrinks in the firing
    if (t < 1) requestAnimationFrame(tick);
    else {
      scene.background.copy(PAPER); ember.intensity = 0; clayMat.emissive.setRGB(0, 0, 0);
      U.uFired.value = 1; controls.autoRotate = false; btn.disabled = false; go('done');
    }
  })(start);
};

/* 8 — done */
function finish() {
  const g = GLAZES[state.glaze], piece = objects.find(o => o.id === state.cupId);
  const peeled = state.stickers.length;
  document.querySelector('#done-text').textContent =
    piece.name + ' in ' + g.name.toLowerCase() + (peeled ? ', with ' + peeled + ' resist ' + (peeled === 1 ? 'shape' : 'shapes') + ' in bare clay' : '') +
    '. The melt ran 3 mm down in the firing, leaving ' + Math.max(0, state.dipUnits / unitsPerCm - GLAZE_RUN_CM).toFixed(1) +
    ' cm of dry foot. Turn it over and look at how the glaze pooled and dripped above the base.';
}
document.querySelector('#download').onclick = () => {
  const w = host.clientWidth, h = host.clientHeight, big = 1800;
  renderer.setSize(big, Math.round(big * h / w), false);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/jpeg', .92);
  renderer.setSize(w, h);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pk-glaze-' + objects.find(o => o.id === state.cupId).file + '-' + GLAZES[state.glaze].name.toLowerCase() + '.jpg';
  a.click();
  toast('Saved as a JPEG');
};
document.querySelector('#restart').onclick = () => {
  state.stickers = []; state.selected = -1; state.dipUnits = 0; state.pattern = 0;
  U.uGlazed.value = 0; U.uWet.value = 0; U.uFired.value = 0; U.uDip.value = 999;
  syncStickers(); refreshStickerUI();
  dipInput.value = '0'; bath.visible = false;
  document.querySelector('#fire-bar').style.width = '0'; document.querySelector('#dry-bar').style.width = '0';
  document.querySelector('#fire-timer').textContent = '3'; document.querySelector('#dry-timer').textContent = '3';
  loadCup(state.cupId); go('pick');
};

/* --------------------------------------------------- clicking on the pot */
const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
let downAt = null;
function hit(event) {
  const r = renderer.domElement.getBoundingClientRect();
  pointer.set((event.clientX - r.left) / r.width * 2 - 1, -(event.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(pointer, camera);
  const found = ray.intersectObjects(meshes, false)[0];
  if (!found) return null;
  const local = inner.worldToLocal(found.point.clone());
  const normal = found.face.normal.clone();                       // meshes are unrotated inside `inner`
  const radius = Math.hypot(local.x, local.z);
  const outward = (normal.x * local.x + normal.z * local.z) / (Math.hypot(normal.x, normal.z) * radius || 1);
  return { local, radius, outward, theta: Math.atan2(local.z, local.x) };
}
function stickerAt(h) {
  for (let i = state.stickers.length - 1; i >= 0; i--) {
    const s = state.stickers[i];
    if (!s.attached) continue;
    let d = h.theta - s.theta; d = Math.atan2(Math.sin(d), Math.cos(d));
    const lx = (d * s.radius) / s.size + .5, ly = (h.local.y - s.y) / s.size + .5;
    if (lx < 0 || lx > 1 || ly < 0 || ly > 1) continue;
    const mx = Math.min(47, Math.floor(lx * 48)), my = Math.min(47, Math.floor((1 - ly) * 48));
    if (MASKS[s.pattern][my * 48 + mx] > 110) return i;
  }
  return -1;
}
renderer.domElement.addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y), held = performance.now() - downAt.t;
  downAt = null;
  if (moved > 6 || held > 600) return;                            // that was a drag, not a click
  const h = hit(e); if (!h) return;
  if (state.step === 'stickers') {
    if (h.outward < .15) { toast('Stickers only go on the outside wall'); return; }
    if (state.stickers.length >= MAX_STICKERS) { toast('Eight is plenty'); return; }
    state.stickers.push({ theta: h.theta, y: h.local.y, size: cmToUnits(DEFAULT_STICKER_CM), radius: h.radius, pattern: state.pattern, attached: true, masked: false });
    state.selected = state.stickers.length - 1; state.fromList = false;
    sizeInput.value = String(DEFAULT_STICKER_CM * 100);
    syncStickers(); refreshStickerUI();
  } else if (state.step === 'peel') {
    const i = stickerAt(h);
    if (i < 0) { toast('Click right on a sticker'); return; }
    state.stickers[i].attached = false; U.uHover.value = -1;
    syncStickers(); refreshPeel();
    toast(state.stickers.filter(s => s.attached).length ? 'One off' : 'All of them out');
  }
});
renderer.domElement.addEventListener('pointermove', e => {
  if (state.step !== 'peel') { U.uHover.value = -1; return; }
  const h = hit(e);
  U.uHover.value = h ? stickerAt(h) : -1;
});

/* ----------------------------------------------------------------- loop */
window.addEventListener('error', e => { const el = document.querySelector('#error'); el.hidden = false; el.textContent = 'Something went wrong in the studio: ' + e.message; });
try {
  loadCup(1); setGlaze(0); setView('bench'); resize();
  camera.position.set(.30, .24, 1).normalize().multiplyScalar(wantDistance);
  controls.target.copy(wantTarget); controls.update();
  new ResizeObserver(resize).observe(host);
  refreshStickerUI(); go('pick');
  document.querySelector('#loading').hidden = true;
  renderer.setAnimationLoop(() => {
    cupRoot.rotation.x += (wantFlip - cupRoot.rotation.x) * .12;
    cupRoot.position.y += (wantLift - cupRoot.position.y) * .14;
    controls.target.lerp(wantTarget, .12);
    const d = camera.position.distanceTo(controls.target);
    if (Math.abs(d - wantDistance) > .01) camera.position.sub(controls.target).setLength(d + (wantDistance - d) * .12).add(controls.target);
    controls.update();
    cupRoot.updateWorldMatrix(true, true);
    U.uCupInverse.value.copy(inner.matrixWorld).invert();
    floor.visible = camera.position.y > floor.position.y + .05 && !bath.visible;
    renderer.render(scene, camera);
  });
} catch (error) {
  document.querySelector('#loading').hidden = true;
  const el = document.querySelector('#error'); el.hidden = false;
  el.textContent = 'Unable to open the studio: ' + error.message;
  console.error(error);
}
