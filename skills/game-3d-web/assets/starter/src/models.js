// GLB models embedded in the HTML file. Sources and licences: CREDITS.md
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import hero from './models/hero.glb'; import hatch from './models/hatch.glb'; import minivan from './models/minivan.glb'; import keivan from './models/keivan.glb'; import taxi from './models/taxi.glb'; import pickup from './models/pickup.glb'; import moped from './models/moped.glb'; import shipper from './models/shipper.glb'; import mopedLod from './models/moped-lod.glb';
const L=new GLTFLoader(), load=async b=>(await L.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
// Convert to Float32, turn the car to face -z, optionally recolour by condition
function geo(m,turn=true){ m.updateMatrixWorld(true); const s=m.geometry, g=new THREE.BufferGeometry(); for(const k of ['position','normal','color']){ const a=s.attributes[k]; if(!a) continue; const f=new Float32Array(a.count*3), v=new THREE.Vector4(); for(let i=0;i<a.count;i++){ v.fromBufferAttribute(a,i); f.set([v.x,v.y,v.z],i*3); } g.setAttribute(k,new THREE.BufferAttribute(f,3)); }
  g.setIndex(s.index); g.applyMatrix4(m.matrixWorld); if(turn) g.rotateY(Math.PI); return g; }
export function recolor(g,test,hex){ const o=g.clone(), a=o.attributes.color, c=new THREE.Color(hex); for(let i=0;i<a.count;i++){ const r=a.getX(i),v=a.getY(i),b=a.getZ(i); if(test(r,v,b)){ const k=Math.max(r,v,b)*1.6; a.setXYZ(i,c.r*k,c.g*k,c.b*k); } } return o; }
export async function loadModels(){
  const [H,...rest]=await Promise.all([hero,hatch,minivan,keivan,taxi,pickup,moped,shipper,mopedLod].map(load)), M={ hero:{}, wheel:{} };
  H.traverse(o=>{ if(!o.isMesh) return; const w=o.name.startsWith('wheel_'); (w?M.wheel:M.hero)[o.name.replace('wheel_','')]=geo(o,!w); });
  ['hatch','minivan','keivan','taxi','pickup','moped','shipper','mopedLod'].forEach((k,i)=>rest[i].traverse(o=>{ if(o.isMesh) M[k]=geo(o); })); return M; }

const P=o=>new THREE.MeshPhysicalMaterial(o), S=o=>new THREE.MeshStandardMaterial(o);
export const heroMats={ paint:P({color:0xa50d12,metalness:.55,roughness:.34,clearcoat:1,clearcoatRoughness:.03}), trim:P({color:0x0b0c0e,metalness:.3,roughness:.3,clearcoat:1,clearcoatRoughness:.06}), glass:S({color:0x050709,roughness:.03,metalness:.25}), black:S({color:0x08090a,roughness:.7}),
  tail:S({color:0x300000,emissive:0xff1408,emissiveIntensity:7}), signal:S({color:0x301400,emissive:0xff7a10,emissiveIntensity:.6}), head:S({color:0x222222,emissive:0xdfeaff,emissiveIntensity:6}), chrome:S({color:0xdddddd,roughness:.08,metalness:1}),
  rim:S({color:0x8d9298,roughness:.25,metalness:.9}), disc:S({color:0x777777,roughness:.45,metalness:1}), caliper:S({color:0xb01212,roughness:.4}), tire:S({color:0x0b0b0c,roughness:.82}) };
// Fast wheels: lay a blurred disc over the rim, because screen motion blur does not know the wheel is turning
function spinDisc(){ const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d'); for(let r=8;r<126;r+=1.5){ const a=r<26?.9:r>112?.95:.55+.3*Math.sin(r*.45)+.12*Math.sin(r*1.7), v=70+60*Math.sin(r*.33)+50*Math.exp(-(((r-114)/7)**2)); x.strokeStyle=`rgba(${v},${v+3},${v+7},${Math.min(1,a)})`; x.lineWidth=2; x.beginPath(); x.arc(128,128,r,0,7); x.stroke(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return S({map:t,transparent:true,opacity:0,roughness:.3,metalness:.75,depthWrite:false}); }
export function makeHero(M){ const g=new THREE.Group(); g.body=new THREE.Group(); g.add(g.body); g.wheels=[];
  const add=(p,geo,k)=>{ const m=new THREE.Mesh(geo,heroMats[k]); m.castShadow=m.receiveShadow=true; p.add(m); };
  for(const k in M.hero) add(g.body,M.hero[k],k);
  for(const [x,z] of [[-.98,-1.485],[.98,-1.485],[-.98,1.31],[.98,1.31]]){ const s=new THREE.Group(), w=new THREE.Group(); s.position.set(x,.383,z); if(x<0) s.rotation.y=Math.PI; for(const k in M.wheel) add(k==='caliper'?s:w,M.wheel[k],k); s.add(w); if(!g.disc) g.disc=spinDisc(); const d=new THREE.Mesh(new THREE.CircleGeometry(.268,48).rotateY(Math.PI/2),g.disc); d.position.x=.112; s.add(d); g.add(s); g.wheels.push({s,w,front:z<0,flip:x<0}); }
  g.hw=1.02; g.hl=2.15; return g; }
export function setHeroEnv(t){ for(const k of ['paint','trim','glass','chrome','rim']){ heroMats[k].envMap=t; heroMats[k].envMapIntensity=t?1.25:1; heroMats[k].needsUpdate=true; } }
// Traffic cars: dark colours shine like glass, pure red at the back is a tail light
export const trafficMat=S({vertexColors:true,roughness:.4,metalness:.1});
trafficMat.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vBack;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBack=position.z;'); s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vBack;'); s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float lum=dot(vColor.rgb,vec3(.3,.6,.1)); float roughnessFactor=mix(.12,.38,smoothstep(.01,.07,lum));')
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vec3(4.,.15,.08)*step(.72,vBack)*step(.12,vColor.r)*step(vColor.g*7.,vColor.r)*step(vColor.b*7.,vColor.r);'); };
