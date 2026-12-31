// 1+2. PROCEDURAL NOISE and NORMAL MAP: made in code, tiling seamlessly, no images to load.
import * as THREE from 'three';
export const N = 512;
export function rng(seed){ return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function lattice(p, seed){ const r = rng(seed), g = new Float32Array(p*p); for (let i=0;i<g.length;i++) g[i]=r(); return g; }
function layer(p, seed){ // value noise with period p => the texture repeats with no visible seam
  const g = lattice(p, seed), o = new Float32Array(N*N);
  for (let y=0;y<N;y++) for (let x=0;x<N;x++){
    const u=x/N*p, v=y/N*p, i=u|0, j=v|0, f=u-i, h=v-j, a=f*f*(3-2*f), b=h*h*(3-2*h), i1=(i+1)%p, j1=(j+1)%p;
    o[y*N+x] = (g[j*p+i]*(1-a)+g[j*p+i1]*a)*(1-b) + (g[j1*p+i]*(1-a)+g[j1*p+i1]*a)*b;
  } return o; }
function fbm(p, oct, seed){ const o = new Float32Array(N*N); let amp=.5, sum=0;
  for (let k=0;k<oct;k++){ const l=layer(p<<k, seed+k*17); for (let i=0;i<o.length;i++) o[i]+=l[i]*amp; sum+=amp; amp*=.5; }
  for (let i=0;i<o.length;i++) o[i]/=sum; return o; }
function normalize(a){ let lo=1e9, hi=-1e9; for (const v of a){ lo=Math.min(lo,v); hi=Math.max(hi,v); } return a.map(v => (v-lo)/(hi-lo)); }

const broad = normalize(fbm(4,5,11)), mid = normalize(fbm(16,4,31)), grain = normalize(fbm(128,2,71));
const ridge = fbm(6,4,97).map(v => Math.max(0, 1 - Math.abs(v-.5)*34)); // cracks
export function makeNoiseTextures(aniso){
  const d = new Uint8Array(N*N*4), n = new Uint8Array(N*N*4), H = new Float32Array(N*N);
  for (let i=0;i<N*N;i++){ d.set([broad[i]*255, mid[i]*255, grain[i]*255, ridge[i]*255], i*4); H[i] = mid[i]*2.2 + grain[i]*.9 - ridge[i]*.9; }
  for (let y=0;y<N;y++) for (let x=0;x<N;x++){
    const dx = H[y*N+(x+1)%N]-H[y*N+(x+N-1)%N], dy = H[((y+1)%N)*N+x]-H[((y+N-1)%N)*N+x], l = Math.hypot(dx,dy,1);
    n.set([(-dx/l*.5+.5)*255, (-dy/l*.5+.5)*255, (1/l*.5+.5)*255, 255], (y*N+x)*4);
  }
  return [d,n].map(a => { const t = new THREE.DataTexture(a, N, N); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=aniso; t.needsUpdate=true; return t; });
}
// Asphalt aggregate: 9 mm stones. R = brightness of each stone, G = height; the second texture is the normal.
export const STONE = .9; // one texture tile covers 0.9 m
export function makeStoneTextures(aniso){
  const G=100, r=rng(404), P=new Float32Array(G*G*3), H=new Float32Array(N*N), d=new Uint8Array(N*N*4), n=new Uint8Array(N*N*4);
  for (let i=0;i<P.length;i++) P[i]=r();
  for (let y=0;y<N;y++) for (let x=0;x<N;x++){ const u=x/N*G, v=y/N*G, i=u|0, j=v|0; let f1=9, id=0;
    for (let b=-1;b<2;b++) for (let a=-1;a<2;a++){ const k=(((j+b+G)%G)*G+(i+a+G)%G)*3, dx=i+a+.15+P[k]*.7-u, dy=j+b+.15+P[k+1]*.7-v, q=dx*dx+dy*dy; if (q<f1){ f1=q; id=k; } }
    const s=P[id+2], rad=.38+s*.3, h=Math.sqrt(Math.max(0,1-f1/(rad*rad)))*(.55+.45*s), o=(y*N+x); H[o]=h*1.5; d.set([(h>0?.35+s*.65:.12)*255, h*255, 0, 255], o*4); }
  for (let y=0;y<N;y++) for (let x=0;x<N;x++){ const dx=H[y*N+(x+1)%N]-H[y*N+(x+N-1)%N], dy=H[((y+1)%N)*N+x]-H[((y+N-1)%N)*N+x], l=Math.hypot(dx,dy,1); n.set([(-dx/l*.5+.5)*255,(-dy/l*.5+.5)*255,(1/l*.5+.5)*255,255],(y*N+x)*4); }
  return [d,n].map(a => { const t=new THREE.DataTexture(a,N,N); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=aniso; t.needsUpdate=true; return t; });
}
// Water level: natural dips + wheel ruts + the gutter. SAME formula as waterLevel() in road.js.
export const PUDDLE = { scale: 61, lo: .60, hi: .66 };
export function puddleAt(x, z){
  const w = v => ((v % 1) + 1) % 1, u = w(x/PUDDLE.scale)*N - .5, v = w(z/PUDDLE.scale)*N - .5;
  const i=Math.floor(u), j=Math.floor(v), f=u-i, h=v-j, g=(a,b)=>broad[((b+N)%N)*N+(a+N)%N];
  const s=(g(i,j)*(1-f)+g(i+1,j)*f)*(1-h)+(g(i,j+1)*(1-f)+g(i+1,j+1)*f)*h, ax=Math.abs(x), lane=Math.abs(ax%3.5-1.75);
  const lvl=s+.05*Math.exp(-(((lane-.8)/.32)**2))+.12*Math.min(1,Math.max(0,(ax-5.9)/1.1)), t=Math.min(1,Math.max(0,(lvl-PUDDLE.lo)/(PUDDLE.hi-PUDDLE.lo)));
  return t*t*(3-2*t);
}
