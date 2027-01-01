// THE FIRST MINUTE. Teaches by asking for one action at a time and waiting until the player has done it, instead of a wall
// of text before play. A game adds `teach:[steps]` to its object and the Runner does the rest; see references/first-minute.md.
//   step = { say:'Hold and drag to run',           what to ask for, 2 to 6 words if you can
//            until:(S,events,input,t)=>bool,       true once the player has DONE it (not merely read it)
//            when:(S)=>bool,                       optional: only ask once the situation has come up
//            at:(S)=>({x,y}),                      optional: a point in the world to point at
//            praise:'Good!' }                      optional: shown for a moment when done
// Pure logic, no drawing: playtest.mjs checks that a bot finishes the lesson and that doing nothing never does.
export function teach(steps,{seen=false,onDone}={}){ let i=seen?steps.length:0, t=0, cheer=0, armed=false;
  return { get active(){ return i<steps.length; }, get index(){ return i; },
    skip(){ i=steps.length; onDone?.(); },
    // call once per rule step; returns what to show: {text, at, ok, nag} or null
    update(S,events,input,dt){ if(i>=steps.length) return null; const s=steps[i];
      if(cheer>0){ cheer-=dt; if(cheer<=0){ i++; t=0; armed=false; if(i>=steps.length) onDone?.(); } return s.praise?{text:s.praise,ok:true,at:s.at?.(S)}:null; }
      if(!armed){ if(s.when&&!s.when(S)) return null; armed=true; } t+=dt;   // once the situation has come up, keep asking until it is done
      if(s.until(S,events,input,t)){ cheer=s.praise?.9:1e-6; return s.praise?{text:s.praise,ok:true,at:s.at?.(S)}:null; }
      return { text:s.say, at:s.at?.(S), nag:t>8 }; } }; }
// Draws the prompt: a pill near the bottom of the screen, and a bouncing arrow over the point it talks about.
export function drawPrompt(g,v,p,t,font='"Be Vietnam Pro",Roboto,system-ui,sans-serif'){ if(!p||!p.text) return; const cx=(v.x0+v.x1)/2, y=v.y1-Math.min(150,(v.y1-v.y0)*.24), size=p.nag?24:21; g.save(); g.font=`800 ${size}px ${font}`; g.textAlign='center'; g.textBaseline='middle';
  const w=Math.min(v.x1-v.x0-24,g.measureText(p.text).width+36), pulse=p.nag?1+.04*Math.sin(t*7):1; g.translate(cx,y); g.scale(pulse,pulse); g.fillStyle=p.ok?'#1f6b3fee':'#101418e6'; g.beginPath(); g.roundRect(-w/2,-22,w,44,22); g.fill(); g.lineWidth=2; g.strokeStyle=p.ok?'#8affb0':'#ffffff55'; g.stroke(); g.fillStyle='#fff'; g.fillText(p.text,0,1,w-24); g.restore();
  if(p.at&&!p.ok){ const b=Math.sin(t*6)*6; g.save(); g.translate(p.at.x,p.at.y-34+b); g.fillStyle='#ffe27a'; g.strokeStyle='#000a'; g.lineWidth=3; g.beginPath(); g.moveTo(0,14); g.lineTo(-11,-6); g.lineTo(11,-6); g.closePath(); g.stroke(); g.fill(); g.restore(); } }
