// Reconstructed from the additional IMG_8333–IMG_8336 side and edge views.
export const dimensions={height:1.42,topRadius:.945,baseRadius:1.025,wall:.074,handleReach:.55,handleThickness:.060,handleRootBottom:.22,handleRootTop:1.40,handleReferenceHeight:1.60,handleRakeDegrees:5,handleInset:.026};
export function createCup(T,id=1,{textures=true}={}) {
 if(id!==1)throw new Error('This revision contains cup 1 only.');
 const p=dimensions,group=new T.Group();group.name='Cup 1 — purple glaze';group.userData={cupId:1,dimensions:p};
 const loader=textures?new T.TextureLoader():null,cache=new Map();
 function map(file,color=true){
  if(!textures)return null;if(cache.has(file))return cache.get(file);
  const t=loader.load(new URL('./textures/'+file,import.meta.url).href);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;t.wrapS=T.RepeatWrapping;cache.set(file,t);return t;
 }
 function mat(name,roughness,color){const bare=name==='cup1-base',timber=name==='dark-refined';return new T.MeshPhysicalMaterial({name,color:textures?0xffffff:color,map:map(name+'.jpg'),roughness,roughnessMap:timber?map('dark-refined-roughness.jpg',false):null,metalness:0,clearcoat:bare?0:timber?.20:.48,clearcoatRoughness:timber?.30:.20,bumpMap:bare?null:map(timber?'dark-refined-bump.jpg':'glaze-bump.jpg',false),bumpScale:timber?.001:.0015});}
 const outer=mat('purple-refined',.30,0x9b76a6),inner=mat('purple-interior',.28,0x936c9d),base=mat('cup1-base',.86,0x885941),handle=mat('dark-refined',.58,0x322c27),floor=mat('purple-floor',.28,0x9971a3);
 const points=[];function add(r,y,m){points.push({r,y,m});}
 // Wider flat base, soft bottom corner, and straight walls tapering inward
 // toward the opening, as shown in the newly supplied edge-on views.
 add(0,.018,2);add(.42,.018,2);add(.82,.018,2);add(p.baseRadius*.96,.018,2);
 add(p.baseRadius-.014,.025,0);add(p.baseRadius,.045,0);
 const lipY=p.height-p.wall/2;
 function radiusAtY(y){const t=T.MathUtils.clamp((y-.07)/(lipY-.07),0,1);return p.baseRadius+(p.topRadius-p.baseRadius)*t+.004*Math.sin(Math.PI*t);}
 for(let i=0;i<=72;i++){const y=.07+(lipY-.07)*i/72;add(radiusAtY(y),y,0);}
 const R=points.at(-1).r;
 for(let i=1;i<=24;i++){const a=i/24*Math.PI;add(R-p.wall*.5+p.wall*.5*Math.cos(a),lipY+p.wall*.5*Math.sin(a),i<13?0:1);}
 for(let i=72;i>=0;i--){const y=.17+(lipY-.17)*i/72;add(radiusAtY(y)-p.wall,y,1);}
 add(.91,.135,1);add(.84,.119,3);add(.72,.115,3);add(.48,.115,3);add(.20,.115,3);add(0,.115,3);
 const pos=[],uv=[],idx=[],n=192;
 for(const q of points)for(let j=0;j<=n;j++){
  const a=j/n*Math.PI*2,f=Math.min(1,q.r/.7);
  const dr=f*(.004*Math.cos(3*a+.5)+.002*Math.sin(5*a+q.y));
  const x=(q.r+dr)*Math.cos(a),z=(q.r+dr)*Math.sin(a);
  const y=q.y+f*.006*Math.sin(3*a+.8)*Math.pow(q.y/p.height,3);
  pos.push(x,y,z);
  if(q.m===2||q.m===3)uv.push(.5+x*.475,.5+z*.475);
  else uv.push(j/n,Math.max(0,Math.min(1,q.y/p.height)));
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 for(let i=0;i<points.length-1;i++){const start=idx.length;for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;idx.push(a,b,a+1,b,b+1,a+1);}g.addGroup(start,idx.length-start,points[i].m);}
 g.setIndex(idx);g.computeVertexNormals();
 // Average the duplicated seam normals so the smooth wall has no vertical seam.
 const normal=g.attributes.normal;
 for(let i=0;i<points.length;i++){const a=i*(n+1),b=a+n;const v=new T.Vector3().fromBufferAttribute(normal,a).add(new T.Vector3().fromBufferAttribute(normal,b)).normalize();normal.setXYZ(a,v.x,v.y,v.z);normal.setXYZ(b,v.x,v.y,v.z);}
 const body=new T.Mesh(g,[outer,inner,base,floor]);body.name='Hollow cup tapering from a wide flat base to a narrower rounded opening';group.add(body);
 // A shorter, almost semicircular solid fin. Its buried root follows the
 // tapered wall instead of using the old vertical attachment and large rake.
 const centerShift=(p.height-p.handleReferenceHeight)/2;
 const root=p.handleRootBottom+centerShift,top=p.handleRootTop+centerShift,center=(root+top)/2;
 const lowerX=radiusAtY(root)-p.handleInset,upperX=radiusAtY(top)-p.handleInset,rootX=radiusAtY(center)-p.handleInset,tipX=rootX+p.handleReach;
 const s=new T.Shape();s.moveTo(lowerX,root);s.lineTo(upperX,top);
 s.bezierCurveTo(upperX+p.handleReach*.58,top,tipX,center+(top-center)*.55,tipX,center);
 s.bezierCurveTo(tipX,center-(top-center)*.55,lowerX+p.handleReach*.58,root,lowerX,root);
 const h=new T.ExtrudeGeometry(s,{depth:p.handleThickness,steps:1,curveSegments:56,bevelEnabled:true,bevelSize:.014,bevelThickness:.010,bevelSegments:5});
 h.translate(0,0,-p.handleThickness*.5);
 const a=h.attributes.position,u=h.attributes.uv;
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),out=Math.max(0,x-(radiusAtY(y)-p.handleInset));
  a.setY(i,y+Math.tan(T.MathUtils.degToRad(p.handleRakeDegrees))*out);
  a.setZ(i,a.getZ(i)*(1-.18*Math.min(1,out/p.handleReach)));
  u.setXY(i,(x-rootX)/(p.handleReach+.04),y/p.height);
 }
 h.computeVertexNormals();const fin=new T.Mesh(h,handle);fin.name='Short centered semicircular fin reconstructed from new side and edge views';group.add(fin);
 group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});return group;
}
export function createModel(T){return createCup(T,1);}
