// 1,2,3,7. Road surface: noise + normal + roughness + planar reflection, sampled in world coordinates.
import * as THREE from 'three';
import { U } from './fx.js';
import { PUDDLE, STONE } from './noise.js';
export const HALF = 7; // half the road width (m)

export const RU = { time:{value:0}, car:{value:new THREE.Vector4()} }; // car = x, z, speed, leaving a wet track

// A real wet road has THREE layers, not one even gloss:
//  1. asphalt: stones, ruts, patches, oil
//  2. damp film: dark, reflections BLURRED VERTICALLY because the stones are still uneven
//  3. puddles: flat, clear, strong only at grazing angles (Fresnel); looking straight down you see the asphalt
export function makeRoad(tNoise, tNormal, tStone, tStoneN, mirror){
  const mat = new THREE.MeshStandardMaterial({ color: 0x8c9099, roughness: 1 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tNoise:{value:tNoise}, tNorm:{value:tNormal}, tStone:{value:tStone}, tStoneN:{value:tStoneN}, tMirror:{value:mirror.target.texture}, uMirrorM:{value:mirror.matrix},
      uNoise:U.noise, uNormal:U.normal, uRough:U.rough, uReflect:U.reflect, uTime:RU.time, uCar:RU.car });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWP; uniform sampler2D tNoise,tNorm,tStone,tStoneN,tMirror; uniform mat4 uMirrorM; uniform float uNoise,uNormal,uRough,uReflect,uTime; uniform vec4 uCar;
        float puddle, damp, foam, track; vec3 wN; vec4 st;
        float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float stripe(float x,float c,float w){ float a=fwidth(x); return 1.-smoothstep(w-a,w+a,abs(x-c)); }
        float rut(float x){ float l=abs(mod(abs(x),3.5)-1.75); l=(l-.8)/.32; return exp(-l*l); }
        float waterLevel(vec2 p){ return texture2D(tNoise,p/${PUDDLE.scale}.).r+.05*rut(p.x)+.12*clamp((abs(p.x)-5.9)/1.1,0.,1.); }`)
      .replace('#include <map_fragment>', `
        vec2 P=vWP.xz; st=texture2D(tStone,P/${STONE}); vec4 n0=texture2D(tNoise,P/7.), n1=texture2D(tNoise,P.yx/23.), n2=texture2D(tNoise,P/${PUDDLE.scale}.);
        float r=rut(P.x), lvl=waterLevel(P);
        // water fills the gaps between stones first, the tops last: a ragged edge that follows the stones, not a smooth curve
        puddle=smoothstep(${PUDDLE.lo.toFixed(2)},${PUDDLE.hi.toFixed(2)}, lvl-(st.g-.4)*.022-(n0.g-.5)*.05)*uRough;
        damp=clamp(smoothstep(.22,.6,lvl+(n1.g-.5)*.35),.0,1.)*uRough; damp=max(damp,smoothstep(0.,.3,puddle));
        vec3 asphalt=mix(vec3(.030,.031,.034),vec3(.115,.112,.106),st.r)*(.7+.55*n1.g);
        asphalt*=1.+.22*r;                                       // wheel tracks are polished and lighter
        vec2 pc=vec2(floor((P.x+7.)/3.5),floor(P.y/13.)); float ph=h21(pc), pt=0., seam=0.;
        if(ph>.62){ vec2 c=vec2((pc.x+.5)*3.5-7.+(h21(pc+3.)-.5)*.9,(pc.y+.5)*13.+(h21(pc+7.)-.5)*6.), q=abs(P-c)-vec2(.65+h21(pc+1.)*.7,.8+h21(pc+2.)*2.2)+(n0.b-.5)*.03;
          float e=max(q.x,q.y); pt=1.-smoothstep(-.01,.01,e); seam=1.-smoothstep(.0,.035,abs(e)); }
        asphalt=mix(asphalt,asphalt*vec3(.55,.56,.6),pt); asphalt=mix(asphalt,vec3(.012),seam*.85);
        asphalt*=1.-.7*smoothstep(.35,1.,n0.a)*(1.-pt);          // cracks
        float oil=exp(-pow(abs(mod(abs(P.x),3.5)-1.75)/.35,2.))*smoothstep(.5,.8,n0.r); asphalt*=1.-.35*oil;
        diffuseColor.rgb=mix(diffuseColor.rgb,asphalt,uNoise);
        float dash=step(fract(P.y/9.),.42), cz=mod(P.y,160.);
        float line=max(stripe(P.x,0.,.08),max(stripe(abs(P.x),3.5,.06)*dash,stripe(abs(P.x),6.55,.07)));
        line=max(line,step(cz,4.)*step(fract(P.x),.5)*step(abs(P.x),6.3));
        line*=mix(1.,smoothstep(.12,.5,n1.g*.6+n0.g*.35+st.g*.25-.25*r),uNoise);   // paint worn on stone tops and wheel tracks
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(mix(.95,.46,uNoise))*(.8+.3*st.r),line);
        // the player's tyre tracks: press the water film, drag foam through puddles
        float bz=P.y-uCar.y-1.3, /* max() below: exp of a large positive number overflows to inf, and inf*0 = NaN */ w=.13+max(bz,0.)*.012, bx=abs(abs(P.x-uCar.x)-.86); track=step(0.,bz)*exp(-max(bz,0.)*.09)*(1.-smoothstep(w,w+.08,bx))*uCar.w;
        foam=track*puddle*exp(-max(bz,0.)*.35)*smoothstep(.35,.7,texture2D(tNoise,P*vec2(1.3,.6)+vec2(0.,uTime*.4)).g+.15);
        damp*=1.-.45*track*(1.-puddle);
        diffuseColor.rgb*=mix(1.,.42,damp); diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.60,.55),puddle); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.060,.054,.046),puddle*.6); // street rain water is slightly murky
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5),foam*.6);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness;
        roughnessFactor=mix(roughnessFactor,.93-.12*rut(vWP.x),uNoise);
        roughnessFactor=mix(roughnessFactor,.42+.16*st.g,damp); roughnessFactor=mix(roughnessFactor,.045,puddle); roughnessFactor=mix(roughnessFactor,.6,foam);`)
      .replace('#include <normal_fragment_maps>', `
        float dist=length(cameraPosition-vWP), nearK=1./(1.+dist*.05);
        vec3 a=texture2D(tStoneN,vWP.xz/${STONE}).xyz*2.-1., b=texture2D(tNorm,vWP.xz/3.7).xyz*2.-1.;
        vec2 dry=(a.xy*.85*nearK+b.xy*.55)*uNormal;
        vec2 wv=(texture2D(tNorm,vWP.xz/2.3+uTime*vec2(.031,.012)).xy+texture2D(tNorm,vWP.zx/3.1-uTime*vec2(.017,.027)).xy-1.); // light wind ripples
        vec2 rp=wv*.035*uNormal;
        float dz=vWP.z-uCar.y, vx=abs(vWP.x-uCar.x)-.9-max(dz,0.)*.16; rp+=vec2(sign(vWP.x-uCar.x),.4)*sin(vx*8.)*exp(-vx*vx*3.)*exp(-max(dz,0.)*.16)*smoothstep(-1.9,-.6,dz)*.02*uCar.w; // V-shaped wake behind the car
        wN=normalize(vec3(mix(dry*mix(1.,.6,damp),rp,puddle),1.).xzy);
        normal=normalize((viewMatrix*vec4(wN,0.)).xyz);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec4 q=uMirrorM*vec4(vWP,1.); vec2 suv=q.xy/q.w; float film=damp*(1.-puddle);
          float cosV=saturate(dot(normalize(cameraPosition-vWP),vec3(0.,1.,0.)));
          float F=.02+.98*pow(1.-cosV,5.);
          vec3 sharp=textureLod(tMirror,suv+wN.xz*vec2(.16,.22),.0).rgb, sm=vec3(0.); float ws=0.;
          float jt=h21(gl_FragCoord.xy)-.5;                       // vertical blur: the mirror image stretches towards the viewer
          for(int i=0;i<8;i++){ float k=(float(i)+.5+jt)/8.-.5, g=exp(-k*k*7.); sm+=min(textureLod(tMirror,suv+vec2(wN.x*.05,k*.30+wN.z*.05),2.6).rgb,vec3(5.))*g; ws+=g; } sm/=ws;
          vec3 wet=mix(sm*F*.62*(.55+.45*(1.-st.g)),sharp*F,puddle)*(1.-foam*.7);
          reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,wet,uReflect*max(film,puddle)); }`);
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(HALF*2, 520).rotateX(-Math.PI/2), mat);
  mesh.receiveShadow = true; return mesh;
}

// 7. PLANAR REFLECTION: draws the scene again from a camera mirrored through y=0, at half resolution.
export class Mirror {
  constructor(){ this.target = new THREE.WebGLRenderTarget(2,2,{ type:THREE.HalfFloatType, generateMipmaps:true, minFilter:THREE.LinearMipmapLinearFilter }); this.matrix = new THREE.Matrix4(); this.cam = new THREE.PerspectiveCamera(); }
  setSize(w,h){ this.target.setSize(Math.max(2,w>>1), Math.max(2,h>>1)); }
  render(renderer, scene, cam, hide){
    const c=this.cam, d=new THREE.Vector3(), up=new THREE.Vector3(0,1,0).applyQuaternion(cam.quaternion);
    cam.getWorldDirection(d);
    c.position.copy(cam.position); c.position.y*=-1; c.up.set(up.x,-up.y,up.z);
    c.lookAt(c.position.x+d.x, c.position.y-d.y, c.position.z+d.z);
    c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.updateMatrixWorld();
    this.matrix.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const vis = hide.map(o=>o.visible); hide.forEach(o=>o.visible=false);
    renderer.setRenderTarget(this.target); renderer.clear(); renderer.render(scene,c); renderer.setRenderTarget(null);
    hide.forEach((o,i)=>o.visible=vis[i]);
  }
}
