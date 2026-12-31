// Materials for realistic characters: scattering skin, two-sided hair, soft cloth.
import * as THREE from 'three';
const SKIN=`
  // skin: light soaks past the shadow edge and turns red (approximate subsurface scattering)
  {
    float nl=dot(geometryNormal,directLight.direction);
    vec3 wrap=vec3(.34,.13,.07);
    vec3 soft=clamp((vec3(nl)+wrap)/((1.+wrap)*(1.+wrap)),0.,1.)-clamp(nl,0.,1.);
    reflectedLight.directDiffuse+=max(soft,0.)*directLight.color*BRDF_Lambert(material.diffuseColor)*.8;
  }`;
export function dressReal(o,renderer){
  const m=o.material,n=m.name.replace(/\.\d+$/,''),an=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  for(const k of['map','normalMap','roughnessMap'])if(m[k])m[k].anisotropy=an;
  if(n.startsWith('Hair')){ // two passes: a solid alpha-cut core keeps depth correct
    m.transparent=false;m.alphaTest=.42;m.alphaToCoverage=true;m.side=THREE.DoubleSide;m.roughness=.46;m.metalness=0;m.envMapIntensity=.55;o.receiveShadow=true;
    o.customDepthMaterial=undefined;return}
  if(n==='Skin'){
    m.metalness=0;m.envMapIntensity=.75;if(m.normalScale)m.normalScale.set(1.1,1.1);
    if(!m.roughnessMap)m.roughness=.52;
    m.onBeforeCompile=s=>{
      // broken highlights at pore scale
      s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        #ifdef USE_MAP
        {vec2 q=floor(vMapUv*1500.);float h=fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);roughnessFactor=clamp(roughnessFactor+(h-.5)*.16,.3,1.);}
        #endif`)
      .replace('#include <lights_physical_pars_fragment>',THREE.ShaderChunk.lights_physical_pars_fragment.replace(/(void RE_Direct_Physical\([\s\S]*?\{)/,`$1\n#define SKIN_IN\n${SKIN}`));
    };m.customProgramCacheKey=()=>'da';return}
  if(n==='Cloth'){m.roughness=.82;m.metalness=0;m.envMapIntensity=.7;if(m.normalScale)m.normalScale.set(1.25,1.25);return}
  if(n==='Outfit'){m.envMapIntensity=1.15;if(m.normalScale)m.normalScale.set(1,1)}
}

// Two-pass hair: the solid pass writes depth, the soft pass covers strand edges. No jagged edges, no sorting errors.
export function hairPass(root){
  const L=[];root.traverse(o=>{if(o.isMesh&&o.material.name.startsWith('Hair'))L.push(o)});
  for(const o of L){const c=o.clone();c.material=o.material.clone();c.material.onBeforeCompile=o.material.onBeforeCompile;Object.assign(c.material,{transparent:true,alphaTest:.03,alphaToCoverage:false,depthWrite:false});c.castShadow=false;c.renderOrder=2;if(o.isSkinnedMesh)c.bind(o.skeleton,o.bindMatrix);o.parent.add(c)}
}
