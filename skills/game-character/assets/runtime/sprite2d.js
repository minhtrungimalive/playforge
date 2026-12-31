// Plays sprite sheets exported by sprites.mjs on a 2D canvas. The anchor is the feet: draw at (x, y) on the ground.
// const c = new Sprite2D(await loadImage('ti.png'), meta); every frame: c.play('Run'); c.update(dt); c.draw(g,x,y,{flip,scale,dir})
export const loadImage=src=>new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=no; i.src=src; });
export class Sprite2D{
  constructor(img,meta){ this.img=img; this.m=meta; this.t=0; this.name=Object.keys(meta.clips)[0]; }
  play(n,speed=1){ this.speed=speed; if(this.name!==n&&this.m.clips[n]){ this.name=n; this.t=0; } return this; }
  update(dt){ this.t+=dt*(this.speed??1); }
  get done(){ const c=this.m.clips[this.name]; return !c.loop&&this.t*c.fps>=c.frames; }
  locomotion({vx,ground,vy=0}){ const p=Math.abs(vx)/this.m.pixelsPerMeter, r=this.m.clips.Run, k=r?.speed||4; if(!ground) this.play(vy<0||!this.m.clips.Fall?'Jump':'Fall'); else if(p<.15) this.play('Idle'); else this.play('Run',Math.min(2.4,Math.max(.6,p/k))); } // vx in pixels per second at scale 1, vy > 0 is falling
  // dir: angle (radians) of travel on screen, 0 = down towards the viewer, for sheets with 4 or 8 directions
  draw(g,x,y,{flip=false,scale=1,dir=0}={}){ const c=this.m.clips[this.name], N=this.m.cell, i=Math.floor(this.t*c.fps), f=c.loop?((i%c.frames)+c.frames)%c.frames:Math.min(c.frames-1,i), d=((Math.round(dir/(2*Math.PI)*this.m.dirs)%this.m.dirs)+this.m.dirs)%this.m.dirs; g.save(); g.translate(Math.round(x),Math.round(y)); g.scale(flip?-scale:scale,scale); g.imageSmoothingEnabled=this.m.style!=='pixel'; g.drawImage(this.img,f*N,c.rows[d]*N,N,N,-N*this.m.anchor[0],-N*this.m.anchor[1],N,N); g.restore(); }
}
