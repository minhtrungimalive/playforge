// 2D ART KIT. Depth, light and material for canvas games, with no image files.
// Order of a frame, back to front:
//   sky -> stars -> ridge layers with haze between them -> tiles -> things with shadows -> lights -> particles -> front layer -> vignette
// Everything here only draws; nothing changes game state. All of it is optional: use what the art direction asks for.
import { mix,shade,rgba } from './theme.js';
const TAU=Math.PI*2;
export const hash=(i,k=0)=>{ const q=Math.sin(i*127.1+k*311.7)*43758.5453; return q-Math.floor(q); };   // steady random number from two integers
export const canvas=(w,h)=>typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):Object.assign(document.createElement('canvas'),{width:w,height:h});
const span=v=>[v.x0-24,v.y0-24,v.x1-v.x0+48,v.y1-v.y0+48];

// ---- Background ----
export function sky(g,v,stops){ const q=g.createLinearGradient(0,v.y0,0,v.y1); stops.forEach((c,i)=>q.addColorStop(Array.isArray(c)?c[0]:i/(stops.length-1),Array.isArray(c)?c[1]:c)); g.fillStyle=q; g.fillRect(...span(v)); }
export function stars(g,v,t,{n=70,color='#ffffff',below=.6,seed=1}={}){ const w=v.x1-v.x0, h=(v.y1-v.y0)*below; g.fillStyle=color;
  for(let i=0;i<n;i++){ const x=v.x0+hash(i,seed)*w, y=v.y0+hash(i,seed+1)**1.6*h, r=.6+hash(i,seed+2)*1.2; g.globalAlpha=(.35+.65*Math.abs(Math.sin(t*(.6+hash(i,seed+3))+i)))*(1-(y-v.y0)/h*.8); g.beginPath(); g.arc(x,y,r,0,TAU); g.fill(); } g.globalAlpha=1; }
export function disc(g,x,y,r,color,halo=2.4){ const q=g.createRadialGradient(x,y,r*.9,x,y,r*halo); q.addColorStop(0,rgba(color,.28)); q.addColorStop(1,rgba(color,0)); g.fillStyle=q; g.beginPath(); g.arc(x,y,r*halo,0,TAU); g.fill(); g.fillStyle=color; g.beginPath(); g.arc(x,y,r,0,TAU); g.fill(); }
export function clouds(g,v,t,{n=5,y=90,color='#ffffff',alpha=.12,speed=6,seed=3}={}){ const w=v.x1-v.x0+300; g.fillStyle=rgba(color,alpha);
  for(let i=0;i<n;i++){ const x=v.x0-150+((hash(i,seed)*w+t*speed*(.5+hash(i,seed+1)))%w), cy=y+hash(i,seed+2)*70, s=.6+hash(i,seed+3)*.9; g.beginPath(); for(const [a,b,r] of [[-34,4,18],[-12,-6,24],[14,-2,22],[36,6,15]]) g.ellipse(x+a*s,cy+b*s,r*s*1.5,r*s*.62,0,0,TAU); g.fill(); } }

// One layer of scenery that scrolls slower than the camera. depth 0 = fixed to the sky, 1 = moves with the world.
// shape: 'hill' | 'pine' | 'roof' | (g,x,base,height,step,i)=>{ path }. Three layers, darker and sharper towards the front, read as distance.
export function ridge(g,v,cam,{depth=.3,color,base,height=100,step=70,shape='hill',seed=1}){ const off=cam*depth; g.fillStyle=color; g.beginPath();
  for(let i=Math.floor((v.x0+off)/step)-2;i<(v.x1+off)/step+2;i++){ const x=i*step-off, h=height*(.5+hash(i,seed)*.7);
    if(typeof shape==='function') shape(g,x,base,h,step,i);
    else if(shape==='pine'){ const w=step*.62; g.moveTo(x-w,base+4); for(let k=0;k<4;k++){ const y=base-h*k/4, ww=w*(1-k/4.6); g.lineTo(x-ww,y); g.lineTo(x-ww*.45,y-h/4*.85); } g.lineTo(x,base-h); for(let k=3;k>=0;k--){ const y=base-h*k/4, ww=w*(1-k/4.6); g.lineTo(x+ww*.45,y-h/4*.85); g.lineTo(x+ww,y); } g.lineTo(x+w,base+4); }
    else if(shape==='roof'){ const w=step*.5, hh=h*.7; g.rect(x-w,base-hh,w*2,hh+4); g.moveTo(x-w-5,base-hh); g.lineTo(x,base-hh-h*.3); g.lineTo(x+w+5,base-hh); }
    else { g.moveTo(x-step*1.1,base+4); g.quadraticCurveTo(x-step*.3,base-h*1.1,x,base-h); g.quadraticCurveTo(x+step*.3,base-h*1.1,x+step*1.1,base+4); } }
  g.fill(); g.fillRect(v.x0-24,base,v.x1-v.x0+48,v.y1-base+24); }
// A band of mist between two layers: the cheapest way to say "far away"
export function haze(g,v,y0,y1,color,a=.5){ const q=g.createLinearGradient(0,y0,0,y1); q.addColorStop(0,rgba(color,0)); q.addColorStop(1,rgba(color,a)); g.fillStyle=q; g.fillRect(v.x0-24,y0,v.x1-v.x0+48,y1-y0); }
// Drifting motes, pollen, fireflies or snow. depth > 1 puts them in front of the world, which adds a near layer for free.
export function motes(g,v,t,{n=24,color='#ffffff',size=2,speed=10,cam=0,depth=1.2,rise=-1,glow=true,seed=7}={}){ const w=v.x1-v.x0+80, h=v.y1-v.y0+80;
  for(let i=0;i<n;i++){ const ph=hash(i,seed)*TAU, x=v.x0-40+(((hash(i,seed+1)*w-cam*depth+Math.sin(t*.5+ph)*18)%w)+w)%w, y=v.y0-40+(((hash(i,seed+2)*h+rise*t*speed*(.4+hash(i,seed+3)))%h)+h)%h, r=size*(.5+hash(i,seed+4)), a=.35+.65*Math.abs(Math.sin(t*(.8+hash(i,seed+5))+ph));
    if(glow){ const q=g.createRadialGradient(x,y,0,x,y,r*5); q.addColorStop(0,rgba(color,a*.35)); q.addColorStop(1,rgba(color,0)); g.fillStyle=q; g.beginPath(); g.arc(x,y,r*5,0,TAU); g.fill(); } g.fillStyle=rgba(color,a); g.beginPath(); g.arc(x,y,r,0,TAU); g.fill(); } }
export function vignette(g,v,color='#000000',a=.55,inner=.5){ const cx=(v.x0+v.x1)/2, cy=(v.y0+v.y1)/2, R=Math.hypot(v.x1-v.x0,v.y1-v.y0)/2, q=g.createRadialGradient(cx,cy,R*inner,cx,cy,R); q.addColorStop(0,rgba(color,0)); q.addColorStop(1,rgba(color,a)); g.fillStyle=q; g.fillRect(...span(v)); }

// ---- Things ----
export function shadow(g,x,y,rx,ry=rx*.32,a=.32){ g.fillStyle=`rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(x,y,rx,ry,0,0,TAU); g.fill(); }
// A shadow thrown away from a light: longer and fainter with distance. Ties a thing to the ground and to the lamp.
export function castShadow(g,x,y,rx,lx,ly,a=.4){ const dx=x-lx, dy=y-ly, d=Math.hypot(dx,dy)||1, k=Math.min(1.6,.5+d/260); g.save(); g.translate(x+dx/d*rx*k*.9,y+dy/d*rx*k*.9); g.rotate(Math.atan2(dy,dx)); g.fillStyle=`rgba(0,0,0,${a*Math.max(.25,1-d/520)})`; g.beginPath(); g.ellipse(0,0,rx*(.8+k),rx*.62,0,0,TAU); g.fill(); g.restore(); }
export function glow(g,x,y,r,color,a=.5){ const q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,rgba(color,a)); q.addColorStop(1,rgba(color,0)); g.fillStyle=q; g.beginPath(); g.arc(x,y,r,0,TAU); g.fill(); }

// Draw a thing once, keep it as a picture, stamp it every frame. With `outline`, it gets an even dark line like a sticker,
// which holds a busy screen together and costs nothing per frame.
const cache=new Map();
export function sprite(key,w,h,draw,{outline=null,line=2.5,scale=3}={}){ let s=cache.get(key); if(s) return s;
  const pad=Math.ceil(line)+2, W=Math.ceil((w+pad*2)*scale), Hh=Math.ceil((h+pad*2)*scale), a=canvas(W,Hh), x=a.getContext('2d'); x.setTransform(scale,0,0,scale,(w/2+pad)*scale,(h/2+pad)*scale); draw(x);
  let img=a; if(outline){ const m=canvas(W,Hh), y=m.getContext('2d'); y.drawImage(a,0,0); y.globalCompositeOperation='source-in'; y.fillStyle=outline; y.fillRect(0,0,W,Hh);
    img=canvas(W,Hh); const z=img.getContext('2d'); for(let i=0;i<16;i++) z.drawImage(m,Math.cos(i*TAU/16)*line*scale,Math.sin(i*TAU/16)*line*scale); z.drawImage(a,0,0); }
  s={img,w:w+pad*2,h:h+pad*2}; cache.set(key,s); return s; }
export function stamp(g,s,x,y,k=1,rot=0,sx=1){ if(rot||sx!==1){ g.save(); g.translate(x,y); g.rotate(rot); g.scale(sx*k,k); g.drawImage(s.img,-s.w/2,-s.h/2,s.w,s.h); g.restore(); } else g.drawImage(s.img,x-s.w*k/2,y-s.h*k/2,s.w*k,s.h*k); }

// ---- Tiles ----
// Turns a grid of solid cells into ground with rounded corners, a cap on top (grass, snow, moss), darker material deeper down and specks.
// Each cell looks at its neighbours, so the level text stays the only source of truth. Tiles are drawn once per kind and stamped.
//   const ground=tileset(32,{ fill:'#4a3b5c', deep:'#2a2238', cap:'#3fae7a', capLight:'#8fe3a0', speck:'#6a5880' });
//   ground(g, (x,y)=>map.at(x,y)==='#', x0,x1, y0,y1);            // cell range to draw
export function tileset(T,{fill,deep=shade(fill,-.4),cap=null,capLight=cap&&shade(cap,.3),speck=shade(fill,.16),rim=shade(fill,.22),radius=9,capH=9,tufts=true,name=fill}={}){
  const one=(mask,d,vr)=>sprite(`tile:${name}:${T}:${mask}:${d}:${vr}`,T,T+16,x=>{ const [U,R,D,L]=[1,2,4,8].map(b=>mask&b), h=T/2, y0=-h, r=radius;
      x.translate(0,0); x.beginPath(); x.roundRect(-h-.4,y0-.4,T+.8,T+.8,[!U&&!L?r:0,!U&&!R?r:0,!D&&!R?r:0,!D&&!L?r:0]); x.save(); x.clip();
      x.fillStyle=mix(fill,deep,Math.min(1,d/3)); x.fillRect(-h-1,y0-1,T+2,T+2);
      if(d<3){ const q=x.createLinearGradient(0,y0,0,y0+T); q.addColorStop(0,rgba(deep,0)); q.addColorStop(1,rgba(deep,.34)); x.fillStyle=q; x.fillRect(-h-1,y0-1,T+2,T+2); }
      for(let i=0;i<5;i++){ const a=hash(i,vr*7+mask), b=hash(i,vr*13+d+1); x.fillStyle=rgba(i%2?speck:deep,d>1?.5:.8); x.beginPath(); x.ellipse(-h+a*T,y0+b*T,1.5+a*2.6,1.2+b*1.6,a*3,0,TAU); x.fill(); }
      if(!L){ x.fillStyle=rgba(rim,.5); x.fillRect(-h,y0,2.2,T); } if(!R){ x.fillStyle=rgba(deep,.55); x.fillRect(h-2.6,y0,2.6,T); } if(!D){ x.fillStyle=rgba(deep,.7); x.fillRect(-h,y0+T-3.4,T,3.4); }
      x.restore();
      if(!U&&cap){ const lx=-h-(L?0:2), rx=h+(R?0:2), n=4; x.fillStyle=cap; x.beginPath(); x.moveTo(lx,y0+2); x.lineTo(lx,y0+capH-2); for(let i=0;i<n;i++){ const a=lx+(rx-lx)*i/n, b=lx+(rx-lx)*(i+1)/n; x.quadraticCurveTo((a+b)/2,y0+capH+3+hash(i,vr+mask)*4,b,y0+capH-2); } x.lineTo(rx,y0+2); x.quadraticCurveTo(rx,y0-2,rx-4,y0-2); x.lineTo(lx+4,y0-2); x.quadraticCurveTo(lx,y0-2,lx,y0+2); x.fill();
        x.fillStyle=capLight; x.beginPath(); x.roundRect(lx+2,y0-2,rx-lx-4,3.4,2); x.fill();
        if(tufts){ x.fillStyle=cap; x.beginPath(); for(let i=0;i<3;i++){ const gx=-h+4+i*11+hash(i,vr)*5, gh=5+hash(i,vr+3)*5; x.moveTo(gx-2.4,y0-1); x.quadraticCurveTo(gx-1,y0-gh*.6,gx+(hash(i,vr+5)-.5)*5,y0-gh); x.quadraticCurveTo(gx+1.4,y0-gh*.5,gx+2.6,y0-1); } x.fill(); } } },{scale:2,line:0});
  return (g,solid,x0,x1,y0,y1)=>{ for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++){ if(!solid(x,y)) continue; const mask=(solid(x,y-1)?1:0)|(solid(x+1,y)?2:0)|(solid(x,y+1)?4:0)|(solid(x-1,y)?8:0); let d=0; while(d<3&&solid(x,y-d-1)) d++; stamp(g,one(mask,d,(x*7+y*13)&3),x*T+T/2,y*T+T/2); } }; }

// ---- Light ----
// Darkness and lamps in two passes: the scene is multiplied by a dark "ambient" colour everywhere except where lights are, then lights add a soft bloom.
// Draw the world at full brightness, then:   L.begin(g,'#56608f'); L.add(x,y,140,theme.light); ... L.end(g);
// Things drawn after end() are not darkened: use that for eyes, sparks and anything that must read in the dark.
export class Lights{
  constructor(res=.5){ this.res=res; this.list=[]; }
  begin(g,ambient='#4a5280'){ const w=Math.ceil(g.canvas.width*this.res), h=Math.ceil(g.canvas.height*this.res); if(!this.c||this.c.width!==w||this.c.height!==h){ this.c=canvas(w,h); this.x=this.c.getContext('2d'); }
    const x=this.x, m=g.getTransform(), s=this.res; x.setTransform(1,0,0,1,0,0); x.globalCompositeOperation='source-over'; x.fillStyle=ambient; x.fillRect(0,0,w,h); x.setTransform(m.a*s,m.b*s,m.c*s,m.d*s,m.e*s,m.f*s); x.globalCompositeOperation='lighter'; this.list.length=0; }
  add(x,y,r,color='#ffffff',k=1){ const c=this.x, q=c.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,rgba(color,k)); q.addColorStop(.45,rgba(color,k*.55)); q.addColorStop(1,rgba(color,0)); c.fillStyle=q; c.beginPath(); c.arc(x,y,r,0,TAU); c.fill(); this.list.push(x,y,r,color,k); }
  end(g,bloom=.22){ g.save(); g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='multiply'; g.drawImage(this.c,0,0,g.canvas.width,g.canvas.height); g.restore();
    if(bloom>0){ g.save(); g.globalCompositeOperation='lighter'; const l=this.list; for(let i=0;i<l.length;i+=5) glow(g,l[i],l[i+1],l[i+2]*.55,l[i+3],bloom*l[i+4]); g.restore(); } }
}
export { mix,shade,rgba };
