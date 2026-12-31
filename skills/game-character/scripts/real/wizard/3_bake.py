import os,sys
sys.path[:0]=[os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from paths import RB,OUT
# Stage 3: join, unwrap UVs, bake textures
import bpy,bmesh,numpy as np,sys,os,time
from PIL import Image
import materials as M, look
from base import co,W
SZ=int(sys.argv[1]); SM=int(sys.argv[2]); B=OUT
bpy.ops.wm.open_mainfile(filepath=B+'s2.blend'); S=bpy.context.scene; O=bpy.data.objects
def act(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
hd=[o for o in O if o.type=='MESH' and o.name.startswith('m009')][0]; bd=[o for o in O if o.type=='MESH' and o.name.startswith('m021')][0]
M.build(); M.hair(); look.mats(RB+'Assets/Avatars/Adults/Male_Adult_05/Export/x',[hd]); look.mats(RB+'Assets/Avatars/Professions/Sports_Male_01/Export/x',[bd])
for m in hd.data.materials:
    pass   # this head already has its own beard; M.face(m) would paint another
def cut(o,keep):
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[x for x in bm.faces if not keep(x,x.calc_center_median())],context='FACES'); bm.to_mesh(o.data); bm.free()
cut(hd,lambda f,c:f.material_index>0); cut(bd,lambda f,c:f.material_index==0 and abs(c.x)>.50)
cut(O['tunic'],lambda f,c:not(c.z>1.42 and abs(c.x)<.17))   # only the part hidden under the mantle and cowl goes; cut(O['trousers'],lambda f,c:c.z<.30)   # under a long robe the upper legs are never seen, and would poke through it
for n,r in(('tunic',.6),('trousers',.75)):
    o=O[n]; act(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=r; bpy.ops.object.modifier_apply(modifier='d')
for o in(O['tunic'],O['trousers'],O['armor'],bd,hd,O['hair']):
    o.parent=None if o.parent is None else o.parent; mw=o.matrix_world.copy(); o.parent=None; o.data.transform(mw); o.matrix_world.identity(); o.modifiers.clear()
# skin of the hands: its own material, baked with the rest
act(bd); 
for o in(O['tunic'],O['trousers'],O['armor'],bd): o.select_set(True)
bpy.context.view_layer.objects.active=O['armor']; bpy.ops.object.join(); G=O['armor']; G.name='outfit'; me=G.data; me.calc_loop_triangles(); print('joined',len(me.loop_triangles),[u.name for u in me.uv_layers])
for t in me.uv_layers: print(t.name)
# skin texture uses the old UVs
uvold=[u.name for u in me.uv_layers if u.name!='pat'][0]
for m in me.materials:
    if m.name.startswith('m021'):
        nt=m.node_tree; u=nt.nodes.new('ShaderNodeUVMap'); u.uv_map=uvold; [nt.links.new(u.outputs[0],n.inputs[0]) for n in nt.nodes if n.type=='TEX_IMAGE']
        p=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]; src=p.inputs['Base Color'].links[0].from_socket; x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[7].default_value=(.74,.62,.52,1); nt.links.new(src,x.inputs[6]); nt.links.new(x.outputs[2],p.inputs['Base Color'])
        for n in nt.nodes:
            if n.type=='NORMAL_MAP': n.uv_map=uvold
nu=me.uv_layers.new(name='UVMap2'); me.uv_layers.active=nu; act(G); t0=time.time()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=0,area_weight=0,correct_aspect=True,scale_to_bounds=False)
bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True,margin=.0007,margin_method='FRACTION'); bpy.ops.object.mode_set(mode='OBJECT'); print('uv',time.time()-t0)
q=np.empty(len(me.loops)*2,'f'); me.uv_layers['UVMap2'].data.foreach_get('uv',q); q=q.reshape(-1,2); print('uv',q.min(0),q.max(0))
S.render.engine='CYCLES'; S.cycles.samples=SM; S.cycles.use_denoising=False; S.render.bake.margin=6 if SZ>2000 else 4; S.render.bake.use_clear=True
def principled(nt): return [n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]
def bake(o,uvn,size,name,kind):
    img=bpy.data.images.new(name,size,size,float_buffer=False); img.colorspace_settings.name='sRGB' if kind=='base' else 'Non-Color'
    for m in o.data.materials:
        nt=m.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=img; t.name='BAKE'; u=nt.nodes.new('ShaderNodeUVMap'); u.uv_map=uvn; nt.links.new(u.outputs[0],t.inputs[0]); nt.nodes.active=t; [setattr(n,'select',n==t) for n in nt.nodes]
        p=principled(nt); out=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0]
        if kind!='nor':
            e=nt.nodes.new('ShaderNodeEmission'); e.name='TMP'
            if kind=='base': 
                s=p.inputs['Base Color']; nt.links.new(s.links[0].from_socket,e.inputs[0]) if s.links else setattr(e.inputs[0],'default_value',s.default_value)
            else:
                c=nt.nodes.new('ShaderNodeCombineColor'); a=nt.nodes.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value=.16; a.samples=4; nt.links.new(a.outputs['AO'],c.inputs[0])
                for i,k in((1,'Roughness'),(2,'Metallic')):
                    s=p.inputs[k]; nt.links.new(s.links[0].from_socket,c.inputs[i]) if s.links else setattr(c.inputs[i],'default_value',s.default_value)
                nt.links.new(c.outputs[0],e.inputs[0])
            nt.links.new(e.outputs[0],out.inputs[0])
    act(o); t0=time.time(); bpy.ops.object.bake(type='NORMAL' if kind=='nor' else 'EMIT',**({'normal_space':'TANGENT'} if kind=='nor' else {}))
    img.filepath_raw=B+name+'.png'; img.file_format='PNG'; img.save(); print(name,round(time.time()-t0),'s',flush=True)
    for m in o.data.materials:
        nt=m.node_tree; nt.links.new(principled(nt).outputs[0],[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0].inputs[0]); [nt.nodes.remove(n) for n in list(nt.nodes) if n.name in('BAKE','TMP')]
S.view_settings.view_transform='Standard'
# other objects count for occlusion: hair and head stay on, the collision body goes
O['col'].hide_render=True; O['col'].hide_set(True)
me.uv_layers['UVMap2'].active_render=True
for k in('base','orm','nor'): bake(G,'UVMap2',SZ,'g_'+k,k)
# head: separate skin and hair
act(hd); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
for o in list(O):
    if o.type=='MESH' and o.name.startswith('m009'):
        i={p.material_index for p in o.data.polygons}.pop(); mt=o.data.materials[i]; o.data.materials.clear(); o.data.materials.append(mt); o.name='face' if 'head' in mt.name else 'base_hair'
u=O['face'].data.uv_layers[0].name
bake(O['face'],u,2048,'h_base','base'); bake(O['face'],u,1024,'h_orm','orm')
for l in list(me.uv_layers):
    if l.name!='UVMap2': me.uv_layers.remove(l)
bpy.ops.wm.save_as_mainfile(filepath=B+'s3.blend')
