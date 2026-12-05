// Editable dimensions are relative, inferred from the supplied photographs.
export const cups = {
  1: { name:'Half moon', radius:1, height:1.68, bottom:.94, wall:.065, glaze:'purple', roughness:.27 },
  2: { name:'Sly fox', radius:1, height:1.48, bottom:.90, wall:.090, glaze:'turquoise', roughness:.25,
    handle:{rootX:.88,rootY:.13,tipX:1.87,tipY:1.22,rootHalfWidth:.49,thickness:.205,cupping:.38,noseStart:.84,noseWidthRatio:.34} },
  3: { name:'Cats, cats, cats!', radius:1, height:1.95, bottom:.87, wall:.085, rimWall:.018, rimTipRadius:.0008, handleRootX:.978, glaze:'speckle', roughness:.38 },
  4: { name:'Wonky cup', radius:1, height:1.68, bottom:.90, wall:.070, waistDepth:0,
    dents:[{angle:1.16,height:.796,depth:.085,angularWidth:.37,verticalWidth:.263},{angle:4.25,height:.945,depth:.073,angularWidth:.42,verticalWidth:.298}],glaze:'brown',roughness:.25 }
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
  const colors={purple:0x946799,turquoise:0x69a4aa,'turquoise-handle':0x69a4aa,'turquoise-rim':0x69a4aa,speckle:0xbcc9c6,'speckle-clean':0xbcc9c6,brown:0x674431,clay:0x72422c,dark:0x2c231e};
  function material(glaze,roughness=p.roughness) {
    return new THREE.MeshPhysicalMaterial({name:glaze,color:textures?0xffffff:colors[glaze],map:map(glaze+'.jpg'),
      roughness,metalness:0,clearcoat:.34,clearcoatRoughness:.22,
      bumpMap:map(glaze+'-bump.jpg',false),bumpScale:.009});
  }
  const outside=material(p.glaze), inside=outside.clone(), clay=material(id===3?'dark':'clay',.78);
  // Cup4 uses the supplied photographs, with separate UV islands for each
  // surface. No procedural brown map or invented bump is applied to this cup.
  const photoMaterial=(mat,name,roughness)=>{
    mat.name=name;mat.map=map(name+'.jpg');mat.bumpMap=null;mat.bumpScale=0;
    mat.color.set(textures?0xffffff:0x674431);mat.roughness=roughness;
  };
  if(id===4){
    photoMaterial(outside,'cup4-photo-outer',.32);
    photoMaterial(inside,'cup4-photo-inner',.36);
    photoMaterial(clay,'cup4-photo-base',.74);
  }
  const floor=id===4?inside.clone():inside;
  if(id===4)photoMaterial(floor,'cup4-photo-floor',.36);
  // Same glaze inside, with no exterior motifs or exposed base band.
  if(id===3){inside.name='speckle-clean';inside.map=map('speckle-clean.jpg');inside.bumpMap=map('speckle-clean-bump.jpg',false);}
  const profile=[];
  const add=(r,y,mat=0,v=null)=>profile.push({r,y,mat,v});
  add(0,.025,2); add(p.bottom*.65,.025,2); add(p.bottom*.96,.025,2);
  add(p.bottom,.045,2); add(p.bottom+.014,.08);
  for(let j=0;j<=36;j++) {
    const t=j/36;
    let r=p.bottom+(1-p.bottom)*Math.pow(t,.38);
    if(id===1) r=.945+.045*t+.012*Math.sin(t*Math.PI);
    if(id===2) r=.91+.075*t+.01*Math.sin(t*Math.PI*2);
    if(id===3) r=.875+.118*Math.sin(t*Math.PI*.69)+.025*t;
    if(id===4) r=p.bottom+(1-p.bottom)*t-p.waistDepth*Math.pow(Math.sin(Math.PI*t),1.5);
    add(r,.10+(p.height-.13)*t);
  }
  const lipR=profile.at(-1).r;
  // Continuous rounded lip and interior wall: the vessel is genuinely hollow.
  if(id===2){
    // A true semicircular lip section, with the thicker wall requested.
    for(let j=0;j<=20;j++){const a=j/20*Math.PI;add(lipR-p.wall/2+p.wall/2*Math.cos(a),p.height-.03+p.wall/2*Math.sin(a),3,j/20);}
  }else if(id===4){
    // One rounded cross-section joining the outer and inner walls.
    for(let j=0;j<=24;j++){const a=j/24*Math.PI;add(lipR-p.wall/2+p.wall/2*Math.cos(a),p.height-.03+p.wall/2*Math.sin(a),3,j/24);}
  }else if(id===3){
    // Thin tapered ceramic edge, rather than a rolled or flat rim. A tiny
    // radius keeps the apex physical without widening the visible crest.
    const apex=lipR-p.rimWall*.40,tip=p.rimTipRadius;
    const outer=new THREE.QuadraticBezierCurve(new THREE.Vector2(lipR,p.height-.03),new THREE.Vector2(lipR-.004,p.height-.008),new THREE.Vector2(apex+tip,p.height-tip));
    for(let j=1;j<=10;j++){const q=outer.getPoint(j/10);add(q.x,q.y,1);}
    for(let j=1;j<=10;j++){const a=j/10*Math.PI;add(apex+tip*Math.cos(a),p.height-tip+tip*Math.sin(a),1);}
    const inner=new THREE.QuadraticBezierCurve(new THREE.Vector2(apex-tip,p.height-tip),new THREE.Vector2(lipR-p.rimWall+.003,p.height-.012),new THREE.Vector2(lipR-p.rimWall,p.height-.03));
    for(let j=1;j<=10;j++){const q=inner.getPoint(j/10);add(q.x,q.y,1);}
  }else{
    add(lipR+.006,p.height-.012); add(lipR-.008,p.height+.004);
    add(lipR-p.wall*.52,p.height+.010); add(lipR-p.wall+.005,p.height-.006,1);
  }
  for(let j=36;j>=0;j--) {
    const t=j/36;
    const outer=profile[5+j];
    const taper=id===3?THREE.MathUtils.smoothstep(t,.86,1):0;
    const wall=p.wall-(p.wall-(p.rimWall??p.wall))*taper;
    add(Math.max(.01,outer.r-wall),.22+(p.height-.25)*t,1);
  }
  // Duplicate the UV boundary at the floor: wall UVs are cylindrical and the
  // floor is planar. Sharing that row would smear the last strip of wall.
  if(id===4)profile.push({...profile.at(-1),mat:4});
  const floorIndex=id===4?4:1;
  add(p.bottom-p.wall-.08,.185,floorIndex); add(p.bottom*.60,.165,floorIndex); add(p.bottom*.28,.162,floorIndex); add(0,.162,floorIndex);
  function warp(r,y,a) {
    const f=Math.min(1,r/.5);
    let irregular=f*(.007*Math.sin(a*3+.7)+.004*Math.sin(a*7+y*1.8));
    if(id===4)for(const dent of p.dents){
      const da=Math.atan2(Math.sin(a-dent.angle),Math.cos(a-dent.angle));
      irregular-=f*dent.depth*Math.exp(-.5*((da/dent.angularWidth)**2+((y-dent.height)/dent.verticalWidth)**2));
    }
    return [Math.cos(a)*(r+irregular), y+f*.006*Math.sin(a*3+.3)*(y/p.height),Math.sin(a)*(r+irregular)];
  }
  const n=160, pos=[], uv=[], indices=[];
  for(const q of profile) for(let j=0;j<=n;j++) {
    const u=j/n,a=u*Math.PI*2;
    const pt=warp(q.r,q.y,a);pos.push(...pt);
    if(id===4){
      if(q.mat===2)uv.push(.5+pt[0]/(2*p.bottom),.5+pt[2]/(2*p.bottom));
      else if(q.mat===4)uv.push(.5+pt[0]/(2*(p.bottom-p.wall)),.5+pt[2]/(2*(p.bottom-p.wall)));
      else if(q.mat===3)uv.push(u,q.v);
      else if(q.mat===1)uv.push(u,THREE.MathUtils.clamp((q.y-.22)/(p.height-.25),0,1));
      else uv.push(u,THREE.MathUtils.clamp((q.y-.08)/(p.height-.11),0,1));
    }
    else if(q.mat===2||(q.mat===1&&q.y<=.185))uv.push(.5+pt[0]*.35,.5+pt[2]*.35);
    else uv.push(u,q.v??Math.max(0,Math.min(1,q.y/p.height)));
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  for(let i=0;i<profile.length-1;i++) {
    const start=indices.length;
    for(let j=0;j<n;j++) {const a=i*(n+1)+j,b=a+n+1; indices.push(a,b,a+1,b,b+1,a+1);}
    geo.addGroup(start,indices.length-start,profile[i].mat);
  }
  geo.setIndex(indices); geo.computeVertexNormals();
  const normals=geo.attributes.normal;
  for(let i=0;i<profile.length;i++){const a=i*(n+1),b=a+n;const v=new THREE.Vector3().fromBufferAttribute(normals,a).add(new THREE.Vector3().fromBufferAttribute(normals,b)).normalize();normals.setXYZ(a,v.x,v.y,v.z);normals.setXYZ(b,v.x,v.y,v.z);}
  const rim=id===2?material('turquoise-rim',.29):id===4?outside.clone():outside;if(id===2)rim.bumpScale=.003;
  if(id===4)photoMaterial(rim,'cup4-photo-rim',.32);
  const body=new THREE.Mesh(geo,[outside,inside,clay,rim,floor]); body.name='Continuous hollow ceramic body'; group.add(body);
  function mesh(geometry,mat,name) {const m=new THREE.Mesh(geometry,mat);m.name=name;group.add(m);return m;}
  // Cup 1: a broad, solid vertical fin; there is no loop opening in the photos.
  if(id===1) {
    const s=new THREE.Shape(); s.moveTo(.93,.24); s.lineTo(1.10,.33);
    s.bezierCurveTo(1.50,.31,1.74,.54,1.74,.82);
    s.bezierCurveTo(1.75,1.12,1.38,1.45,.96,1.51); s.lineTo(.93,.24);
    const g=new THREE.ExtrudeGeometry(s,{depth:.095,bevelEnabled:true,bevelSize:.028,bevelThickness:.027,bevelSegments:4,steps:1,curveSegments:40});
    g.translate(0,0,-.0475); mesh(g,material('dark',.29),'Solid dark semicircular fin handle');
  }
  // Cup 2: broad cupped paddle, pulled up from a low flared attachment. The new
  // handle/handle2 photographs show a rounded tip and a thick, rolled perimeter.
  if(id===2) {
    const hp=p.handle,points=[],uvs=[],ids=[],steps=88,around=64,stride=around+1;
    const curve=new THREE.CubicBezierCurve3(new THREE.Vector3(hp.rootX,hp.rootY,0),new THREE.Vector3(.93,.98,0),new THREE.Vector3(1.25,1.31,0),new THREE.Vector3(hp.tipX,hp.tipY,0));
    for(let i=0;i<steps;i++){
      const t=i/steps,c=curve.getPoint(t),tangent=curve.getTangent(t).normalize();
      const normal=new THREE.Vector3(-tangent.y,tangent.x,0);
      // Taper by actual outward reach, so the outline has no pinched neck
      // before its rounded end. Match the cap's tangent to the tapered sides.
      const reach=THREE.MathUtils.clamp((c.x-hp.rootX)/(hp.tipX-hp.rootX),0,1);
      const noseT=THREE.MathUtils.clamp((reach-hp.noseStart)/(1-hp.noseStart),0,1);
      const k=(1-hp.noseWidthRatio)*(1-hp.noseStart)/(hp.noseWidthRatio*hp.noseStart),q0=k/(1-k),q=q0+(1-q0)*noseT;
      const noseRound=reach<=hp.noseStart?1:Math.sqrt(Math.max(0,(1-q*q)/(1-q0*q0)));
      const width=hp.rootHalfWidth*(reach<=hp.noseStart?1-(1-hp.noseWidthRatio)*reach/hp.noseStart:hp.noseWidthRatio*noseRound);
      const rootBlend=.08+.92*THREE.MathUtils.smoothstep(t,0,.20);
      const half=hp.thickness/2*rootBlend*(1-.10*t)*noseRound;
      const cup=hp.cupping*(1-t)**2+.07*Math.sin(Math.PI*t);
      for(let j=0;j<=around;j++){
        const a=j/around*Math.PI*2,s=Math.cos(a),offset=half*Math.sin(a);
        points.push(c.x-.12*s*s*(1-t)**2+normal.x*offset,c.y+cup*s*s+normal.y*offset,width*s);
        uvs.push(t,j/around);
      }
    }
    for(let i=0;i<steps-1;i++)for(let j=0;j<around;j++){const a=i*stride+j,b=a+stride;ids.push(a,b,a+1,b,b+1,a+1);}
    const tip=points.length/3;points.push(hp.tipX,hp.tipY,0);uvs.push(1,.25);
    for(let j=0;j<around;j++){const a=(steps-1)*stride+j;ids.push(a,tip,a+1);}
    const root=points.length/3;points.push(hp.rootX,hp.rootY,0);uvs.push(0,.5);
    for(let j=0;j<around;j++)ids.push(root,j,j+1);
    // Shape the buried rear face to the ceramic wall. Increasing the paddle
    // thickness must never push its attachment into the drinking cavity.
    for(let i=0;i<points.length;i+=3){
      const x=points[i],y=points[i+1],z=points[i+2];if(y<.22||y>p.height-.03)continue;
      const t=THREE.MathUtils.clamp((y-.22)/(p.height-.25),0,1),a=Math.atan2(z,x);
      const inner=.91+.075*t+.01*Math.sin(t*Math.PI*2)-p.wall+.007*Math.sin(a*3+.7)+.004*Math.sin(a*7+y*1.8);
      const radial=Math.hypot(x,z),minimum=inner+.050;
      if(radial<minimum){points[i]=x*minimum/radial;points[i+2]=z*minimum/radial;}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(ids);g.computeVertexNormals();
    const normals=g.attributes.normal;
    for(let i=0;i<steps;i++){const a=i*stride,b=a+around,v=new THREE.Vector3().fromBufferAttribute(normals,a).add(new THREE.Vector3().fromBufferAttribute(normals,b)).normalize();normals.setXYZ(a,v.x,v.y,v.z);normals.setXYZ(b,v.x,v.y,v.z);}
    const handle=material('turquoise-handle',.28);handle.bumpScale=.004;
    mesh(g,handle,'Broad cupped paddle handle with low flared root and rounded tip');
    // Photo-traced resist decal, centered on -X exactly opposite the +X
    // paddle. It follows the existing wall; no vessel vertices are changed.
    const vertices=[],uv=[],index=[],nx=48,ny=32;
    for(let i=0;i<=ny;i++)for(let j=0;j<=nx;j++){
      const u=j/nx,v=i/ny,y=.79+(v-.5)*.88;
      const t=(y-.10)/(p.height-.13),r=.91+.075*t+.01*Math.sin(t*Math.PI*2);
      const a=Math.PI+(u-.5)*1.12;
      vertices.push(...warp(r+.002,y,a));uv.push(u,v);
    }
    for(let i=0;i<ny;i++)for(let j=0;j<nx;j++){const a=i*(nx+1)+j,b=a+nx+1;index.push(a,b,a+1,b,b+1,a+1);}
    const flat=new THREE.BufferGeometry();flat.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));flat.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));flat.setIndex(index);flat.computeVertexNormals();
    const resist=new THREE.MeshPhysicalMaterial({name:'cat-resist-cup2',color:textures?0xffffff:0x704136,map:map('cat-resist-cup2.png'),transparent:true,alphaTest:.08,depthWrite:false,roughness:.76,metalness:0,clearcoat:0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
    const motif=mesh(flat,resist,'Terracotta cat-head resist motif');motif.renderOrder=1;
  }
  if(id===3) {
    // Oval pulled-clay loop; endpoints embedded into the mug wall.
    const path=new THREE.CatmullRomCurve3([
      new THREE.Vector3(p.handleRootX,1.55,0),new THREE.Vector3(1.27,1.60,0),new THREE.Vector3(1.69,1.39,0),
      new THREE.Vector3(1.80,.99,0),new THREE.Vector3(1.62,.55,0),new THREE.Vector3(1.26,.37,0),new THREE.Vector3(.90,.43,0)
    ],false,'centripetal');
    mesh(new THREE.TubeGeometry(path,96,.135,20,false),material('speckle-clean'),'Rounded oval loop handle');
    // Five original photo-traced poses. Smaller silhouettes share a baseline
    // and have even center spacing, with a clear gap around the handle roots.
    const cats=[['cat-walk',.72,.85,.80,.64],['cat-sit',1.93,1.02,.64,.98],['cat-prowl',3.14,.98,.84,.90],['cat-alert',4.35,.985,.76,.91],['cat-sit-reverse',5.56,1.005,.63,.95]];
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
