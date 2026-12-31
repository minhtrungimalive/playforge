// RULES of the adventure game: pure data, no Three.js, so it can be played in Node (node playtest.mjs).
// To make another game, change the ISLAND SHAPE (height), the GOALS (cells, beacon) and the ENEMIES (foes) in this file.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function rng(s){ return ()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const hash=(x,z)=>{ let h=Math.imul(x,374761393)+Math.imul(z,668265263)|0; h=Math.imul(h^h>>>13,1274126177); return ((h^h>>>16)>>>0)/4294967296; };
function noise(x,z){ const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,a=f*f*(3-2*f),b=g*g*(3-2*g); return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b; }
export const SIZE=62, TIME=180;
export function height(x,z){ const r=Math.hypot(x,z), k=Math.max(0,1-(r/SIZE)**2.6), hill=noise(x/17+9,z/17+4)*7+noise(x/7,z/7)*1.3; const top=Math.max(0,1-r/13), h=k*(1.2+hill)-1.5-Math.max(0,r-SIZE)*.12; return h*(1-top*top*(3-2*top))+4.2*top*top*(3-2*top); } // the centre is flattened for the lighthouse
export function makeIsland(seed=3){ const r=rng(seed), trees=[],rocks=[],cells=[],foes=[], far=(x,z,l,d)=>l.every(o=>Math.hypot(o.x-x,o.z-z)>d);
  const spot=(min,max,ok)=>{ for(let i=0;i<4000;i++){ const a=r()*6.283,q=min+Math.sqrt(r())*(max-min),x=Math.cos(a)*q,z=Math.sin(a)*q,y=height(x,z); if(y>.7&&ok(x,z,y)) return {x,z,y}; } return null; };
  for(let i=0;i<64;i++){ const p=spot(12,54,(x,z)=>far(x,z,trees,3.4)); if(p) trees.push({...p,r:.42,s:.8+r()*.5}); }
  for(let i=0;i<26;i++){ const p=spot(11,57,(x,z)=>far(x,z,trees,2.4)&&far(x,z,rocks,3)); if(p){ const s=.6+r()*1.1; rocks.push({...p,s,r:s*.85}); } }
  for(let i=0;i<8;i++){ const a0=i/8*6.283; for(let k=0;k<900;k++){ const a=a0+(r()-.5)*.6,q=20+r()*30,x=Math.cos(a)*q,z=Math.sin(a)*q; if(height(x,z)>.8&&far(x,z,trees,2)&&far(x,z,rocks,2.4)&&far(x,z,cells,9)){ cells.push({x,z,y:height(x,z),on:true}); break; } } }
  for(let i=0;i<9;i++){ const p=spot(17,50,(x,z)=>far(x,z,foes,9)&&far(x,z,rocks,2)&&far(x,z,trees,1.6)); if(p) foes.push({...p,hx:p.x,hz:p.z,vx:0,vz:0,on:true,roll:0,ph:r()*6}); }
  return {trees,rocks,cells,foes}; }
const RUN=6.4, JUMP=8.2, G=21, BODY=.42;
export function create(seed=3){ const I=makeIsland(seed); return { solid:[...I.trees,...I.rocks].map(o=>({x:o.x,z:o.z,r:o.r,top:o.y+(o.s&&I.rocks.includes(o)?o.s*.75:99)})), island:{trees:I.trees,rocks:I.rocks}, cells:I.cells, foes:I.foes, x:0,z:6.5,y:height(0,6.5),vx:0,vz:0,vy:0,dir:0,ground:true,coy:0,buf:0,hp:3,inv:0,got:0,t:TIME,over:null,score:0 }; }
// input: { x, z: running direction in WORLD axes, length 0..1; jump: held; jumpHit: just pressed }
export function step(S,I,dt){ const ev=[]; if(S.over) return ev; S.t-=dt; S.inv=Math.max(0,S.inv-dt);
  const m=Math.hypot(I.x,I.z), k=1/Math.max(1,m), wade=S.y<.05?.6:1, a=S.ground?48:22, tx=I.x*k*RUN*wade, tz=I.z*k*RUN*wade; let dx=tx-S.vx,dz=tz-S.vz; const l=Math.hypot(dx,dz),q=Math.min(1,a*dt/(l||1)); S.vx+=dx*q; S.vz+=dz*q;
  if(m>.1){ let d=Math.atan2(I.x,I.z)-S.dir; d=Math.atan2(Math.sin(d),Math.cos(d)); S.dir+=d*Math.min(1,dt*13); }
  S.coy=S.ground?.1:S.coy-dt; S.buf=I.jumpHit?.12:S.buf-dt; if(S.buf>0&&S.coy>0){ S.vy=JUMP; S.buf=S.coy=0; S.ground=false; ev.push({type:'jump'}); } if(!I.jump&&S.vy>4) S.vy=4;
  const ox=S.x,oz=S.z; S.x+=S.vx*dt; S.z+=S.vz*dt; for(const o of S.solid){ const X=S.x-o.x,Z=S.z-o.z,D=Math.hypot(X,Z),R=o.r+BODY; if(D<R&&S.y<o.top-.12){ S.x=o.x+X/(D||1)*R; S.z=o.z+Z/(D||1)*R; } }
  if(height(S.x,S.z)<-.55){ S.x=ox; S.z=oz; S.vx=S.vz=0; }                          // deep water is the border
  if(Math.hypot(S.x,S.z)<1.75&&S.y<9){ const D=Math.hypot(S.x,S.z)||1; S.x*=1.75/D; S.z*=1.75/D; }
  let g=height(S.x,S.z); for(const o of S.solid) if(Math.hypot(S.x-o.x,S.z-o.z)<o.r&&S.y>=o.top-.15) g=Math.max(g,o.top);
  S.vy-=G*(S.vy<0?1.3:1)*dt; S.y+=S.vy*dt; const was=S.ground; if(S.y<=g||(was&&S.vy<=0&&S.y-g<.35)){ if(!was&&S.vy<-5) ev.push({type:'land'}); S.y=g; S.vy=0; S.ground=true; } else S.ground=false; // stick to the ground when going downhill
  for(const c of S.cells) if(c.on&&Math.hypot(c.x-S.x,c.z-S.z)<1.15&&Math.abs(c.y+.9-S.y)<2){ c.on=false; S.got++; ev.push({type:'cell',x:c.x,y:c.y+1,z:c.z,n:S.got,all:S.got===S.cells.length}); }
  for(const f of S.foes) if(f.on){ const X=S.x-f.x,Z=S.z-f.z,D=Math.hypot(X,Z), home=Math.hypot(f.x-f.hx,f.z-f.hz), chase=D<8.5&&home<15; let gx=chase?X/D:(f.hx+Math.cos(S.t*.5+f.ph)*3-f.x)*.4,gz=chase?Z/D:(f.hz+Math.sin(S.t*.5+f.ph)*3-f.z)*.4; const sp=chase?4.1:1.6,n=Math.max(1,Math.hypot(gx,gz)); f.vx+=(gx/n*sp-f.vx)*dt*3; f.vz+=(gz/n*sp-f.vz)*dt*3; const px=f.x,pz=f.z; f.x+=f.vx*dt; f.z+=f.vz*dt; for(const o of S.solid){ const A=f.x-o.x,B=f.z-o.z,E=Math.hypot(A,B),R=o.r+.5; if(E<R){ f.x=o.x+A/(E||1)*R; f.z=o.z+B/(E||1)*R; } } f.y=height(f.x,f.z); if(f.y<.2){ f.x=px; f.z=pz; f.vx*=-1; f.vz*=-1; f.y=height(px,pz); } f.roll+=Math.hypot(f.vx,f.vz)*dt/.5; f.chase=chase;
    if(D<.95&&S.y-f.y<1.15){ if(S.vy<-1&&S.y>f.y+.35){ f.on=false; S.vy=I.jump?JUMP:5.5; S.ground=false; S.score+=150; ev.push({type:'stomp',x:f.x,y:f.y+.5,z:f.z}); } else if(S.inv<=0){ S.hp--; S.inv=1.6; S.vx=X/(D||1)*8; S.vz=Z/(D||1)*8; S.vy=4.5; S.ground=false; ev.push({type:'hurt'}); if(S.hp<=0){ S.over='lose'; ev.push({type:'lose'}); } } } }
  if(!S.over&&S.got===S.cells.length&&Math.hypot(S.x,S.z)<3){ S.over='win'; S.score+=S.got*100+Math.ceil(S.t)*10+S.hp*200; ev.push({type:'win'}); }
  if(!S.over&&S.t<=0){ S.t=0; S.over='lose'; ev.push({type:'lose'}); } return ev; }
export function goal(S){ let b=null,d=1e9; for(const c of S.cells) if(c.on){ const q=Math.hypot(c.x-S.x,c.z-S.z); if(q<d){ d=q; b=c; } } return b??{x:0,z:0,home:true}; }
// Bot: go to the nearest goal, step around obstacles, jump when an enemy is close
export function bot(S){ const g=goal(S), D=Math.hypot(g.x-S.x,g.z-S.z)||1; let x=(g.x-S.x)/D,z=(g.z-S.z)/D, near=false; const avoid=(o,R,w)=>{ const X=S.x-o.x,Z=S.z-o.z,q=Math.hypot(X,Z)||1; if(q<R&&(-X*x-Z*z)>-.2){ const s=(X*z-Z*x)>0?1:-1; x+=(z*s+X/q*.5)*w*(1-q/R); z+=(-x*s+Z/q*.5)*w*(1-q/R); } return q; };
  for(const o of S.solid) avoid(o,o.r+1.8,1.5); for(const f of S.foes) if(f.on&&avoid(f,5,1.3)<2.4) near=true; if(!g.home) avoid({x:0,z:0},4,1.4); const n=Math.hypot(x,z)||1; return {x:x/n,z:z/n,jump:near||S.vy>0,jumpHit:near&&S.ground}; }
