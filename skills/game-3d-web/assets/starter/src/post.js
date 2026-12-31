// 4,10,11,12. AO, sun rays, motion blur, grading. Written by hand because WebGLRenderer AO passes are gone from the r188 addons.
import * as THREE from 'three';
import { U, on } from './fx.js';
import { SUN } from './sky.js';
const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const quad = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader:VS, fragmentShader, uniforms, depthTest:false, depthWrite:false });

export class Post {
  constructor(renderer){
    this.r=renderer; const half={ type:THREE.HalfFloatType };
    this.main = new THREE.WebGLRenderTarget(2,2,{ ...half, samples:4 }); this.main.depthTexture = new THREE.DepthTexture(2,2,THREE.UnsignedIntType);
    this.aoT = new THREE.WebGLRenderTarget(2,2); this.rayT = new THREE.WebGLRenderTarget(2,2,half); this.glowT = new THREE.WebGLRenderTarget(2,2,{ ...half, generateMipmaps:true, minFilter:THREE.LinearMipmapLinearFilter });
    const D={value:this.main.depthTexture}, C={value:this.main.texture}, iP={value:new THREE.Matrix4()}, P={value:new THREE.Matrix4()}, sunUv={value:new THREE.Vector3()};
    this.prev=new THREE.Matrix4(); this.vp=new THREE.Matrix4(); this.first=true;
    // This pass runs at half resolution. Read depth with texelFetch and INTEGER coordinates, never floor(uv*size):
    // half-resolution pixel centres fall exactly between two source pixels, real GPUs round each column differently, and vertical stripes appear.
    this.ao = quad(`uniform highp sampler2D D; uniform mat4 iP,P;
      vec3 vp(ivec2 c,ivec2 z){ c=clamp(c,ivec2(0),z-1); vec4 p=iP*vec4(vec3((vec2(c)+.5)/vec2(z),texelFetch(D,c,0).r)*2.-1.,1.); return p.xyz/p.w; }
      void main(){ ivec2 z=textureSize(D,0), c=min(ivec2(gl_FragCoord.xy)*2,z-1); if(texelFetch(D,c,0).r>.99999){ gl_FragColor=vec4(1.); return; }
        vec3 p=vp(c,z);
        // take the side with the closer depth so normals do not break at object edges
        vec3 r=vp(c+ivec2(1,0),z)-p,l=p-vp(c-ivec2(1,0),z),t=vp(c+ivec2(0,1),z)-p,b=p-vp(c-ivec2(0,1),z);
        vec3 n=cross(abs(r.z)<abs(l.z)?r:l, abs(t.z)<abs(b.z)?t:b); float nl=length(n); if(!(nl>1e-12)){ gl_FragColor=vec4(1.); return; } n/=nl;
        float a=6.2831*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))), R=1.1, o=0., bias=.02+.004*abs(p.z);
        vec3 T=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))), B=cross(n,T);
        for(int i=0;i<14;i++){ float f=(float(i)+.5)/14., g=a+float(i)*2.39996;
          vec3 h=vec3(cos(g),sin(g),0.)*sqrt(1.-f*f)+vec3(0.,0.,f), s=p+(T*h.x+B*h.y+n*h.z)*R*mix(.15,1.,fract(f*7.31));
          vec4 q=P*vec4(s,1.); vec2 w=q.xy/q.w*.5+.5; if(w.x<0.||w.x>1.||w.y<0.||w.y>1.) continue; float zz=vp(ivec2(w*vec2(z)),z).z;
          o+=step(s.z+bias,zz)*smoothstep(0.,1.,R/max(abs(p.z-zz),1e-4)); }
        gl_FragColor=vec4(vec3(1.-o/14.),1.); }`, {D,iP,P});
    this.rays = quad(`varying vec2 vUv; uniform sampler2D D,C; uniform vec3 sunUv;
      void main(){ vec2 st=(sunUv.xy-vUv)/36.*.95, u=vUv+st*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); vec3 a=vec3(0.); float w=1.;
        for(int i=0;i<36;i++){ if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.) a+=step(.99999,texture2D(D,u).r)*min(texture2D(C,u).rgb,vec3(4.))*w; w*=.95; u+=st; }
        gl_FragColor=vec4(a/36.*sunUv.z,1.); }`, {D,C,sunUv});
    this.glow = quad(`varying vec2 vUv; uniform sampler2D C; void main(){ vec3 c=min(texture2D(C,vUv).rgb,vec3(12.)); float l=max(max(c.r,c.g),c.b); gl_FragColor=vec4(c*smoothstep(1.4,3.4,l),1.); }`,{C});
    this.comp = quad(`varying vec2 vUv; uniform sampler2D D,C,A,R,G; uniform mat4 iVP,pVP; uniform vec3 car; uniform vec2 px; uniform float uAo,uVol,uBlur,uGrade,shutter,time;
      vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;
        return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
      vec3 tent(float l){ vec2 o=px*4.*exp2(l)*.75; return (textureLod(G,vUv+o,l)+textureLod(G,vUv-o,l)+textureLod(G,vUv+o*vec2(1,-1),l)+textureLod(G,vUv-o*vec2(1,-1),l)).rgb*.25; }
      vec3 box(sampler2D t){ vec3 s=vec3(0.); for(int x=0;x<4;x++)for(int y=0;y<4;y++) s+=texture2D(t,vUv+(vec2(x,y)-1.5)*px*2.).rgb; return s/16.; }
      void main(){ float d=texture2D(D,vUv).r; vec4 w=iVP*vec4(vec3(vUv,d)*2.-1.,1.); w/=w.w; vec3 c=texture2D(C,vUv).rgb;
        if(uBlur>0.){ vec4 q=pVP*w; vec2 v=(vUv-(q.xy/q.w*.5+.5))*shutter*uBlur; float L=length(v); v*=min(1.,.045/max(L,1e-5));
          vec3 e=abs(w.xyz-car); v*=smoothstep(0.,.5,max(max(e.x-1.3,e.z-2.4),e.y-1.4)); // the player's car stays sharp
          float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; vec3 s=vec3(0.);
          for(int i=0;i<9;i++) s+=min(texture2D(C,vUv+v*((float(i)+j)/8.-.5)).rgb,vec3(8.)); c=s/9.; }
        if(uAo>0.){ float a=box(A).r; c*=mix(1.,a*a,uAo*exp(-length(w.xyz-cameraPosition)*.012)); }
        if(uVol>0.) c+=box(R)*vec3(1.,.8,.55)*.2*uVol;
        if(uGrade>0.) c+=(tent(0.)*.3+tent(1.)*.25+tent(2.)*.2+tent(3.)*.15+tent(4.)*.1)*.16*uGrade; // lens glow
        vec3 raw=c/(1.+max(max(c.r,c.g),c.b)*.25);
        vec3 g=aces(c*1.2); g=mix(g,min(raw,vec3(1.)),.2); float l=dot(g,vec3(.2126,.7152,.0722));
        g=mix(vec3(l),g,1.12); g+=mix(vec3(.002,.002,.003),vec3(.03,.008,-.03),smoothstep(0.,.8,l)); // blue shadows, orange highlights
        vec2 k=vUv-.5; g*=1.-dot(k,k)*.55;
        c=clamp(mix(raw,g,uGrade),0.,1.); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
        c+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453)-.5)*mix(.004,.022,uGrade); // film grain, which also prevents banding
        gl_FragColor=vec4(c,1.); }`,
      { D,C,A:{value:this.aoT.texture},R:{value:this.rayT.texture},G:{value:this.glowT.texture}, iVP:{value:new THREE.Matrix4()},pVP:{value:this.prev},car:{value:new THREE.Vector3()},px:{value:new THREE.Vector2()},
        uAo:U.ao,uVol:U.volumetric,uBlur:U.blur,uGrade:U.grade,shutter:{value:1},time:{value:0} });
    this.iP=iP; this.P=P; this.sunUv=sunUv; this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1); this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2)); this.q.frustumCulled=false; this.s=new THREE.Scene(); this.s.add(this.q);
  }
  setSize(w,h){ this.main.setSize(w,h); this.aoT.setSize(w>>1,h>>1); this.rayT.setSize(w>>1,h>>1); this.glowT.setSize(w>>2,h>>2); this.comp.uniforms.px.value.set(1/w,1/h); }
  pass(m,t){ this.q.material=m; this.r.setRenderTarget(t); this.r.render(this.s,this.cam); }
  render(scene,cam,carPos,dt,time){
    const u=this.comp.uniforms;
    this.r.setRenderTarget(this.main); this.r.clear(); this.r.render(scene,cam);
    this.iP.value.copy(cam.projectionMatrixInverse); this.P.value.copy(cam.projectionMatrix);
    this.vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse); if(this.first){ this.prev.copy(this.vp); this.first=false; }
    u.iVP.value.copy(this.vp).invert(); u.car.value.copy(carPos); u.shutter.value=dt>0?Math.min(2,(1/60)/dt)*1.6:0; u.time.value=time%10;
    if(on('ao')) this.pass(this.ao,this.aoT);
    if(on('volumetric')){ const f=cam.getWorldDirection(new THREE.Vector3()).dot(SUN), p=SUN.clone().multiplyScalar(400).add(cam.position).project(cam);
      this.sunUv.value.set(p.x*.5+.5,p.y*.5+.5,THREE.MathUtils.smoothstep(f,.3,.8)); this.pass(this.rays,this.rayT); }
    if(on('grade')) this.pass(this.glow,this.glowT);
    // cameraPosition inside a ShaderMaterial belongs to the camera drawing the quad, so set it to the game camera
    this.cam.position.copy(cam.position); this.cam.updateMatrixWorld();
    this.pass(this.comp,null); this.prev.copy(this.vp);
  }
}
