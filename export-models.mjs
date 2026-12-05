// Self-contained GLB 2.0 exporter for these static, indexed ceramic meshes.
// Embeds the glaze and photo-derived motif textures; no rendering required.
import * as THREE from './vendor/three.module.min.js';
import { createCup, objects } from './model.js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
await mkdir(new URL('./exports/',import.meta.url),{recursive:true});
for(const {id,file} of objects){
  const root=createCup(THREE,id,{textures:false}); root.updateMatrixWorld(true);
  const gltf={asset:{version:'2.0',generator:'Photo-to-Three.js pottery reconstruction'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[],images:[],textures:[],samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:33071}]};
  const chunks=[];let length=0;const matCache=new Map(),texCache=new Map();
  function append(bytes,target){const padded=Buffer.alloc(Math.ceil(bytes.length/4)*4);bytes.copy(padded);const i=gltf.bufferViews.length;gltf.bufferViews.push({buffer:0,byteOffset:length,byteLength:bytes.length,...(target?{target}:{})});chunks.push(padded);length+=padded.length;return i;}
  function accessor(array,itemSize,target,minmax=false){
    const componentType=array instanceof Float32Array?5126:array instanceof Uint32Array?5125:5123;
    const view=append(Buffer.from(array.buffer,array.byteOffset,array.byteLength),target);
    const a={bufferView:view,componentType,count:array.length/itemSize,type:{1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4'}[itemSize]};
    if(minmax){a.min=Array(itemSize).fill(Infinity);a.max=Array(itemSize).fill(-Infinity);for(let i=0;i<array.length;i++) {if(!Number.isFinite(array[i]))throw Error('Nonfinite geometry');const k=i%itemSize;a.min[k]=Math.min(a.min[k],array[i]);a.max[k]=Math.max(a.max[k],array[i]);}}
    const index=gltf.accessors.length;gltf.accessors.push(a);return index;
  }
  async function texture(file){
    if(!texCache.has(file)){
      const data=await readFile(new URL('./textures/'+file,import.meta.url));
      const image=gltf.images.length;gltf.images.push({bufferView:append(data),mimeType:file.endsWith('.png')?'image/png':'image/jpeg',name:file});
      const ti=gltf.textures.length;gltf.textures.push({source:image,sampler:0});texCache.set(file,ti);
    }
    return texCache.get(file);
  }
  async function material(mat){
    if(matCache.has(mat.uuid))return matCache.get(mat.uuid);
    const isCat=mat.name.startsWith('cat-'),file=mat.name+(isCat?'.png':'.jpg');
    const m={name:mat.name,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],baseColorTexture:{index:await texture(file)},metallicFactor:0,roughnessFactor:mat.roughness},doubleSided:mat.side===THREE.DoubleSide};
    if(mat.name==='dark-refined')m.pbrMetallicRoughness.metallicRoughnessTexture={index:await texture('dark-refined-roughness.jpg')};
    // Preserve the gallery's glaze sheen in downloadable models as well.
    if(mat.clearcoat>0){
      gltf.extensionsUsed=['KHR_materials_clearcoat'];
      m.extensions={KHR_materials_clearcoat:{clearcoatFactor:mat.clearcoat,clearcoatRoughnessFactor:mat.clearcoatRoughness}};
    }
    if(isCat){m.alphaMode='MASK';m.alphaCutoff=.08;}
    const index=gltf.materials.length;gltf.materials.push(m);matCache.set(mat.uuid,index);return index;
  }
  const meshes=[];root.traverse(o=>{if(o.isMesh)meshes.push(o);});
  for(const mesh of meshes){
    const g=mesh.geometry,attrs={};
    if(!g.index) g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
    for(const [name,semantic] of [['position','POSITION'],['normal','NORMAL'],['uv','TEXCOORD_0']])if(g.attributes[name]){
      const array=g.attributes[name].array.slice();
      // glTF images use top-origin texture coordinates; Three's maps flip Y.
      if(name==='uv')for(let i=1;i<array.length;i+=2)array[i]=1-array[i];
      attrs[semantic]=accessor(array,g.attributes[name].itemSize,34962,name==='position');
    }
    const groups=g.groups.length?g.groups:[{start:0,count:g.index.count,materialIndex:0}];const primitives=[];
    for(const part of groups){const mat=Array.isArray(mesh.material)?mesh.material[part.materialIndex]:mesh.material;
      primitives.push({attributes:attrs,indices:accessor(g.index.array.slice(part.start,part.start+part.count),1,34963),material:await material(mat)});}
    const mi=gltf.meshes.length;gltf.meshes.push({name:mesh.name,primitives});
    gltf.scenes[0].nodes.push(gltf.nodes.length);gltf.nodes.push({name:mesh.name,mesh:mi,matrix:mesh.matrixWorld.toArray()});
  }
  gltf.buffers.push({byteLength:length});
  const json=Buffer.from(JSON.stringify(gltf));const jp=Buffer.alloc(Math.ceil(json.length/4)*4,32);json.copy(jp);
  const bin=Buffer.concat(chunks);const header=Buffer.alloc(12);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(12+8+jp.length+8+bin.length,8);
  const jh=Buffer.alloc(8);jh.writeUInt32LE(jp.length);jh.writeUInt32LE(0x4e4f534a,4);const bh=Buffer.alloc(8);bh.writeUInt32LE(bin.length);bh.writeUInt32LE(0x004e4942,4);
  const result=Buffer.concat([header,jh,jp,bh,bin]);await writeFile(new URL(`./exports/${file}.glb`,import.meta.url),result);
  console.log(`${file}.glb: ${meshes.length} meshes, ${(result.length/1024).toFixed(0)} KiB`);
}
