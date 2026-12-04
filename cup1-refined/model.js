export const dimensions={height:1.62,topRadius:1.015,waistRadius:.966,baseRadius:.993,wall:.057,handleReach:.68,handleThickness:.105};
export function createCup(T,id=1,{textures=true}={}) {
 if(id!==1)throw new Error('This revision contains cup 1 only.');
 const p=dimensions,group=new T.Group();group.name='Cup 1 — purple glaze';group.userData={cupId:1,dimensions:p};
 const loader=textures?new T.TextureLoader():null,cache=new Map();
 function map(file,color=true){
  if(!textures)return null;if(cache.has(file))return cache.get(file);
  const t=loader.load(new URL('./textures/'+file,import.meta.url).href);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;t.wrapS=T.RepeatWrapping;cache.set(file,t);return t;
 }
 function mat(name,roughness,color){return new T.MeshPhysicalMaterial({name,color:textures?0xffffff:color,map:map(name+'.jpg'),roughness,metalness:0,clearcoat:.42,clearcoatRoughness:.15,bumpMap:map('glaze-bump.jpg',false),bumpScale:.003});}
 const outer=mat('purple-refined',.25,0x9b76a6),inner=mat('purple-interior',.24,0x936c9d),base=mat('cup1-base',.81,0x885941),handle=mat('dark-refined',.28,0x322c27),floor=mat('purple-floor',.25,0x9971a3);
 const points=[];function add(r,y,m){points.push({r,y,m});}
 // Flat underside, softened base corner, subtly concave walls, restrained lip.
 add(0,.012,2);add(.40,.012,2);add(.82,.012,2);add(.965,.016,2);
 add(.987,.026,0);add(.999,.049,0);add(.999,.075,0);
 function radius(t){return .993-.030*Math.sin(Math.PI*t)+.022*t*t;}
 for(let i=0;i<=64;i++){const t=i/64;add(radius(t),.08+(p.height-.108)*t,0);}
 const R=points.at(-1).r;
 for(let i=1;i<=18;i++){const a=i/18*Math.PI;add(R-p.wall*.5+p.wall*.5*Math.cos(a),p.height-.028+p.wall*.5*Math.sin(a),i<11?0:1);}
 for(let i=64;i>=0;i--){const t=i/64;add(radius(t)-p.wall,.16+(p.height-.20)*t,1);}
 add(.902,.126,1);add(.86,.112,3);add(.76,.103,3);add(.52,.10,3);add(.20,.10,3);add(0,.10,3);
 const pos=[],uv=[],idx=[],n=192;
 for(const q of points)for(let j=0;j<=n;j++){
  const a=j/n*Math.PI*2,f=Math.min(1,q.r/.7);
  const dr=f*(.005*Math.cos(3*a+.5)+.003*Math.sin(5*a+q.y));
  const x=(q.r+dr)*Math.cos(a),z=(q.r+dr)*Math.sin(a);
  const y=q.y+f*.009*Math.sin(3*a+.8)*Math.pow(q.y/p.height,3);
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
 const body=new T.Mesh(g,[outer,inner,base,floor]);body.name='Hollow gently waisted cup with rounded rim and flat clay underside';group.add(body);
 // Solid asymmetric fin: high attachment reaches the rim; lower root continues
 // down the wall while the rounded outer lobe stops above the base.
 const s=new T.Shape();s.moveTo(.963,.12);s.lineTo(.972,1.594);
 s.bezierCurveTo(1.19,1.54,1.48,1.43,1.60,1.24);
 s.bezierCurveTo(1.79,1.01,1.75,.79,1.62,.66);
 s.bezierCurveTo(1.48,.51,1.23,.49,1.078,.47);
 s.bezierCurveTo(1.04,.36,1.01,.19,.963,.12);
 const h=new T.ExtrudeGeometry(s,{depth:p.handleThickness,steps:1,curveSegments:48,bevelEnabled:true,bevelSize:.022,bevelThickness:.022,bevelSegments:5});
 h.translate(0,0,-p.handleThickness*.5);
 const a=h.attributes.position,u=h.attributes.uv;
 for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i);a.setZ(i,a.getZ(i)+.025*((x-.97)/.76)**2);u.setXY(i,(x-.96)/.85,y/p.height);}
 h.computeVertexNormals();const fin=new T.Mesh(h,handle);fin.name='Solid cupped dark fin attached at rim';group.add(fin);
 group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});return group;
}
export function createModel(T){return createCup(T,1);}
