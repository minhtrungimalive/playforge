"""Decimates the sculpt, bakes colour, shade and folds into one texture, writes $OUT/<id>.glb."""
import bpy, bmesh, math, os, time
import numpy as np
from sculpt import BONES, STUFF
OUTDIR = os.environ.get('OUT', 'out'); TMP = os.environ.get('TMPDIR', '/tmp')
def obj(name, V, F, col, stuff):
    me = bpy.data.meshes.new(name); P = np.c_[V[:, 0], -V[:, 2], V[:, 1]]   # y-up to Blender z-up
    me.vertices.add(len(P)); me.vertices.foreach_set('co', P.astype('f').ravel()); me.loops.add(len(F) * 3); me.loops.foreach_set('vertex_index', F.astype('i').ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(len(F), dtype='i') * 3); me.update(calc_edges=True); me.validate()
    a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(len(col))].astype('f').ravel()); a = me.attributes.new('stuff', 'FLOAT', 'POINT'); a.data.foreach_set('value', stuff.astype('f'))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def act(*os_):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in os_]; bpy.context.view_layer.objects.active = os_[0]
def material():
    m = bpy.data.materials.new('high'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; K = nt.links.new
    def M(op, a, b=0.):
        n = N('ShaderNodeMath'); n.operation = op
        for i, x in enumerate((a, b)): K(x, n.inputs[i]) if not isinstance(x, (int, float)) else setattr(n.inputs[i], 'default_value', x)
        return n.outputs[0]
    def mix(f, a, b, mode='MIX'):
        n = N('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode; K(f, n.inputs[0]) if not isinstance(f, float) else setattr(n.inputs[0], 'default_value', f); K(a, n.inputs[6]); K(b, n.inputs[7]) if not isinstance(b, tuple) else setattr(n.inputs[7], 'default_value', (*b, 1)); return n.outputs[2]
    c = N('ShaderNodeAttribute'); c.attribute_name = 'col'; s = N('ShaderNodeAttribute'); s.attribute_name = 'stuff'; tc = N('ShaderNodeTexCoord').outputs['Object']
    is_ = lambda *k: (lambda v: v)(__import__('functools').reduce(lambda a, b: M('ADD', a, b), [M('COMPARE', s.outputs['Fac'], float(STUFF.index(x))) for x in k]))
    def noise(sc, d=3):
        n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = d; K(tc, n.inputs[0]); return n.outputs[0]
    def ao(dist):
        a = N('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = dist; a.samples = 16; return a.outputs['AO']
    def rng(x, a, b, c_=0., d=1.):
        n = N('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; K(x, n.inputs[0]); [setattr(n.inputs[i + 1], 'default_value', v) for i, v in enumerate((a, b, c_, d))]; return n.outputs[0]
    col = c.outputs['Color']
    wv = []
    for ax in ('X', 'Z'):
        w = N('ShaderNodeTexWave'); w.bands_direction = ax; w.inputs['Scale'].default_value = 62; w.inputs['Distortion'].default_value = .8; K(tc, w.inputs[0]); wv.append(w.outputs[1])
    weave = M('MULTIPLY', M('MULTIPLY', wv[0], wv[1]), is_('cloth'))
    # soft painted light: coloured shade in the creases, a lighter ridge, faint mottling
    crease = rng(ao(.045), .35, .95, 1, 0); wide = rng(ao(.22), .25, .95, 1, 0)
    geo = N('ShaderNodeNewGeometry'); pt = rng(geo.outputs['Pointiness'], .515, .56)
    col = mix(M('MULTIPLY', rng(noise(14), .35, .7), .10), col, (1, 1, 1), 'OVERLAY')
    g = N('ShaderNodeGamma'); K(col, g.inputs[0]); g.inputs[1].default_value = 1.75
    h = N('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = 1.12; h.inputs['Value'].default_value = .72; K(g.outputs[0], h.inputs['Color']); dark = h.outputs[0]
    col = mix(M('MULTIPLY', wide, .55), col, dark); col = mix(M('MULTIPLY', crease, .72), col, dark); col = mix(M('MULTIPLY', pt, .22), col, (1, 1, 1)); col = mix(M('MULTIPLY', weave, .03), col, (1, 1, 1))
    b1 = N('ShaderNodeBump'); b1.inputs['Distance'].default_value = .0004; K(weave, b1.inputs['Height']); b2 = N('ShaderNodeBump'); b2.inputs['Distance'].default_value = .0007; K(M('MULTIPLY', noise(36), is_('cloth', 'hair', 'straw', 'leaf', 'petal', 'wood')), b2.inputs['Height']); K(b1.outputs[0], b2.inputs['Normal'])
    p = N('ShaderNodeBsdfPrincipled'); K(col, p.inputs['Base Color']); K(b2.outputs[0], p.inputs['Normal']); o = N('ShaderNodeOutputMaterial'); K(p.outputs[0], o.inputs[0])
    e = N('ShaderNodeEmission'); K(col, e.inputs[0]); e2 = N('ShaderNodeEmission'); r = N('ShaderNodeCombineColor')
    K(ao(.18), r.inputs[0]); K(M('ADD', M('ADD', .74, M('MULTIPLY', is_('rubber'), -.30)), M('ADD', M('MULTIPLY', is_('hair'), -.16), M('MULTIPLY', is_('petal', 'skin', 'leaf'), -.12))), r.inputs[1]); K(r.outputs[0], e2.inputs[0]); return m, p, e, e2, o
def build(hero, fields, size):
    t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = int(os.environ.get('SAMPLES', 6)); hi, lo, faces = [], [], []
    mat, bsdf, em, em2, out = material()
    for f in fields:
        V, F, col, W, st = f.mesh(); o = obj(f.n, V, F, col, st); o.data.materials.append(mat); q = o.copy(); q.data = o.data.copy(); q.name = f.n + '_lo'; S.collection.objects.link(q)
        q.data.materials.clear(); [q.data.attributes.remove(a) for a in list(q.data.attributes) if a.name in ('col', 'stuff')]
        for b, x in W.items():
            g = q.vertex_groups.new(name=b); idx = np.nonzero(x > .01)[0]
            for i in idx: g.add([int(i)], float(x[i]), 'REPLACE')
        bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5); bm.to_mesh(q.data); bm.free(); act(q); m = q.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = 2; bpy.ops.object.modifier_apply(modifier='s'); m = q.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, f.tris * (1 if f.n == 'face' else .68) / len(F)); bpy.ops.object.modifier_apply(modifier='d'); (faces if f.n == 'face' else lo).append(q); hi.append(o)
    names = [q.name[:-3] for q in lo]
    for i, q in enumerate(lo): a = q.data.attributes.new('piece', 'INT', 'FACE'); a.data.foreach_set('value', [i] * len(q.data.polygons))
    act(*lo); bpy.ops.object.join(); low = lo[0]; low.name = 'body'; fc = faces[0]; fc.name = 'face_mesh'
    # face UV: the spherical layout a 2:1 canvas texture paints on: the face centre is at u 0.5
    u = fc.data.uv_layers.new(name='UVMap')
    for p in fc.data.polygons:
        us = []
        for l in p.loop_indices:
            x, z, y = fc.data.vertices[fc.data.loops[l].vertex_index].co; z = -z; d = np.array([x, y - .80, z]); d /= np.linalg.norm(d); us.append((l, .5 + math.atan2(d[0], d[2]) / (2 * math.pi), math.acos(max(-1, min(1, d[1]))) / math.pi))
        m = max(q[1] for q in us)
        for l, a, b in us: u.data[l].uv = (a + 1 if m > .75 and a < .25 else a, b)
    act(low); low.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.2, island_margin=0, area_weight=.3); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin=.005, margin_method='FRACTION'); bpy.ops.object.mode_set(mode='OBJECT')
    lm = bpy.data.materials.new('Body'); lm.use_nodes = True; low.data.materials.clear(); low.data.materials.append(lm); nt = lm.node_tree; P = nt.nodes['Principled BSDF']; imgs = {}
    S.render.bake.use_selected_to_active = True; S.render.bake.cage_extrusion = .014; S.render.bake.max_ray_distance = .040; S.render.bake.margin = 3
    for h in hi: h.hide_render = False
    act(low)
    fhi = [h for h in hi if h.name == 'face'][0]
    pairs = []
    for i, n in enumerate(names):
        c = low.copy(); c.data = low.data.copy(); S.collection.objects.link(c); c.hide_render = True; bm = bmesh.new(); bm.from_mesh(c.data); L_ = bm.faces.layers.int['piece']; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[L_] != i], context='FACES'); bm.to_mesh(c.data); bm.free(); pairs.append((c, next(h for h in hi if h.name == n)))
    low.hide_render = fc.hide_render = True
    for k in ('base', 'orm', 'nor'):
        im = bpy.data.images.new(f'{hero}_{k}', size, size); im.colorspace_settings.name = 'sRGB' if k == 'base' else 'Non-Color'; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t; imgs[k] = t
        mat.node_tree.links.new({'base': em, 'orm': em2, 'nor': bsdf}[k].outputs[0], out.inputs[0])
        for i, (piece, h) in enumerate(pairs):   # each piece sees only its own sculpt, so the hood never bleeds onto the coat
            S.render.bake.use_clear = i == 0; piece.hide_render = False; act(piece); h.select_set(True); bpy.context.view_layer.objects.active = piece; bpy.ops.object.bake(type='NORMAL' if k == 'nor' else 'EMIT'); piece.hide_render = True
        im.filepath_raw = f'{TMP}/{hero}_{k}.png'; im.file_format = 'PNG'; im.save()
    for c, _ in pairs: bpy.data.objects.remove(c)
    tint = [next(f.tint for f in fields if f.n == n) for n in names]; pc = low.data.attributes['piece'].data; keys = [None] + sorted({t for t in tint if t})
    low.hide_render = fc.hide_render = False; mi = [keys.index(tint[a.value]) for a in pc]; low.data.attributes.remove(low.data.attributes['piece'])
    L = nt.links.new; L(imgs['base'].outputs[0], P.inputs['Base Color']); sp = nt.nodes.new('ShaderNodeSeparateColor'); L(imgs['orm'].outputs[0], sp.inputs[0]); L(sp.outputs[1], P.inputs['Roughness']); L(sp.outputs[2], P.inputs['Metallic']); nm = nt.nodes.new('ShaderNodeNormalMap'); L(imgs['nor'].outputs[0], nm.inputs[1]); L(nm.outputs[0], P.inputs['Normal'])
    for t in keys[1:]: m2 = lm.copy(); m2.name = {'main': 'TintMain', 'sub': 'TintSub'}[t]; low.data.materials.append(m2)   # same texture, coloured by the game
    low.data.polygons.foreach_set('material_index', mi)
    fm = bpy.data.materials.new('Face'); fc.data.materials.append(fm)
    a = bpy.data.objects.new('rig', bpy.data.armatures.new('rig')); S.collection.objects.link(a); act(a); bpy.ops.object.mode_set(mode='EDIT')
    for b, p in BONES.items(): e = a.data.edit_bones.new(b); e.head = (0, 0, 0); e.tail = (0, 0, .1); e.parent = a.data.edit_bones[p] if p else None
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in (low, fc): o.parent = a; m = o.modifiers.new('A', 'ARMATURE'); m.object = a
    act(a, low, fc); os.makedirs(OUTDIR, exist_ok=True); path = f'{OUTDIR}/{hero}.glb'
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=88, export_animations=False, export_yup=True)
    n = lambda o: (o.data.calc_loop_triangles(), len(o.data.loop_triangles))[1]; print(f'{hero}: {n(low)}+{n(fc)} tris, {os.path.getsize(path) // 1024} KB, {time.time() - t0:.0f}s', flush=True)
