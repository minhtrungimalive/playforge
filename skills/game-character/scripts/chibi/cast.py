"""Shared clothing parts and two example characters. Add your own function and list it in ALL."""
import math
import numpy as np
from sculpt import *

PROF = ([.190, .23, .30, .36, .43, .49, .545], [.285, .268, .240, .226, .200, .158, .118])
def down(p): return (np.abs(p[..., 0]) - .268) * S + (.458 - p[..., 1]) * C      # metres along the arm
def side(d): return 'foreL' if d < 0 else 'foreR'
def unit(v): v = np.array(v, float); return v / np.linalg.norm(v)

class Coat:
    """Torso and sleeves in one skin; sx/sz fatten it, sleeve is where the cloth ends on the arm."""
    def __init__(s, main, dark, hand_col, stuff='cloth', hand_stuff='cloth', sx=1., sz=.98, sleeve=.168, flare=.079, prof=PROF, tris=3000, tint=None, skin=None, cuff=None, nf=7, fold=.0045):
        s.sx, s.sz, s.prof = sx, sz, prof; f = s.f = Field('coat', (-.56, .10, -.40), (.56, .62, .40), .0050, tris); f.tint = tint
        f.add(wrinkle(lathe(*prof, sx, sz, .017, prof[0][0] + .045), 1, folds(nf, fold, .34, .20, .6)), main, 'body', col2=dark, grad=lambda p: ss(.31, .19, p[..., 1]) * .8, stuff=stuff)
        for d in (-1, 1):
            tube = cone(arm(d, .02), arm(d, sleeve - .003), .076, flare); cap = lambda p: down(p) - sleeve
            f.add(cone((d * .175 * sx, .480, 0), arm(d, .0), .078, .080), main, limb_weights(d), .055, stuff=stuff)
            f.add(lambda p, tube=tube: smax(smax(tube(p) + .0026 * np.sin(down(p) * 95) * ss(.04, .09, down(p)), cap(p), .008), -np.maximum(tube(p) + .015, -(cap(p) + .045)), .004), main, limb_weights(d), .045, stuff=stuff)
            if cuff is not None: f.add(rot(torus(arm(d, sleeve - .008), flare - .005, .0150), arm(d, sleeve - .008), 'z', d * BIND_ARM_Z), cuff, limb_weights(d), .004, stuff=stuff)
            f.add(cone(arm(d, max(.05, sleeve - .05)), arm(d, .20), .046, .044), skin if skin is not None else hand_col, limb_weights(d), .0, stuff='skin' if skin is not None else hand_stuff)
            hand(f, d, hand_col, hand_stuff, .057)
    def r(s, y): return np.interp(y, *s.prof)
    def at(s, a, y, up=.004):
        """Point on the cloth at angle a (0 = front) and height y."""
        r = s.r(y) + up; return np.array([math.sin(a) * r * s.sx, y, math.cos(a) * r * s.sz])
    def band(s, y, h, col, up=.006, stuff='cloth'):
        ys = np.linspace(y - h, y + h, 5); s.f.add(lathe(ys, [s.r(v) + up * (1 - abs(i - 2) * .22) for i, v in enumerate(ys)], s.sx, s.sz), col, 'body', .003, stuff=stuff)

HC, HR = HEAD + [0, .010, -.022], np.array([.402, .396, .408])
OPEN = ell((0, .748, .36), (.258, .258, .36))
def onhood(p, k=1.0): q = np.array(p, float) - HC; return HC + q / math.sqrt(((q / HR) ** 2).sum()) * k
def hood(main, dark, rim, stuff='cloth', extra=None, tint=None, seam=True, tris=4200, name='hood', rim_stuff=None):
    """Thick hood with a rolled rim; extra(p, d) may reshape the outside before the face is cut out."""
    h = Field(name, (-.56, .46, -.52), (.56, 1.50, .44), .0062, tris); h.tint = tint
    def shell(p):
        o = ell(HC, HR)(p); inner = o + .036
        if seam: o = o + .0035 * np.exp(-((p[..., 0]) / .010) ** 2) * (p[..., 2] < .15)
        if extra: o = extra(p, o)
        return smax(smax(o, -inner, .004), -OPEN(p), .020)
    h.add(shell, main, 'head', stuff=stuff, col2=dark, grad=lambda p: ss(.64, .48, p[..., 1]) * .75)
    ring = []
    for a in np.linspace(0, 2 * math.pi, 65):
        x, y = math.sin(a) * .256, .748 + math.cos(a) * .256; e = 1 - (x / HR[0]) ** 2 - ((y - HC[1]) / HR[1]) ** 2; ring.append((x, y, HC[2] + HR[2] * math.sqrt(max(.02, e)) - .008))
    r = Field('rim', (-.34, .44, .10), (.34, 1.06, .46), .0055, 900); r.add(path(ring, .0265), rim, 'head', .010, stuff=rim_stuff or stuff)
    h.add(cone((0, .54, -.05), (0, .50, -.03), .20, .165), main, lambda p: {'head': ss(.50, .56, p[..., 1]), 'body': 1 - ss(.50, .56, p[..., 1])}, .06, stuff=stuff)
    return h, r
def feet(trouser, skin, shoe, sole, kind='boots', tint=None):
    g = Field('legs', (-.25, -.01, -.16), (.25, .37, .22), .0050, 2200); g.tint = tint; legs(g, trouser, skin, shoe, sole, kind); return g
def prop(lo=(-.16, -.14, -.12), hi=(.16, .62, .12), tris=1400): return Field('prop', lo, hi, .0045, tris)
def hair(col, light, name='hair', lo=(-.52, .48, -.56), hi=(.52, 1.55, .44), tris=4600):
    h = Field(name, lo, hi, .0062, tris)
    comb = lambda p: .0060 * (1 - np.abs(np.sin(np.arctan2(p[..., 0], p[..., 2] + .02) * 13 + 2.2 * np.sin((p[..., 1] - .8) * 5)))) ** 2
    h.add(cut(wrinkle(ell(HEAD + [0, .012, -.018], (.372, .362, .368)), 1, comb), ell((0, .715, .335), (.262, .262, .30)), .035), col, 'head', stuff='hair', col2=light, grad=lambda p: ss(.95, 1.16, p[..., 1]) * .7); return h
def brow(x, y): return math.sqrt(max(.01, .352 ** 2 - x * x - (y - .80) ** 2)) + .010

# ---------- example 1: fox scout ----------
def fox():
    OR, DK, CREAM, TEAL, TD, BROWN, SKIN, YE = 0xf08a2c, 0xb9541a, 0xfff1da, 0x1f8a86, 0x125a5c, 0x5b3a26, 0xffd8bd, 0xffcf4d; out = [face(SKIN, True)]
    c = Coat(TEAL, TD, CREAM, cuff=CREAM, sx=.98); f = c.f; c.band(.276, .018, BROWN, .008, 'wood'); f.add(ell(c.at(0, .276, .014), (.032, .028, .014)), YE, 'body', .003, stuff='rubber')
    f.add(path([c.at(a, .505 - .115 * (a + .9), .004) for a in np.linspace(-.9, .95, 14)], .014), BROWN, 'body', .003, stuff='wood')                    # satchel strap
    q = c.at(1.05, .275, .030); f.add(rot(ell(q, (.070, .058, .036)), q, 'y', 1.05), BROWN, 'body', .006, stuff='wood'); f.add(sph(c.at(1.05, .270, .066), .012), YE, 'body', .002, stuff='rubber')
    out += [f, feet(TD, SKIN, BROWN, CREAM)]
    h, r = hood(OR, DK, CREAM); h.lo, h.hi = np.array([-.52, .46, -.50]), np.array([.52, 1.52, .44])
    for d in (-1, 1):
        b = onhood((d * .215, 1.110, -.01), .95); tip = np.array([d * .300, 1.425, -.015])
        ear = cone(b, tip, .108, .012); inner = cone(b + [d * .004, .030, .075], tip + [d * -.004, -.045, .022], .062, .008)
        h.add(ear, OR, 'head', .040, col2=BROWN, grad=lambda p: ss(1.33, 1.37, p[..., 1])); h.add(inner, CREAM, 'head', .006)
        h.add(path(curve([(d * .300, .700, .235), (d * .365, .640, .200), (d * .415, .560, .165)], 6), np.linspace(.058, .010, 13)), CREAM, 'head', .030)   # cheek ruff
    out += [h, r]; t = Field('tail', (-.20, .02, -.92), (.42, .72, -.12), .0062, 1900); P_ = curve([(0, .270, -.20), (.050, .180, -.36), (.120, .200, -.55), (.170, .360, -.665), (.160, .540, -.640)], 8)
    R_ = np.interp(np.linspace(0, 1, len(P_)), [0, .2, .55, .85, 1], [.040, .070, .120, .080, .014]); t.add(wrinkle(path(P_, R_), 1, lambda p: .0050 * np.sin(p[..., 0] * 70 + p[..., 1] * 45)), OR, 'body', stuff='hair', col2=CREAM, grad=lambda p: ss(.40, .47, p[..., 1])); out.append(t)
    w = prop(); w.add(cone((0, -.12, 0), (0, .34, 0), .0165, .0145), BROWN, 'prop', stuff='wood')                                                       # torch
    w.add(lathe([.315, .335, .380, .395], [.026, .042, .056, .050]), YE, 'prop', .004, stuff='rubber'); w.add(path(curve([(0, .380, 0), (.012, .440, 0), (-.010, .500, 0), (.004, .560, 0)], 6), np.linspace(.046, .004, 19)), 0xff7a2e, 'prop', .010, stuff='petal', col2=0xffe27a, grad=lambda p: ss(.52, .40, p[..., 1])); out.append(w); return out

# ---------- example 2: mushroom gardener ----------
def mushroom():
    RED, RD, CREAM, WHITE, GREEN, GD, SKIN, HAIR, LIGHT = 0xd93a34, 0x96201f, 0xfbeed3, 0xffffff, 0x5a9a4a, 0x35682f, 0xffd2b4, 0x6b4028, 0xa36a44; out = [face(SKIN)]
    prof = ([.175, .21, .28, .35, .43, .49, .545], [.310, .286, .244, .222, .196, .156, .118]); c = Coat(CREAM, 0xd8bf94, SKIN, hand_stuff='skin', skin=SKIN, sleeve=.120, flare=.086, cuff=GREEN, prof=prof, nf=9, fold=.006); f = c.f
    c.band(.300, .016, GREEN, .006);
    for d in (-1, 1): f.add(rot(ell(c.at(d * .22, .500, .010), (.052, .030, .014)), c.at(d * .22, .500, .010), 'z', d * -.55), GREEN, 'body', .004, stuff='leaf')      # leaf collar
    out += [f, feet(GD, SKIN, RED, 0x7a4a2c, 'slippers')]
    h = hair(HAIR, LIGHT)
    for x0, x1, y1, r in ((-.02, -.110, .900, .050), (.04, .065, .905, .046), (.11, .180, .880, .044), (-.12, -.205, .875, .046), (.18, .250, .840, .040), (-.19, -.265, .835, .040)):
        h.add(path(curve([(x0, 1.085, brow(x0, 1.085) - .015), ((x0 + x1) / 2, .995, brow((x0 + x1) / 2, .995) + .004), (x1, y1, brow(x1, y1) + .004)], 7), np.linspace(r, .010, 15)), HAIR, 'head', .016, stuff='hair')
    for d in (-1, 1):                                                                                                                                    # braids
        P_ = curve([(d * .310, .820, .110), (d * .350, .700, .120), (d * .335, .580, .150), (d * .300, .490, .190)], 9); h.add(wrinkle(path(P_, np.interp(np.linspace(0, 1, len(P_)), [0, .8, 1], [.052, .042, .014])), 1, lambda p: .0070 * np.sin(p[..., 1] * 95 + p[..., 0] * 30)), HAIR, 'head', .020, stuff='hair')
        q = P_[int(len(P_) * .82)]; h.add(torus(q, .040, .013), RED, 'head', .003)
    out.append(h); m = Field('cap', (-.60, .94, -.62), (.60, 1.48, .56), .0068, 3200); pv = np.array([0, 1.08, -.03]); tilt = -.16
    dome = lambda p: smax(ell(pv + [0, -.02, 0], (.500, .350, .500))(p), -(p[..., 1] - pv[1] - .010), .045)
    gill = lambda p: smax(dome(p) + .018, p[..., 1] - pv[1] - .045 + .0045 * np.sin(np.arctan2(p[..., 0], p[..., 2] - pv[2]) * 40), .010)
    m.add(rot(dome, pv, 'x', tilt), RED, 'head', stuff='rubber', col2=RD, grad=lambda p: ss(1.20, 1.04, p[..., 1])); m.add(rot(gill, pv, 'x', tilt), CREAM, 'head', .004)
    for a, y, s_ in ((.25, .62, .085), (1.45, .55, .070), (2.6, .66, .088), (3.9, .50, .072), (5.2, .60, .080), (.9, .22, .058), (2.0, .20, .052), (3.3, .18, .058), (4.6, .22, .054), (5.9, .20, .060)):
        k = math.sqrt(1 - y * y); u = np.array([math.sin(a) * k, y, math.cos(a) * k]); q = pv + [0, -.02, 0] + u * [.500, .350, .500]; n = unit(u / [.500, .350, .500]); m.add(rot(lambda p, q=q, n=n, s_=s_: np.hypot(np.maximum(L((p - q) - ((p - q) @ n)[..., None] * n) - s_, 0), (p - q) @ n + 1.0 * L((p - q) - ((p - q) @ n)[..., None] * n) ** 2) - .011, pv, 'x', tilt), WHITE, 'head', .003)
    out.append(m); w = prop(); w.add(cone((0, -.11, 0), (0, .330, 0), .0155, .0135), 0x8a5a34, 'prop', stuff='wood'); w.add(cone((0, .325, 0), (0, .400, 0), .024, .020), CREAM, 'prop', .006)
    w.add(lambda p: smax(ell((0, .400, 0), (.082, .068, .082))(p), .396 - p[..., 1], .012), RED, 'prop', .003, stuff='rubber'); out.append(w); return out

ALL = {'fox': fox, 'mushroom': mushroom}
