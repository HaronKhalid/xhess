"""The Heirloom set: heavy turned pieces with gilt details, made to be seen from above. Units are millimetres, z is up.
Every piece is a list of objects; material slot 0 is the wood (or stone, or metal) and objects named gilt_* take the second material."""
from render import *; from model import *; from model import knight as knight_head; import numpy as np
P = lambda *a, n=12: smooth([list(p) for p in a], n); L = lambda *a: np.array(a, float)
def foot(R, top, h=1.0):
    """Broad weighted foot: plinth, a cut groove, then a slope that sweeps in to the stem radius `top`."""
    return [L([0, 0], [R * .94, 0]), P([R * .94, 0], [R, 1.6], [R, 5.6 * h], [R * .965, 7.4 * h]), L([R * .90, 7.6 * h], [R * .89, 8.6 * h]), P([R * .915, 8.8 * h], [R * .88, 11 * h], [R * .76, 12.8 * h], [R * .64, 13.4 * h]), L([R * .62, 14.2 * h]), P([R * .6, 14.4 * h], [top * 1.3, 17.6 * h], [top * 1.06, 21.4 * h], [top, 25 * h])]
def disc(r, z, h=3.2, out=.9): return bead(r, z, z + h, out)
def gilt(name, parts): o = lathe('gilt_' + name, parts); return o
def torus(name, r, z, t): return gilt(name, [np.c_[r + t * np.cos(a := np.linspace(-math.pi, math.pi, 25)), z + t * np.sin(a)]])
def sphere(name, r, c, sz=1.0): bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r, location=c); o = bpy.context.object; o.scale.z = sz; o.name = 'gilt_' + name; shade(o, 180); return o
def pawn(): return [lathe('pawn', [*foot(19.6, 10.6, .88), P([10.6, 22], [9.8, 26], [10, 29.4]), disc(13, 29.6, 3.4, 1.1), L([10.4, 33.6]), ball(11.4, 42.6)])]
def cutters(n, w, z, h, r=60):
    t = []
    for i in range(n): bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, z)); c = bpy.context.object; c.scale = (r, w, h); c.rotation_euler.z = math.pi * i / n + math.pi / (2 * n); t.append(c)
    return t
def squat(objs, k):
    for o in objs: o.scale.z *= k; o.location.z *= k
    return objs
def rook():
    o = lathe('rook', [*foot(22.6, 14.8), P([14.8, 25], [13.9, 32], [14.6, 38.6]), disc(16.6, 38.8, 3.2, 1), L([15.4, 42.2]), P([15.4, 42.4], [17.6, 45], [19.4, 47.6]), L([19.8, 48], [20.2, 57.6], [13.4, 57.6], [12.8, 48.6], [0, 47.6])]); cut(o, cutters(4, 6.4, 57, 11))
    g = gilt('crown', [L([13.3, 57.5], [20.35, 57.5]), P([20.35, 57.5], [20.8, 58.8], [20, 60.2]), L([13.8, 60.2], [13.3, 57.5])]); cut(g, cutters(4, 6.4, 57, 11)); return [o, g, torus('ring', 17.7, 40.4, .9)]
def bishop():
    o = lathe('bishop', [*foot(21.2, 11.4), P([11.4, 25], [10.2, 33], [10.6, 41.4]), disc(14.6, 41.6, 3.4, 1.1), L([11.4, 45.4]), P([11.2, 45.6], [14.2, 50.6], [14, 57], [10.2, 65], [5.4, 71], [0, 74])])
    bpy.ops.mesh.primitive_cube_add(size=1); c = bpy.context.object; t = math.radians(-48); c.scale = (20, 60, 3.4); c.rotation_euler = (0, math.radians(-50), t); c.location = (11.5 * math.cos(t), 11.5 * math.sin(t), 65.5); cut(o, [c])
    return squat([o, sphere('bead', 4.5, (0, 0, 76)), torus('ring', 15.7, 43.3, .85)], .9)
def queen():
    o = lathe('queen', [*foot(22.6, 12.8), P([12.8, 25], [11.2, 36], [11.6, 47.4]), disc(16.4, 47.6, 3.6, 1.1), L([12, 51.4]), disc(12.2, 51.6, 2.6, .8), P([11.4, 54.6], [12.6, 60], [17, 69], [19, 73.4]), L([18.4, 74.8], [16, 74.6]), P([15.6, 73.4], [12.6, 72.6], [9.6, 75], [4, 78.6], [0, 79])])
    g = [gilt('coronet', [P([18.2, 72], [20.2, 73], [20.6, 75.6], [19.6, 77.6], [17.4, 77.4], [16.6, 74.6], [18.2, 72])]), sphere('bead', 4.4, (0, 0, 81.4)), torus('ring', 17.6, 49.4, .9)]
    for i in range(12): a = math.pi * 2 * i / 12; g.append(sphere('pt', 2.75, (20 * math.cos(a), 20 * math.sin(a), 77.6)))
    return squat([o, *g], .84)
def king():
    o = lathe('king', [*foot(23.4, 13.4), P([13.4, 25], [11.8, 37], [12.2, 50.4]), disc(17.2, 50.6, 3.8, 1.2), L([12.8, 54.6]), disc(13, 54.8, 2.8, .8), P([12, 58], [13.4, 64], [17.4, 73], [18.6, 76.6]), L([18.6, 79.6]), P([18.4, 80], [16.4, 82.4], [9.4, 84], [0, 84.4])])
    w, W, K = 2.1, 4.3, 7.4; cz = 91.4; pts = [(x * c - y * s, x * s + y * c) for c, s in ((1, 0), (0, 1), (-1, 0), (0, -1)) for x, y in ((w, w), (W, K), (-W, K))]
    n = len(pts); d = 2.5; v = [(x, -d, cz + y) for x, y in pts] + [(x, d, cz + y) for x, y in pts]; x = mesh('gilt_cross', v, [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]); b = x.modifiers.new('b', 'BEVEL'); b.width = .7; b.segments = 3; shade(x, 40)
    x.rotation_euler.x = math.radians(-24); x.location = (0, math.sin(math.radians(-24)) * cz, cz * (1 - math.cos(math.radians(24))) - 1.2)  # leaned back a little, so the cross reads from above
    return squat([o, x, gilt('band', [P([18.4, 75.6], [19.9, 76.6], [20, 79.4], [18.5, 80.4], [18.4, 75.6])]), torus('ring', 18.5, 52.5, .95)], .84)
def knight():
    k = knight_head(); m = k.data; co = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', co); co = co.reshape(-1, 3); crest = smooth([(-2.4, 60.4), (2.2, 60.2), (7.2, 57.4), (11.4, 52), (13.6, 44.6), (14, 36), (13.2, 27), (12.8, 21)], 12)
    d, u = path_dist(co[:, [0, 2]], crest); mane = (d < 5.0 + 1.1 * np.sin(u / 5 * 2 * math.pi)) & (co[:, 2] > 20.5) & (co[:, 0] > -2.6); idx = np.zeros(len(m.polygons), 'i4')
    for i, p in enumerate(m.polygons): idx[i] = int(all(mane[j] for j in p.vertices))
    keep = co[:, 2] > 14.6; sc = np.array([1.3, 1.5, 1.12]); co = np.where(keep[:, None], (co - [0, 0, 14.6]) * sc + [1.5, 0, 20], [0, 0, 15]); m.vertices.foreach_set('co', co.ravel()); m.update()
    while len(m.materials) < 2: m.materials.append(None)
    m.polygons.foreach_set('material_index', idx); k.name = 'mixed_knight'; k.rotation_euler = (math.radians(-9), 0, math.radians(20))
    return [lathe('base', [*foot(23.6, 17.5)[:3], P([22.6, 8.8], [22.2, 11.4], [20, 15.6], [18.6, 19]), L([18, 20.4], [0, 20.6])]), k, torus('ring', 19.4, 18.6, .9)]
SET = dict(k=king, q=queen, r=rook, b=bishop, n=knight, p=pawn)
if __name__ == '__main__':
    reset()
    for k, f in SET.items():
        c = bpy.data.collections.new(k); bpy.context.scene.collection.children.link(c)
        for o in f():
            for q in list(o.users_collection): q.objects.unlink(o)
            c.objects.link(o)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('out/heirloom.blend'))
