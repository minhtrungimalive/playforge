// Plays without a browser: node playtest.mjs [rounds]
// Every game must: be winnable by a bot, be lost by standing still, have a clonable state, give the same result for the same seed.
import { noInput,H } from './src/core.js'; import { checkTheme } from './src/theme.js';
import platformer from './src/games/platformer.js'; import match3,{ moves } from './src/games/match3.js'; import survivor from './src/games/survivor.js';
const N=+process.argv[2]||60; let bad=0; const ok=(c,m)=>{ console.log(c?'  PASS ':'  FAIL ',m); if(!c) bad++; };
const play=(g,seed,bot,max,check)=>{ const S=g.create(seed,0); let i=0; for(;i<max&&!S.over;i++){ g.step(S,{...noInput(),...(bot?.(S)||{})},H); check?.(S); } S.steps=i; return S; };
const finite=o=>JSON.stringify(o,(k,v)=>{ if(typeof v==='number'&&!Number.isFinite(v)) throw Error('NaN at '+k); return v; });

console.log(platformer.name); // no hand-written bot: find a path by trying ahead on copies of the state (beam search)
export function solve(g,level,width=260){ const ACT=[[1,0],[1,1],[0,0],[0,1],[-1,0],[-1,1]], LEN=8; let beam=[{S:g.create(1,level),log:[]}]; const seen=new Set();
  for(let d=0;d<900;d++){ const next=[]; for(const n of beam) for(const [x,j] of ACT){ const S=structuredClone(n.S); let dead=false; const hit=j&&!n.j; for(let k=0;k<LEN&&!S.over;k++){ g.step(S,{...noInput(),x,jump:!!j,jumpHit:hit&&k===0},H); } if(S.hp<3) dead=true; if(dead) continue; const log=[...n.log,[x,j,hit]]; if(S.over==='win') return {S,log,LEN}; const key=[S.x/10|0,S.y/10|0,S.vy/90|0,S.got,S.ground,j].join(); if(seen.has(key)) continue; seen.add(key); next.push({S,log,j,f:S.x+S.got*90-S.time*20}); } if(!next.length) return null; next.sort((a,b)=>b.f-a.f); beam=next.slice(0,width); } return null; }
for(let l=0;l<platformer.levels;l++){ const r=solve(platformer,l); ok(r,`level ${l+1} can be finished without losing a heart${r?`: ${r.S.time.toFixed(1)} seconds, picked up ${r.S.got}/${r.S.total}`:''}`); }
// Every item must be reachable: flood the level and join everything ever picked up
for(let l=0;l<platformer.levels;l++){ const got=new Set(), seen=new Set(); let q=[platformer.create(1,l)], total=q[0].total; for(let d=0;d<260&&q.length&&got.size<total;d++){ const nx=[]; for(const s of q) for(const [x,j] of [[1,0],[1,1],[-1,0],[-1,1],[0,1]]){ const S=structuredClone(s); for(let k=0;k<8&&!S.over;k++) platformer.step(S,{...noInput(),x,jump:!!j,jumpHit:!!j&&k===0},H); if(S.hp<3) continue; S.coins.forEach((c,i)=>c.on||got.add(i)); if(S.over) continue; const key=[S.x/12|0,S.y/12|0,S.vy/120|0].join(); if(seen.has(key)) continue; seen.add(key); nx.push(S); } q=nx; } ok(got.size===total,`level ${l+1}: ${got.size}/${total} sparks reachable`); }
{ const S=play(platformer,1,()=>({x:1}),3600); ok(S.over!=='win','only holding right does not win'); }

console.log(match3.name); { let w=0,fair=true; for(let s=1;s<=N;s++){ const S=play(match3,s,match3.bot,60*400,S=>{ if(S.ph==='idle'&&!S.over&&!moves(S.b).length) fair=false; }); finite(S); if(S.over==='win') w++; } ok(fair,'there is always a legal move'); ok(w/N>.5&&w/N<1,`a bot that looks one move ahead wins ${w}/${N}`); let r=0; for(let s=1;s<=N;s++) if(play(match3,s,S=>{ if(S.ph!=='idle') return {}; const m=moves(S.b)[0]; return {swipe:{x:13+(m.x+.5)*52,y:150+(m.y+.5)*52,dx:m.dx,dy:m.dy}}; },60*400).over==='win') r++; ok(r<w,`random play wins ${r}/${N}, less than thinking play`); }
console.log(survivor.name); { let w=0,t=0; for(let s=1;s<=N;s++){ const S=play(survivor,s,survivor.bot,60*95*2); finite(S); if(S.over==='win') w++; } const idle=[]; for(let s=1;s<=N;s++) idle.push(play(survivor,s,S=>S.pick?{choose:0}:{},60*200)); t=idle.reduce((a,S)=>a+S.t,0)/N; const iw=idle.filter(S=>S.over==='win').length; ok(w/N>.4&&w/N<1,`the dodging bot wins ${w}/${N}`); ok(iw<N*.1,`standing still wins ${iw}/${N}, lasting ${t.toFixed(0)} seconds on average`); }
for(const g of [match3,survivor]){ const a=play(g,7,g.bot,3000), b=play(g,7,g.bot,3000); ok(JSON.stringify(a)===JSON.stringify(b),g.name+': same seed, same result'); }
console.log('Art direction'); for(const g of [platformer,match3,survivor]) for(const r of checkTheme(g.theme)) ok(r.ok,`${g.name}: ${r.msg}`);
// The first-minute lesson: doing what it asks finishes it, doing nothing never does, and it never blocks the game.
import { teach } from './src/teach.js';
for(const g of [platformer,match3,survivor]){ if(!g.teach) continue; console.log(g.name+': first minute');
  const run=(bot,max)=>{ const S=g.create(3,0), L=teach(g.teach); let i=0, at=[]; for(;i<max&&!S.over&&L.active;i++){ const I={...noInput(),...(bot?.(S)||{})}, k=L.index; L.update(S,g.step(S,I,H),I,H); if(L.index!==k) at.push((i*H).toFixed(1)); } return {L,at,t:i*H,S}; };
  const a=run(g.bot,60*90), b=run(null,60*90); ok(!a.L.active,`a player who does what it asks finishes the ${g.teach.length} steps in ${a.t.toFixed(0)} s (steps done at ${a.at.join(', ')} s)`); ok(a.t<75,'and within the first 75 seconds'); ok(b.L.index<g.teach.length,`doing nothing stops at step ${b.L.index+1}: the lesson waits for the action, not for time`);
  ok(g.teach.every(s=>s.say.length<=60),'every prompt fits one line on a phone (60 characters or fewer)'); }
console.log(bad?`${bad} failures`:'All passed'); process.exit(bad?1:0);
