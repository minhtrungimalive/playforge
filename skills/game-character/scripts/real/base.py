import os,sys
from paths import RB,OUT
# Body (m021) + head (m024) moved onto the m024 skeleton
import bpy,numpy as np,glob
from insp import load
from mathutils import Matrix,Vector
def restM(arm): return {b.name:arm.matrix_world@b.matrix_local for b in arm.data.bones}
def get(n):
    f,obs=load(n); a=[o for o in obs if o.type=='ARMATURE'][0]; m=[o for o in obs if o.type=='MESH'][0]; return f,a,m
def W(m):
    n=len(m.data.vertices); g=[x.name for x in m.vertex_groups]; w=np.zeros((n,len(g)))
    for v in m.data.vertices:
        for e in v.groups: w[v.index,e.group]=e.weight
    w/=np.maximum(w.sum(1,keepdims=True),1e-9); return g,w
def co(m):
    c=np.empty(len(m.data.vertices)*3,'f'); m.data.vertices.foreach_get('co',c); c=c.reshape(-1,3); M=np.array(m.matrix_world); return c@M[:3,:3].T+M[:3,3]
def anim_info(p):
    bpy.ops.wm.fbx_import(filepath=p); a=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; return a
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _,a,m=get('Male_Adult_10'); A=restM(a)
    for k in('Pelvis','Spine2','Neck','Head','L Clavicle','L UpperArm','L Forearm','L Hand','L Thigh','L Calf','L Foot','L Toe0','L Finger2'): print(k,[round(x,3) for x in A['Bip01 '+k].translation], 'y',[round(x,2) for x in A['Bip01 '+k].to_3x3().normalized().col[1]],'x',[round(x,2) for x in A['Bip01 '+k].to_3x3().normalized().col[0]])
    c=co(m); print('z',c[:,2].min(),c[:,2].max()); g,w=W(m)
    mi=np.array([p.material_index for p in m.data.polygons]); 
    for i,mt in enumerate(m.data.materials):
        vs=sorted({v for p in m.data.polygons if p.material_index==i for v in p.vertices}); print(mt.name,len(vs),c[vs].min(0),c[vs].max(0))
    for p in ('static/m_idle_breathe_01','xy/m_walk_neutral_01','xy/m_run_neutral_01'):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        q=anim_info(f'{RB}Assets/Animations/all_animations_max_motextr_{p}.max.fbx'); ac=bpy.data.actions[0]; print(p,ac.frame_range[:],bpy.context.scene.render.fps,[o.name+o.type for o in bpy.data.objects][:5],len(q.data.bones),q.scale[:])
        R=restM(q)
        for k in('Pelvis','L UpperArm','L Forearm','L Thigh','Head'): print('  rest',k,[round(x,3) for x in R['Bip01 '+k].translation],[round(x,2) for x in R['Bip01 '+k].to_3x3().normalized().col[1]],[round(x,2) for x in A['Bip01 '+k].to_3x3().normalized().col[1]] if 0 else '')
        for f in np.linspace(*ac.frame_range,4): bpy.context.scene.frame_set(int(f)); print('  f',int(f),[round(x,3) for x in (q.matrix_world@q.pose.bones['Bip01 Pelvis'].matrix).translation],[round(x,3) for x in (q.matrix_world@q.pose.bones['Bip01 L Foot'].matrix).translation], [round(x,3) for x in q.location])
