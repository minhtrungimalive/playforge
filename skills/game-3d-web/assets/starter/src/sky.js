// 5+6. HDRI SKY and SOFT SHADOWS: an HDR sunset sky lights the whole scene, the sun casts soft shadows.
import * as THREE from 'three';
export const SUN = new THREE.Vector3(-.16,.26,-1).normalize(); // low, ahead, slightly to the side: long shadows and sun rays
export class Sky {
  constructor(renderer, scene, tNoise, { day=0 }={}){ this.day=day; // 0 = sunset, 1 = daytime. To move the sun: SUN.set(...).normalize() before creating the Sky
    this.scene=scene;
    this.mat = new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false, uniforms:{ sun:{value:SUN}, tNoise:{value:tNoise}, disc:{value:0}, day:{value:day} },
      vertexShader:`varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`varying vec3 d; uniform vec3 sun; uniform sampler2D tNoise; uniform float disc,day;
        void main(){ vec3 r=normalize(d); float h=max(r.y,0.), s=max(dot(r,sun),0.);
          vec3 c=mix(vec3(1.05,.6,.36), vec3(.12,.22,.42), smoothstep(0.,.5,h)); c=mix(c,mix(vec3(.46,.70,.98),vec3(.05,.20,.62),smoothstep(0.,.55,h)),day);
          vec2 p=r.xz/(h+.16)*.075; vec2 wp=p+(texture2D(tNoise,p*1.7).rg-.5)*.09, ld=normalize(sun.xz)*.022; // clouds bend with the wind
          float cl=texture2D(tNoise,wp).r*.62+texture2D(tNoise,wp*3.1).g*.28+texture2D(tNoise,wp*7.3).g*.1, c2=texture2D(tNoise,wp+ld).r*.62+texture2D(tNoise,wp*3.1+ld*3.1).g*.38;
          float den=smoothstep(.46+.1*day,.74+.06*day,cl), rim=smoothstep(-.02,.13,cl-c2);          // cloud edges glow on the sun side
          vec3 lit=mix(vec3(.34,.30,.36),vec3(2.2,1.15,.6),clamp(rim+pow(s,6.)*.5,0.,1.)*(.35+.65*pow(s,1.5)));
          lit=mix(lit,mix(vec3(.55,.62,.74),vec3(1.5,1.46,1.4),clamp(rim+.35,0.,1.)),day);
          c=mix(c,lit,den*.9*smoothstep(.015,.16,h));
          c+=vec3(1.7,.85,.35)*pow(s,10.)*(1.-.8*day)+vec3(3.5,2.2,1.1)*pow(s,160.)+disc*vec3(30.,20.,11.)*smoothstep(.9994,.9998,s);
          if(r.y<0.) c=mix(c,vec3(.12,.1,.1),smoothstep(0.,-.15,r.y));
          gl_FragColor=vec4(c,1.); }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(500,48,24), this.mat); this.dome.frustumCulled=false; this.dome.renderOrder=-1;
    // Bake the sky into an environment map. Leave out the sun disc to avoid white speckles.
    const tmp = new THREE.Scene(); tmp.add(this.dome);
    const pm = new THREE.PMREMGenerator(renderer); this.env = pm.fromScene(tmp,0,1,1000).texture;
    this.mat.uniforms.disc.value=1; scene.add(this.dome);
    this.hemi = new THREE.HemisphereLight(0xdfeeff,0x8a8f99,2.2); scene.add(this.hemi);
    const l = this.sun = new THREE.DirectionalLight(0xffffff,1); scene.add(l, l.target);
    l.shadow.mapSize.set(2048,2048); l.shadow.radius=3.5; l.shadow.bias=-.0004; l.shadow.normalBias=.05;
    this.pm = pm; Object.assign(l.shadow.camera,{ left:-26,right:26,top:34,bottom:-20,near:1,far:170 });
  }
  apply(sky, shadow){
    const s=this.scene; this.dome.visible=sky; s.environment=sky?this.env:null; s.environmentIntensity=.75;
    s.background = sky ? null : new THREE.Color(0x8fc1dd);
    s.fog = new THREE.FogExp2(sky?(this.day>.5?0xa8cfe6:0xc99a7a):0x9cc6dc, sky?.0042:.004);
    this.hemi.intensity = sky?.22+.5*this.day:2.2; this.sun.color.set(sky?(this.day>.5?0xffe9c8:0xffb877):0xffffff); this.sun.intensity=sky?5.5:1; this.sun.castShadow=shadow;
  }
  // Capture the actual street as the car's reflection: the body mirrors houses, trees and real sky instead of an empty sky
  bakeStreet(position){ this.mat.uniforms.disc.value=0; this.street?.dispose(); this.street=this.pm.fromScene(this.scene,0,.2,600,{ position }); this.mat.uniforms.disc.value=1; return this.street.texture; }
  follow(cam, x, z, center=false){ // center: shadows stay around the character (third-person games); by default they reach ahead of the car
    this.dome.position.copy(cam.position);
    const l=this.sun, step=54/2048, q=v=>Math.round(v/step)*step; // snap to texels so shadows do not shimmer
    l.target.position.set(center?q(x):0,0,q(center?z:z-16)); l.position.copy(l.target.position).addScaledVector(SUN,95);
  }
}
