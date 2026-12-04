// Editable dimensions are relative, inferred from the supplied photographs.
export const cups = {
  1: { name:'Purple fin cup', radius:1, height:1.68, bottom:.94, wall:.065, glaze:'purple', roughness:.27 },
  2: { name:'Turquoise leaf cup', radius:1, height:1.48, bottom:.90, wall:.070, glaze:'turquoise', roughness:.25 },
  3: { name:'Speckled cat mug', radius:1, height:1.95, bottom:.87, wall:.085, glaze:'speckle', roughness:.38 },
  4: { name:'Brown tumbler', radius:1, height:1.92, bottom:.83, wall:.070, glaze:'brown', roughness:.25 }
};

export function createCup(THREE, id=1, { textures=true }={}) {
  const p=cups[id]; if(!p) throw new Error('Unknown cup '+id);
  const group=new THREE.Group(); group.name=p.name; group.userData={cupId:id,dimensions:p};
  const cache=new Map();
  function map(file, color=true) {
    if(!textures) return null;
    if(cache.has(file)) return cache.get(file);
    const t=new THREE.TextureLoader().load(new URL('./textures/'+file,import.meta.url).href);
    t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
    t.wrapS=THREE.RepeatWrapping; t.anisotropy=8; cache.set(file,t); return t;
  }
  const colors={purple:0x946799,turquoise:0x69a4aa,speckle:0xbcc9c6,brown:0x674431,clay:0x72422c,dark:0x2c231e};
  function material(glaze,roughness=p.roughness) {
    return new THREE.MeshPhysicalMaterial({name:glaze,color:textures?0xffffff:colors[glaze],map:map(glaze+'.jpg'),
      roughness,metalness:0,clearcoat:.34,clearcoatRoughness:.22,
      bumpMap:map(glaze+'-bump.jpg',false),bumpScale:.009});
  }
  const outside=material(p.glaze), inside=outside.clone(), clay=material(id===3?'dark':'clay',.78);
  // Same glaze inside, with no exterior motifs or exposed base band.
  if(id===3 && textures) inside.map=map('speckle.jpg');
  const profile=[];
  const add=(r,y,mat=0)=>profile.push({r,y,mat});
  add(0,.025,2); add(p.bottom*.65,.025,2); add(p.bottom*.96,.025,2);
  add(p.bottom,.045,2); add(p.bottom+.014,.08);
  for(let j=0;j<=36;j++) {
    const t=j/36;
    let r=p.bottom+(1-p.bottom)*Math.pow(t,.38);
    if(id===1) r=.945+.045*t+.012*Math.sin(t*Math.PI);
    if(id===2) r=.91+.075*t+.01*Math.sin(t*Math.PI*2);
    if(id===3) r=.875+.118*Math.sin(t*Math.PI*.69)+.025*t;
    add(r,.10+(p.height-.13)*t);
  }
  const lipR=profile.at(-1).r;
  // Continuous rounded lip and interior wall: the vessel is genuinely hollow.
  add(lipR+.006,p.height-.012); add(lipR-.008,p.height+.004);
  add(lipR-p.wall*.52,p.height+.010); add(lipR-p.wall+.005,p.height-.006,1);
  for(let j=36;j>=0;j--) {
    const t=j/36;
    const outer=profile[5+j];
    add(Math.max(.01,outer.r-p.wall),.22+(p.height-.25)*t,1);
  }
  add(p.bottom-p.wall-.08,.185,1); add(p.bottom*.60,.165,1); add(p.bottom*.28,.162,1); add(0,.162,1);
  function warp(r,y,a) {
    const f=Math.min(1,r/.5);
    const irregular=f*(.007*Math.sin(a*3+.7)+.004*Math.sin(a*7+y*1.8));
    return [Math.cos(a)*(r+irregular), y+f*.006*Math.sin(a*3+.3)*(y/p.height),Math.sin(a)*(r+irregular)];
  }
  const n=160, pos=[], uv=[], indices=[];
  for(const q of profile) for(let j=0;j<=n;j++) {
    const u=j/n,a=u*Math.PI*2;
    pos.push(...warp(q.r,q.y,a)); uv.push(u,Math.max(0,Math.min(1,q.y/p.height)));
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  for(let i=0;i<profile.length-1;i++) {
    const start=indices.length;
    for(let j=0;j<n;j++) {const a=i*(n+1)+j,b=a+n+1; indices.push(a,b,a+1,b,b+1,a+1);}
    geo.addGroup(start,indices.length-start,profile[i].mat);
  }
  geo.setIndex(indices); geo.computeVertexNormals();
  const body=new THREE.Mesh(geo,[outside,inside,clay]); body.name='Continuous hollow ceramic body'; group.add(body);
  function mesh(geometry,mat,name) {const m=new THREE.Mesh(geometry,mat);m.name=name;group.add(m);return m;}
  // Cup 1: a broad, solid vertical fin; there is no loop opening in the photos.
  if(id===1) {
    const s=new THREE.Shape(); s.moveTo(.93,.24); s.lineTo(1.10,.33);
    s.bezierCurveTo(1.50,.31,1.74,.54,1.74,.82);
    s.bezierCurveTo(1.75,1.12,1.38,1.45,.96,1.51); s.lineTo(.93,.24);
    const g=new THREE.ExtrudeGeometry(s,{depth:.095,bevelEnabled:true,bevelSize:.028,bevelThickness:.027,bevelSegments:4,steps:1,curveSegments:40});
    g.translate(0,0,-.0475); mesh(g,material('dark',.29),'Solid dark semicircular fin handle');
  }
  // Cup 2: rising solid thumb rest, broad in plan, with a thin tapered leaf tip.
  if(id===2) {
    const points=[],uvs=[],ids=[]; const steps=50,across=24;
    for(let side=0;side<2;side++) for(let i=0;i<=steps;i++) {
      const t=i/steps,x=.875+.98*t;
      const width=.12+.17*Math.sin(Math.PI*t)-.115*Math.pow(t,5);
      const y=.55+.97*(1-Math.exp(-3.1*t));
      for(let j=0;j<=across;j++) {
        const z=(j/across*2-1)*width;
        const cup=.055*(z/Math.max(width,.01))**2;
        points.push(x,y+cup-(side===1?.075*(1-.65*t):0),z);
        uvs.push(t,j/across);
      }
    }
    const stride=across+1,layer=(steps+1)*stride;
    for(let s=0;s<2;s++) for(let i=0;i<steps;i++) for(let j=0;j<across;j++) {
      const a=s*layer+i*stride+j,b=a+stride;
      if(s===0)ids.push(a,a+1,b,b,a+1,b+1); else ids.push(a,b,a+1,b,b+1,a+1);
    }
    for(let i=0;i<steps;i++) for(const j of [0,across]){
      const a=i*stride+j,b=a+stride; if(j===0)ids.push(a,b,a+layer,b,b+layer,a+layer);else ids.push(a,a+layer,b,b,a+layer,b+layer);
    }
    for(const i of [0,steps])for(let j=0;j<across;j++){
      const a=i*stride+j; if(i===0)ids.push(a,a+layer,a+1,a+1,a+layer,a+layer+1);else ids.push(a,a+1,a+layer,a+1,a+layer+1,a+layer);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(ids);g.computeVertexNormals();
    mesh(g,outside,'Curved solid leaf thumb handle');
    // Exposed terracotta cat-head motif visible on one side.
    const cat=new THREE.Shape(); cat.moveTo(-.30,-.21);cat.quadraticCurveTo(-.34,.02,-.28,.28);
    cat.quadraticCurveTo(-.24,.33,-.08,.17);cat.quadraticCurveTo(.02,.14,.10,.20);
    cat.quadraticCurveTo(.29,.37,.30,.24);cat.lineTo(.29,-.15);cat.quadraticCurveTo(.30,-.26,0,-.25);cat.quadraticCurveTo(-.24,-.26,-.30,-.21);
    const flat=new THREE.ShapeGeometry(cat,36),a=flat.attributes.position;
    for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i); a.setXYZ(i,x,y+.79,Math.sqrt(.964**2-x*x)+.007);}
    flat.computeVertexNormals();mesh(flat,material('clay',.65),'Terracotta cat-head resist motif');
  }
  if(id===3) {
    // Oval pulled-clay loop; endpoints embedded into the mug wall.
    const path=new THREE.CatmullRomCurve3([
      new THREE.Vector3(.91,1.55,0),new THREE.Vector3(1.27,1.60,0),new THREE.Vector3(1.69,1.39,0),
      new THREE.Vector3(1.80,.99,0),new THREE.Vector3(1.62,.55,0),new THREE.Vector3(1.26,.37,0),new THREE.Vector3(.90,.43,0)
    ],false,'centripetal');
    mesh(new THREE.TubeGeometry(path,96,.135,20,false),outside,'Rounded oval loop handle');
    // Four real photo-derived black cat silhouettes on conforming curved patches.
    const cats=[['cat-walk',-.90,.97,.80,.62],['cat-sit',.20,1.12,.60,.99],['cat-prowl',2.00,1.01,.93,1.05],['cat-sit-reverse',3.02,1.04,.62,.94]];
    for(const [file,angle,y,width,height] of cats) {
      const vertices=[],uv=[],index=[],nx=40,ny=20;
      for(let i=0;i<=ny;i++)for(let j=0;j<=nx;j++) {
        const yy=y+(i/ny-.5)*height,t=(yy-.10)/(p.height-.13),r=.875+.118*Math.sin(t*Math.PI*.69)+.025*t;
        const a=angle+(j/nx-.5)*width; const pt=warp(r+.006,yy,a);vertices.push(...pt);uv.push(j/nx,i/ny);
      }
      for(let i=0;i<ny;i++)for(let j=0;j<nx;j++){const a=i*(nx+1)+j,b=a+nx+1;index.push(a,a+1,b,b,a+1,b+1);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
      const mat=new THREE.MeshPhysicalMaterial({name:file,color:textures?0xffffff:0x2b2b2e,map:map(file+'.png'),transparent:true,alphaTest:.08,depthWrite:false,roughness:.72,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
      const m=mesh(g,mat,'Painted '+file);m.renderOrder=1;
    }
  }
  group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  return group;
}
export function createModel(THREE) {return createCup(THREE,Number(new URLSearchParams(globalThis.location?.search||'').get('cup')||1));}
