"""The Carved set: draped figures cut from a single block. python carved.py <pieces> saves meshes in out/sculpt. Millimetres; front is -y."""
import sys, os, math, time, numpy as np; from sculpt import *
ip = lambda z, pts: np.interp(z, [p[0] for p in pts], [p[1] for p in pts])
def curve(pts, n=60):
    from scipy.interpolate import PchipInterpolator
    q = np.array(pts, float); t = np.linspace(q[0, 0], q[-1, 0], n); return t, PchipInterpolator(q[:, 0], q[:, 1])(t)
def foot(s, R):
    return s.add(turn([(R - 1, 0), (R, .8), (R, 4.6), (R - .8, 5.6), (R - 1.6, 6.2), (R - 2.4, 8), (R - 3.2, 8.6), (0, 8.6)]), 'wood')
def swirl(n, twist, amp, z0, z1):
    """Blades that wind up the body: a long slope, then a sharp edge. They fade out at both ends."""
    def g(th, z):
        u = (n * th / (2 * math.pi) + twist * (z - z0) / (z1 - z0)) % 1.0; e = np.minimum(u / .88, (1 - u) / .12); k = np.clip((z - z0) / 3, 0, 1) * np.clip((z1 - z) / 5, 0, 1); return 1 + amp * k * (e - .55)
    return g
def cloak(s, prof, left, right, sy=.78, t=1.7, back=0.0, lean=None):
    """A hooded cloak: the shell of a turned body, open in front between the curves left(z) and right(z), with a rolled lip."""
    q = np.array(prof, float); body = turn(prof, sy=sy); inner = np.column_stack([np.maximum(q[:, 0] - t, .2), q[:, 1]]); inn = turn(inner, sy=sy)
    zl, xl = curve(left); zr, xr = curve(right)
    def f(p):
        x, y, z = p; d = np.maximum(body.f(p), -inn.f(p)); L = np.interp(z, zl, xl); R = np.interp(z, zr, xr); gap = np.minimum(x - L, R - x); gap = np.where((z > min(zl[0], zr[0])) & (z < max(zl[-1], zr[-1])), gap, -9); gap = np.minimum(gap, -y + 1.0)
        h = np.clip(.5 + .5 * (d - -0 - gap * -1 * -1) / 1.2, 0, 1) if False else 0
        return np.maximum(d, gap * .8)
    s.add(Shape(f, body.lo, body.hi), 'wood'); rp, zp = q[:, 0], q[:, 1]
    for zz, xx in ((zl, xl), (zr, xr)):
        r = np.interp(zz, zp, rp) - t * .55; c = np.clip(xx / np.maximum(r, .1), -.98, .98); y = -np.sqrt(1 - c ** 2) * r * sy; w = np.sin(np.pi * np.linspace(.06, .94, len(zz))) ** .35
        s.add(path(np.column_stack([xx, y, zz]), list(.55 + .95 * w)), 'wood', .9)
    return s
def folds(s, prof, edge, offs, z0, z1, sy=.78, w=.75):
    """Long cuts in the outside of the cloak that follow its edge, `offs` millimetres away from it."""
    q = np.array(prof, float); z, x = curve(edge)
    for o in offs:
        zz = np.linspace(z0, z1, 40); r = np.interp(zz, q[:, 1], q[:, 0]); xx = np.interp(zz - abs(o) * .55, z, x) + o * np.linspace(1, .8, 40); k = np.abs(xx) < r * .97
        if k.sum() > 4: zz, xx, r = zz[k], xx[k], r[k]; n = len(zz); s.cut(path(np.column_stack([xx, -np.sqrt(1 - (xx / r) ** 2) * (r + .25) * sy, zz]), list(w * np.sin(np.pi * np.linspace(.05, .95, n)) ** .6)), None, 1.1)
    return s
def gown(s, pts, sy=.7, y=1.2, n=5, amp=.05):
    """The robe inside, with a few long folds."""
    return s.add(turn(pts, c=(0, y, 0), sy=sy, fold=lambda th, z: 1 + amp * np.abs(np.sin(n * th + .9 + z * .02)) ** .7 - amp * .4), 'wood', .4)
def head(s, z, y=-2.4, r=4.5): return s.add(ell((0, y, z), (r * .86, r * .9, r * 1.28)), 'wood').add(cap((0, y + 2, z - 7), (0, y + 1.4, z - 3), 2.6, 2.2), 'wood', 1.2)
KP = [(11.6, 8.4), (13.6, 11), (16.4, 20), (17.6, 31), (17, 42), (14.4, 52), (11, 59), (8.4, 64), (7.9, 69), (7.4, 74), (6.9, 78)]
def king():
    s = Sculpt(w=25, top=93, h=.34); foot(s, 16.8); gown(s, [(10.2, 8), (9.8, 20), (9.4, 40), (8.6, 52), (5, 60), (2.6, 63)])
    cloak(s, KP, [(8.4, 9.6), (13, 6.4), (20, 0), (28, -7.4), (36, -12.6), (44, -13.4), (51, -10.6), (57, -7), (63, -4.9), (68, -4.9), (73, -3.4), (76.5, 0)], [(8.4, 10.6), (14, 11.6), (24, 12.8), (36, 12.6), (46, 10.8), (54, 7.8), (60, 5.2), (64, 4.8), (69, 4.8), (73, 3.4), (76.5, 0)])
    head(s, 67.4)
    folds(s, KP, [(8.4, 9.6), (13, 6.4), (20, 0), (28, -7.4), (36, -12.6), (44, -13.4)], (-5, -9.5), 9, 44); folds(s, KP, [(8.4, 10.6), (24, 12.8), (46, 10.8), (60, 5.2), (73, 3.4)], (3.2,), 12, 62)
    # a crown that grows out of the hood: a band, then points
    s.add(turn([(6.8, 74), (6.9, 78), (7.6, 84), (7.4, 84.4), (5.6, 80), (0, 79)], sy=.8), 'wood', .8)
    for i in range(6):
        a = i * math.pi / 3 - math.pi / 2; c, d = math.cos(a), math.sin(a) * .8; s.add(cap((6.6 * c, 6.6 * d, 80), (8.3 * c, 8.3 * d, 90 if i % 3 == 0 else 88), 3, .4), 'wood', 1.8)
    # the sceptre, and the hand that holds it
    s.add(path([(-9, -12.6, 20), (-12.6, -13.6, 50), (-14.2, -13.4, 66)], 1.25), 'wood').add(turn([(1.2, 0), (2.7, 3), (2.5, 6), (.2, 12)], c=(-14.3, -13.4, 65.4)), 'wood', .5)
    s.add(path([(-13.4, -3.4, 51), (-14.6, -8, 46), (-12.6, -11.6, 46.5)], [4, 3.2, 2.3]), 'wood', 1.6).add(ell((-12.3, -13.2, 47.8), (2.9, 2.5, 3.3)), 'wood', .7)
    return s
QP = [(9.4, 8.4), (11, 11), (14.8, 20), (17, 30), (16.6, 39), (14, 48), (10.6, 55.5), (7.8, 61), (7.2, 66), (6.6, 71), (4.4, 75), (1, 77)]
def queen():
    s = Sculpt(w=25, top=82, h=.34); foot(s, 15.8); gown(s, [(8.2, 8), (6.6, 14), (7, 26), (7.6, 38), (6.8, 48), (4.4, 56), (2.4, 60)], sy=.8, y=-.6, n=3, amp=.1)
    e = [(8.4, 1.4), (11, 2.8), (16, 6.6), (23, 10.8), (31, 13), (39, 12.6), (46, 9.8), (53, 6.6), (59, 4.5), (65, 4.4), (69.5, 3), (72.5, 0)]
    cloak(s, QP, [(z, -x) for z, x in e], e, sy=.8); folds(s, QP, e, (3.2,), 12, 62, .8); folds(s, QP, [(z, -x) for z, x in e], (-3.2,), 12, 62, .8); head(s, 64.4, r=4.3)
    for k in (1, -1):  # sleeves that come together, and hands pressed flat
        s.add(path([(k * 11.5, -3, 47), (k * 9.4, -9, 40.5), (k * 4.4, -12.6, 43), (k * 1.5, -13.6, 46.4)], [2.8, 3.3, 2.5, 1.5]), 'wood', 1.3).add(cap((k * 1.1, -13.7, 45.6), (k * .8, -13, 54.4), 1.5, .8), 'wood', .5)
    return s
BP = [(11, 8.4), (12.8, 11), (15, 20), (16, 30), (15.6, 40), (13.2, 49), (10, 55), (7.6, 59.6), (7.2, 64), (6.8, 67), (6.4, 69)]
def bishop():
    s = Sculpt(w=25, top=86, h=.34); foot(s, 15.6); gown(s, [(9.6, 8), (9.2, 20), (8.8, 38), (7.8, 48), (4.8, 55), (2.6, 58)], n=6)
    cloak(s, BP, [(8.4, 9), (13, 6), (20, -.4), (27, -7), (34, -11), (41, -11.6), (48, -9), (54, -5.8), (59, -4.6), (64, -4.4), (67.5, -1.6), (68.5, 0)], [(8.4, 9.8), (14, 11), (24, 11.6), (34, 11.2), (43, 9.4), (50, 7), (56, 5), (60, 4.6), (64, 4.4), (67.5, 1.6), (68.5, 0)])
    head(s, 62.2, r=4.3)
    folds(s, BP, [(8.4, 9), (13, 6), (20, -.4), (27, -7), (34, -11), (41, -11.6)], (-5, -9.5), 9, 40)
    # the mitre: two pointed leaves with a valley between them
    lf = [(-6.4, 0), (-7.5, 5), (-5.6, 9.6), (0, 16.4), (5.6, 9.6), (7.5, 5), (6.4, 0)]
    s.add(turn([(6.4, 65.6), (7.1, 68), (6.9, 71), (5, 75), (0, 77.6)], sy=.78), 'wood', .6).add(plate(lf, (0, -4.3, 66.4), .95, R=rot(x=-9), bulge=.055), 'wood', .6).add(plate(lf, (0, 4.3, 66.4), .95, R=rot(x=9), bulge=-.055), 'wood', .6)
    # the crook
    t = np.linspace(0, 1, 26); cx, cz = 15.3, 64.5; a = math.pi * (1.0 - 2.55 * t); r = 5.2 * (1 - .68 * t); top = [(cx + q * math.cos(b), -12.6, cz + q * math.sin(b)) for b, q in zip(a, r)]
    s.add(path([(2.5, -12.4, 17), (7.2, -13.6, 42), top[0], *top[1:]], [1.2] * 3 + list(np.linspace(1.35, 1.0, 25))), 'wood')
    s.add(path([(12, -3.4, 48), (12.8, -8, 42.6), (9.6, -11.8, 43.4)], [3.8, 3.1, 2.2]), 'wood', 1.6).add(ell((7.9, -13.3, 45), (2.8, 2.4, 3.2)), 'wood', .7); return s
def rook():
    s = Sculpt(w=25, top=62, h=.34); foot(s, 16.8)
    s.add(turn([(12.6, 8.2), (13.4, 11), (13.6, 20), (12.7, 30), (11.8, 38), (12, 44), (12.6, 46.4)], fold=swirl(3, .95, .5, 8.2, 47)), 'wood').add(turn([(13, 45), (15, 46.2), (15.3, 47), (15.3, 55.6), (14.9, 56.2), (11.6, 56.2), (11.2, 55.6), (11, 51), (0, 50.6)]), 'wood', .4)
    for i in range(3): s.cut(box((0, 0, 56), (22, 2.3, 4.6), .4, rot(z=i * 60 + 30)), None, .3)
    return s
def pawn():
    s = Sculpt(w=22, top=48, h=.3); foot(s, 13)
    return s.add(turn([(7.6, 8.2), (9.6, 11), (12, 17.5), (12.4, 23), (10.2, 28.6), (6, 32.8), (3.6, 34.8)], fold=swirl(3, .8, .55, 8.2, 35.6)), 'wood').add(ell((0, 0, 38.4), 6.5), 'wood', .5)
def knight():
    s = Sculpt(w=25, top=74, h=.34); foot(s, 17); y = lambda k: k
    # neck and chest: one strong curve, then locks of mane that wind round it to the foot
    s.add(path([(3, 0, 10), (4.4, 0, 20), (4.6, 0, 32), (1.8, 0, 44), (-1, 0, 53), (-3.4, 0, 57.4)], [10.6, 11.4, 10.4, 8.6, 6.6, 5.4]), 'wood').add(path([(-5, 0, 10), (-5.6, 0, 18), (-3, 0, 28)], [6.6, 7.4, 7.2]), 'wood', 4)
    # head
    s.add(path([(-4, 0, 57.4), (-9.4, 0, 51.6), (-14.4, 0, 44.6), (-15.6, 0, 42.4)], [5.9, 4.7, 3.2, 2.9]), 'wood', 3).add(ell((-5.6, 0, 53.4), (5.4, 4.5, 5.8)), 'wood', 2).add(ell((-15.2, 0, 41.6), (2.9, 2.8, 2.5)), 'wood', 1.4)
    for k in (1, -1):
        s.add(cap((-2.6, k * 3, 61), (-3.8, k * 4.6, 69.6), 2.5, .35), 'wood', .9).cut(cap((-4.4, k * 3.2, 62.4), (-4.5, k * 3.8, 66.6), .9, .3), None, .5)
        s.add(ell((-9.2, k * 4.1, 53.6), (1.5, .8, 1.0), rot(y=35)), 'wood', .25).cut(ell((-16.6, k * 2.5, 41.9), (.8, .8, .65)), None, .4).cut(path([(-17.2, k * 2.1, 39.9), (-14.4, k * 2.9, 41.2)], .35), None, .3)
        L = [([(-1, 2.6, 64.4), (5.6, 4.2, 61), (11.6, 7, 50), (12.6, 9.6, 36), (7, 11.8, 22), (-5, 11.4, 9.6)], [1.6, 3.4, 4.6, 5, 4.4, 1.8]), ([(1, 5, 59), (6, 7.2, 51), (7.4, 9.2, 40), (3.4, 10.8, 28), (-5, 11, 17), (-11, 8.6, 9.6)], [1, 2.9, 3.8, 3.8, 3, 1.4]), ([(13, 4.2, 48), (15.4, 6.2, 36), (14, 8.6, 24), (7.4, 11.2, 13), (2, 12, 9)], [1.4, 3.6, 4.6, 3.8, 1.8])]
        for p, r in L:
            from scipy.interpolate import PchipInterpolator as PI
            t = np.linspace(0, 1, len(p)); u = np.linspace(0, 1, 30); q = np.column_stack([PI(t, [c[i] for c in p])(u) for i in range(3)]); q[:, 1] *= k * .86; s.add(path(q, list(PI(t, r)(u) * .92)), 'wood', .25)
    s.add(path([(-1.6, 0, 65), (4.4, 0, 64), (11, 0, 55), (15, 0, 43), (16, 0, 30), (13, 0, 17), (9.6, 0, 9)], [1.2, 2.5, 3.2, 3.5, 3.6, 3.4, 2.4]), 'wood', .6)
    return s
F = dict(k=king, q=queen, b=bishop, n=knight, r=rook, p=pawn)
if __name__ == '__main__':
    os.makedirs('out/sculpt', exist_ok=True)
    for k in sys.argv[1]:
        t = time.time(); v, f, m, names = F[k]().mesh(); np.savez(f'out/sculpt/carved_{k}.npz', v=v.astype('f4'), f=f.astype('i4')); print(k, len(v), v.min(0).round(1), v.max(0).round(1), '%.1fs' % (time.time() - t), flush=True)
