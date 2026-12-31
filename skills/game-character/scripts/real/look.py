import os,sys
from paths import RB,OUT
import bpy,sys,glob,os,math
from mathutils import Vector
from insp import load
def mats(f,obs):
    T=os.path.dirname(f)+'/../Textures/'
    for o in obs:
        if o.type!='MESH':continue
        for m in o.data.materials:
            m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes.new; L=nt.links.new
            out=N('ShaderNodeOutputMaterial'); b=N('ShaderNodeBsdfPrincipled'); L(b.outputs[0],out.inputs[0])
            def tex(s,cs='sRGB'):
                p=glob.glob(T+m.name.split('.')[0]+s+'.tga')
                if not p:return None
                t=N('ShaderNodeTexImage'); t.image=bpy.data.images.load(p[0]); t.image.colorspace_settings.name=cs; return t
            c=tex('_color'); L(c.outputs[0],b.inputs['Base Color'])
            if 'opacity' in m.name: L(c.outputs[1],b.inputs['Alpha'])
            n=tex('_normal','Non-Color')
            if n: k=N('ShaderNodeNormalMap'); L(n.outputs[0],k.inputs[1]); L(k.outputs[0],b.inputs['Normal'])
            b.inputs['Roughness'].default_value=.5 if 'head' in m.name else .7
            if 'head' in m.name: b.inputs['Subsurface Weight'].default_value=.25; b.inputs['Subsurface Radius'].default_value=(.01,.003,.0015)
def stage(w,h,s=24):
    S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=s; S.cycles.use_denoising=True; S.render.resolution_x=w; S.render.resolution_y=h
    W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.35,.4,.5,1); W.node_tree.nodes['Background'].inputs[1].default_value=.5
    for p,e,z,c in(((-2,-3,3),180,1.2,(1,.9,.78)),((2.5,2.5,2.6),220,.8,(.6,.75,1)),((3,-2,1.5),40,2,(.8,.88,1))):
        l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=z; l.color=c; o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=p; o.rotation_euler=(Vector((0,0,1.2))-Vector(p)).to_track_quat('-Z','Y').to_euler()
def shot(p,t,f,out):
    S=bpy.context.scene; c=bpy.data.cameras.new('c'); c.lens=f; o=bpy.data.objects.new('c',c); S.collection.objects.link(o); o.location=p; o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler(); S.camera=o; S.render.filepath=out; bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    for n in sys.argv[1:]:
        bpy.ops.wm.read_factory_settings(use_empty=True); f,obs=load(n); mats(f,obs); stage(420,640)
        h=max(o.dimensions.z for o in obs if o.type=='MESH')
        shot((-.9,-4.6,1.3),(0,0,.93),80,f'{OUT}r_{n}_b.png'); shot((-.35,-1.2,h-.08),(0,0,h-.14),75,f'{OUT}r_{n}_f.png')
