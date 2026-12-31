import { Runner,sound,store,noInput,H } from './core.js';
import platformer from './games/platformer.js'; import match3 from './games/match3.js'; import survivor from './games/survivor.js';
const GAMES=[platformer,match3,survivor]; // in a real game keep one import; the menu hides itself when there is only one game
const $=i=>document.getElementById(i), sheet=$('sheet'); let game, level=0;
const R=new Runner($('c'),{ onEnd:end });
function show(title,text,btns){ sheet.replaceChildren(); const h=document.createElement('h1'); h.textContent=title; sheet.append(h); for(const s of [].concat(text)){ const p=document.createElement('p'); p.textContent=s; sheet.append(p); } for(const [n,f,alt] of btns){ const b=document.createElement('button'); b.textContent=n; b.className=alt?'alt':'go'; b.onclick=()=>{ sound.unlock(); f(); }; sheet.append(b); } sheet.hidden=false; $('bar').hidden=$('pad').hidden=true; sheet.querySelector('button')?.focus({preventScroll:true}); }
function menu(){ R.paused=true; sound.music(null); if(GAMES.length===1) return intro(GAMES[0]); show('Choose a game',[],GAMES.map(g=>[`${g.name} · ${g.kind}`,()=>intro(g),true])); }
function intro(g){ game=g; level=0; R.start(g,1,0); R.paused=true; const b=store.get('best.'+g.id,0); show(g.name,[g.help,...(b?[`Best score: ${b}`]:[])],[['Play',play],...(GAMES.length>1?[['Other games',menu,true]]:[])]); }
function play(){ R.start(game,Date.now()&0xffffff,level); resume(); sound.music(game.song); }
function resume(){ sheet.hidden=true; $('bar').hidden=false; $('pad').hidden=game.pad!=='buttons'; R.paused=false; }
function pause(){ if(R.paused||!game||R.S.over) return; R.paused=true; show('Pause',[],[['Resume',resume],['Play again',play,true],...(GAMES.length>1?[['Other games',menu,true]]:[])]); }
function end(S){ R.paused=true; sound.music(null); const k='best.'+game.id, old=store.get(k,0); if(S.score>old) store.set(k,S.score); const more=S.over==='win'&&level+1<game.levels; show(S.over==='win'?'You won!':'So close',[`${S.score} points`,S.score>old?'New record':`Best: ${old}`],[more?['Next level',()=>{ level++; play(); }]:['Play again',()=>{ if(S.over==='win') level=0; play(); }],...(GAMES.length>1?[['Other games',menu,true]]:[])]); }
$('pause').onclick=pause; $('mute').onclick=e=>{ sound.mute(!sound.muted); e.currentTarget.setAttribute('aria-pressed',sound.muted); e.currentTarget.style.opacity=sound.muted?.45:1; store.set('muted',sound.muted); }; if(store.get('muted',false)) $('mute').click();
for(const b of $('pad').children){ const k=b.dataset.k, up=()=>{ R.pads.delete(k); b.classList.remove('on'); }; b.onpointerdown=e=>{ e.preventDefault(); b.setPointerCapture(e.pointerId); R.pads.add(k); b.classList.add('on'); if(k==='jump') R.in.jumpHit=true; }; b.onpointerup=b.onpointercancel=b.onlostpointercapture=up; }
addEventListener('keydown',e=>{ if(e.code==='Escape'||e.code==='KeyP') R.paused?0:pause(); }); document.addEventListener('visibilitychange',()=>{ if(document.hidden) pause(); });
// Test hook: start a round, advance n steps with the bot, draw it for a screenshot
window.__game={ R, GAMES, sound, demo(id,n,seed=1,level=0,script){ game=GAMES.find(g=>g.id===id); R.start(game,seed,level); sheet.hidden=true; $('bar').hidden=false; $('pad').hidden=game.pad!=='buttons'; for(let i=0;i<n&&!R.S.over;i++){ R.tick({...noInput(),...(script?script[i]:game.bot?.(R.S))}); R.juice.step(H); R.t+=H; } R.paused=true; R.juice.stop=0; R.draw(); return {t:n*H,over:R.S.over,score:R.S.score}; } };
const id=new URLSearchParams(location.search).get('game'), g=GAMES.find(g=>g.id===id); g?intro(g):menu();
