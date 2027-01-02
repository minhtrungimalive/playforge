import os,sys
from paths import RB,OUT
# Stage 4: motion + GLB export.  python3 motion.py <mode> ...
import bpy,numpy as np,math,sys,os,glob
bpy.context.scene.render.fps=30
from mathutils import Matrix,Vector,Quaternion
AN=RB+'Assets/Animations/'
def restM(a): return {b.name:a.matrix_world@b.matrix_local for b in a.data.bones}
def read(name,step=1,cap=1e9,start=0):
    """reads one Rocketbox clip: absolute rotation of each bone + hip position"""
    p=glob.glob(AN+f'*/{name}.max.fbx')[0]; o0=set(bpy.data.objects); a0=set(bpy.data.actions); bpy.ops.wm.fbx_import(filepath=p); new=[o for o in bpy.data.objects if o not in o0]; a=[o for o in new if o.type=='ARMATURE'][0]; ac=[x for x in bpy.data.actions if x not in a0]; fr=max((x.frame_range[:] for x in ac),key=lambda r:r[1]); Q={b.name:[] for b in a.data.bones}; H=[]
    for f in range(int(fr[0]+start),int(min(fr[1],fr[0]+start+cap))+1,step):
        bpy.context.scene.frame_set(f); M=a.matrix_world
        for b in a.pose.bones: Q[b.name].append((M@b.matrix).to_quaternion())
        H.append((M@a.pose.bones['Bip01 Pelvis'].matrix).translation.copy())
    for o in new: bpy.data.objects.remove(o)
    for x in ac: bpy.data.actions.remove(x)
    return Q,np.array(H),bpy.context.scene.render.fps/step
def loopfix(Q,H,k=6):
    """closes the loop: blends away the difference between start and end"""
    n=len(H)
    for b,q in Q.items():
        d=q[0]@q[-1].inverted()
        for i in range(n): t=i/(n-1); w=t*t*(3-2*t) ; q[i]=(Quaternion().slerp(d,w))@q[i] if d.angle<1.2 else q[i]
    H[:]=H+np.linspace(0,1,n)[:,None]*(H[0]-H[-1]); return Q,H
class Rig:
    def __init__(s,arm): 
        s.a=arm; s.R=restM(arm); s.par={b.name:(b.parent.name if b.parent else None) for b in arm.data.bones}; s.order=[b.name for b in arm.data.bones]; s.hz=s.R['Bip01 Pelvis'].translation.copy(); s.meta={}
    def bake(s,name,Q,H,fps,extra=None,abd=0,inplace=True,scale=1.,loop=True):
        n=len(H); H=H.copy(); d=H[-1]-H[0]; sp=0
        if inplace and np.hypot(d[0],d[1])>.3: sp=np.hypot(d[0],d[1])/((n-1)/fps); H-=np.linspace(0,1,n)[:,None]*np.array([d[0],d[1],0])
        H=H-np.array([H[:,0].mean(),H[:,1].mean(),0]); 
        if loop: Q,H=loopfix(Q,H)
        ac=bpy.data.actions.new(name); s.a.animation_data_create(); s.a.animation_data.action=ac; W=[]
        for i in range(n):
            P={}
            for b in s.order:
                R=s.R[b]; p=s.par[b]; rel=(s.R[p].inverted()@R) if p else R; base=(P[p]@rel) if p else R
                if b=='Bip01 Pelvis': base=Matrix.Translation(Vector(H[i])*scale)@R.to_quaternion().to_matrix().to_4x4()
                q=base.to_quaternion()
                if b in Q:
                    q=Q[b][i].copy()
                    if abd and any(k in b for k in('UpperArm','Forearm','Hand','Finger')): q=Quaternion((0,1,0),-abd if ' L ' in b else abd)@q
                P[b]=Matrix.LocRotScale(base.translation,q,None)
            if extra: extra(P,i,n,fps,s)
            W.append(P)
        if extra and hasattr(extra,'finish'): extra.finish(W,fps,s)
        for b in s.a.pose.bones: b.rotation_mode='QUATERNION'
        prev={}
        for i,P in enumerate(W):
            for b in s.order:
                p=s.par[b]; R=s.R[b]; rel=(s.R[p].inverted()@R) if p else R; loc=rel.inverted()@((P[p].inverted()@P[b]) if p else P[b]); fr_=i*30/fps; pb=s.a.pose.bones[b]; q=loc.to_quaternion()
                if b in prev and prev[b].dot(q)<0: q=-q
                prev[b]=q; pb.rotation_quaternion=q; pb.keyframe_insert('rotation_quaternion',frame=fr_)
                if b=='Bip01 Pelvis': pb.location=loc.translation; pb.keyframe_insert('location',frame=fr_)
        t=s.a.animation_data.nla_tracks.new(); t.name=name; st=t.strips.new(name,0,ac); s.a.animation_data.action=None; s.meta[name]=round(float(sp),3); print(name,n,'rig',round((n-1)/fps,2),'s','speed',round(float(sp),2),flush=True)
def cleanarm(a):
    a.animation_data_clear(); bpy.ops.object.select_all(action='DESELECT'); a.hide_set(False); a.select_set(True); bpy.context.view_layer.objects.active=a; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
class Warrior:
    """hip armour follows the thighs; scarf and hair use springs"""
    def __call__(s,P,i,n,fps,r):
        pel=P['Bip01 Pelvis']; Rp=r.R['Bip01 Pelvis']; D=pel.to_quaternion()@Rp.to_quaternion().inverted()
        def dirn(b): v=P[b].to_quaternion()@Vector((1,0,0)); return D.inverted()@v
        L,R=dirn('Bip01 L Thigh'),dirn('Bip01 R Thigh'); fwd=[math.atan2(-v.y,-v.z) for v in(L,R)]; sid=[math.atan2(v.x,-v.z) for v in(L,-R if 0 else R)]
        a={'S_F':max(0,max(fwd)-.04)*.86,'S_B':max(0,max(-f for f in fwd)-.05)*.92,'S_L':max(0,sid[0]-.05)*.8+.25*max(0,abs(fwd[0])-.25),'S_R':max(0,-sid[1]-.05)*.8+.25*max(0,abs(fwd[1])-.25)}
        ax={'S_F':Vector((-1,0,0)),'S_B':Vector((1,0,0)),'S_L':Vector((0,-1,0)),'S_R':Vector((0,1,0))}
        for b in a:
            m=pel@Rp.inverted()@r.R[b]; q=D@Quaternion(ax[b],a[b])@r.R[b].to_quaternion(); P[b]=Matrix.LocRotScale(m.translation,q,None)
    def finish(s,W,fps,r):
        n=len(W); sm=lambda b:0
        # smooth the skirt bones
        for b in('S_F','S_B','S_L','S_R'):
            qs=[P[b].to_quaternion() for P in W]
            for it in range(3): qs=[qs[(i-1)%n if i else 0].slerp(qs[min(i+1,n-1)],.5).slerp(qs[i],.4) for i in range(n)]
            for P,q in zip(W,qs): P[b]=Matrix.LocRotScale(P[b].translation,q,None)
        for ch,root,stiff,drag in((('K1','K2','K3'),'Bip01 Spine2',.10,.16),(('H1','H2','H3'),'Bip01 Head',.12,.15)):
            rl=[r.R[b] for b in ch]; ln=[(rl[1].translation-rl[0].translation).length,(rl[2].translation-rl[1].translation).length,.16]; X=None; V=None; sub=4; dt=1/fps/sub
            for rep in range(4):
                for i in range(n):
                    P=W[i]; M0=P[root]@r.R[root].inverted(); j=0; a=(M0@rl[0]).translation; Rq=M0.to_quaternion(); rest=[]; c=a
                    for k in range(3): dr=Rq@((rl[k].to_quaternion()@Vector((0,1,0)))); c=c+dr*ln[k]; rest.append(c)
                    if X is None: X=[x.copy() for x in rest]; V=[Vector() for _ in X]
                    for _ in range(sub):
                        for k in range(3): V[k]+= (Vector((0,.9 if ch[0]=='K1' else .5,-9.8))+(rest[k]-X[k])*(60 if k==0 else 26))*dt; V[k]*=(1-3.2*dt); X[k]=X[k]+V[k]*dt
                        q=a
                        for k in range(3):
                            d=X[k]-q; X2=q+d.normalized()*ln[k]
                            # never through the back: stay behind the plane of the back
                            s2=P['Bip01 Spine2']@r.R['Bip01 Spine2'].inverted(); loc=s2.inverted()@X2; mn=(.155 if ch[0]=='K1' else .15)+(.02 if loc.z<1.0 else 0)
                            if loc.z<1.50 and loc.y<mn: loc.y=mn; X2=s2@loc
                            V[k]+=(X2-X[k])/dt*.6; X[k]=X2; q=X2
                    if rep==3:
                        q=a
                        for k in range(3):
                            d=(X[k]-q).normalized(); cur=Rq@(rl[k].to_quaternion()@Vector((0,1,0))); rq=cur.rotation_difference(d)@Rq@rl[k].to_quaternion(); P[ch[k]]=Matrix.LocRotScale(q,rq,None); q=X[k].copy()
            # close the loop
            for b in ch:
                d=W[0][b].to_quaternion()@W[-1][b].to_quaternion().inverted()
                for i in range(n): t=i/(n-1); W[i][b]=Matrix.LocRotScale(W[i][b].translation,Quaternion().slerp(d,t*t*(3-2*t))@W[i][b].to_quaternion(),None)
def val(keys,t):
    """Value at time t from [(time, value), ...], eased between keys."""
    if t<=keys[0][0]: return keys[0][1]
    for (a,va),(b,vb) in zip(keys,keys[1:]):
        if t<=b: k=(t-a)/(b-a); k=k*k*(3-2*k); return va+(vb-va)*k
    return keys[-1][1]
class Keyed(Warrior):
    """Strikes, flinches and falls made by hand on top of a captured clip: shoulder, elbow, a turn and lean of the body, and the whole figure tipping over.
    keys = dict(len=seconds, raise_=[(t,deg)...], elbow=..., out=..., left=..., twist=..., lean=..., wrist=..., fall=...); every entry but len is optional.
    Angles are degrees about the world axes of a figure that faces -Y: X leans the body (+ forward) and lifts an arm (- forward), Z turns (- to its right), Y swings the right arm out (+)."""
    def __init__(s,keys=None): s.keys=keys; s.tree={}
    def turn(s,P,r,bone,axis,deg):
        if abs(deg)<1e-4: return
        if bone not in s.tree:
            def under(b):
                while b:
                    if b==bone: return True
                    b=r.par.get(b)
                return False
            s.tree[bone]=[b for b in r.order if under(b)]
        piv=P[bone].translation.copy(); M=Matrix.Translation(piv)@Matrix.Rotation(math.radians(deg),4,axis)@Matrix.Translation(-piv)
        for b in s.tree[bone]: P[b]=M@P[b]
    def pose(s,P,t,r):
        """Applies the keys to this frame's bones and returns the wrist angle, for whatever is held."""
        k=s.keys
        if not k: return 0
        g=lambda n:val(k[n],t) if n in k else 0                      # children first, then the parts that carry them
        s.turn(P,r,'Bip01 R Forearm','X',g('elbow')); s.turn(P,r,'Bip01 R UpperArm','Y',g('out')); s.turn(P,r,'Bip01 R UpperArm','X',g('raise_')); s.turn(P,r,'Bip01 L UpperArm','X',g('left'))
        tw,ln=g('twist'),g('lean'); s.turn(P,r,'Bip01 Head','Z',-tw*.7)
        for b,f in(('Bip01 Spine',.3),('Bip01 Spine1',.3),('Bip01 Spine2',.4)): s.turn(P,r,b,'Z',tw*f); s.turn(P,r,b,'X',ln*f)
        if 'fall' in k:                                              # the whole figure tips over about its heels
            piv=Vector((0,.10,0)); M=Matrix.Translation(piv)@Matrix.Rotation(math.radians(g('fall')),4,'X')@Matrix.Translation(-piv)
            for b in r.order: P[b]=M@P[b]
        return g('wrist')
def addbones(a,L):
    bpy.context.view_layer.objects.active=a; bpy.ops.object.mode_set(mode='EDIT'); E=a.data.edit_bones
    for n,h,t,p in L: b=E.new(n); b.head=h; b.tail=t; b.parent=E[p]; b.use_deform=True
    bpy.ops.object.mode_set(mode='OBJECT')
def export(path,objs):
    bpy.context.scene.render.fps=30
    bpy.ops.object.select_all(action='DESELECT'); 
    for o in objs: o.hide_set(False); o.select_set(True)
    for t in objs[0].animation_data.nla_tracks: t.mute=False
    for b in objs[0].pose.bones: b.rotation_quaternion=(1,0,0,0); b.location=(0,0,0)
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_animation_mode='NLA_TRACKS',export_materials='EXPORT',export_image_format='NONE' if 0 else 'AUTO',export_tangents=False,export_yup=True,export_skins=True,export_all_influences=False,export_force_sampling=True,export_optimize_animation_size=True,export_extras=True,export_morph=True)
def glmat(m,base,nor=None,orm=None,alpha=False,rough=.6):
    m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes.new; L=nt.links.new; p=N('ShaderNodeBsdfPrincipled'); o=N('ShaderNodeOutputMaterial'); L(p.outputs[0],o.inputs[0]); p.inputs['Roughness'].default_value=rough
    def T(f,cs): t=N('ShaderNodeTexImage'); t.image=bpy.data.images.load(f); t.image.colorspace_settings.name=cs; return t
    t=T(base,'sRGB'); L(t.outputs[0],p.inputs['Base Color'])
    if alpha: L(t.outputs[1],p.inputs['Alpha'])
    if nor: t=T(nor,'Non-Color'); n=N('ShaderNodeNormalMap'); L(t.outputs[0],n.inputs[1]); L(n.outputs[0],p.inputs['Normal'])
    if orm:
        t=T(orm,'Non-Color'); c=N('ShaderNodeSeparateColor'); L(t.outputs[0],c.inputs[0]); L(c.outputs[1],p.inputs['Roughness']); L(c.outputs[2],p.inputs['Metallic'])
        g=bpy.data.node_groups.get('glTF Material Output') or bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree')
        if not g.interface.items_tree: g.interface.new_socket('Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
        gn=N('ShaderNodeGroup'); gn.node_tree=g; L(c.outputs[0],gn.inputs[0])
