// OPEN WORLD RULES, a worked example for references/depth.md. Pure and deterministic: no drawing, no Math.random, everything worth
// seeing leaves as an event in S.ev. There is no end: monsters live in zones, come back after they die,
// and the mage grows by levels.   S=create(seed,{stats,pots,lv,xp}); step(S,{x,z,spell,target,next,free},dt)
import { roll } from './loot.js';
const AREA={ storm:{name:'Meteor storm',mana:40,cd:9,at:.75,end:1.25,r:2.7,clip:'CastStorm'}, nova:{name:'Frost nova',mana:25,cd:6,at:.6,end:1.0,r:4.4,clip:'CastNova',self:true}, thunder:{name:'Thunder field',mana:20,cd:4,at:.55,end:.95,r:2.7,clip:'CastFocus'} };
export const SIZE=250, TOWN={x:0,z:0,r:22,name:'Salam Oasis'}, MAXLV=20;
// where what lives. lv: the levels found there. The further from the oasis, the harder.
export const ZONES=[ {name:'Scorpion Dunes',kind:'scorpion',x:58,z:28,r:34,lv:[1,2],n:6}, {name:'Scorpion Dunes',kind:'scorpion',x:-38,z:56,r:32,lv:[1,3],n:6}, {name:'Burning Flats',kind:'scorpion',x:-22,z:-62,r:32,lv:[2,3],n:6},
  {name:'Howling Plain',kind:'wolf',x:118,z:112,r:42,lv:[4,5],n:7}, {name:'Howling Plain',kind:'wolf',x:176,z:28,r:36,lv:[5,6],n:6}, {name:'Black Sand Camp',kind:'raider',x:-150,z:18,r:40,lv:[7,9],n:8,chief:'brute'},
  {name:'Ruins of the Stone Guardians',kind:'golem',x:26,z:-166,r:44,lv:[11,13],n:7}, {name:"The King's Pit",kind:'king',x:-52,z:204,r:24,lv:[15,15],n:1} ];
// hp and dmg are for level 1 and grow with level (GROW). aggro: how close before it attacks on its own. pack: friends this close join in.
export const MOB={ scorpion:{name:'Sand scorpion',hp:55,dmg:7,speed:2.6,aggro:6,pack:6,reach:1.9,wind:.5,cool:1.1,xp:9,scale:1.6,tall:2.0,respawn:14},
  wolf:{name:'Desert wolf',hp:48,dmg:7,speed:4.7,aggro:11,pack:13,reach:1.6,wind:.35,cool:.8,xp:10,scale:1.3,tall:1.6,respawn:14},
  raider:{name:'Black Sand raider',hp:64,dmg:8,speed:3.4,aggro:10,pack:9,reach:1.55,wind:.55,cool:1.0,xp:11,scale:1,tall:2.15,respawn:16},
  brute:{name:'Black Sand chief',hp:230,dmg:12,speed:2.6,aggro:11,pack:12,reach:1.7,wind:.55,cool:1.0,xp:40,scale:1.14,tall:2.45,respawn:60,table:'brute'},
  golem:{name:'Stone guardian',hp:150,dmg:12,speed:2.0,aggro:8,pack:0,reach:2.3,wind:.8,cool:1.5,xp:13,scale:1,tall:2.9,respawn:18},
  king:{name:'Scorpion King',hp:3200,dmg:18,speed:2.5,aggro:17,pack:0,reach:4.0,wind:.7,cool:1.3,xp:150,scale:3.4,tall:4.2,respawn:120,table:'boss',boss:true} };
export const GROW={hp:.25,dmg:.13}, CHAMP={chance:.08,hp:2.5,dmg:1.3,xp:3,scale:1.25}, LEVEL={hp:14,atk:.07}, LEASH=36, XP_GAP=5, XP_LOW=.2, DEATH_XP=.05;
export const need=lv=>Math.round(80*lv**1.6), tierOf=lv=>Math.floor((lv-1)/3)*2;
// three spells need a target (one enemy), three cover an area
export const SPELLS={ fire:{name:'Fireball',mana:12,cd:2.5,at:.3,end:.6,range:15,dmg:46,clip:'Bolt',target:true}, ice:{name:'Ice lance',mana:10,cd:5,at:.3,end:.6,range:15,dmg:26,slow:4,clip:'Bolt',target:true},
  drain:{name:'Drain life',mana:18,cd:8,at:.5,end:.9,range:11,dmg:34,heal:.6,clip:'CastFocus',target:true}, ...AREA };
export const zoneAt=(x,z)=>Math.hypot(x-TOWN.x,z-TOWN.z)<TOWN.r?TOWN:ZONES.find(Z=>Math.hypot(x-Z.x,z-Z.z)<Z.r)||null;
const rnd=S=>{ S.r=(S.r+0x6D2B79F5)|0; let t=Math.imul(S.r^S.r>>>15,1|S.r); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), turn=(from,to,k)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*Math.min(1,k), alive=S=>S.e.filter(e=>e.hp>0);
const maxHp=S=>100+LEVEL.hp*(S.lv-1)+S.st.hp, mulOf=S=>(1+S.st.atk/100)*(1+LEVEL.atk*(S.lv-1));

export function create(seed=1,o={}){ const st=Object.assign({atk:0,def:0,hp:0,regen:0,speed:0,luck:0},o.stats);
  const S={ world:true, r:seed|0, t:0, over:null, coins:0, kills:0, deaths:0, id:0, st, lv:Math.max(1,o.lv|0||1), xp:o.xp|0, tgt:0, zone:TOWN.name, note:0, drops:[], got:[], pots:Object.assign({hp:0,mp:0},o.pots), pcd:{hp:0,mp:0}, full:0, calm:9,
    p:{x:3,z:-7,yaw:0,hp:1,max:1,mana:100,cd:{fire:0,ice:0,drain:0,storm:0,nova:0,thunder:0},cast:null,bolt:0,moving:0,hurt:0,down:0}, e:[], bolts:[], zones:[], ev:[], spawns:[] };
  S.mul=mulOf(S); S.p.max=S.p.hp=maxHp(S);
  ZONES.forEach((Z,zi)=>{ for(let i=0;i<Z.n;i++){ const a=rnd(S)*6.283, q=Z.n===1?0:(.25+.7*Math.sqrt(rnd(S)))*Z.r; S.spawns.push({zi,kind:Z.kind,x:Z.x+Math.sin(a)*q,z:Z.z+Math.cos(a)*q,id:0,t:0}); } if(Z.chief) S.spawns.push({zi,kind:Z.chief,x:Z.x,z:Z.z,id:0,t:0,top:true}); });
  for(const sp of S.spawns) spawn(S,sp); return S; }
function spawn(S,sp){ const Z=ZONES[sp.zi], M=MOB[sp.kind], lv=sp.top?Z.lv[1]+1:Z.lv[0]+Math.floor(rnd(S)*(Z.lv[1]-Z.lv[0]+1)), champ=!M.table&&rnd(S)<CHAMP.chance, hp=Math.round(M.hp*(1+GROW.hp*(lv-1))*(champ?CHAMP.hp:1));
  sp.id=++S.id; S.e.push({id:sp.id,kind:sp.kind,name:(champ?'Elite · ':'')+M.name,lv,champ,boss:!!M.boss,scale:M.scale*(champ?CHAMP.scale:1),x:sp.x,z:sp.z,yaw:rnd(S)*6.283,hp,max:hp,state:'idle',t:rnd(S)*4,hx:sp.x,hz:sp.z,wx:sp.x,wz:sp.z,slow:0,stun:0,flash:0,moving:0,n:0,born:.8}); }
export function regear(S,stats,pots){ Object.assign(S.st,stats); S.mul=mulOf(S); const m=maxHp(S); S.p.hp=Math.min(m,S.p.hp+Math.max(0,m-S.p.max)); S.p.max=m; Object.assign(S.pots,pots); }
const wake=(S,e)=>{ if(e.state==='idle'){ e.state='run'; e.t=0; } };
function hurt(S,e,dmg,from,push=0){ if(e.hp<=0||e.state==='back') return; dmg=Math.round(dmg*S.mul); e.hp-=dmg; e.flash=.18; S.ev.push({type:'hit',id:e.id,x:e.x,z:e.z,dmg,kind:from}); wake(S,e);
  const M=MOB[e.kind]; if(M.pack) for(const o of S.e) if(o.kind===e.kind&&o.hp>0&&dist(o,e)<M.pack) wake(S,o);
  if(push&&!e.boss){ const d=Math.hypot(e.x-push.x,e.z-push.z)||1; e.x+=(e.x-push.x)/d*push.k; e.z+=(e.z-push.z)/d*push.k; }
  if(e.hp<=0){ e.hp=0; e.state='dead'; e.t=0; S.kills++; S.ev.push({type:'die',id:e.id,x:e.x,z:e.z,boss:e.boss}); if(S.tgt===e.id) S.tgt=0;
    let xp=M.xp*e.lv*(e.champ?CHAMP.xp:1); if(S.lv>=e.lv+XP_GAP) xp*=XP_LOW; xp=Math.max(1,Math.round(xp)); if(S.lv<MAXLV){ S.xp+=xp; S.ev.push({type:'xp',n:xp,x:e.x,z:e.z}); while(S.lv<MAXLV&&S.xp>=need(S.lv)){ S.xp-=need(S.lv); S.lv++; S.mul=mulOf(S); S.p.max=maxHp(S); S.p.hp=S.p.max; S.p.mana=100; S.ev.push({type:'level',lv:S.lv}); } }
    const table=M.table||(e.champ?'brute':'raider'); for(let k=0;k<(e.boss?4:1);k++) for(const d of roll(table,tierOf(e.lv),S.st.luck,()=>rnd(S))){ const a=rnd(S)*6.283, q=(.5+rnd(S)*.9)*(e.boss?2.4:1); S.drops.push(Object.assign(d,{id:++S.id,x:e.x+Math.sin(a)*q,z:e.z+Math.cos(a)*q,age:0})); S.ev.push({type:'drop',d}); } } }
// where an area spell lands: on the target if there is one, else on the densest group in reach, else a few steps ahead
export function aim(S,r){ const p=S.p, t=S.e.find(e=>e.id===S.tgt&&e.hp>0); if(t&&dist(t,p)<15) return {x:t.x,z:t.z}; let best=null, n=0; for(const e of alive(S)){ if(dist(e,p)>14||e.state==='idle'&&dist(e,p)>9) continue; const c=alive(S).filter(o=>dist(o,e)<r).length; if(c>n){ n=c; best=e; } }
  return best?{x:best.x,z:best.z}:{x:p.x+Math.sin(p.yaw)*4.5,z:p.z+Math.cos(p.yaw)*4.5}; }
export function canCast(S,k){ const p=S.p, s=SPELLS[k]; return p.down<=0&&!p.cast&&p.cd[k]<=0&&p.mana>=s.mana; }
const say=(S,text)=>{ if(S.note<=0){ S.note=1.5; S.ev.push({type:'note',text}); } };

export function step(S,inp,dt){ S.ev.length=0; S.t+=dt; S.note-=dt; const p=S.p, inTown=dist(p,TOWN)<TOWN.r;
  // ---- the target: chosen by the player, or whoever bites first
  if(inp.target!==undefined) S.tgt=inp.target||0;
  if(inp.next){ const near=alive(S).filter(e=>dist(e,p)<24&&e.id!==S.tgt).sort((a,b)=>dist(a,p)-dist(b,p)); if(near.length) S.tgt=near[0].id; }
  let tg=S.e.find(e=>e.id===S.tgt&&e.hp>0); if(tg&&dist(tg,p)>45) tg=null; if(!tg) S.tgt=0;
  if(p.down>0){ p.down-=dt; p.moving=0; if(p.down<=0){ p.x=3; p.z=-7; p.hp=p.max; p.mana=100; S.ev.push({type:'revive'}); } }
  else {
    p.mana=Math.min(100,p.mana+(inTown?22:7*(1+S.st.regen/100))*dt); p.hurt=Math.max(0,p.hurt-dt); for(const k in p.cd) p.cd[k]=Math.max(0,p.cd[k]-dt);
    S.calm+=dt; if(inTown) p.hp=Math.min(p.max,p.hp+p.max*.12*dt); else if(S.calm>5) p.hp=Math.min(p.max,p.hp+p.max*.025*dt);
    if(!p.cast&&inp.spell&&SPELLS[inp.spell]&&canCast(S,inp.spell)){ const k=inp.spell, s=SPELLS[k]; let c=null, to=0, ok=true;
      if(s.target){ if(!tg){ let bd=s.range+4; for(const e of alive(S)){ const d=dist(e,p); if(d<bd&&e.state!=='back'){ bd=d; tg=e; } } if(tg) S.tgt=tg.id; }
        if(!tg){ say(S,'No target. Tap a monster first.'); ok=false; } else if(dist(tg,p)>s.range+.5){ say(S,'The target is too far away.'); ok=false; } else { to=tg.id; c={x:tg.x,z:tg.z}; } }
      else c=s.self?{x:p.x,z:p.z}:aim(S,s.r);
      if(ok){ p.mana-=s.mana; p.cd[k]=s.cd; p.cast={k,t:0,c,to,done:false}; if(!s.self) p.yaw=Math.atan2(c.x-p.x,c.z-p.z); S.ev.push({type:'cast',k,c,to}); } }
    if(p.cast){ const c=p.cast, s=SPELLS[c.k]; c.t+=dt; p.moving=0;
      if(!c.done&&c.t>=s.at){ c.done=true; S.ev.push({type:'spell',k:c.k,c:c.c,r:s.r});
        if(c.k==='fire'||c.k==='ice'){ S.bolts.push({k:c.k,x:p.x+Math.sin(p.yaw)*.5,z:p.z+Math.cos(p.yaw)*.5,to:c.to,id:++S.id}); }
        if(c.k==='drain'){ const t=S.e.find(e=>e.id===c.to&&e.hp>0); if(t){ const before=t.hp; hurt(S,t,s.dmg,'drain'); const n=Math.round((before-t.hp)*s.heal); p.hp=Math.min(p.max,p.hp+n); S.ev.push({type:'drain',x:t.x,z:t.z,n}); } }
        if(c.k==='nova'){ for(const e of alive(S)) if(dist(e,p)<s.r){ hurt(S,e,26,'nova',{x:p.x,z:p.z,k:1.3}); e.slow=3.6; } }
        if(c.k==='storm'){ for(let i=0;i<8;i++){ const a=rnd(S)*6.283, q=Math.sqrt(rnd(S))*s.r*.8, near=alive(S).filter(e=>dist(e,c.c)<s.r+1), t=near.length&&i%2===0?near[Math.floor(rnd(S)*near.length)]:null, x=t?t.x+(rnd(S)-.5):c.c.x+Math.sin(a)*q, z=t?t.z+(rnd(S)-.5):c.c.z+Math.cos(a)*q, at=.45+i*.22; S.zones.push({k:'meteor',x,z,t:at}); S.ev.push({type:'meteor',x,z,delay:at-.45}); } }
        if(c.k==='thunder'){ for(let i=0;i<6;i++) S.zones.push({k:'strike',c:c.c,r:s.r,t:.25+i*.22}); } }
      if(c.t>=s.end) p.cast=null; }
    else { const l=Math.hypot(inp.x||0,inp.z||0); if(l>.1){ const k=Math.min(1,l), sp=4.6*(1+S.st.speed/100)*k; p.yaw=turn(p.yaw,Math.atan2(inp.x,inp.z),dt*11); p.x+=inp.x/l*sp*dt; p.z+=inp.z/l*sp*dt; p.moving=sp; } else p.moving=0;
      const d=Math.hypot(p.x,p.z); if(d>SIZE){ p.x*=SIZE/d; p.z*=SIZE/d; say(S,'Beyond here the sand has no way back.'); }
      p.bolt-=dt; if(p.bolt<=0&&tg&&dist(tg,p)<13&&tg.state!=='back'){ p.bolt=.8; p.aim=Math.atan2(tg.x-p.x,tg.z-p.z); if(p.moving<.5) p.yaw=turn(p.yaw,p.aim,1); S.bolts.push({k:'bolt',x:p.x+Math.sin(p.yaw)*.4,z:p.z+Math.cos(p.yaw)*.4,to:tg.id,id:++S.id}); S.ev.push({type:'bolt',id:S.id}); } }
    // potions and pick-ups, as on the road
    for(const k in S.pcd) S.pcd[k]=Math.max(0,S.pcd[k]-dt); S.full=Math.max(0,S.full-dt);
    if(p.hp<p.max*.35&&S.pots.hp>0&&S.pcd.hp<=0){ S.pots.hp--; S.pcd.hp=6; const n=Math.round(p.max*.45); p.hp=Math.min(p.max,p.hp+n); S.ev.push({type:'potion',k:'hp',n}); }
    if(p.mana<20&&S.pots.mp>0&&S.pcd.mp<=0){ S.pots.mp--; S.pcd.mp=6; p.mana=Math.min(100,p.mana+60); S.ev.push({type:'potion',k:'mp',n:60}); }
    { let free=inp.free??99; for(const d of S.drops){ if(d.age<.6||Math.hypot(d.x-p.x,d.z-p.z)>1.9) continue;
        if(d.k==='gear'){ if(free<=0){ if(S.full<=0){ S.full=3; S.ev.push({type:'full'}); } continue; } free--; S.got.push(d.item); } else if(d.k==='gold') S.coins+=d.n; else if(d.k!=='elix') S.pots[d.k]++;
        d.gone=true; S.ev.push({type:'pick',d}); } } }
  for(const d of S.drops){ d.age+=dt; if(d.age>120) d.gone=true; } S.drops=S.drops.filter(d=>!d.gone);
  // ---- things in flight and on a timer
  for(const b of S.bolts){ const t=S.e.find(e=>e.id===b.to); if(!t||t.hp<=0){ b.gone=true; continue; } const d=dist(t,b), v=(b.k==='bolt'?19:16)*dt; if(d<=v+.4*t.scale){ b.gone=true; if(b.k==='bolt') hurt(S,t,12,'bolt'); else { hurt(S,t,SPELLS[b.k].dmg,b.k); S.ev.push({type:'burst',k:b.k,x:t.x,z:t.z}); if(b.k==='ice') t.slow=SPELLS.ice.slow; } } else { b.x+=(t.x-b.x)/d*v; b.z+=(t.z-b.z)/d*v; } } S.bolts=S.bolts.filter(b=>!b.gone);
  for(const z of S.zones){ z.t-=dt; if(z.t>0) continue; z.gone=true;
    if(z.k==='meteor'){ S.ev.push({type:'impact',x:z.x,z:z.z}); for(const e of alive(S)) if(Math.hypot(e.x-z.x,e.z-z.z)<1.8+.3*e.scale) hurt(S,e,30,'storm',{x:z.x,z:z.z,k:.5}); }
    else if(z.k==='slam'){ S.ev.push({type:'slam',x:z.x,z:z.z,r:z.r}); if(p.down<=0&&Math.hypot(p.x-z.x,p.z-z.z)<z.r){ p.hp-=z.dmg; p.hurt=.35; S.calm=0; S.ev.push({type:'wound',who:'player',x:p.x,z:p.z,dmg:z.dmg}); } }
    else { const near=alive(S).filter(e=>dist(e,z.c)<z.r+.3*e.scale), t=near.length?near[Math.floor(rnd(S)*near.length)]:null, a=rnd(S)*6.283, q=Math.sqrt(rnd(S))*z.r*.8, x=t?t.x:z.c.x+Math.sin(a)*q, zz=t?t.z:z.c.z+Math.cos(a)*q; S.ev.push({type:'strike',x,z:zz}); if(t){ hurt(S,t,24,'thunder'); if(!t.boss) t.stun=.45; } } }
  S.zones=S.zones.filter(z=>!z.gone);
  // ---- monsters: graze at home, chase what comes close or hurts them, give up when led too far
  for(const e of S.e){ e.flash=Math.max(0,e.flash-dt); e.born=Math.max(0,e.born-dt); if(e.hp<=0){ e.t+=dt; continue; } const M=MOB[e.kind], d=dist(e,p); if(d>80&&e.state==='idle'){ e.moving=0; continue; }
    e.slow=Math.max(0,e.slow-dt); if(e.stun>0){ e.stun-=dt; e.moving=0; continue; } const home=Math.hypot(e.x-e.hx,e.z-e.hz), go=(x,z,v)=>{ const a=Math.atan2(x-e.x,z-e.z); e.yaw=turn(e.yaw,a,dt*8); e.x+=Math.sin(a)*v*dt; e.z+=Math.cos(a)*v*dt; e.moving=v; };
    if(e.state==='idle'){ e.t-=dt; if(e.t<=0){ e.t=3+rnd(S)*5; const a=rnd(S)*6.283, q=rnd(S)*5; e.wx=e.hx+Math.sin(a)*q; e.wz=e.hz+Math.cos(a)*q; } if(Math.hypot(e.wx-e.x,e.wz-e.z)>.4) go(e.wx,e.wz,.9); else e.moving=0;
      if(p.down<=0&&!inTown&&d<M.aggro*(S.lv>=e.lv+XP_GAP?.5:1)){ e.state='run'; e.t=0; if(M.boss) S.ev.push({type:'roar',id:e.id,name:e.name}); } continue; }
    if(e.state==='back'){ e.hp=Math.min(e.max,e.hp+e.max*.4*dt); if(home>1) go(e.hx,e.hz,M.speed*1.5); else { e.state='idle'; e.t=1; } continue; }
    if(p.down>0||inTown||home>LEASH){ e.state='back'; if(S.tgt===e.id) S.tgt=0; continue; }
    const want=Math.atan2(p.x-e.x,p.z-e.z), reach=M.reach*(e.scale/M.scale>1?1.1:1); if(e.state!=='run') e.moving=0;
    if(e.state==='run'){ if(d>reach) go(p.x,p.z,M.speed*(e.slow>0?.45:1)); else { e.state='wind'; e.t=0; e.moving=0; e.n++; e.slam=e.boss&&e.n%3===0; S.ev.push({type:'swing',id:e.id,slam:e.slam}); if(e.slam){ const dmg=Math.max(1,Math.round(M.dmg*(1+GROW.dmg*(e.lv-1))*2.2*100/(100+1.5*S.st.def))); S.zones.push({k:'slam',x:p.x,z:p.z,r:4.6,t:1.3,dmg}); S.ev.push({type:'warn',x:p.x,z:p.z,r:4.6,t:1.3}); } } }
    else if(e.state==='wind'){ e.yaw=turn(e.yaw,want,dt*6); e.t+=dt*(e.slow>0?.6:1); if(e.t>=(e.slam?1.3:M.wind)){ e.state='cool'; e.t=0; if(!e.slam&&d<reach+.8){ const dmg=Math.max(1,Math.round(M.dmg*(1+GROW.dmg*(e.lv-1))*(e.champ?CHAMP.dmg:1)*100/(100+1.5*S.st.def))); p.hp-=dmg; p.hurt=.35; S.calm=0; if(!S.tgt) S.tgt=e.id; S.ev.push({type:'wound',who:'player',x:p.x,z:p.z,dmg}); } } }
    else { e.t+=dt; if(e.t>=M.cool){ e.state='run'; e.t=0; } }
    for(const o of S.e){ if(o===e||o.hp<=0) continue; const min=.55*(e.scale+o.scale), q=Math.hypot(e.x-o.x,e.z-o.z); if(q<min&&q>1e-4){ const k=(min-q)/q*.5; e.x+=(e.x-o.x)*k; e.z+=(e.z-o.z)*k; } }
    { const min=.45+.4*e.scale, q=Math.hypot(e.x-p.x,e.z-p.z); if(q<min&&q>1e-4){ e.x+=(e.x-p.x)/q*(min-q); e.z+=(e.z-p.z)/q*(min-q); } } }
  for(const e of S.e) if(e.hp<=0&&e.t>=3.2){ const sp=S.spawns.find(s=>s.id===e.id); if(sp){ sp.id=0; sp.t=MOB[sp.kind].respawn; } } S.e=S.e.filter(e=>e.hp>0||e.t<3.2);
  for(const sp of S.spawns) if(!sp.id&&(sp.t-=dt)<=0&&Math.hypot(sp.x-p.x,sp.z-p.z)>16) spawn(S,sp);
  if(p.hp<=0&&p.down<=0){ p.hp=0; p.down=4; p.cast=null; S.deaths++; S.tgt=0; const lost=Math.round(S.xp*DEATH_XP); S.xp-=lost; S.ev.push({type:'down',lost}); }
  const Z=zoneAt(p.x,p.z), zn=Z?Z.name:'Open desert'; if(zn!==S.zone){ S.zone=zn; S.ev.push({type:'zone',name:zn,lv:Z&&Z.lv,safe:Z===TOWN}); }
  return S; }

// A simple hunter for the tests and the title screen: hunts where its level fits, keeps its distance, goes home to heal.
export function bot(S){ const p=S.p, out={x:0,z:0,spell:null}; if(p.down>0) return out; const live=alive(S), after=live.filter(e=>e.state!=='idle'&&e.state!=='back'), go=(x,z,s=1)=>{ const d=Math.hypot(x-p.x,z-p.z)||1; out.x=(x-p.x)/d*s; out.z=(z-p.z)/d*s; return out; };
  if(p.hp<p.max*.3&&!S.pots.hp||(!after.length&&p.hp<p.max*.55&&dist(p,TOWN)<60)){ if(dist(p,TOWN)>TOWN.r-6) return go(TOWN.x,TOWN.z); if(p.hp<p.max*.98) return out; }
  if(!after.length){ let g=null, gd=18; for(const d of S.drops){ const q=Math.hypot(d.x-p.x,d.z-p.z); if(q<gd){ gd=q; g=d; } } if(g) return go(g.x,g.z); if(p.hp<p.max*.6||p.mana<40) return out; }
  let Z=ZONES[0]; for(const z of ZONES) if(z.lv[0]<=S.lv&&z.kind!=='king') Z=z; if(S.lv<=3) Z=ZONES[(S.kills/12|0)%3];
  let t=null, bd=1e9; for(const e of after.length?after:live){ if(e.state==='back'||(!after.length&&dist(e,Z)>Z.r+8)) continue; const d=dist(e,p); if(d<bd){ bd=d; t=e; } }
  if(!t) return go(Z.x,Z.z); out.target=t.id; const d=bd, close=after.filter(e=>dist(e,p)<3.8).length;
  if(close>=2&&canCast(S,'nova')) out.spell='nova'; else if(d<14){ const n=after.filter(e=>dist(e,t)<2.7).length; if(n>=3&&canCast(S,'storm')) out.spell='storm'; else if(p.hp<p.max*.7&&d<11&&canCast(S,'drain')) out.spell='drain'; else if(canCast(S,'fire')) out.spell='fire'; else if(canCast(S,'ice')) out.spell='ice'; else if(n>=2&&canCast(S,'thunder')) out.spell='thunder'; }
  const want=d>10?1:d<5?-1:0; if(want) go(t.x,t.z,want); return out; }
