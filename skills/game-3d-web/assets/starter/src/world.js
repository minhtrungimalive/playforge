// Street, trees, cars. Almost everything is an InstancedMesh, so the whole street costs only dozens of draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { on } from './fx.js';
import { rng } from './noise.js';
import { HALF } from './road.js';
import { weather,leafMaterial } from './materials.js';
import { atlasMaterial,makeAtlas,tiles } from './atlas.js';
import { recolor,trafficMat } from './models.js';
export const CH=40, COUNT=8;
const V=(...a)=>new THREE.Vector3(...a), pick=(r,a)=>a[r()*a.length|0];
const WALL=[0xe8b04b,0xd9825b,0x7fb0a8,0xc9b18a,0x8fa3c4,0xd8c9a8,0xb96a5a,0xa9b98a], ACC=[0xc43c33,0x1f7a8c,0xe0a030,0x2f7d4f,0xe6e0d0];

export class World {
  constructor(scene,tNoise,tNorm,M){
    this.g=new THREE.Group(); scene.add(this.g); this.chunks=[];
    const box=new THREE.BoxGeometry(1,1,1), wall=weather(new THREE.MeshStandardMaterial({roughness:.92}),tNoise,tNorm), atlas=atlasMaterial(makeAtlas()), person=personGeo(), lod=recolor(M.mopedLod,(r,g,b)=>g>r*1.5&&g>b,0xffffff);
    const trunk=new THREE.CylinderGeometry(.16,.3,1,8), ico=new THREE.IcosahedronGeometry(1,1), card=new THREE.PlaneGeometry(1,1);
    const flat=new THREE.MeshStandardMaterial({color:0x3f9d4a,flatShading:true,roughness:1}), leaf=leafMaterial(), wire=new THREE.LineBasicMaterial({color:0x14161a});
    const inst=(geo,mat,n,cast=true)=>{ const m=new THREE.InstancedMesh(geo,mat,n); m.castShadow=cast; m.receiveShadow=true; return m; };
    for(let i=0;i<COUNT;i++){ const c=new THREE.Group();
      c.b=inst(box,wall,900); c.s=inst(box.clone(),atlas,420,false); c.s.geometry.setAttribute('aTile',new THREE.InstancedBufferAttribute(new Float32Array(1680),4)); c.s.geometry.setAttribute('aFx',new THREE.InstancedBufferAttribute(new Float32Array(840),2)); c.m=inst(lod,trafficMat,12); c.p=inst(person,trafficMat,6); c.t=inst(trunk,wall,40); c.ico=inst(ico,flat,20); c.l=inst(card,leaf,1500);
      c.wire=new THREE.LineSegments(new THREE.BufferGeometry(),wire); c.add(c.b,c.m,c.p,c.s,c.t,c.ico,c.l,c.wire); this.g.add(c); this.chunks.push(c); c.idx=null; }
    this.update(0);
  }
  update(z,behind=1){ const base=Math.floor(-z/CH)-behind; for(let k=base;k<base+COUNT;k++){ const c=this.chunks[((k%COUNT)+COUNT)%COUNT]; if(c.idx!==k) this.fill(c,k); } }
  apply(){ for(const c of this.chunks){ c.ico.visible=!on('noise'); c.l.visible=on('noise'); } }
  fill(c,k){ // every street segment has its own seed => always rebuilt the same way
    c.idx=k; c.position.z=-k*CH; const r=rng(k*7919+13), M=new THREE.Matrix4(), Q=new THREE.Quaternion(), E=new THREE.Euler(), C=new THREE.Color(), n={b:0,s:0,m:0,p:0,t:0,l:0,ico:0};
    const put=(m,x,y,z,sx,sy,sz,col,rx=0,ry=0,rz=0)=>{ const o=c[m]; if(n[m]>=o.instanceMatrix.count) return; o.setMatrixAt(n[m],M.compose(V(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),V(sx,sy,sz))); if(col!==undefined) o.setColorAt(n[m],C.set(col)); n[m]++; };
    const tile=(t,glow,rough,...a)=>{ const i=n.s, g=c.s.geometry.attributes; if(i>=420) return; g.aTile.setXYZW(i,...t); g.aFx.setXY(i,glow,rough); put('s',...a); };
    const pts=[];
    for(const s of [-1,1]){ const X=d=>s*(HALF+d);
      put('b',X(2.1),.07,-CH/2,4.2,.18,CH,0xb9b4aa); put('b',X(.08),.09,-CH/2,.18,.24,CH,0xd8d4c8);
      for(let z=0;z<CH-.1;){ const w=Math.min(CH-z,4+r()*2.4), zc=-(z+w/2), fl=2+(r()*4|0), fh=3.3, H=4+fl*fh, col=pick(r,WALL), f=X(4.2), dp=9, set=r()*.5;
        put('b',X(4.2+set+dp/2),H/2,zc,dp,H,w-.04,col);
        if(r()<.68) tile(pick(r,tiles.shop),1.0,.35,X(4.15+set),1.62,zc,.12,3.05,w*.84); else for(let k=0;k<9;k++) put('b',X(4.15+set),.32+k*.34,zc,.1+(k%2)*.05,.33,w*.82,0x7d858c); // open shop or roller shutter
        if(r()<.75) put('b',X(3.5),3.05,zc,1.9,.08,w*.94,pick(r,ACC),0,0,-s*.2); // awning
        tile(pick(r,tiles.sign),r()<.5?1.1:.12,.45,X(4.02+set),3.78,zc,.16,Math.min(1.05,w*.86/4),Math.min(4.2,w*.86));
        if(r()<.5){ const y=6+r()*2.5; tile(pick(r,tiles.vert),r()<.7?1.2:.15,.4,X(3.5+set),y,zc+w*.36,.72,2.88,.14); put('b',X(3.98+set),y,zc+w*.36,.5,.06,.06,0x33373b); }
        for(let i=0;i<fl;i++){ const y=4.3+i*fh, m=w>5?2:1; for(let j=0;j<m;j++){ const q=zc+(m>1?(j-.5)*w*.46:0), ww=m>1?w*.34:w*.6;
            tile(pick(r,tiles.win),r()<.18?.9:0,.16,X(4.17+set),y+1.45,q,.1,1.9,ww); put('b',X(4.12+set),y+2.5,q,.35,.12,ww+.3,0xd9d2c2); }
          if(r()<.62){ put('b',X(3.75+set),y+.08,zc,1.1,.14,w*.9,col); put('b',X(3.24+set),y+.95,zc,.05,.06,w*.9,0x2b2f33); for(let j=0;j<9;j++) put('b',X(3.24+set),y+.5,zc+(j/8-.5)*w*.88,.03,.9,.03,0x2b2f33); }
          else if(r()<.6) put('b',X(3.95+set),y+.6,zc+w*.3,.45,.6,.85,0xd6d8d6); }
        put('b',X(4.3+set),H+.35,zc,.3,.8,w,col); if(r()<.5) put('b',X(6.5+set),H+1,zc,1.6,1.7,1.6,0x8b98a3); z+=w; }
      for(let i=0;i<3;i++){ const z=-(5+i*13.3+r()*2.5), h=5.6+r()*1.6, x=X(1.1), R=2.3+r()*.8;
        put('t',x,h/2,z,1,h,1,0x6b5138); put('t',x,.62,z,1.12,1.1,1.12,0xe9e6dc); // whitewashed trunk base put('ico',x,h+1,z,R,R,R);
        for(let j=0;j<150;j++){ const a=r()*6.283,u=r()*2-1,q=Math.cbrt(.25+.75*r())*R*1.15,e=Math.sqrt(1-u*u), g=1.0+r()*.75; put('l',x+Math.cos(a)*e*q,h+1+u*q*.62,z+Math.sin(a)*e*q,g,g,g,undefined,r()*3,r()*3,r()*3); } }
      for(let i=0,z=-1.5-r()*3;i<6&&z>-CH+1;i++){ put('m',X(2.35),.16,z,1,1,1,pick(r,[0xb3261e,0x20262e,0xd8d8d4,0x2f6fa8,0x8a8f96,0x1f6b4a]),0,s*(1.35+r()*.2),0); z-=r()<.7?.85:5+r()*7; } // mopeds parked on the pavement
      for(let i=0;i<3;i++) put('p',X(.9+r()*2.2),.16,-r()*CH,1,.94+r()*.1,1,pick(r,[0xffffff,0xd9b48a,0x9fc0d8,0xe08f7a,0xb8d1a8]),0,(r()<.5?0:Math.PI)+r()*.5,0);
      if(s>0) for(const z of [-10,-30]){ put('b',X(.5),4.6,z,.24,9.2,.24,0x8f8d86); put('b',X(.5),8.6,z,2,.12,.14,0x5b5a56); put('b',X(.5),7.9,z,1.6,.1,.12,0x5b5a56); }
    }
    // power lines sagging between posts, plus lines across the road
    const cable=(a,b,sag)=>{ for(let i=0;i<10;i++) for(const t of [i/10,(i+1)/10]) pts.push(a.x+(b.x-a.x)*t, a.y+(b.y-a.y)*t-sag*4*t*(1-t), a.z+(b.z-a.z)*t); };
    for(let i=0;i<9;i++){ const o=-.9+i*.22,y=i%2?8.65:7.95; for(const z of [-10,-30]) cable(V(HALF+.5+o,y,z),V(HALF+.5+o,y,z-20),.5+r()*.7); }
    for(const z of [-10,-30]) cable(V(HALF+.5,8.4,z),V(-HALF-4.3,6.5+r()*2,z-3+r()*6),.9);
    c.wire.geometry.dispose(); c.wire.geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    c.s.geometry.attributes.aTile.needsUpdate=c.s.geometry.attributes.aFx.needsUpdate=true;
    for(const m in n){ const o=c[m]; o.count=n[m]; o.instanceMatrix.needsUpdate=true; if(o.instanceColor) o.instanceColor.needsUpdate=true; o.computeBoundingSphere(); }
  }
}

// ---- People and cars on the road ----
const V3=(...a)=>new THREE.Vector3(...a);
const paint=(g,col)=>{ g=g.index?g.toNonIndexed():g; g.deleteAttribute('uv'); const c=new THREE.Color(col), n=g.attributes.position.count, a=new Float32Array(n*3); for(let i=0;i<n;i++) a.set([c.r,c.g,c.b],i*3); g.setAttribute('color',new THREE.BufferAttribute(a,3)); return g; };
const ball=(x,y,z,r,c,sy=1,q=r>.1?12:7)=>paint(new THREE.SphereGeometry(r,q,q*.7|0).scale(1,sy,1).translate(x,y,z),c);
const limb=(a,b,r,c,r2=r)=>{ const d=V3(...b).sub(V3(...a)), g=new THREE.CylinderGeometry(r2,r,d.length(),7,1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),d.clone().normalize())); const m=V3(...a).add(V3(...b)).multiplyScalar(.5); return mergeGeometries([paint(g.translate(m.x,m.y,m.z),c),ball(...a,r,c),ball(...b,r2,c)]); };
const SKIN=0xb98563, PANT=0x232b36;
function personGeo(){ return mergeGeometries([ limb([0,.95,0],[0,1.36,0],.15,0xd8d8d8,.18), ball(0,1.58,0,.105,SKIN,1.15), ball(0,1.63,.015,.115,0x17120f), limb([-.2,1.38,0],[-.26,1.0,.03],.045,0xd8d8d8),limb([.2,1.38,0],[.25,1.0,-.05],.045,0xd8d8d8), limb([-.09,.93,0],[-.1,.5,-.1],.075,PANT,.06),limb([-.1,.5,-.1],[-.1,.06,.05],.055,PANT,.045),limb([.09,.93,0],[.1,.5,.02],.075,PANT,.06),limb([.1,.5,.02],[.1,.08,.2],.055,PANT,.045) ]); }
export function makeRider(shirt,helmet){ return mergeGeometries([ limb([0,.86,.22],[0,1.28,.1],.155,shirt,.185), ball(-.17,1.27,.09,.075,shirt),ball(.17,1.27,.09,.075,shirt), limb([0,1.3,.08],[0,1.42,.05],.055,SKIN), ball(0,1.52,.03,.115,SKIN,1.1), ball(0,1.57,.045,.15,helmet,.92), paint(new THREE.CylinderGeometry(.15,.165,.05,16).translate(0,1.52,.03),0x1a1a1a),
    limb([-.2,1.27,.06],[-.3,1.02,-.14],.058,shirt,.045),limb([-.3,1.02,-.14],[-.29,1.03,-.42],.042,SKIN,.035),limb([.2,1.27,.06],[.3,1.02,-.14],.058,shirt,.045),limb([.3,1.02,-.14],[.29,1.03,-.42],.042,SKIN,.035),
    limb([-.1,.84,.16],[-.16,.76,-.26],.088,PANT,.07),limb([-.16,.76,-.26],[-.15,.38,-.16],.062,PANT,.05),limb([.1,.84,.16],[.16,.76,-.26],.088,PANT,.07),limb([.16,.76,-.26],[.15,.38,-.16],.062,PANT,.05), ball(-.15,.35,-.2,.06,0x111111,.7),ball(.15,.35,-.2,.06,0x111111,.7) ]); }
const mesh=g=>{ const o=new THREE.Mesh(g,trafficMat); o.castShadow=o.receiveShadow=true; return o; };
export function makeTraffic(M){ const t=[], C=(g,hw,hl)=>{ const o=new THREE.Group(); o.add(mesh(g)); o.hw=hw; o.hl=hl; t.push(o); };
  const sand=(r,g,b)=>r>b*1.35&&r>.25&&g>r*.45; // recolour only the paint, keep glass and lamps
  C(M.taxi,.92,2.2); C(recolor(M.hatch,sand,0x9aa3a8),.95,2); C(recolor(M.minivan,sand,0x5c6b78),1.02,2.45); C(M.keivan,.88,1.65); C(M.pickup,1,2.8);
  const green=(r,g,b)=>g>r*1.5&&g>b, bikes=[[0xb3261e,0x2f6f8f,0xe8e4da],[0x2b3440,0xc9803f,0x2456a8],[0x9aa0a6,0x39734d,0xd8433b],[0x24548a,0xd9d5cc,0x222831],[0xc9a227,0x7d3f68,0xf0f0f0],[0x1f6b4a,0x3d4d80,0xe0a030]];
  bikes.forEach(([b,s,h],i)=>{ for(let k=0;k<3;k++){ const o=new THREE.Group(); o.add(mesh(k===2?M.shipper:recolor(M.moped,green,b)), mesh(makeRider(k===2?0x1f7a4a:[s,0xd8d2c4][k],k===1?0x8a2f2a:h))); o.hw=.36; o.hl=.92; t.push(o); } });
  return t; }

// 9. PARTICLES: drops (small, falling fast) and mist (large, faint, floating). A fixed pool, nothing allocated while running
export class Splash { constructor(scene,n=1600){ this.n=n; this.i=0; this.p=new Float32Array(n*3).fill(-99); this.v=new Float32Array(n*3); this.a=new Float32Array(n*3); // a: life, size, kind
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(this.p,3)); g.setAttribute('a',new THREE.BufferAttribute(this.a,3));
    this.o=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:800},sunny:{value:1}},vertexShader:`attribute vec3 a; varying vec3 k; uniform float h; void main(){ k=a; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; float s=a.z>.5?a.y*(1.+2.6*(1.-a.x)):a.y; gl_PointSize=a.x>0.?min(h*s/-m.z,a.z>.5?h*.3:h*.007):0.; }`,
      fragmentShader:`varying vec3 k; uniform float sunny; void main(){ vec2 q=gl_PointCoord-.5; float d=length(q); if(d>.5||k.x<=0.) discard; vec3 c=mix(vec3(.75,.82,.88),vec3(1.25,.92,.66),sunny); float al=k.z>.5?exp(-d*d*14.)*k.x*(1.-k.x)*4.*.045:smoothstep(.5,.15,d)*min(1.,k.x*2.)*.6; gl_FragColor=vec4(c,al*smoothstep(.5,.35,d)); }`})); this.o.frustumCulled=false; this.o.renderOrder=5; scene.add(this.o); }
  add(x,y,z,vx,vy,vz,size,mist){ const i=this.i=(this.i+1)%this.n; this.p.set([x,y,z],i*3); this.v.set([vx,vy,vz],i*3); this.a.set([1,size,mist],i*3); }
  wheel(x,z,speed,side,water,dt,R=Math.random){ const f=Math.min(1,speed/20); // water 0..1: damp gives only mist, puddles throw a sheet
    let k=(8+50*water)*f*dt*2; for(k=Math.floor(k+R());k>0;k--) this.add(x+(R()-.5)*.2,.15+R()*.25,z+.25,side*(.3+R()*(1+water*1.4)),.5+R()*(.8+water),-speed*(.35+R()*.3),.35+R()*.45,1);
    k=(14+190*water)*f*dt*2; for(k=Math.floor(k+R());k>0;k--) this.add(x+(R()-.5)*.24,.05,z+(R()-.3)*.3,side*(.4+R()*R()*(1.2+3.6*water)),.7+R()*(1.2+2.1*water),-speed*(.25+R()*.4),.011+R()*.02,0); }
  step(dt){ for(let i=0;i<this.n;i++){ const j=i*3; if(this.a[j]<=0) continue; const m=this.a[j+2]>.5, dr=Math.exp(-dt*(m?2.6:.5)); this.v[j]*=dr; this.v[j+2]*=dr; this.v[j+1]=this.v[j+1]*dr-(m?.5:9.8)*dt; for(let k=0;k<3;k++) this.p[j+k]+=this.v[j+k]*dt; this.a[j]-=dt*(m?1.1:1.5); if(this.p[j+1]<0) this.a[j]=0; } this.o.geometry.attributes.position.needsUpdate=this.o.geometry.attributes.a.needsUpdate=true; } }
