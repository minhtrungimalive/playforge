// node playtest.mjs [islands]: plays the adventure game without a browser
import { create,step,bot,height,TIME } from './src/adventure/rules.js';
const N=+process.argv[2]||40; let bad=0; const ok=(c,m)=>{ console.log(c?'  PASS ':'  FAIL ',m); if(!c) bad++; };
const play=(s,b)=>{ const S=create(s); while(!S.over){ step(S,b(S),1/60); if(!Number.isFinite(S.x+S.y+S.z+S.vy)) throw Error('NaN, island '+s); if(S.y<height(S.x,S.z)-.01) throw Error('fell through the ground, island '+s); } return S; };
const A=[...Array(N)].map((_,i)=>play(i+1,bot)), w=A.filter(S=>S.over==='win'); ok(A.every(S=>S.cells.length===8),'every island has all 8 batteries'); ok(w.length>N*.5,`bot won ${w.length}/${N}, average ${(w.reduce((a,S)=>a+TIME-S.t,0)/w.length).toFixed(0)} seconds`);
ok(A.every(S=>S.over==='win'||S.hp<=0||S.got>=5),'the bot never gets stuck on any island'); const I=[...Array(N)].map((_,i)=>play(i+1,()=>({x:0,z:0}))); ok(I.every(S=>S.over==='lose'),'standing still always loses'); process.exit(bad?1:0);
