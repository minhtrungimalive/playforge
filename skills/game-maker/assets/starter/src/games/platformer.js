// PLATFORMER. What makes jumping feel good: coyote time, jump buffering, height by hold time, falling faster than rising.
import { clamp,TAU,sound,rr } from '../core.js';
const T=32, RUN=185, G=1900, JUMP=640;
// # ground  ^ spikes  o spark  b beetle  P start  D home door  = thin plank (jump through from below)
const LEVELS=[[
'................................................................',
'................................................................',
'................................................................',
'................................................................',
'................................................................',
'...............................o...................o............',
'..............................===.................===...........',
'......................o...o..................o..................',
'..............o......=======................===............o....',
'.............###....................##...................#####..',
'.P....o....#####..o..b....o....b...####...^^....o..b.....#####D.',
'##################.#########..#######################..#########',
'##################.#########..#######################..#########',
'##################.#########..#######################..#########'],[
'....................................................................',
'....................................................................',
'....................................................................',
'......................o.............................................',
'.....................===.................o..........................',
'................o.......................===.........................',
'...............===.................o................o...............',
'...........o.....................=====.............===..........o...',
'..........===...............................................######..',
'.....................o....####....^^.....###....b...........#######.',
'.P..o...^^..b...###......######..####...#####..o..^^..b..o..#######D',
'###############.####..############.#######.#######################',
'###############.####..############.#######.#######################',
'###############.####..############.#######.#######################']];
const MAPS=LEVELS.map(L=>{ const w=Math.max(...L.map(r=>r.length)), rows=L.map((r,i)=>r.padEnd(w,i>=11?'#':'.')); return { w, h:rows.length, at:(x,y)=>x<0||x>=w?'#':y<0||y>=rows.length?'.':rows[y][x], rows }; });
const solid=c=>c==='#';
export default { id:'platformer', name:'Firefly Home', kind:'Platformer', help:'Collect sparks, avoid spikes, stomp beetles, reach the door. Arrow keys and space, or the on-screen buttons.', W:420, H:448, pad:'buttons', levels:LEVELS.length,
  song:{ bpm:92, tracks:[{notes:[69,0,72,0,76,0,72,74,69,0,67,0,64,0,0,0],vol:.05},{notes:[45,0,0,0,52,0,0,0,41,0,0,0,48,0,0,0],vol:.08,len:3}] },
  create(seed,level=0){ const m=MAPS[level], S={ r:seed, level, x:0,y:0,vx:0,vy:0,face:1,ground:false,coy:0,buf:0,hp:3,inv:0,got:0,total:0,score:0,time:0,over:null,sq:0,coins:[],bugs:[],sx:0,sy:0,cx:0 };
    m.rows.forEach((r,j)=>[...r].forEach((c,i)=>{ const x=i*T+T/2,y=j*T+T/2; if(c==='P'){ S.x=S.sx=x; S.y=S.sy=y; } if(c==='o') S.coins.push({x,y,on:true}); if(c==='b') S.bugs.push({x,y:y+6,d:-1,on:true}); if(c==='D'){ S.dx=x; S.dy=y; } })); S.total=S.coins.length; return S; },
  step(S,I,dt){ const m=MAPS[S.level], ev=[], cell=(x,y)=>m.at(Math.floor(x/T),Math.floor(y/T)), HW=9, HH=12; S.time+=dt; S.inv=Math.max(0,S.inv-dt); S.sq*=Math.exp(-dt*12);
    const acc=S.ground?2200:1500; S.vx+=clamp(I.x*RUN-S.vx,-acc*dt,acc*dt); if(I.x) S.face=Math.sign(I.x);
    S.coy=S.ground?.1:S.coy-dt; S.buf=I.jumpHit?.12:S.buf-dt;
    if(S.buf>0&&S.coy>0){ S.vy=-JUMP; S.buf=S.coy=0; S.ground=false; S.sq=.28; ev.push({type:'jump',x:S.x,y:S.y+HH}); }
    if(!I.jump&&S.vy<-250) S.vy=-250;                               // release early for a low jump
    S.vy=Math.min(720,S.vy+G*(S.vy>0?1.25:1)*dt);
    let nx=S.x+S.vx*dt; const sd=Math.sign(S.vx); if(sd&&[-HH+1,0,HH-1].some(o=>solid(cell(nx+sd*HW,S.y+o)))){ nx=sd>0?Math.floor((nx+HW)/T)*T-HW-.01:(Math.floor((nx-HW)/T)+1)*T+HW+.01; S.vx=0; } S.x=nx;
    const was=S.ground, vy=S.vy, foot=S.y+HH; let ny=S.y+S.vy*dt; S.ground=false;
    if(S.vy>=0){ const row=Math.floor((ny+HH)/T), top=row*T; if([-HW+1,HW-1].some(o=>{ const c=m.at(Math.floor((S.x+o)/T),row); return solid(c)||(c==='='&&foot<=top+1); })&&ny+HH>=top){ ny=top-HH; S.vy=0; S.ground=true; if(!was&&vy>200){ S.sq=-Math.min(.35,vy/1800); ev.push({type:'land',x:S.x,y:top}); } } }
    else if([-HW+1,HW-1].some(o=>solid(cell(S.x+o,ny-HH)))){ ny=(Math.floor((ny-HH)/T)+1)*T+HH; S.vy=0; } S.y=ny;
    for(const c of S.coins) if(c.on&&Math.hypot(c.x-S.x,c.y-S.y)<24){ c.on=false; S.got++; S.score+=100; ev.push({type:'coin',x:c.x,y:c.y,n:S.got}); }
    let hurt=cell(S.x,S.y+HH-3)==='^'&&S.y%T>10;
    for(const b of S.bugs) if(b.on){ const a=b.x+b.d*46*dt; if(solid(m.at(Math.floor((a+b.d*12)/T),Math.floor(b.y/T)))||!solid(m.at(Math.floor((a+b.d*10)/T),Math.floor(b.y/T)+1))||m.at(Math.floor((a+b.d*10)/T),Math.floor(b.y/T))==='^') b.d*=-1; else b.x=a;
      if(Math.abs(b.x-S.x)<20&&Math.abs(b.y-S.y)<20){ if(S.vy>60&&S.y<b.y-6){ b.on=false; S.vy=I.jump?-JUMP*.95:-380; S.score+=200; ev.push({type:'stomp',x:b.x,y:b.y}); } else hurt=true; } }
    if(S.y>m.h*T+40||(hurt&&S.inv<=0)){ S.hp--; ev.push({type:'hurt',x:S.x,y:Math.min(S.y,m.h*T)}); if(S.hp<=0){ S.over='lose'; } else if(S.y>m.h*T){ S.x=S.safeX??S.sx; S.y=(S.safeY??S.sy)-4; S.vx=S.vy=0; S.inv=1.5; } else { S.vy=-330; S.vx=-S.face*160; S.inv=1.5; } }
    if(S.ground&&S.inv<=0&&[-1,0,1].every(o=>{ const c=m.at(Math.floor(S.x/T)+o,Math.floor((S.y+HH+2)/T)), u=m.at(Math.floor(S.x/T)+o,Math.floor(S.y/T)); return c==='#'&&u!=='^'; })){ S.safeX=S.x; S.safeY=S.y; }
    if(Math.abs(S.x-S.dx)<18&&Math.abs(S.y-S.dy)<26){ S.over='win'; S.score+=S.hp*300+Math.max(0,600-Math.floor(S.time)*8); ev.push({type:'win',x:S.x,y:S.y}); }
    S.cx+=(clamp(S.x+S.face*42-210,0,m.w*T-420)-S.cx)*Math.min(1,dt*5); return ev; },
  fx:{ jump:(e,j)=>{ j.burst(e.x,e.y,'#cfe8b0',5,{speed:70,size:3,life:.3}); sound.tone(330,.14,{to:620,vol:.14}); }, land:(e,j)=>{ j.burst(e.x,e.y,'#a9c48b',6,{speed:80,size:3,life:.28}); sound.noise(.06,{freq:420,vol:.16}); },
    coin:(e,j)=>{ j.burst(e.x,e.y,'#ffe27a',12,{grav:0,speed:120}); j.text(e.x,e.y-14,'+100','#ffe27a'); const f=520*2**([0,2,4,7,9][e.n%5]/12); sound.tone(f,.12,{vol:.18}); sound.tone(f*1.5,.2,{vol:.14,at:.06}); },
    stomp:(e,j)=>{ j.burst(e.x,e.y,'#e2725b',14); j.shake(5); j.hitstop(.05); j.text(e.x,e.y-16,'+200'); sound.noise(.12,{freq:700}); sound.tone(180,.12,{to:90,type:'square',vol:.1}); },
    hurt:(e,j)=>{ j.burst(e.x,e.y,'#ffffff',16); j.shake(9); j.hitstop(.09); j.flash(.25); sound.tone(260,.3,{to:70,type:'sawtooth',vol:.14}); }, win:(e,j)=>{ j.burst(e.x,e.y,'#ffe27a',40,{speed:260,life:.9}); [0,4,7,12].forEach((n,i)=>sound.tone(440*2**(n/12),.25,{at:i*.1,vol:.18})); } },
  hud:S=>[`${'♥'.repeat(Math.max(0,S.hp))}${'♡'.repeat(3-Math.max(0,S.hp))}   ✦ ${S.got}/${S.total}`,`Level ${S.level+1}`],
  draw(g,S,v,t,j){ const m=MAPS[S.level], W=v.x1-v.x0, C=S.cx; let q=g.createLinearGradient(0,v.y0,0,v.y1); q.addColorStop(0,'#101a3a'); q.addColorStop(.6,'#24456b'); q.addColorStop(1,'#3c7a78'); g.fillStyle=q; g.fillRect(v.x0-20,v.y0-20,W+40,v.y1-v.y0+40);
    g.fillStyle='#fdf3c8'; g.beginPath(); g.arc(310,70,26,0,TAU); g.fill(); g.fillStyle='#fdf3c81a'; g.beginPath(); g.arc(310,70,52,0,TAU); g.fill();
    for(const [p,col,base,h,s] of [[.15,'#1d3b5c',330,120,90],[.35,'#17354a',360,130,64],[.6,'#112a38',385,110,46]]){ g.fillStyle=col; for(let i=Math.floor((v.x0+C*p)/s)-1;i<(v.x1+C*p)/s+1;i++){ const x=i*s-C*p, k=Math.sin(i*12.9)*.5+.5, hh=h*(.55+k*.6); g.beginPath(); g.moveTo(x-s*.62,base+90); g.quadraticCurveTo(x-s*.1,base-hh*.6,x,base-hh); g.quadraticCurveTo(x+s*.1,base-hh*.6,x+s*.62,base+90); g.fill(); } g.fillRect(v.x0-20,base+60,W+40,400); }
    g.save(); g.translate(-C,0); const a=Math.floor((v.x0+C)/T)-1,b=Math.ceil((v.x1+C)/T)+1;
    for(let y=0;y<m.h;y++) for(let x=a;x<=b;x++){ const c=x<0||x>=m.w?(y>10?'#':'.'):m.at(x,y), X=x*T,Y=y*T; if(c==='#'){ const top=y===0||m.at(clamp(x,0,m.w-1),y-1)!=='#'; g.fillStyle=y===m.h-1||(x*7+y*13)%5?'#2b3a33':'#30423a'; g.fillRect(X,Y,T+.6,y===m.h-1?500:T+.6); if(top){ g.fillStyle='#5fae5b'; g.fillRect(X,Y,T+.6,9); g.fillStyle='#8ed672'; g.fillRect(X,Y,T+.6,4); g.beginPath(); for(let k=0;k<3;k++){ const gx=X+5+k*11, w=Math.sin(t*2+gx)*2; g.moveTo(gx-2,Y); g.lineTo(gx+w,Y-7-(x*k)%4); g.lineTo(gx+3,Y); } g.fill(); } }
      else if(c==='='){ g.fillStyle='#7a5636'; rr(g,X-.5,Y,T+1,9,3); g.fill(); g.fillStyle='#a9794c'; g.fillRect(X,Y,T,3); } else if(c==='^'){ g.fillStyle='#d9e2ec'; g.beginPath(); for(let k=0;k<3;k++){ g.moveTo(X+k*11,Y+T); g.lineTo(X+5.5+k*11,Y+11); g.lineTo(X+11+k*11,Y+T); } g.fill(); } }
    const D=S.dx,E=S.dy+16; g.fillStyle='#ffd45c33'; g.beginPath(); g.arc(D,E-26,46+Math.sin(t*3)*3,0,TAU); g.fill(); g.fillStyle='#6b4328'; rr(g,D-17,E-46,34,46,[17,17,0,0]); g.fill(); g.fillStyle='#ffd45c'; rr(g,D-12,E-40,24,40,[12,12,0,0]); g.fill(); g.fillStyle='#6b4328'; g.beginPath(); g.arc(D+7,E-18,2.4,0,TAU); g.fill();
    for(const c of S.coins) if(c.on){ const y=c.y+Math.sin(t*3+c.x)*3; g.fillStyle='#ffe27a2e'; g.beginPath(); g.arc(c.x,y,15,0,TAU); g.fill(); g.fillStyle='#ffe27a'; g.beginPath(); for(let i=0;i<8;i++){ const r=i%2?3.4:9, A=i*TAU/8+t; g.lineTo(c.x+Math.cos(A)*r,y+Math.sin(A)*r); } g.fill(); }
    for(const b of S.bugs) if(b.on){ g.save(); g.translate(b.x,b.y); g.scale(b.d,1); g.fillStyle='#2a1512'; for(let i=0;i<3;i++) g.fillRect(-9+i*7,4+Math.sin(t*14+i*2)*1.5,2.5,7); g.fillStyle='#c4452f'; g.beginPath(); g.ellipse(0,0,14,11,0,Math.PI,0); g.lineTo(14,4); g.lineTo(-14,4); g.fill(); g.fillStyle='#e8765c'; g.beginPath(); g.ellipse(-3,-5,5,3,-.4,0,TAU); g.fill(); g.fillStyle='#2a1512'; g.beginPath(); g.arc(12,-1,6,0,TAU); g.fill(); g.fillStyle='#fff'; g.beginPath(); g.arc(14,-2,2.2,0,TAU); g.fill(); g.restore(); }
    if(!(S.inv>0&&Math.floor(S.inv*12)%2)){ const run=S.ground?Math.abs(S.vx)/RUN:0, gl=.75+Math.sin(t*5)*.12; q=g.createRadialGradient(S.x,S.y+4,2,S.x,S.y+4,70); q.addColorStop(0,`rgba(255,236,140,${.5*gl})`); q.addColorStop(1,'rgba(255,236,140,0)'); g.fillStyle=q; g.fillRect(S.x-70,S.y-66,140,140); g.save(); g.translate(S.x,S.y+12); g.scale(S.face*(1-S.sq*.7),1+S.sq); g.rotate(run*.12); 
      g.fillStyle='#23304a'; for(const s of [0,1]){ const p=Math.sin(t*18+s*Math.PI)*6*run; g.beginPath(); g.ellipse(-4+s*8+p,-1,4.4,3,0,0,TAU); g.fill(); } g.fillStyle='#dff3ff8c'; const f=S.ground?.35:Math.sin(t*42)*.9; for(const s of [-.2,.35]){ g.save(); g.translate(-5,-17); g.rotate(-2.2+s+f*.35); g.beginPath(); g.ellipse(11,0,12,5,0,0,TAU); g.fill(); g.restore(); }
      g.fillStyle='#2f4468'; rr(g,-10,-25,20,23,10); g.fill(); g.fillStyle='#ffe88a'; rr(g,-8.5,-13,17,10.5,6); g.fill(); g.fillStyle='#fff'; g.beginPath(); g.ellipse(4.5,-18.5,4.6,5.2,0,0,TAU); g.fill(); g.fillStyle='#131a28'; g.beginPath(); g.arc(6,-18+clamp(S.vy/400,-1.4,1.4),2.4,0,TAU); g.fill(); g.strokeStyle='#2f4468'; g.lineWidth=1.8; g.beginPath(); g.moveTo(2,-25); g.quadraticCurveTo(5-S.vx*.02,-34,9-S.vx*.03,-33); g.stroke(); g.restore(); }
    j.draw(g); g.restore(); },
};
