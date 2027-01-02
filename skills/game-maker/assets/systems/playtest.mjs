// Checks for the depth systems: the drop table is what it says, the chest and forge behave, and a bot's hunt has the pace the
// design asks for. Keep the shape of these checks when you rewrite the systems for another game.   node playtest.mjs
import { DROP,PLUS,BAG,roll,newSave,addGear,equip,unequip,sell,forge,stats,itemStats,freeSlots,price,makeGear,power,SLOTS } from './loot.js';
import * as W from './world.js';
let bad=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) bad++; }, H=1/60;
let r=99; const rnd=()=>{ r=(r+0x6D2B79F5)|0; let t=Math.imul(r^r>>>15,1|r); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }, pc=v=>(v*100).toFixed(3)+'%';

// 1. Measure every line of the drop table. A rate that is 0.02% cannot be checked by playing; 400 000 simulated kills can.
const N=400000; for(const kind of Object.keys(DROP)){ const T=DROP[kind], c={gold:0,hp:0,mp:0,elix:0,gear:0,s1:0,s2:0,s3:0}; for(let i=0;i<N;i++) for(const d of roll(kind,2,0,rnd)){ c[d.k]++; if(d.k==='gear'&&d.item.seal) c['s'+d.item.seal]++; }
  const want={gold:T.gold[0],hp:T.hp,mp:T.mp,elix:T.elixir,gear:T.gear,s1:T.gear*T.seal[0],s2:T.gear*T.seal[1],s3:T.gear*T.seal[2]}; let all=true; const line=[];
  for(const k in want){ const got=c[k]/N, sd=Math.sqrt(want[k]*(1-want[k])/N); if(Math.abs(got-want[k])>4*sd+1e-9) all=false; line.push(`${k} ${pc(got)} (${pc(want[k])})`); } ok(all,`${kind}: measured = table  ·  ${line.join(', ')}`); }

// 2. The chest: full means full, every piece is its own object, wearing and selling move things where they should.
{ const s=newSave(); for(let i=0;i<BAG+3;i++) addGear(s,makeGear('ring',1,0,rnd)); ok(freeSlots(s)===0&&new Set(s.bag.map(x=>x.id)).size===BAG,'a full chest takes no more, and every piece has its own id');
  const before=stats(s.equip).regen; equip(s,0); ok(stats(s.equip).regen>before&&freeSlots(s)===1,'wearing a piece moves it out of the chest and adds its stats'); unequip(s,'ring'); ok(stats(s.equip).regen===before,'taking it off removes them');
  const g=s.gold, pr=price(s.bag[0]); sell(s,0); ok(s.gold===g+pr&&freeSlots(s)===1,'selling pays the price and frees the slot'); ok(JSON.stringify(JSON.parse(JSON.stringify(s)))===JSON.stringify(s),'the save survives a round trip through JSON');
  const it=s.equip.staff; s.elix.w=1e6; const tries=[0,0,0], wins=[0,0,0]; for(let i=0;i<200000;i++){ const p0=it.plus, x=forge(s,it,rnd); if(p0<3){ tries[p0]++; if(x.ok) wins[p0]++; } if(!x.ok&&it.plus!==0) bad++; }
  ok([0,1,2].every(i=>Math.abs(wins[i]/tries[i]-PLUS[i])<.01),`forge chances measured: ${[0,1,2].map(i=>Math.round(wins[i]/tries[i]*100)+'%').join(', ')}`); it.plus=0; const a0=itemStats(it).atk; it.plus=5; ok(itemStats(it).atk>a0,'a forged piece is stronger'); }

// 3. The world: deterministic, a target spell needs a target, monsters give up and heal, the dead come back, the boss can fall.
{ const sv=()=>({stats:stats(newSave().equip),pots:{hp:5,mp:5}}), hunt=(seed,min)=>{ const S=W.create(seed,sv()); for(let i=0;i<60*60*min;i++) W.step(S,W.bot(S),H); return S; };
  const A=hunt(7,8), B=hunt(7,8); ok(A.lv===B.lv&&A.kills===B.kills&&A.p.x===B.p.x,'same seed, same hunt');
  const R=[1,2,3].map(s=>hunt(s,12)); ok(R.every(S=>S.lv>=5&&S.lv<=12),`pace: 12 minutes of hunting reach level ${R.map(S=>S.lv).join(', ')}`); ok(R.every(S=>S.deaths<=1),`danger: the bot dies ${R.map(S=>S.deaths).join(', ')} times`); ok(R.every(S=>S.got.length>=2),`reward: ${R.map(S=>S.got.length).join(', ')} pieces of equipment`);
  const S=W.create(3,sv()), p=S.p, m0=p.mana; W.step(S,{spell:'fire'},H); ok(p.mana===m0&&!p.cast,'a target spell with nothing in reach is not cast and costs nothing');
  const sc=S.e.find(e=>e.kind==='scorpion'); p.x=sc.x+9; p.z=sc.z; W.step(S,{target:sc.id,spell:'fire'},H); let only=true; for(let i=0;i<90;i++){ W.step(S,{},H); for(const e of S.ev) if(e.type==='hit'&&e.id!==sc.id) only=false; } ok(sc.hp<sc.max&&only&&sc.state!=='idle','the fireball hurts only its target, and the target comes for the caster');
  for(let i=0;i<60*30&&sc.state!=='back';i++) W.step(S,{x:Math.sign(-p.x)||1,z:-Math.sign(p.z)},H); for(let i=0;i<60*12;i++) W.step(S,{},H); ok(sc.hp<=0||(sc.state==='idle'&&sc.hp===sc.max),'led to the safe town, it gives up, walks home and heals');
  const n0=S.e.length, w=S.e.find(e=>e.kind==='scorpion'&&e.hp>0&&e!==sc); p.x=w.x+6; p.z=w.z; for(let i=0;i<60*40&&w.hp>0;i++) W.step(S,{target:w.id,spell:['fire','ice','thunder'][i%3]},H); p.x=0; p.z=0; for(let i=0;i<60*25;i++) W.step(S,{},H); ok(w.hp<=0&&S.e.filter(e=>e.hp>0).length>=n0-1,'the dead come back after a while');
  const best={}; for(const k of SLOTS){ best[k]=makeGear(k,5,2,()=>.5); best[k].plus=5; } const K=W.create(5,{stats:stats(best),pots:{hp:12,mp:12},lv:17}), king=K.e.find(e=>e.boss); K.p.x=king.x+10; K.p.z=king.z; let t=0;
  for(;t<60*240&&king.hp>0&&K.deaths===0;t++){ const inp={target:king.id,spell:['fire','ice','drain','thunder','storm'][t%5],x:0,z:0}; for(const z of K.zones) if(z.k==='slam'){ const d=Math.hypot(K.p.x-z.x,K.p.z-z.z)||1; if(d<z.r+1){ inp.x=(K.p.x-z.x)/d; inp.z=(K.p.z-z.z)/d; } } W.step(K,inp,H); }
  ok(king.hp<=0&&K.deaths===0&&t/60>20,`the boss falls to a well-equipped level 17 after ${Math.round(t/60)} s: long enough to be a fight, short enough to finish`); }
console.log(bad?`${bad} failures`:'All passed'); process.exit(bad?1:0);
