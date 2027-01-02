// THE CHEST SCREEN, a worked example for references/depth.md. Needs an element <div id="bag" hidden><div class="win"></div></div> and chest.css.
//   const bag=makeBag({ save:()=>save, keep:()=>store(save), sfx:name=>{}, rnd:Math.random, onOpen(){ pause }, onClose(){ resume } }); bag.open();
// THE CHEST SCREEN. Shows the save (loot.js) and turns taps into its moves: wear, take off, forge, sell, buy potions.
import { SLOTS,SLOT_NAME,SEAL,STAT,ELIX_NAME,POT_PRICE,elixFor,itemName,rarity,itemStats,stats,price,equip,unequip,sell,buyPot,forge,forgeChance,sortBag,freeSlots,BAG } from './loot.js';
const P={ staff:'<path d="M5.500 21.200l9.300-12.400 1.600 1.200-9.300 12.400z"/><circle cx="17" cy="6.200" r="3.800"/><circle cx="17" cy="6.200" r="1.500" fill="#fff" opacity=".6"/>',
  head:'<path d="M12 2c5.200 0 8.500 4 8.500 9.500V21h-4.300v-8.500a4.200 4.200 0 00-8.400 0V21H3.500v-9.500C3.500 6 6.800 2 12 2z"/>',
  body:'<path d="M8 2h8l5.500 5-3 3.300-1.500-1.300V22H7V9l-1.500 1.300-3-3.300z"/><path d="M12 5v17" stroke="#0005" stroke-width="1.200"/>',
  hands:'<path d="M7 22v-6.500L4 10l1.800-1.200L8 12V4h2v6h1V2.500h2V10h1V3.500h2V11h1V6.500h2V15l-2 3.500V22z"/>',
  feet:'<path d="M7 2h6.500v10.500L21 17v5H5z"/><path d="M5 19h16" stroke="#0005" stroke-width="1.200"/>',
  ring:'<path fill-rule="evenodd" d="M12 8.500a6.800 6.800 0 100 13.600 6.800 6.800 0 000-13.600zm0 2.800a4 4 0 110 8 4 4 0 010-8z"/><path d="M8.800 7l3.200-5 3.200 5-3.200 2.300z"/>',
  pot:'<path d="M9 2h6v2.200h-1v3.600l4.300 8.200a4 4 0 01-3.600 6H9.300a4 4 0 01-3.600-6L10 7.800V4.200H9z"/>', gem:'<path d="M12 2l8 8.500L12 22 4 10.500z"/><path d="M4 10.500h16L12 2z" fill="#fff" opacity=".3"/>' };
export const DEG=['#c79a6b','#e3c07a','#f0a24e','#6cb6ee','#d1a8ff'];
const svg=(k,c)=>`<svg viewBox="0 0 24 24" fill="${c}" aria-hidden="true">${P[k]}</svg>`, sign=v=>(v>0?'+':'')+v;
export const itemIcon=it=>svg(it.slot,DEG[it.deg-1]);

export function makeBag(o){ const root=document.querySelector('#bag'), S=()=>o.save(); let sel=null, msg=null, sure=0, isOpen=false;
  const cell=(it,attr,on,ghost)=>`<button class="cell${it?(it.seal?' s'+it.seal:it.opts.length?' o':''):' e'}${on?' on':''}" ${attr} aria-label="${it?itemName(it):ghost?SLOT_NAME[ghost]+': empty':'Empty slot'}"${it?` style="--r:${rarity(it)}"`:''}>${it?itemIcon(it)+(it.plus?`<b>+${it.plus}</b>`:''):ghost?svg(ghost,'#fff3dc26'):''}</button>`;
  const line=(k,v,d)=>`<span>${STAT[k][0]}</span><b>+${v}${STAT[k][1]}${d?` <u class="${d>0?'up':'dn'}">${d>0?'▲':'▼'}${Math.abs(d)}</u>`:''}</b>`;
  function detail(){ const s=S(), it=sel&&(sel.w==='bag'?s.bag[sel.i]:s.equip[sel.i]); if(!it) return `<div class="none">${msg?`<p class="msg ${msg.c}">${msg.t}</p>`:''}Pick a piece to see what it does.<br>Tap it twice to wear it.</div>`;
    const st=itemStats(it), worn=sel.w==='bag'?s.equip[it.slot]:null, ws=worn?itemStats(worn):{}, e=elixFor(it.slot), ch=forgeChance(it), have=s.elix[e];
    return `<h3 style="color:${rarity(it)}">${itemName(it)}</h3><p class="sub">${it.seal?`<em style="background:${SEAL[it.seal].col}">${SEAL[it.seal].name}</em>`:''}Tier ${it.deg} · ${SLOT_NAME[it.slot]}${sel.w==='eq'?' · worn':''}</p>
     <div class="lines">${Object.keys(st).map(k=>line(k,st[k],worn?st[k]-(ws[k]||0):0)).join('')}${it.opts.map(x=>`<span class="blue">${STAT[x.k][0]}</span><b class="blue">+${x.v}${STAT[x.k][1]}</b>`).join('')}</div>
     ${msg?`<p class="msg ${msg.c}">${msg.t}</p>`:''}
     <div class="acts">${sel.w==='bag'?`<button data-a="wear" class="pri">Wear</button>`:`<button data-a="off"${freeSlots(s)?'':' disabled'}>Take off</button>`}
      <button data-a="forge"${ch&&have?'':' disabled'}>${ch?`Forge to +${it.plus+1} · ${Math.round(ch*100)}%`:'Fully forged'}<small>${ELIX_NAME[e]} ×${have}</small></button>
      ${sel.w==='bag'?`<button data-a="sell">${sure?'Tap again to sell':`Sell · ${price(it)} gold`}</button>`:''}</div>`; }
  function render(){ const s=S(), t=stats(s.equip); root.querySelector('.win').innerHTML=`<header><b>Chest</b><span class="gold">${s.gold}</span><button data-a="sort">Sort</button><button data-a="close" aria-label="Close the chest">✕</button></header>
    <div class="cols"><section><div class="eq">${SLOTS.map(k=>`<div>${cell(s.equip[k],`data-eq="${k}"`,sel&&sel.w==='eq'&&sel.i===k,k)}<span>${SLOT_NAME[k]}</span></div>`).join('')}</div>
      <div class="lines tot">${Object.keys(STAT).map(k=>`<span>${STAT[k][0]}</span><b>+${t[k]}${STAT[k][1]}</b>`).join('')}</div>
      <div class="belt"><div>${svg('pot','#ff6a55')}<b>Health potion ×${s.pots.hp}</b><button data-a="buyhp"${s.gold<POT_PRICE?' disabled':''}>Buy · ${POT_PRICE}</button></div><div>${svg('pot','#58b6ff')}<b>Mana potion ×${s.pots.mp}</b><button data-a="buymp"${s.gold<POT_PRICE?' disabled':''}>Buy · ${POT_PRICE}</button></div>
       <p>Potions are drunk by themselves when health falls under 35% or mana runs out.</p><div class="st">${['w','a','r'].map(k=>`<span>${svg('gem',{w:'#ffb070',a:'#c9a0ff',r:'#8fe6c0'}[k])}${ELIX_NAME[k]} ×${s.elix[k]}</span>`).join('')}</div></div></section>
     <section><div class="grid">${s.bag.map((it,i)=>cell(it,`data-bag="${i}"`,sel&&sel.w==='bag'&&sel.i===i)).join('')}</div><p class="cap">${BAG-freeSlots(s)} / ${BAG} slots</p><div class="det">${detail()}</div></section></div>`; }
  const done=(t,c)=>{ msg=t?{t,c}:null; sure=0; o.keep(); render(); };
  root.addEventListener('click',ev=>{ const b=ev.target.closest('button'); if(!b){ if(ev.target===root) api.close(); return; } const s=S(), a=b.dataset.a; o.sfx('ui');
    if(b.dataset.bag!=null){ const i=+b.dataset.bag; if(sel&&sel.w==='bag'&&sel.i===i&&s.bag[i]){ const slot=s.bag[i].slot; equip(s,i); sel={w:'eq',i:slot}; return done('Worn.','ok'); } sel=s.bag[i]?{w:'bag',i}:null; return done(); }
    if(b.dataset.eq){ sel=s.equip[b.dataset.eq]?{w:'eq',i:b.dataset.eq}:null; return done(); }
    if(a==='close') return api.close(); if(a==='sort'){ sortBag(s); sel=null; return done(); }
    if(a==='buyhp'||a==='buymp'){ buyPot(s,a.slice(3)); return done(); }
    const it=sel&&(sel.w==='bag'?s.bag[sel.i]:s.equip[sel.i]); if(!it) return;
    if(a==='wear'){ const slot=it.slot; equip(s,sel.i); sel={w:'eq',i:slot}; return done('Worn.','ok'); }
    if(a==='off'){ unequip(s,sel.i); sel=null; return done(); }
    if(a==='sell'){ if((it.seal||it.plus>=3)&&!sure){ sure=1; return render(); } const g=sell(s,sel.i); sel=null; o.sfx('coin'); return done(`Sold for ${g} gold.`,'ok'); }
    if(a==='forge'){ const r=forge(s,it,o.rnd); if(!r) return; o.sfx(r.ok?'forge':'fail'); return done(r.ok?`Forged! Now +${r.plus}.`:r.was?`The forge failed. The piece fell from +${r.was} to +0.`:'The forge failed. The stone is gone.',r.ok?'ok':'bad'); } });
  const api={ get isOpen(){ return isOpen; }, open(){ if(isOpen) return; isOpen=true; sel=null; msg=null; sure=0; render(); root.hidden=false; root.querySelector('[data-a=close]').focus({preventScroll:true}); o.onOpen&&o.onOpen(); }, close(){ if(!isOpen) return; isOpen=false; root.hidden=true; o.onClose&&o.onClose(); }, render };
  return api; }
