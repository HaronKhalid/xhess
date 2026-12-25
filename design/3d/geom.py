"""2D outline helpers shared by the models."""
import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline

def smooth(pts, n=14):
    """Rounded curve through (r, z) points, parameterised by length."""
    p = np.array(pts, float)
    if len(p) < 3: return p
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T) ** .6)]
    u = np.linspace(0, t[-1], n * (len(p) - 1) + 1)
    return np.c_[PchipInterpolator(t, p[:, 0])(u), PchipInterpolator(t, p[:, 1])(u)] if len(p) < 4 else CubicSpline(t, p)(u)
def poly(pts, corners, n=16):
    """Closed outline: smooth between corner points."""
    k = [i for i in range(len(pts)) if i in corners]; out = []
    for a, b in zip(k, k[1:] + [k[0] + len(pts)]): out.append(smooth([pts[i % len(pts)] for i in range(a, b + 1)], n)[:-1])
    return np.vstack(out)
def seg_dist(P, a, b):
    ab = b - a; t = np.clip(((P - a) @ ab) / max(ab @ ab, 1e-9), 0, 1); return np.hypot(*(P - a - t[:, None] * ab).T), t
def path_dist(P, pts):
    best = np.full(len(P), 1e9); u = np.zeros(len(P)); tot = 0
    for a, b in zip(pts, pts[1:]):
        d, t = seg_dist(P, a, b); L = np.hypot(*(b - a)); m = d < best; best[m] = d[m]; u[m] = tot + t[m] * L; tot += L
    return best, u
def inside(P, poly):
    x, y = P.T; c = np.zeros(len(P), bool); q = np.roll(poly, -1, 0)
    for (x1, y1), (x2, y2) in zip(poly, q):
        if y1 != y2: c ^= ((y1 > y) != (y2 > y)) & (x < (x2 - x1) * (y - y1) / (y2 - y1) + x1)
    return c
