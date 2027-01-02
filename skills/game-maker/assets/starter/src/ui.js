// UI KIT. Screens are built from a few parts so every game gets a designed title, pause and result screen, not a text box.
// Styles live in index.html and take their colours from the theme. Nothing here knows about a particular game.
import { Juice } from './core.js';
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICON={
  heart:svg('<path d="M12 21s-8-5.3-8-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8 3.2C20 15.7 12 21 12 21z"/>'),
  star:svg('<path d="M12 2.2l2.9 6.2 6.8.8-5 4.7 1.3 6.700L12 17.300l-6 3.3 1.3-6.7-5-4.7 6.8-.8z"/>'),
  spark:svg('<path d="M12 2l2.2 7.800L22 12l-7.8 2.200L12 22l-2.2-7.800L2 12l7.8-2.200z"/>'),
  clock:svg('<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 5v4.600l3.4 2-1 1.700L11 12.700V7z"/>'),
  moves:svg('<path d="M7 4l-5 5 5 5V10h7V8H7zm10 6v4h-7v2h7v4l5-5z"/>'),
  trophy:svg('<path d="M6 3h12v2h3v3a4 4 0 0 1-4 4h-.400A5 5 0 0 1 13 14.900V18h3v3H8v-3h3v-3.100A5 5 0 0 1 7.4 12H7a4 4 0 0 1-4-4V5h3zm0 4H5v1a2 2 0 0 0 1 1.700zm12 0v2.700A2 2 0 0 0 19 8V7z"/>'),
  play:svg('<path d="M7 4.500v15a1 1 0 0 0 1.5.900l12.5-7.500a1 1 0 0 0 0-1.800L8.5 3.600A1 1 0 0 0 7 4.500z"/>'),
  again:svg('<path d="M12 5V1.500L6.5 6 12 10.500V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/>'),
  grid:svg('<path d="M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z"/>'),
  next:svg('<path d="M4 11h11.200l-4.6-4.600L12 5l7 7-7 7-1.4-1.4 4.6-4.600H4z"/>'),
  pause:svg('<path d="M6 4h4.500v16H6zm7.5 0H18v16h-4.500z"/>'),
  sound:svg('<path class="on" d="M3 9v6h4l5 4.500v-15L7 9zm11.5-1.800v9.600a5 5 0 0 0 0-9.600zm0-4.100v2.100a8 8 0 0 1 0 13.600v2.100a10 10 0 0 0 0-17.800z"/><path class="off" d="M3 9v6h4l5 4.500v-15L7 9zm18.5.4L20.1 8 17.5 10.6 14.9 8l-1.4 1.4 2.6 2.6-2.6 2.6 1.4 1.4 2.6-2.6 2.6 2.6 1.4-1.4-2.6-2.600z"/>'),
  left:svg('<path d="M15.5 4.500L7 12l8.5 7.500z"/>'), right:svg('<path d="M8.5 4.500L17 12l-8.5 7.500z"/>'), up:svg('<path d="M4.5 15.500L12 7l7.5 8.500z"/>'),
};
export const el=(tag,cls,html)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; };
const txt=(tag,cls,s)=>{ const e=el(tag,cls); e.textContent=s; return e; };

// Builds one screen. parts: nodes or strings (strings become paragraphs); buttons: [label, action, 'go'|'alt', icon]
export function screen(root,{style='card',tag,title,logo=false,parts=[],buttons=[],onPress}){
  const box=el('div','box '+(style==='title'?'':style)); let i=0; const add=n=>{ n.style.setProperty('--i',i++); box.append(n); return n; };
  if(tag) add(txt('div','tag',tag)); if(title){ const h=add(txt('h1',logo?'logo':'',title)); h.id='sheet-title'; root.setAttribute('aria-labelledby','sheet-title'); }
  for(const p of parts) if(p) add(typeof p==='string'?txt('p','',p):p);
  buttons.forEach(([label,fn,kind='go',icon],n)=>{ const b=add(el('button',kind+(kind==='go'&&style==='title'?' pulse':''),(icon?ICON[icon]:'')+'<span></span>')); b.lastChild.textContent=label; b.onclick=()=>{ onPress?.(); fn(); }; if(n>0&&kind==='go') b.className='alt'; });
  root.className=style==='title'?'':'dim'; root.replaceChildren(box); root.hidden=false; box.querySelector('button')?.focus({preventScroll:true}); return box; }

export const plate=s=>txt('p','plate',s);
export const chip=(icon,s)=>{ const c=el('div','chip',icon?ICON[icon]:''); c.append(document.createTextNode(s)); return c; };
export function stars(n){ const e=el('div','stars'); e.setAttribute('role','img'); e.setAttribute('aria-label',`${n} of 3 stars`); for(let i=0;i<3;i++){ e.insertAdjacentHTML('beforeend',ICON.star); if(i<n){ e.lastChild.classList.add('on'); e.lastChild.style.setProperty('--n',i); } } return e; }
export function score(value,label='points',onTick){ const e=el('div','score'), n=document.createTextNode('0'); e.append(n,txt('small','',label)); const calm=matchMedia('(prefers-reduced-motion: reduce)').matches, t0=performance.now(), D=calm?0:900; let last=-1;
  const f=t=>{ const k=D?Math.min(1,(t-t0-250)/D):1, v=Math.round(value*(k<0?0:1-(1-k)**3)); if(v!==last){ n.nodeValue=v; if(k>0&&k<1&&(last/value*12|0)!==(v/value*12|0)) onTick?.(k); last=v; } if(k<1&&e.isConnected!==false) requestAnimationFrame(f); }; requestAnimationFrame(f); n.nodeValue=D?0:value; return e; }
export const meter=(v,label)=>{ const w=el('div'); w.style.cssText='display:grid;gap:6px;justify-items:center'; const m=el('div','meter','<i></i>'); m.style.setProperty('--v',Math.round(v*100)+'%'); w.append(m,txt('p','',label)); return w; };

// The game list: each entry shows the game itself, played a few seconds by its bot
export function gameCard(game,best,thumbFn){ const b=el('button','pick'), c=el('canvas'); c.width=416; c.height=312; b.append(c,txt('b','',game.name),txt('small','',best?`${game.kind} · best ${best}`:game.kind)); b.setAttribute('aria-label',`${game.name}, ${game.kind}`); requestAnimationFrame(()=>thumbFn(c)); return b; }
export function thumb(c,game,steps=260){ try{ const S=game.create(3,0), I=()=>({x:0,y:0,jump:false,jumpHit:false,tap:null,swipe:null}); for(let i=0;i<steps&&!S.over;i++) game.step(S,{...I(),...(game.bot?.(S)||{})},1/60);
    const g=c.getContext('2d'), k=Math.max(c.width/game.W,c.height/game.H), ox=(c.width-game.W*k)/2, oy=(c.height-game.H*k)/2*(game.H>game.W?1.5:1), v={k,ox,oy,x0:-ox/k,y0:-oy/k,x1:(c.width-ox)/k,y1:(c.height-oy)/k}; g.setTransform(k,0,0,k,ox,oy); game.draw(g,S,v,steps/60,new Juice()); }catch(e){ console.warn('thumbnail failed',e); } }

// The bar at the top during play. rows: [row1,row2]; a row is text or a list of text | {hearts,max} | {icon,text}
export function hud(root,rows){ const sig=JSON.stringify(rows); if(root._sig===sig) return; const old=root._vals||[]; root._sig=sig; root._vals=[]; root.replaceChildren(); let n=0;
  for(const row of rows){ if(row==null||row==='') continue; const r=el('div','row'); for(const it of [].concat(row)){ if(it==null||it==='') continue; let c, val;
      if(typeof it==='object'&&'hearts' in it){ c=el('div','chip hearts'); for(let i=0;i<it.max;i++){ c.insertAdjacentHTML('beforeend',ICON.heart); if(i>=it.hearts) c.lastChild.classList.add('off'); } c.setAttribute('role','img'); c.setAttribute('aria-label',`${Math.max(0,it.hearts)} of ${it.max} lives`); val=it.hearts; }
      else { const o=typeof it==='object'?it:{text:it}; c=chip(o.icon,String(o.text)); val=o.text; }
      if(old[n]!==undefined&&old[n]!==val&&!it.quiet) c.classList.add('bump'); root._vals[n++]=val; r.append(c); } root.append(r); } }

// Covers the screen for a moment while the scene behind changes
export function wipe(node,change){ const calm=matchMedia('(prefers-reduced-motion: reduce)').matches; if(calm||!node.animate||document.hidden){ change(); return; }
  node.style.pointerEvents='auto'; const a=node.animate([{opacity:0},{opacity:1}],{duration:170,easing:'ease-in',fill:'forwards'}); a.onfinish=()=>{ change(); const b=node.animate([{opacity:1},{opacity:0}],{duration:260,easing:'ease-out',fill:'forwards'}); b.onfinish=()=>{ node.style.pointerEvents='none'; }; }; }
