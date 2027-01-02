// MONSTERS THAT ARE NOT PEOPLE. Each is a GLB of rigid parts (tools/beasts.py); here they get their materials and their motion.
// The rules only say where a monster is, how fast it moves and when it starts a strike; every pose below is drawn from that.
import * as THREE from 'three';
const ss=(a,b,x)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); }, PI=Math.PI;
const STRIDE={scorpion:5.5,king:2.4,wolf:2.5,golem:2.2};
export function makeBeasts(S3,src,height){
  function dress(root){ const mats=[]; root.traverse(o=>{ if(!o.isMesh) return; o.castShadow=o.receiveShadow=true; const n=o.material.name; let m;
      if(n==='Glow') m=new THREE.MeshBasicMaterial({color:new THREE.Color(1.1,4.2,6)});
      else if(n==='Eye') m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.12,emissive:0x331800});
      else { m=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:n==='Shell'?.36:n==='Fur'?.86:.95,clearcoat:n==='Shell'?.55:0,clearcoatRoughness:.3,sheen:n==='Fur'?.35:0,sheenRoughness:.6,sheenColor:new THREE.Color(.3,.22,.14)}); mats.push(m); }
      o.material=m; }); return mats; }
  function make(kind,gl,tint){ const inner=gl.scene.clone(true), g=new THREE.Group, P={}, R={}, mats=dress(inner); if(tint) for(const m of mats) m.color.set(tint);
    inner.traverse(o=>{ P[o.name]=o; R[o.name]={r:o.rotation.clone(),y:o.position.y}; }); g.add(inner); g.visible=false; S3.add(g); return {kind,g,inner,P,R,mats,id:0,seen:0,atk:9,len:.5,hit:0,walk:Math.random()*6}; }
  const many=(n,kind,gl,tint)=>[...Array(n)].map(()=>make(kind,gl,tint));
  const pool={ scorpion:many(8,'scorpion',src.scorpion), wolf:many(8,'wolf',src.wolf), golem:many(7,'golem',src.golem), king:many(1,'king',src.scorpion,0xb46a8a) }, all=Object.values(pool).flat();
  function pose(b,e,dt,T){ const P=b.P, R=b.R, dead=e.hp<=0, k=Math.min(1,(e.moving||0)/1.1), still=e.stun>0?0:1; b.atk+=dt*(e.slow>0?.6:1); b.hit=Math.max(0,b.hit-dt); b.walk+=dt*(e.moving||0)*STRIDE[b.kind]*still;
    // a strike has a wind-up (u: 0..1 over its length) and then a lash (v: 0..1 over .4 s); wind is how coiled the body is, lash the blow itself
    const a=b.walk, L=b.len, on=b.atk<L+.4&&!dead, u=Math.min(1,b.atk/L), v=b.atk>L?(b.atk-L)/.4:0, wind=on?ss(0,1,u)*(1-ss(0,.3,v)):0, lash=on&&v>0?Math.sin(PI*Math.min(1,v*1.5)):0, fl=b.hit>0?Math.sin(b.hit*34)*.07:0, dk=dead?ss(0,.6,e.t):0, idle=e.state==='idle'&&k<.1?1:0;
    const set=(n,x=0,y=0,z=0)=>{ const o=P[n]; if(o) o.rotation.set(R[n].r.x+x,R[n].r.y+y,R[n].r.z+z); }, lift=(n,y)=>{ const o=P[n]; if(o) o.position.y=R[n].y+y; };
    b.inner.rotation.set(0,0,0); b.inner.position.set(0,0,0); b.inner.scale.set(1,1,1);
    if(b.kind==='wolf'){   // a trot: diagonal legs together; the strike is a crouch and a lunge with the jaws
      for(const [n,ph,front] of [['fl',0,1],['hr',.25,0],['fr',PI,1],['hl',PI+.25,0]]){ set('leg_'+n+'_u',-.6*Math.sin(a+ph)*k+(front?.35:-.3)*wind-(front?.5:-.2)*lash+(front?.6:-.6)*dk); set('leg_'+n+'_l',Math.max(0,Math.cos(a+ph))*(front?1:-.85)*k+(front?-.5:.45)*wind); }
      set('body',.05*Math.sin(a*2)*k+.14*wind-.2*lash,0,fl); lift('body',.035*Math.sin(a*2)*k-.09*wind); set('neck',.09*Math.sin(a*2+1)*k+.3*wind-.6*lash+idle*.14*Math.sin(T*.7+b.walk),idle*.3*Math.sin(T*.45+b.walk)); set('tail',-.35*k+.25*wind-.5*dk,.32*Math.sin(T*(k?7:2.2)+b.walk));
      b.inner.position.z=.7*lash-.2*wind; if(dead){ b.inner.rotation.z=1.5*dk; b.inner.position.y=.1*dk+.25*Math.sin(PI*dk); } }
    else if(b.kind==='golem'){   // a heavy walk; the strike lifts both arms overhead and brings them down
      const sw=.42*Math.sin(a)*k; set('leg_l',sw); set('leg_r',-sw); for(const [n,s] of [['l',1],['r',-1]]){ set('arm_'+n+'_u',-s*sw*.7-2.6*wind+.25*lash,0,s*(.05+.1*wind+1.1*dk)); set('arm_'+n+'_l',-.5*wind-.2*lash+idle*.04*Math.sin(T+s)); }
      set('body',-.16*wind+.34*lash+.5*dk,0,.045*Math.sin(a)*k+fl); lift('body',.05*Math.abs(Math.sin(a))*k+idle*.02*Math.sin(T*1.3+b.walk)-.05*lash); set('head',.08*Math.sin(T*.8+b.walk)+.9*dk,.22*Math.sin(T*.5+b.walk)*(1-k));
      if(dead){ b.inner.scale.y=1-.62*dk; b.inner.rotation.x=.25*dk; } }
    else {   // scorpion and its king: eight legs in two alternating sets, claws working, the strike is the tail coming over the top
      for(let i=0;i<4;i++) for(const [n,s] of [['l',1],['r',-1]]){ const ph=a+(i%2?PI:0)+(s>0?0:PI); set('leg'+i+n,0,s*.34*Math.sin(ph)*k,s*(.17*Math.max(0,Math.cos(ph))*k-.75*dk+.06*wind)); }
      const sway=.05*Math.sin(T*1.6+b.walk), snap=.22*Math.sin(T*2.1+b.walk)*(idle?.3:1);
      set('body',-.1*wind+.13*lash,0,fl); lift('body',.014*Math.sin(a*2)*k+.05*wind-.04*lash); set('tailA',sway-.3*wind+.5*lash-1.1*dk); set('tailB',sway-.32*wind+.8*lash-.4*dk); set('sting',-.25*wind+.7*lash);
      set('arm_l',0,snap*.5-.3*wind+.4*lash); set('arm_r',0,snap*.5+.3*wind-.4*lash); set('claw_l',0,.14*Math.sin(T*3+b.walk)); set('claw_r',0,-.14*Math.sin(T*3.3+b.walk));
      if(dead){ b.inner.rotation.z=PI*dk; b.inner.position.y=.44*ss(.4,1,dk)+.5*Math.sin(PI*dk); } }
    for(const m of b.mats){ const f=Math.min(1,e.flash/.18); m.emissive.setRGB(f*.1+(e.slow>0?.004:0),f*.07+(e.slow>0?.03:0),f*.04+(e.slow>0?.09:0)); } }
  return { kinds:pool,
    begin(){ for(const b of all) b.seen=0; }, end(){ for(const b of all) if(b.id&&!b.seen){ b.id=0; b.g.visible=false; } }, reset(){ for(const b of all){ b.id=0; b.g.visible=false; } },
    find:id=>all.find(b=>b.id===id),
    draw(e,dt,T){ const list=pool[e.kind]; if(!list) return false; let b=list.find(b=>b.id===e.id); if(!b){ b=list.find(b=>!b.id); if(!b) return false; b.id=e.id; b.atk=9; b.hit=0; b.g.visible=true; } b.seen=1;
      const dead=e.hp<=0, y=height(e.x,e.z), s=e.scale*(1-(e.born||0)/.8)*(dead?1-ss(2.4,3.2,e.t)*.9:1); b.g.position.set(e.x,y-(dead?ss(2.2,3.2,e.t)*.4*e.scale:0),e.z); b.g.rotation.y=e.yaw; b.g.scale.setScalar(Math.max(.001,s)); pose(b,e,dt,T); return true; },
    swing(id,len){ const b=all.find(b=>b.id===id); if(b){ b.atk=0; b.len=len; } }, hit(id){ const b=all.find(b=>b.id===id); if(b) b.hit=.3; } }; }
