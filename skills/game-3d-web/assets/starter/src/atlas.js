// One image holds every sign, shop front and window. Drawn on canvas, so changing the text changes the street.
import * as THREE from 'three';
import { rng } from './noise.js';
const W=2048,H=1024;
export const SIGNS=['NOODLES','COFFEE','LAUNDRY','BAKERY','PHARMACY','GROCERY','REPAIRS','MILK TEA','RICE BAR','BARBER','ELECTRIC','OPTICIAN','SOUP BAR','STATIONERY','GRILL','FLOWERS'];
const VERT=['PHO','CAFE','SPA','GYM','KARAOKE','NAIL','PHOTO','HOTEL'];
const BG=['#b3261e','#5b3a21','#0f5fa8','#e2a11b','#12804a','#c4431a','#23272e','#8a2f6b'], FG=['#fff4d6','#ffe7b0','#ffffff','#3a1206','#ffffff','#fff2c4','#ffd23c','#ffe3f3'];
const T=(x,y,w,h)=>[x/W,1-(y+h)/H,w/W,h/H];
export const tiles={ sign:SIGNS.map((_,i)=>T(i%4*512,(i>>2)*128,512,128)), vert:VERT.map((_,i)=>T(i*128,512,128,512)), shop:[0,1,2,3].map(i=>T(1024+i*256,512,256,256)), win:[0,1,2,3].map(i=>T(1024+i*256,768,256,256)) };
export function makeAtlas(){ const c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'), r=rng(77), R=(...a)=>x.fillRect(...a); x.textAlign='center'; x.textBaseline='middle';
  const font=(s,w)=>`${w||800} ${s}px "Be Vietnam Pro",Roboto,"Segoe UI",Arial,sans-serif`;
  SIGNS.forEach((t,i)=>{ const X=i%4*512,Y=(i>>2)*128,k=i%8; x.fillStyle=BG[k]; R(X,Y,512,128); x.fillStyle='#0003'; R(X,Y+104,512,24); x.strokeStyle=FG[k]; x.lineWidth=4; x.strokeRect(X+9,Y+9,494,110); let s=74; x.font=font(s); while(x.measureText(t).width>440) x.font=font(s-=4); x.fillStyle=FG[k]; x.fillText(t,X+256,Y+56); x.font=font(17,600); x.fillText(`${12+i*17} Drizzle Street`,X+256,Y+104); });
  VERT.forEach((t,i)=>{ const X=i*128,k=(i*3+2)%8; x.fillStyle=BG[k]; R(X,512,128,512); x.strokeStyle=FG[k]; x.lineWidth=5; x.strokeRect(X+7,519,114,498); x.fillStyle=FG[k]; const n=t.length,s=Math.min(92,440/n); x.font=font(s); [...t].forEach((ch,j)=>x.fillText(ch,X+64,512+256+(j-(n-1)/2)*s*1.04)); });
  for(let i=0;i<4;i++){ const X=1024+i*256,Y=512, warm=['#3a2413','#1d2b33','#3b2a18','#2b1a22'][i]; let g=x.createLinearGradient(0,Y,0,Y+256); g.addColorStop(0,'#f2cf94'); g.addColorStop(.28,warm); g.addColorStop(1,'#0d0a08'); x.fillStyle=g; R(X,Y,256,256); x.fillStyle='#fff3d2'; R(X+30,Y+12,80,6); R(X+146,Y+12,80,6);
    for(let s=0;s<4;s++){ const y=Y+76+s*38; x.fillStyle='#6b4a2b'; R(X+10,y,236,4); for(let a=X+12;a<X+240;){ const w=6+r()*16,h=12+r()*20; x.fillStyle=`hsl(${r()*360} ${18+r()*38}% ${22+r()*32}%)`; R(a,y-h,w,h); a+=w+1+r()*3; } }
    x.fillStyle='#2a1c12'; R(X+60,Y+206,130,50); x.fillStyle='#8a5a33'; R(X+56,Y+200,138,8); x.fillStyle='#15100d'; x.beginPath(); x.arc(X+120,Y+172,12,0,7); x.fill(); R(X+104,Y+182,32,22); x.fillStyle='#4a4f55'; R(X,Y,6,256); R(X+250,Y,6,256); }
  for(let i=0;i<4;i++){ const X=1024+i*256,Y=768; x.fillStyle=['#cfc7b4','#5d7f73','#7a5236','#b9bdbf'][i]; R(X,Y,256,256); for(let p=0;p<2;p++){ const a=X+16+p*116,g=x.createLinearGradient(0,Y,0,Y+256); g.addColorStop(0,i===2?'#d59b52':'#31424e'); g.addColorStop(1,i===2?'#5a3516':'#0f161b'); x.fillStyle=g; R(a,Y+16,108,224); if(i!==1){ x.fillStyle=['#d9cbb0cc','','#b8583fcc','#8aa3adcc'][i]; const w=30+r()*30; R(p?a+108-w:a,Y+16,w,224); x.fillStyle='#0002'; for(let k=0;k<w;k+=9) R((p?a+108-w:a)+k,Y+16,3,224); } x.fillStyle=['#cfc7b4','#5d7f73','#7a5236','#b9bdbf'][i]; R(a,Y+92,108,7); } }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; }
export function atlasMaterial(map){ const m=new THREE.MeshStandardMaterial({ map, roughness:.5 });
  m.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aTile; attribute vec2 aFx; varying vec2 vFx;').replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=uv*aTile.zw+aTile.xy; vFx=aFx;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFx;').replace('#include <roughnessmap_fragment>','float roughnessFactor=vFx.y;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vFx.x;'); }; return m; }
