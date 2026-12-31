import os,sys
from paths import RB,OUT
import bpy,sys
from look import stage,shot
f=sys.argv[1]; bpy.ops.wm.open_mainfile(filepath=f'{OUT}{f}.blend'); O=bpy.data.objects; a=[o for o in O if o.type=='ARMATURE'][0]
stage(380,560,10)
for i,sp in enumerate(sys.argv[2:]):
    n,fr,v=sp.split(':'); 
    for t in a.animation_data.nla_tracks: t.mute=t.name!=n
    bpy.context.scene.frame_set(int(fr)); P={'f':(-1.3,-4.2,1.2),'s':(4.3,-.9,1.1),'b':(2,3.9,1.4)}[v]; shot(P,(0,0,.93),85,f'{OUT}m_{i:02d}.png')
