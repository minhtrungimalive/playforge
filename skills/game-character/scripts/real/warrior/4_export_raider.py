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
SW=np.load(OUT+'sword.npy'); G0=None
addbones(a,[('Sword',tuple(SW[0]),tuple(SW[0]+SW[1]*.3),'Bip01 R Hand'),('S_F',(0,-.13,.95),(0,-.15,.60),'Bip01 Pelvis'),('S_B',(0,.13,.95),(0,.15,.60),'Bip01 Pelvis'),('S_L',(.16,.01,.95),(.18,.01,.60),'Bip01 Pelvis'),('S_R',(-.16,.01,.95),(-.18,.01,.60),'Bip01 Pelvis'),
 ('K1',(-.075,.15,1.50),(-.085,.165,1.30),'Bip01 Spine2'),('K2',(-.085,.165,1.30),(-.10,.18,1.09),'K1'),('K3',(-.10,.18,1.09),(-.115,.185,.88),'K2'),
 ('H1',(0,.12,1.80),(0,.14,1.65),'Bip01 Head'),('H2',(0,.14,1.65),(0,.145,1.51),'H1'),('H3',(0,.145,1.51),(0,.15,1.36),'H2')])
M_=[O[n] for n in('outfit','face','base_hair','hair')]
for o in M_: o.parent=a; m=o.modifiers.new('A','ARMATURE'); m.object=a
def one(o,n,**k): m=bpy.data.materials.new(n); glmat(m,**k); o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index',[0]*len(o.data.polygons))
T=RB+'Assets/Avatars/Adults/Male_Adult_10/Textures/m024_'
one(O['outfit'],'Outfit',base=B+'g_base.png',nor=B+'g_nor.png',orm=B+'g_orm.png'); one(O['face'],'Skin',base=B+'h_base.png',nor=T+'head_normal.tga',rough=.5); one(O['base_hair'],'Hair',base=T+'opacity_color.tga',alpha=True,rough=.45); one(O['hair'],'Hair2',base=B+'hair.png',alpha=True,rough=.42)
r=Rig(a); w=Warrior()

# ---- a fighter: sword in the right hand, and strikes made with shoulder, elbow, wrist and a turn of the body
# Angles are in degrees about the world axes of a figure that faces -Y: X leans (+ forward) and lifts arms (- forward), Z turns (- to its right), Y swings an arm out.
KEYS={
 'Slash':dict(len=1.15,twist=[(0,0),(.40,-32),(.58,38),(.82,18),(1.15,0)],lean=[(0,0),(.40,-7),(.58,24),(.85,9),(1.15,0)],raise_=[(0,0),(.38,-155),(.50,-150),(.60,-38),(.85,-14),(1.15,0)],elbow=[(0,0),(.38,-88),(.50,-72),(.60,-6),(.85,-22),(1.15,0)],
              out=[(0,0),(.38,20),(.60,-14),(1.15,0)],wrist=[(0,0),(.40,38),(.58,-58),(.85,-18),(1.15,0)],left=[(0,0),(.40,-22),(.58,30),(1.15,0)]),
 'Cut':dict(len=1.15,twist=[(0,0),(.40,34),(.58,-42),(.82,-16),(1.15,0)],lean=[(0,0),(.40,4),(.58,14),(1.15,0)],raise_=[(0,0),(.38,-82),(.58,-74),(.85,-24),(1.15,0)],elbow=[(0,0),(.38,-96),(.58,-10),(.85,-26),(1.15,0)],
              out=[(0,0),(.38,-64),(.58,30),(.85,12),(1.15,0)],wrist=[(0,0),(.40,-62),(.58,-82),(.85,-30),(1.15,0)],left=[(0,0),(.40,26),(.58,-18),(1.15,0)]),
 'Hit':dict(len=.5,twist=[(0,0),(.1,14),(.5,0)],lean=[(0,0),(.1,-16),(.5,0)],raise_=[(0,0),(.12,-30),(.5,0)],elbow=[(0,0),(.12,-40),(.5,0)],out=[(0,0),(.12,22),(.5,0)],wrist=[(0,0)],left=[(0,0),(.12,-28),(.5,0)]),
 'Death':dict(len=1.4,fall=[(0,0),(.15,5),(.75,-88),(1.4,-88)],twist=[(0,0),(.3,20),(1.4,12)],lean=[(0,0),(.25,-18),(1.4,-4)],raise_=[(0,0),(.4,-110),(.8,-150),(1.4,-165)],elbow=[(0,0),(.4,-50),(1.4,-20)],out=[(0,0),(.5,40),(1.4,55)],wrist=[(0,0),(1.4,60)],left=[(0,0),(.4,-100),(.8,-150),(1.4,-160)]) }
class Raider(Keyed):
    base=None     # blade direction in the hand's own frame, taken once from the first idle frame
    def __call__(s,P,i,n,fps,r):
        snap=s.pose(P,i/fps,r)
        super().__call__(P,i,n,fps,r); hand=P['Bip01 R Hand']; q=hand.to_quaternion()
        if Raider.base is None: Raider.base=q.inverted()@Vector((0,-.88,.47)).normalized()
        blade=Matrix.Rotation(math.radians(snap),3,'X')@(q@Raider.base); grip=hand@(r.R['Bip01 R Hand'].inverted()@Vector(G0))
        P['Sword']=Matrix.LocRotScale(grip,Vector(SW[1]).normalized().rotation_difference(blade.normalized())@r.R['Sword'].to_quaternion(),None)
        for b in r.order:
            if ' R Finger' in b:
                p=r.par[b]; M=P[p]@(r.R[p].inverted()@r.R[b]); c=1.2*(.45 if 'Finger0' in b else 1); P[b]=Matrix.LocRotScale(M.translation,M.to_quaternion()@Quaternion((0,0,1),-c),None)
G0=tuple(SW[0])
for nm,src,st,ab,lp in(('Idle','m_idle_breathe_01',1,.13,1),('Run','m_run_neutral_01',1,.12,1)): r.bake(nm,*read(src,st),extra=Raider(),abd=ab,loop=lp)
for nm,K in KEYS.items(): r.bake(nm,*read('m_idle_breathe_01',1,int(K['len']*30)),extra=Raider(K),abd=.13,loop=0)
a['speeds']=r.meta; bpy.ops.wm.save_as_mainfile(filepath=B+'s4.blend'); export(OUT+'raider_raw.glb',[a]+M_)
