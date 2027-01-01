#!/usr/bin/env python3
"""Sculpts the monsters of the open desert as signed-distance shapes, paints them per vertex (colour x baked shade) and writes
each as a GLB of rigid parts with their pivots at the joints, so the game can move them without a skeleton.
  python3 beasts.py wolf|scorpion|golem out.glb        # needs numpy, scikit-image, bpy
Blender space: the beast faces -Y (+Z in the GLB), stands on z=0, metres. Original designs, not taken from any game."""
import sys, numpy as np, bpy
from skimage import measure
A = np.asarray; L = lambda v: np.linalg.norm(v, axis=-1); K = lambda a: np.clip(a, 0, 1)[:, None]
def ell(c, r):
    c, r = A(c, float), A(r, float); return lambda p: (L((p - c) / r) - 1) * r.min()
def cone(a, b, ra, rb):
    a, b = A(a, float), A(b, float); d = b - a; dd = d @ d
    def f(p): t = np.clip(((p - a) @ d) / dd, 0, 1); return L(p - a - t[..., None] * d) - (ra + (rb - ra) * t)
    return f
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def union(fs, k=0):
    def f(p):
        d = fs[0](p)
        for g in fs[1:]: d = smin(d, g(p), k) if k else np.minimum(d, g(p))
        return d
    return f
def chain(pts, rs): return [cone(pts[i], pts[i + 1], rs[i], rs[i + 1]) for i in range(len(pts) - 1)]
def noise(p, s):
    q = p * s; return np.sin(q[..., 0] * 1.7 + q[..., 1] * 2.3) * np.sin(q[..., 1] * 1.3 - q[..., 2] * 2.9) * np.sin(q[..., 2] * 2.1 + q[..., 0] * 1.1)
def rock(c, r, seed, cuts=9, rough=.05):          # a boulder: an ellipsoid chopped by random planes, with a lumpy skin
    c, r = A(c, float), A(r, float); g = np.random.default_rng(seed); n = g.normal(size=(cuts, 3)); n /= L(n)[:, None]; d = g.uniform(.62, .9, cuts)
    def f(p):
        q = (p - c) / r; e = (L(q) - 1) * r.min(); cut = ((q @ n.T) - d).max(-1) * r.min(); return np.maximum(e, cut) + noise(p + seed, 9 / r.max() ** .5) * rough * r.min()
    return f
def mesh(f, lo, hi, h):
    lo, hi = A(lo, float), A(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1; g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * h for i in range(3)], indexing='ij'), -1)
    v, fa, _, _ = measure.marching_cubes(f(g), 0, spacing=(h, h, h)); return v + lo, fa

# ---------------------------------------------------------------- desert wolf: lean, long-legged, big ears
def wolf():
    torso = union([ell((0, .04, .66), (.135, .40, .155)), ell((0, -.22, .645), (.155, .23, .20)), ell((0, .36, .665), (.135, .19, .165)), ell((0, -.20, .78), (.09, .2, .09))], .10)
    neck = union(chain([(0, -.36, .70), (0, -.50, .84), (0, -.58, .93)], [.125, .10, .085]) + [ell((0, -.43, .74), (.125, .13, .15)), ell((0, -.655, .955), (.082, .12, .082)), cone((0, -.72, .935), (0, -.925, .885), .054, .034), ell((0, -.935, .895), (.03, .03, .026)),
                  cone((0, -.70, .895), (0, -.89, .862), .036, .024)] + [cone((s * .052, -.60, 1.01), (s * .078, -.565, 1.165), .04, .006) for s in (-1, 1)] + [ell((s * .07, -.60, .93), (.03, .06, .05)) for s in (-1, 1)], .035)
    tail = union(chain([(0, .53, .70), (0, .70, .62), (0, .84, .47), (0, .90, .33)], [.045, .062, .058, .018]), .05)
    def leg(sx, front):
        x = sx * .105
        if front:
            top, knee, fet = (x, -.25, .60), (x, -.265, .31), (x, -.27, .05)
            up = union([ell((x, -.25, .55), (.062, .10, .15)), cone(top, knee, .062, .04), ell(knee, (.036, .04, .04))], .04); lo = union([ell(knee, (.034, .038, .038)), cone(knee, fet, .034, .028), ell((x, -.30, .028), (.036, .056, .028))], .03)
        else:
            top, knee, fet = (x, .38, .62), (x, .51, .32), (x, .45, .05)
            up = union([ell((x * 1.05, .385, .55), (.072, .135, .17)), cone((x, .42, .46), knee, .052, .03), ell(knee, (.032, .038, .038))], .05); lo = union([ell(knee, (.03, .036, .036)), cone(knee, fet, .031, .026), ell((x, .42, .028), (.034, .054, .028))], .03)
        return (top, up), (knee, lo)
    legs = {n: leg(sx, fr) for n, sx, fr in (('fl', 1, True), ('fr', -1, True), ('hl', 1, False), ('hr', -1, False))}
    TAN, DARK, PALE = A((.33, .23, .14)), A((.07, .05, .04)), A((.60, .50, .36))
    def fur(v):
        x, y, z = v.T; c = np.tile(TAN, (len(v), 1))
        c = c + (PALE - c) * K((.62 - z) / .12) * .8 + (PALE - c) * K((-.62 - y) / .1) * K((.93 - z) / .04) * .7               # belly, legs, throat and cheeks
        c = c + (DARK - c) * K((z - .74) / .06) * K(1 - np.abs(x) / .09) * K((y + .5) / .1) * .85                                  # dark saddle along the spine
        c = c + (DARK - c) * K((z - 1.09) / .04) * .9 + (DARK - c) * K((-.915 - y) / .015) + (DARK - c) * K((y - .80) / .08) * K((.5 - z) / .1) * .85   # ear tips, nose, tail tip
        c = c + (DARK - c) * K((.07 - z) / .04) * .5
        n = noise(v, 14) * .45 + noise(v, 47) * .35 + noise(v, 120) * .2; return np.clip(c * (1 + .2 * n[:, None]), 0, 1)
    parts = [('body', torso, (-.3, -.6, .35), (.3, .7, 1.0), fur, (0, 0, .66), None), ('neck', neck, (-.2, -1.05, .5), (.2, -.25, 1.25), fur, (0, -.38, .72), 'body'), ('tail', tail, (-.12, .45, .25), (.12, 1.0, .85), fur, (0, .53, .70), 'body')]
    for n, ((top, up), (knee, lo)) in legs.items():
        x = top[0]; parts += [('leg_' + n + '_u', up, (x - .14, top[1] - .2, .2), (x + .14, top[1] + .25, .8), fur, top, 'body'), ('leg_' + n + '_l', lo, (x - .1, knee[1] - .16, -.02), (x + .1, knee[1] + .12, .4), fur, knee, 'leg_' + n + '_u')]
    eyes = [('neck', (s * .05, -.715, .985), .016, (.9, .55, .08), 'Eye') for s in (-1, 1)]
    return parts, eyes, .0075, 'Fur', .8, .5

# ---------------------------------------------------------------- sand scorpion: a flat armoured body, two claws, a tail arched over the back
def scorpion():
    seg = [ell((0, -.20, .23), (.19, .22, .095))] + [ell((0, .0 + i * .105, .235 - i * .004), (.205 - i * .016, .075, .10 - i * .006)) for i in range(5)]
    body = union([union(seg, .018), ell((0, -.40, .21), (.09, .07, .05))] + [ell((s * .07, -.36, .285), (.022, .022, .018)) for s in (-1, 1)], .02)
    J = [(0, .50, .24), (0, .70, .30), (0, .86, .48), (0, .90, .72), (0, .80, .94), (0, .60, 1.04), (0, .40, 1.00)]; R = [.075, .068, .062, .058, .055, .06]
    tseg = lambda i: union([cone(J[i], J[i + 1], R[i] * .8, R[i] * .8), ell((A(J[i]) + A(J[i + 1])) / 2, (R[i] * 1.12, R[i] * 1.12, R[i] * 1.12))], .03)
    tailA, tailB = union([tseg(0), tseg(1), tseg(2)], .012), union([tseg(3), tseg(4)], .012)
    sting = union([ell((0, .45, 1.01), (.075, .10, .07)), cone((0, .37, .99), (0, .27, .86), .04, .004)], .03)
    def arm(s): return union([cone((s * .15, -.34, .21), (s * .34, -.50, .23), .045, .04), ell((s * .34, -.50, .23), (.05, .05, .045)), cone((s * .34, -.50, .23), (s * .37, -.66, .21), .04, .045)], .02)
    def claw(s): return union([ell((s * .39, -.78, .21), (.095, .16, .065)), cone((s * .36, -.88, .21), (s * .33, -1.12, .21), .05, .012), cone((s * .46, -.86, .21), (s * .385, -1.11, .21), .038, .01)], .025)
    def leg(s, i):
        y = -.14 + i * .13; a = (s * .17, y, .20); b = (s * (.40 + i * .012), y + (i - 1.5) * .07, .37); c = (s * (.60 + i * .02), y + (i - 1.5) * .13, .0)
        return a, union([cone(a, b, .034, .026), ell(b, (.03, .03, .03)), cone(b, c, .024, .008)], .015)
    AMB, DRK, YEL = A((.19, .085, .03)), A((.035, .018, .012)), A((.52, .31, .09))
    def shell(v):
        x, y, z = v.T; c = np.tile(AMB, (len(v), 1)); r = np.abs(x)
        c = c + (YEL - c) * K((r - .38) / .2) * K((.3 - z) / .1) * .8 + (YEL - c) * K((-.72 - y) / .2) * .55                    # pale leg tips and claws
        c = c + (DRK - c) * K((z - .27) / .05) * K(1 - r / .16) * K((.5 - y) / .1) * .65 + (DRK - c) * K((.9 - y) / .25) * K((z - .8) / .1) * .5   # dark back plates, dark sting
        c = c + (DRK - c) * K((-1.02 - y) / .06) * .8
        band = np.abs(((y - .0) / .105) % 1 - .5); c = c + (DRK - c) * K((band - .42) / .06) * K((.5 - y) / .05) * K((y + .06) / .05) * K((.3 - r) / .1) * .5   # the seams between plates
        n = noise(v, 22) * .5 + noise(v, 70) * .5; return np.clip(c * (1 + .16 * n[:, None]), 0, 1)
    P = (0, 0, .22); parts = [('body', body, (-.3, -.55, .08), (.3, .62, .42), shell, P, None), ('tailA', tailA, (-.12, .4, .12), (.12, 1.02, .85), shell, J[0], 'body'), ('tailB', tailB, (-.12, .5, .6), (.12, 1.02, 1.16), shell, J[3], 'tailA'), ('sting', sting, (-.12, .2, .8), (.12, .62, 1.13), shell, J[5], 'tailB')]
    for s, n in ((1, 'l'), (-1, 'r')):
        lo = lambda a, b: (min(a, b)); parts += [('arm_' + n, arm(s), (min(s * .08, s * .45), -.76, .1), (max(s * .08, s * .45), -.26, .33), shell, (s * .15, -.34, .21), 'body'), ('claw_' + n, claw(s), (min(s * .22, s * .56), -1.18, .1), (max(s * .22, s * .56), -.58, .32), shell, (s * .37, -.66, .21), 'arm_' + n)]
        for i in range(4):
            a, f = leg(s, i); parts.append((f'leg{i}{n}', f, (min(s * .1, s * .72), a[1] - .3, -.02), (max(s * .1, s * .72), a[1] + .3, .46), shell, a, 'body'))
    eyes = [('body', (s * .07, -.375, .293), .013, (.01, .01, .01), 'Eye') for s in (-1, 1)]
    return parts, eyes, .0065, 'Shell', .32, .42

# ---------------------------------------------------------------- stone guardian: boulders held together by a blue core
def golem():
    body = union([rock((0, 0, 1.62), (.58, .42, .50), 1), rock((0, .04, 1.08), (.36, .30, .30), 2), rock((.34, .10, 1.98), (.22, .2, .16), 3), rock((-.36, .08, 1.95), (.2, .2, .18), 4)], .06)
    head = rock((0, -.06, 2.28), (.23, .24, .22), 5, cuts=7)
    def arm(s): sh, el, fi = (s * .74, 0, 1.78), (s * .88, -.04, 1.22), (s * .86, -.16, .66); return (sh, union([rock(sh, (.27, .26, .27), 6 + s), rock((s * .83, -.02, 1.46), (.17, .17, .24), 8 + s)], .05)), (el, union([rock((s * .87, -.10, .98), (.19, .2, .30), 10 + s), rock(fi, (.25, .27, .24), 12 + s, cuts=6)], .05))
    def leg(s): hip = (s * .25, .02, .86); return hip, union([rock((s * .27, .02, .60), (.19, .2, .30), 14 + s), rock((s * .29, -.03, .17), (.24, .31, .17), 16 + s, cuts=6)], .05)
    SAND, DRK, PAL = A((.55, .42, .30)), A((.20, .15, .12)), A((.74, .62, .46))
    def stone(v):
        x, y, z = v.T; c = np.tile(SAND, (len(v), 1)); n1 = noise(v, 6); n2 = noise(v + 3, 19)
        c = c + (PAL - c) * K(n1 * 1.5) * .5 + (DRK - c) * K(-n1 * 1.5 - .2) * .5 + (DRK - c) * K(1 - np.abs(n2) / .05) * .55     # strata and cracks
        c = c + (PAL - c) * K((z - 1.9) / .3) * .3 + (DRK - c) * K((.25 - z) / .2) * .4
        return np.clip(c * (1 + .14 * noise(v, 60)[:, None]), 0, 1)
    parts = [('body', body, (-.75, -.6, .7), (.75, .6, 2.3), stone, (0, 0, 1.1), None), ('head', head, (-.32, -.4, 1.98), (.32, .28, 2.6), stone, (0, 0, 2.08), 'body')]
    for s, n in ((1, 'l'), (-1, 'r')):
        (sh, up), (el, lo) = arm(s); bx = lambda a, b: (min(a, b), max(a, b)); x0, x1 = bx(s * .48, s * 1.2)
        parts += [('arm_' + n + '_u', up, (x0, -.4, 1.15), (x1, .4, 2.12), stone, sh, 'body'), ('arm_' + n + '_l', lo, (x0, -.55, .36), (x1, .3, 1.36), stone, el, 'arm_' + n + '_u')]
        hip, lg = leg(s); x0, x1 = bx(s * .0, s * .6); parts.append(('leg_' + n, lg, (x0, -.42, -.02), (x1, .36, .98), stone, hip, 'body'))
    eyes = [('head', (s * .085, -.275, 2.30), .034, (.2, .75, 1.0), 'Glow') for s in (-1, 1)] + [('body', (0, -.36, 1.62), .13, (.2, .75, 1.0), 'Glow')]
    return parts, eyes, .017, 'Stone', .93, .5

name = sys.argv[1]; parts, eyes, H, MATN, ROUGH, KEEP = {'wolf': wolf, 'scorpion': scorpion, 'golem': golem}[name]()
ALL = union([p[1] for p in parts]); WHOLE = lambda p: np.minimum(ALL(p), p[..., 2])
def shade(v, nrm):
    ao = np.zeros(len(v)); s = H / .012
    for d in (.03 * s, .08 * s, .18 * s, .4 * s): ao += np.clip(WHOLE(v + nrm * d) / d, 0, 1)
    return .30 + .70 * (ao / 4) ** .9
bpy.ops.wm.read_factory_settings(use_empty=True); made = {}
def mat(nm, rough, emit=None):
    m = bpy.data.materials.new(nm); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Color'; nt.links.new(a.outputs['Color'], b.inputs['Base Color']); return m
M = {MATN: mat(MATN, ROUGH), 'Eye': mat('Eye', .12), 'Glow': mat('Glow', .4)}
for nm, f, lo, hi, paint, pivot, parent in parts:
    v, fa = mesh(f, lo, hi, H); e = 2e-3; g = lambda i: f(v + np.eye(3)[i] * e) - f(v - np.eye(3)[i] * e); nrm = np.stack([g(0), g(1), g(2)], 1); nrm /= L(nrm)[:, None] + 1e-9
    col = paint(v) * shade(v, nrm)[:, None]; me = bpy.data.meshes.new(nm); me.from_pydata((v - A(pivot)).tolist(), [], fa[:, ::-1].tolist()); me.update()
    ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.c_[col, np.ones(len(col))].ravel()); me.materials.append(M[MATN])
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(nm, me); bpy.context.scene.collection.objects.link(ob); d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = KEEP * .2
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='d'); ob.location = A(pivot) - (A(made[parent]['piv']) if parent else 0); ob['piv'] = list(pivot)
    if parent: ob.parent = made[parent]
    made[nm] = ob
for i, (parent, at, r, col, mn) in enumerate(eyes):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=14, ring_count=10, location=tuple(A(at) - A(made[parent]['piv']))); e = bpy.context.object; e.name = mn.lower() + str(i); e.data.materials.append(M[mn]); e.parent = made[parent]
    e.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); e.data.color_attributes['Color'].data.foreach_set('color', list(col) + [1]) if False else e.data.color_attributes['Color'].data.foreach_set('color', (list(col) + [1]) * len(e.data.vertices))
    for p in e.data.polygons: p.use_smooth = True
out = sys.argv[2]; bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_apply=False)
print(out, sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'), 'triangles')
