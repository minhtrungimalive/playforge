// Compresses a GLB for the web: node pack.mjs in.glb out.glb [texture size] [triangle ratio]
import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS} from '@gltf-transform/extensions'; import {textureCompress,resample,prune,dedup,weld,simplify,meshopt} from '@gltf-transform/functions'; import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'fs';
const [,,i,o,sz=2048,ra=1]=process.argv; await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder}); const d=await io.read(i);
// only hair keeps transparency, as a cut-out, to avoid sorting errors
for(const m of d.getRoot().listMaterials()){if(m.getName().startsWith('Hair'))m.setAlphaMode('MASK').setAlphaCutoff(.42).setDoubleSided(true);else m.setAlphaMode('OPAQUE').setDoubleSided(false)}
const S=+sz; await d.transform(dedup(),prune(),weld(),resample());
if(+ra<1)await d.transform(simplify({simplifier:MeshoptSimplifier,ratio:+ra,error:.002}));
for(const [re,s,q] of [[/baseColor|emissive/,S,86],[/normal/,S,88],[/metallicRoughness|occlusion/,S/2,82]])await d.transform(textureCompress({encoder:sharp,targetFormat:'webp',slots:re,resize:[s,s],quality:q}));
await d.transform(meshopt({encoder:MeshoptEncoder,level:'medium'})); await io.write(o,d);
let t=0;for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())t+=p.getIndices().getCount()/3; console.log(o,Math.round(t),'triangles',(fs.statSync(o).size/1e6).toFixed(1),'MB',d.getRoot().listAnimations().map(a=>a.getName()).join(' '),d.getRoot().listTextures().map(t=>t.getSize().join('x')+' '+(t.getImage().length/1e6).toFixed(2)).join(', '));
