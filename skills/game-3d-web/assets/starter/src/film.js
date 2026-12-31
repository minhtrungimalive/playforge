// Film script: one line per shot. Change this array and you have another film.
//   dur: seconds   speed: m/s   z: starting point (m, negative is forward; empty = continue from the previous shot)   x: lane
//   cam(t,S): camera position, look-at point, fov. S.x, S.z is the car position. The car faces -z.
const ease=k=>k*k*(3-2*k), mix=(a,b,k)=>a+(b-a)*ease(Math.min(1,Math.max(0,k)));
const hand=(t,a=.012)=>[Math.sin(t*2.3)*a+Math.sin(t*5.1)*a*.4, Math.sin(t*3.1+1)*a]; // light hand-held shake
//   keep: width (m) around the hero's lane that must stay clear, wide enough that the camera never passes through a car
//   behind: street segments built behind the car. 4 when the camera looks back, 1 when it looks ahead.
export const SHOTS=[
  { dur:3.2, speed:15, z:-20, x:1.75, keep:4.4, cam:(t,S)=>{ const h=hand(t),k=t/3.2; return { pos:[S.x+mix(-3.1,-1.2,k)+h[0],.6+h[1],S.z+mix(6.6,6.2,k)], look:[S.x-.1,.8,S.z-1], fov:46 }; } },
  { dur:2.4, speed:17, z:-200, x:1.75, keep:4.6, cam:(t,S)=>{ const h=hand(t,.018),k=t/2.4; return { pos:[S.x-3+h[0],.45+h[1],S.z+mix(3.4,2.5,k)], look:[S.x-.6,.42,S.z+mix(1.2,.6,k)], fov:44 }; } },
  { dur:3.0, speed:14, z:-390, x:1.75, keep:4.6, behind:4, cam:(t,S)=>{ const h=hand(t),k=t/3; return { pos:[S.x+mix(-3.4,2.6,k)+h[0],.85+h[1],S.z-mix(6.6,7,k)], look:[S.x,.75,S.z-.6], fov:44 }; } },
  { dur:3.4, speed:19, z:-630, x:1.75, cam:(t,S)=>{ const k=t/3.4; return { pos:[S.x*.7,mix(1.2,6.2,k),S.z+mix(6.4,11,k)], look:[S.x*.6,mix(.9,.8,k),S.z-mix(5,7,k)], fov:48 }; } },
];
export const filmLength=SHOTS.reduce((a,s)=>a+s.dur,0);
export function shotAt(T){ for(const shot of SHOTS){ if(T<shot.dur) return { shot, t:T }; T-=shot.dur; } return null; }
