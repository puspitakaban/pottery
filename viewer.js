import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { createCup, objects } from './model.js';

const params=new URLSearchParams(location.search);
if(params.get('embed')==='1')document.body.classList.add('embed');
try {
  const host=document.querySelector('#viewer'),scene=new THREE.Scene();
  scene.background=new THREE.Color(0xeae2b7);
  const camera=new THREE.PerspectiveCamera(32,1,.01,200);
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;host.append(renderer.domElement);
  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
  const environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;room.dispose();pmrem.dispose();
  const key=new THREE.DirectionalLight(0xffffff,2.6);key.position.set(-3,6,4);key.castShadow=true;key.shadow.mapSize.set(2048,2048);
  key.shadow.camera.left=key.shadow.camera.bottom=-4;key.shadow.camera.right=key.shadow.camera.top=4;key.shadow.bias=-.0002;key.shadow.normalBias=.02;scene.add(key);
  const fill=new THREE.DirectionalLight(0xe9f0ff,.9);fill.position.set(4,3,-3);scene.add(fill);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.13}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.enableZoom=false;controls.autoRotateSpeed=1.1;
  // Keep the complete model inside a bounding sphere in every orbit direction.
  let fitted=null,model=null,radius=1.5,distance=7,currentId=1,view='reset',lastAspect=0;
  const views={front:[0,.07,1],top:[.08,.94,.34],bottom:[.08,-.94,.34],reset:[.30,.24,1]};
  function applyView(name){view=name;const v=new THREE.Vector3(...views[name]).normalize().multiplyScalar(distance);camera.position.copy(v);controls.target.set(0,0,0);controls.update();renderer.render(scene,camera);}
  function resize(){
    const w=Math.max(host.clientWidth,1),h=Math.max(host.clientHeight,1);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);
    const half=THREE.MathUtils.degToRad(camera.fov/2),angle=Math.min(half,Math.atan(Math.tan(half)*camera.aspect));
    distance=radius/Math.sin(angle)*1.03;
    if(lastAspect!==camera.aspect){camera.position.setLength(distance);controls.update();lastAspect=camera.aspect;}
  }
  function setText(selector,text){const el=document.querySelector(selector);if(el)el.textContent=text;}
  function dispose(root){const materials=new Set(),textures=new Set();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});for(const m of materials){for(const value of Object.values(m))if(value?.isTexture)textures.add(value);m.dispose();}for(const t of textures)t.dispose();}
  function select(id,writeURL=true,dir=0){
    const entry=objects.find(o=>o.id===id)||objects[0];const previous=currentId;currentId=entry.id;
    if(fitted){scene.remove(fitted);dispose(fitted);}
    model=createCup(THREE,currentId);
    const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    const largest=Math.max(size.x,size.y,size.z);if(!Number.isFinite(largest)||largest<=0)throw Error('Invalid model bounds.');
    model.position.sub(center);fitted=new THREE.Group();fitted.add(model);fitted.scale.setScalar(3/largest);scene.add(fitted);
    radius=size.length()*1.5/largest;floor.position.y=-size.y*1.5/largest-.015;
    lastAspect=0;resize();applyView('reset');controls.saveState();
    // The caption, the description and the counter are all optional in the markup.
    setText('#object-name',entry.name);setText('#description',entry.description);
    setText('#count',String(entry.id).padStart(2,'0')+' — '+String(objects.length).padStart(2,'0'));
    document.title=entry.name+" — PK's Potteries";
    document.querySelectorAll('[data-object]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.object)===currentId)));
    if(writeURL){const url=new URL(location.href);url.searchParams.set('object',currentId);history.replaceState(null,'',url);}
    if(dir&&currentId!==previous){host.style.setProperty('--from',(dir<0?-1:1)*24+'px');host.classList.remove('sliding');void host.offsetWidth;host.classList.add('sliding');}
    window.pottery={scene,model,camera,controls,renderer,select,applyView,step,get objectId(){return currentId;}};
  }
  THREE.DefaultLoadingManager.onLoad=()=>{const l=document.querySelector('#loading');if(l)l.hidden=true;};
  THREE.DefaultLoadingManager.onError=url=>{const e=document.querySelector('#error');if(!e)return;e.hidden=false;e.textContent='A model texture could not load. Check that the textures folder was uploaded with the viewer.';};
  // Slider: step through the objects in order, wrapping at either end.
  function step(delta){const i=objects.findIndex(o=>o.id===currentId);const next=objects[(i+delta+objects.length)%objects.length];select(next.id,true,delta);}
  document.querySelectorAll('[data-object]').forEach(b=>b.onclick=()=>select(Number(b.dataset.object),true,Math.sign(Number(b.dataset.object)-currentId)));
  const prev=document.querySelector('#prev'),next=document.querySelector('#next');
  if(prev)prev.onclick=()=>step(-1);
  if(next)next.onclick=()=>step(1);
  controls.addEventListener('change',()=>{floor.visible=camera.position.y>floor.position.y+.05;});
  host.addEventListener('keydown',e=>{
    if(e.key==='Home')applyView('reset');
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      const s=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      if(e.key==='ArrowLeft')s.theta+=.12;if(e.key==='ArrowRight')s.theta-=.12;if(e.key==='ArrowUp')s.phi-=.08;if(e.key==='ArrowDown')s.phi+=.08;
      s.makeSafe();camera.position.setFromSpherical(s).add(controls.target);controls.update();
    }else return;e.preventDefault();
  });
  select(Number(params.get('object')||1),false);new ResizeObserver(resize).observe(host);
  renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});
}catch(error){const l=document.querySelector('#loading');if(l)l.hidden=true;const e=document.querySelector('#error');if(e){e.hidden=false;e.textContent=`Unable to display model: ${error.message}`;}console.error(error);}
