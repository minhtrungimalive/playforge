// MATCH-3. Rules: swap two neighbours, lines of 3 pop, 4 or more make a special fruit that clears a row or column.
import { rnd,TAU,sound,rr } from '../core.js';
import { makeTheme,FONTS } from '../theme.js';
import { hash,sky,vignette,glow,sprite,stamp,shade,rgba } from '../art.js';
const TH=makeTheme({ name:'Night market stall', sentence:'A fruit stall at a night market: warm bulbs, a striped awning, cream paper tickets and fruit as chunky stickers.',
  sky:['#154a52','#0b2b38'], scene:['#3b2415','#5b3a22'], trim:['#f6e7c8','#d8483b','#7a5232'], play:['#ffb52e','#e8447a','#7ac74f','#9a6fd8','#ff7043','#4bb8e8'],
  ink:'#fff8e8', panel:'#0d2a33', accent:'#ffc94a', bad:'#ff7043', good:'#9be070', outline:'#2a160c', light:'#ffd98a', font:FONTS.round, radius:16 });
const C=7,R=8,K=6,Z=52,OX=13,OY=150, id=(x,y)=>y*C+x, inb=(x,y)=>x>=0&&y>=0&&x<C&&y<R;
const COL=['#ffb52e','#e8447a','#7ac74f','#7a4fb5','#ff7043','#4bb8e8'];
function runs(b){ const out=[]; for(const [dx,dy] of [[1,0],[0,1]]) for(let y=0;y<R;y++) for(let x=0;x<C;x++){ const k=b[id(x,y)]?.k; if(k==null||(inb(x-dx,y-dy)&&b[id(x-dx,y-dy)]?.k===k)) continue; const c=[]; let a=x,d=y; while(inb(a,d)&&b[id(a,d)]?.k===k){ c.push(id(a,d)); a+=dx; d+=dy; } if(c.length>2) out.push({k,c,h:dx===1}); } return out; }
const swap=(b,i,j)=>{ [b[i],b[j]]=[b[j],b[i]]; };
export function moves(b){ const o=[]; for(let y=0;y<R;y++) for(let x=0;x<C;x++) for(const [dx,dy] of [[1,0],[0,1]]) if(inb(x+dx,y+dy)){ const i=id(x,y),j=id(x+dx,y+dy); swap(b,i,j); const n=runs(b).reduce((a,r)=>a+r.c.length,0); swap(b,i,j); if(n) o.push({x,y,dx,dy,n}); } return o; }
const mk=S=>({k:Math.floor(rnd(S)*K),s:0,ox:0,oy:0});
function fill(S){ do{ S.b=Array.from({length:C*R},()=>mk(S)); for(let i=0;i<C*R;i++) while(runs(S.b).length) for(const r of runs(S.b)) S.b[r.c[1]]=mk(S); }while(!moves(S.b).length); }
export default { id:'match3', name:'Fruit Market', kind:'Match-3', help:'Swipe to swap two fruits next to each other. Line up 3 of the same. Fill the order before you run out of moves.', W:390, H:640, pad:null, levels:1,
  song:{ bpm:108, tracks:[{notes:[72,0,76,79,0,76,72,0,74,0,77,81,0,77,74,0],vol:.045},{notes:[48,0,55,0,52,0,55,0,50,0,57,0,53,0,57,0],vol:.06}] },
  create(seed){ const S={ r:seed, moves:22, score:0, over:null, b:[], ph:'idle', t:0, chain:0, sel:null, time:0, want:[], idle:0 }; fill(S); const a=Math.floor(rnd(S)*K), b=(a+1+Math.floor(rnd(S)*(K-1)))%K; S.want=[{k:a,n:16},{k:b,n:16}]; return S; },
  step(S,I,dt){ const ev=[]; S.time+=dt; S.t+=dt; for(const c of S.b) if(c){ c.ox*=Math.exp(-dt*16); if(c.oy<0) c.oy=Math.min(0,c.oy+(c.v=(c.v||0)+2600*dt)*dt); else c.v=0; }
    if(S.ph==='idle'){ S.idle+=dt; let m=null; const cell=p=>{ const x=Math.floor((p.x-OX)/Z),y=Math.floor((p.y-OY)/Z); return inb(x,y)?{x,y}:null; };
      if(I.swipe){ const c=cell(I.swipe); if(c&&inb(c.x+I.swipe.dx,c.y+I.swipe.dy)) m={...c,dx:I.swipe.dx,dy:I.swipe.dy}; S.sel=null; } // swipe, or tap two cells in turn
      else if(I.tap){ const c=cell(I.tap); if(c&&S.sel&&Math.abs(c.x-S.sel.x)+Math.abs(c.y-S.sel.y)===1) m={...S.sel,dx:c.x-S.sel.x,dy:c.y-S.sel.y}; if(c) ev.push({type:'pick'}); S.sel=m?null:c; }
      if(m){ S.idle=0; const i=id(m.x,m.y),j=id(m.x+m.dx,m.y+m.dy); swap(S.b,i,j); S.b[i].ox=m.dx*Z; S.b[j].ox=-m.dx*Z; S.b[i].dy=m.dy*Z; S.b[j].dy=-m.dy*Z; S.last=[i,j]; S.t=0; if(runs(S.b).length){ S.moves--; S.chain=0; S.ph='swap'; ev.push({type:'swap'}); } else { S.ph='back'; ev.push({type:'bad'}); } } }
    else if(S.ph==='back'&&S.t>.16){ const [i,j]=S.last; swap(S.b,i,j); S.t=0; S.ph='wait'; }
    else if(S.ph==='wait'&&S.t>.1) S.ph='idle';
    else if((S.ph==='swap'&&S.t>.17)||(S.ph==='fall'&&S.t>.36)){ const rs=runs(S.b); S.t=0;
      if(rs.length){ S.chain++; const kill=new Set(), born=[]; for(const r of rs){ r.c.forEach(i=>kill.add(i)); if(r.c.length>3) born.push({i:r.c.find(i=>S.last?.includes(i))??r.c[1],k:r.k,s:r.h?1:2}); }
        for(const i of kill){ const c=S.b[i]; if(!c?.s) continue; const x=i%C,y=i/C|0; for(let n=0;n<(c.s===1?C:R);n++) kill.add(c.s===1?id(n,y):id(x,n)); ev.push({type:'line',x:OX+(x+.5)*Z,y:OY+(y+.5)*Z,h:c.s===1}); } // a Set keeps iterating over new items: chain reactions
        const pts=kill.size*10*S.chain; S.score+=pts; let sx=0,sy=0; for(const i of kill){ const c=S.b[i], x=OX+(i%C+.5)*Z,y=OY+((i/C|0)+.5)*Z; sx+=x; sy+=y; const w=S.want.find(w=>w.k===c.k); if(w) w.n=Math.max(0,w.n-1); ev.push({type:'pop',x,y,k:c.k}); S.b[i]=null; }
        ev.push({type:'clear',x:sx/kill.size,y:sy/kill.size,pts,chain:S.chain}); for(const b of born) S.b[b.i]={k:b.k,s:b.s,ox:0,oy:0}; S.last=null; S.ph='gone'; }
      else { S.ph='idle'; if(S.want.every(w=>!w.n)){ S.score+=S.moves*50; S.over='win'; ev.push({type:'win'}); } else if(S.moves<=0){ S.over='lose'; ev.push({type:'lose'}); } else if(!moves(S.b).length){ fill(S); ev.push({type:'shuffle'}); } } }
    else if(S.ph==='gone'&&S.t>.13){ for(let x=0;x<C;x++){ let w=R-1; for(let y=R-1;y>=0;y--){ const c=S.b[id(x,y)]; if(c){ if(w!==y){ S.b[id(x,w)]=c; S.b[id(x,y)]=null; c.oy=-(w-y)*Z; } w--; } } const n=w+1; for(;w>=0;w--){ const c=mk(S); c.oy=-n*Z; S.b[id(x,w)]=c; } } S.ph='fall'; S.t=0; }
    for(const c of S.b) if(c?.dy) c.dy*=Math.exp(-dt*16); return ev; },
  bot(S){ if(S.ph!=='idle') return {}; const m=moves(S.b), v=q=>{ const b=S.b.slice(), i=id(q.x,q.y),j=id(q.x+q.dx,q.y+q.dy); swap(b,i,j); return runs(b).reduce((a,r)=>a+r.c.length+(S.want.some(w=>w.k===r.k&&w.n)?3:0)+(r.c.length>3?3:0),0); }; const q=m.sort((a,b)=>v(b)-v(a))[0]; return q?{swipe:{x:OX+(q.x+.5)*Z,y:OY+(q.y+.5)*Z,dx:q.dx,dy:q.dy}}:{}; },
  fx:{ pick:()=>sound.tone(620,.05,{vol:.08}), swap:()=>sound.tone(420,.09,{to:560,vol:.12}), bad:(e,j)=>{ j.shake(3); sound.tone(200,.14,{to:140,type:'square',vol:.07}); }, pop:(e,j)=>j.burst(e.x,e.y,COL[e.k],7,{speed:150,size:5,life:.45}), line:(e,j)=>{ j.shake(7); j.hitstop(.05); sound.noise(.3,{freq:2400,vol:.2}); },
    clear:(e,j)=>{ j.text(e.x,e.y,e.chain>1?`${e.pts} ×${e.chain}`:`${e.pts}`,'#fff',18+e.chain*5); if(e.chain>1) j.shake(2+e.chain*1.5); [0,4,7].forEach((n,i)=>sound.tone(392*2**((n+e.chain*2-2)/12),.16,{at:i*.04,vol:.13})); }, shuffle:(e,j)=>j.text(195,330,'No moves left, shuffling!'), win:(e,j)=>{ j.flash(.3); [0,4,7,12,16].forEach((n,i)=>sound.tone(392*2**(n/12),.3,{at:i*.09,vol:.16})); }, lose:()=>sound.tone(300,.5,{to:110,vol:.16}) },
  theme:TH, stars:S=>S.moves>=6?3:S.moves>=2?2:1, progress:S=>1-S.want.reduce((a,w)=>a+w.n,0)/32,
  hud:S=>[[{icon:'moves',text:S.moves}],[{icon:'star',text:S.score}]],
  draw(g,S,v,t,j){ const P=TH, F=P.font, x0=v.x0-20, ww=v.x1-v.x0+40;
    // 1. The street behind the stall: soft out-of-focus lights
    sky(g,v,P.sky); for(let i=0;i<16;i++){ const x=v.x0+hash(i,1)*(v.x1-v.x0), y=110+hash(i,2)*(v.y1-110), r=14+hash(i,3)*30; glow(g,x,y,r,[P.light,P.trim[1],P.play[5]][i%3],.07+.05*Math.sin(t*.7+i)); }
    // 2. The counter under the board, the awning above it and a string of bulbs
    const cy=OY+R*Z+26; g.fillStyle=P.scene[0]; g.fillRect(x0,cy,ww,v.y1-cy+30); g.fillStyle=P.trim[2]; g.fillRect(x0,cy,ww,7); g.fillStyle=P.scene[1]; g.fillRect(x0,cy+7,ww,5); g.fillStyle=rgba(P.outline,.5); for(let i=Math.floor(x0/64);i<(x0+ww)/64;i++) g.fillRect(i*64,cy+12,2,400);
    let q=g.createLinearGradient(0,92,0,150); q.addColorStop(0,'#0007'); q.addColorStop(1,'#0000'); g.fillStyle=q; g.fillRect(x0,92,ww,58);
    for(let i=Math.floor(v.x0/39)-1;i<v.x1/39+1;i++){ g.fillStyle=i&1?P.trim[0]:P.trim[1]; g.beginPath(); g.moveTo(i*39,v.y0-20); g.lineTo(i*39+39,v.y0-20); g.lineTo(i*39+39,92); g.arc(i*39+19.5,92,19.5,0,Math.PI); g.fill(); g.fillStyle=i&1?'#0000001c':'#00000030'; g.beginPath(); g.arc(i*39+19.5,92,19.5,.2,Math.PI-.2); g.fill(); }
    q=g.createLinearGradient(0,v.y0,0,70); q.addColorStop(0,'#0006'); q.addColorStop(1,'#0000'); g.fillStyle=q; g.fillRect(x0,v.y0-20,ww,90-v.y0);
    g.strokeStyle=P.outline; g.lineWidth=2; g.beginPath(); const sag=x=>118+Math.sin(((x-v.x0)/(v.x1-v.x0))*Math.PI)*12; for(let x=v.x0-10;x<=v.x1+10;x+=10) g.lineTo(x,sag(x)); g.stroke();
    for(let i=0;i<9;i++){ const x=v.x0+(i+.5)*(v.x1-v.x0)/9, y=sag(x)+6, k=.75+.25*Math.sin(t*2+i*1.7); glow(g,x,y,24,P.light,.32*k); g.fillStyle=P.outline; g.fillRect(x-2,y-7,4,4); g.fillStyle=i%3===1?P.trim[1]:P.light; g.beginPath(); g.arc(x,y,4.6,0,TAU); g.fill(); g.fillStyle='#fffbe6'; g.beginPath(); g.arc(x-1.2,y-1.2,1.6,0,TAU); g.fill(); }
    // 3. Orders as paper tickets
    S.want.forEach((w,i)=>{ const x=152+i*78, done=!w.n; g.save(); g.translate(x+32,62); g.rotate(i?.035:-.045); g.fillStyle='#0005'; rr(g,-33,-25,68,58,10); g.fill(); g.fillStyle=done?P.good:P.trim[0]; rr(g,-34,-29,68,58,10); g.fill(); g.fillStyle=P.sky[0]; g.beginPath(); g.arc(-34,0,5,0,TAU); g.arc(34,0,5,0,TAU); g.fill(); stamp(g,pic(w.k),-10,-4,.64); g.fillStyle=P.outline; g.font=`900 19px ${F}`; g.textAlign='center'; g.textBaseline='middle'; g.fillText(done?'✓':w.n,18,12); g.restore(); });
    // 4. The crate
    const bx=OX-11, by=OY-11, bw=C*Z+22, bh=R*Z+22; g.fillStyle='#0006'; rr(g,bx,by+7,bw,bh,20); g.fill(); g.fillStyle=P.trim[2]; rr(g,bx,by,bw,bh,20); g.fill(); g.fillStyle=P.scene[1]; rr(g,bx,by+4,bw,bh-4,20); g.fill(); g.fillStyle=shade(P.trim[2],.25); for(const [a,b] of [[bx+12,by+9],[bx+bw-12,by+9],[bx+12,by+bh-7],[bx+bw-12,by+bh-7]]){ g.beginPath(); g.arc(a,b,2.4,0,TAU); g.fill(); }
    g.fillStyle=P.scene[0]; rr(g,OX-3,OY-3,C*Z+6,R*Z+6,12); g.fill(); g.save(); g.beginPath(); g.rect(OX-3,OY-3,C*Z+6,R*Z+6); g.clip();
    for(let i=0;i<C*R;i++){ const x=OX+(i%C)*Z,y=OY+(i/C|0)*Z; g.fillStyle=(i%C+(i/C|0))&1?'#ffffff0d':'#ffffff17'; rr(g,x+2,y+2,Z-4,Z-4,10); g.fill(); }
    q=g.createLinearGradient(0,OY-3,0,OY+22); q.addColorStop(0,'#0008'); q.addColorStop(1,'#0000'); g.fillStyle=q; g.fillRect(OX-3,OY-3,C*Z+6,26);
    if(S.sel){ const x=OX+S.sel.x*Z+2,y=OY+S.sel.y*Z+2; g.fillStyle=rgba(P.accent,.22); rr(g,x,y,Z-4,Z-4,10); g.fill(); g.strokeStyle=P.accent; g.lineWidth=3; g.stroke(); }
    const hint=S.idle>5?moves(S.b)[0]:null; S.b.forEach((c,i)=>{ if(!c) return; const x=OX+(i%C+.5)*Z+c.ox,y=OY+((i/C|0)+.5)*Z+c.oy+(c.dy||0), h=hint&&(i===id(hint.x,hint.y)||i===id(hint.x+hint.dx,hint.y+hint.dy)), sel=S.sel&&i===id(S.sel.x,S.sel.y);
      g.fillStyle='#0004'; g.beginPath(); g.ellipse(x,y+19,14,4,0,0,TAU); g.fill(); if(c.s) glow(g,x,y,30,'#ffffff',.3+.2*Math.sin(t*6)); stamp(g,pic(c.k),x,y-(sel?3:0),1+(h?Math.sin(t*7)*.07:0)+(sel?.08:0),h?Math.sin(t*7)*.06:0);
      if(c.s){ g.strokeStyle='#fff'; g.lineCap='round'; g.lineWidth=3.4; g.globalAlpha=.7+.3*Math.sin(t*6); g.beginPath(); const a=15+Math.sin(t*6)*2; if(c.s===1){ g.moveTo(x-a-6,y); g.lineTo(x-a,y-5); g.moveTo(x-a-6,y); g.lineTo(x-a,y+5); g.moveTo(x+a+6,y); g.lineTo(x+a,y-5); g.moveTo(x+a+6,y); g.lineTo(x+a,y+5); } else { g.moveTo(x,y-a-6); g.lineTo(x-5,y-a); g.moveTo(x,y-a-6); g.lineTo(x+5,y-a); g.moveTo(x,y+a+6); g.lineTo(x-5,y+a); g.moveTo(x,y+a+6); g.lineTo(x+5,y+a); } g.stroke(); g.globalAlpha=1; } }); g.restore(); j.draw(g); vignette(g,v,P.outline,.45,.6); },
};
// Every fruit differs in SHAPE as well as colour, so people who confuse colours can still play
// drawn once each, with a dark sticker line and a highlight, then stamped
const pic=k=>sprite('fruit'+k,50,50,x=>{ fruit(x,k,0,0,1); x.globalCompositeOperation='source-atop'; x.fillStyle='#ffffff38'; x.beginPath(); x.ellipse(-6,-9,11,6,-.5,0,TAU); x.fill(); },{outline:TH.outline,line:2.2});
function fruit(g,k,x,y,s){ g.save(); g.translate(x,y); g.scale(s,s); const e=(c,x,y,a,b,r=0)=>{ g.fillStyle=c; g.beginPath(); g.ellipse(x,y,a,b,r,0,TAU); g.fill(); }, leaf=(x,y,r)=>e('#4f9a3c',x,y,7,3.2,r);
  if(k===0){ e('#ff9d1f',0,1,18,14,-.6); e('#ffc44d',-3,-2,13,9,-.6); e('#ff7a2e',9,-6,6,5,-.6); leaf(9,-15,-.4); }                      // mango
  else if(k===1){ g.fillStyle='#8ac34a'; for(let i=0;i<7;i++){ const a=i*TAU/7; g.beginPath(); g.moveTo(Math.cos(a-.3)*13,Math.sin(a-.3)*14); g.lineTo(Math.cos(a)*22,Math.sin(a)*22-1); g.lineTo(Math.cos(a+.3)*13,Math.sin(a+.3)*14); g.fill(); } e('#e8447a',0,0,14.5,16); e('#ff7ba3',-4,-5,5,6); }  // dragon fruit
  else if(k===2){ g.save(); g.rotate(-.25); g.fillStyle='#2f8f3e'; g.beginPath(); g.arc(0,-9,24,.12,Math.PI-.12); g.fill(); g.fillStyle='#e9f7d0'; g.beginPath(); g.arc(0,-9,20,.1,Math.PI-.1); g.fill(); g.fillStyle='#ff4b5c'; g.beginPath(); g.arc(0,-9,17,.06,Math.PI-.06); g.fill(); g.fillStyle='#33201b'; for(const [a,b] of [[-7,-2],[0,2],[7,-2],[-3,-5],[4,-5]]){ g.beginPath(); g.ellipse(a,b,1.5,2.4,0,0,TAU); g.fill(); } g.restore(); } // watermelon
  else if(k===3){ e('#5a2f86',0,2,16,15.5); e('#8a5cc2',-5,-3,5,5); g.fillStyle='#6cae45'; for(let i=0;i<4;i++){ g.save(); g.translate(0,-11); g.rotate(-1.15+i*.77); g.beginPath(); g.ellipse(0,-3,4,7,0,0,TAU); g.fill(); g.restore(); } g.fillStyle='#7a5436'; g.fillRect(-1.5,-20,3,6); } // mangosteen
  else if(k===4){ g.lineCap='round'; g.strokeStyle='#c43d2b'; g.lineWidth=2; for(let i=0;i<18;i++){ const a=i*TAU/18; g.beginPath(); g.moveTo(Math.cos(a)*13,Math.sin(a)*12+1); g.quadraticCurveTo(Math.cos(a)*19,Math.sin(a)*17+1,Math.cos(a+.35)*20,Math.sin(a+.35)*18+1); g.stroke(); } e('#e2503a',0,1,14,13); e('#ff8a70',-4,-4,5,4); leaf(5,-17,-.5); } // rambutan
  else { g.fillStyle='#3fa9dc'; for(const [a,b] of [[-9,-6],[0,-7],[9,-6],[-5,1],[5,1],[0,9]]){ g.beginPath(); g.arc(a,b,6.6,0,TAU); g.fill(); } g.fillStyle='#a6e1ff'; for(const [a,b] of [[-11,-8],[-2,-9],[7,-8],[-7,-1],[3,-1],[-2,7]]){ g.beginPath(); g.arc(a,b,2,0,TAU); g.fill(); } g.fillStyle='#7a5436'; g.fillRect(-1.3,-20,2.6,8); leaf(7,-16,-.3); } // grapes
  g.restore(); }
