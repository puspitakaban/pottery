import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { createCup, objects } from './model.js';

const MAX_STICKERS = 8;
const DEFAULT_STICKER_CM = 4;
const GLAZE_RUN_CM = .3;             // the melt runs about 3 mm in the firing
const PATTERN_FILL = .65;            // how much of its cell a drawn pattern covers
const COLS = 3, ROWS = 3, CELL = 256;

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
  ['Circle',  c => { c.beginPath(); c.arc(0, 0, 82, 0, 7); c.fill(); }],
  ['Square',  c => { c.beginPath(); c.roundRect(-78, -78, 156, 156, 26); c.fill(); }],
  ['Star',    c => { c.lineJoin = 'round'; c.lineWidth = 36; poly(c, 5, 72, 32); c.stroke(); c.fill(); }],
  ['Flower',  c => { for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * Math.PI * 2 / 5); c.beginPath(); c.ellipse(0, -54, 28, 46, 0, 0, 7); c.fill(); c.restore(); } c.beginPath(); c.arc(0, 0, 21, 0, 7); c.fill(); }],
  ['Heart',   c => { heart(c); c.fill(); }],
  ['Paw',     c => {
    for (const [x, y, rx, ry, a] of [[-58, -36, 24, 32, -.3], [0, -62, 25, 33, 0], [58, -36, 24, 32, .3]]) {
      c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill();
    }
    c.beginPath(); c.ellipse(0, 46, 60, 48, 0, 0, 7); c.fill();
  }],
  ['Cat sitting', c => {
    c.beginPath(); c.moveTo(-34, 86); c.quadraticCurveTo(-54, 22, -30, -12);   // body
    c.lineTo(34, -12); c.quadraticCurveTo(56, 24, 40, 86); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(4, -44, 42, 35, 0, 0, 7); c.fill();               // head
    c.beginPath(); c.moveTo(-34, -64); c.lineTo(-27, -104); c.lineTo(2, -73); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(41, -64); c.lineTo(37, -104); c.lineTo(11, -75); c.closePath(); c.fill();
    c.lineWidth = 17; c.lineCap = 'round';                                     // tail
    c.beginPath(); c.moveTo(38, 80); c.quadraticCurveTo(88, 60, 70, 14); c.stroke();
  }],
  ['Cat walking', c => {
    c.beginPath(); c.ellipse(-8, 8, 68, 32, 0, 0, 7); c.fill();                // body
    c.beginPath(); c.arc(68, -20, 30, 0, 7); c.fill();                         // head
    c.beginPath(); c.moveTo(48, -40); c.lineTo(44, -76); c.lineTo(76, -50); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(82, -44); c.lineTo(94, -74); c.lineTo(96, -36); c.closePath(); c.fill();
    c.lineWidth = 21; c.lineCap = 'round';                                     // legs
    for (const [x, dx] of [[-54, -8], [-22, 4], [24, -4], [52, 8]]) { c.beginPath(); c.moveTo(x, 28); c.lineTo(x + dx, 82); c.stroke(); }
    c.lineWidth = 16;                                                          // tail
    c.beginPath(); c.moveTo(-70, 2); c.quadraticCurveTo(-108, -26, -84, -68); c.stroke();
  }],
  ['Cat face', c => {
    c.beginPath();
    c.moveTo(-84, -40); c.lineTo(-60, -104); c.lineTo(-22, -60);
    c.quadraticCurveTo(0, -66, 22, -60);
    c.lineTo(60, -104); c.lineTo(84, -40);
    c.bezierCurveTo(102, -4, 90, 56, 42, 78);
    c.bezierCurveTo(12, 92, -12, 92, -42, 78);
    c.bezierCurveTo(-90, 56, -102, -4, -84, -40);
    c.closePath(); c.fill();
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
  uWaxOn:      { value: 0 },
  uHeat:       { value: 0 },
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
      uniform float uDip, uGlazed, uWet, uFired, uRun, uWaxOn, uHeat;
      uniform int uCount, uHover;
      uniform vec4 uStickerA[${MAX_STICKERS}];
      uniform vec4 uStickerB[${MAX_STICKERS}];
      uniform sampler2D uAtlas; uniform vec2 uGrid;
      float cupHash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float cupTheta = atan(vCupPos.z, vCupPos.x);
      vec2 cupRadial = vec2(vCupPos.x, vCupPos.z);
      // Is this the outside wall? Only where the normal genuinely points away from
      // the axis. On the inner floor and the underside the normal is vertical, so
      // its radial part is noise — those must not read as outside.
      vec2 cupNormalRadial = vec2(vCupNrm.x, vCupNrm.z);
      float cupRadialPart = length(cupNormalRadial);
      float cupFacing = cupRadialPart > 1e-3
        ? dot(cupNormalRadial / cupRadialPart, normalize(cupRadial + 1e-5)) : 0.0;
      float cupOut = step(0.12, cupFacing) * step(0.25, cupRadialPart);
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
      float cupAbove = smoothstep(cupLine - 0.012, cupLine + 0.012, vCupPos.y);
      // The cavity is glazed from the rim to the floor; only the outside and the
      // foot are waxed, so only they stay bare below the line.
      float cupInside = (1.0 - cupOut) * step(-0.3, vCupNrm.y);
      float cupGlaze = uGlazed * (1.0 - resist) * max(cupInside, cupAbove);
      float cupGrain = cupHash(floor(vCupPos * 165.0));
      vec3 cupClay = mix(uClayRaw, uClayFired, uFired) * (0.93 + 0.14 * cupGrain);
      vec3 cupGl = mix(uGlazeRaw, uGlazeFired, uFired);
      cupGl *= 1.0 - 0.34 * step(0.988, cupGrain) * uFired;
      cupGl = mix(cupGl, cupGl * 0.82, smoothstep(cupLine + 0.12, cupLine + 0.01, vCupPos.y) * 0.6);
      vec3 cupCol = mix(cupClay, cupGl, cupGlaze);
      // Wax sits on the bare clay below the line until the firing burns it off.
      float cupWax = uWaxOn * (1.0 - cupAbove) * (1.0 - cupInside) * (1.0 - uFired);
      cupCol = mix(cupCol, mix(cupCol, vec3(0.94, 0.84, 0.56), 0.58), cupWax);
      // a crisp brushed edge where the wax stops
      cupCol *= 1.0 - 0.18 * uWaxOn * (1.0 - uFired) * (1.0 - cupInside) *
        (1.0 - smoothstep(0.0, 0.016, abs(vCupPos.y - cupLine)));
      cupCol = mix(cupCol, vec3(0.07, 0.07, 0.08), vinyl * 0.96);
      cupCol = mix(cupCol, vec3(0.96, 0.42, 0.10), lift * 0.5);
      // at temperature the colour of the clay stops mattering: it is just hot
      diffuseColor.rgb = mix(cupCol, cupCol * 0.18, uHeat);`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float cupUnfired = mix(0.84, 0.30, uWet);
      roughnessFactor = mix(0.93, mix(cupUnfired, 0.17, uFired), cupGlaze);
      roughnessFactor = mix(roughnessFactor, 0.30, cupWax);
      roughnessFactor = mix(roughnessFactor, 0.38, vinyl);`)
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      #ifdef USE_CLEARCOAT
        material.clearcoat = cupGlaze * max(uFired, uWet * 0.8) * 0.62;
        material.clearcoatRoughness = mix(0.26, 0.07, uFired);
      #endif`);
};
clayMat.customProgramCacheKey = () => 'pk-glaze-studio';

const wait = ms => new Promise(r => setTimeout(r, ms));
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
function tween(seconds, apply) {
  return new Promise(resolve => {
    const start = performance.now();
    (function tick(now) {
      const t = Math.min(1, (now - start) / (seconds * 1000));
      apply(t);
      if (t < 1) requestAnimationFrame(tick); else resolve();
    })(start);
  });
}

/* ------------------------------------------------------------- the scene */
const host = document.querySelector('#viewer');
const scene = new THREE.Scene();
const PAPER = new THREE.Color(0xeae2b7), KILN = new THREE.Color(0x061822);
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
const liquid = new THREE.Mesh(new THREE.CircleGeometry(2.46, 72), liquidMat);
liquid.rotation.x = -Math.PI / 2; liquid.renderOrder = 2; bath.add(liquid);
const bucket = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.16, 3.7, 72, 1, true),
  new THREE.MeshStandardMaterial({ color: 0x9a9289, roughness: .72, metalness: .08, side: THREE.BackSide }));
bucket.position.y = -1.85; bath.add(bucket);
const bucketFloor = new THREE.Mesh(new THREE.CircleGeometry(2.16, 72), new THREE.MeshStandardMaterial({ color: 0x7d766d, roughness: .8 }));
bucketFloor.rotation.x = -Math.PI / 2; bucketFloor.position.y = -3.7; bath.add(bucketFloor);
const rim = new THREE.Mesh(new THREE.TorusGeometry(2.5, .06, 10, 90),
  new THREE.MeshStandardMaterial({ color: 0x6f6861, roughness: .55, metalness: .25 }));
rim.rotation.x = Math.PI / 2; bath.add(rim);

/* a toothpick, for picking the stickers back off */
const toothpick = new THREE.Group();
{
  const wood = new THREE.MeshStandardMaterial({ color: 0xd8b98a, roughness: .78 });
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(.014, .05, 1.25, 14), wood);
  stick.position.y = .625;
  toothpick.add(stick);
}
toothpick.visible = false; scene.add(toothpick);

/* the glow the pot throws off at top temperature */
const glowCanvas = document.createElement('canvas');
glowCanvas.width = glowCanvas.height = 256;
{
  const c = glowCanvas.getContext('2d'), grad = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(.25, 'rgba(255,190,90,.75)');
  grad.addColorStop(.6, 'rgba(255,110,20,.25)');
  grad.addColorStop(1, 'rgba(255,80,0,0)');
  c.fillStyle = grad; c.fillRect(0, 0, 256, 256);
}
const glow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: new THREE.CanvasTexture(glowCanvas), color: 0xff8a2a, transparent: true, opacity: 0,
  blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
glow.scale.set(11, 11, 1); glow.renderOrder = -1; scene.add(glow);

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
    wantFlip = Math.PI; wantLift = worldScale * unitHeight + .9;
    wantTarget.set(0, -1.05, 0); viewRadius = 4.35;
  }
  resize();
}

/* --------------------------------------------------------------- state */
const state = { step: 'pick', cupId: 1, stickers: [], pattern: 0, selected: -1, fromList: false, glaze: 0, waxCm: .8, busy: false };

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
const ORDER = ['pick', 'stickers', 'wax', 'dip', 'dry', 'peel', 'fire', 'done'];

function go(step) {
  state.step = step;
  for (const k in panels) panels[k].hidden = k !== step;
  const at = ORDER.indexOf(step);
  rail.forEach((li, i) => { li.classList.toggle('now', i === at); li.classList.toggle('done', i < at); });
  document.body.classList.toggle('placing', step === 'stickers');
  document.body.classList.toggle('picking', step === 'peel');
  controls.enabled = true;
  if (step !== 'dip') { setView('bench'); bath.visible = false; }
  toothpick.visible = step === 'peel';
  for (const a of document.querySelectorAll('.stage-arrow')) a.hidden = step !== 'pick';
  U.uWaxOn.value = ORDER.indexOf(step) >= ORDER.indexOf('wax') ? 1 : 0;
  if (step === 'wax') updateWax();
  const hints = { pick: 'Drag to turn the piece', stickers: 'Click to place, drag to move',
    wax: 'Drag to turn the piece', dip: 'Straight under and out', dry: 'Hands off',
    peel: 'Click a sticker to flick it off', fire: 'Stand back', done: 'Drag to turn it over' };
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
function showCup(id) {
  state.cupId = ((id - 1 + objects.length) % objects.length) + 1;
  loadCup(state.cupId); setView('bench'); updateWax();
}
document.querySelector('#cup-prev').onclick = () => showCup(state.cupId - 1);
document.querySelector('#cup-next').onclick = () => showCup(state.cupId + 1);
document.querySelector('#pick-next').onclick = () => go('stickers');

/* 2 — resist */
const patternBox = document.querySelector('#sticker-patterns');
// A crossed-out tile, drawn to match the pattern thumbnails: pick it for a bare piece.
function noneThumb() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.strokeStyle = '#2a2622'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.arc(32, 32, 20, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(18, 46); g.lineTo(46, 18); g.stroke();
  return c.toDataURL();
}
function patternThumb(i) {
  const cx = i % COLS, ry = Math.floor(i / COLS);
  const tile = document.createElement('canvas'); tile.width = tile.height = 64;
  const tctx = tile.getContext('2d');
  tctx.drawImage(atlasCanvas, cx * CELL, ry * CELL, CELL, CELL, 0, 0, 64, 64);
  // white-on-transparent → ink-on-transparent, for the palette thumbnails
  const d = tctx.getImageData(0, 0, 64, 64);
  for (let p = 0; p < d.data.length; p += 4) { d.data[p] = 42; d.data[p + 1] = 38; d.data[p + 2] = 34; }
  tctx.putImageData(d, 0, 0);
  return tile.toDataURL();
}
function markPatterns() {
  [...patternBox.children].forEach(o => o.setAttribute('aria-pressed', String(Number(o.dataset.pattern) === state.pattern)));
}
function choosePattern(i) {
  state.pattern = i;
  markPatterns();
  if (i < 0) {                                   // no sticker: clear the piece and wait
    state.stickers = []; state.selected = -1; syncStickers(); refreshStickerUI();
    return;
  }
  if (state.selected >= 0 && state.fromList) { state.stickers[state.selected].pattern = i; syncStickers(); refreshStickerUI(); }
}
[['No sticker', -1], ...PATTERNS.map(([name], i) => [name, i])].forEach(([name, i]) => {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.pattern = String(i);
  b.title = name; b.setAttribute('aria-label', i < 0 ? 'No sticker' : name + ' resist');
  b.setAttribute('aria-pressed', String(i === 0));
  b.innerHTML = '<img alt="" src="' + (i < 0 ? noneThumb() : patternThumb(i)) + '">';
  b.onclick = () => choosePattern(i);
  patternBox.append(b);
});
const sizeWrap = document.querySelector('#size-wrap'), sizeInput = document.querySelector('#size');
function refreshStickerUI() {
  const list = document.querySelector('#placed-list'); list.textContent = '';
  state.stickers.forEach((s, i) => {
    const li = document.createElement('li');
    li.dataset.sel = String(i === state.selected);
    li.append(PATTERNS[s.pattern][0]);
    const x = document.createElement('button');
    x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'Remove ' + PATTERNS[s.pattern][0]);
    x.onclick = e => { e.stopPropagation(); state.stickers.splice(i, 1); state.selected = -1; syncStickers(); refreshStickerUI(); };
    li.onclick = () => { state.selected = i; state.fromList = true; sizeInput.value = String(Math.round(unitsToCm(s.size) * 100)); refreshStickerUI(); };
    li.append(x); list.append(li);
  });
  sizeWrap.hidden = state.selected < 0;
}
sizeInput.oninput = () => {
  if (state.selected < 0) return;
  state.stickers[state.selected].size = cmToUnits(Number(sizeInput.value) / 100);
  syncStickers(); refreshStickerUI();
};
document.querySelector('#stickers-next').onclick = () => { state.selected = -1; refreshStickerUI(); go('wax'); };

/* 3 — wax the foot */
const waxInput = document.querySelector('#wax');
function updateWax() {
  state.waxCm = Number(waxInput.value) / 100;
  U.uDip.value = state.waxCm * unitsPerCm;
  document.querySelector('#wax-val').textContent = state.waxCm.toFixed(1) + ' cm';
  const warn = document.querySelector('#wax-warn'), ok = document.querySelector('#wax-ok');
  const thin = state.waxCm < .5, thick = state.waxCm > REAL_HEIGHT_CM[state.cupId] * .45;
  warn.hidden = !(thin || thick); ok.hidden = thin || thick;
  if (thin) warn.textContent = 'Not enough. The melt runs about 3 mm down in the kiln, so a band this thin '
    + 'ends up glazed to the shelf — give the foot at least 0.5 cm.';
  else if (thick) warn.textContent = 'That is a lot of bare pot. It will fire fine, it will just look like '
    + 'you ran out of glaze.';
  document.querySelector('#wax-next').disabled = thin;
}
waxInput.oninput = updateWax;
document.querySelector('#wax-next').onclick = () => go('dip');

/* 4 — pick a bucket and dunk it */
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
document.querySelector('#dip-go').onclick = async () => {
  if (state.busy) return;
  state.busy = true;
  const button = document.querySelector('#dip-go'); button.disabled = true;
  controls.enabled = false;
  bath.visible = true; setView('bath');
  await wait(760);                                             // let it turn over above the bucket
  const hover = wantLift, under = -worldScale * 0.55;          // fully below the surface
  await tween(.95, t => { wantLift = hover + (under - hover) * ease(t); });
  await wait(420);
  U.uGlazed.value = 1; U.uWet.value = 1;
  for (const s of state.stickers) s.masked = s.attached;
  syncStickers();
  await tween(1.15, t => { wantLift = under + (hover + 1.4 - under) * ease(t); });
  await wait(260);
  bath.visible = false; button.disabled = false; controls.enabled = true; state.busy = false;
  go('dry');
};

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

/* 6 — peel, with a toothpick */
const UP = new THREE.Vector3(0, 1, 0);
const pickTarget = { position: new THREE.Vector3(2.6, 2.4, 2.2), quaternion: new THREE.Quaternion() };
let pickHeld = false;

function stickerAnchor(s) {
  const local = new THREE.Vector3(s.radius * Math.cos(s.theta), s.y, s.radius * Math.sin(s.theta));
  const point = inner.localToWorld(local);
  const dir = new THREE.Vector3(Math.cos(s.theta), 0, Math.sin(s.theta)).transformDirection(inner.matrixWorld).normalize();
  return { point, dir };
}
function aimPick(point, dir, gap, tilt = 0) {
  // held at a diagonal, up and across the surface, so it never reads end-on
  const across = new THREE.Vector3().crossVectors(UP, dir).normalize();
  const aim = dir.clone().addScaledVector(UP, .8).addScaledVector(across, .42).normalize();
  if (tilt) aim.addScaledVector(UP, tilt).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, aim);
  return { position: point.clone().addScaledVector(dir, gap), quaternion: q };
}
function restPick() {
  const dir = new THREE.Vector3(.62, 0, .78).normalize();
  return aimPick(new THREE.Vector3(2.5, .55, 2.1), dir, 0);
}
async function flickOff(i) {
  const s = state.stickers[i];
  if (!s || !s.attached) return;
  state.busy = true; pickHeld = true; controls.enabled = false;
  const { point, dir } = stickerAnchor(s);
  const set = (gap, tilt) => { const t = aimPick(point, dir, gap, tilt);
    toothpick.position.copy(t.position); toothpick.quaternion.copy(t.quaternion); };
  await tween(.22, t => set(.34 - .29 * ease(t), 0));        // in
  await tween(.13, t => set(.05 - .045 * t, 0));             // press
  s.attached = false; U.uHover.value = -1; syncStickers(); refreshPeel();
  await tween(.26, t => set(.005 + .62 * ease(t), 1.5 * t)); // flick away
  pickHeld = false; state.busy = false; controls.enabled = true;
  toast(state.stickers.filter(x => x.attached).length ? 'One off' : 'All of them out');
}
function startPeel() { refreshPeel(); }
function refreshPeel() {
  const left = state.stickers.filter(s => s.attached).length;
  document.querySelector('#peel-count').textContent = left === 0 ? 'All out' : left + (left === 1 ? ' sticker left' : ' stickers left');
  document.querySelector('#peel-next').disabled = left > 0;
}
document.querySelector('#peel-next').onclick = () => go('fire');

/* 7 — fire */
document.querySelector('#fire-go').onclick = async () => {
  if (state.busy) return;
  state.busy = true;
  const button = document.querySelector('#fire-go'); button.disabled = true;
  const bar = document.querySelector('#fire-bar'), label = document.querySelector('#fire-timer');
  controls.autoRotate = true; controls.autoRotateSpeed = 1.5;
  floor.visible = false;
  const top = worldScale * unitHeight;
  glow.position.set(0, top * .5, 0);
  ember.position.set(0, -.35, 0);
  await tween(3, t => {
    bar.style.width = (t * 100) + '%';
    label.textContent = String(Math.max(0, Math.ceil(3 - t * 3)));
    // the room goes dark, the pot comes up to temperature, then everything cools
    const dark = THREE.MathUtils.clamp(Math.min(t / .13, (1 - t) / .09), 0, 1);
    const heat = THREE.MathUtils.smoothstep(t, .13, .58) * (1 - THREE.MathUtils.smoothstep(t, .70, .95));
    const flicker = 1 + .10 * Math.sin(t * 160) + .06 * Math.sin(t * 271 + 1.3) + .04 * Math.sin(t * 97 + .4);
    const e = THREE.MathUtils.clamp(heat * flicker, 0, 1.15);
    scene.background.copy(PAPER).lerp(KILN, dark);
    U.uHeat.value = Math.min(1, heat * 1.1);
    clayMat.emissive.setRGB(Math.min(1, e * .95), Math.min(1, Math.pow(e, 1.8) * .34), Math.min(1, Math.pow(e, 4.0) * .07));
    ember.intensity = e * 4.5;
    key.intensity = 2.6 - 1.7 * dark; fill.intensity = .9 - .7 * dark;
    glow.material.opacity = Math.min(.6, e * .55);
    glow.scale.setScalar(6.5 + e * 3.4 + Math.sin(t * 120) * .18);
    renderer.toneMappingExposure = .95 - .12 * dark + e * .06;
    U.uFired.value = THREE.MathUtils.smoothstep(t, .22, .82);
    inner.scale.setScalar(worldScale * (1 - .035 * U.uFired.value));   // clay shrinks in the firing
  });
  scene.background.copy(PAPER); ember.intensity = 0; glow.material.opacity = 0; U.uHeat.value = 0;
  clayMat.emissive.setRGB(0, 0, 0); key.intensity = 2.6; fill.intensity = .9;
  renderer.toneMappingExposure = .95; floor.visible = true;
  U.uFired.value = 1; controls.autoRotate = false; button.disabled = false; state.busy = false;
  go('done');
};

/* 8 — done */
function finish() {
  const g = GLAZES[state.glaze], piece = objects.find(o => o.id === state.cupId);
  const peeled = state.stickers.length;
  // 'Cat sitting' and 'Paw' read better in a sentence as 'cat' and 'paw'
  const words = [...new Set(state.stickers.map(s => PATTERNS[s.pattern][0].toLowerCase().split(' ')[0]))];
  const shapes = peeled === 1 ? 'a little ' + words[0]
    : words.length === 1 ? peeled + ' little ' + words[0] + 's'
    : peeled + ' little shapes';
  document.querySelector('#done-text').textContent =
    'Your ' + piece.name.toLowerCase() + ' is looking good in ' + g.name +
    (peeled ? ', with ' + shapes + ' peeking through in bare clay' : '') +
    '. The wax has burned away, leaving an unglazed border around the base.';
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
  state.stickers = []; state.selected = -1; state.pattern = 0; state.busy = false;
  if (typeof markPatterns === 'function') markPatterns();
  U.uGlazed.value = 0; U.uWet.value = 0; U.uFired.value = 0; U.uWaxOn.value = 0;
  syncStickers(); refreshStickerUI();
  waxInput.value = '80'; bath.visible = false;
  inner.scale.setScalar(worldScale);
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
let dragging = -1;
renderer.domElement.addEventListener('pointerdown', e => {
  if (state.busy) return;
  downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
  if (state.step !== 'stickers') return;
  const h = hit(e); if (!h) return;
  const i = stickerAt(h);
  if (i < 0) return;
  dragging = i; state.selected = i; state.fromList = false;
  sizeInput.value = String(Math.round(unitsToCm(state.stickers[i].size) * 100));
  controls.enabled = false; refreshStickerUI();
});
renderer.domElement.addEventListener('pointerup', e => {
  if (dragging >= 0) { dragging = -1; controls.enabled = true; downAt = null; return; }
  if (!downAt || state.busy) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y), held = performance.now() - downAt.t;
  downAt = null;
  if (moved > 6 || held > 600) return;                            // that was a drag, not a click
  const h = hit(e); if (!h) return;
  if (state.step === 'stickers') {
    if (h.outward < .15) { toast('Stickers only go on the outside wall'); return; }
    if (state.pattern < 0) { toast('Pick a pattern first, or leave the piece bare'); return; }
    if (state.stickers.length >= MAX_STICKERS) { toast('Eight is plenty'); return; }
    state.stickers.push({ theta: h.theta, y: h.local.y, size: cmToUnits(DEFAULT_STICKER_CM), radius: h.radius, pattern: state.pattern, attached: true, masked: false });
    state.selected = state.stickers.length - 1; state.fromList = false;
    sizeInput.value = String(DEFAULT_STICKER_CM * 100);
    syncStickers(); refreshStickerUI();
  } else if (state.step === 'peel') {
    const i = stickerAt(h);
    if (i < 0) { toast('Click right on a sticker'); return; }
    flickOff(i);
  }
});
renderer.domElement.addEventListener('pointermove', e => {
  if (dragging >= 0) {
    showTip(null);
    const h = hit(e);
    if (h && h.outward >= .15) {
      const s = state.stickers[dragging];
      s.theta = h.theta; s.y = h.local.y; s.radius = h.radius;
      syncStickers();
    }
    return;
  }
  if (state.step === 'stickers' && !state.busy) {
    const h = hit(e), over = h ? stickerAt(h) : -1;
    showTip(over >= 0 ? e : null);
    renderer.domElement.style.cursor = over >= 0 ? 'grab' : '';
    return;
  }
  if (state.step !== 'peel' || state.busy) { if (state.step !== 'peel') U.uHover.value = -1; return; }
  const h = hit(e);
  U.uHover.value = h ? stickerAt(h) : -1;
});
// A nudge over a placed sticker, so it is clear they can be moved.
const tipEl = document.querySelector('#tip');
function showTip(e) {
  if (!e) { tipEl.hidden = true; return; }
  const box = renderer.domElement.getBoundingClientRect();
  tipEl.style.left = (e.clientX - box.left) + 'px';
  tipEl.style.top = (e.clientY - box.top) + 'px';
  tipEl.hidden = false;
}
renderer.domElement.addEventListener('pointerleave', () => showTip(null));

/* ----------------------------------------------------------------- loop */
window.addEventListener('error', e => { const el = document.querySelector('#error'); el.hidden = false; el.textContent = 'Something went wrong in the studio: ' + e.message; });
try {
  loadCup(1); setGlaze(0); setView('bench'); resize(); updateWax(); U.uWaxOn.value = 0;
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
    if (state.step === 'peel' && !pickHeld) {
      const i = U.uHover.value;
      const s = i >= 0 ? state.stickers[i] : null;
      const want = s && s.attached ? (({ point, dir }) => aimPick(point, dir, .26))(stickerAnchor(s)) : restPick();
      pickTarget.position.copy(want.position); pickTarget.quaternion.copy(want.quaternion);
      toothpick.position.lerp(pickTarget.position, .2);
      toothpick.quaternion.slerp(pickTarget.quaternion, .2);
    }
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
