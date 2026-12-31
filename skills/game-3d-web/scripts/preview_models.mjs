#!/usr/bin/env node
// Draws a preview sheet of several GLB models with size and triangle count, to choose by eye before using them.
// Usage (in a folder with three and esbuild): node preview_models.mjs out.png a.glb b.glb ...   [--view back|side|front]
import { build } from 'esbuild'; import { readFile, writeFile, mkdtemp } from 'node:fs/promises'; import { spawnSync } from 'node:child_process'; import os from 'node:os'; import path from 'node:path';
const a=process.argv.slice(2), vi=a.indexOf('--view'), view=vi>=0?a.splice(vi,2)[1]:'back', [out,...files]=a;
if(!files.length){ console.error('Required: out.png and at least one .glb file'); process.exit(1); }
const src=`import * as T from 'three'; import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'; import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'; import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const F=window.FILES,W=380,H=300,C=Math.min(4,F.length),R=Math.ceil(F.length/C); const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}); r.setSize(W*C,H*R); r.toneMapping=T.ACESFilmicToneMapping; r.setScissorTest(true); document.body.style.margin=0; document.body.append(r.domElement);
const env=new T.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture, L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), info=[];
for(let i=0;i<F.length;i++){ try{ const b=Uint8Array.from(atob(F[i].d),c=>c.charCodeAt(0)).buffer, g=await L.parseAsync(b,''), s=new T.Scene(); s.background=new T.Color(0xc4ccd4); s.environment=env; s.add(g.scene); const B=new T.Box3().setFromObject(g.scene),z=B.getSize(new T.Vector3()),c=B.getCenter(new T.Vector3()); let t=0,m=0; g.scene.traverse(o=>{ if(o.isMesh){ m++; t+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3; } });
 const d=z.length()*1.15, v={back:[.6,.45,1],front:[.6,.45,-1],side:[1,.2,0.01]}[window.VIEW], cam=new T.PerspectiveCamera(32,W/H,.01,1e4); cam.position.set(...v).normalize().multiplyScalar(d*1.35).add(c); cam.lookAt(c); const x=i%C*W,y=(R-1-(i/C|0))*H; r.setViewport(x,y,W,H); r.setScissor(x,y,W,H); r.render(s,cam);
 const l=document.createElement('div'); l.style.cssText='position:absolute;font:12px sans-serif;left:'+(x+6)+'px;top:'+((i/C|0)*H+6)+'px'; l.textContent=F[i].n+' | '+z.toArray().map(k=>k.toFixed(2)).join('x')+' m | '+Math.round(t)+' tris | '+m+' mesh'; document.body.append(l); info.push(l.textContent);
}catch(e){ info.push(F[i].n+' FAIL '+e.message); } } window.DONE=info;`;
const js=(await build({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].text;
const F=await Promise.all(files.map(async f=>({n:path.basename(f,'.glb').slice(0,28),d:(await readFile(f)).toString('base64')})));
const dir=await mkdtemp(path.join(os.tmpdir(),'pv-')), html=path.join(dir,'i.html'), C=Math.min(4,F.length);
await writeFile(html,`<body><script>FILES=${JSON.stringify(F)};VIEW=${JSON.stringify(view)}</script><script type=module>${js.replaceAll('</script','<\\/script')}</script>`);
const py=`import sys\nfrom playwright.sync_api import sync_playwright\nwith sync_playwright() as p:\n b=p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);g=b.new_page(viewport={"width":int(sys.argv[3]),"height":int(sys.argv[4])});g.goto("file://"+sys.argv[1]);g.wait_for_function("window.DONE",timeout=120000);print("\\n".join(g.evaluate("DONE")));g.screenshot(path=sys.argv[2]);b.close()`;
const r=spawnSync('python3',['-c',py,html,out,String(C*380),String(Math.ceil(F.length/C)*300)],{stdio:'inherit'}); process.exit(r.status??1);
