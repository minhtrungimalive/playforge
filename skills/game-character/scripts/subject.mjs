#!/usr/bin/env node
// Measures any GLB against the four things every game subject needs: proportions, surface, shading and texture, physics.
// Works for people, creatures, vehicles and props. It reads the file only; no browser needed.
//
//   node subject.mjs hero.glb --type person --style realistic
//   node subject.mjs car.glb --type vehicle --screen 0.25 --height 1080   # the subject fills 25% of a 1080-pixel-high screen
//
// --type   person | creature | vehicle | prop          (default: person if it has a skeleton, else prop)
// --style  realistic | heroic | stylised | chibi        (people only; default realistic)
// --screen share of the screen height the subject fills in play (default 0.2), --height screen height in pixels (default 1080)
import { NodeIO } from '@gltf-transform/core';
const a=process.argv.slice(2), opt=(k,d)=>{ const i=a.indexOf('--'+k); return i<0?d:a[i+1]; }, file=a.find(x=>!x.startsWith('--')&&a[a.indexOf(x)-1]?.startsWith('--')!==true)||a[0];
if(!file){ console.error('Usage: node subject.mjs file.glb [--type person|creature|vehicle|prop] [--style realistic|heroic|stylised|chibi] [--screen 0.2] [--height 1080]'); process.exit(1); }
let io=new NodeIO(); try{ const { ALL_EXTENSIONS }=await import('@gltf-transform/extensions'); const { MeshoptDecoder }=await import('meshoptimizer'); await MeshoptDecoder.ready; io=io.registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder}); }catch{ console.log('  (install @gltf-transform/extensions and meshoptimizer to read compressed files)'); }
const doc=await io.read(file), root=doc.getRoot(); let fails=0, warns=0;
const say=(lvl,msg)=>{ console.log(`  ${lvl.padEnd(5)} ${msg}`); if(lvl==='FAIL') fails++; if(lvl==='WARN') warns++; }, ok=(c,msg,soft)=>say(c?'PASS':soft?'WARN':'FAIL',msg), f=(v,n=2)=>(+v).toFixed(n);

// ---- gather geometry in world space (bind pose for skinned meshes) ----
const P=[], parts=[]; let tris=0;
const mul=(A,B)=>{ const o=new Array(16); for(let c=0;c<4;c++) for(let r=0;r<4;r++) o[c*4+r]=A[r]*B[c*4]+A[4+r]*B[c*4+1]+A[8+r]*B[c*4+2]+A[12+r]*B[c*4+3]; return o; };
for(const node of root.listNodes()){ const mesh=node.getMesh(); if(!mesh) continue; const M=node.getWorldMatrix(), skin=node.getSkin(); let lo=[1e9,1e9,1e9], hi=[-1e9,-1e9,-1e9], n0=P.length/3, J=null;
  if(skin){ const ibm=skin.getInverseBindMatrices(), e=new Array(16); J=skin.listJoints().map((j,i)=>{ if(ibm) ibm.getElement(i,e); return ibm?mul(j.getWorldMatrix(),e):j.getWorldMatrix(); }); }   // a skinned mesh ignores its own node: place each vertex by its bones at rest
  for(const p of mesh.listPrimitives()){ const pos=p.getAttribute('POSITION'); if(!pos) continue; const idx=p.getIndices(); tris+=(idx?idx.getCount():pos.getCount())/3; const v=[0,0,0], jn=J&&p.getAttribute('JOINTS_0'), wt=J&&p.getAttribute('WEIGHTS_0'), jj=[0,0,0,0], ww=[0,0,0,0];
    for(let i=0;i<pos.getCount();i++){ pos.getElement(i,v); let x=0,y=0,z=0;
      if(jn&&wt){ jn.getElement(i,jj); wt.getElement(i,ww); let sw=ww[0]+ww[1]+ww[2]+ww[3]||1; for(let k=0;k<4;k++){ if(!ww[k]) continue; const m=J[jj[k]], q=ww[k]/sw; x+=q*(m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12]); y+=q*(m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13]); z+=q*(m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]); } }
      else { x=M[0]*v[0]+M[4]*v[1]+M[8]*v[2]+M[12]; y=M[1]*v[0]+M[5]*v[1]+M[9]*v[2]+M[13]; z=M[2]*v[0]+M[6]*v[1]+M[10]*v[2]+M[14]; }
      P.push(x,y,z); lo=[Math.min(lo[0],x),Math.min(lo[1],y),Math.min(lo[2],z)]; hi=[Math.max(hi[0],x),Math.max(hi[1],y),Math.max(hi[2],z)]; } }
  parts.push({name:node.getName()||mesh.getName(),lo,hi,n:P.length/3-n0}); }
if(!P.length){ console.error('No meshes in this file'); process.exit(1); }
let lo=[1e9,1e9,1e9], hi=[-1e9,-1e9,-1e9]; for(let i=0;i<P.length;i+=3) for(let k=0;k<3;k++){ lo[k]=Math.min(lo[k],P[i+k]); hi[k]=Math.max(hi[k],P[i+k]); }
const size=hi.map((v,k)=>v-lo[k]), [Wd,Ht,Ln]=size, skins=root.listSkins(), clips=root.listAnimations(), mats=root.listMaterials(), texs=root.listTextures();
const type=opt('type',skins.length?'person':'prop'), style=opt('style','realistic'), share=+opt('screen',.2), screen=+opt('height',1080), px=share*screen;
console.log(`${file}: ${type}${type==='person'?', '+style:''}`);
console.log(`  ${f(Wd)} wide x ${f(Ht)} tall x ${f(Ln)} long (m) | ${Math.round(tris)} triangles | ${mats.length} materials | ${texs.length} textures | ${skins.reduce((s,k)=>s+k.listJoints().length,0)} bones | ${clips.length} clips`);

// ---- 1. PROPORTIONS ----
console.log('Proportions');
ok(Math.abs(lo[1])<Math.max(.02,Ht*.02),`stands on the ground (lowest point y = ${f(lo[1],3)})`);
const REAL={ person:[.9,2.3], vehicle:[.9,4.5], creature:[.1,8], prop:[.02,30] }[type]||[.02,30]; ok(Ht>=REAL[0]&&Ht<=REAL[1],`height ${f(Ht)} m is a real-world size for a ${type} (${REAL[0]} to ${REAL[1]} m): one unit = one metre`,type!=='person');
if(type==='person'){ // find the neck: the narrowest slice in the upper body, close to the centre line, then count heads
  const cx=(lo[0]+hi[0])/2, N=100, w=Array.from({length:N},()=>[1e9,-1e9]); for(let i=0;i<P.length;i+=3){ const x=P[i]-cx, t=(P[i+1]-lo[1])/Ht; if(Math.abs(x)>Ht*.3||t<.5) continue; const k=Math.min(N-1,Math.floor((t-.5)/.5*N)); w[k][0]=Math.min(w[k][0],x); w[k][1]=Math.max(w[k][1],x); }
  const wd=w.map(q=>q[1]>q[0]?q[1]-q[0]:0); let headW=0, neck=N-1, k=N-1;
  for(;k>0;k--){ headW=Math.max(headW,wd[k]); if(wd[k]<headW*.85&&wd[k-1]<=wd[k]) break; }          // going down from the crown: the head widens, then narrows
  for(neck=k;k>0;k--){ if(wd[k]<wd[neck]) neck=k; if(wd[k]>wd[neck]*1.3) break; }                    // keep going to the narrowest point before the shoulders widen
  const neckY=.5+(neck+.5)/N*.5, heads=1/(1-neckY), R={ realistic:[6.8,8.2], heroic:[7.8,9], stylised:[4,6.8], chibi:[1.8,3.8] }[style]||[6.8,8.2];
  ok(heads>=R[0]&&heads<=R[1],`${f(heads,1)} heads tall, measured from the top to the narrowest point of the neck (${style}: ${R[0]} to ${R[1]}). A tall hat, big hair, ears or a thick collar that hides the neck throw this off; check by eye if it has one`,true);
  const sh=(()=>{ let m=0; for(let i=0;i<P.length;i+=3){ const t=(P[i+1]-lo[1])/Ht; if(t>neckY-.13&&t<neckY-.03) m=Math.max(m,Math.abs(P[i]-cx)); } return m*2; })();
  if(skins.length&&sh<Ht*.9) say('note',`shoulders ${f(sh/headW,1)} head-widths across (a realistic adult is about 2 to 3; a chibi about 1)`); }
if(type==='vehicle'){ const wh=parts.filter(p=>/wheel|tyre|tire/i.test(p.name)); ok(wh.length>=2,`${wh.length} separate wheel parts (names containing "wheel"): needed to spin and steer them`);
  if(wh.length>=2){ const up=Wd>Ln?0:2, zs=wh.map(p=>(p.lo[up]+p.hi[up])/2), wb=Math.max(...zs)-Math.min(...zs), len=Math.max(Wd,Ln), d=Math.max(...wh.map(p=>p.hi[1]-p.lo[1]));
    ok(wb/len>.5&&wb/len<.72,`wheelbase is ${f(wb/len*100,0)}% of the length (cars: 55 to 65%; under 50% looks like a toy)`,true); ok(d/Ht>.36&&d/Ht<.6,`wheel diameter is ${f(d/Ht*100,0)}% of the height (cars: 40 to 50%; lorries and buses less)`,true); ok(Math.min(...wh.map(p=>p.lo[1]))<.03,'tyres touch the ground',false); } }

// ---- 2. SURFACE ----
console.log('Surface');
const hasCol=root.listMeshes().some(m=>m.listPrimitives().some(p=>p.getAttribute('COLOR_0'))), lin=c=>c.slice(0,3), lumc=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]; let odd=[], blacks=[], whites=[]; const rough=new Set();
for(const m of mats){ const metal=m.getMetallicFactor(), r=m.getRoughnessFactor(), base=lin(m.getBaseColorFactor()), L=lumc(base), tex=!!m.getBaseColorTexture(), mr=!!m.getMetallicRoughnessTexture(); rough.add(mr?'map':f(r,1));
  if(!mr&&metal>.2&&metal<.8&&!m.getExtension('KHR_materials_clearcoat')) odd.push(`${m.getName()} (${f(metal)})`); if(!tex&&L<.002) blacks.push(m.getName()); if(!tex&&!hasCol&&L>.9&&!m.getEmissiveTexture()&&Math.max(...m.getEmissiveFactor())===0) whites.push(m.getName()); }
ok(mats.length>0,`${mats.length} materials: ${mats.map(m=>m.getName()||'unnamed').slice(0,12).join(', ')}`);
ok(!odd.length,odd.length?`half-metal values, which no real surface has: ${odd.join(', ')}. Use 0 (cloth, skin, paint, rubber) or 1 (bare metal); car paint is 0 with a clearcoat`:'every material is either metal or not',true);
ok(!blacks.length&&!whites.length,blacks.length||whites.length?`pure ${blacks.length?'black: '+blacks.join(', '):''}${whites.length?' white: '+whites.join(', '):''}. Real surfaces stay between about 4% and 90% brightness, or light cannot shape them`:'no pure black or pure white surfaces',true);
ok(rough.size>1||mats.length<2,rough.size>1?`${rough.size} different roughness values: surfaces can be told apart by shine`:'every material has the same roughness: metal, cloth and skin will all shine alike',true);

// ---- 3. SHADING AND TEXTURE ----
console.log('Shading and texture');
const big=mats.filter(m=>m.listParents().some(p=>p.propertyType==='Primitive')), nrm=big.filter(m=>m.getNormalTexture()).length, occ=big.filter(m=>m.getOcclusionTexture()).length;
const need=px>=180, fine=need&&!(type==='person'&&(style==='stylised'||style==='chibi')); ok(nrm>0||!fine,nrm?`${nrm} of ${big.length} materials have a normal map (small surface detail)`:fine?`no normal maps: at ${Math.round(px)} pixels tall the surface will look smooth and plastic. Bake one, or model the detail`:'no normal maps, which suits a smooth stylised look',true);
ok(occ>0||hasCol||!need,occ?`${occ} materials have baked occlusion (dark in the recesses)`:hasCol?'shade is baked into vertex colours':'no baked occlusion and no vertex colours: recesses will be as bright as ridges',true);
if(texs.length){ const sz=texs.map(t=>t.getSize()).filter(Boolean), mx=Math.max(...sz.map(s=>s[0])), need_=px*1.5; ok(mx>=Math.min(need_,4096)*.5,`largest texture ${mx} px for a subject ${Math.round(px)} px tall on screen (aim for about ${Math.round(need_)} px across the subject)`,true); ok(mx<=Math.max(512,need_*4),`textures are not oversized (${mx} px; more than ${Math.round(need_*4)} px is wasted memory at this distance)`,true); }
const budget=Math.round(px*px*.5/100)*100; ok(tris<=Math.max(1500,budget*3),`${Math.round(tris)} triangles for ${Math.round(px)} px on screen (about ${budget} is enough; beyond ${budget*3} they are smaller than pixels)`,true);

// ---- 4. PHYSICS ----
console.log('Physics');
if(type==='person'||type==='creature'){ ok(skins.length>0,skins.length?'has a skeleton':'no skeleton: it cannot bend',type==='creature');
  const loop=clips.map(c=>c.getName()); ok(clips.length>0,clips.length?`${clips.length} clips: ${loop.slice(0,10).join(', ')}${loop.length>10?'…':''}`:'no clips',true);
  const core=/^bip\d*\s|^mixamorig|^def[-_]|hips?|pelvis|spine|chest|neck|head|clav|shoulder|arm|elbow|hand|finger|thumb|index|middle|ring|pinky|thigh|leg|calf|knee|foot|toe|root|bip01$|eye|jaw|brow|lid|lip|cheek|nose|tongue|teeth|face|twist|upleg|nub|footsteps|ponytail/i;
  const extra=[...new Set(skins.flatMap(s=>s.listJoints().map(j=>j.getName())))].filter(n=>!core.test(n)), moving=new Set(clips.flatMap(c=>c.listChannels().map(ch=>ch.getTargetNode()?.getName())));
  const sec=extra.filter(n=>moving.has(n)); ok(sec.length>0,sec.length?`${sec.length} bones for things that swing (${sec.slice(0,6).join(', ')}) and they move in the clips`:extra.length?`bones for loose parts exist (${extra.slice(0,5).join(', ')}) but no clip moves them`:'nothing swings: no bones for hair, cloth, tail or straps. Add them and drive them with springs, or the figure moves like a statue',true);
  say('note','feet: run check.mjs for sliding, and match the game speed to the clip'); }
if(type==='vehicle'){ const wh=root.listNodes().filter(n=>/wheel/i.test(n.getName())&&n.getMesh()); let centred=0; for(const n of wh){ const m=n.getMesh(), b=[[1e9,1e9,1e9],[-1e9,-1e9,-1e9]], v=[0,0,0]; for(const p of m.listPrimitives()){ const pos=p.getAttribute('POSITION'); for(let i=0;i<pos.getCount();i++){ pos.getElement(i,v); for(let k=0;k<3;k++){ b[0][k]=Math.min(b[0][k],v[k]); b[1][k]=Math.max(b[1][k],v[k]); } } } const r=(b[1][1]-b[0][1])/2; if(Math.abs((b[0][1]+b[1][1])/2)<r*.08) centred++; }
  ok(wh.length&&centred===wh.length,wh.length?`${centred} of ${wh.length} wheels pivot at their own centre, so they can spin`:'no wheel nodes to spin',true);
  say('note','in the game: wheels turn at speed / radius, the body leans in corners and dips under braking, and sits on its own shadow'); }
if(type==='prop') say('note','give it a simple collision shape, a weight, and a sound and particles when hit');
console.log(fails?`${fails} failures, ${warns} warnings`:warns?`No failures, ${warns} warnings to judge`:'All passed'); process.exit(fails?1:0);
