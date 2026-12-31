// Materials shared by every scene: worn surfaces and light through leaves
import * as THREE from 'three';
import { U } from './fx.js';
import { rng } from './noise.js';
import { SUN } from './sky.js';

// Dirt, stains and fading in world coordinates
export function weather(mat,tNoise,tNorm){ mat.onBeforeCompile=s=>{ Object.assign(s.uniforms,{tNoise:{value:tNoise},tNorm:{value:tNorm},uNoise:U.noise,uNormal:U.normal});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;').replace('#include <project_vertex>',`#include <project_vertex>
    { vec4 w=vec4(transformed,1.); vec3 m=objectNormal;
    #ifdef USE_INSTANCING
      w=instanceMatrix*w; m=mat3(instanceMatrix)*(m/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
    #endif
    vWP=(modelMatrix*w).xyz; vWN=normalize(mat3(modelMatrix)*m); }`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN; uniform sampler2D tNoise,tNorm; uniform float uNoise,uNormal; vec2 wuv;')
   .replace('#include <color_fragment>',`#include <color_fragment>
    { vec3 an=abs(vWN); wuv=an.y>.6?vWP.xz:(an.x>an.z?vWP.zy:vWP.xy);
      float a=texture2D(tNoise,wuv/9.).r, b=texture2D(tNoise,wuv/2.7).g, str=texture2D(tNoise,vec2(wuv.x/1.3,wuv.y/26.)).g;
      float g=mix(.42,1.08,smoothstep(.15,.75,a*.5+b*.25+str*.35)); g*=mix(.62,1.,smoothstep(0.,2.2,vWP.y));
      vec3 c=diffuseColor.rgb; c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.72)*.8*g; diffuseColor.rgb=mix(diffuseColor.rgb,c,uNoise); }`)
   .replace('#include <normal_fragment_maps>',`{ vec3 nm=texture2D(tNorm,wuv/2.2).xyz*2.-1.; vec3 up=abs(vWN.y)>.6?vec3(0,0,1):vec3(0,1,0), T=normalize(cross(up,vWN));
      vec3 wn=normalize(vWN+(T*nm.x+up*nm.y)*.55*uNormal); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`); }; return mat; }

function leafTexture(){ const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d'), r=rng(5);
  for(let i=0;i<95;i++){ const a=r()*6.283,q=Math.sqrt(r())*102, l=32+r()*34; x.save(); x.translate(128+Math.cos(a)*q,128+Math.sin(a)*q); x.rotate(r()*6.283);
    x.fillStyle=`hsl(${84+r()*34} ${30+r()*16}% ${l*.62}%)`; x.beginPath(); x.ellipse(0,0,15,6.5,0,0,6.283); x.fill(); x.restore(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }

// 8. SUBSURFACE SCATTERING (cheap version): light comes through leaves when looking into the sun
export function leafMaterial(){ const m=new THREE.MeshStandardMaterial({ map:leafTexture(), alphaTest:.45, side:THREE.DoubleSide, roughness:.75, envMapIntensity:.6 });
  m.onBeforeCompile=s=>{ s.uniforms.uSss=U.sss; s.uniforms.uSunV={value:SUN};
    s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(position*.4+vec3(0.,.8,.0));');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uSss; uniform vec3 uSunV;')
     .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
     .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      { vec3 L=normalize((viewMatrix*vec4(uSunV,0.)).xyz); float t=pow(saturate(dot(-geometryViewDir,L)),3.)*.9+.18;
        float lit=1.;
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          lit=.35+.65*saturate(dot(reflectedLight.directDiffuse,vec3(1.))*3.);
        #endif
        reflectedLight.directDiffuse+=pow(diffuseColor.rgb,vec3(.8))*vec3(1.2,1.05,.38)*t*lit*1.5*uSss; }`); }; return m; }

