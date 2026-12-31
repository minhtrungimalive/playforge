// The shell around the games: game list, title screen, pause, result, saving. Rules live in games/, looks in theme.js and art.js.
import { Runner,Juice,sound,store,noInput,H } from './core.js';
import { applyTheme,makeTheme } from './theme.js';
import { ICON,screen,plate,chip,stars,score,meter,gameCard,thumb,hud,wipe,el } from './ui.js';
import platformer from './games/platformer.js'; import match3 from './games/match3.js'; import survivor from './games/survivor.js';
const GAMES=[platformer,match3,survivor]; // in a real game keep one import; the game list hides itself when there is only one game
const SHELL=makeTheme({ name:'Shell', sentence:'A quiet dark shelf that lets each game bring its own colour.', sky:['#12161f','#1d2433'], ink:'#ffffff', panel:'#161b28', accent:'#ffd45c' });
const $=i=>document.getElementById(i), sheet=$('sheet'); let game, level=0;
const R=new Runner($('c'),{ onEnd:end, onHud:rows=>hud($('hud'),rows) });
$('mute').innerHTML=ICON.sound; $('pause').innerHTML=ICON.pause; [...$('pad').children].forEach((b,i)=>b.innerHTML=[ICON.left,ICON.right,ICON.up][i]);

const blip=(f=660,to=f)=>{ const q=sound.quiet; sound.quiet=false; sound.unlock(); sound.tone(f,.07,{to,vol:.1}); sound.quiet=q; };
const show=o=>{ $('hud').hidden=$('bar').hidden=$('pad').hidden=true; return screen(sheet,{...o,onPress:()=>blip(540,760)}); };
const look=t=>{ applyTheme(t); Juice.font=t.font; };
const others=()=>GAMES.length>1?[['All games',()=>wipe($('wipe'),menu),'alt','grid']]:[];

function menu(){ R.paused=true; R.game=null; sound.music(null); look(SHELL); document.title='Three sample games'; const g=$('c').getContext('2d'); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,1e5,1e5);
  if(GAMES.length===1) return title(GAMES[0]); const list=el('div','games'); for(const G of GAMES){ const b=gameCard(G,store.get('best.'+G.id,0),c=>thumb(c,G)); b.onclick=()=>{ blip(540,760); wipe($('wipe'),()=>title(G)); }; list.append(b); }
  show({ style:'wide', tag:`${GAMES.length} games`, title:'Choose a game', parts:[list] }); list.querySelector('button').focus({preventScroll:true}); }
// Title: the game plays itself behind the name, which shows what it is faster than any text
function title(g){ game=g; level=0; look(g.theme); document.title=g.name; sound.quiet=true; R.start(g,5,0,true); R.paused=false; const b=store.get('best.'+g.id,0);
  show({ style:'title', tag:g.kind, title:g.name, logo:true, parts:[plate(g.help),b?chip('trophy',`Best ${b}`):null], buttons:[['Play',()=>wipe($('wipe'),play),'go','play'],...others()] }); }
function play(){ sound.quiet=false; R.start(game,Date.now()&0xffffff,level); resume(); sound.music(game.song); }
function resume(){ sheet.hidden=true; $('hud').hidden=$('bar').hidden=false; $('pad').hidden=game.pad!=='buttons'; R.paused=false; }
function pause(){ if(R.paused||R.attract||!game||R.S.over) return; R.paused=true; show({ tag:game.levels>1?`Level ${level+1}`:game.kind, title:'Paused', buttons:[['Resume',resume,'go','play'],['Start over',play,'alt','again'],...others()] }); }
function end(S){ R.paused=true; sound.music(null); const k='best.'+game.id, old=store.get(k,0), rec=S.score>old, win=S.over==='win'; if(rec) store.set(k,S.score);
  const more=win&&level+1<game.levels, n=win?Math.max(1,Math.min(3,game.stars?.(S)??3)):0, p=!win&&game.progress?Math.max(0,Math.min(1,game.progress(S))):null;
  show({ tag:game.levels>1?`Level ${level+1}`:game.kind, title:win?(more?'Level clear!':'You won!'):(p>.8?'So close!':'Try again'),
    parts:[win?stars(n):null, score(S.score,'points',()=>blip(880+Math.random()*120)), rec&&old?el('div','ribbon','New record'):chip('trophy',`Best ${Math.max(old,S.score)}`), p!=null?meter(p,`${Math.round(p*100)}% of the way there`):null],
    buttons:[more?['Next level',()=>wipe($('wipe'),()=>{ level++; play(); }),'go','next']:['Play again',()=>{ if(win) level=0; play(); },'go','again'],...others()] });
  if(win) for(let i=0;i<n;i++) setTimeout(()=>blip(660*2**(i*4/12),990*2**(i*4/12)),350+i*220); }

$('pause').onclick=pause; $('mute').onclick=e=>{ sound.mute(!sound.muted); e.currentTarget.setAttribute('aria-pressed',sound.muted); store.set('muted',sound.muted); }; if(store.get('muted',false)) $('mute').click();
for(const b of $('pad').children){ const k=b.dataset.k, up=()=>{ R.pads.delete(k); b.classList.remove('on'); }; b.onpointerdown=e=>{ e.preventDefault(); b.setPointerCapture(e.pointerId); R.pads.add(k); b.classList.add('on'); if(k==='jump') R.in.jumpHit=true; }; b.onpointerup=b.onpointercancel=b.onlostpointercapture=up; }
addEventListener('keydown',e=>{ if(e.code==='Escape'||e.code==='KeyP') R.paused?0:pause(); }); document.addEventListener('visibilitychange',()=>{ document.body.classList.toggle('away',document.hidden); if(document.hidden){ if(R.attract) R.paused=true; else pause(); } else if(R.attract) R.paused=false; });
// Test hook: start a round, advance n steps with the bot, draw it for a screenshot
window.__game={ R, GAMES, sound, title, menu, end, demo(id,n,seed=1,level=0,script){ game=GAMES.find(g=>g.id===id); look(game.theme); R.start(game,seed,level); sheet.hidden=true; $('hud').hidden=$('bar').hidden=false; $('pad').hidden=game.pad!=='buttons'; for(let i=0;i<n&&!R.S.over;i++){ R.tick({...noInput(),...(script?script[i]:game.bot?.(R.S))}); R.juice.step(H); R.t+=H; } R.paused=true; R.juice.stop=0; R.draw(); return {t:n*H,over:R.S.over,score:R.S.score}; } };
const id=new URLSearchParams(location.search).get('game'), g=GAMES.find(g=>g.id===id); g?title(g):menu();
