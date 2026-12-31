#!/usr/bin/env python3
"""Sculpts seamless chibi characters and bakes them to one GLB each.

  pip install bpy scikit-image scipy pillow
  OUT=out python3 sculpt.py fox mushroom   # -> out/<id>.glb

Every body region is one signed-distance field, so sleeves grow out of the torso instead of
being balls stuck on it. Units are metres, x right, y up, z front; the figure is about 1.3 tall.
Arms are sculpted 0.6 rad away from the body (see BIND_ARM_Z). Characters live in cast.py.
"""
import math, os, sys
import numpy as np
from skimage import measure

BIND_ARM_Z = 0.6
S, C = math.sin(BIND_ARM_Z), math.cos(BIND_ARM_Z)
def arm(d, t, z=0.0, side=0.0):
    """Point on the posed arm of side d (-1 left, 1 right): t metres below the shoulder."""
    return np.array([d * (0.268 + S * t + C * side), 0.458 - C * t + S * side, z])

# ---------- distance fields ----------
def L(p): return np.sqrt((p * p).sum(-1))
def sph(c, r): return lambda p: L(p - np.array(c)) - r
def ell(c, r):
    c, r = np.array(c, float), np.array(r, float)
    def f(p):
        q = p - c; k0 = L(q / r); k1 = L(q / (r * r)); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    return f
def cone(a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); ab = b - a; l2 = ab @ ab
    def f(p):
        t = np.clip(((p - a) @ ab) / l2, 0, 1); return L(p - a - t[..., None] * ab) - (ra + (rb - ra) * t)
    return f
def path(pts, r, flat=None):
    pts = np.array(pts, float); r = np.broadcast_to(np.array(r, float), len(pts))
    fs = [cone(pts[i], pts[i + 1], r[i], r[i + 1]) for i in range(len(pts) - 1)]
    def f(p):
        d = fs[0](p)
        for g in fs[1:]: d = np.minimum(d, g(p))   # one at a time: long curves on a fine grid would not fit in memory
        return d
    return f
def curve(pts, n=16):
    """Catmull-Rom through the points."""
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = P[i - 1:i + 3]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [P[-2]])
def torus(c, R, r, sy=1.0, sx=1.0, sz=1.0):
    c = np.array(c, float)
    def f(p):
        q = p - c; h = np.hypot(q[..., 0] / sx, q[..., 2] / sz) - R; return np.hypot(h, q[..., 1] / sy) - r
    return f
def rot(f, c, ax, a):
    """Rotates field f about point c."""
    c = np.array(c, float); ca, sa = math.cos(-a), math.sin(-a); i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[ax]
    def g(p):
        q = p - c; o = q.copy(); o[..., i] = ca * q[..., i] - sa * q[..., j]; o[..., j] = sa * q[..., i] + ca * q[..., j]; return f(o + c)
    return g
def lathe(ys, rs, sx=1.0, sz=1.0, wall=None, floor=None):
    """Body of revolution from a height/radius profile; wall leaves a hollow hem of that thickness below `floor`."""
    ys, rs = np.array(ys, float), np.array(rs, float); from scipy.interpolate import PchipInterpolator as I
    R = I(ys, rs)
    def f(p):
        y = p[..., 1]; r = np.hypot(p[..., 0] / sx, p[..., 2] / sz); k = R(np.clip(y, ys[0], ys[-1])); d = (r - k) * .86
        d = np.maximum(d, np.maximum(ys[0] - y, y - ys[-1]))
        if wall: d = np.maximum(d, -np.maximum((r - k + wall) * .86, y - floor))
        return d
    return f
def cut(a, b, k=0.0):
    return lambda p: smax(a(p), -b(p), k)
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def wrinkle(f, amp, fn): return lambda p: f(p) + amp * fn(p)

# ---------- pieces ----------
def lin(h): h = int(h, 16) if isinstance(h, str) else h; c = np.array([h >> 16 & 255, h >> 8 & 255, h & 255]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
class Field:
    """One continuous surface made of primitives: each has a colour, a bone and a blend radius."""
    def __init__(s, name, lo, hi, res=.0055, tris=1500, tau=.016): s.tint = None; s.n, s.lo, s.hi, s.res, s.tris, s.tau, s.p = name, np.array(lo, float), np.array(hi, float), res, tris, tau, []
    def add(s, f, col, bone='body', k=.02, shade=None, stuff='cloth', col2=None, grad=None): s.p.append((f, lin(col), bone, k, stuff, None if col2 is None else lin(col2), grad)); return s
    def check(s, V, F):
        """Faults a machine finds before anyone looks: cut off by the box, stray crumbs, broken numbers."""
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        s.faults = []
        if not np.isfinite(V).all(): s.faults.append('broken numbers')
        for i, ax in enumerate('xyz'):
            for lim, m in (('low', V[:, i] < s.lo[i] + s.res), ('high', V[:, i] > s.hi[i] - s.res * 2)):
                if m.any() and not (ax == 'y' and lim == 'low'): s.faults.append(f'cut off at {ax} {lim}')   # necks and hems may end at the floor of the box
        _, lab = connected_components(coo_matrix((np.ones(len(F) * 2), (F[:, :2].ravel('F'), F[:, 1:].ravel('F'))), (len(V),) * 2), directed=False)
        n = np.bincount(lab); crumbs = int((n < 60).sum())
        for x in s.faults: print(f'  WARN {s.n}: {x}', flush=True)
        if crumbs:   # specks where two surfaces nearly touch: drop them
            keep = n[lab] >= 60; idx = np.cumsum(keep) - 1; V, F = V[keep], idx[F[keep[F[:, 0]]]]
        return V, F
    def mesh(s):
        n = np.ceil((s.hi - s.lo) / s.res).astype(int) + 1; ax = [s.lo[i] + np.arange(n[i]) * s.res for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(np.float32); d = None
        for f, _, _, k, *_ in s.p:
            q = f(G).astype(np.float32); d = q if d is None else smin(d, q, k)
        V, F, N, _ = measure.marching_cubes(d, 0, spacing=(s.res,) * 3); V += s.lo; t = V[F]; F = F if np.einsum('ij,ij->', t[:, 0] - V.mean(0), np.cross(t[:, 1] - V.mean(0), t[:, 2] - V.mean(0))) > 0 else F[:, ::-1]  # outward faces
        V, F = s.check(V, F)
        Q = np.stack([f(V) for f, *_ in s.p], 1); own = Q.argmin(1)
        base = np.stack([p[1] for p in s.p])[own]
        for i, (f, c, b, k, st, c2, grad) in enumerate(s.p):
            if c2 is not None: m = own == i; t = np.clip(grad(V[m]), 0, 1)[:, None]; base[m] = c * (1 - t) + c2 * t
        w = np.exp(-(Q - Q.min(1, keepdims=True)) / s.tau); W = {}
        for i, p in enumerate(s.p):
            for b, x in (p[2](V).items() if callable(p[2]) else {p[2]: 1.0}.items()): W[b] = W.get(b, 0) + w[:, i] * x
        t = sum(W.values()); W = {b: x / t for b, x in W.items()}
        stuff = np.array([STUFF.index(p[4]) for p in s.p])[own]
        return V, F, base, W, stuff
STUFF = ['cloth', 'skin', 'hair', 'straw', 'leaf', 'rubber', 'petal', 'wood']
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------- shared anatomy ----------
HEAD = np.array([0, .80, 0])
def limb_weights(d):
    """Shoulder and elbow roll over smoothly instead of hinging on a ball."""
    A, F_ = ('armL', 'foreL') if d < 0 else ('armR', 'foreR')
    def f(p):
        t = (np.abs(p[..., 0]) - .268) * S + (.458 - p[..., 1]) * C; e = ss(.06, .145, t); up = ss(-.075, .03, t); return {'body': (1 - up), A: up * (1 - e), F_: up * e}
    return f
def hand(f, d, col, stuff, r=.058):
    B = 'foreL' if d < 0 else 'foreR'
    f.add(ell(arm(d, .222, .006), (r * 1.02, r * 1.06, r * .98)), col, B, .0, stuff=stuff)
    f.add(cone(arm(d, .240, .012), arm(d, .262, .022), r * .80, r * .66), col, B, .035, stuff=stuff)      # curled fingers
    f.add(cone(arm(d, .205, .040, -.02), arm(d, .232, .062, -.030), .024, .020), col, B, .018, stuff=stuff)  # thumb
def legs(f, trouser, skin, shoe, sole, kind):
    for d in (-1, 1):
        T, K = ('legL', 'shinL') if d < 0 else ('legR', 'shinR')
        def w(p, T=T, K=K): e = ss(.155, .095, p[..., 1]); u = ss(.262, .205, p[..., 1]); return {'body': 1 - u, T: u * (1 - e), K: u * e}
        x = d * .112
        if kind == 'boots':
            f.add(cone((x * .92, .25, 0), (x, .135, 0), .098, .080), trouser, w, .03)
            f.add(lambda p, x=x: lathe([.03, .09, .145, .160], [.080, .080, .089, .090])(p - np.array([x, 0, 0])), shoe, K, .006, stuff='rubber')
            f.add(ell((x, .058, .050), (.084, .058, .112)), shoe, K, .040, stuff='rubber')
            f.add(lambda p, x=x: torus((x, .158, 0), .086, .013)(p), sole, K, .004, stuff='rubber')
            f.add(ell((x, .018, .046), (.092, .020, .120)), sole, K, .006, stuff='rubber')
        else:
            f.add(cone((x * .92, .25, 0), (x, .118, 0), .096, .086), trouser, w, .03)
            f.add(lambda p, x=x: torus((x, .112, 0), .076, .014)(p), sole, w, .008)
            f.add(cone((x, .12, 0), (x, .05, .004), .050, .046), skin, K, .0, stuff='skin')
            f.add(ell((x, .046, .044), (.076, .046, .108)), shoe, K, .012, stuff='petal')
            f.add(cone((x, .056, .128), (x, .088, .158), .030, .010), shoe, K, .035, stuff='petal')   # upturned toe
            f.add(ell((x, .014, .040), (.080, .016, .112)), sole, K, .004, stuff='wood')
def face(col, hooded=False):
    f = Field('face', (-.40, .42, -.38), (.40, 1.17, .42), .0085, 2600)
    f.add(ell(HEAD, (.338, .328, .330)), col, 'head', stuff='skin')
    for d in (-1, 1): f.add(ell((d * .142, .720, .150), (.150, .128, .170)) if not hooded else ell((d * .120, .715, .165), (.140, .125, .165)), col, 'head', .10, stuff='skin')  # cheeks
    f.add(ell((0, .60, .165) if not hooded else (0, .625, .165), (.12, .085, .13)), col, 'head', .09, stuff='skin')                               # chin
    f.add(ell((0, .757, .338), (.021, .016, .018)), col, 'head', .030, stuff='skin')                           # nose
    f.add(cone((0, .60, 0), (0, .49, 0), .095, .105), col, lambda p: {'head': ss(.52, .60, p[..., 1]), 'body': 1 - ss(.52, .60, p[..., 1])}, .05, stuff='skin')
    return f
def ang(p): return np.arctan2(p[..., 0], p[..., 2])
def folds(n, a, y0, y1, ph=0.0): return lambda p: a * np.sin(n * ang(p) + ph) * ss(y0, y1, p[..., 1])

BONES = {'body': None, 'head': 'body', 'armL': 'body', 'foreL': 'armL', 'armR': 'body', 'foreR': 'armR', 'legL': 'body', 'shinL': 'legL', 'legR': 'body', 'shinR': 'legR', 'prop': 'foreR'}
if __name__ == '__main__':
    from cast import ALL as HEROES
    if sys.argv[1] == 'check':   # seconds, no Blender: python3 sculpt.py check [ids]
        for h in sys.argv[2:] or HEROES: print(h); [f.mesh() for f in HEROES[h]()]
        sys.exit()
    import bake
    size = int(os.environ.get('SIZE', 1024))
    for h in sys.argv[1:]: bake.build(h, HEROES[h](), size)
