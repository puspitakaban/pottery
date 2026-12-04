import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { createModel } from './model.js';

try {
  const host = document.querySelector('#viewer'), scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe9ebed);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 200);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.append(renderer.domElement);
  const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  room.dispose(); pmrem.dispose();
  const model = createModel(THREE);
  const cupId=model.userData.cupId;
  document.querySelector('#object-name').textContent=model.name;
  document.title=model.name+' — Pottery';
  document.querySelector(`[data-cup="${cupId}"]`).setAttribute('aria-current','page');
  document.querySelector('#download').href=`./exports/cup${cupId}.glb`;
  if (!model?.isObject3D) throw new Error('createModel must return a THREE.Group or Object3D.');
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
  const largest = Math.max(size.x, size.y, size.z);
  if (!Number.isFinite(largest) || largest <= 0) throw new Error('Model geometry must have finite nonempty bounds.');
  model.position.sub(center);
  const fitted = new THREE.Group(); fitted.add(model); fitted.scale.setScalar(3 / largest);
  fitted.traverse(part => { if (part.isMesh) { part.castShadow = true; part.receiveShadow = true; } });
  scene.add(fitted);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -size.y * 1.5 / largest - 0.015; floor.receiveShadow = true; scene.add(floor);
  const key = new THREE.DirectionalLight(0xffffff, 3); key.position.set(-3, 6, 4); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = key.shadow.camera.bottom = -4;
  key.shadow.camera.right = key.shadow.camera.top = 4;
  key.shadow.bias = -0.0002; key.shadow.normalBias = 0.02; key.shadow.radius = 4; scene.add(key);
  const fill = new THREE.DirectionalLight(0xe9f0ff, 1.2); fill.position.set(4, 3, -3); scene.add(fill);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.enablePan = false; controls.enableZoom = false;
  const aspect = Math.max(host.clientWidth, 1) / Math.max(host.clientHeight, 1);
  const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
  const angle = Math.min(halfFov, Math.atan(Math.tan(halfFov) * aspect));
  const distance = (size.length() * 1.5 / largest) / Math.sin(angle) * 1.08;
  camera.position.set(distance * 0.22, distance * 0.27, distance * 0.94);
  controls.update(); controls.saveState();
  document.querySelector('#front').onclick=()=>{camera.position.set(0,distance*.10,distance);controls.update();};
  document.querySelector('#top').onclick=()=>{camera.position.set(distance*.10,distance*.92,distance*.39);controls.update();};
  document.querySelector('#bottom').onclick=()=>{camera.position.set(distance*.10,-distance*.90,distance*.40);controls.update();};
  // Hide the shadow plane from below so the base can be inspected.
  controls.addEventListener('change',()=>{floor.visible=camera.position.y>floor.position.y+.05;});
  host.addEventListener('keydown', event => {
    if (event.key === 'Home') controls.reset();
    else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      const position = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      if (event.key === 'ArrowLeft') position.theta += 0.12;
      if (event.key === 'ArrowRight') position.theta -= 0.12;
      if (event.key === 'ArrowUp') position.phi -= 0.08;
      if (event.key === 'ArrowDown') position.phi += 0.08;
      position.makeSafe(); camera.position.setFromSpherical(position).add(controls.target);
    } else return;
    controls.update(); event.preventDefault();
  });
  new ResizeObserver(() => {
    const width = Math.max(host.clientWidth, 1), height = Math.max(host.clientHeight, 1);
    camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height);
  }).observe(host);
  renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); });
  window.pottery={scene,model,camera,controls,renderer};
} catch (error) {
  const message = document.querySelector('#error');
  message.textContent = `Unable to display model: ${error.message}`; message.hidden = false;
  console.error(error);
}
