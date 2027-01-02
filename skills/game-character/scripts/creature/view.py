#!/usr/bin/env python3
"""Renders a creature GLB from three sides with Cycles, to judge its shape before it goes into a game.
  python3 view.py beast.glb out.png 0.6      # the last number scales the framing: about half the creature's length in metres"""
import bpy,sys,math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; f=sys.argv[1]; sc=float(sys.argv[3])
for i,a in enumerate((35,95,180)):
    b=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); e=bpy.data.objects.new('g',None); s.collection.objects.link(e)
    for o in set(bpy.data.objects)-b-{e}:
        if o.parent is None:o.parent=e
    e.location.x=(i-1)*2.6*sc; e.rotation_euler.z=math.radians(a)
bpy.ops.mesh.primitive_plane_add(size=80); m=bpy.data.materials.new('g'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.45,.33,.2,1); bpy.context.object.data.materials.append(m)
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.7,.62,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7; s.world=w
l=bpy.data.lights.new('s','SUN'); l.energy=3.2; l.angle=.05; o=bpy.data.objects.new('s',l); o.rotation_euler=(math.radians(58),0,math.radians(-40)); s.collection.objects.link(o)
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(c); c.location=(0,-10*sc,3.2*sc); c.rotation_euler=(Vector((0,0,.5*sc))-c.location).to_track_quat('-Z','Y').to_euler(); c.data.lens=60; s.camera=c
s.render.engine='CYCLES'; s.cycles.samples=20; s.cycles.use_denoising=True; s.render.resolution_x=1300; s.render.resolution_y=430; s.view_settings.view_transform='Standard'; s.render.filepath=sys.argv[2]; bpy.ops.render.render(write_still=True)
