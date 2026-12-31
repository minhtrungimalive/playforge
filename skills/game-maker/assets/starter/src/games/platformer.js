// PLATFORMER. What makes jumping feel good: coyote time, jump buffering, height by hold time, falling faster than rising.
import { clamp,TAU,sound,rr } from '../core.js';
import { makeTheme,FONTS } from '../theme.js';
import { sky,stars,disc,clouds,ridge,haze,motes,vignette,shadow,glow,sprite,stamp,tileset,Lights,shade,rgba } from '../art.js';
// The art direction. Every colour below comes from here.
const TH=makeTheme({ name:'Firefly dusk', sentence:'A paper-cut forest at dusk where the only warm light is the firefly and the lamp of home.',
  sky:['#111a44','#34488a','#6c5a9a'], scene:['#44548f','#2c3a70','#1b244c','#5d4c80'], trim:['#58d68f','#f2a488'], play:['#ffd866','#ff8a70','#eef3ff'],
  ink:'#fff6dc', panel:'#121838', accent:'#ffd866', bad:'#ff8a70', good:'#9af0a8', outline:'#0a0e24', light:'#ffe9a0', font:FONTS.round, radius:18 });
const ground=tileset(32,{ fill:TH.scene[3], deep:shade(TH.scene[3],-.42), cap:TH.trim[0], speck:shade(TH.scene[3],.2) }), L=new Lights();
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
  theme:TH, stars:S=>S.hp, progress:S=>S.x/S.dx,
  // Not a solver (playtest.mjs has one): just enough to show the game moving behind the title screen
  bot(S){ const m=MAPS[S.level], cx=Math.floor(S.x/T), cy=Math.floor(S.y/T), at=(dx,dy)=>m.at(cx+dx,cy+dy), wall=at(1,0)==='#', gap=at(1,1)!=='#'&&at(1,1)!=='='&&at(1,2)!=='#', spike=at(1,0)==='^'||at(2,0)==='^', bug=S.bugs.some(b=>b.on&&b.x>S.x&&b.x-S.x<64&&Math.abs(b.y-S.y)<30), j=S.ground&&(wall||gap||spike||bug); return { x:1, jump:j||S.vy<0, jumpHit:j }; },
  hud:S=>[[{hearts:S.hp,max:3},{icon:'spark',text:`${S.got}/${S.total}`}]],
  draw(g,S,v,t,j){ const m=MAPS[S.level], C=S.cx, P=TH, sol=(x,y)=>y>=m.h?(x<0||x>=m.w||m.rows[m.h-1][x]==='#'):x<0||x>=m.w?y>10:m.at(x,y)==='#';
    // 1. Sky, then three layers that scroll slower the further away they are, with mist between them
    sky(g,v,[[0,P.sky[0]],[.5,P.sky[1]],[.82,P.sky[2]],[1,P.trim[1]]]); stars(g,v,t,{n:70,color:P.ink,below:.55}); disc(g,300-C*.02,74,24,'#fff4cf'); clouds(g,v,t,{y:60,color:P.ink,alpha:.09});
    ridge(g,v,C,{depth:.1,color:P.scene[0],base:338,height:120,step:130,seed:3}); haze(g,v,230,345,P.sky[2],.5);
    ridge(g,v,C,{depth:.28,color:P.scene[1],base:372,height:150,step:60,shape:'pine',seed:5}); haze(g,v,290,380,P.sky[2],.32);
    ridge(g,v,C,{depth:.55,color:P.scene[2],base:404,height:128,step:44,shape:'pine',seed:9});
    // 2. The world
    g.save(); g.translate(-C,0); const a=Math.floor((v.x0+C)/T)-1, b=Math.ceil((v.x1+C)/T)+1;
    for(let y=0;y<m.h;y++) for(let x=Math.max(0,a);x<=Math.min(m.w-1,b);x++){ const c=m.rows[y][x], X=x*T, Y=y*T;
      if(c==='=') stamp(g,sprite('plank',T+2,12,x=>{ x.fillStyle=shade(P.scene[3],.05); rr(x,-17,-5,34,11,4); x.fill(); x.fillStyle='#b98a5e'; rr(x,-17,-6,34,8,4); x.fill(); x.fillStyle='#e0b585'; rr(x,-15,-6,30,2.6,2); x.fill(); x.fillStyle='#7b5638'; x.fillRect(-6,-5,1.4,6); x.fillRect(8,-5,1.4,6); },{outline:P.outline,line:1.5}),X+T/2,Y+6);
      else if(c==='^') stamp(g,sprite('spikes',T,22,x=>{ for(let k=0;k<3;k++){ const sx=-16+k*10.67; x.fillStyle='#c5cfe6'; x.beginPath(); x.moveTo(sx,11); x.lineTo(sx+5.3,-10); x.lineTo(sx+10.67,11); x.fill(); x.fillStyle='#ffffff'; x.beginPath(); x.moveTo(sx+1.6,11); x.lineTo(sx+5.3,-10); x.lineTo(sx+5.3,11); x.fill(); } },{outline:P.outline,line:1.6}),X+T/2,Y+T-11); }
    ground(g,sol,a,b,0,m.h+Math.ceil(Math.max(0,v.y1-m.h*T)/T)+1);
    const D=S.dx, E=S.dy+16; glow(g,D,E-24,70+Math.sin(t*3)*4,P.light,.35); stamp(g,sprite('door',44,56,x=>{ x.fillStyle='#7a4f34'; rr(x,-20,-26,40,54,[20,20,3,3]); x.fill(); x.fillStyle=P.light; rr(x,-14,-20,28,48,[14,14,0,0]); x.fill(); x.fillStyle='#fffbe6'; rr(x,-9,-14,18,42,[9,9,0,0]); x.fill(); x.fillStyle='#7a4f34'; x.fillRect(-1.2,-20,2.4,48); x.beginPath(); x.arc(7,6,2.6,0,TAU); x.fill(); },{outline:P.outline}),D,E-28);
    for(const c of S.coins) if(c.on){ const y=c.y+Math.sin(t*3+c.x)*3; glow(g,c.x,y,20,P.play[0],.3); g.save(); g.translate(c.x,y); g.rotate(Math.sin(t*2+c.x)*.5); stamp(g,sprite('spark',22,22,x=>{ x.fillStyle=P.play[0]; x.beginPath(); for(let i=0;i<8;i++){ const r=i%2?4:10.5, A=i*TAU/8-TAU/4; x.lineTo(Math.cos(A)*r,Math.sin(A)*r); } x.fill(); x.fillStyle='#fffbe0'; x.beginPath(); x.arc(-1,-1,2.6,0,TAU); x.fill(); },{outline:P.outline,line:1.8}),0,0); g.restore(); }
    for(const e of S.bugs) if(e.on){ shadow(g,e.x,e.y+11,13); g.save(); g.translate(e.x,e.y); g.scale(e.d,1); g.fillStyle=P.outline; for(let i=0;i<3;i++) g.fillRect(-9+i*7,4+Math.sin(t*14+i*2)*1.5,2.6,7); stamp(g,sprite('beetle',34,22,x=>{ x.fillStyle=P.bad; x.beginPath(); x.ellipse(-2,3,14,12,0,Math.PI,0); x.lineTo(12,6); x.lineTo(-16,6); x.fill(); x.fillStyle=shade(P.bad,-.3); x.beginPath(); x.ellipse(-2,3,14,12,0,Math.PI*1.5,0); x.lineTo(-2,6); x.fill(); x.fillStyle=shade(P.bad,.4); x.beginPath(); x.ellipse(-7,-3,4.5,2.6,-.5,0,TAU); x.fill(); x.fillStyle=P.outline; x.beginPath(); x.arc(11,1,6.4,0,TAU); x.fill(); x.fillStyle='#fff'; x.beginPath(); x.arc(13,0,2.4,0,TAU); x.fill(); },{outline:P.outline,line:1.8}),0,-2); g.restore(); }
    const seen=!(S.inv>0&&Math.floor(S.inv*12)%2); if(seen){ const run=S.ground?Math.abs(S.vx)/RUN:0; if(S.ground) shadow(g,S.x,S.y+13,11); g.save(); g.translate(S.x,S.y+12); g.scale(S.face*(1-S.sq*.7),1+S.sq); g.rotate(run*.12);
      g.fillStyle=P.outline; for(const s of [0,1]){ const p=Math.sin(t*18+s*Math.PI)*6*run; g.beginPath(); g.ellipse(-4+s*8+p,-1,4.6,3.2,0,0,TAU); g.fill(); } g.fillStyle=rgba(P.play[2],.6); const f=S.ground?.35:Math.sin(t*42)*.9; for(const s of [-.2,.35]){ g.save(); g.translate(-5,-17); g.rotate(-2.2+s+f*.35); g.beginPath(); g.ellipse(11,0,12,5,0,0,TAU); g.fill(); g.restore(); }
      g.fillStyle=P.outline; rr(g,-11.6,-26.6,23.2,26.2,11.6); g.fill(); g.fillStyle='#4a5fa0'; rr(g,-10,-25,20,23,10); g.fill(); g.fillStyle='#6e84c8'; rr(g,-8,-23.5,9,7,5); g.fill(); g.fillStyle=P.play[0]; rr(g,-8.5,-13,17,10.5,6); g.fill(); g.fillStyle='#fffbe0'; rr(g,-6,-11.5,8,4,3); g.fill();
      g.fillStyle='#fff'; g.beginPath(); g.ellipse(4.5,-18.5,4.8,5.4,0,0,TAU); g.fill(); g.fillStyle=P.outline; g.beginPath(); g.arc(6,-18+clamp(S.vy/400,-1.4,1.4),2.5,0,TAU); g.fill(); g.strokeStyle=P.outline; g.lineWidth=2; g.lineCap='round'; g.beginPath(); g.moveTo(2,-25); g.quadraticCurveTo(5-S.vx*.02,-34,9-S.vx*.03,-33); g.stroke(); g.restore(); }
    // 3. Light: everything dims to a blue dusk except around the firefly, the sparks and home
    L.begin(g,'#8f99de'); if(seen) L.add(S.x,S.y,150+Math.sin(t*5)*8,P.light,.85); for(const c of S.coins) if(c.on) L.add(c.x,c.y,46,P.play[0],.4); L.add(D,E-24,130,P.light,.8); L.end(g,.3);
    j.draw(g); g.restore();
    // 4. A near layer in front of the world, then darker corners
    motes(g,v,t,{n:16,color:P.light,cam:C,depth:1.35,size:1.8,speed:7});
    ridge(g,v,C,{depth:1.6,color:P.outline,base:v.y1+6,height:34,step:54,seed:21,shape:(g,x,base,h,step,i)=>{ for(let k=-1;k<=1;k++){ g.moveTo(x+k*9-5,base); g.quadraticCurveTo(x+k*12,base-h*.6,x+k*22+Math.sin(t*1.4+i)*4,base-h*(1-Math.abs(k)*.25)); g.quadraticCurveTo(x+k*12+5,base-h*.5,x+k*9+6,base); } }});
    vignette(g,v,P.outline,.5,.55); },
};
