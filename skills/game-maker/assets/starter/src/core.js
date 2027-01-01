// SHARED CORE for every 2D genre. A game only exports one object that follows this contract:
//   { id, name, help, W, H, pad:'buttons'|'stick'|null,
//     create(seed, level) -> S          state as PURE DATA (works with structuredClone)
//     step(S, input, dt) -> events[]    the rules: no drawing, no sound, no Math.random
//     draw(g, S, view, t)               only reads S
//     fx: { eventName:(e, juice) => {} } visual and sound feedback for events
//     bot(S) -> input                   a machine player, to check the game can be won
//     hud(S) -> [row1, row2]            each row: text, or a list of chips: text | {hearts,max} | {icon,text}
//     theme                             the art direction, from makeTheme() in theme.js
//     stars(S) -> 1..3, progress(S) -> 0..1   optional, for the result screen
//   }  S.over = null | 'win' | 'lose'; S.score is a number.
// Because step() is pure data: tests run in Node, bots can try moves ahead, bugs replay from their seed.
export const H = 1/60;
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,k)=>a+(b-a)*k, TAU=Math.PI*2;
export const noInput=()=>({ x:0, y:0, jump:false, jumpHit:false, tap:null, swipe:null });
// Seeded randomness; its state lives in S.r, so it can be saved and cloned
export function rnd(S){ S.r=(S.r+0x6D2B79F5)|0; let t=Math.imul(S.r^S.r>>>15,1|S.r); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }

// ---- Synthesised sound, no files ----
let ac, master, muted=false;
export const sound={ quiet:false, // true while the title screen plays the game by itself
 
  unlock(){ if(!ac){ const A=globalThis.AudioContext||globalThis.webkitAudioContext; if(!A) return; ac=new A(); master=ac.createGain(); master.gain.value=muted?0:.5; master.connect(ac.destination); } if(ac.state==='suspended') ac.resume(); },
  mute(m){ muted=m; if(master) master.gain.setTargetAtTime(m?0:.5,ac.currentTime,.02); }, get muted(){ return muted; }, get ctx(){ return ac; },
  tone(f,d=.12,{type='triangle',to=f,vol=.25,at=0}={}){ if(!ac||sound.quiet) return; const o=ac.createOscillator(), g=ac.createGain(), t=ac.currentTime+at; o.type=type; o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.006); g.gain.exponentialRampToValueAtTime(.0008,t+d); o.connect(g).connect(master); o.start(t); o.stop(t+d+.02); },
  noise(d=.15,{freq=900,vol=.25}={}){ if(!ac||sound.quiet) return; const n=ac.sampleRate*d|0, b=ac.createBuffer(1,n,ac.sampleRate), a=b.getChannelData(0); for(let i=0;i<n;i++) a[i]=(Math.random()*2-1)*(1-i/n)**2; const s=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain(); f.type='lowpass'; f.frequency.value=freq; g.gain.value=vol; s.buffer=b; s.connect(f).connect(g).connect(master); s.start(); },
  // Music: an array of MIDI notes, 0 is a rest. Scheduled 0.2 s ahead so slow frames do not make it stutter
  music(song){ clearInterval(sound.timer); if(!song||!ac) return; let i=0, next=ac.currentTime+.1; const beat=60/song.bpm/2; sound.timer=setInterval(()=>{ if(ac.state!=='running') return; if(next<ac.currentTime) next=ac.currentTime+.05; while(next<ac.currentTime+.2){ song.tracks.forEach(t=>{ const n=t.notes[i%t.notes.length]; if(n) sound.tone(440*2**((n-69)/12),beat*(t.len||1.6),{type:t.type||'sine',vol:t.vol||.06,at:next-ac.currentTime}); }); i++; next+=beat; } },60); },
};

// ---- Game feel: particles, shake, freeze, floating text ----
export class Juice{
  constructor(){ this.p=[]; this.t=[]; this.shakeV=0; this.stop=0; this.flashV=0; this.calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; }
  burst(x,y,color,n=10,{speed=160,size=4,life=.5,grav=300}={}){ for(let i=0;i<n&&this.p.length<400;i++){ const a=Math.random()*TAU, v=speed*(.3+Math.random()*.7); this.p.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:life*(.6+Math.random()*.4),m:life,s:size*(.5+Math.random()*.7),c:color,g:grav}); } }
  text(x,y,s,color='#fff',size=18){ this.t.push({x,y,s,c:color,z:size,l:.9}); }
  shake(v){ if(!this.calm) this.shakeV=Math.max(this.shakeV,v); } hitstop(s){ this.stop=Math.max(this.stop,s); } flash(v=.4){ if(!this.calm) this.flashV=v; }
  step(dt){ for(const q of this.p){ q.vy+=q.g*dt; q.x+=q.vx*dt; q.y+=q.vy*dt; q.l-=dt; } this.p=this.p.filter(q=>q.l>0); for(const q of this.t){ q.y-=42*dt; q.l-=dt; } this.t=this.t.filter(q=>q.l>0); this.shakeV*=Math.exp(-dt*9); this.flashV=Math.max(0,this.flashV-dt*2.4); }
  draw(g){ for(const q of this.p){ g.globalAlpha=Math.min(1,q.l/q.m*1.6); g.fillStyle=q.c; g.beginPath(); g.arc(q.x,q.y,q.s,0,TAU); g.fill(); } g.textAlign='center'; g.textBaseline='middle'; for(const q of this.t){ g.globalAlpha=Math.min(1,q.l*2.5); g.font=`800 ${q.z}px ${Juice.font}`; g.lineWidth=4; g.lineJoin='round'; g.strokeStyle='#0009'; g.strokeText(q.s,q.x,q.y); g.fillStyle=q.c; g.fillText(q.s,q.x,q.y); } g.globalAlpha=1; }
}
Juice.font='system-ui,sans-serif'; // set from the theme
export const store={ get(k,d){ try{ return JSON.parse(localStorage.getItem('game.'+k))??d; }catch{ return d; } }, set(k,v){ try{ localStorage.setItem('game.'+k,JSON.stringify(v)); }catch{} } };

import { teach,drawPrompt } from './teach.js';
// ---- Runs a game on canvas ----
export class Runner{
  constructor(canvas,{onEnd,onHud}={}){ this.c=canvas; this.g=canvas.getContext('2d'); this.onEnd=onEnd; this.onHud=onHud; this.keys=new Set(); this.pads=new Set(); this.in=noInput(); this.paused=true; this.t=0;
    const kd=e=>{ if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)&&e.target===document.body) e.preventDefault(); if(!e.repeat&&['Space','ArrowUp','KeyW'].includes(e.code)) this.in.jumpHit=true; this.keys.add(e.code); };
    addEventListener('keydown',kd); addEventListener('keyup',e=>this.keys.delete(e.code)); addEventListener('blur',()=>{ this.keys.clear(); this.pads.clear(); this.ptr=null; });
    canvas.addEventListener('pointerdown',e=>{ if(this.ptr) return; const p=this.pt(e); canvas.setPointerCapture(e.pointerId); this.ptr={id:e.pointerId,sx:p.x,sy:p.y,x:p.x,y:p.y,used:false}; });
    canvas.addEventListener('pointermove',e=>{ const q=this.ptr; if(q?.id!==e.pointerId) return; const p=this.pt(e); q.x=p.x; q.y=p.y; const dx=p.x-q.sx,dy=p.y-q.sy; if(!q.used&&Math.hypot(dx,dy)>16&&this.game?.pad!=='stick'){ q.used=true; this.in.swipe={x:q.sx,y:q.sy,dx:Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0,dy:Math.abs(dx)>Math.abs(dy)?0:Math.sign(dy)}; } });
    canvas.addEventListener('pointerup',e=>{ const q=this.ptr; if(q?.id!==e.pointerId) return; if(!q.used&&Math.hypot(q.x-q.sx,q.y-q.sy)<14) this.in.tap={x:q.sx,y:q.sy}; this.ptr=null; }); canvas.addEventListener('pointercancel',()=>this.ptr=null);
    addEventListener('resize',()=>this.size()); let last=0,acc=0; const loop=t=>{ requestAnimationFrame(loop); const dt=Math.min(.1,(t-last)/1000||0); last=t; if(!this.game) return; if(!this.paused){ if(this.juice.stop>0) this.juice.stop-=dt; else{ acc+=dt; while(acc>=H){ this.tick(this.attract?{...noInput(),...(this.game.bot?.(this.S)||{})}:this.input()); acc-=H; } } this.t+=dt; this.juice.step(dt); } this.draw(); }; requestAnimationFrame(loop); }
  pt(e){ const v=this.view; return { x:(e.clientX*this.dpr-v.ox)/v.k, y:(e.clientY*this.dpr-v.oy)/v.k }; }
  size(){ const d=this.dpr=Math.min(devicePixelRatio||1,2), w=this.c.width=innerWidth*d|0, h=this.c.height=innerHeight*d|0, G=this.game; if(!G) return; const k=Math.min(w/G.W,h/G.H), ox=(w-G.W*k)/2, oy=(h-G.H*k)/2; this.view={k,ox,oy,x0:-ox/k,y0:-oy/k,x1:(w-ox)/k,y1:(h-oy)/k}; } // x0..x1, y0..y1: the real screen area, so the background can fill it
  start(game,seed=1,level=0,attract=false){ this.attract=attract; this.prompt=null;
    // the first-minute lesson: once per player per game, never during the title's attract mode (see teach.js)
    this.lesson=game.teach&&!attract?teach(game.teach,{seen:store.get('taught.'+game.id,false),onDone:()=>store.set('taught.'+game.id,true)}):null; this.level=level; this.game=game; this.S=game.create(seed,level); this.juice=new Juice(); this.t=0; this.in=noInput(); this.ptr=null; this.ended=false; this.paused=false; this.size(); }
  input(){ const i=this.in,K=this.keys,P=this.pads, has=(...a)=>a.some(k=>K.has(k)||P.has(k)); i.x=(has('ArrowRight','KeyD','right')?1:0)-(has('ArrowLeft','KeyA','left')?1:0); i.y=(has('ArrowDown','KeyS')?1:0)-(has('ArrowUp','KeyW')?1:0); i.jump=has('Space','ArrowUp','KeyW','jump');
    if(this.game.pad==='stick'&&this.ptr){ const dx=this.ptr.x-this.ptr.sx, dy=this.ptr.y-this.ptr.sy, l=Math.hypot(dx,dy); if(l>6){ const m=Math.min(1,l/46); i.x=dx/l*m; i.y=dy/l*m; } } return i; }
  tick(i){ if(this.S.over){ if(this.attract){ if((this.wait=(this.wait||0)+1)>90){ this.wait=0; this.start(this.game,(this.S.r>>>0)%9973+2,this.level,true); } return; } if(!this.ended){ this.ended=true; setTimeout(()=>this.onEnd?.(this.S),700); } return; } { const ev=this.game.step(this.S,i,H); for(const e of ev) this.game.fx[e.type]?.(e,this.juice); if(this.lesson) this.prompt=this.lesson.update(this.S,ev,i,H); } this.in.tap=this.in.swipe=null; this.in.jumpHit=false; }
  draw(){ const {g,view:v,juice:j}=this, s=j.shakeV; g.setTransform(1,0,0,1,0,0); g.globalAlpha=1; g.setTransform(v.k,0,0,v.k,v.ox+Math.sin(this.t*71)*s*v.k,v.oy+Math.cos(this.t*83)*s*v.k); this.game.draw(g,this.S,v,this.t,j);
    if(this.ptr&&this.game.pad==='stick'){ const p=this.ptr; g.fillStyle='#ffffff22'; g.beginPath(); g.arc(p.sx,p.sy,46,0,TAU); g.fill(); const l=Math.hypot(p.x-p.sx,p.y-p.sy)||1,m=Math.min(46,l); g.fillStyle='#ffffff66'; g.beginPath(); g.arc(p.sx+(p.x-p.sx)/l*m,p.sy+(p.y-p.sy)/l*m,20,0,TAU); g.fill(); }
    g.setTransform(v.k,0,0,v.k,v.ox,v.oy); this.onHud?.(this.attract?[]:this.game.hud(this.S)); if(this.prompt&&!this.S.over&&!this.attract) drawPrompt(g,v,this.prompt,this.t);
    if(j.flashV>0){ g.fillStyle=`rgba(255,255,255,${j.flashV})`; g.fillRect(v.x0,v.y0,v.x1-v.x0,v.y1-v.y0); } }
}
export const rr=(g,x,y,w,h,r)=>{ g.beginPath(); g.roundRect(x,y,w,h,r); };
