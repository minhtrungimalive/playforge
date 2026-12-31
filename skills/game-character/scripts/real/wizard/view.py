import os,sys
sys.path[:0]=[os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from paths import RB,OUT
import bpy,sys,glob
sys.argv=sys.argv; from look import stage,shot,mats
import materials as M
f=sys.argv[1]; bpy.ops.wm.open_mainfile(filepath=f'{OUT}{f}.blend'); M.build() if len(sys.argv)<4 or sys.argv[3]!='nomat' else None
import look
O=bpy.data.objects
hd=[o for o in O if o.type=='MESH' and o.name.startswith('m009')][0]; bd=[o for o in O if o.type=='MESH' and o.name.startswith('m021')][0]
look.mats(RB+'Assets/Avatars/Adults/Male_Adult_05/Export/x',[hd]); look.mats(RB+'Assets/Avatars/Professions/Sports_Male_01/Export/x',[bd])
for m in hd.data.materials:
    pass   # this head already has its own beard; M.face(m) would paint another
M.hair()
import bmesh
for o,keep in((hd,lambda f:f.material_index>0),(bd,lambda f:f.material_index==0 and abs(f.calc_center_median().x)>.50)):
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[x for x in bm.faces if not keep(x)],context='FACES'); bm.to_mesh(o.data); bm.free()
for n in('col',): O[n].hide_render=True
stage(620,900,24); V={'a':((-1.1,-4.4,1.25),(0,0,.95),88),'b':((1.9,3.9,1.4),(0,0,.95),88),'c':((-.45,-1.6,1.55),(0,0,1.42),70),'d':((-.10,-1.0,1.70),(0,0,1.69),95)}
for k in sys.argv[2]: shot(*V[k],f'{OUT}v_{k}.png')
