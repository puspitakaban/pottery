import * as T from './vendor/three.module.min.js';
import {createCup,objects} from './model.js';
import {cups} from './cups.js';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
for(const entry of objects){
  const model=createCup(T,entry.id,{textures:false});let triangles=0;
  model.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position;
    for(const attr of Object.values(g.attributes))for(const x of attr.array)assert.ok(Number.isFinite(x),`${entry.name}: nonfinite attribute`);
    if(g.index){for(const i of g.index.array)assert.ok(i>=0&&i<p.count,`${entry.name}: index out of bounds`);triangles+=g.index.count/3;}else triangles+=p.count/3;
    for(const group of g.groups)assert.ok(group.start+group.count<=(g.index?.count||p.count));
  });
  const bounds=new T.Box3().setFromObject(model).getSize(new T.Vector3());assert.ok(bounds.x>0&&bounds.y>0&&bounds.z>0);
  if(entry.id===2){
    // Check the thick paddle's vertices, edge midpoints and triangle centers:
    // its buried cap must not cut across the curved inner wall.
    const g=model.getObjectByName('Broad cupped paddle handle with low flared root and rounded tip').geometry,p=g.attributes.position;
    const vertex=i=>new T.Vector3().fromBufferAttribute(p,i);
    const clear=q=>{
      const {x,y,z}=q;if(y<.22||y>cups[2].height-.03)return;
      const t=(y-.22)/(cups[2].height-.25),a=Math.atan2(z,x);
      const inner=.91+.075*t+.01*Math.sin(t*Math.PI*2)-cups[2].wall+.007*Math.sin(a*3+.7)+.004*Math.sin(a*7+y*1.8);
      assert.ok(Math.hypot(x,z)>=inner+.001,'Turquoise paddle penetrates the inner wall');
    };
    for(let i=0;i<g.index.count;i+=3){
      const a=vertex(g.index.getX(i)),b=vertex(g.index.getX(i+1)),c=vertex(g.index.getX(i+2));
      for(const q of [a,b,c,a.clone().lerp(b,.5),b.clone().lerp(c,.5),c.clone().lerp(a,.5),a.clone().add(b).add(c).multiplyScalar(1/3)])clear(q);
    }
  }
  if(entry.id===3){
    // Regression: the upper handle root used to show as a white protrusion
    // inside the mug. Its vertices must stay outside the drinking cavity.
    const handle=model.getObjectByName('Rounded oval loop handle').geometry.attributes.position;
    for(let i=0;i<handle.count;i++){
      const x=handle.getX(i),y=handle.getY(i),z=handle.getZ(i);if(y<.3||y>1.85)continue;
      const t=(y-.22)/(cups[3].height-.25),a=Math.atan2(z,x);
      const taper=T.MathUtils.smoothstep(t,.86,1),wall=cups[3].wall-(cups[3].wall-cups[3].rimWall)*taper;
      const inner=.875+.118*Math.sin(t*Math.PI*.69)+.025*t-wall+.007*Math.sin(a*3+.7)+.004*Math.sin(a*7+y*1.8);
      assert.ok(Math.hypot(x,z)>=inner+.002,'Cat mug handle penetrates the inner wall');
    }
  }
  const bytes=await readFile(new URL(`./exports/${entry.file}.glb`,import.meta.url));
  assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);
  const jsonLength=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+jsonLength).toString());
  const binStart=20+jsonLength+8,binLength=bytes.readUInt32LE(20+jsonLength);assert.equal(binStart+binLength,bytes.length);
  for(const v of doc.bufferViews)assert.ok((v.byteOffset||0)+v.byteLength<=binLength,'buffer view overrun');
  const sizes={5126:4,5125:4,5123:2},components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
  for(const a of doc.accessors)assert.ok((a.byteOffset||0)+a.count*sizes[a.componentType]*components[a.type]<=doc.bufferViews[a.bufferView].byteLength,'accessor overrun');
  for(const img of doc.images){const v=doc.bufferViews[img.bufferView],start=binStart+(v.byteOffset||0);assert.ok(img.mimeType==='image/png'?bytes.readUInt32BE(start)===0x89504e47:bytes.readUInt16BE(start)===0xffd8,'invalid embedded image');}
  console.log(`${entry.name}: ${triangles.toLocaleString()} triangles, valid geometry and GLB`);
}
