// LOOT. Everything about things that drop: what can drop, how often, what an item is worth, the chest and the forge.
// Pure: no drawing, no storage, no Math.random. Every chance in the game is a number in the tables below, so tuning the
// drop rates means editing this block and running `node playtest.mjs`, which measures them over 400 000 kills.
// A worked example for references/depth.md: rename the slots, the stats and the tables for your own game.

// ---- THE DROP TABLE. Each line is rolled on its own for every kill (so one raider can drop gold and a staff).
//   gold:[chance,min,max]   hp/mp: potion chance   elixir: forge stone chance   gear: equipment chance
//   seal: of the equipment that drops, the share that carries the 1st / 2nd / 3rd seal (the rare tiers)
export const DROP={
  raider:{ gold:[.65, 8,14], hp:.12, mp:.10, elixir:.06, gear:.09, seal:[.040,.008,.002] },
  brute: { gold:[1.0,30,50], hp:.35, mp:.30, elixir:.20, gear:.35, seal:[.100,.025,.006] },
  boss:  { gold:[1.0,120,200], hp:.80, mp:.80, elixir:.80, gear:.90, seal:[.220,.070,.020] } };   // the open desert: plain monsters use raider, elites use brute, the king rolls boss four times
export const SLOT_W={staff:16,head:18,body:18,hands:18,feet:18,ring:12};   // which piece, by weight
export const ELIX_W={w:30,a:50,r:20};                                      // weapon / armour / ring stone
export const OPT_N=[.55,.30,.15];                                          // a plain piece has 0 / 1 / 2 bonus lines; a sealed one always 2
export const PLUS=[.80,.70,.60,.45,.35,.25,.18,.12,.12,.12];               // forge: chance to go from +n to +n+1. A failure sends the piece back to +0.
export const GOLD_TIER=.30, POT_PRICE=25, BAG=32, MAXDEG=5, MAXTIER=10;
// the degree of what drops follows the trip level: mostly the degree of that level, sometimes one lower, rarely one higher
export const DEG_LOW=.25, DEG_HIGH=.08, degOf=tier=>Math.min(MAXDEG,1+Math.floor(tier/2));

export const SLOTS=['staff','head','body','hands','feet','ring'];
export const SLOT_NAME={staff:'Staff',head:'Hood',body:'Robe',hands:'Gloves',feet:'Shoes',ring:'Ring'};
export const NAMES={ staff:['Oak staff','Brass staff','Amber staff','Sapphire staff','Star-iron staff'], head:['Rough cloth cap',"Traveller's hood",'Embroidered silk hood','Magister hood','Starwoven hood'], body:['Rough cloth tunic',"Traveller's cloak",'Embroidered silk robe','Magister robe','Starwoven robe'],
  hands:['Cloth gloves','Goatskin gloves','Silk gloves','Magister gloves','Starwoven gloves'], feet:['Grass sandals','Goatskin shoes','Silk slippers','Magister slippers','Starwoven slippers'], ring:['Copper ring','Silver ring','Amber ring','Sapphire ring','Star-iron ring'] };
export const SEAL=[null,{name:'Seal of Sand',mul:1.3,col:'#f0c866'},{name:'Seal of Fire',mul:1.6,col:'#ff8a4a'},{name:'Seal of Sky',mul:2.0,col:'#7fe6ff'}];
export const STAT={atk:['Spell power','%'],def:['Defence',''],hp:['Health',''],regen:['Mana regen','%'],speed:['Speed','%'],luck:['Luck','%']};
export const ELIX_NAME={w:'Weapon stone',a:'Armour stone',r:'Jewel stone'}, elixFor=slot=>slot==='staff'?'w':slot==='ring'?'r':'a';
const BASE={ staff:d=>({atk:10+8*(d-1)}), head:d=>({def:4+3*(d-1)}), body:d=>({def:7+5*(d-1),hp:10*d}), hands:d=>({def:3+2*(d-1)}), feet:d=>({def:3+2*(d-1),speed:d}), ring:d=>({regen:8*d}) };
const OPT={ atk:d=>[2*d,4*d], hp:d=>[4*d,8*d], def:d=>[d,2*d], regen:d=>[2*d,4*d], luck:d=>[2+d,5+d] };
const OPT_FOR={ staff:['atk','luck','regen'], head:['hp','def','luck'], body:['hp','def','luck'], hands:['hp','def','luck'], feet:['hp','def','luck'], ring:['regen','atk','luck','hp'] };

const pick=(w,r)=>{ let t=0; for(const k in w) t+=w[k]; let x=r()*t; for(const k in w){ x-=w[k]; if(x<0) return k; } return Object.keys(w)[0]; };
export function makeGear(slot,deg,seal,rnd,nOpt){ const it={slot,deg,seal,plus:0,opts:[]}, pool=OPT_FOR[slot].slice(); if(nOpt==null){ const x=rnd(); nOpt=seal?2:x<OPT_N[0]?0:x<OPT_N[0]+OPT_N[1]?1:2; }
  for(let i=0;i<nOpt&&pool.length;i++){ const k=pool.splice(Math.floor(rnd()*pool.length),1)[0], [a,b]=OPT[k](deg); it.opts.push({k,v:Math.round(a+rnd()*(b-a))}); } return it; }
// what one kill leaves on the sand
export function roll(kind,tier,luck,rnd){ const T=DROP[kind], L=1+luck/100, out=[];
  if(rnd()<T.gold[0]) out.push({k:'gold',n:Math.round((T.gold[1]+rnd()*(T.gold[2]-T.gold[1]))*(1+tier*GOLD_TIER))});
  if(rnd()<T.hp) out.push({k:'hp'}); if(rnd()<T.mp) out.push({k:'mp'});
  if(rnd()<T.elixir*L) out.push({k:'elix',e:pick(ELIX_W,rnd)});
  if(rnd()<T.gear*L){ const base=degOf(tier), x=rnd(), deg=x<DEG_LOW&&base>1?base-1:x>1-DEG_HIGH&&base<MAXDEG?base+1:base, s=rnd()/L, seal=s<T.seal[2]?3:s<T.seal[2]+T.seal[1]?2:s<T.seal[2]+T.seal[1]+T.seal[0]?1:0;
    out.push({k:'gear',item:makeGear(pick(SLOT_W,rnd),deg,seal,rnd)}); }
  return out; }

// ---- what an item is
export const itemName=it=>NAMES[it.slot][it.deg-1]+(it.plus?' +'+it.plus:'');
export const rarity=it=>it.seal?SEAL[it.seal].col:it.opts.length?'#8cc4ff':'#fff3dc';
export function itemStats(it){ const b=BASE[it.slot](it.deg), k=(it.seal?SEAL[it.seal].mul:1)*(1+.06*it.plus), o={}; for(const n in b) o[n]=n==='speed'?b[n]:Math.round(b[n]*k); return o; }
export function stats(equip){ const s={atk:0,def:0,hp:0,regen:0,speed:0,luck:0}; for(const slot of SLOTS){ const it=equip[slot]; if(!it) continue; const b=itemStats(it); for(const n in b) s[n]+=b[n]; for(const o of it.opts) s[o.k]+=o.v; } return s; }
export const price=it=>Math.round(12*it.deg*it.deg*[1,6,20,60][it.seal]*(1+.25*it.plus)+it.opts.length*8*it.deg);
export const power=it=>{ const s=itemStats(it); let p=0; for(const n in s) p+=s[n]*(n==='atk'?2:n==='speed'?3:1); for(const o of it.opts) p+=o.v*(o.k==='atk'?2:1); return p; };

// ---- the chest. A save is plain data, so it goes into localStorage as it is.
export function newSave(){ return { v:1, gold:0, tier:0, top:0, n:2, pots:{hp:3,mp:3}, elix:{w:0,a:0,r:0}, bag:Array(BAG).fill(null),
  equip:{ staff:{id:1,slot:'staff',deg:1,seal:0,plus:0,opts:[]}, body:{id:2,slot:'body',deg:1,seal:0,plus:0,opts:[]}, head:null, hands:null, feet:null, ring:null } }; }
export const freeSlots=s=>s.bag.filter(x=>!x).length;
export function addGear(s,it){ const i=s.bag.indexOf(null); if(i<0) return -1; s.bag[i]=Object.assign({},it,{id:++s.n,opts:it.opts.map(o=>({...o}))}); return i; }
export function equip(s,i){ const it=s.bag[i]; if(!it) return false; s.bag[i]=s.equip[it.slot]||null; s.equip[it.slot]=it; return true; }
export function unequip(s,slot){ const i=s.bag.indexOf(null); if(i<0||!s.equip[slot]) return false; s.bag[i]=s.equip[slot]; s.equip[slot]=null; return true; }
export function sell(s,i){ const it=s.bag[i]; if(!it) return 0; const g=price(it); s.gold+=g; s.bag[i]=null; return g; }
export function buyPot(s,k){ if(s.gold<POT_PRICE) return false; s.gold-=POT_PRICE; s.pots[k]++; return true; }
export const forgeChance=it=>it.plus>=PLUS.length?0:PLUS[it.plus];
export function forge(s,it,rnd){ const e=elixFor(it.slot), c=forgeChance(it); if(!c||s.elix[e]<1) return null; s.elix[e]--; if(rnd()<c){ it.plus++; return {ok:true,plus:it.plus}; } const was=it.plus; it.plus=0; return {ok:false,was}; }
export function sortBag(s){ const a=s.bag.filter(Boolean).sort((x,y)=>SLOTS.indexOf(x.slot)-SLOTS.indexOf(y.slot)||power(y)-power(x)); s.bag=[...a,...Array(BAG-a.length).fill(null)]; }
