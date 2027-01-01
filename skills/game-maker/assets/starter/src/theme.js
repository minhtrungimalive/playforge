// ART DIRECTION. One theme per game decides every colour, the type and the shapes, for the play area AND the menus.
// Write the theme before drawing anything, then take every colour from it. A colour typed straight into draw() is a bug.
//
//   theme: makeTheme({
//     name:'Firefly dusk',
//     sentence:'A paper-cut forest at dusk, lit only by the firefly and the lamp of home.',  // the whole direction in one line
//     sky:['#0d1436','#2b3d74','#e0907c'],   // background, top to bottom
//     scene:['#3b4a82','#232f5e','#3a2f4a'], // scenery: the large quiet areas, close in value to the sky
//     trim:['#3fae7a'],                      // small accents on scenery (grass edge, flowers); not checked for contrast
//     play:['#ffd866','#ff6b5e','#8fe3a0'],  // things the player reads in one glance: hero, danger, reward
//     ink:'#fff6dc', panel:'#141a3c', accent:'#ffd866', bad:'#ff6b5e', good:'#8fe3a0',
//     outline:'#0a0e24', light:'#ffe9a0',    // line colour and the colour of light
//     font:FONTS.round, radius:18, shape:'round' })
const hex=c=>{ c=c.replace('#',''); if(c.length===3) c=[...c].map(x=>x+x).join(''); return [0,2,4].map(i=>parseInt(c.slice(i,i+2),16)); };
const toHex=a=>'#'+a.map(v=>Math.round(Math.min(255,Math.max(0,v))).toString(16).padStart(2,'0')).join('');
export const mix=(a,b,k)=>{ const A=hex(a),B=hex(b); return toHex(A.map((v,i)=>v+(B[i]-v)*k)); };
export const shade=(c,k)=>k<0?mix(c,'#000000',-k):mix(c,'#ffffff',k);          // k from -1 (black) to 1 (white)
export const rgba=(c,a)=>{ const [r,g,b]=hex(c); return `rgba(${r},${g},${b},${a})`; };
export const lum=c=>{ const [r,g,b]=hex(c).map(v=>{ v/=255; return v<=.03928?v/12.92:((v+.055)/1.055)**2.4; }); return .2126*r+.7152*g+.0722*b; };
export const contrast=(a,b)=>{ const x=lum(a),y=lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
const sat=c=>{ const [r,g,b]=hex(c), M=Math.max(r,g,b), m=Math.min(r,g,b); return M?(M-m)/M:0; };

// System font stacks: no files, no licences, works offline. For a signature typeface, embed one OFL font as base64 and credit it.
export const FONTS={
  round:'ui-rounded,"SF Pro Rounded","Hiragino Maru Gothic ProN","Nunito","Baloo 2",Quicksand,"Segoe UI",system-ui,sans-serif',
  clean:'"Avenir Next","Segoe UI Variable Display","Segoe UI",Inter,Roboto,system-ui,sans-serif',
  serif:'"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif',
  mono:'ui-monospace,"SF Mono","Cascadia Mono","Roboto Mono",Menlo,Consolas,monospace',
  slab:'Rockwell,"Roboto Slab","DejaVu Serif",Georgia,serif',
};

export function makeTheme(t){
  const sky=t.sky||['#141a2e','#232b45'], panel=t.panel||shade(sky[0],-.35), ink=t.ink||'#ffffff', accent=t.accent||(t.play?.[0])||'#ffd45c';
  return { name:'Untitled', sentence:'', scene:[], trim:[], play:[accent], bad:'#ff6b5e', good:'#7fe0a0', outline:shade(sky[0],-.6), light:'#fff1c0', font:FONTS.round, radius:16, shape:'round',
    ...t, sky, panel, ink, accent, dim:t.dim||mix(ink,panel,.32), onAccent:t.onAccent||(contrast(accent,'#000000')>contrast(accent,'#ffffff')?shade(accent,-.82):'#ffffff') };
}

// Machine check of the direction. Run it from playtest.mjs; it needs no browser.
export function checkTheme(t){
  const out=[], ok=(c,m)=>out.push({ok:!!c,msg:m}), r=(a,b)=>contrast(a,b).toFixed(1);
  ok(t.sentence&&t.sentence.length>20,`the direction fits in one sentence: "${t.sentence||''}"`);
  ok(contrast(t.ink,t.panel)>=7,`text on panels: contrast ${r(t.ink,t.panel)} (7 or more)`);
  ok(contrast(t.dim,t.panel)>=4.5,`secondary text on panels: contrast ${r(t.dim,t.panel)} (4.5 or more)`);
  ok(contrast(t.onAccent,t.accent)>=4.5,`text on the main button: contrast ${r(t.onAccent,t.accent)} (4.5 or more)`);
  const back=[...t.sky,...t.scene]; let worst=99,pair='';
  for(const p of t.play) for(const b of back){ const c=contrast(p,b); if(c<worst){ worst=c; pair=`${p} on ${b}`; } }
  ok(worst>=2.2,`playable things stand out from every background colour: weakest is ${pair}, contrast ${worst.toFixed(1)} (2.2 or more)`);
  const all=new Set([...back,...t.trim,...t.play,t.ink,t.panel,t.accent,t.bad,t.good,t.outline,t.light].map(c=>c.toLowerCase()));
  ok(all.size<=20,`${all.size} colours in the palette (20 at most; tints made with shade() and mix() are free)`);
  if(t.scene.length){ const a=t.scene.reduce((s,c)=>s+sat(c),0)/t.scene.length, b=Math.max(...t.play.map(sat)); ok(b>a,`the strongest playable colour is more saturated (${b.toFixed(2)}) than the average scenery (${a.toFixed(2)})`); }
  return out;
}

// Hands the theme to the menus and buttons (CSS variables) and to floating text.
export function applyTheme(t,root=document.documentElement){
  const s=root.style, set=(k,v)=>s.setProperty('--'+k,v);
  set('bg',t.sky[0]); set('bg2',t.sky[t.sky.length-1]); set('ink',t.ink); set('dim',t.dim); set('panel',t.panel); set('panel2',shade(t.panel,.09)); set('line',rgba(t.ink,.14));
  set('accent',t.accent); set('accent-lo',shade(t.accent,-.34)); set('accent-hi',shade(t.accent,.3)); set('on-accent',t.onAccent); set('bad',t.bad); set('good',t.good); set('light',t.light);
  set('scrim',rgba(shade(t.sky[0],-.55),.72)); set('font',t.font); set('radius',t.radius+'px'); set('tilt',t.shape==='sharp'?'0deg':'-2deg');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',t.sky[0]);
}
