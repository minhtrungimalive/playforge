import os,sys
sys.path[:0]=[os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from paths import RB,OUT
# Stage 1: body, head, simulated clothes
import bpy,bmesh,numpy as np,math,sys
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
from base import *
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
_,a1,m1=get('Sports_Male_01'); R1=restM(a1); g1,w1=W(m1); c1=co(m1)
_,a2,m2=get('Male_Adult_10'); R2=restM(a2); g2,w2=W(m2); c2=co(m2)
# fit the m021 body to the m024 bones
T=np.stack([np.array((R2[b] if b in R2 else R1[b])@R1[b].inverted()) for b in g1]); h=np.c_[c1,np.ones(len(c1))]
c1=np.einsum('vb,bij,vj->vi',w1,T,h)[:,:3]
bones=[b.name for b in a2.data.bones]
def mk(name,V,F,w=None,g=None,uv=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],F); o=bpy.data.objects.new(name,me); S.collection.objects.link(o)
    if w is not None:
        for i,b in enumerate(g):
            idx=np.nonzero(w[:,i]>1e-4)[0]
            if len(idx):
                vg=o.vertex_groups.new(name=b)
                for j in idx: vg.add([int(j)],float(w[j,i]),'REPLACE')
    return o
def sub(o,sel):
    # keep only the faces chosen by sel
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if not sel(f)],context='FACES'); bm.to_mesh(o.data); bm.free()
F1=[tuple(p.vertices) for p in m1.data.polygons]; MI=[p.material_index for p in m1.data.polygons]
bodyF=[f for f,i in zip(F1,MI) if i==0]; hd=[f for f,i in zip(F1,MI) if i==1]
# closed body for cloth collision (merge vertices split by UVs)
def weld(o,d=1e-4):
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=d); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
col=mk('col',c1,F1,w1,g1); weld(col)
def act(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
def mod(o,t,**k):
    m=o.modifiers.new(t,t); [setattr(m,a,b) for a,b in k.items()]; act(o); bpy.ops.object.modifier_apply(modifier=m.name)
def dup(o,n): q=o.copy(); q.data=o.data.copy(); q.name=n; S.collection.objects.link(q); return q
g,w=W(col); C=co(col); dom=np.array(g)[w.argmax(1)]
arm=lambda s:any(k in s for k in('UpperArm','Forearm')); leg=lambda s:any(k in s for k in('Thigh','Calf')); tor=lambda s:any(k in s for k in('Spine','Pelvis','Clavicle','Neck')) 
# TUNIC: torso and arms to the wrist; TROUSERS: hips to below the knee
def garment(name,ok,off,zlim,sub_=2):
    o=dup(col,name); 
    bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    keep=np.array([ok(dom[i],C[i]) for i in range(len(C))])
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not keep[v.index]],context='VERTS'); bm.to_mesh(o.data); bm.free()
    mod(o,'SUBSURF',levels=sub_,render_levels=sub_)
    act(o); 
    m=o.modifiers.new('s','SMOOTH'); m.factor=.5; m.iterations=14; bpy.ops.object.modifier_apply(modifier='s')
    o.data.update(); n=np.empty(len(o.data.vertices)*3,'f'); o.data.vertices.foreach_get('normal',n); n=n.reshape(-1,3); v=co(o); d=off(v); v=v+n*d[:,None]
    o.data.vertices.foreach_set('co',v.astype('f').ravel()); o.data.update(); return o
fz=R2['Bip01 L Forearm'].translation; hz=R2['Bip01 L Hand'].translation
def wr(p): return (Vector((abs(p[0]),p[1],p[2]))-hz).dot((fz-hz).normalized())
tun=garment('tunic',lambda b,p:(tor(b) or (arm(b) and wr(p)>.03) or leg(b)) and p[2]>.80 and p[2]<1.535, lambda v:.016+.016*np.clip((np.abs(v[:,0])-.2)/.25,0,1),0)
trs=garment('trousers',lambda b,p:(leg(b) or 'Pelvis' in b or b=='Bip01 Spine') and .20<p[2]<1.0, lambda v:.022+.03*np.clip((v[:,2]-.25)/.25,0,1)*np.clip((.8-v[:,2])/.2,0,1),0)
for o in(tun,trs): print(o.name,len(o.data.vertices),len(o.data.polygons))
# simulate
act(col); bpy.ops.object.modifier_add(type='COLLISION'); col.collision.thickness_outer=.004; col.collision.cloth_friction=12
def sim(o,pin,frames=60,shr=-.06,mass=.25,bend=.15):
    vg=o.vertex_groups.new(name='pin'); v=co(o); p=pin(v)
    for i,x in enumerate(p):
        if x>0: vg.add([i],float(x),'REPLACE')
    act(o); m=o.modifiers.new('cl','CLOTH'); s=m.settings; s.quality=8; s.mass=mass; s.vertex_group_mass='pin'; s.shrink_min=shr; s.bending_model='ANGULAR'; s.bending_stiffness=bend; s.tension_stiffness=s.compression_stiffness=18; s.shear_stiffness=6; s.pin_stiffness=1; s.air_damping=2
    m.collision_settings.distance_min=.004; m.collision_settings.use_self_collision=False
    m.point_cache.frame_start=1; m.point_cache.frame_end=frames; S.frame_start=1; S.frame_end=frames
    for f in range(1,frames+1): S.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); 
    vv=np.empty(len(me.vertices)*3,'f'); me.vertices.foreach_get('co',vv); print(o.name,'largest shift',np.abs(vv.reshape(-1,3)-v).max(), np.isfinite(vv).all())
    o.data.vertices.foreach_set('co',vv); o.data.update(); S.frame_set(1)
def edge(o):
    bm=bmesh.new(); bm.from_mesh(o.data); r=np.zeros(len(bm.verts)); 
    for v in bm.verts:
        if v.is_boundary: r[v.index]=1
    bm.free(); return r
sim(tun,lambda v:edge(tun),50)
sim(trs,lambda v:edge(trs),50,shr=-.09)
for o in(tun,trs):
    m=o.modifiers.new('s','SMOOTH'); act(o); m.factor=.3; m.iterations=2; bpy.ops.object.modifier_apply(modifier='s'); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
np.savez(OUT+'c1.npz',c1=c1); m1.data.vertices.foreach_set('co',np.array([m1.matrix_world.inverted()@Vector(v) for v in c1],'f').ravel())
bpy.ops.wm.save_as_mainfile(filepath=OUT+'s1.blend')
if len(sys.argv)>1:
    from look import stage,shot
    m1.hide_render=m2.hide_render=True; stage(520,700,16)
    for o,k in((col,(.5,.35,.28)),(tun,(.45,.1,.07)),(trs,(.1,.12,.16))):
        t=bpy.data.materials.new('t'); t.use_nodes=True; t.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(*k,1); t.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.8; o.data.materials.clear(); o.data.materials.append(t)
    shot((-1,-4.6,1.3),(0,0,.95),75,OUT+'s1a.png'); shot((1.8,4.2,1.3),(0,0,.95),75,OUT+'s1b.png')
