import os,sys
sys.path[:0]=[os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from paths import RB,OUT
from motion import *
B=OUT; bpy.ops.wm.open_mainfile(filepath=B+'s3.blend'); O=bpy.data.objects
arms=[o for o in O if o.type=='ARMATURE']; a=arms[1] if len(arms)>1 else arms[0]
# m024 skeleton: the neck is at height 1.521
a=[x for x in arms if abs((x.matrix_world@x.data.bones['Bip01 Neck'].matrix_local).translation.z-1.521)<.004][0]
for x in arms:
    if x!=a: O.remove(x)
cleanarm(a); a.name='Skeleton'
addbones(a,[('S_F',(0,-.13,.95),(0,-.15,.60),'Bip01 Pelvis'),('S_B',(0,.13,.95),(0,.15,.60),'Bip01 Pelvis'),('S_L',(.16,.01,.95),(.18,.01,.60),'Bip01 Pelvis'),('S_R',(-.16,.01,.95),(-.18,.01,.60),'Bip01 Pelvis'),
 ('K1',(-.075,.15,1.50),(-.085,.165,1.30),'Bip01 Spine2'),('K2',(-.085,.165,1.30),(-.10,.18,1.09),'K1'),('K3',(-.10,.18,1.09),(-.115,.185,.88),'K2'),
 ('H1',(0,.12,1.80),(0,.14,1.65),'Bip01 Head'),('H2',(0,.14,1.65),(0,.145,1.51),'H1'),('H3',(0,.145,1.51),(0,.15,1.36),'H2')])
M_=[O[n] for n in('outfit','face','base_hair','hair')]
for o in M_: o.parent=a; m=o.modifiers.new('A','ARMATURE'); m.object=a
def one(o,n,**k): m=bpy.data.materials.new(n); glmat(m,**k); o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index',[0]*len(o.data.polygons))
T=RB+'Assets/Avatars/Adults/Male_Adult_10/Textures/m024_'
one(O['outfit'],'Outfit',base=B+'g_base.png',nor=B+'g_nor.png',orm=B+'g_orm.png'); one(O['face'],'Skin',base=B+'h_base.png',nor=T+'head_normal.tga',rough=.5); one(O['base_hair'],'Hair',base=T+'opacity_color.tga',alpha=True,rough=.45); one(O['hair'],'Hair2',base=B+'hair.png',alpha=True,rough=.42)
r=Rig(a); w=Warrior()
for nm,src,st,ab,lp in(('Idle','m_idle_breathe_01',1,.13,1),('LookAround','m_idle_look_around_01',2,.13,1),('Walk','m_walk_neutral_01',1,.16,1),('Run','m_run_neutral_01',1,.12,1),('RunFast','m_run_fast_01',1,.12,1)):
    r.bake(nm,*read(src,st),extra=w,abd=ab,loop=lp)
a['speeds']=r.meta; bpy.ops.wm.save_as_mainfile(filepath=B+'s4.blend'); export(OUT+'warrior_raw.glb',[a]+M_)
