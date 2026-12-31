#!/usr/bin/env node
// Prepares a downloaded model for a game: drops hidden parts, removes textures and logos, merges by material role, reduces, compresses.
// npm i -D @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer
// Usage: node prep_model.mjs config.json   (sample: assets/starter/assets-src/hero.json)
// Config: { in, out, drop:[node name regex], roles:{ "material name regex": "role" }, wheel:{ node, name }, tris, scale? }
// Result: one mesh per role; the wheel is its own mesh centred at the origin so it can spin.
import { readFile } from 'node:fs/promises'; import path from 'node:path';
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, unweld, normals, simplifyPrimitive, quantize, prune, dedup } from '@gltf-transform/functions'; import { MeshoptSimplifier } from 'meshoptimizer';
const cf=process.argv[2]; if(!cf){ console.error('A .json config file is required'); process.exit(1); }
const C=JSON.parse(await readFile(cf,'utf8')), dir=path.dirname(path.resolve(cf)), at=p=>path.resolve(dir,p);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS); await MeshoptSimplifier.ready;
const src=await io.read(at(C.in)), drop=(C.drop||[]).map(r=>new RegExp(r,'i')), roles=Object.entries(C.roles||{}).map(([r,v])=>[new RegExp(r,'i'),v]);
const groups={}, add=(k,p,i)=>{ (groups[k]??={pos:[],nor:[],col:[],idx:[]}); const g=groups[k], b=g.pos.length/3; g.pos.push(...p.pos); g.nor.push(...p.nor); g.col.push(...p.col); for(const x of i) g.idx.push(b+x); };
const under=(n,name)=>{ for(;n;n=n.getParentNode()) if(n.getName()===name) return true; return false; };
let before=0;
for(const n of src.getRoot().listNodes()){ const m=n.getMesh(); if(!m||drop.some(r=>{ for(let q=n;q;q=q.getParentNode()) if(r.test(q.getName())) return true; return false; })) continue;
  const W=n.getWorldMatrix(), wheel=C.wheel&&under(n,C.wheel.node), isWheel=C.wheel?.others&&new RegExp(C.wheel.others).test(n.getParentNode()?.getName()||''); if(isWheel&&!wheel) continue;
  const flip=(W[0]*(W[5]*W[10]-W[6]*W[9])-W[4]*(W[1]*W[10]-W[2]*W[9])+W[8]*(W[1]*W[6]-W[2]*W[5]))<0, s=C.scale||1, o=wheel?C.wheel.center:[0,0,0];
  for(const p of m.listPrimitives()){ const mat=p.getMaterial(), mn=mat?.getName()||'', role=(roles.find(([r])=>r.test(mn))||[0,'black'])[1]; if(role==='drop') continue;
    const P=p.getAttribute('POSITION'), N=p.getAttribute('NORMAL'), K=p.getAttribute('COLOR_0'), I=p.getIndices(), out={pos:[],nor:[],col:[]}, v=[], f=mat?.getBaseColorFactor()||[1,1,1,1];
    for(let i=0;i<P.getCount();i++){ P.getElement(i,v); out.pos.push(...[0,1,2].map(k=>(W[k]*v[0]+W[4+k]*v[1]+W[8+k]*v[2]+W[12+k]-o[k])*s));
      N.getElement(i,v); const q=[0,1,2].map(k=>W[k]*v[0]+W[4+k]*v[1]+W[8+k]*v[2]), l=Math.hypot(...q)||1; out.nor.push(...q.map(x=>x/l));
      const c=[1,1,1,1]; if(K) K.getElement(i,c); out.col.push(c[0]*f[0],c[1]*f[1],c[2]*f[2]); }
    const ix=I?Array.from(I.getArray()):[...Array(P.getCount()).keys()]; if(flip) for(let i=0;i<ix.length;i+=3) [ix[i],ix[i+1]]=[ix[i+1],ix[i]];
    before+=ix.length/3; add((wheel?C.wheel.name+'_':'')+role,out,ix); } }
// "flat": true for small background cars: merges vertices by position + colour (dropping normals) so the mesh reduces well, then rebuilds flat normals
const flat=C.flat; const d=new Document(), buf=d.createBuffer(), scene=d.createScene(), total=Object.values(groups).reduce((a,g)=>a+g.idx.length/3,0), ratio=Math.min(1,(C.tris||1e9)/total);
const acc=(t,a)=>d.createAccessor().setType(t).setArray(a).setBuffer(buf); let after=0;
for(const [k,g] of Object.entries(groups)){ const m=d.createMaterial(k), p=d.createPrimitive().setMaterial(m).setIndices(acc('SCALAR',new Uint32Array(g.idx))).setAttribute('POSITION',acc('VEC3',new Float32Array(g.pos))).setAttribute('NORMAL',acc('VEC3',new Float32Array(g.nor)));
  if(flat) p.setAttribute('NORMAL',null); if(C.colors) p.setAttribute('COLOR_0',acc('VEC3',new Float32Array(g.col)));
  scene.addChild(d.createNode(k).setMesh(d.createMesh(k).addPrimitive(p))); }
await d.transform(weld());
for(const m of d.getRoot().listMeshes()) for(const p of m.listPrimitives()){ if(ratio<1) simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio,error:C.error||.0015}); after+=p.getIndices().getCount()/3; }
if(flat) await d.transform(unweld(),normals({overwrite:true}));
await d.transform(prune({keepAttributes:true}),dedup(),quantize({quantizePosition:14,quantizeNormal:10}));
await io.write(at(C.out),d); console.log(path.basename(C.out),`triangles ${before|0} -> ${after|0}, ${((await readFile(at(C.out))).length/1024).toFixed(0)} KB, roles: ${Object.keys(groups).join(', ')}`);
