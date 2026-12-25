"""Builds a Staunton chess set as meshes. Units are millimetres, z is up."""
import bpy, bmesh, math, numpy as np
from scipy.interpolate import RBFInterpolator
from geom import smooth, poly, seg_dist, path_dist, inside

SEG = 128
def bead(r, z0, z1, out):
    """A turned half-round ring between two heights."""
    a = np.linspace(-90, 90, 14) * math.pi / 180; h = (z1 - z0) / 2
    return np.c_[r + out * np.cos(a), z0 + h + h * np.sin(a)]
def mesh(name, v, f, smooth_angle=38):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(map(float, x)) for x in v], [], [tuple(map(int, x)) for x in f]); m.validate()
    o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m); bm.free()
    shade(o, smooth_angle); return o
def shade(o, ang=38):
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang))
def lathe(name, parts):
    p = np.vstack(parts); keep = [0]
    for i in range(1, len(p)):
        if np.hypot(*(p[i] - p[keep[-1]])) > 1e-3: keep.append(i)
    p = p[keep]; p[:, 0] = np.maximum(p[:, 0], 0)
    v, f, rows = [], [], []
    for r, z in p:
        if r < 1e-3: rows.append([len(v)] * SEG); v.append((0, 0, z))
        else: rows.append(list(range(len(v), len(v) + SEG))); v += [(r * math.cos(a), r * math.sin(a), z) for a in np.linspace(0, 2 * math.pi, SEG, endpoint=False)]
    for a, b in zip(rows, rows[1:]):
        for i in range(SEG):
            j = (i + 1) % SEG; q = [a[i], a[j], b[j], b[i]]; q = list(dict.fromkeys(q))
            if len(q) > 2: f.append(q)
    return mesh(name, v, f)
def cut(o, tools):
    for t in tools:
        m = o.modifiers.new('cut', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = t; m.solver = 'EXACT'
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='cut'); bpy.data.objects.remove(t)
    b = o.modifiers.new('bev', 'BEVEL'); b.width = .35; b.segments = 3; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40); b.harden_normals = False
    shade(o, 40); return o
def join(name, objs):
    for o in objs:
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    objs[0].name = name; return objs[0]

def base(R, s=1.0):
    """The weighted Staunton foot: rounded plinth, step, and a swept dome."""
    return [np.array([[0, 0], [R * .95, 0]]), smooth([[R * .95, 0], [R, 1.2 * s], [R * 1.005, 3.2 * s], [R * .97, 5 * s], [R * .91, 5.9 * s]]),
            np.array([[R * .865, 5.9 * s], [R * .865, 6.9 * s]]), smooth([[R * .865, 6.9 * s], [R * .82, 8.4 * s], [R * .70, 10.4 * s], [R * .585, 12.2 * s]]),
            bead(R * .565, 12.4 * s, 14.2 * s, R * .05)]
def collar(r, z, k=1.0):
    """Two thin discs and a waist, as under every Staunton head."""
    return [smooth([[r * .62, z - 2.2 * k], [r * .82, z - 1.2 * k], [r * .98, z - .5 * k]]), bead(r, z - .5 * k, z + 1.3 * k, .55 * k), np.array([[r * .74, z + 1.5 * k]]), bead(r * .74, z + 1.7 * k, z + 3.1 * k, .5 * k)]
def ball(r, z): a = np.linspace(-80, 90, 30) * math.pi / 180; return np.c_[r * np.cos(a), z + r * np.sin(a)]

def pawn():
    R = 15; return lathe('pawn', [*base(R, .92), smooth([[8.2, 13.2], [6.3, 17], [5.0, 22], [4.7, 27], [5.2, 29.6]]), bead(7.6, 29.6, 31.8, .7), np.array([[5.2, 32.2]]), ball(8.1, 39.2)])
def rook():
    R = 17.5
    o = lathe('rook', [*base(R), smooth([[9.9, 14.4], [8.9, 18], [8.1, 25], [8.0, 32], [8.8, 36.4]]), bead(10.4, 36.4, 38.4, .7), np.array([[9.6, 38.6]]),
        smooth([[9.6, 38.8], [10.4, 40.2], [11.9, 41.6], [12.4, 43]]), np.array([[12.5, 43], [12.8, 53], [9.3, 53], [9.0, 46.5], [0, 45.8]])])
    t = []
    for i in range(3):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 51.6)); c = bpy.context.object; c.scale = (40, 3.7, 6.2); c.rotation_euler = (0, 0, math.radians(30 + 60 * i)); t.append(c)
    return cut(o, t)
def bishop():
    R = 17
    o = lathe('bishop', [*base(R), smooth([[9.4, 14.4], [7.1, 19], [5.5, 26], [5.0, 33], [5.6, 38.0]]), *collar(9.2, 40.4), smooth([[5.6, 43.7], [7.9, 46.2], [9.2, 50], [8.8, 54.5], [6.5, 59.6], [3.4, 63.6], [1.9, 65.2]]), ball(2.75, 67.3)])
    bpy.ops.mesh.primitive_cube_add(size=1); c = bpy.context.object; c.scale = (15, 40, 1.7); c.rotation_euler = (0, math.radians(-52), 0); c.location = (8.6, 0, 60.4)
    return cut(o, [c])
def queen():
    R = 19
    o = lathe('queen', [*base(R), smooth([[10.6, 14.4], [8.1, 20], [6.2, 29], [5.6, 39], [6.3, 46.2]]), *collar(10.8, 48.8, 1.1), smooth([[6.6, 52.4], [6.9, 56], [8.6, 62], [11.6, 68.6]]), np.array([[12.1, 69.4], [12.1, 71.2], [10.3, 71.2]]), smooth([[10.3, 71.2], [8.8, 70], [8.4, 69.6]]), smooth([[8.4, 69.6], [6.8, 72.4], [3.6, 74], [2, 74.4]]), ball(3.0, 76.6)])
    t = []
    for i in range(9):
        a = 2 * math.pi * (i + .5) / 9
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=2.75, location=(12.6 * math.cos(a), 12.6 * math.sin(a), 72.3)); t.append(bpy.context.object)
    return cut(o, t)
def king():
    R = 20
    o = lathe('king', [*base(R), smooth([[11.2, 14.4], [8.7, 21], [6.9, 31], [6.3, 42], [7.0, 50.2]]), *collar(11.6, 53, 1.15), smooth([[7.2, 56.8], [7.5, 60], [9.2, 66], [11.7, 72.6]]), np.array([[12.1, 73.2], [12.1, 74.6]]), smooth([[12.1, 74.6], [10.4, 77], [6.8, 79.2], [3.2, 80.4]]), bead(3.0, 80.4, 82, .5)])
    # Cross pattee: four flared arms, in the plane that faces the viewer.
    w, W, L = 1.35, 3.0, 5.0; cz = 87.6; arm = [(w, w), (W * .92, L), (-W * .92, L), (-w, w)]
    pts = []
    for k in range(4):
        c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][k]; pts += [(x * c - y * s, x * s + y * c) for x, y in arm[:3]]
    pts = [(x, y * (1.32 if y < -2 else 1)) for x, y in pts]
    n = len(pts); d = 1.75; v = [(x, -d, cz + y) for x, y in pts] + [(x, d, cz + y) for x, y in pts]
    x = mesh('cross', v, [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)])
    b = x.modifiers.new('b', 'BEVEL'); b.width = .5; b.segments = 3; shade(x, 40)
    return join('king', [o, x])

OUT = [(-12.6, 13), (-12.6, 18), (-13.4, 23), (-11.2, 28), (-7.8, 32), (-5.6, 35.2),      # chest and throat
       (-8.4, 35.4), (-12.4, 34.2), (-16, 33.6), (-18.6, 34.6), (-19.4, 36.6),           # jaw, chin, lower lip
       (-20.8, 38.2), (-21.2, 40.8), (-19.6, 43.8), (-16.4, 47.6), (-13, 51.6), (-10.6, 55), (-9, 57.6),  # lip, nose, brow
       (-8.2, 60.4), (-6.4, 64.6), (-4.0, 61.6), (-2.4, 60.4),                           # ear
       (2.2, 60.2), (7.2, 57.4), (11.4, 52), (13.6, 44.6), (14, 36), (13.2, 27), (12.5, 19), (12.8, 13)]
def knight():
    from skimage.measure import marching_cubes
    pl = poly(OUT, {0, 5, 10, 17, 19, 21, 29}); h = .24
    xs = np.arange(-23, 16.5, h); zs = np.arange(12, 66.5, h); ys = np.arange(0, 14.5, h)
    X, Z = np.meshgrid(xs, zs, indexing='ij'); P = np.c_[X.ravel(), Z.ravel()]
    d, _ = path_dist(P, np.vstack([pl, pl[:1]])); d = np.where(inside(P, pl), d, -d)
    T = RBFInterpolator(np.array([(-12, 14), (0, 14), (12, 14), (-11, 22), (0, 22), (12, 24), (-7, 31), (4, 32), (13, 36), (-6, 40), (4, 42), (12, 48), (-12, 40), (-19, 39), (-15, 45), (-10, 50), (-3, 50), (6, 54), (-7, 57), (-6, 63), (1, 58)], float),
        np.array([11.5, 12, 11.5, 10.4, 11, 9.4, 8.2, 9.6, 7.2, 7.8, 8.4, 5.4, 6.4, 5.0, 5.2, 6.3, 7.0, 5.2, 5.6, 3.2, 5.6]), kernel='thin_plate_spline', smoothing=.4)(P)
    x, z = P.T; g = lambda cx, cz, r, e=1.0: np.exp(-(((x - cx) ** 2 + ((z - cz) / e) ** 2) / r ** 2))
    line = lambda pts, w: np.exp(-(path_dist(P, np.array(pts, float))[0] / w) ** 2)
    # Mane: a raised band along the crest, cut into locks that sweep down and back.
    crest = smooth([(-2.4, 60.4), (2.2, 60.2), (7.2, 57.4), (11.4, 52), (13.6, 44.6), (14, 36), (13.2, 27), (12.8, 21)], 12); cd, cu = path_dist(P, crest)
    band = 1 / (1 + np.exp((cd - 7.2 - 1.1 * np.sin(cu / 5.0 * 2 * math.pi)) / .32)) * (1 / (1 + np.exp((19.5 - z) / .6)))
    locks = np.abs(np.sin((cu + cd * .62) / 5.0 * math.pi)) ** .55; fine = np.sin((cu + cd * .62) / 1.25 * math.pi)
    D = 1.15 * band * (locks - .35) + .16 * band * fine
    D += 1.5 * g(-6.2, 42.2, 5.6) - .75 * line([(-5.6, 35.6), (-2.2, 38.6), (-.8, 43), (-2.2, 47.4)], .75)       # cheek and jaw line
    D += -2.5 * g(-10.4, 50.4, 2.5, .8) + 3.0 * g(-10.4, 50.3, 1.25, .85) + 1.0 * line([(-13, 51.2), (-10.6, 53.1), (-7.4, 51.8)], .75) + .5 * line([(-12.4, 49.6), (-10, 48.6), (-7.8, 49.8)], .5)  # eye
    D += -2.6 * g(-18.3, 40.9, 1.15, .8) + .8 * line([(-19.8, 41.4), (-18.4, 42.7), (-16.8, 41.2)], .7)            # nostril
    D += -1.5 * line([(-21, 37.7), (-18, 38), (-15.2, 38.8), (-13.8, 38.2)], .5)                               # mouth
    D += .7 * line([(-16.5, 46), (-13, 49)], 1.0) - .6 * line([(-14.6, 42.5), (-11.4, 46.6)], 1.3)                # nose bone
    D += -1.7 * line([(-6.6, 62.4), (-6.0, 59.4)], .7) + .5 * line([(-4.6, 61.2), (-4.4, 57.6)], .8)               # ear
    D += -.55 * line([(-8.6, 57), (-6.4, 55.4), (-3.4, 57.4), (-1.6, 59.8)], .6)                                    # bridle line
    D += .7 * line([(-10.5, 20), (-8, 28), (-3, 34)], 2.2) - .5 * line([(-6, 18), (-3.5, 26), (1.5, 33)], 2.2)      # chest muscle
    edge = np.clip(d / 2.6, 0, 1); T = np.maximum(T + D * edge, .4); Dm = np.where(z > 56, 3.4, 7.5) * 1.0; Dm = 7.2 - 3.8 * 1 / (1 + np.exp(-(z - 57) / 1.6))
    Dm = np.where(x < -13, np.minimum(Dm, 5.0 + 0 * x), Dm)
    q = 2.3; rim = np.clip(1 - d / Dm, 0, None) ** q
    F = (rim.reshape(X.shape)[:, None, :] + (ys[None, :, None] / T.reshape(X.shape)[:, None, :]) ** q) ** (1 / q) - 1
    F = np.concatenate([F[:, :0:-1, :], F], 1); F = np.pad(F, 1, constant_values=1)
    v, f, _, _ = marching_cubes(F, 0); v = (v - 1) * h + [xs[0], -ys[-1], zs[0]]
    k = mesh('head', v, f, 180); s = k.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = 3
    R = 17.5; b = lathe('knight', [*base(R)[:-1], bead(13.2, 11.6, 14.4, .8), np.array([[12.4, 14.8], [0, 14.9]])])
    return join('knight', [b, k])
ALL = dict(p=pawn, r=rook, n=knight, b=bishop, q=queen, k=king)

# Stem lengths for the board sprites. A top-down square is only as tall as it is wide, so stems are shortened and heads kept true.
STEM = dict(k=(15, 50, .36), q=(15, 46, .46), b=(15, 38, .52), r=(15, 36, .72), p=(13.6, 29.4, .74), n=None)
def for_board(o, k):
    # Wider and a little lower than the true set, so shapes stay readable at phone size and the king's cross stays inside its square.
    w, h = dict(p=(1.38, 1.24), n=(1.16, 1.07), b=(1.3, 1.1), r=(1.27, 1.12), q=(1.24, .99), k=(1.24, .93))[k]; o.scale = (w, w, h)
    if k == 'n': return o
    a, b, f = STEM[k]
    for v in o.data.vertices:
        z = v.co.z; v.co.z = z if z < a else a + (z - a) * f if z < b else z - (b - a) * (1 - f)
    return o
