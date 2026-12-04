import { createCup as originalCup } from './cups.js';
import { createCup as purpleCup } from './purple.js';

export const objects = [
  { id:1, name:'Purple fin cup', file:'purple-cup', description:'Purple glaze · solid dark fin handle' },
  { id:2, name:'Turquoise leaf cup', file:'turquoise-cup', description:'Turquoise glaze · terracotta cat motif' },
  { id:3, name:'Speckled cat mug', file:'cat-mug', description:'Pale speckled glaze · painted cats' },
  { id:4, name:'Brown tumbler', file:'brown-tumbler', description:'Straight sides · two inward dents' },
  { id:5, name:'Speckled small cup', file:'speckled-bowl', description:'Rounded small cup · iron-rich rim' },
  { id:6, name:'Ceramic pumpkin', file:'ceramic-pumpkin', description:'Ivory speckled glaze · curled black stem' }
];

// Y-up; dimensions inferred from photographs. One top radius is about one unit.
export const dimensions = {
  bowl:{height:1.50, topRadius:.98, baseRadius:.83, wall:.080, rimWall:.120, footInnerRadius:.71, footRecess:.085, footContactY:.018},
  pumpkin:{radius:1.25, height:1.65, lobes:10, groove:.075, stemHeight:1.02,centerRadius:.36,centerHeight:1.50,stemBaseRadius:.205,stemThicknessScale:.80,neckGrooveDepth:.025}
};

function helpers(T, textures) {
  const cache=new Map();
  function map(file, color=true) {
    if(!textures)return null;
    if(cache.has(file))return cache.get(file);
    const t=new T.TextureLoader().load(new URL('./textures/'+file,import.meta.url).href);
    t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=8;cache.set(file,t);return t;
  }
  function material(name, color, roughness=.34) {
    return new T.MeshPhysicalMaterial({name,color:textures?0xffffff:color,map:map(name+'.jpg'),
      roughness,metalness:0,clearcoat:.32,clearcoatRoughness:.23,
      bumpMap:map('ceramic-grain.jpg',false),bumpScale:.004});
  }
  // A continuous revolved shell, including underside, rounded rim and interior.
  function revolve(profile,materials,name,n=160,warp=(r,y,a)=>[r*Math.cos(a),y,r*Math.sin(a)]) {
    const pos=[],uv=[],idx=[];
    for(const [r,y,m,v,planar] of profile)for(let j=0;j<=n;j++) {
      const a=j/n*Math.PI*2,point=warp(r,y,a);pos.push(...point);
      if(planar)uv.push(.5+point[0]*.32,.5+point[2]*.32);else uv.push(j/n,v??y/dimensions.bowl.height);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    for(let i=0;i<profile.length-1;i++){
      const start=idx.length;for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;idx.push(a,b,a+1,b,b+1,a+1);}
      g.addGroup(start,idx.length-start,profile[i][2]);
    }
    g.setIndex(idx);g.computeVertexNormals();
    const normal=g.attributes.normal;
    for(let i=0;i<profile.length;i++){
      const a=i*(n+1),b=a+n,v=new T.Vector3().fromBufferAttribute(normal,a).add(new T.Vector3().fromBufferAttribute(normal,b)).normalize();
      normal.setXYZ(a,v.x,v.y,v.z);normal.setXYZ(b,v.x,v.y,v.z);
    }
    const mesh=new T.Mesh(g,materials);mesh.name=name;return mesh;
  }
  return {map,material,revolve};
}

function bowl(T,textures) {
  const p=dimensions.bowl,{material,revolve}=helpers(T,textures);
  const glaze=material('bowl-glaze',0xb0af91),clay=material('bowl-clay',0xb19b77,.82),group=new T.Group();
  const profile=[
    [0,p.footRecess,1,0,true],[.35,p.footRecess,1,0,true],[.60,p.footRecess-.003,1,0,true],
    [.66,.079,1,0,true],[.685,.073,1,0,true],[.700,.060,1,0,true],[.705,.040,1,0,true],
    [p.footInnerRadius,.025,1,0,true],[.720,p.footContactY,1,0,true],[.795,p.footContactY,1,0,true],
    [.815,.025,1,0,true],[.827,.042,1,0,true],[p.baseRadius,.065,1,0,true]
  ];
  const append=(curve,count,planar=false)=>{for(let i=1;i<=count;i++){const q=curve.getPoint(i/count);profile.push([q.x,q.y,0,undefined,planar]);}};
  // A rounded lower body and nearly upright upper walls, rather than a
  // flared bowl. Keep the recessed underside and small foot in one shell.
  append(new T.CubicBezierCurve(new T.Vector2(p.baseRadius,.065),new T.Vector2(.88,.085),new T.Vector2(.91,.25),new T.Vector2(.92,.46)),32);
  const shoulder=p.height-.075;
  append(new T.CubicBezierCurve(new T.Vector2(.92,.46),new T.Vector2(.94,.80),new T.Vector2(p.topRadius,1.22),new T.Vector2(p.topRadius,shoulder)),48);
  const lipOuter=p.topRadius,lipY=p.height-p.rimWall/2,lipInner=lipOuter-p.rimWall;
  append(new T.CubicBezierCurve(new T.Vector2(p.topRadius,shoulder),new T.Vector2(p.topRadius,1.430),new T.Vector2(lipOuter,1.435),new T.Vector2(lipOuter,lipY)),8);
  for(let i=1;i<=24;i++){const a=i/24*Math.PI;profile.push([lipOuter-p.rimWall/2+p.rimWall/2*Math.cos(a),lipY+p.rimWall/2*Math.sin(a),0]);}
  append(new T.CubicBezierCurve(new T.Vector2(lipInner,lipY),new T.Vector2(lipInner,1.20),new T.Vector2(.855,.80),new T.Vector2(.84,.46)),48);
  append(new T.CubicBezierCurve(new T.Vector2(.84,.46),new T.Vector2(.82,.27),new T.Vector2(.73,.19),new T.Vector2(.56,.19)),24);
  profile.push([.56,.19,0,0,true],[.36,.18,0,0,true],[.14,.18,0,0,true],[0,.18,0,0,true]);
  const warp=(r,y,a)=>{
    const irregular=r*(.006*Math.sin(3*a+.5)+.003*Math.sin(5*a+y));
    return [(r+irregular)*Math.cos(a),y+.008*Math.sin(3*a)*Math.pow(y/p.height,3)*Math.min(1,r/.5),(r+irregular)*Math.sin(a)];
  };
  group.add(revolve(profile,[glaze,clay],'Rounded small cup with upright walls and recessed foot',160,warp));return group;
}

function pumpkin(T,textures) {
  const p=dimensions.pumpkin,{material,revolve}=helpers(T,textures),group=new T.Group();
  const glaze=material('pumpkin-glaze',0xd4cbb7,.39),black=material('stem-glaze',0x1c1b1c,.26),clay=material('bowl-clay',0xb19b77,.85);
  const profile=[[0,.022,1,0,true],[.40,.022,1,.02,true],[.72,.022,1,.04,true]];
  // Broad flattened shoulders and a shallow top depression, in one surface.
  for(let i=0;i<=100;i++){
    const a=Math.PI*.15+(Math.PI*.86-Math.PI*.15)*i/100;
    const y=p.height/2-(p.height/2-.015)*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.78);
    const r=p.radius*Math.pow(Math.sin(a),.72);
    profile.push([r,y,0,i/100]);
  }
  const last=profile.at(-1);profile.push([last[0],last[1],0,0,true]);
  // Smoothly pull the shoulders down into the stem socket. Radial grooves
  // continue into this surface instead of stopping at a flat center disc.
  const socket=new T.CubicBezierCurve(new T.Vector2(last[0],last[1]),new T.Vector2(.55,1.64),new T.Vector2(.41,p.centerHeight+.02),new T.Vector2(p.centerRadius,p.centerHeight));
  for(let i=1;i<=32;i++){const q=socket.getPoint(i/32);profile.push([q.x,q.y,0,0,true]);}
  profile.push([.22,p.centerHeight-.015,0,0,true],[0,p.centerHeight-.015,0,0,true]);
  const warp=(r,y,a)=>{
    const lobe=1-p.groove*Math.pow((1+Math.cos(p.lobes*a+.10*Math.sin(y*2)))/2,4);
    const organic=1+.012*Math.sin(3*a+.3)+.008*Math.sin(7*a+y*2);
    const neckGroove=p.neckGrooveDepth*Math.exp(-(((r-.48)/.28)**2))*Math.pow((1+Math.cos(p.lobes*a+.10*Math.sin(y*2)))/2,3)*Math.min(1,r/.25);
    return [r*lobe*organic*Math.cos(a),y+.012*Math.sin(4*a)*Math.min(1,r/.8)-(y>1.25?neckGroove:0),r*lobe*organic*Math.sin(a)];
  };
  group.add(revolve(profile,[glaze,clay],'Continuous ten-lobed ceramic pumpkin body',240,warp));
  const path=new T.CatmullRomCurve3([
    new T.Vector3(.06,p.centerHeight-.04,-.02),new T.Vector3(.15,1.77,.01),new T.Vector3(.12,2.13,.05),
    new T.Vector3(-.08,2.47,.10),new T.Vector3(-.35,2.43,.13),new T.Vector3(-.52,2.18,.13),
    new T.Vector3(-.47,1.96,.05),new T.Vector3(-.24,1.97,-.02),new T.Vector3(-.16,2.20,-.06)
  ],false,'centripetal');
  const n=180,sides=32,frames=path.computeFrenetFrames(n,false),pos=[],uv=[],idx=[];
  for(let i=0;i<=n;i++){
    const t=i/n,c=path.getPointAt(t),r=p.stemThicknessScale*(p.stemBaseRadius*(1-t)+.061*t+.028*Math.exp(-(((t-.24)/.16)**2))+.022*Math.exp(-(((t-.60)/.13)**2)));
    for(let j=0;j<=sides;j++){
      const a=j/sides*Math.PI*2,twist=.7*t+.12*Math.sin(t*9),irregular=1+.085*Math.cos(a*3+t*8)+.035*Math.sin(a*5+t*12);
      const v=c.clone().addScaledVector(frames.normals[i],Math.cos(a+twist)*r*irregular).addScaledVector(frames.binormals[i],Math.sin(a+twist)*r*(.72+.08*Math.sin(t*6))*irregular);
      pos.push(v.x,v.y,v.z);uv.push(j/sides,t);
    }
  }
  for(let i=0;i<n;i++)for(let j=0;j<sides;j++){const a=i*(sides+1)+j,b=a+sides+1;idx.push(a,a+1,b,b,a+1,b+1);}
  for(const i of [0,n]){
    const c=path.getPointAt(i/n),ci=pos.length/3;pos.push(c.x,c.y,c.z);uv.push(.5,i/n);
    for(let j=0;j<sides;j++){const a=i*(sides+1)+j;if(i===0)idx.push(ci,a+1,a);else idx.push(ci,a,a+1);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const stem=new T.Mesh(g,black);stem.name='Thick twisted sculpted stalk seated in depressed grooved center';group.add(stem);return group;
}

export function createCup(T,id=1,{textures=true}={}) {
  if(!objects.some(o=>o.id===id))throw new Error('Unknown object '+id);
  const group=id===1?purpleCup(T,1,{textures}):id<5?originalCup(T,id,{textures}):id===5?bowl(T,textures):pumpkin(T,textures);
  group.name=objects[id-1].name;group.userData={...group.userData,cupId:id,objectId:id};
  group.traverse(o=>{if(o.isMesh){
    o.castShadow=true;o.receiveShadow=true;
    // Adjacent strips share a material; merge their draw groups.
    const merged=[];
    for(const g of o.geometry.groups){const last=merged.at(-1);if(last&&last.materialIndex===g.materialIndex&&last.start+last.count===g.start)last.count+=g.count;else merged.push({...g});}
    o.geometry.groups=merged;
  }});return group;
}
export function createModel(T) {
  const n=Number(new URLSearchParams(globalThis.location?.search||'').get('object')||1);
  return createCup(T,objects.some(o=>o.id===n)?n:1);
}
