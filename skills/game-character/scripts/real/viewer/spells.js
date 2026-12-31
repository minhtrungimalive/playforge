// Area spells for the viewer: a rune circle on the ground, falling meteors, a ring of ice, lightning.
// Everything is additive light on top of the scene, pooled up front, so casting allocates nothing.
//   const spells=makeSpells(scene,camera); spells.cast('storm',centre); each frame: spells.step(dt)
// A game would also apply damage inside `radius` at the moments marked "impact".
import * as THREE from 'three';
export function makeSpells(S,cam){
  const ADD=THREE.AdditiveBlending, live=[], R=Math.random, V=()=>new THREE.Vector3, up=new THREE.Vector3(0,1,0); let shake=0;
  const ev=(delay,dur,fn,end)=>live.push({t:-delay,dur,fn,end});
  // ---- particles: one draw call for sparks, embers, mist and snow
  const N=5000, pos=new Float32Array(N*3), vel=new Float32Array(N*3), col=new Float32Array(N*3), dat=new Float32Array(N*3), grav=new Float32Array(N); let pi=0;
  const pg=new THREE.BufferGeometry; pg.setAttribute('position',new THREE.BufferAttribute(pos,3)); pg.setAttribute('color',new THREE.BufferAttribute(col,3)); pg.setAttribute('dat',new THREE.BufferAttribute(dat,3));
  const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:ADD,uniforms:{H:{value:800}},vertexShader:'attribute vec3 dat,color;varying vec3 c;varying float a;uniform float H;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;a=clamp(dat.x/dat.y,0.,1.);c=color;gl_PointSize=dat.x>0.?dat.z*(.35+.65*a)*H/-m.z:0.;}',
    fragmentShader:'varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c*a*smoothstep(.5,.05,d),1.);}'});
  const pts=new THREE.Points(pg,pm); pts.frustumCulled=false; pts.renderOrder=6; S.add(pts);
  function emit(p,v,life,size,c,g=0){ const i=pi=(pi+1)%N; pos.set([p.x,p.y,p.z],i*3); vel.set([v.x,v.y,v.z],i*3); col.set(c,i*3); dat.set([life,life,size],i*3); grav[i]=g; }
  // ---- pooled lights for flashes
  const lights=[0,1,2,3].map(()=>{ const l=new THREE.PointLight(0xffffff,0,14,1.8); S.add(l); return l; }); let li=0;
  function flash(p,color,power,dur){ const l=lights[li=(li+1)%lights.length]; l.position.copy(p); l.color.set(color); ev(0,dur,k=>{ l.intensity=power*(1-k)*(1-k); },()=>{ l.intensity=0; }); }
  // ---- the rune circle: drawn once, tinted per spell
  const rune=(()=>{ const n=512, c=document.createElement('canvas'); c.width=c.height=n; const g=c.getContext('2d'), m=n/2, P=(r,t)=>[m+r*m*Math.sin(t),m-r*m*Math.cos(t)]; g.strokeStyle=g.fillStyle='#fff'; g.lineCap='round';
    const ring=(r,w)=>{ g.lineWidth=w; g.beginPath(); g.arc(m,m,r*m,0,7); g.stroke(); }; ring(.96,5); ring(.90,2); ring(.70,2.5); ring(.36,2);
    for(const [ro,ri,o] of [[.70,.30,0],[.70,.30,Math.PI/8]]){ g.lineWidth=2.5; g.beginPath(); for(let i=0;i<=16;i++){ const [x,y]=P(i%2?ri:ro,i*Math.PI/8+o); i?g.lineTo(x,y):g.moveTo(x,y); } g.stroke(); }
    for(let i=0;i<24;i++){ const t=i*Math.PI/12; g.lineWidth=3; g.beginPath(); if(i%3===0){ g.moveTo(...P(.76,t-.05)); g.lineTo(...P(.86,t)); g.lineTo(...P(.76,t+.05)); } else if(i%3===1){ const [x,y]=P(.81,t); g.arc(x,y,.035*m,0,7); } else { g.moveTo(...P(.76,t)); g.lineTo(...P(.86,t)); g.moveTo(...P(.81,t-.045)); g.lineTo(...P(.81,t+.045)); } g.stroke(); }
    const q=g.createRadialGradient(m,m,0,m,m,m); q.addColorStop(0,'rgba(255,255,255,.28)'); q.addColorStop(.7,'rgba(255,255,255,.07)'); q.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=q; g.fillRect(0,0,n,n);
    const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; })();
  const flat=g=>g.rotateX(-Math.PI/2), basic=o=>new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:ADD,opacity:0,...o});
  const circles=[0,1].map(()=>{ const m=new THREE.Mesh(flat(new THREE.PlaneGeometry(2,2)),basic({map:rune})); m.position.y=.03; m.renderOrder=4; m.visible=false; S.add(m); return m; }); let ci=0;
  function circle(c,radius,color,dur){ const m=circles[ci=(ci+1)%2]; m.position.set(c.x,.03,c.z); m.material.color.set(color); m.visible=true; ev(0,dur,(k,dt)=>{ const s=radius*(.55+.45*Math.min(1,k*6)**.5); m.scale.set(s,1,s); m.rotation.y+=dt*.5; m.material.opacity=Math.min(1,k*9)*Math.min(1,(1-k)*5)*1.6; },()=>{ m.visible=false; }); }
  const waves=[0,1,2,3,4,5].map(()=>{ const m=new THREE.Mesh(flat(new THREE.RingGeometry(.82,1,72)),basic({side:2})); m.renderOrder=5; m.visible=false; S.add(m); return m; }); let wi=0;
  function wave(c,r0,r1,color,dur,y=.05){ const m=waves[wi=(wi+1)%waves.length]; m.position.set(c.x,y,c.z); m.material.color.set(color); m.visible=true; ev(0,dur,k=>{ const s=r0+(r1-r0)*(1-(1-k)**2.2); m.scale.set(s,1,s); m.material.opacity=(1-k)**1.3*2.2; },()=>{ m.visible=false; }); }
  const disc=(c,r)=>{ const a=R()*6.283, q=Math.sqrt(R())*r; return V().set(c.x+Math.sin(a)*q,0,c.z+Math.cos(a)*q); };
  // ---- 1. Meteor storm
  const rocks=[...Array(8)].map(()=>{ const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.17,1),new THREE.MeshBasicMaterial({color:new THREE.Color(7,2.4,.5)})); m.visible=false; S.add(m); return m; });
  function storm(c,radius=2.6){ circle(c,radius,0xff5a1e,4.4);
    rocks.forEach((m,i)=>{ const to=disc(c,radius*.82), from=V().set(to.x-3.2-R(),10,to.z-2.2+R()*2), p=V();
      ev(1.0+i*.3+R()*.1,.5,(k,dt)=>{ m.visible=true; p.lerpVectors(from,to,k*k*.4+k*.6); m.position.copy(p); m.rotation.x+=dt*9; for(let j=0;j<5;j++) emit(V().copy(p).addScaledVector(up,R()*.15),V().set((R()-.5)*.6,.8+R(),(R()-.5)*.6),.35+R()*.3,.34,[3.2,.9+R()*.6,.12]); },
        ()=>{ m.visible=false; shake=Math.max(shake,.16); wave(to,.2,1.5,0xff8a3a,.45); flash(V().set(to.x,.7,to.z),0xff7a2a,60,.5);                                  // impact
          for(let j=0;j<70;j++){ const a=R()*6.283, s=1.5+R()*4.5; emit(V().set(to.x,.1,to.z),V().set(Math.sin(a)*s,2.5+R()*5,Math.cos(a)*s),.5+R()*.7,.20+R()*.16,[3.5,1+R()*.9,.15],9.8); }
          for(let j=0;j<16;j++) emit(V().set(to.x+(R()-.5)*.5,.15,to.z+(R()-.5)*.5),V().set((R()-.5)*.5,.5+R()*.7,(R()-.5)*.5),1.2+R(),1.3,[.16,.07,.03]); }); }); }
  // ---- 2. Frost nova, centred on the caster
  const NS=72, shard=new THREE.InstancedMesh(new THREE.ConeGeometry(.11,1,5).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0xbfe9ff,emissive:0x2a9dff,emissiveIntensity:.9,roughness:.12,metalness:.1,flatShading:true}),NS); shard.frustumCulled=false; shard.count=0; shard.castShadow=true; S.add(shard);
  const sd=[...Array(NS)].map(()=>({})), M4=new THREE.Matrix4, Qq=new THREE.Quaternion, Sc=V(), Eu=new THREE.Euler;
  function nova(c,radius=4.2){ circle(c,radius,0x4fb6ff,3.2); wave(c,.3,radius,0x9fdcff,.7); wave(c,.2,radius*.8,0x4f9dff,.9,.3); flash(V().set(c.x,1.2,c.z),0x66c2ff,70,.8); shake=Math.max(shake,.1);
    sd.forEach((s,i)=>{ const a=i/NS*6.283*3+R()*.3, r=1+(i/NS)*(radius-1.2)+R()*.3; Object.assign(s,{x:c.x+Math.sin(a)*r,z:c.z+Math.cos(a)*r,a,t0:r/radius*.55,h:.45+R()*.8,w:.7+R()*.9,tilt:.2+R()*.35}); }); shard.count=NS;
    ev(0,3.2,k=>{ const t=k*3.2; sd.forEach((s,i)=>{ const u=t-s.t0, g=u<0?0:u<.12?u/.12:u<2?1:Math.max(0,1-(u-2)/.6); Eu.set(s.tilt*Math.cos(s.a),s.a,-s.tilt*Math.sin(s.a)); Qq.setFromEuler(Eu); Sc.set(s.w*(.4+.6*g),s.h*g*(1+.25*Math.max(0,1-u/.25)*(u>0)),s.w*(.4+.6*g)); M4.compose(V().set(s.x,-.02,s.z),Qq,Sc); shard.setMatrixAt(i,M4);
        if(u>0&&u<.1) for(let j=0;j<2;j++) emit(V().set(s.x,.2,s.z),V().set((R()-.5)*1.5,1+R()*2,(R()-.5)*1.5),.5+R()*.5,.12,[.7,1.5,3],4); }); shard.instanceMatrix.needsUpdate=true;
      if(k<.6) for(let j=0;j<6;j++){ const p=disc(c,radius); p.y=.1+R()*.3; emit(p,V().set((R()-.5)*.4,.15+R()*.3,(R()-.5)*.4),1.5+R(),1.5,[.05,.10,.17]); } },()=>{ shard.count=0; }); }
  // ---- 3. Thunder circle
  const SEG=16, bolts=[0,1,2].map(()=>{ const g=new THREE.BufferGeometry; g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(SEG*2*3),3)); const ix=[]; for(let i=0;i<SEG-1;i++) ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2); g.setIndex(ix); const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:new THREE.Color(5,4,9),side:2,transparent:true,blending:ADD,depthWrite:false})); m.frustumCulled=false; m.visible=false; m.renderOrder=7; S.add(m); return m; }); let bi=0;
  function bolt(to){ const m=bolts[bi=(bi+1)%3], a=m.geometry.attributes.position, top=V().set(to.x+(R()-.5)*3,11,to.z+(R()-.5)*3), p=V(), side=V(), view=V(); m.visible=true;
    ev(0,.22,k=>{ m.material.opacity=1-k*k; for(let i=0;i<SEG;i++){ const f=i/(SEG-1), j=Math.sin(f*Math.PI)*.55; p.lerpVectors(top,to,f); p.x+=(R()-.5)*j; p.z+=(R()-.5)*j; view.subVectors(cam.position,p); side.subVectors(to,top).cross(view).normalize().multiplyScalar(.035+.05*(1-f)); a.setXYZ(i*2,p.x-side.x,p.y-side.y,p.z-side.z); a.setXYZ(i*2+1,p.x+side.x,p.y+side.y,p.z+side.z); } a.needsUpdate=true; },()=>{ m.visible=false; }); }
  function thunder(c,radius=2.4){ circle(c,radius,0x9a6bff,3.6);
    for(let i=0;i<7;i++) ev(.8+i*.28+R()*.08,.01,()=>{},()=>{ const to=disc(c,radius*.8); bolt(to); shake=Math.max(shake,.12); flash(V().set(to.x,1,to.z),0xb9a0ff,110,.3); wave(to,.1,1.0,0xb090ff,.3);                 // impact
      for(let j=0;j<40;j++){ const a=R()*6.283, s=1+R()*5; emit(V().set(to.x,.08,to.z),V().set(Math.sin(a)*s,1+R()*3.5,Math.cos(a)*s),.25+R()*.4,.13,[2.2,1.7,4],9.8); } }); }
  // ---- gathering power at the staff before the spell goes off
  function charge(tip,color,dur){ ev(0,dur,k=>{ const p=tip(); for(let j=0;j<3;j++){ const d=V().set(R()-.5,R()-.5,R()-.5).normalize(), r=.5+R()*.5; emit(V().copy(p).addScaledVector(d,r),d.multiplyScalar(-r/.35),.35,.10+.1*k,color); } }); }
  return { cast(name,c){ ({storm,nova,thunder})[name](c); }, charge, get shake(){ return shake; },
    step(dt,h){ pm.uniforms.H.value=h; shake*=Math.exp(-dt*7);
      for(let i=live.length-1;i>=0;i--){ const e=live[i]; e.t+=dt; if(e.t<0) continue; const k=Math.min(1,e.t/e.dur); e.fn(k,dt); if(k>=1){ live.splice(i,1); e.end?.(); } }
      for(let i=0;i<N;i++){ if(dat[i*3]<=0) continue; dat[i*3]-=dt; vel[i*3+1]-=grav[i]*dt; pos[i*3]+=vel[i*3]*dt; pos[i*3+1]+=vel[i*3+1]*dt; pos[i*3+2]+=vel[i*3+2]*dt; if(pos[i*3+1]<.02&&grav[i]){ pos[i*3+1]=.02; vel[i*3+1]*=-.3; vel[i*3]*=.6; vel[i*3+2]*=.6; } }
      pg.attributes.position.needsUpdate=pg.attributes.dat.needsUpdate=pg.attributes.color.needsUpdate=true; } };
}
