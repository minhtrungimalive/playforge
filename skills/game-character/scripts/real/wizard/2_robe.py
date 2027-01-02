import os,sys
sys.path[:0]=[os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from paths import RB,OUT
# Stage 2 for a mage: robe, tabard, mantle, cowl, belt with pouches, boots, circlet, hair and a staff held in the hand
import bpy,bmesh,numpy as np,math,sys
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from base import restM,W,co
rng=np.random.default_rng(7)
bpy.ops.wm.open_mainfile(filepath=OUT+'s1.blend'); S=bpy.context.scene
O=bpy.data.objects; tun,trs,col=O['tunic'],O['trousers'],O['col']; a2=[o for o in O if o.type=='ARMATURE' and any(c.name.startswith('m009') for c in o.children)][0]; R=restM(a2)
J=lambda n:np.array(R['Bip01 '+n].translation)
def act(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
MATS=['steel','bronze','leather','cord','clothred','clothdark','clothblack','wrap','edge','wood','crystal']
P=[] # (V,F,mat,weights or None, pat or None)
def add(V,F,mat,w=None,pat=None,smooth=True): P.append((np.asarray(V,float),[tuple(int(i) for i in f) for f in F],mat,w,pat,smooth))
def grid(nu,nv,wrap=False):
    F=[]; 
    for j in range(nv-1):
        for i in range(nu if wrap else nu-1): F.append((j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i))
    return F
def smst(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
# ---- torso radius field: r(angle, height), angle 0 = front (-Y)
g,w=W(tun); V=co(tun); aw=w[:,[i for i,n in enumerate(g) if 'Arm' in n or 'Forearm' in n]].sum(1); tv=V[(aw<.35)&(np.abs(V[:,0])<.215)]
Q=co(trs); hv=Q[Q[:,2]>.86]; tv=np.r_[tv,hv]
CY=.012; NA=120; ZS=np.arange(.86,1.50,.01); Rf=np.zeros((len(ZS),NA)); an=np.arctan2(tv[:,0],-(tv[:,1]-CY)); rr=np.hypot(tv[:,0],tv[:,1]-CY)
for i,z in enumerate(ZS):
    m=np.abs(tv[:,2]-z)<.016; b=((an[m]/(2*np.pi)*NA)+.5).astype(int)%NA; r=np.zeros(NA); np.maximum.at(r,b,rr[m]); k=np.nonzero(r>.05)[0]; Rf[i]=np.interp(np.arange(NA),np.r_[k-NA,k,k+NA],np.r_[r[k],r[k],r[k]])
from scipy.ndimage import gaussian_filter
Rf=np.maximum(gaussian_filter(Rf,(2.5,3.5),mode=('nearest','wrap')),gaussian_filter(Rf,(1.2,1.6),mode=('nearest','wrap'))-.004)
from scipy.ndimage import map_coordinates
def rad(t,z):
    t,z=np.broadcast_arrays(np.asarray(t,float),np.asarray(z,float)); sh=t.shape
    q=map_coordinates(Rf,[np.clip((z.ravel()-.86)/.01,0,len(ZS)-1),(t.ravel()/(2*np.pi)*NA)%NA],order=1,mode='grid-wrap'); return q.reshape(sh) if sh else float(q[0])
def tp(t,z,off=0): r=rad(t,z)+off; return np.stack([r*np.sin(t),CY-r*np.cos(t),np.broadcast_to(z,np.shape(r))],-1)
def tn(t,z):
    e=.01; du=tp(t+e,z)-tp(t-e,z); dv=tp(t,z+e)-tp(t,z-e); n=np.cross(du,dv); return n/np.linalg.norm(n,axis=-1,keepdims=True)
kd=KDTree(len(V)); [kd.insert(v,i) for i,v in enumerate(V)]; kd.balance()
def near(p): return w[kd.find(p)[1]]
def torsoW(p):
    x=near(p).copy(); x[[i for i,n in enumerate(g) if n=='pin']]=0
    for i,n in enumerate(g):
        if 'Arm' in n or 'Forearm' in n or 'Clavicle' in n or 'Thigh' in n: x[i]*=.15
    x/=x.sum(); return {n:float(x[i]) for i,n in enumerate(g) if x[i]>.01}
# ---- armour plate
def plate(wd,ht,th=.0035,back=False):
    a=[(-1,1),(1,1),(1,-.45),(.72,-.86),(0,-1),(-.72,-.86),(-1,-.45)]; o=np.array(a)*[wd/2,ht/2]; n=len(o); i=o*[1-.0032/(wd/2),1-.0032/(ht/2)]
    V=np.r_[np.c_[o,np.zeros(n)],np.c_[o,np.full(n,th*.55)],np.c_[i,np.full(n,th)],[[0,ht*.32,th*1.45],[0,-ht*.30,th*1.55]]]
    F=[(k,(k+1)%n,n+(k+1)%n,n+k) for k in range(n)]+[(n+k,n+(k+1)%n,2*n+(k+1)%n,2*n+k) for k in range(n)]; c,d=3*n,3*n+1; t=2*n
    F+=[(t+0,t+1,c),(t+1,d,c),(t+1,t+2,d),(t+2,t+3,d),(t+3,t+4,d),(t+4,t+5,d),(t+5,t+6,d),(t+6,t+0,d),(t+0,c,d)]
    if back: F.append(tuple(range(n))[::-1])
    return V,F
def flip(F): return [tuple(reversed(f)) for f in F]
def place(PV,PF,p,n,up,tilt,mat,wt,jit=1):
    n=n/np.linalg.norm(n); x=np.cross(up,n); x/=np.linalg.norm(x); y=np.cross(n,x); a=tilt+rng.normal(0,.02)*jit; b=rng.normal(0,.018)*jit
    y2=y*math.cos(a)+n*math.sin(a); n2=n*math.cos(a)-y*math.sin(a); x2=x*math.cos(b)+y2*math.sin(b); y3=y2*math.cos(b)-x*math.sin(b)
    add(p+PV[:,:1]*x2+PV[:,1:2]*y3+PV[:,2:]*n2,PF,mat,wt)
def cord(p,n,up,wt,l=.017,wd=.0042,th=.0022):
    x=np.cross(up,n); x/=np.linalg.norm(x); y=np.cross(n,x); s=np.linspace(-1,1,4); V=[]
    for t in s:
        for a in(-1,-.5,.5,1): V.append(p+y*t*l/2+x*a*wd/2+n*(th*(1-t*t*.55)*(1 if abs(a)<1 else .1)))
    add(V,flip(grid(4,4)),'cord',wt)
def tube(pts,r,mat,wt=None,n=8,flat=1,closed=False,up=(0,0,1),rf=None):
    pts=np.asarray(pts,float); m=len(pts); T=np.gradient(pts,axis=0) if not closed else np.roll(pts,-1,0)-np.roll(pts,1,0); T/=np.linalg.norm(T,axis=1,keepdims=True); V=[]; U=np.asarray(up,float)
    for i in range(m):
        a=np.cross(T[i],U if U.ndim==1 else U[i]); a/=np.linalg.norm(a)+1e-9; b=np.cross(a,T[i])
        for k in range(n):
            t=2*np.pi*k/n; q=r if rf is None else r*rf(i/(m-1),t); V.append(pts[i]+q*(math.cos(t)*a*flat+math.sin(t)*b))
    F=grid(n,m,True)
    if closed: F+=[((m-1)*n+i,(m-1)*n+(i+1)%n,(i+1)%n,i) for i in range(n)]
    else: F+=[tuple(range(n))[::-1],tuple((m-1)*n+k for k in range(n))]
    add(V,F,mat,wt); return V
def disc(c,n,up,r,mat='bronze',wt=None,dome=.012,ns=72,rim=.006):
    n=n/np.linalg.norm(n); x=np.cross(up,n); x/=np.linalg.norm(x); y=np.cross(n,x); prof=[(0,dome),(.15,dome*.98),(.3,dome*.93),(.45,dome*.83),(.6,dome*.7),(.75,dome*.52),(.86,dome*.34),(.9,dome*.34+rim),(.97,dome*.3+rim),(1,dome*.1+rim*.4),(1.0,-.006)]
    V=[];U=[]
    for q,h in prof:
        for k in range(ns): t=2*np.pi*k/ns; V.append(c+r*q*(math.cos(t)*x+math.sin(t)*y)+n*h); U.append((.5+.5*q*math.cos(t)*.99,.5+.5*q*math.sin(t)*.99))
    add(V,grid(ns,len(prof),True)[:],mat,wt,U)
# (the warrior's plate armour is left out: a mage wears cloth)
# ---- waist belt and cloth sash
ts=np.linspace(0,2*np.pi,96,endpoint=False)
def ringband(prof,mat,ns=96,noise=None,pat=False):
    ts=np.linspace(0,2*np.pi,ns,endpoint=False); V=[];U=[]
    for j,(z_,o) in enumerate(prof):
        pp=tp(ts,np.full(ns,z_),o+(0 if noise is None else noise(ts,j))); pp[:,2]+=0 if noise is None else noise(ts+5,j)*.3; V+=list(pp); U+=[(t/(2*np.pi)*8,j/(len(prof)-1)) for t in ts]
    add(V,grid(ns,len(prof),True),mat,None,U if pat else None)
wav=lambda f,a:(lambda t,j:a*(np.sin(f*t+j*1.7)+.6*np.sin(2.3*f*t+j*2.9+1)))
ringband([(.905+.0085*j,.016+.013*math.sin(math.pi*j/12)+.0045*abs(math.sin(j*1.55))) for j in range(13)],'clothred',128,lambda t,j:.0022*(np.sin(3*t+j*.9)+.7*np.sin(7*t-j*.6)+.5*np.sin(13*t+j*1.7)))
ringband([(.945,.028),(.946,.036),(.950,.0385),(.982,.0385),(.986,.036),(.987,.028)],'leather')
c=tp(0.,.966,.041); disc(c,tn(0.,.966),np.array([0,0,1.]),.040,dome=.009,ns=48,rim=.004)
for k in range(1,7):
    for s in(-1,1): t=s*(.20+k*.30); c=tp(t,.966,.0385); disc(c,tn(t,.966),np.array([0,0,1.]),.0125,dome=.004,ns=16,rim=.0015)
# ---- lower skirt: simulated cloth, 4 panels
def skirt():
    """The robe below the belt: four long panels that overlap, then a narrower tabard front and back over them."""
    parts=[]
    for ctr,hw,zb,out_,mat in((0,.70,.215,0,'clothdark'),(np.pi,.86,.20,0,'clothdark'),(np.pi/2,.96,.23,0,'clothdark'),(-np.pi/2,.96,.23,0,'clothdark'),(0,.30,.33,.026,'clothred'),(np.pi,.32,.31,.026,'clothred')):
        nu,nv=41,47; u=np.linspace(-1,1,nu); v=np.linspace(0,1,nv); V=[]
        for j in v:
            z_=.965-(.965-zb)*j; base=rad(ctr+u*hw,np.full(nu,max(.905,z_)))+.012+out_+.105*j**.9+(.012 if abs(abs(ctr)-np.pi/2)<.1 else .026); base+=.012*j*np.sin(u*9+ctr)
            t=ctr+u*hw; V+=[(b*math.sin(q),CY-b*math.cos(q),z_) for b,q in zip(base,t)]
        parts.append((np.array(V),grid(nu,nv),nu,mat))
    return parts
SK=[]
for q in(trs,):
    act(q); bpy.ops.object.modifier_add(type='COLLISION'); q.collision.thickness_outer=.008; q.collision.cloth_friction=8
for VV,FF,nu,mat_ in skirt():
    me=bpy.data.meshes.new('panel'); me.from_pydata([tuple(v) for v in VV],[],FF); o=O.new('panel',me); S.collection.objects.link(o); act(o)
    vg=o.vertex_groups.new(name='pin'); vg.add(list(range(nu*2)),1,'REPLACE'); m=o.modifiers.new('cl','CLOTH'); s=m.settings; s.quality=7; s.mass=.3; s.vertex_group_mass='pin'; s.bending_model='ANGULAR'; s.bending_stiffness=.4; s.air_damping=3; m.collision_settings.distance_min=.006
    S.frame_start=1; S.frame_end=45; m.point_cache.frame_end=45
    for f in range(1,46): S.frame_set(f)
    e=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); vv=np.empty(len(e.vertices)*3,'f'); e.vertices.foreach_get('co',vv); vv=vv.reshape(-1,3); print('panel',np.abs(vv-VV).max()); SK.append((vv,FF,nu,mat_)); S.frame_set(1); O.remove(o)
def skW(p):
    # skirt bones: S_F S_B S_L S_R
    t=math.atan2(p[0],-(p[1]-CY)); k={'S_F':max(0,math.cos(t))**2,'S_B':max(0,-math.cos(t))**2,'S_L':max(0,math.sin(t))**2,'S_R':max(0,-math.sin(t))**2}; h=smst(.955,.90,p[2]); s=sum(k.values()); return {**{a:b/s*h for a,b in k.items() if b/s*h>.01},'Bip01 Pelvis':1-h}
def two(V,F,nu,th,mat,wf,edgew=3):
    V=np.asarray(V); nv=len(V)//nu; du=np.gradient(V.reshape(nv,nu,3),axis=1); dv=np.gradient(V.reshape(nv,nu,3),axis=0); n=np.cross(dv,du).reshape(-1,3); n/=np.linalg.norm(n,axis=1,keepdims=True)
    if ((V-V.mean(0)*[1,1,0])*n).sum()<0 and 0: n=-n
    out=np.sum(n[:,:2]*(V[:,:2]-[0,CY]),1).mean(); n=n if out>0 else -n; m=len(V); A=np.r_[V+n*th/2,V-n*th/2]; wt=[wf(p) for p in V]*2
    # outside, inside, four edges; the border has its own colour
    def isE(f): i=[x%nu for x in f]; j=[x//nu for x in f]; return min(i)<edgew or max(i)>=nu-edgew or max(j)>=nv-edgew
    fo=[f for f in F]; flipq=np.dot(np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]]),n[F[0][0]])<0; fo=flip(fo) if flipq else fo
    main=[f for f in fo if not isE(f)]; ed=[f for f in fo if isE(f)]; inn=[tuple(x+m for x in reversed(f)) for f in fo]
    bd=[]; ring=[j*nu for j in range(nv)]+[(nv-1)*nu+i for i in range(1,nu)]+[j*nu+nu-1 for j in range(nv-2,-1,-1)]
    for a,b in zip(ring,ring[1:]): bd.append((a,b,b+m,a+m))
    add(A,main+inn,mat,wt); add(A,ed+(bd if flipq else flip(bd)),'edge',wt)
for vv,FF,nu,mat_ in SK: two(vv,FF,nu,.0035,mat_,skW)
# ---- limb shells: shoulder guards, bracers, greaves
def limbframe(a,b,ref):
    d=b-a; L=np.linalg.norm(d); d/=L; o=ref-d*np.dot(ref,d); o/=np.linalg.norm(o); return d,o,np.cross(d,o),L
def shell(a,d,o,s,prof,a0,a1,na,mat,wt,th=.004,rimmat=None,pat=False,squash=1.,off=(0,0,0)):
    # prof: [(along the axis, radius)]; angle 0 = outwards
    full=abs(a1-a0-2*np.pi)<1e-3; A=np.linspace(a0,a1,na,endpoint=not full); V=[];U=[]; off=np.asarray(off)
    for j,(l,r) in enumerate(prof):
        for t in A: V.append(a+off+d*l+(o*math.cos(t)+s*math.sin(t)*squash)*(r(t) if callable(r) else r)); U.append((t/1.2,j/(len(prof)-1)))
    V=np.array(V); C=np.repeat(np.array([a+off+d*l for l,_ in prof]),na,0); dr=V-C; dr/=np.linalg.norm(dr,axis=1,keepdims=True); m=len(V); F=grid(na,len(prof),full)
    f=F[0]; nn=np.cross(V[f[1]]-V[f[0]],V[f[2]]-V[f[0]]); F=flip(F) if np.dot(nn,dr[f[0]])<0 else F; fl=np.dot(nn,dr[f[0]])<0
    I=[tuple(x+m for x in reversed(q)) for q in F]; nv=len(prof); B=[]
    for i in range(na if full else na-1): i2=(i+1)%na; B+=[(i2,i,i+m,i2+m),((nv-1)*na+i,(nv-1)*na+i2,(nv-1)*na+i2+m,(nv-1)*na+i+m)]
    if not full:
        for j in range(nv-1): B+=[(j*na,(j+1)*na,(j+1)*na+m,j*na+m),((j+1)*na+na-1,j*na+na-1,j*na+na-1+m,(j+1)*na+na-1+m)]
    B=flip(B) if fl else B; X=np.r_[V,V-dr*th]
    if rimmat:
        k=[q for q in F if max(q)>=(nv-3)*na]; F2=[q for q in F if max(q)<(nv-3)*na]; add(X,F2+I,mat,wt,U*2 if pat else None); add(X,k+B,rimmat,wt)
    else: add(X,F+I+B,mat,wt,U*2 if pat else None)
for sd,s in(('L',1),('R',-1)):
    sh,el,wr=J(sd+' UpperArm'),J(sd+' Forearm'),J(sd+' Hand'); out=np.array([s*.75,-.08,.66]); d,o,q,L=limbframe(sh,el,out); UA='Bip01 '+sd+' UpperArm'; CL='Bip01 '+sd+' Clavicle'
    # bracers: leather with gold rings
    d,o,q,L=limbframe(el,wr,np.array([s*.5,.6,.62])); FA='Bip01 '+sd+' Forearm'; wt={FA:1.}
    rb=lambda l:np.interp(l/L,[.22,.45,.75,.98],[.0555,.053,.0435,.0375]); ls=np.linspace(.22,.99,11)*L
    shell(el,d,o,q,[(l,rb(l)) for l in ls],0,2*np.pi,28,'leather',wt,.004)
    for l in(ls[0]+.003,ls[-1]-.003): 
        A=np.linspace(0,2*np.pi,28,endpoint=False); tube([el+d*l+(o*math.cos(t)+q*math.sin(t))*(rb(l)+.001) for t in A],.0045,'bronze',wt,6,closed=True,up=d)
    for l in(ls[2]+.006,ls[-3]-.006):
        A=np.linspace(0,2*np.pi,28,endpoint=False); tube([el+d*l+(o*math.cos(t)+q*math.sin(t))*(rb(l)+(.0085 if math.cos(t)>.3 else .003)) for t in A],.0065,'leather',wt,6,closed=True,up=d,rf=lambda a,t:.5 if abs(math.cos(t))>.6 else 1)
    # greaves
    kn,an_=J(sd+' Calf'),J(sd+' Foot'); d,o,q,L=limbframe(kn,an_,np.array([s*.22,-1.,0])); CA='Bip01 '+sd+' Calf'; wt={CA:1.}; oc=(0,.012,0)
    rg=lambda l:np.interp(l/L,[.2,.4,.62,.9],[.0745,.0765,.066,.056]); ls=np.linspace(.56,.90,8)*L   # a short boot shaft: the robe hides the rest
    shell(kn,d,o,q,[(l,rg(l)) for l in ls],0,2*np.pi,32,'leather',wt,.004,off=oc)
    # boots: remeshed from the foot
    b=col.copy(); b.data=col.data.copy(); S.collection.objects.link(b); bm=bmesh.new(); bm.from_mesh(b.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z>.21 or v.co.x*s<0],context='VERTS'); bm.to_mesh(b.data); bm.free()
    act(b); m=b.modifiers.new('a','SOLIDIFY'); m.thickness=.022; m.offset=1; bpy.ops.object.modifier_apply(modifier='a')
    m=b.modifiers.new('a','REMESH'); m.mode='VOXEL'; m.voxel_size=.0075; bpy.ops.object.modifier_apply(modifier='a')
    m=b.modifiers.new('a','SMOOTH'); m.factor=.5; m.iterations=16; bpy.ops.object.modifier_apply(modifier='a')
    m=b.modifiers.new('a','DECIMATE'); m.ratio=.42; bpy.ops.object.modifier_apply(modifier='a')
    v=co(b); keep=v[:,2]; v[:,2]=np.where(v[:,2]<.012,.012,v[:,2]); toe=J(sd+' Toe0'); 
    def bw(p): t=smst(-.02,.02,-(p[1]-toe[1])) if p[2]<.1 else 0; c_=smst(.10,.16,p[2]); return {'Bip01 '+sd+' Toe0':t,'Bip01 '+sd+' Foot':(1-t)*(1-c_),CA:c_}
    add(v,[tuple(p.vertices) for p in b.data.polygons],'leather',[bw(p) for p in v]); O.remove(b)
    # sole: convex hull of the section
    from scipy.spatial import ConvexHull
    lo=v[v[:,2]<.035][:,:2]; hq=lo[ConvexHull(lo).vertices]; ang=np.linspace(0,2*np.pi,48,endpoint=False); cc=hq.mean(0); pol=np.arctan2(*(hq-cc).T[::-1]); od=np.argsort(pol); rrr=np.interp(ang,np.r_[pol[od]-2*np.pi,pol[od],pol[od]+2*np.pi],np.tile(np.linalg.norm(hq-cc,axis=1)[od],3)); e=np.c_[np.cos(ang),np.sin(ang)]
    VV=[]; 
    for z_,k in((.026,.95),(.022,1.0),(.012,1.012),(.0,1.005),(-.002,.96)): VV+=[(*(cc+e[i]*rrr[i]*k),z_) for i in range(48)]
    add(VV,flip(grid(48,5,True))+[tuple(range(192,240))[::-1]],'leather',[bw(np.array([p[0],p[1],.0])) for p in VV])
# press sleeves and trouser legs inside the armour
def squeeze(o,a,b,ref,rfun,l0,l1,marg,off=(0,0,0),pad=.02):
    v=co(o); a=a+np.array(off); d=(b-a); L=np.linalg.norm(d); d=d/L; l=(v-a)@d; q=v-a-l[:,None]*d; r=np.linalg.norm(q,axis=1); m=(l>l0*L-pad)&(l<l1*L+pad)&(r<.16)&(v[:,0]*a[0]>0); t=np.minimum(smst(l0*L-pad,l0*L+.006,l),1-smst(l1*L-.004,l1*L+pad,l)); lim_=rfun(np.clip(l,l0*L,l1*L))-marg; nr=np.where(m,np.minimum(r,r*(1-t)+lim_*t),r); v=a+l[:,None]*d+q*(nr/np.maximum(r,1e-6))[:,None]; o.data.vertices.foreach_set('co',v.astype('f').ravel()); o.data.update()
for sd in'LR':
    e,wr=J(sd+' Forearm'),J(sd+' Hand'); L=np.linalg.norm(wr-e); squeeze(tun,e,wr,None,lambda l:np.interp(l/L,[.22,.45,.75,.98],[.0555,.053,.0435,.0375]),.22,.99,.006)
    k,f=J(sd+' Calf'),J(sd+' Foot'); L2=np.linalg.norm(f-k); squeeze(trs,k,f,None,lambda l:np.interp(l/L2,[.2,.4,.62,.9],[.0745,.0765,.066,.056]),.2,.95,.007,(0,.012,0))
# ---- cowl: a hood worn down, as thick folded loops round the neck
nk=J('Neck'); N=112
for k,(r,zz,tilt,rt,ph) in enumerate(((.083,1.512,.16,.030,0),(.092,1.490,.24,.031,2.1),(.072,1.542,.10,.024,4.0))):
    t=np.linspace(0,2*np.pi,N,endpoint=False); fr=r*(1+.10*np.cos(t)**2*(k==1)); pts=np.stack([fr*np.sin(t)*1.0,.018-fr*np.cos(t)*1.04,zz-tilt*r*np.cos(t)*1.1+.006*np.sin(2*t+ph)],1)
    tube(pts,rt,'clothred',{'Bip01 Neck':.45,'Bip01 Spine2':.55},18,.78,closed=True,rf=lambda a,u,ph=ph:1+.13*math.sin(3*u+a*17+ph)+.09*math.sin(5*u-a*31+ph)+.07*math.sin(a*44+ph))
# scarf tail (3 bones K1..K3)
nu,nv=15,44; VV=[]
for j in range(nv):
    f=j/(nv-1); wd=.072*(1-f)**.75+.012; cx=0.; cz=1.50-.50*f; cy=.150+.05*math.sin(f*2.2)   # the hood's long tail, down the middle of the back
    for i in range(nu): u=i/(nu-1)*2-1; VV.append((cx+u*wd,cy+.012*math.sin(u*5+f*5)*(.4+f)+.010*math.sin(f*13+u*2),cz-(.030*abs(math.sin(u*7.3+1))*(f>.98))))
def kW(p):
    f=np.clip((1.50-p[2])/.62,0,1); c=np.array([0,.33,.66]); w3=np.maximum(0,1-np.abs(f-np.array([.17,.5,.83]))/.33); w3[0]=1 if f<.17 else w3[0]; w3[2]=1 if f>.83 else w3[2]; r0=1-smst(0,.06,f); w3=w3/w3.sum()*(1-r0); return {**{f'K{i+1}':float(x) for i,x in enumerate(w3) if x>.01},'Bip01 Spine2':float(r0)}
two(VV,grid(nu,nv),nu,.003,'clothred',kW,2)
# ---- mantle: a short cape over the shoulders. Rays cast down find the shoulders, so it lies on them whatever the body
TB=BVHTree.FromPolygons([tuple(v) for v in V],[tuple(p.vertices) for p in tun.data.polygons]); CV=co(col); CB=BVHTree.FromPolygons([tuple(v) for v in CV],[tuple(p.vertices) for p in col.data.polygons])
def top_(x,y):
    z=[h[0].z for h in (T_.ray_cast(Vector((x,y,1.60)),Vector((0,0,-1)),.5) for T_ in (TB,CB)) if h[0] is not None]; return max(z) if z else None
def mantle(rx=.285,ryf=.175,ryb=.2,r0=.082,gap=.13,hang=6,nu=81,nv=20):
    ts=np.linspace(gap,2*np.pi-gap,nu); Z=np.full((nv+hang,nu),np.nan); Rr=np.zeros((nv+hang,nu))
    for i,t in enumerate(ts):
        ry=ryf if math.cos(t)>0 else ryb; R_=rx*ry/math.hypot(ry*math.sin(t),rx*math.cos(t)); last=None
        for j in range(nv):
            rho=r0+(R_-r0)*j/(nv-1); h=top_(rho*math.sin(t),CY-rho*math.cos(t)); Rr[j,i]=rho
            if h is not None: h=min(h+.026,1.545-.10*(rho-r0)); last=(rho,h)
            Z[j,i]=h if h is not None else (last[1]-(rho-last[0])*1.6 if last else 1.53)
        Z[:nv,i]=np.minimum.accumulate(Z[:nv,i])
        for k in range(hang): Rr[nv+k,i]=R_+.004+.004*k; Z[nv+k,i]=Z[nv-1,i]-.026*(k+1)
    Z=gaussian_filter(Z,(1.0,2.0),mode='nearest'); f=np.linspace(0,1,nv+hang)[:,None]; Rr=Rr+f**3*.012*np.sin(ts*11)[None,:]+f**2*.006*np.sin(ts*23+1)[None,:]; Z=Z+f**3*.008*np.sin(ts*7+2)[None,:]
    return np.stack([Rr*np.sin(ts)[None,:],CY-Rr*np.cos(ts)[None,:],Z],-1).reshape(-1,3),nu,nv+hang
def capW(p):
    x=p[0]; s='L' if x>0 else 'R'; a=smst(.07,.21,abs(x)); u=smst(.20,.27,abs(x))*smst(1.50,1.40,p[2])*.45; n=smst(1.47,1.53,p[2])*(1-a)*.5
    return {'Bip01 Spine2':(1-a)*(1-n)+1e-4,'Bip01 Neck':n,'Bip01 '+s+' Clavicle':a*(1-u),'Bip01 '+s+' UpperArm':a*u}
MV,mnu,mnv=mantle(); two(MV,grid(mnu,mnv),mnu,.0045,'clothred',capW,2)
c=np.array([0,CY-.118,1.468]); disc(c,np.array([0,-1.,.45]),np.array([0,0,1.]),.034,wt={'Bip01 Spine2':1.},dome=.008,ns=48,rim=.004)          # brooch that closes the mantle
tube(np.array([tp(0.,z_,.021) for z_ in np.linspace(1.36,.995,14)]),.011,'edge',None,8,1.6)                                              # embroidered band down the front
# ---- on the belt: two pouches and a scroll case
def blob(c,up,n,w,h,d,mat,wt=None,k=7):
    up=up/np.linalg.norm(up); pts=[c+up*s for s in np.linspace(-h/2,h/2,k)]; tube(pts,d/2,mat,wt,14,w/d,up=n,rf=lambda a,t:(1-abs(2*a-1)**5)**.45*(1-.12*a))
for t,zz,w_ in((1.05,.915,.085),(-.75,.92,.07)):
    c=tp(t,zz,.058); n=tn(t,zz); up=np.array([0,0,1.]); blob(c,up,n,w_,.095,.05,'leather'); blob(c+up*.022+n*.006,up,n,w_*1.04,.052,.052,'leather'); disc(c+n*.034+up*.002,n,up,.008,dome=.003,ns=12,rim=.001)
    tube([c+up*.045+n*-.02,c+up*.062+n*-.012,c+up*.078+n*-.03],.008,'leather',None,6)
a_=tp(2.15,.94,.062); b_=a_+np.array([.02,.10,-.245]); ax_=(b_-a_)/np.linalg.norm(b_-a_); tube([a_+(b_-a_)*f for f in np.linspace(0,1,6)],.024,'leather',None,12)
for f in(.03,.97): tube([a_+(b_-a_)*f+ax_*s for s in(-.012,0,.012)],.0275,'bronze',None,12)
tube([a_+ax_*.01,a_+np.array([-.01,-.02,.05]),tp(2.0,.975,.045)],.005,'leather',None,6)
# ---- staff, on its own bone so the clips can keep it upright in the hand
G0=J('R Hand')*.4+J('R Finger2')*.6+np.array([0,-.012,-.012]); np.save(OUT+'staff.npy',G0); ST={'Staff':1.}; up=np.array([0,0,1.]); ex,ey=np.array([1.,0,0]),np.array([0,1.,0])
shaft=[G0+up*s+ex*.006*math.sin(s*5)+ey*.005*math.sin(s*7+1) for s in np.linspace(-1.0,.74,30)]
tube(shaft,.0165,'wood',ST,10,rf=lambda a,t:1+.10*math.sin(a*37)*math.sin(t*2+a*9)+.22*math.exp(-((a-.985)/.03)**2)-.25*math.exp(-((a-.0)/.04)**2))
tube([shaft[0]+up*s for s in(-.012,.0,.03)],.019,'steel',ST,10)                                                                           # iron shoe
tp_=shaft[-1]; tube([tp_+up*s for s in(-.035,-.015,.005)],.024,'bronze',ST,12)                                                            # collar under the head
for k in range(4):                                                                                                                         # four gold claws round the crystal
    a=k*np.pi/2+.4; rd=ex*math.cos(a)+ey*math.sin(a); tube([tp_+up*h+rd*(.012+.050*math.sin(min(1,h/.17)*np.pi)**.8*(1-.25*h/.2)) for h in np.linspace(0,.205,12)],.0075,'bronze',ST,8,rf=lambda a,t:1.25-.8*a)
cz=tp_+up*.118; CR=[cz+up*.085,cz-up*.07]+[cz+up*.012+(ex*math.cos(a)+ey*math.sin(a))*.036 for a in np.linspace(0,2*np.pi,6,endpoint=False)]
add(CR,[(0,2+k,2+(k+1)%6) for k in range(6)]+[(1,2+(k+1)%6,2+k) for k in range(6)],'crystal',ST,smooth=False)
for s in(-.30,-.02,.26): tube([G0+up*(s+q) for q in(-.03,0,.03)],.0185,'leather',ST,10)                                                    # leather grip wraps

# ---- headband and topknot
hd=[o for o in O if o.type=='MESH' and o.name.startswith('m009')][0]; HV=co(hd); HV=HV[HV[:,2]>1.60]
zb=1.752; ts=np.linspace(0,2*np.pi,80,endpoint=False); hc=np.array([0,.0])
near_=HV[np.abs(HV[:,2]-zb)<.03]; ch=near_[:,:2].mean(0); aa=np.arctan2(near_[:,0]-ch[0],-(near_[:,1]-ch[1])); rr=np.linalg.norm(near_[:,:2]-ch,axis=1)
rb=np.array([rr[np.abs((aa-t+np.pi)%(2*np.pi)-np.pi)<.16].max() for t in ts]); rb=gaussian_filter(rb,2.5,mode='wrap')+.0035
def hp(t,z_,o): r=np.interp(t%(2*np.pi),np.r_[ts,2*np.pi],np.r_[rb,rb[0]])+o; return np.array([ch[0]+r*math.sin(t),ch[1]-r*math.cos(t),z_-.010*math.cos(t+np.pi)*0+.014*math.cos(t)*0+.012*(1-math.cos(t))*-.9])
H={'Bip01 Head':1.}; V_=[]
for z_,o in((-.017,-.004),(-.0165,.0005),(-.008,.0022),(.004,.0026),(.0135,.001),(.014,-.006)): V_+=[hp(t,zb+z_,o+.0007*math.sin(9*t+z_*300)) for t in ts]
add(V_,grid(80,6,True),'bronze',H)   # a thin gold circlet
p=hp(0.,zb-.001,.0055); disc(p,np.array([0,-1.,.12]),np.array([0,0,1.]),.0165,wt=H,dome=.005,ns=40,rim=.002)
# ---- hair: topknot at the crown, long tail (cards with alpha)
HV_=[];HF=[];HU=[];HW=[]
top=np.array([ch[0],ch[1]+.085,1.585])   # a few short cards at the nape, under the cowl; 
def strip(pts,wd,side,u0,u1,wf):
    b=len(HV_); n=len(pts)
    for i,p in enumerate(pts):
        f=i/(n-1); sd=side[i] if isinstance(side,list) else side
        for k_,m_ in enumerate((-1,0,1)): HV_.append(p+sd*m_*wd*.5*(1-.35*f)); HU.append((u0+(u1-u0)*k_/2,1-f)); HW.append(wf(p,f))
    for i in range(n-1):
        for k_ in(0,1): HF.append((b+i*3+k_,b+i*3+k_+1,b+i*3+k_+4,b+i*3+k_+3))
# tail down the back, bones H1..H3
def hW(p):
    f=np.clip((1.80-p[2])/.42,0,1); w3=np.maximum(0,1-np.abs(f-np.array([.2,.52,.85]))/.33); 
    if f<.2:w3[0]=1
    if f>.85:w3[2]=1
    r0=1-smst(.02,.14,f); w3=w3/w3.sum()*(1-r0); return {**{f'H{i+1}':float(x) for i,x in enumerate(w3) if x>.01},'Bip01 Head':float(r0)}
for i in range(12):
    a=rng.uniform(0,2*np.pi); q=math.sqrt(rng.uniform(0,1)); ox,oy=math.sin(a)*q,math.cos(a)*q; ln=rng.uniform(.03,.05); pts=[];sds=[]
    for f in np.linspace(0,1,14):
        z_=top[2]+.012+.018*math.sin(min(f*5,1)*np.pi)*(f<.2)-ln*max(0,f-.05)**1.05; y_=top[1]+.020+.075*(1-math.exp(-f*6))+.012*math.sin(f*4+oy); sp=.012+.030*min(1,f*2.2)*(1-.35*f); x_=top[0]+ox*sp+.004*math.sin(f*7+a); pts.append(np.array([x_,y_+oy*sp*.55,z_])); sds.append(np.array([math.cos(a*.5),.45*math.sin(a),0]))
    r0=rng.integers(0,4)/4; strip(pts,.022,sds,r0,r0+.25,lambda p,f:hW(p))
me=bpy.data.meshes.new('hair'); me.from_pydata([tuple(v) for v in HV_],[],HF); uv=me.uv_layers.new(name='UVMap'); li=np.empty(len(me.loops),'i'); me.loops.foreach_get('vertex_index',li); uv.data.foreach_set('uv',np.array(HU,'f')[li].ravel()); me.materials.append(bpy.data.materials.new('hair')); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); oh=O.new('hair',me); S.collection.objects.link(oh)
for n_ in sorted({k_ for w_ in HW for k_ in w_}):
    vg=oh.vertex_groups.new(name=n_)
    for i,w_ in enumerate(HW):
        if w_.get(n_,0)>.004: vg.add([i],w_[n_],'REPLACE')
print('hair',len(HF)*2)
# ---- join everything into one mesh
AXES=[(Vector((0,CY,.80)),Vector((0,CY,1.62)))]+[(Vector(J(d_+' '+a_)),Vector(J(d_+' '+b_))) for d_ in'LR' for a_,b_ in(('UpperArm','Forearm'),('Forearm','Hand'),('Calf','Foot'))]
def xfer(p): # tunic and trouser cloth keeps its own weights
    i=near(p); return {n:float(i[k]) for k,n in enumerate(g) if i[k]>.01 and n!='pin'}
VA=[];FA=[];MA=[];WA=[];UA_=[];SM=[]; off=0
for V_,F_,mt,wt,pat,sm in P:
    n=len(V_); VA.append(V_); FA+= [tuple(i+off for i in f) for f in F_]; MA+=[MATS.index(mt)]*len(F_); SM+=[sm]*len(F_)
    WA+= [torsoW(p) for p in V_] if wt is None else (wt if isinstance(wt,list) else [wt]*n); UA_+= [(0,0)]*n if pat is None else [tuple(u) for u in pat]; off+=n
VA=np.concatenate(VA); me=bpy.data.meshes.new('armor'); me.from_pydata([tuple(v) for v in VA],[],FA); [me.materials.append(bpy.data.materials.new(x)) for x in MATS]; me.polygons.foreach_set('material_index',MA); me.polygons.foreach_set('use_smooth',SM)
uv=me.uv_layers.new(name='pat'); li=np.empty(len(me.loops),'i'); me.loops.foreach_get('vertex_index',li); uv.data.foreach_set('uv',np.array(UA_,'f')[li].ravel())
o=O.new('armor',me); S.collection.objects.link(o); names=sorted({k for w_ in WA for k in w_}); VG={n:o.vertex_groups.new(name=n) for n in names}
for i,w_ in enumerate(WA):
    s_=sum(w_.values())
    for k,x in w_.items():
        if x/s_>.004: VG[k].add([i],x/s_,'REPLACE')
bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-6); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); loose=[v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm,geom=loose,context='VERTS'); bm.to_mesh(me); bm.free()

# find inverted faces: flip any piece that faces the body axis (games draw one side only)
bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); seen=set(); lat=0
for f0 in bm.faces:
    if f0.index in seen: continue
    st=[f0]; isl=[]; seen.add(f0.index)
    while st:
        f=st.pop(); isl.append(f)
        for e in f.edges:
            for h in e.link_faces:
                if h.index not in seen: seen.add(h.index); st.append(h)
    # signed volume around the piece's centre: negative means inverted
    c0=sum((f.calc_center_median() for f in isl),Vector())/len(isl); vol=sum((f.calc_center_median()-c0).dot(f.normal)*f.calc_area() for f in isl); ar=sum(f.calc_area() for f in isl)
    if len(isl)<=40 or abs(vol)<ar*.0008: # open, thin pieces: compare with the nearest body or limb axis
        nn=sum((f.normal*f.calc_area() for f in isl),Vector()); 
        if nn.length>ar*.12:
            c1=min((a_+(b_-a_)*max(0,min(1,(c0-a_).dot(b_-a_)/(b_-a_).length_squared)) for a_,b_ in AXES),key=lambda q:(q-c0).length); vol=nn.dot(c0-c1)
    if vol<0:
        lat+=1; [f.normal_flip() for f in isl]
bm.to_mesh(me); bm.free(); print('flipped',lat,'pieces')
me.calc_loop_triangles(); print('armour',len(me.vertices),len(me.loop_triangles),'triangles',names)
for x in('tunic','trousers'):
    q=O[x]; q.vertex_groups.remove(q.vertex_groups['pin']) if 'pin' in q.vertex_groups else None; q.data.materials.clear(); q.data.materials.append(bpy.data.materials['clothdark' if x=='tunic' else 'clothblack']); q.modifiers.clear()
bpy.ops.wm.save_as_mainfile(filepath=OUT+'s2.blend')
