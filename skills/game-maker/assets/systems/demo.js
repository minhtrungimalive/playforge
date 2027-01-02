// Drives loot.js and bag.js without a game around them.
import { roll,newSave,addGear,itemName,rarity,SEAL,ELIX_NAME,degOf } from './loot.js';
import { makeBag } from './bag.js';
const $=s=>document.querySelector(s), load=()=>{ try{ const s=JSON.parse(localStorage.getItem('demo.save')); if(s&&s.v===1) return s; }catch{} return newSave(); };
let save=load(); const keep=()=>{ try{ localStorage.setItem('demo.save',JSON.stringify(save)); }catch{} }, bag=makeBag({ save:()=>save, keep, sfx(){}, rnd:Math.random });
const line=(t,c)=>{ const d=document.createElement('div'); d.textContent=t; d.style.color=c||''; $('#log').prepend(d); while($('#log').children.length>14) $('#log').lastChild.remove(); };
const tier=()=>{ $('#tier').textContent=`Zone ${save.tier+1} · tier ${degOf(save.tier)} drops`; };
function kill(kind,n){ let gold=0, full=0; for(let i=0;i<n;i++) for(let k=0;k<(kind==='boss'?4:1);k++) for(const d of roll(kind,save.tier,0,Math.random)){
    if(d.k==='gold') gold+=d.n; else if(d.k==='hp'||d.k==='mp') save.pots[d.k]++; else if(d.k==='elix'){ save.elix[d.e]++; if(n<5) line(ELIX_NAME[d.e],'#c9a0ff'); }
    else if(addGear(save,d.item)<0) full++; else if(n<5||d.item.seal||d.item.opts.length) line((d.item.seal?SEAL[d.item.seal].name+' · ':'')+itemName(d.item),rarity(d.item)); }
  save.gold+=gold; line(`${n} ${kind==='raider'?'monster':kind==='brute'?'elite':'boss'}${n>1?'s':''} down: +${gold} gold${full?`, ${full} pieces left on the ground (chest full)`:''}`,'#d9c3a0'); keep(); }
$('#k1').onclick=()=>kill('raider',1); $('#k50').onclick=()=>kill('raider',50); $('#ke').onclick=()=>kill('brute',1); $('#kb').onclick=()=>kill('boss',1); $('#open').onclick=()=>bag.open();
$('#down').onclick=()=>{ save.tier=Math.max(0,save.tier-1); tier(); keep(); }; $('#up').onclick=()=>{ save.tier=Math.min(8,save.tier+1); tier(); keep(); }; tier();
addEventListener('keydown',e=>{ if(e.code==='Escape') bag.close(); }); window.__demo={ get save(){ return save; }, bag, kill };
