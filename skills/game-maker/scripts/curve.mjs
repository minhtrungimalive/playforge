#!/usr/bin/env node
// THE DIFFICULTY CURVE of a game, measured. Plays every level many times with three model players made from the game's own bot
// (an expert, an average player and a beginner) and prints how often each wins, how long it takes, and where the curve is wrong.
//
//   node curve.mjs path/to/game.js                      a game object as in the 2D starter: default export { create, step, bot, levels }
//   node curve.mjs rules.js --levels 0..8 --as tier      named exports create(seed,{tier:n}), step, bot
//   options: --seeds 40   --max 180 (seconds a round may last)   --svg curve.svg   --json
//
// A bot reacts in one frame and never hesitates, so its win rate says little about people. The model players are the same bot made
// human: they look at the screen only every so often (reaction time), keep doing what they last decided in between, and sometimes
// do nothing at all (a slip). That is crude, and it is enough to show a wall, a spike or levels in the wrong order before a person
// has to find them. It does not replace watching people play: say so when you report the numbers.
import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path'; import { writeFileSync } from 'node:fs';
const A=process.argv.slice(2), opt=(k,d)=>{ const i=A.indexOf('--'+k); return i<0?d:A[i+1]; }, file=A.find(a=>!a.startsWith('--')&&A[A.indexOf(a)-1]?.startsWith('--')!==true)||A[0];
if(!file){ console.log('usage: node curve.mjs game.js [--levels 0..N] [--as key] [--seeds 40] [--max 180] [--svg out.svg] [--json]'); process.exit(2); }
const mod=await import(pathToFileURL(resolve(file)).href), G=mod.default&&mod.default.step?mod.default:mod;
if(!G.create||!G.step){ console.error('The module needs create(seed, level) and step(S, input, dt).'); process.exit(2); }
if(!G.bot){ console.error('The game has no bot(S). Write one first: without a player that can win there is nothing to measure. For fixed levels with no bot, prove them with a path finder instead (solve in the starter\'s playtest.mjs).'); process.exit(2); }
const H=1/60, SEEDS=+opt('seeds',40), MAX=+opt('max',180), AS=opt('as',null), lv=opt('levels',null);
const levels=lv?(([a,b])=>Array.from({length:b-a+1},(_,i)=>a+i))(lv.split('..').map(Number)):Array.from({length:G.levels||1},(_,i)=>i);
// reaction: frames between looks at the screen.  slip: chance that a decision is "do nothing".
const PLAYERS=[ {name:'expert',react:1,slip:0}, {name:'average',react:14,slip:.08}, {name:'beginner',react:30,slip:.22} ];
const BLANK={x:0,y:0,z:0,jump:false,jumpHit:false,tap:null,swipe:null,spell:null,choose:null}, EDGE=['jumpHit','tap','swipe','spell','choose','target','next'];
function play(level,seed,P){ const S=G.create(seed,AS?{[AS]:level}:level); let r=seed*2654435761>>>0, held={}, i=0; const rnd=()=>{ r=(r+0x6D2B79F5)|0; let t=Math.imul(r^r>>>15,1|r); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  for(;i<MAX*60&&!S.over;i++){ let inp; if(i%P.react===0){ held=rnd()<P.slip?{}:(G.bot(S)||{}); inp={...BLANK,...held}; } else { inp={...BLANK,...held}; for(const k of EDGE) inp[k]=BLANK[k]??undefined; } const ev=G.step(S,inp,H); if(S.ev===undefined&&!Array.isArray(ev)&&ev!==S&&ev!==undefined) break; }
  return { win:S.over==='win', over:S.over, t:i*H }; }
const med=a=>{ const s=[...a].sort((x,y)=>x-y); return s.length?s[s.length>>1]:0; };
const rows=levels.map(level=>({ level, by:PLAYERS.map(P=>{ const R=Array.from({length:SEEDS},(_,s)=>play(level,s+1,P)); return { win:R.filter(r=>r.win).length/SEEDS, time:med(R.map(r=>r.t)), open:R.filter(r=>!r.over).length/SEEDS }; }) }));

// ---- what is wrong with the curve
const notes=[], pct=v=>Math.round(v*100)+'%', name=r=>'level '+(r.level+1);
rows.forEach((r,i)=>{ const [ex,av,be]=r.by, prev=rows[i-1];
  if(ex.win<.5) notes.push(`WALL   ${name(r)}: even the expert wins only ${pct(ex.win)}. Almost nobody will pass.`);
  else if(av.win<.15) notes.push(`WALL   ${name(r)}: the average player wins ${pct(av.win)}. Most people stop here.`);
  if(prev&&prev.by[1].win-av.win>.3) notes.push(`SPIKE  ${name(r)}: the average player drops from ${pct(prev.by[1].win)} to ${pct(av.win)} in one step. Split the jump over two levels or teach the new thing first.`);
  if(prev&&av.win-prev.by[1].win>.2&&i>1) notes.push(`ORDER  ${name(r)} is easier than ${name(prev)} (${pct(av.win)} against ${pct(prev.by[1].win)}). Swap them, unless it is a rest on purpose.`);
  if(i>=Math.ceil(rows.length/2)&&rows.length>2&&be.win>=.95) notes.push(`WALK   ${name(r)}: the beginner still wins ${pct(be.win)} past the halfway point. Nothing is being asked of the player.`);
  if(r.by.some(b=>b.open>.5)) notes.push(`OPEN   ${name(r)}: more than half the rounds were still running after ${MAX} s. Raise --max, or the level has no end.`); });
if(rows.length>3){ const f=rows[0].by[1].win, l=rows.at(-1).by[1].win; if(Math.abs(f-l)<.1) notes.push(`FLAT   the average player wins ${pct(f)} on the first level and ${pct(l)} on the last. The game does not get harder.`); }
if(rows[0].by[2].win<.6) notes.push(`START  the beginner wins the first level only ${pct(rows[0].by[2].win)}. The first level should be nearly impossible to lose (80% or more).`);
// a bot that cannot win says nothing about the levels: report that instead of a row of walls
if(rows[0].by[0].win<.2){ notes.length=0; notes.push(`BOT    the game's own bot cannot finish the first level even with perfect reactions, so these numbers describe the bot and not the levels. Write a bot that can finish, or prove fixed levels with a path finder.`); }

if(A.includes('--json')){ console.log(JSON.stringify({players:PLAYERS,rows,notes},null,1)); process.exit(notes.some(n=>/^(WALL|SPIKE)/.test(n))?1:0); }
console.log(`\n${G.name||file}: ${levels.length} level${levels.length>1?'s':''}, ${SEEDS} rounds each per player\n`);
console.log('level   '+PLAYERS.map(P=>P.name.padEnd(18)).join('')); console.log('        '+PLAYERS.map(()=>'wins   time      ').join(''));
for(const r of rows) console.log(String(r.level+1).padStart(4)+'    '+r.by.map(b=>(pct(b.win).padStart(4)+'  '+(b.time.toFixed(0)+' s').padStart(5)).padEnd(18)).join('')+'  '+'#'.repeat(Math.round(r.by[1].win*20)));
console.log('\nA healthy curve: the first level is won by nearly everyone; the average player falls gently to 40 to 60% on the last;\nthe expert stays above 80%; each new idea arrives on an easier level than the one before it.\n');
console.log(notes.length?notes.join('\n'):'No walls, spikes or levels out of order found.'); console.log('\nMeasured with model players made from the bot. Tune the last 20% with real people.');
const svg=opt('svg',null); if(svg){ const W=640,Hh=300,x=i=>60+i*(W-90)/Math.max(1,rows.length-1),y=v=>30+(1-v)*(Hh-80),C=['#2e9e6a','#d9902a','#d0493f'];
  writeFileSync(svg,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}" font-family="system-ui,sans-serif" font-size="13"><rect width="${W}" height="${Hh}" fill="#fff"/>`+[0,.25,.5,.75,1].map(v=>`<line x1="60" x2="${W-30}" y1="${y(v)}" y2="${y(v)}" stroke="#ddd"/><text x="50" y="${y(v)+4}" text-anchor="end" fill="#555">${v*100}%</text>`).join('')+rows.map((r,i)=>`<text x="${x(i)}" y="${Hh-32}" text-anchor="middle" fill="#555">${r.level+1}</text>`).join('')+`<text x="${W/2}" y="${Hh-10}" text-anchor="middle" fill="#333">level</text>`+PLAYERS.map((P,k)=>`<polyline fill="none" stroke="${C[k]}" stroke-width="2.5" points="${rows.map((r,i)=>x(i)+','+y(r.by[k].win)).join(' ')}"/>`+rows.map((r,i)=>`<circle cx="${x(i)}" cy="${y(r.by[k].win)}" r="3.5" fill="${C[k]}"/>`).join('')+`<text x="${70+k*110}" y="18" fill="${C[k]}" font-weight="700">${P.name}</text>`).join('')+`</svg>`); console.log('\nChart written to '+svg); }
process.exit(notes.some(n=>/^(WALL|SPIKE)/.test(n))?1:0);
