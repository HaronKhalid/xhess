"""A small sculpting kit: pieces are built from signed-distance shapes on a grid, each with a named paint, then turned into a mesh.
Units are millimetres. The viewer stands at -y, z is up, x is to the right."""
import math, numpy as np
from scipy.ndimage import map_coordinates
from skimage.measure import marching_cubes
from geom import path_dist, inside

V = lambda *a: np.array(a, float)
def rot(x=0, y=0, z=0):
    """Rotation in degrees, applied x then y then z. Columns are the local axes."""
    x, y, z = (math.radians(a) for a in (x, y, z)); c, s = math.cos, math.sin
    X = np.array([[1, 0, 0], [0, c(x), -s(x)], [0, s(x), c(x)]]); Y = np.array([[c(y), 0, s(y)], [0, 1, 0], [-s(y), 0, c(y)]]); Z = np.array([[c(z), -s(z), 0], [s(z), c(z), 0], [0, 0, 1]])
    return Z @ Y @ X
def local(p, c, R):
    q = [p[i] - c[i] for i in range(3)]
    return q if R is None else [q[0] * R[0, j] + q[1] * R[1, j] + q[2] * R[2, j] for j in range(3)]
class Shape:
    """A distance function and the box it lives in."""
    def __init__(s, f, lo, hi): s.f, s.lo, s.hi = f, np.array(lo, float), np.array(hi, float)
    def warp(s, g, pad=1.0): f = s.f; return Shape(lambda p: f(p) + g(*p), s.lo - pad, s.hi + pad)
    def keep(s, g): f = s.f; return Shape(lambda p: np.maximum(f(p), g(*p)), s.lo, s.hi)
def cap(a, b, r1, r2=None):
    """Rod with round ends that can taper."""
    a, b = V(*a), V(*b); r2 = r1 if r2 is None else r2; ab = b - a; L = ab @ ab + 1e-9
    def f(p):
        q = [p[i] - a[i] for i in range(3)]; t = np.clip((q[0] * ab[0] + q[1] * ab[1] + q[2] * ab[2]) / L, 0, 1)
        return np.sqrt(sum((q[i] - t * ab[i]) ** 2 for i in range(3))) - (r1 + (r2 - r1) * t)
    r = max(r1, r2); return Shape(f, np.minimum(a, b) - r, np.maximum(a, b) + r)
def path(pts, rs):
    rs = [rs] * len(pts) if np.isscalar(rs) else rs; c = [cap(a, b, r, q) for a, b, r, q in zip(pts, pts[1:], rs, rs[1:])]
    return Shape(lambda p: np.minimum.reduce([s.f(p) for s in c]), np.min([s.lo for s in c], 0), np.max([s.hi for s in c], 0))
def ell(c, r, R=None):
    r = V(*r) if not np.isscalar(r) else V(r, r, r); m = r.max()
    def f(p):
        q = local(p, c, R); k0 = np.sqrt(sum((q[i] / r[i]) ** 2 for i in range(3))); k1 = np.sqrt(sum((q[i] / r[i] ** 2) ** 2 for i in range(3)))
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    return Shape(f, V(*c) - (r if R is None else m), V(*c) + (r if R is None else m))
def box(c, h, rd=.5, R=None):
    m = np.array(h) if R is None else np.full(3, np.linalg.norm(h))
    def f(p):
        q = [np.abs(v) - (h[i] - rd) for i, v in enumerate(local(p, c, R))]
        return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - rd
    return Shape(f, V(*c) - m, V(*c) + m)
def ring(c, R0, r, R=None, sy=1.0):
    def f(p): x, y, z = local(p, c, R); return np.hypot(np.hypot(x, y / sy) - R0, z) - r
    m = R0 + r; return Shape(f, V(*c) - (m, m, r) if R is None else V(*c) - m, V(*c) + (m, m, r) if R is None else V(*c) + m)
def turn(pts, c=(0, 0, 0), sy=1.0, R=None, fold=None):
    """Turned shape from (r, z) points, bottom to top. fold(angle, z) scales the radius, for cloth and for many-sided plinths."""
    q = np.array(pts, float); lo, hi = q.min(0), q.max(0); h = .15; poly = np.vstack([q, [[0, q[-1, 1]], [0, q[0, 1]]]])
    rs = np.arange(0, hi[0] + 4, h); zs = np.arange(lo[1] - 3, hi[1] + 3, h); G = np.stack(np.meshgrid(rs, zs, indexing='ij'), -1).reshape(-1, 2)
    d = path_dist(G, np.vstack([[[0, q[0, 1]]], q, [[0, q[-1, 1]]]]))[0]; T = np.where(inside(G, poly), -d, d).reshape(len(rs), len(zs))
    def f(p):
        x, y, z = local(p, c, R); y = y / sy; r = np.hypot(x, y)
        if fold: r = r / fold(np.arctan2(y, x), z)
        r, z = np.broadcast_arrays(r, z); return map_coordinates(T, [r / h, (z - zs[0]) / h], order=1, mode='nearest') * min(1, sy)
    m = hi[0] * 1.12; M = np.array([m, m * max(sy, .01), 0]); a, b = V(*c) - M + (0, 0, lo[1]), V(*c) + M + (0, 0, hi[1])
    if R is not None: k = np.hypot(m, max(abs(lo[1]), abs(hi[1]))); a, b = V(*c) - k, V(*c) + k
    return Shape(f, a, b)
def plate(pts, c, t, R=None, bulge=0.0, rd=.3):
    """Flat cut-out in the local x-z plane, t thick each way, that can curve like a shield."""
    q = np.array(pts, float); lo, hi = q.min(0) - 2, q.max(0) + 2; h = .15; xs, zs = np.arange(lo[0], hi[0], h), np.arange(lo[1], hi[1], h)
    G = np.stack(np.meshgrid(xs, zs, indexing='ij'), -1).reshape(-1, 2); d = path_dist(G, np.vstack([q, q[:1]]))[0]; T = np.where(inside(G, q), -d, d).reshape(len(xs), len(zs))
    def f(p):
        x, y, z = np.broadcast_arrays(*local(p, c, R)); a = map_coordinates(T, [(x - xs[0]) / h, (z - zs[0]) / h], order=1, mode='nearest') + rd; b = np.abs(y - bulge * x * x) - t + rd
        return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - rd
    m = np.linalg.norm(np.abs(q).max(0)) + t + abs(bulge) * np.abs(q[:, 0]).max() ** 2; return Shape(f, V(*c) - m, V(*c) + m)
def ngon(n, turn0=0.0):
    a = 2 * math.pi / n; return lambda th, z: math.cos(a / 2) / np.cos((th + turn0) % a - a / 2)
def cloth(n, amp, z0, z1, phase=0.0, skew=.02):
    """Folds that are deep at the hem and gone at the waist."""
    return lambda th, z: 1 + amp * np.clip((z1 - z) / (z1 - z0), 0, 1) ** .8 * (np.sin(n * th + phase + skew * z * n) + .35 * np.sin((2 * n + 1) * th + 1.3))

class Sculpt:
    def __init__(s, w=25, top=78, h=.33):
        s.h = h; s.ax = [np.arange(-w, w + h, h, np.float32), np.arange(-w, w + h, h, np.float32), np.arange(-1.5, top, h, np.float32)]
        s.D = np.full([len(a) for a in s.ax], 9, np.float32); s.M = np.zeros(s.D.shape, np.uint8); s.names = []
    def paint_id(s, m):
        if m not in s.names: s.names.append(m)
        return s.names.index(m)
    def part(s, sh, pad):
        i = [slice(max(0, int((sh.lo[k] - pad - a[0]) / s.h)), max(0, int((sh.hi[k] + pad - a[0]) / s.h) + 2)) for k, a in enumerate(s.ax)]
        return tuple(i), [a[i[k]].reshape([-1 if j == k else 1 for j in range(3)]) for k, a in enumerate(s.ax)]
    def add(s, sh, m, k=0.0):
        i, p = s.part(sh, 1 + k); D = s.D[i]
        if not D.size: return s
        d = np.broadcast_to(sh.f(p), D.shape); near = d < D; s.M[i][near] = s.paint_id(m)
        if k: h = np.clip(.5 + .5 * (D - d) / k, 0, 1); D[...] = D * (1 - h) + d * h - k * h * (1 - h)
        else: np.minimum(D, d, out=D)
        return s
    def cut(s, sh, m=None, k=0.0):
        i, p = s.part(sh, 1 + k); D = s.D[i]; d = -np.broadcast_to(sh.f(p), D.shape)
        if m: s.M[i][d > D - .4] = s.paint_id(m)
        if k: h = np.clip(.5 - .5 * (D - d) / k, 0, 1); D[...] = D * (1 - h) + d * h + k * h * (1 - h)
        else: np.maximum(D, d, out=D)
        return s
    def both(s, mk, m, k=0.0):
        """Same shape on the left and the right: mk(+1) and mk(-1)."""
        return s.add(mk(1), m, k).add(mk(-1), m, k)
    def paint(s, sh, m):
        i, p = s.part(sh, .5); s.M[i][np.broadcast_to(sh.f(p), s.D[i].shape) < 0] = s.paint_id(m); return s
    def mesh(s):
        s.D[:, :, 0:1] = np.maximum(s.D[:, :, 0:1], 1); v, f, _, _ = marching_cubes(np.pad(s.D, 1, constant_values=3), 0); v -= 1
        i = np.clip(np.round(v).astype(int), 0, np.array(s.D.shape) - 1); return v * s.h + [a[0] for a in s.ax], f[:, ::-1], s.M[tuple(i.T)], s.names
