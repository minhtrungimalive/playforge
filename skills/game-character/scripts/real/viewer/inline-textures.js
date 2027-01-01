// Decodes the pictures inside a GLB straight from their bytes. The stock loader goes through blob: addresses,
// which sandboxed previews (in-app file viewers, some embeds) refuse, leaving every textured model plain white.
import * as THREE from 'three';
const FILTER={9728:THREE.NearestFilter,9729:THREE.LinearFilter,9984:THREE.NearestMipmapNearestFilter,9985:THREE.LinearMipmapNearestFilter,9986:THREE.NearestMipmapLinearFilter,9987:THREE.LinearMipmapLinearFilter}, WRAP={33071:THREE.ClampToEdgeWrapping,33648:THREE.MirroredRepeatWrapping,10497:THREE.RepeatWrapping};
const viaImage=blob=>new Promise((ok,no)=>{ const r=new FileReader; r.onerror=no; r.onload=()=>{ const i=new Image; i.onload=()=>ok(i); i.onerror=no; i.src=r.result; }; r.readAsDataURL(blob); });
export function inlineTextures(loader){ loader.register(parser=>({ name:'EXT_texture_webp',      // takes the place of the built-in plugin of the same name, and also serves PNG and JPEG
  async loadTexture(i){ const j=parser.json, t=j.textures[i], im=j.images[t.extensions?.EXT_texture_webp?.source??t.source], blob=new Blob([await parser.getDependency('bufferView',im.bufferView)],{type:im.mimeType}); let pic;
    try{ pic=await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'}); }catch{ try{ pic=await createImageBitmap(blob); }catch{ pic=await viaImage(blob); } }
    const tex=new THREE.Texture(pic), s=(j.samplers||[])[t.sampler]||{}; tex.flipY=false; tex.name=t.name||im.name||''; tex.magFilter=FILTER[s.magFilter]||THREE.LinearFilter; tex.minFilter=FILTER[s.minFilter]||THREE.LinearMipmapLinearFilter; tex.wrapS=WRAP[s.wrapS]||THREE.RepeatWrapping; tex.wrapT=WRAP[s.wrapT]||THREE.RepeatWrapping; tex.needsUpdate=true; return tex; } })); return loader; }
