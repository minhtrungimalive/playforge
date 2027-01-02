import os,sys
sys.path[:0]=[os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from paths import RB,OUT
from motion import *
# Stage 4 for the mage: bones for robe, hood tail and staff, clips, GLB.
B=OUT; bpy.ops.wm.open_mainfile(filepath=B+'s3.blend'); O=bpy.data.objects; G0=np.load(OUT+'staff.npy')
arms=[o for o in O if o.type=='ARMATURE']
a=[x for x in arms if abs((x.matrix_world@x.data.bones['Bip01 Neck'].matrix_local).translation.z-1.521)<.004][0]
for x in arms:
    if x!=a: O.remove(x)
cleanarm(a); a.name='Skeleton'
addbones(a,[('S_F',(0,-.13,.95),(0,-.15,.60),'Bip01 Pelvis'),('S_B',(0,.13,.95),(0,.15,.60),'Bip01 Pelvis'),('S_L',(.16,.01,.95),(.18,.01,.60),'Bip01 Pelvis'),('S_R',(-.16,.01,.95),(-.18,.01,.60),'Bip01 Pelvis'),
 ('K1',(0,.15,1.50),(0,.165,1.34),'Bip01 Spine2'),('K2',(0,.165,1.34),(0,.18,1.17),'K1'),('K3',(0,.18,1.17),(0,.185,1.0),'K2'),
 ('H1',(0,.085,1.585),(0,.09,1.57),'Bip01 Head'),('H2',(0,.09,1.57),(0,.095,1.555),'H1'),('H3',(0,.095,1.555),(0,.10,1.54),'H2'),
 ('Staff',tuple(G0),tuple(G0+np.array([0,0,.3])),'Bip01 R Hand')])
M_=[O[n] for n in('outfit','face','base_hair','hair')]
for o in M_: o.parent=a; m=o.modifiers.new('A','ARMATURE'); m.object=a
def one(o,n,**k): m=bpy.data.materials.new(n); glmat(m,**k); o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index',[0]*len(o.data.polygons))
T=RB+'Assets/Avatars/Adults/Male_Adult_05/Textures/m009_'
one(O['outfit'],'Outfit',base=B+'g_base.png',nor=B+'g_nor.png',orm=B+'g_orm.png'); one(O['face'],'Skin',base=B+'h_base.png',nor=T+'head_normal.tga',rough=.5); one(O['base_hair'],'Hair',base=T+'opacity_color.tga',alpha=True,rough=.45); one(O['hair'],'Hair2',base=B+'hair.png',alpha=True,rough=.45)
class Mage(Keyed):
    """Adds to the warrior's cloth and springs: the staff stays upright in the right hand, with its foot never below the ground, and the fingers close round it."""
    LEN=1.0   # shaft below the grip
    def __init__(s,keys=None,lean=.22,curl=1.15): super().__init__(keys); s.lean=lean; s.curl=curl
    def __call__(s,P,i,n,fps,r):
        s.pose(P,i/fps,r); super().__call__(P,i,n,fps,r); hand=P['Bip01 R Hand']; grip=hand@(r.R['Bip01 R Hand'].inverted()@Vector(G0)); fore=(hand.translation-P['Bip01 R Forearm'].translation).normalized()
        d=(Vector((0,0,1))+Vector((fore.x,fore.y,0))*s.lean).normalized(); foot=grip.z-s.LEN*d.z
        if foot<.012: grip=grip+d*((.012-foot)/d.z)                       # the hand slides down the shaft instead of pushing it into the ground
        P['Staff']=Matrix.LocRotScale(grip,Vector((0,0,1)).rotation_difference(d)@r.R['Staff'].to_quaternion(),None)
        for b in r.order:
            if ' R Finger' in b:
                p=r.par[b]; M=P[p]@(r.R[p].inverted()@r.R[b]); k=s.curl*(.45 if 'Finger0' in b else 1)*(.75 if b[-2:].isdigit() and b[-1]=='2' else 1)
                P[b]=Matrix.LocRotScale(M.translation,M.to_quaternion()@Quaternion((0,0,1),-k),None)
r=Rig(a); CL=[('Idle','m_idle_breathe_01',1,.08,1),('LookAround','m_idle_look_around_01',2,.08,1),('Walk','m_walk_neutral_01',1,.10,1),('Run','m_run_neutral_01',1,.10,1),
    ('CastStorm','m_cheer_04',1,.04,0,40,130),('CastNova','m_cheer_05',1,.04,0,60,100),('CastFocus','m_cheer_03',1,.04,0,0,110)]   # last two numbers: first frame and length taken from the captured clip
only=sys.argv[1].split(',') if len(sys.argv)>1 else None
for nm,src,st,ab,lp,*cut_ in CL:
    if only and nm not in only: continue
    r.bake(nm,*read(src,st,*([cut_[1],cut_[0]] if cut_ else [])),extra=Mage(),abd=ab,loop=lp)
BOLT=dict(len=.5,raise_=[(0,0),(.12,-22),(.22,-64),(.5,0)],elbow=[(0,0),(.12,-72),(.22,-10),(.5,0)],twist=[(0,0),(.12,-14),(.22,16),(.5,0)],lean=[(0,0),(.22,8),(.5,0)])   # a quick thrust of the staff for the basic shot
if not only or 'Bolt' in only: r.bake('Bolt',*read('m_idle_breathe_01',1,15),extra=Mage(BOLT,lean=1.1),abd=.08,loop=0)
a['speeds']=r.meta; bpy.ops.wm.save_as_mainfile(filepath=B+'s4.blend'); export(OUT+'mage_raw.glb',[a]+M_)
