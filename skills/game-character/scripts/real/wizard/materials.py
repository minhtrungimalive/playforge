import os,sys
sys.path[:0]=[os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from paths import RB,OUT
import bpy,numpy as np,math,glob
from PIL import Image,ImageDraw
def drum(path=OUT+'sigil.png',n=1024):
    """The pattern pressed into the gold: an eight-pointed star in rings of marks. Grey height map, light is raised."""
    s=2; N=n*s; im=Image.new('L',(N,N),90); d=ImageDraw.Draw(im); c=N/2; P=lambda r,t:(c+r*c*math.sin(t),c-r*c*math.cos(t))
    def ring(r,w,v): d.ellipse([c-r*c,c-r*c,c+r*c,c+r*c],outline=v,width=int(w*c))
    for k,(ro,ri,v) in enumerate(((.62,.26,225),(.46,.20,170))): d.polygon([P(ro if i%2==0 else ri,math.pi*i/8+k*math.pi/8) for i in range(16)],fill=v)
    d.ellipse([c-.15*c,c-.15*c,c+.15*c,c+.15*c],fill=250); d.ellipse([c-.07*c,c-.07*c,c+.07*c,c+.07*c],fill=120)
    for r in(.66,.69,.84,.87): ring(r,.012,220)
    for i in range(24):
        t=2*math.pi*i/24; k=i%3
        if k==0: d.line([P(.72,t-.05),P(.81,t),P(.72,t+.05)],fill=215,width=int(.012*c))
        elif k==1: x,y=P(.765,t); r=.03*c; d.ellipse([x-r,y-r,x+r,y+r],outline=215,width=int(.011*c))
        else: d.line([P(.72,t),P(.81,t)],fill=215,width=int(.012*c)); d.line([P(.765,t-.045),P(.765,t+.045)],fill=215,width=int(.012*c))
    for i in range(72): t=2*math.pi*i/72; d.line([P(.90,t),P(.965,t+.02)],fill=150,width=int(.010*c))
    im.resize((n,n),Image.LANCZOS).save(path); return path
def build():
    """each material exposes colour, roughness and metal sockets for baking"""
    img=bpy.data.images.load(drum()); img.colorspace_settings.name='Non-Color'
    for m in bpy.data.materials:
        if m.name not in('steel','bronze','leather','cord','clothred','clothdark','clothblack','wrap','edge','wood','crystal'): continue
        m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes.new; L=nt.links.new; k=m.name
        tc=N('ShaderNodeTexCoord').outputs['Object']
        def noise(s,d=6,r=.6,v=tc,dist=0):
            n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=s; n.inputs['Detail'].default_value=d; n.inputs['Roughness'].default_value=r; n.inputs['Distortion'].default_value=dist; L(v,n.inputs['Vector']); return n.outputs[0]
        def rmp(x,*st):
            r=N('ShaderNodeValToRGB'); e=r.color_ramp.elements
            while len(e)<len(st): e.new(.5)
            for q,(p,c) in zip(e,st): q.position=p; q.color=(c,c,c,1) if not isinstance(c,tuple) else (*c,1)
            L(x,r.inputs[0]); return r.outputs[0]
        def mth(op,a,b=None):
            n=N('ShaderNodeMath'); n.operation=op; n.use_clamp=False
            for i,x in enumerate((a,b)):
                if x is None: continue
                if isinstance(x,(int,float)): n.inputs[i].default_value=x
                else: L(x,n.inputs[i])
            return n.outputs[0]
        def mix(f,a,b,mode='MIX'):
            n=N('ShaderNodeMix'); n.data_type='RGBA'; n.blend_type=mode
            for s,x in((n.inputs[0],f),(n.inputs[6],a),(n.inputs[7],b)):
                if isinstance(x,(int,float)): s.default_value=x if s==n.inputs[0] else (x,x,x,1)
                elif isinstance(x,tuple): s.default_value=(*x,1)
                else: L(x,s)
            return n.outputs[2]
        aon=N('ShaderNodeAmbientOcclusion'); aon.inputs['Distance'].default_value=.02; aon.samples=8; ao=aon.outputs['AO']; dirt=rmp(ao,(.25,1),(.85,0))
        aob=N('ShaderNodeAmbientOcclusion'); aob.inputs['Distance'].default_value=.14; aob.samples=8; AO=aob.outputs['AO']
        geo=N('ShaderNodeNewGeometry'); bev=N('ShaderNodeBevel'); bev.samples=6; bev.inputs['Radius'].default_value=.0022
        dt=N('ShaderNodeVectorMath'); dt.operation='DOT_PRODUCT'; L(bev.outputs[0],dt.inputs[0]); L(geo.outputs['Normal'],dt.inputs[1]); edge=rmp(dt.outputs['Value'],(.90,1),(.995,0))
        big=noise(9,5); fine=noise(160,4,.7); mid=noise(38,6,.65)
        z=N('ShaderNodeSeparateXYZ'); L(tc,z.inputs[0]); mud=mth('MULTIPLY',rmp(z.outputs[2],(.0,1),(.55,0)),rmp(mid,(.35,0),(.65,1)))
        bumps=[]; metal=0.
        if k in('steel','bronze'):
            st=N('ShaderNodeMapping'); st.inputs['Scale'].default_value=(1,1,.12); L(tc,st.inputs[0]); scr=noise(420,3,.8,st.outputs[0]); pit=noise(300,3,.6)
            if k=='steel': c=mix(rmp(big,(.35,0),(.7,1)),(.085,.088,.095),(.17,.168,.165)); c=mix(mth('MULTIPLY',edge,rmp(mid,(.3,.35),(.6,1))),c,(.56,.545,.52)); rust=mth('MULTIPLY',dirt,rmp(mid,(.42,0),(.62,1))); c=mix(rust,c,(.075,.032,.016)); r=mth('ADD',mth('ADD',.34,mth('MULTIPLY',big,.18)),mth('MULTIPLY',rust,.4)); r=mth('SUBTRACT',r,mth('MULTIPLY',edge,.12)); metal=mth('SUBTRACT',1.,mth('MULTIPLY',rust,.8))
            else: c=mix(rmp(big,(.3,0),(.7,1)),(.42,.25,.055),(.66,.44,.12)); c=mix(edge,c,(.95,.78,.38)); pat=mth('MULTIPLY',dirt,rmp(mid,(.38,0),(.60,1))); c=mix(pat,c,(.045,.085,.062)); r=mth('ADD',mth('ADD',.27,mth('MULTIPLY',big,.2)),mth('MULTIPLY',pat,.45)); metal=mth('SUBTRACT',1.,mth('MULTIPLY',pat,.85))
            bumps=[(scr,.00004),(pit,.00010),(mid,.0004)]
            uv=N('ShaderNodeUVMap'); uv.uv_map='pat'; t=N('ShaderNodeTexImage'); t.image=img; t.extension='CLIP'
            sx=N('ShaderNodeSeparateXYZ'); L(uv.outputs[0],sx.inputs[0]); on=mth('GREATER_THAN',mth('ADD',sx.outputs[0],sx.outputs[1]),.0001)
            if k=='bronze':
                L(uv.outputs[0],t.inputs[0]); h=mth('MULTIPLY',t.outputs[0],on); bumps.append((h,.0016)); lo=mth('MULTIPLY',on,rmp(t.outputs[0],(.33,1),(.6,0))); c=mix(mth('MULTIPLY',lo,.72),c,(.03,.028,.018)); r=mth('ADD',r,mth('MULTIPLY',lo,.25))
        elif k=='crystal':
            c=mix(rmp(big,(.3,0),(.7,1)),(.10,.42,.60),(.35,.80,.95)); r=mth('ADD',.06,mth('MULTIPLY',mid,.05)); bumps=[(mid,.0002)]
        elif k in('leather','wrap','wood'):
            v=N('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=330; L(tc,v.inputs['Vector']); cell=rmp(v.outputs[0],(0,0),(.12,1)); cr=rmp(noise(46,8,.75,dist=.8),(.485,1),(.5,.25),(.515,1))
            a,b,e=((.050,.024,.013),(.125,.062,.030),(.34,.20,.115)) if k=='leather' else ((.060,.034,.018),(.150,.090,.045),(.36,.25,.14)) if k=='wood' else ((.018,.015,.014),(.045,.036,.030),(.16,.12,.09)); c=mix(rmp(big,(.3,0),(.7,1)),a,b); c=mix(mth('MULTIPLY',edge,.75),c,e); c=mix(mth('MULTIPLY',mth('SUBTRACT',1.,cr),.3),c,a); c=mix(dirt,c,(.014,.010,.008)); r=mth('ADD',.50,mth('MULTIPLY',mid,.28)); bumps=[(cell,.00022),(cr,.0004),(mid,.0008)]
        else:
            A,B={'clothred':((.070,.007,.012),(.135,.016,.024)),'cord':((.17,.018,.014),(.30,.045,.030)),'clothdark':((.010,.018,.058),(.026,.046,.135)),'clothblack':((.016,.017,.021),(.038,.038,.043)),'edge':((.26,.15,.045),(.48,.30,.09))}[k]
            wv=[]; 
            for ax,ro in(('X',(0,0,0)),('Z',(0,0,0)),('Y',(0,0,0))):
                t=N('ShaderNodeTexWave'); t.bands_direction=ax; t.inputs['Scale'].default_value=210 if k!='cord' else 120; t.inputs['Distortion'].default_value=.6; t.inputs['Detail'].default_value=1; L(tc,t.inputs[0]); wv.append(t.outputs[1])
            w_=mth('MULTIPLY',mth('ADD',wv[0],wv[2]),wv[1]); c=mix(rmp(big,(.3,0),(.7,1)),A,B); c=mix(mth('MULTIPLY',w_,.12),c,tuple(min(1,x*1.8) for x in B)); c=mix(rmp(noise(70,5,.7),(.60,0),(.78,.25)),c,tuple(x*1.5+.006 for x in B)); c=mix(mth('MULTIPLY',edge,.35),c,tuple(x*2+.03 for x in B)); c=mix(mth('MULTIPLY',dirt,.75),c,tuple(x*.25 for x in A)); r=mth('ADD',.78,mth('MULTIPLY',mid,.18)); bumps=[(w_,.00035),(mid,.0012),(fine,.0002)]
        c=mix(mth('MULTIPLY',mud,.55),c,(.115,.080,.050)); r=mth('ADD',r,mth('MULTIPLY',mud,.2))
        nb=None
        for h,dist in bumps:
            b=N('ShaderNodeBump'); b.inputs['Distance'].default_value=dist; b.inputs['Strength'].default_value=1; L(h,b.inputs['Height'])
            if nb: L(nb,b.inputs['Normal'])
            else:
                if k not in('steel','bronze','leather','wrap','wood','crystal'): pass
                else: L(bev.outputs[0],b.inputs['Normal'])
            nb=b.outputs[0]
        p=N('ShaderNodeBsdfPrincipled'); p.name='BSDF'; L(c,p.inputs['Base Color']); L(r,p.inputs['Roughness']); L(nb,p.inputs['Normal'])
        if not isinstance(metal,float): L(metal,p.inputs['Metallic'])
        if k.startswith('cloth') or k in('edge','cord'): p.inputs['Sheen Weight'].default_value=.05
        o=N('ShaderNodeOutputMaterial'); o.name='OUT'; L(p.outputs[0],o.inputs[0]); e=N('ShaderNodeEmission'); e.name='EM'
        re=N('NodeReroute'); re.name='AO'; L(AO,re.inputs[0])

def strands(path=OUT+'hair.png',W=1024,H=1024):
    """hair cards: 4 kinds side by side, with alpha"""
    rng=np.random.default_rng(3); im=np.zeros((H,W,4),np.float32); im[...,:3]=(.030,.021,.016); y=np.arange(H)/H
    for b in range(4):
        x0=b*W/4
        for i in range(150):
            u=rng.normal(.5,.17); u=np.clip(u,.05,.95); ln=rng.uniform(.62,1.) ; wv=rng.uniform(-.05,.05)*y**1.5+.012*np.sin(y*rng.uniform(4,10)+i); x=x0+np.clip(u+wv+(u-.5)*.0,.02,.98)*W/4; wd=rng.uniform(.7,1.9); c=np.array([.030,.021,.016])*rng.uniform(.5,2.3); 
            for r in range(int(H*ln)):
                f=r/(H*ln); w_=wd*(1-f**5); xi=int(x[r]); 
                for k in(-1,0,1,2):
                    if x0<=xi+k<x0+W/4: 
                        a=max(0,1-abs(xi+k+.5-x[r])/max(w_,.3)*.8)
                        if a>0: im[r,xi+k,:3]=im[r,xi+k,:3]*(1-a)+c*a; im[r,xi+k,3]=max(im[r,xi+k,3],a)
    s=np.where(im[...,:3]<=.0031308,im[...,:3]*12.92,1.055*im[...,:3]**(1/2.4)-.055); o=np.concatenate([s,np.clip(im[...,3:]*1.15,0,1)],2); Image.fromarray((o*255).astype('uint8')).save(path); return path
def hair():
    m=bpy.data.materials['hair']; m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(strands()); p=nt.nodes.new('ShaderNodeBsdfPrincipled'); p.inputs['Roughness'].default_value=.42; o=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(t.outputs[0],p.inputs[0]); nt.links.new(t.outputs[1],p.inputs['Alpha']); nt.links.new(p.outputs[0],o.inputs[0])
def face(m):
    """face skin: tan, stubble, dust, a small scar. Coordinates are real space (metres)"""
    nt=m.node_tree; N=nt.nodes.new; L=nt.links.new; p=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]; src=p.inputs['Base Color'].links[0].from_socket; geo=N('ShaderNodeNewGeometry'); xyz=N('ShaderNodeSeparateXYZ'); L(geo.outputs['Position'],xyz.inputs[0]); X,Y,Z=xyz.outputs
    def M(op,a,b=0.):
        n=N('ShaderNodeMath'); n.operation=op
        for i,x in enumerate((a,b)):
            if isinstance(x,(int,float)): n.inputs[i].default_value=x
            else: L(x,n.inputs[i])
        return n.outputs[0]
    def R(x,a,b,c=0.,d=1.): n=N('ShaderNodeMapRange'); n.interpolation_type='SMOOTHSTEP'; L(x,n.inputs[0]); [setattr(n.inputs[i+1],'default_value',v) for i,v in enumerate((a,b,c,d))]; return n.outputs[0]
    def noise(s,sc=(1,1,1),d=4):
        mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=sc; L(geo.outputs['Position'],mp.inputs[0]); n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=s; n.inputs['Detail'].default_value=d; L(mp.outputs[0],n.inputs[0]); return n.outputs[0]
    def mix(f,a,b,mode='MIX'):
        n=N('ShaderNodeMix'); n.data_type='RGBA'; n.blend_type=mode; L(f,n.inputs[0]) if not isinstance(f,float) else setattr(n.inputs[0],'default_value',f); L(a,n.inputs[6]); (setattr(n.inputs[7],'default_value',(*b,1)) if isinstance(b,tuple) else L(b,n.inputs[7])); return n.outputs[2]
    ax=M('ABSOLUTE',X); c=mix(1.,src,(.80,.71,.68),'MULTIPLY')
    c=mix(M('MULTIPLY',R(noise(26),.45,.7),.16),c,(.23,.11,.07))
    red=M('MULTIPLY',R(ax,.055,.02),M('MULTIPLY',R(Z,1.615,1.632),R(Z,1.668,1.650))); c=mix(M('MULTIPLY',red,.20),c,(.42,.12,.08))
    # beard: moustache, chin, faint jaw
    hz=noise(900,(1,1,.22),2); hb=M('MULTIPLY',R(hz,.44,.58),1.); front=R(Y,-.045,-.075)
    mus=M('MULTIPLY',M('MULTIPLY',R(Z,1.601,1.606),R(Z,1.621,1.613)),M('MULTIPLY',R(ax,.036,.024),R(ax,.001,.005))); chin=M('MULTIPLY',M('MULTIPLY',R(Z,1.545,1.553),R(Z,1.586,1.577)),R(ax,.030,.018)); jaw=M('MULTIPLY',R(Z,1.625,1.590),R(Z,1.530,1.548))
    be=M('MAXIMUM',M('MULTIPLY',mus,.85),M('MAXIMUM',M('MULTIPLY',chin,.95),M('MULTIPLY',jaw,.85))); c=mix(M('MULTIPLY',M('MULTIPLY',be,front),M('ADD',M('MULTIPLY',hb,.75),.22)),c,(.030,.020,.015))
    # diagonal scar on the left cheek, dust
    s_=M('ABSOLUTE',M('ADD',M('SUBTRACT',X,.044),M('MULTIPLY',M('SUBTRACT',Z,1.636),.45))); sc=M('MULTIPLY',R(s_,.0016,.0005),M('MULTIPLY',R(Z,1.614,1.620),R(Z,1.662,1.654))); c=mix(M('MULTIPLY',sc,.6),c,(.50,.24,.19))
    c=mix(M('MULTIPLY',M('MULTIPLY',R(noise(14,(1,1,1),7),.52,.72),R(Z,1.70,1.56)),.34),c,(.10,.062,.040)); L(c,p.inputs['Base Color'])
