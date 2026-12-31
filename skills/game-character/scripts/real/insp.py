import os,sys
from paths import RB,OUT
import bpy,sys,glob,os,math
from mathutils import Vector
R=RB
def load(n):
    f=glob.glob(R+f'Assets/Avatars/*/{n}/Export/{n}.fbx')[0]; o0=set(bpy.data.objects)
    bpy.ops.wm.fbx_import(filepath=f); return f,[o for o in bpy.data.objects if o not in o0]
if __name__=='__main__':
    for n in sys.argv[1:]:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        f,obs=load(n); print('==',n)
        for o in obs:
            if o.type=='MESH':
                o.data.calc_loop_triangles(); print(' mesh',o.name,len(o.data.vertices),len(o.data.loop_triangles),[m.name for m in o.data.materials],'dims',[round(x,2) for x in o.dimensions],'scale',o.scale[:],'sk',o.data.shape_keys and len(o.data.shape_keys.key_blocks))
            elif o.type=='ARMATURE': print(' arm',o.name,len(o.data.bones),o.scale[:],[b.name for b in o.data.bones][:90])
        for t in sorted(glob.glob(os.path.dirname(f)+'/../Textures/*')):
            i=bpy.data.images.load(t); print('  ',os.path.basename(t),i.size[:],i.channels)
