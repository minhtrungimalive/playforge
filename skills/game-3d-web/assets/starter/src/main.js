import * as THREE from 'three';
import { FX,U,on } from './fx.js';
import { makeNoiseTextures,makeStoneTextures,puddleAt,rng } from './noise.js';
import { makeRoad,Mirror,RU } from './road.js';
import { Sky } from './sky.js';
import { Post } from './post.js';
import { World,Splash,makeTraffic } from './world.js';
import { sound } from './sound.js';
import { loadModels,makeHero,setHeroEnv } from './models.js';
import { SHOTS,filmLength,shotAt } from './film.js';

(async()=>{
const $=id=>document.getElementById(id), q=new URLSearchParams(location.search);
if(q.has('fx')){ const l=q.get('fx').split(','); FX.forEach(([k])=>U[k].value=l.includes(k)?1:0); } // ?fx=  all off; ?fx=noise,normal only those on
const renderer=new THREE.WebGLRenderer({canvas:$('c'),powerPreference:'high-performance'});
renderer.autoClear=false; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap; renderer.shadowMap.autoUpdate=false; renderer.info.autoReset=false;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(58,1,.3,700);
const aniso=renderer.capabilities.getMaxAnisotropy(), M=await loadModels(), [tNoise,tNorm]=makeNoiseTextures(aniso), [tStone,tStoneN]=makeStoneTextures(aniso), mirror=new Mirror(), road=makeRoad(tNoise,tNorm,tStone,tStoneN,mirror), sky=new Sky(renderer,scene,tNoise), world=new World(scene,tNoise,tNorm,M), splash=new Splash(scene), post=new Post(renderer);
const player=makeHero(M); scene.add(road,player);

// ---- Game state (separate from drawing) ----
const LANES=[-5.2,-1.75,1.75,5.2]; let R=rng(2024), R2=rng(9);
const S={x:1.75,z:0,vx:0,speed:12,stars:5,dist:0,hurt:0,over:false,near:0,wake:0}, input={dir:0,brake:false,target:null};
const traffic=makeTraffic(M); traffic.forEach(t=>scene.add(t));
let film=null; // not null while filming
function spawn(t,z){ for(let i=0;i<12;i++){ const car=t.hw>.5, x=(car?LANES[R()*4|0]:-6.1+R()*12.2), zz=z-R()*30;
    if(film&&Math.abs(x-film.lane)<(film.shot.keep??2.1)+t.hw) continue; // filming: keep the hero's lane clear
    if(traffic.some(o=>o!==t&&o.userData.on&&Math.abs(o.position.x-x)<o.hw+t.hw+.35&&Math.abs(o.position.z-zz)<o.hl+t.hl+3)) continue;
    if(car&&traffic.filter(o=>o!==t&&o.userData.on&&o.hw>.5&&Math.abs(o.position.z-zz)<16).length>=2) continue; // always leave at least 2 lanes open
    t.position.set(x,0,zz); t.userData={on:true,v:car?6+R()*3:6.5+R()*3.5,ph:R()*6,passed:false,x}; return; } t.userData.on=false; t.position.set(0,-50,z); }
function reset(){ R=rng(2024); Object.assign(S,{x:1.75,z:0,vx:0,speed:12,stars:5,dist:0,hurt:0,over:false,near:0,wake:0}); traffic.forEach(t=>t.userData={on:false}); traffic.forEach((t,i)=>spawn(t,-32-i*8)); post.first=true; }
let playing=false, paused=false; const best=v=>{ try{ if(v!==undefined) localStorage.setItem('drive.best',v); return +localStorage.getItem('drive.best')||0; }catch{ return 0; } };
function sheet(t,p,b){ playing=false; sound.engine(0); $('ot').textContent=t; $('res').textContent=p; $('again').textContent=b; $('over').style.display='grid'; $('again').focus({preventScroll:true}); }
function pause(){ if(!playing||S.over||film) return; sheet('Pause',`${Math.round(S.dist)} m`,'Resume'); paused=true; sound.suspend(); }
let mt; const say=t=>{ $('msg').textContent=t; $('msg').style.opacity=1; clearTimeout(mt); mt=setTimeout(()=>$('msg').style.opacity=0,900); };

function step(dt){ if(S.over) return;
  const wet=on('rough')?puddleAt(S.x,S.z):0, want=input.brake?7:Math.min(27,14+S.dist/160);
  S.speed+=(want*(1-.12*wet)-S.speed)*dt*(S.hurt>0?.5:1.1);
  let vx=input.dir*7.5; if(input.target!==null) vx=THREE.MathUtils.clamp((input.target-S.x)*7,-9,9);
  S.vx+=(vx-S.vx)*Math.min(1,dt*9); S.x=THREE.MathUtils.clamp(S.x+S.vx*dt,-6,6); S.z-=S.speed*dt; S.dist+=S.speed*dt; S.hurt=Math.max(0,S.hurt-dt);
  for(const t of traffic){ const u=t.userData; if(!u.on){ spawn(t,S.z-190); continue; }
    t.position.z-=u.v*dt; if(t.hw<.5) t.position.x=u.x+Math.sin(u.ph+S.dist*.02)*.18;
    const dx=Math.abs(t.position.x-S.x)-t.hw-.86, dz=Math.abs(t.position.z-S.z)-t.hl-1.95;
    if(dx<0&&dz<0&&S.hurt<=0){ S.stars--; S.hurt=1.6; S.speed=Math.min(S.speed*.4,u.v*.6); u.v+=5; // the hit car jumps ahead so stars are not lost in a row
       say('Crash, 1 star lost'); sound.noise(.35,{freq:900,vol:.5}); sound.tone(120,.3,{to:45,type:'square',vol:.14}); if(S.stars<=0){ S.over=true; const d=Math.round(S.dist), old=best(); if(d>old) best(d); sheet('Out of stars',`You drove ${d} m with ${S.near} near misses. ${d>old?'New record!':`Best: ${old} m.`}`,'Drive again'); } }
    if(!u.passed&&t.position.z>S.z+3){ u.passed=true; if(dx<.55&&S.hurt<=0){ S.near++; say('Near miss!'); sound.tone(520,.09,{to:780,vol:.16}); sound.tone(780,.12,{vol:.12,at:.07}); } }
    if(t.position.z>S.z+16||t.position.z<S.z-260) spawn(t,S.z-170); }
  S.wake+=((on('rough')&&S.speed>4?1:0)-S.wake)*dt*3;
  if(on('particles')&&on('rough')) for(const s of [-1,1]) for(const z of [1.31,-1.48]) splash.wheel(S.x+s*.95,S.z+z,S.speed,s,puddleAt(S.x+s*.95,S.z+z)*(z>0?1:.6),dt,R2);
  splash.step(dt); }

function bake(){ if(!on('sky')){ setHeroEnv(null); return; } // capture the street once, with cars hidden and road reflection off
  const hid=[player,...traffic,splash.o], v=hid.map(o=>o.visible), rf=U.reflect.value; hid.forEach(o=>o.visible=false); U.reflect.value=0; renderer.shadowMap.needsUpdate=true;
  setHeroEnv(sky.bakeStreet(new THREE.Vector3(S.x,1.1,S.z))); hid.forEach((o,i)=>o.visible=v[i]); U.reflect.value=rf; }
function applyFx(){ sky.apply(on('sky'),on('shadow')); world.apply(); splash.o.visible=on('particles'); splash.o.material.uniforms.sunny.value=on('sky')?1:0; bake(); document.querySelectorAll('#panel button').forEach(b=>b.setAttribute('aria-pressed',on(b.dataset.k))); }
let spin=0;
function place(dt){ player.position.set(S.x,0,S.z); player.rotation.set(0,-S.vx*.03,0); player.body.rotation.set((S.speed-(S.ps??S.speed))*.02,0,S.vx*.006); S.ps=S.speed; player.visible=film||S.hurt<=0||Math.floor(S.hurt*10)%2===0;
  spin+=S.speed*dt/.38; for(const w of player.wheels){ w.w.rotation.x=(w.flip?1:-1)*spin; w.s.rotation.y=(w.flip?Math.PI:0)-(w.front?S.vx*.05:0); }
  player.disc.opacity=THREE.MathUtils.smoothstep(S.speed,3,14)*.82;
  if(film){ const {shot,t}=film, c=shot.cam(t,S); cam.position.set(...c.pos); cam.fov=c.fov||40; cam.updateProjectionMatrix(); cam.up.set(c.roll||0,1,0); cam.lookAt(...c.look); }
  else { const k=dt?1-Math.exp(-dt*9):1, port=innerHeight>innerWidth; cam.position.x+=(S.x*(port?.95:.8)-cam.position.x)*k; cam.position.y=port?2.55:2.15; cam.position.z=S.z+(port?7.4:6.6); cam.lookAt(cam.position.x*.97,1.05,S.z-8); }
  cam.updateMatrixWorld(); road.position.z=Math.round((S.z-((film?.shot.behind??1)>2?70:170))/8)*8; world.update(S.z,film?film.shot.behind??1:1); sky.follow(cam,S.x,S.z); RU.car.value.set(S.x,S.z,S.speed,S.wake); RU.time.value=time; }
let time=0; function draw(dt){ time+=dt; renderer.info.reset(); renderer.shadowMap.needsUpdate=true;
  if(on('reflect')&&on('rough')) mirror.render(renderer,scene,cam,[road,splash.o]);
  post.render(scene,cam,player.position,dt,time);
  $('stars').textContent='★'.repeat(Math.max(0,S.stars))+'☆'.repeat(5-Math.max(0,S.stars)); $('spd').textContent=Math.round(S.speed*3.6); $('dist').textContent=Math.round(S.dist)+' m'; }

// ---- Controls: drag a finger or use the arrow keys ----
let drag=null; const cv=$('c'); cv.addEventListener('pointerdown',e=>{ drag={id:e.pointerId,x:e.clientX,s:S.x}; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove',e=>{ if(drag?.id===e.pointerId) input.target=THREE.MathUtils.clamp(drag.s+(e.clientX-drag.x)/innerWidth*15,-6,6); });
for(const n of ['pointerup','pointercancel']) cv.addEventListener(n,()=>{ drag=null; input.target=null; });
const keys=new Set(), sync=()=>{ input.dir=(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0); input.brake=keys.has('ArrowDown')||keys.has('KeyS'); };
addEventListener('keydown',e=>{ keys.add(e.code); sync(); }); addEventListener('keyup',e=>{ keys.delete(e.code); sync(); }); addEventListener('blur',()=>{ keys.clear(); sync(); });
$('again').onclick=()=>{ sound.unlock(); if(!paused) reset(); paused=false; playing=true; $('over').style.display='none'; }; $('pause').onclick=pause; $('mute').onclick=()=>{ sound.mute(!sound.muted); $('mute').setAttribute('aria-pressed',sound.muted); $('mute').style.opacity=sound.muted?.45:1; };
document.addEventListener('visibilitychange',()=>{ if(document.hidden) pause(); }); addEventListener('keydown',e=>{ if(e.code==='Escape'||e.code==='KeyP') pause(); }); $('cred').onclick=()=>{ $('src').style.display=$('src').style.display==='block'?'none':'block'; }; $('fxb').onclick=()=>{ const o=$('panel').style.display!=='grid'; $('panel').style.display=o?'grid':'none'; $('fxb').setAttribute('aria-expanded',o); };
for(const [k,n] of FX){ const b=document.createElement('button'); b.dataset.k=k; b.textContent=n; b.onclick=()=>{ U[k].value=on(k)?0:1; applyFx(); }; $('panel').append(b); }

let dpr=Math.min(devicePixelRatio||1,1.75); function resize(){ renderer.setPixelRatio(dpr); renderer.setSize(innerWidth,innerHeight,false); const w=Math.max(2,Math.floor(innerWidth*dpr)),h=Math.max(2,Math.floor(innerHeight*dpr)); post.setSize(w,h); mirror.setSize(w,h); splash.o.material.uniforms.h.value=h; cam.aspect=innerWidth/innerHeight; cam.fov=cam.aspect<1?60:50; cam.updateProjectionMatrix(); post.first=true; }
addEventListener('resize',resize); resize(); reset(); place(0); applyFx(); $('load').remove();

// ---- Filming: every frame is computed from its number, so slow machines still give smooth video ----
function filmFrame(i,fps){ const T=i/fps, s=shotAt(T); if(!s) return false;
  if(!film||film.shot!==s.shot){ const f=!film; film={shot:s.shot,t:0,lane:s.shot.x??1.75}; if(f||s.shot.z!==undefined){ R=rng(s.shot.seed??7); Object.assign(S,{x:film.lane,z:s.shot.z??0,vx:0,stars:5,hurt:0,over:false,wake:1,ps:undefined}); splash.a.fill(0); traffic.forEach(t=>t.userData={on:false}); traffic.forEach((t,j)=>spawn(t,S.z+(j%4?-8-j*5:55-j*3))); } S.speed=s.shot.speed; world.update(S.z,s.shot.behind??1); bake(); for(let k=0;k<50;k++) filmStep(1/60); place(1/60); post.first=true; }
  film.t=s.t; filmStep(1/fps/2); filmStep(1/fps/2); place(1/fps); $('hud').style.display=$('bar').style.display=$('over').style.display='none';
  $('cap').textContent=s.shot.text&&s.t>.25&&s.t<s.shot.dur-.2?s.shot.text:''; draw(1/fps); return true; }
function filmStep(dt){ const x=film.shot.steer?film.shot.steer(film.t):film.lane, px=S.x; S.x=x; S.vx=(x-px)/dt; S.speed=film.shot.speed; S.z-=S.speed*dt; for(const t of traffic){ const u=t.userData; if(u.on){ t.position.z-=u.v*dt; } if(!u.on||t.position.z>S.z+150||t.position.z<S.z-250) spawn(t,S.z-120); }
  if(on('particles')&&on('rough')) for(const s of [-1,1]) for(const z of [1.31,-1.48]) splash.wheel(S.x+s*.95,S.z+z,S.speed,s,puddleAt(S.x+s*.95,S.z+z)*(z>0?1:.6),dt,R2); splash.step(dt); }

// Loop: fixed 1/60 s simulation steps, drawn at the screen's rate
const H=1/60; let last=0,acc=0,slow=0,fast=0;
function frame(t){ requestAnimationFrame(frame); const dt=Math.min(.1,(t-last)/1000||0); last=t; if(playing){ acc+=dt; while(acc>=H&&playing){ step(H); acc-=H; } if(playing) sound.engine(S.speed,on('rough')?puddleAt(S.x+.9,S.z+1.3):0); } place(playing?dt:0); draw(playing?dt:0);
  if(dt>1/42) slow++; else fast++; if(slow+fast>=90){ if(slow>45&&dpr>.75){ dpr=Math.max(.75,dpr*.85); resize(); } else if(slow>45){ const k=['reflect','ao','volumetric'].find(on); if(k){ U[k].value=0; applyFx(); } } slow=fast=0; } } // weak device: lower the resolution, then drop heavy effects
const gone=()=>say('The graphics connection was lost, please reload the page'); cv.addEventListener('webglcontextlost',gone);
// Hook for test scripts: ?test stands still, call __game.run(n) yourself
sheet('Rainy Street','Drag a finger or use the arrow keys to weave through traffic. Each crash costs a star.','Play'); if(q.has('test')) $('over').style.display='none';
window.__game={puddleAt,scene,S,U,filmFrame,filmLength,SHOTS,input,applyFx,renderer,reset,run(n,bot){ for(let i=0;i<n;i++){ if(i===n-1) draw(H); bot?.(S,input,traffic); step(H); place(H); } draw(H); // draw 2 frames in a row so motion blur has a velocity
    renderer.getContext().finish(); return {...S,calls:renderer.info.render.calls,tris:renderer.info.render.triangles}; }};
if(q.has('film')){ let i=0,t0=0; const play=t=>{ t0||=t; const k=Math.floor((t-t0)/1000*30); if(k>i||!i){ i=k; if(!filmFrame(i,30)){ t0=t; i=0; film=null; } } requestAnimationFrame(play); }; requestAnimationFrame(play); } // ?film: watch the film in the page
else if(!q.has('test')) requestAnimationFrame(frame); else draw(0);

})().catch(e=>{ console.error(e); document.getElementById('load').textContent='The game could not open in this browser: '+e.message; });
