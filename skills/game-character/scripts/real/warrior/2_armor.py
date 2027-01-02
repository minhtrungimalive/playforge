import os,sys
sys.path[:0]=[os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from paths import RB,OUT
# Stage 2: armour, belt, skirt, boots, scarf, hair, sword
import bpy,bmesh,numpy as np,math,sys
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from base import restM,W,co
rng=np.random.default_rng(7)
bpy.ops.wm.open_mainfile(filepath=OUT+'s1.blend'); S=bpy.context.scene
O=bpy.data.objects; tun,trs,col=O['tunic'],O['trousers'],O['col']; a2=[o for o in O if o.type=='ARMATURE' and any(c.name.startswith('m024') for c in o.children)][0]; R=restM(a2)
J=lambda n:np.array(R['Bip01 '+n].translation)
def act(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
MATS=['steel','bronze','leather','cord','clothred','clothdark','clothblack','wrap','edge']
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
# ---- body armour
def lim(z,back): # half the covered angle; closed all round below the armpit
    return np.pi if z<1.285 else np.interp(z,[1.285,1.33,1.40,1.46],[1.02,.86,.80,.62] if not back else [1.05,.9,.86,.72])
ht=.058; step=.0395; z=1.013; row=0
while z<1.452:
    for ctr,back in((0,0),(np.pi,1)):
        L=min(lim(z,back),np.pi/2); rr0=float(np.mean(rad(np.linspace(0,2*np.pi,40),z)))+.012; N=max(2,round(2*L*rr0/.0335)); wd=2*L*rr0/N*1.13; PV,PF=plate(wd,ht)
        for i in range(N):
            t=ctr-L+(i+.5+(row%2)*0)*2*L/N; p=tp(t,z,.0125); n=tn(t,z); wt=torsoW(p); place(PV,PF,p,n,np.array([0,0,1.]),-.075,'steel',wt); cord(p+n*.0045-np.array([0,0,.001]),n,np.array([0,0,1.]),wt)
    z+=step; row+=1
# leather edging along the top
for ctr,back in((0,0),(np.pi,1)):
    zt=1.475 if not back else 1.485; q=[]
    for z_ in np.linspace(1.27,zt,14): q.append((ctr-lim(z_,back)-.02,z_))
    for t in np.linspace(-1,1,14)[1:-1]: q.append((ctr+t*(lim(zt,back)+.02),zt-.018*(1-t*t)))
    for z_ in np.linspace(zt,1.27,14): q.append((ctr+lim(z_,back)+.02,z_))
    pts=np.array([tp(t,z_,.014) for t,z_ in q]); tube(pts,.0085,'leather',None,8,1)
# shoulder straps: flat leather over the shoulder
for s in(-1,1):
    A=tp(s*.50,1.455,.016); B=tp(np.pi-s*.56,1.468,.016); ys=np.linspace(A[1],B[1],18); xs=np.linspace(A[0],B[0],18)+s*.012*np.sin(np.linspace(0,np.pi,18)); zs=[]
    for x_,y_ in zip(xs,ys):
        q=V[(np.abs(V[:,0]-x_)<.022)&(np.abs(V[:,1]-y_)<.02)&(V[:,2]>1.38)]; zs.append(q[:,2].max() if len(q) else np.nan)
    zs=np.array(zs); k=np.isfinite(zs); zs=np.interp(np.arange(18),np.nonzero(k)[0],zs[k]); zs[0]=A[2]; zs[-1]=B[2]; zs=gaussian_filter(zs,1.0,mode='nearest'); pts=np.c_[xs,ys,zs]; T_=np.gradient(pts,axis=0); nn=np.cross(T_,np.array([1.,0,0])); nn*=np.sign(nn[:,2:3]+1e-9); nn/=np.linalg.norm(nn,axis=1,keepdims=True); pts=pts+nn*.010
    tube(pts,.024,'leather',None,12,1.0,rf=lambda a,t:np.interp(abs(math.sin(t)),[0,.5,1],[1,.42,.22]),up=nn)
    for k_ in(1,16): disc(pts[k_]+nn[k_]*.004,nn[k_],np.array([0,0,1.]) if abs(nn[k_][2])<.8 else np.array([0,1.,0]),.011,dome=.004,ns=16,rim=.0015,wt=torsoW(pts[k_]))
# ---- bronze chest mirror with a drum pattern (its own pattern UV)
zc=1.285; c=tp(0.,zc,.034); disc(c,tn(0.,zc)+np.array([0,0,.05]),np.array([0,0,1.]),.083,wt=torsoW(c))
for s in(-1,1): c=tp(np.pi,1.33,.030)
disc(c,tn(np.pi,1.33),np.array([0,0,1.]),.075,wt=torsoW(c))
# ---- diagonal strap + sword on the back
q=[]
for u in np.linspace(0,1,64): q.append((-.60+u*3.9,1.462-.47*math.sin(min(u,1)*math.pi*.93)))
up=np.array([tn(t,z_) for t,z_ in q]); tube(np.array([tp(t,z_,.0225) for t,z_ in q]),.0165,'leather',None,8,1,up=np.cross(np.gradient(np.array([tp(t,z_) for t,z_ in q]),axis=0),up),rf=lambda a,t:.24 if abs(math.sin(t))<.5 else 1)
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
    parts=[]
    for ctr,hw,zb in((0,.62,.50),(np.pi,.80,.47),(np.pi/2,.92,.56),(-np.pi/2,.92,.56)):
        nu,nv=41,33; u=np.linspace(-1,1,nu); v=np.linspace(0,1,nv); V=[]
        for j in v:
            z_=.965-(.965-zb)*j; base=rad(ctr+u*hw,np.full(nu,max(.905,z_)))+.012+.05*j**.8+(.012 if abs(abs(ctr)-np.pi/2)<.1 else .026); base+=.010*j*np.sin(u*9+ctr)
            t=ctr+u*hw; V+=[(b*math.sin(q),CY-b*math.cos(q),z_) for b,q in zip(base,t)]
        parts.append((np.array(V),grid(nu,nv),nu))
    return parts
SK=[]
for q in(trs,):
    act(q); bpy.ops.object.modifier_add(type='COLLISION'); q.collision.thickness_outer=.008; q.collision.cloth_friction=8
for VV,FF,nu in skirt():
    me=bpy.data.meshes.new('panel'); me.from_pydata([tuple(v) for v in VV],[],FF); o=O.new('panel',me); S.collection.objects.link(o); act(o)
    vg=o.vertex_groups.new(name='pin'); vg.add(list(range(nu*2)),1,'REPLACE'); m=o.modifiers.new('cl','CLOTH'); s=m.settings; s.quality=7; s.mass=.3; s.vertex_group_mass='pin'; s.bending_model='ANGULAR'; s.bending_stiffness=.4; s.air_damping=3; m.collision_settings.distance_min=.006
    S.frame_start=1; S.frame_end=45; m.point_cache.frame_end=45
    for f in range(1,46): S.frame_set(f)
    e=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); vv=np.empty(len(e.vertices)*3,'f'); e.vertices.foreach_get('co',vv); vv=vv.reshape(-1,3); print('panel',np.abs(vv-VV).max()); SK.append((vv,FF,nu)); S.frame_set(1); O.remove(o)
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
for vv,FF,nu in SK: two(vv,FF,nu,.0035,'clothblack',skW)
# ---- hip armour (plate panels)
tree=BVHTree.FromPolygons([tuple(v) for vv,_,_ in SK for v in vv],[tuple(i+k for i in f) for k,(vv,FF,_) in zip(np.cumsum([0]+[len(x[0]) for x in SK]),SK) for f in FF])
def hit(t,z_):
    d=np.array([math.sin(t),-math.cos(t),0]); h=tree.ray_cast(Vector((0,CY,z_))+Vector(d)*.6,Vector(-d),.55); return np.array(h[0]) if h[0] else None
for ctr,hw,nr in((.80,.36,8),(-.80,.36,8),(1.62,.36,7),(-1.62,.36,7),(2.45,.34,7),(-2.45,.34,7)):
    zt=.905; Rz=[]
    for k in range(nr):
        z_=zt-k*.037; rs=[hit(ctr+x*hw,z_-.01) for x in(-.8,-.4,0,.4,.8)]; Rz.append(max([math.hypot(q[0],q[1]-CY) for q in rs if q is not None]+[0]))
    Rz=np.maximum.accumulate(np.array(Rz))+.012; Rz=np.maximum(Rz,rad(ctr,.91)+.04+np.arange(nr)*.004)
    bone='S_F' if abs(ctr)<1.2 else 'S_B' if abs(ctr)>2 else('S_L' if ctr>0 else 'S_R')
    for k in range(nr-1,-1,-1):
        z_=zt-k*.037; n0=5+(k>3); L=hw*(1+.05*k); wd=2*L*Rz[k]/n0*1.12; PV,PF=plate(wd,.054,back=True)
        wt=skW(np.array([math.sin(ctr)*.2,CY-math.cos(ctr)*.2,z_-.02]))
        for i in range(n0):
            t=ctr-L+(i+.5)*2*L/n0; d=np.array([math.sin(t),-math.cos(t),0.]); p=np.array([0,CY,z_-.02])+d*Rz[k]; place(PV,PF,p,d+np.array([0,0,.05]),np.array([0,0,1.]),-.09,'steel',wt); cord(p+d*.0045,d,np.array([0,0,1.]),wt)
    # bronze lower edge
    k=nr-1; L=hw*(1+.05*k); pts=[np.array([math.sin(t)*(Rz[k]+.006),CY-math.cos(t)*(Rz[k]+.006),zt-k*.037-.047]) for t in np.linspace(ctr-L,ctr+L,10)]; tube(pts,.0065,'bronze',skW(np.array([math.sin(ctr)*.2,CY-math.cos(ctr)*.2,.6])),8)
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
    # 5 overlapping bands, upper over lower
    for k in range(5,0,-1):
        l0=.010+k*.030; r0=.083-k*.0012; wt={UA:.62+.075*k,CL:.38-.075*k} if k<5 else {UA:1.}
        shell(sh,d,o,q,[(l0+v*.046,r0+.004+.0085*v+(.0035 if v>.82 else 0)) for v in np.linspace(0,1,7)],-1.62+.03*k,1.62-.03*k,25,'steel',wt,.004,'bronze')
        for t in(-1.25,-.42,.42,1.25): p=sh+d*(l0+.018)+(o*math.cos(t)+q*math.sin(t))*(r0+.0085); nn=o*math.cos(t)+q*math.sin(t); cord(p,nn,-d,wt,.022,.007,.003)
    # shoulder cap
    cap=[(.052-.108*math.cos(a)*.92-.004,.095*math.sin(a)+.004) for a in np.linspace(.32,1.62,13)]; cap+=[(cap[-1][0]+.012,cap[-1][1]+.004),(cap[-1][0]+.017,cap[-1][1]+.0075)]
    shell(sh,d,o,q,cap,-1.75,1.75,33,'steel',{UA:.55,CL:.45},.005,'bronze',True)
    for t in(-1.3,-.65,0,.65,1.3): nn=o*math.cos(t)+q*math.sin(t); disc(sh+d*.030+nn*.0985,nn,-d,.0085,wt={UA:.55,CL:.45},dome=.004,ns=12,rim=.001)
    # gloves
    d,o,q,L=limbframe(el,wr,np.array([s*.5,.6,.62])); FA='Bip01 '+sd+' Forearm'; wt={FA:1.}
    rb=lambda l:np.interp(l/L,[.22,.45,.75,.98],[.0555,.053,.0435,.0375]); ls=np.linspace(.22,.99,11)*L
    shell(el,d,o,q,[(l,rb(l)) for l in ls],0,2*np.pi,28,'leather',wt,.004)
    for l in(ls[0]+.003,ls[-1]-.003): 
        A=np.linspace(0,2*np.pi,28,endpoint=False); tube([el+d*l+(o*math.cos(t)+q*math.sin(t))*(rb(l)+.001) for t in A],.0045,'bronze',wt,6,closed=True,up=d)
    for t in np.linspace(-1.15,1.15,5):
        pts=[el+d*l+(o*math.cos(t)+q*math.sin(t))*(rb(l)+.0035) for l in ls[1:-1]]; tube(pts,.0078,'steel',wt,8,1,up=np.cross(d,o*math.cos(t)+q*math.sin(t)),rf=lambda a,t_:(.42 if abs(math.sin(t_))<.6 else 1)*(1-.35*max(0,abs(a-.5)*2-.8)*5*.5))
    for l in(ls[2]+.006,ls[-3]-.006):
        A=np.linspace(0,2*np.pi,28,endpoint=False); tube([el+d*l+(o*math.cos(t)+q*math.sin(t))*(rb(l)+(.0085 if math.cos(t)>.3 else .003)) for t in A],.0065,'leather',wt,6,closed=True,up=d,rf=lambda a,t:.5 if abs(math.cos(t))>.6 else 1)
    # greaves
    kn,an_=J(sd+' Calf'),J(sd+' Foot'); d,o,q,L=limbframe(kn,an_,np.array([s*.22,-1.,0])); CA='Bip01 '+sd+' Calf'; wt={CA:1.}; oc=(0,.012,0)
    rg=lambda l:np.interp(l/L,[.2,.4,.62,.9],[.0745,.0765,.066,.056]); ls=np.linspace(.2,.90,12)*L
    shell(kn,d,o,q,[(l,rg(l)) for l in ls],0,2*np.pi,32,'leather',wt,.004,off=oc)
    ridge=lambda l:(lambda t:rg(l)+.006+.011*math.exp(-(t/.22)**2)); lm=np.linspace(.13,.86,15)*L
    shell(kn,d,o,q,[(l,(lambda t,l=l:ridge(max(l,.2*L))(t)+(.016*smst(.2*L,.12*L,l)))) for l in lm],-1.12,1.12,29,'steel',wt,.004,'bronze',True,off=oc)
    for l in(ls[3],ls[-3]): A=np.linspace(0,2*np.pi,32,endpoint=False); tube([kn+np.array(oc)+d*l+(o*math.cos(t)+q*math.sin(t))*(ridge(l)(t)*(1 if math.cos(t)>.35 else 0)+(rg(l) if math.cos(t)<=.35 else 0)+.002) for t in A],.008,'leather',wt,6,closed=True,up=d,rf=lambda a,t:.45 if abs(math.cos(t))>.6 else 1)
    disc(kn+np.array(oc)+d*(.115*L)+o*(.094),o+np.array([0,0,.25]),np.array([0,0,1.]),.036,wt=wt,dome=.014,ns=40,rim=.003)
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
# ---- scarf: several folded loops
nk=J('Neck'); N=112
for k,(r,zz,tilt,rt,ph) in enumerate(((.083,1.512,.16,.030,0),(.092,1.490,.24,.031,2.1),(.072,1.542,.10,.024,4.0))):
    t=np.linspace(0,2*np.pi,N,endpoint=False); fr=r*(1+.10*np.cos(t)**2*(k==1)); pts=np.stack([fr*np.sin(t)*1.0,.018-fr*np.cos(t)*1.04,zz-tilt*r*np.cos(t)*1.1+.006*np.sin(2*t+ph)],1)
    tube(pts,rt,'clothred',{'Bip01 Neck':.45,'Bip01 Spine2':.55},18,.78,closed=True,rf=lambda a,u,ph=ph:1+.13*math.sin(3*u+a*17+ph)+.09*math.sin(5*u-a*31+ph)+.07*math.sin(a*44+ph))
# scarf tail (3 bones K1..K3)
nu,nv=15,44; VV=[]
for j in range(nv):
    f=j/(nv-1); wd=.045+.055*f; cx=-.075-.045*f; cz=1.50-.62*f; cy=.150+.045*math.sin(f*2.2)
    for i in range(nu): u=i/(nu-1)*2-1; VV.append((cx+u*wd,cy+.012*math.sin(u*5+f*5)*(.4+f)+.010*math.sin(f*13+u*2),cz-(.030*abs(math.sin(u*7.3+1))*(f>.98))))
def kW(p):
    f=np.clip((1.50-p[2])/.62,0,1); c=np.array([0,.33,.66]); w3=np.maximum(0,1-np.abs(f-np.array([.17,.5,.83]))/.33); w3[0]=1 if f<.17 else w3[0]; w3[2]=1 if f>.83 else w3[2]; r0=1-smst(0,.06,f); w3=w3/w3.sum()*(1-r0); return {**{f'K{i+1}':float(x) for i,x in enumerate(w3) if x>.01},'Bip01 Spine2':float(r0)}
two(VV,grid(nu,nv),nu,.003,'clothred',kW,2)
# ---- large sword on the back
c=np.array([.03,.205,1.24]); d=np.array([-.55,.0,.835]); d/=np.linalg.norm(d); bk=np.array([0,1.,0]); DRAWN=bool(os.environ.get('SWORD_IN_HAND'))   # set it to put the sword on its own bone, for a fighter who holds it
if DRAWN:   # built standing in the closed hand, blade up: a bone is keyed by rotation only, so the sword must already sit where it is held
    GRIP=J('R Hand')*.4+J('R Finger2')*.6+np.array([0,-.012,-.012]); d=np.array([0,0,-1.]); bk=np.array([1.,0,0]); c=GRIP-d*.41
x=np.cross(d,bk)
sw={'Sword':1.} if DRAWN else {'Bip01 Spine2':.7,'Bip01 Spine1':.3}; np.save(OUT+'sword.npy',np.array([c+d*.41,-d]))   # grip point and blade direction
def bar(l0,l1,secs,mat,n=16):
    V=[]
    for f,wx,wy in secs: 
        for k in range(n): t=2*np.pi*k/n; ct,st=math.cos(t),math.sin(t); V.append(c+d*(l0+(l1-l0)*f)+x*wx*np.sign(ct)*abs(ct)**.6+bk*wy*np.sign(st)*abs(st)**.8)
    add(V,grid(n,len(secs),True)+[tuple(range(n))[::-1],tuple((len(secs)-1)*n+k for k in range(n))],mat,sw)
bar(-.52,.26,[(0,.004,.003),(.05,.024,.006),(.5,.029,.008),(1,.031,.009)],'steel') if DRAWN else bar(-.52,.26,[(0,.018,.011),(.01,.029,.013),(.5,.031,.0135),(1,.033,.0145)],'wrap')
for a,b,e_ in(((.20,.275,.005),) if DRAWN else ((-.535,-.44,.004),(-.12,-.07,.0035),(.20,.275,.005))): bar(a,b,[(0,.026+e_,.012+e_),(.06,.030+e_,.0145+e_),(.94,.031+e_,.0145+e_),(1,.027+e_,.012+e_)],'bronze')
bar(.275,.300,[(0,.03,.016),(.1,.074,.017),(.5,.080,.019),(.9,.074,.017),(1,.025,.014)],'bronze')
bar(.30,.52,[(j/23,.0135+.0016*abs(math.sin(j*1.5)),.0115+.0016*abs(math.sin(j*1.5))) for j in range(24)],'cord'); bar(.52,.575,[(0,.014,.012),(.15,.021,.017),(.5,.025,.02),(.85,.019,.016),(1,.007,.007)],'bronze')
# ---- headband and topknot
hd=[o for o in O if o.type=='MESH' and o.name.startswith('m024')][0]; HV=co(hd); HV=HV[HV[:,2]>1.60]
zb=1.752; ts=np.linspace(0,2*np.pi,80,endpoint=False); hc=np.array([0,.0])
near_=HV[np.abs(HV[:,2]-zb)<.03]; ch=near_[:,:2].mean(0); aa=np.arctan2(near_[:,0]-ch[0],-(near_[:,1]-ch[1])); rr=np.linalg.norm(near_[:,:2]-ch,axis=1)
rb=np.array([rr[np.abs((aa-t+np.pi)%(2*np.pi)-np.pi)<.16].max() for t in ts]); rb=gaussian_filter(rb,2.5,mode='wrap')+.0035
def hp(t,z_,o): r=np.interp(t%(2*np.pi),np.r_[ts,2*np.pi],np.r_[rb,rb[0]])+o; return np.array([ch[0]+r*math.sin(t),ch[1]-r*math.cos(t),z_-.010*math.cos(t+np.pi)*0+.014*math.cos(t)*0+.012*(1-math.cos(t))*-.9])
H={'Bip01 Head':1.}; V_=[]
for z_,o in((-.017,-.004),(-.0165,.0005),(-.008,.0022),(.004,.0026),(.0135,.001),(.014,-.006)): V_+=[hp(t,zb+z_,o+.0007*math.sin(9*t+z_*300)) for t in ts]
add(V_,grid(80,6,True),'clothred',H)
p=hp(0.,zb-.001,.0055); disc(p,np.array([0,-1.,.12]),np.array([0,0,1.]),.0165,wt=H,dome=.005,ns=40,rim=.002)
# ---- hair: topknot at the crown, long tail (cards with alpha)
HV_=[];HF=[];HU=[];HW=[]
top=np.array([ch[0],ch[1]+.045,1.822]); 
def strip(pts,wd,side,u0,u1,wf):
    b=len(HV_); n=len(pts)
    for i,p in enumerate(pts):
        f=i/(n-1); sd=side[i] if isinstance(side,list) else side
        for k_,m_ in enumerate((-1,0,1)): HV_.append(p+sd*m_*wd*.5*(1-.35*f)); HU.append((u0+(u1-u0)*k_/2,1-f)); HW.append(wf(p,f))
    for i in range(n-1):
        for k_ in(0,1): HF.append((b+i*3+k_,b+i*3+k_+1,b+i*3+k_+4,b+i*3+k_+3))
# hair combed back from the headband to the knot
for ly in range(3):
    for t in np.linspace(-np.pi,np.pi,54+ly*4,endpoint=False)+ly*.05:
        a=hp(t,zb+.006,-.003+ly*.0012); e=top+np.array([.012*math.sin(t),-.014*math.cos(t),-.008]); mid=(a+e)/2; q=mid-np.array([ch[0],ch[1]+.01,1.70]); mid=mid+q/np.linalg.norm(q)*(.020+.007*math.cos(t)+.002*ly); u=np.linspace(0,1,7)[:,None]; pts=(1-u)**2*a+2*u*(1-u)*(2*mid-(a+e)/2)+u*u*e; tn_=e-a; sd=np.cross(tn_,mid-np.array([ch[0],ch[1],1.70])); sd/=np.linalg.norm(sd); r0=rng.integers(0,4)/4; strip(list(pts),.020,sd,r0,r0+.25,lambda p,f:{'Bip01 Head':1.})
# knot
for i in range(34):
    a0=rng.uniform(0,2*np.pi); tl=rng.uniform(-.5,.5); R_=.021+rng.uniform(-.003,.003); c0=top+np.array([0,0,.010+tl*.018]); pts=[];sds=[]
    for a in np.linspace(a0,a0+3.6,12): rr_=np.array([math.sin(a),-math.cos(a),.0]); pts.append(c0+rr_*R_*math.sqrt(1-(tl*1.25)**2)+np.array([0,0,.004*math.sin(a*1.5+i)])); sds.append(np.array([0,0,1.])*math.sqrt(max(.05,1-(tl*1.6)**2))-rr_*tl)
    r0=rng.integers(0,4)/4; strip(pts,.017,sds,r0,r0+.25,lambda p,f:{'Bip01 Head':1.})
pin=top+np.array([0,0,.010]); tube([pin+np.array([x_,0,x_*.12]) for x_ in np.linspace(-.062,.062,8)],.0028,'bronze',H,8); disc(pin+np.array([-.062,0,-.0075]),np.array([-1.,0,0]),np.array([0,0,1.]),.006,wt=H,dome=.003,ns=12,rim=.001)
ringP=[top+np.array([.0215*math.sin(t),-.0215*math.cos(t),-.006]) for t in np.linspace(0,2*np.pi,28,endpoint=False)]; tube(ringP,.0048,'bronze',H,8,closed=True)
# tail down the back, bones H1..H3
def hW(p):
    f=np.clip((1.80-p[2])/.42,0,1); w3=np.maximum(0,1-np.abs(f-np.array([.2,.52,.85]))/.33); 
    if f<.2:w3[0]=1
    if f>.85:w3[2]=1
    r0=1-smst(.02,.14,f); w3=w3/w3.sum()*(1-r0); return {**{f'H{i+1}':float(x) for i,x in enumerate(w3) if x>.01},'Bip01 Head':float(r0)}
for i in range(64):
    a=rng.uniform(0,2*np.pi); q=math.sqrt(rng.uniform(0,1)); ox,oy=math.sin(a)*q,math.cos(a)*q; ln=rng.uniform(.30,.44); pts=[];sds=[]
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
    q=O[x]; q.vertex_groups.remove(q.vertex_groups['pin']) if 'pin' in q.vertex_groups else None; q.data.materials.clear(); q.data.materials.append(bpy.data.materials['clothred' if x=='tunic' else 'clothdark']); q.modifiers.clear()
bpy.ops.wm.save_as_mainfile(filepath=OUT+'s2.blend')
