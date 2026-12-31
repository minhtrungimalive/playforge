import os,sys
from paths import RB,OUT
# Everyday people in their own clothes: python3 person.py <Rocketbox name> <out.glb> <m|f>
from motion import *
from base import get
n,out,sx=sys.argv[1:4]; bpy.ops.wm.read_factory_settings(use_empty=True); f,a,m=get(n); T=os.path.dirname(f)+'/../Textures/'; cleanarm(a)
bpy.ops.object.select_all(action='DESELECT'); m.select_set(True); bpy.context.view_layer.objects.active=m; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
# smooth the form: subdivide once, keep UV borders crisp
md=m.modifiers.new('S','SUBSURF'); md.levels=1; md.uv_smooth='PRESERVE_BOUNDARIES'; md.boundary_smooth='PRESERVE_CORNERS'
while m.modifiers[0].name!='S': bpy.ops.object.modifier_move_up(modifier='S')
bpy.ops.object.modifier_apply(modifier='S'); m.data.calc_loop_triangles(); print(n,len(m.data.loop_triangles))
for mt in m.data.materials:
    b=mt.name.split('.')[0]; k=b.split('_')[-1]; g=lambda s:(glob.glob(T+b+s+'.tga') or [None])[0]
    glmat(mt,base=g('_color'),nor=g('_normal'),alpha='opacity' in b,rough=.5 if k!='body' else .78); mt.name={'body':'Cloth','head':'Skin','opacity':'Hair'}[k]
r=Rig(a)
for nm,s,st in (('Idle','idle_breathe_01',2),('LookAround','idle_look_around_01',2),('Walk','walk_neutral_01',1),('Run','run_neutral_01',1),('Wave','wave_01',2),('Dance','dancing_cool',2)):
    try: r.bake(nm,*read(sx+'_'+s,st,300),abd=.03)
    except IndexError: print('missing',s)
a['speeds']=r.meta; export(out,[a,m])
