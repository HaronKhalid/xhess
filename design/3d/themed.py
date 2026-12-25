"""The themed sets. Every function returns a Sculpt. Paint names are given colours in PAINTS, once per side."""
from sculpt import *; from geom import smooth
sm = lambda *p, n=10: smooth(list(p), n)
H = .33
# ---------- shared parts ----------
def plinth_oct(s, R=19):
    """Eight-sided foot with a row of small columns, for the wizard set."""
    o = ngon(8, math.pi / 8); s.add(turn([(R, 0), (R, 3.6), (R * .95, 4.2)], fold=o), 'metal'); s.add(turn([(R * .7, 4), (R * .7, 9)]), 'dark')
    for i in range(12): a = i * math.pi / 6 + .26; s.add(cap((R * .78 * math.cos(a), R * .78 * math.sin(a), 4), (R * .78 * math.cos(a), R * .78 * math.sin(a), 8.6), 1.75), 'trim')
    return s.add(turn([(R * .9, 8), (R * .95, 8.6), (R * .95, 10.2), (R * .88, 10.8)], fold=o), 'metal')
def plinth_round(s, R=18.5):
    s.add(turn(np.vstack([sm((R, 0), (R * 1.02, 1.5), (R, 3.2)), sm((R * .9, 3.6), (R * .84, 5), (R * .9, 6.6)), sm((R * .95, 7), (R * .97, 8.2), (R * .92, 9.4))])), 'base'); return s.add(ring((0, 0, 3.5), R * .92, .7), 'gold')
def man(s, zb, zs, hem, waist, chest, robe, sy=.74, folds=.07, n=9, zw=None):
    """Body under cloth: from the hem at zb to the shoulders at zs."""
    zw = zw or zb + (zs - zb) * .55
    return s.add(turn(np.vstack([[(hem * .96, zb)], sm((hem, zb + 1), (hem * .86, zb + (zw - zb) * .45), (waist, zw), (chest, zs - 5), (chest * .82, zs - 1.4), (4, zs + .6))]), sy=sy, fold=cloth(n, folds, zb, zw)), robe)
def coat(s, zb, zs, hem, waist, chest, paint, gap=5.0, trim=None, sy=.8, folds=.06, n=11, back=False):
    """An open coat or a cape over the body. gap is the half width of the opening at the front."""
    zw = zb + (zs - zb) * .55; pr = np.vstack([[(hem * .96, zb)], sm((hem, zb + 1), (hem * .87, zb + (zw - zb) * .5), (waist, zw), (chest, zs - 5), (chest * .84, zs - .6), (3.5, zs + 1.6))])
    op = lambda g: (lambda x, y, z: np.minimum(g * (.55 + .45 * np.clip((zs - z) / (zs - zb), 0, 1)) - np.abs(x), (2.5 if back else 0) - y))
    if trim: s.add(turn(pr * (1.012, 1), sy=sy, fold=cloth(n, folds, zb, zw)).keep(op(gap - 1.5)), trim)
    return s.add(turn(pr * (1.035, 1), sy=sy, fold=cloth(n, folds, zb, zw)).keep(op(gap)), paint)
def arm(s, side, sh, el, ha, sleeve, hand, r=3.6, cuff=None):
    m = lambda p: (p[0] * side, p[1], p[2]); s.add(cap(m(sh), m(el), r * 1.1, r * .95), sleeve, 1.2); s.add(cap(m(el), m(ha), r * .95, r * .72), sleeve, .8)
    if cuff: d = V(*m(ha)) - V(*m(el)); d /= np.linalg.norm(d); s.add(cap(V(*m(ha)) - d * 2.4, V(*m(ha)) - d * 1.2, r * .86), cuff)
    return s.add(ell(m(ha), 2.9), hand)
def face(s, z, y=-1.2, r=5.2, skin='skin', beard=None, long=5.0):
    s.add(ell((0, y, z), (r * .88, r * .95, r * 1.1)), skin); s.add(ell((0, y - r * .98, z - .3), (.95, 1.3, 1.6)), skin, .6)
    s.both(lambda i: ell((i * 2, y - r * .82, z + 1.2), (.85, .7, .65)), 'dark'); s.both(lambda i: cap((i * 1.1, y - r * .95, z + 2.6), (i * 3.3, y - r * .72, z + 2.7), .5), beard or 'dark')
    if beard: s.add(ell((0, y - 1.8, z - long * .75), (r * .74, r * .62, long * .95)), beard, .5); s.both(lambda i: cap((i * .6, y - r * 1.02, z - 1.9), (i * 3, y - r * .8, z - 2.8), .75), beard)
    return s
def sword(s, x, y, z0, z1, w=1.9, blade='trim', hilt='metal', guard=6.2):
    s.add(plate([(-w * .55, z0 + 2), (0, z0), (w * .55, z0 + 2), (w, z1), (-w, z1)], (x, y, 0), .75), blade); s.add(cap((x - guard, y, z1 + .4), (x + guard, y, z1 + .4), 1.15), hilt)
    s.add(cap((x, y, z1), (x, y, z1 + 7), 1.05), hilt); return s.add(ell((x, y, z1 + 8.4), 1.9), hilt)
def crescent(s, c, r, m='gold', t=.8):
    f = lambda p: np.maximum(np.hypot(np.hypot(p[0] - c[0], p[2] - c[2]) - 0, 0) - r, (r * .82) - np.hypot(p[0] - c[0] - r * .42, p[2] - c[2] - r * .3)); g = lambda p: np.maximum(f(p), np.abs(p[1] - c[1]) - t)
    return s.add(Shape(g, V(*c) - (r, t, r), V(*c) + (r, t, r)), m)
def brick(z0, dz, n, r, depth=.45, w=.55):
    """Grooves for courses of stone around a tower."""
    def g(x, y, z):
        q = (z - z0) / dz; row = np.floor(q); a = np.arctan2(y, x) / (2 * math.pi) * n + .5 * (row % 2); u = np.abs((a % 1) - .5); return depth * np.maximum(np.exp(-(((q % 1) - .5) * dz / w) ** 2 * 1.0 * (1)), np.exp(-(((.5 - u) * 2 * math.pi * r / n) / w) ** 2) * 1.0)
    return g
def mail(x, y, z): return .22 * np.sin(x * 3.1) * np.sin(z * 3.1) * np.cos(y * 3.1)

def horse(s, z=9.0, coat_='horse', mane='mane', gear='gear', trim='trim', hoof='dark', k=1.0):
    """A rearing horse that faces left, dressed for battle."""
    P = lambda x, y, h: (x * k, y * k, z + h * k)
    # hind quarters and belly
    s.add(ell(P(6.5, 0, 17), (8.2 * k, 7 * k, 9 * k), rot(0, 32)), coat_); s.add(cap(P(5, 0, 19), P(-3.5, 0, 30), 7 * k, 7.4 * k), coat_, 4); s.add(ell(P(-4.6, 0, 31), (6.6 * k, 6.7 * k, 8 * k), rot(0, 20)), coat_, 3)
    for i in (1, -1):
        s.add(path([P(7, 4.2 * i, 16), P(1.5, 5 * i, 9.5), P(8.4, 5 * i, 4.4), P(6.4, 5 * i, .8)], [5.4 * k, 3.5 * k, 2.1 * k, 2.3 * k]), coat_, 1.5); s.add(turn([(3 * k, 0), (2.4 * k, 2.8 * k)], P(5.8, 5 * i, 0)), hoof)
        a = P(-6, 3.8 * i, 30); b = P(-14.5 - i, 4.4 * i, 32.5 - 2.4 * i); c = P(-15.5 - i, 4.6 * i, 24.5 - 2 * i); s.add(path([a, b, c], [4 * k, 2.5 * k, 1.9 * k]), coat_, 1.5); s.add(cap(c, V(*c) + (.8, 0, -1.8), 2.4 * k, 2.6 * k), hoof)
    # neck and head
    s.add(path([P(-3, 0, 33), P(-4, 0, 42), P(-6.5, 0, 49.5)], [6.6 * k, 5 * k, 4.2 * k]), coat_, 3); s.add(path([P(-6.5, 0, 50), P(-12, 0, 47.4), P(-17, 0, 43.4)], [4.7 * k, 3.7 * k, 2.7 * k]), coat_, 1.6)
    s.add(ell(P(-8, 0, 47), (3.9 * k, 4.2 * k, 4.2 * k)), coat_, 1.5); s.both(lambda i: cap(P(-4.8, 2.3 * i, 53), P(-4.4, 2.8 * i, 58), 1.7 * k, .5 * k), coat_, .6); s.both(lambda i: ell(P(-11, 3.5 * i, 49.3), (1.25, .9, 1.1)), 'dark'); s.both(lambda i: ell(P(-18.6, 1.6 * i, 43.4), (.9, .9, .7)), 'dark')
    s.cut(cap(P(-20.5, -5, 41.7), P(-15.5, -5, 43.4), .55), 'dark'); s.cut(box(P(-18, 0, 41.8), (3.2, 5, .35), .2, rot(0, -22)), 'dark')
    # mane in locks, tail
    for i in range(8):
        t = i / 7; x = -2.6 + 5.8 * t - 1.4 * t * t; h = 54.5 - 23 * t; s.add(path([P(x - 1.8, -.5, h + .8), P(x + 2.7, -1, h - .6), P(x + 3.8, -1.6, h - 4.4)], [2.4 * k, 2 * k, .7 * k]), mane)
    s.add(path([P(12.5, 0, 20), P(16.8, 0, 19), P(17.6, 0, 11), P(15.4, 0, 3)], [2 * k, 2.9 * k, 3 * k, .8 * k]).warp(lambda x, y, z: .3 * np.sin(x * 2.6 + z * .5)), mane)
    # barding: chest cloth, saddle, bridle, face plate
    s.add(ell(P(-5.2, 0, 31.5), (7.6 * k, 7.9 * k, 7.6 * k), rot(0, 20)).keep(lambda x, y, zz: np.maximum(x * .55 + (zz - z) * .83 / k - 31, 18.5 - (zz - z) / k + x * .4)), gear); s.add(ell(P(2.2, 0, 24.5), (6 * k, 8.3 * k, 6.6 * k), rot(0, 42)).keep(lambda x, y, zz: 17 - (zz - z) / k), gear)
    s.add(ring(P(-3, 0, 37.5), 6.3 * k, 1.1, rot(0, -8)), trim); s.both(lambda i: ell(P(2, 8.1 * i, 24.5), 2.4 * k), trim); s.add(path([P(-7.4, -4.6, 51.5), P(-10.4, -4.5, 45), P(-7.2, -4.4, 43.4)], .7), trim); s.add(path([P(-14.4, -3.6, 48), P(-15, -3.8, 44), P(-15.2, -3.2, 41.6)], .7), trim); s.add(path([P(-15, -3.9, 44), P(-9, -4.9, 45.6)], .6), trim)
    s.add(path([P(-8.5, 0, 54), P(-12.5, 0, 51), P(-16.6, 0, 46.4)], [1.9, 2.1, 1.2]), trim); return s

# ---------- wizard: animated-armour figures in old gold and black iron ----------
def w_foot(top=78): return plinth_oct(Sculpt(top=top))
def crown(s, z, r, m, n=7, h=4.2, sy=1.0):
    s.add(ring((0, 0, z), r, 1.1, sy=sy), m)
    for i in range(n): a = 2 * math.pi * (i + .5) / n - math.pi / 2; s.add(cap((r * math.cos(a), r * sy * math.sin(a), z), (r * 1.13 * math.cos(a), r * sy * 1.13 * math.sin(a), z + h), 1.35, .55), m); s.add(ell((r * 1.14 * math.cos(a), r * sy * 1.14 * math.sin(a), z + h), 1), m)
    return s
def helm(s, z, r=6.1, m='metal', visor='trim'):
    s.add(turn(np.vstack([[(r * .82, z - 6.5)], sm((r * .9, z - 6), (r, z), (r * .86, z + 4), (r * .5, z + 6.6), (0.1, z + 7.4))]), sy=1.06), m); s.add(ell((0, -2.2, z - .8), (r * .86, r * .9, 4.9)).keep(lambda x, y, zz: y + 1.5), visor)
    s.cut(box((0, -r * 1.25, z + 1.4), (4.4, 2.6, .8), .3), 'dark'); s.add(plate([(-.7, -5), (.7, -5), (.7, 6.8), (-.7, 6.8)], (0, -r * 1.12, z), .7), m)
    for i in (-1, 1):
        for j in range(3): s.cut(box((i * 2.2, -r * 1.16, z - 1.3 - j * 1.4), (1.3, 1.6, .33), .2), 'dark')
    return s
def plates(s, zs, w=11.0):
    """Breastplate, belt, shoulder guards and a skirt of steel strips."""
    s.add(ell((0, -.8, zs - 8), (w * .86, 7.6, 9.6)), 'metal', .8); s.add(plate([(-1.1, -7), (0, -8.4), (1.1, -7), (1.1, 6), (-1.1, 6)], (0, -8.3, zs - 7.5), .8), 'trim'); s.add(plate([(-5.2, -1.1), (5.2, -1.1), (5.2, 1.1), (-5.2, 1.1)], (0, -8.0, zs - 5), .9, bulge=.045), 'trim')
    for j in range(3): s.both(lambda i: ell((i * (w * 1.02 + j * .5), 0, zs - 2 - j * 2.3), (4.7 - j * .25, 5.4, 3.1), rot(0, i * 28)), 'metal' if j != 1 else 'trim')
    return s
def w_king():
    s = w_foot(); s.both(lambda i: cap((i * 5, -1, 10), (i * 4.6, 0, 31), 3.7, 4.8), 'metal', 1); s.both(lambda i: ell((i * 5.4, -4, 11.4), (3.2, 5.6, 2.3)), 'trim'); s.both(lambda i: ell((i * 5, -4, 22), 3.3), 'trim')
    man(s, 24, 52, 11.5, 8.6, 10.4, 'mail', zw=36, folds=.05); coat(s, 11, 53, 15.5, 11.5, 12.6, 'cape', gap=9.5, trim='metal', back=True); plates(s, 52.5); s.add(ring((0, 0, 36), 9.2, 1.4, sy=.8), 'trim'); helm(s, 59.5); crown(s, 64, 7, 'gold', 6, 4); s.add(turn(sm((6, 65), (5.4, 68), (2, 69.6), (.2, 70), n=5)), 'metal'); s.add(plate([(-1, 0), (1, 0), (.9, 2.6), (2.9, 2.4), (2.9, 4.6), (.9, 4.4), (1.1, 6.8), (-1.1, 6.8), (-.9, 4.4), (-2.9, 4.6), (-2.9, 2.4), (-.9, 2.6)], (0, 0, 69.4), 1), 'gold')
    sword(s, 0, -13.5, 9.8, 36, 2.6, guard=7.6); return arm(arm(s, 1, (12, -1, 48), (12.6, -7.5, 41), (2.2, -13.4, 42.4), 'metal', 'trim', 3.4), -1, (12, -1, 48), (12.6, -7.5, 41), (2.2, -13.4, 40), 'metal', 'trim', 3.4)
def w_queen():
    s = w_foot(); man(s, 10.5, 50, 14.6, 7.2, 9, 'mail', folds=.1, n=8, zw=35); coat(s, 11, 51.5, 16.4, 9.8, 11, 'trim', gap=9, trim='gold', back=True); s.add(ell((0, -1, 43), (8.2, 6.8, 7.4)), 'metal', .8); s.add(ring((0, -.4, 35), 7.6, 1.3, sy=.78), 'gold')
    s.add(plate([(-2.3, 0), (2.3, 0), (3.4, -23), (-3.4, -23)], (0, -10.2, 34.5), .8, rot(-10)), 'trim'); s.both(lambda i: ell((i * 10, 0, 48), (4.2, 4.8, 3.4), rot(0, i * 28)), 'metal'); s.add(turn([(4, 48), (7.4, 54), (6.8, 54.6), (3, 50)], sy=1), 'gold')
    s.add(turn(sm((6.6, 47), (7.6, 54), (6.6, 61), (3, 65.2)), (0, 1.6, 0)), 'trim'); helm(s, 58.4, 5.5); crown(s, 62.4, 5.9, 'trim', 5, 4.2); s.add(ell((0, 0, 68.4), 2), 'gold')
    arm(s, 1, (10.6, -1, 46), (12.8, -5.5, 38.5), (8.4, -11.2, 40), 'metal', 'trim', 3.1); arm(s, -1, (10.6, -1, 46), (12.6, -6, 38.5), (2.2, -11, 38), 'metal', 'trim', 3.1)
    s.add(cap((8.6, -12, 20), (8.6, -11.4, 54), 1.15), 'gold'); return s.add(ell((8.6, -11.4, 55.4), 3).warp(lambda x, y, z: .3 * np.sin(np.arctan2(y + 11.4, x - 8.6) * 7)), 'trim')
def w_bishop():
    s = w_foot(); man(s, 10.5, 46, 13.4, 9, 9.6, 'cape', folds=.09); coat(s, 11, 47.5, 15, 11, 11.6, 'metal', gap=6.4, trim='trim'); s.add(plate([(-2.6, 0), (2.6, 0), (3, -30), (-3, -30)], (0, -9.4, 44), .8, rot(-7)), 'trim')
    for j in range(4): z = 38 - j * 7; s.add(plate([(-.8, -2.4), (.8, -2.4), (.8, 2.4), (-.8, 2.4)], (0, -10.8 - j * .75, z), .6), 'gold'); s.add(plate([(-2, -.7), (2, -.7), (2, .7), (-2, .7)], (0, -10.8 - j * .75, z + .5), .6), 'gold')
    s.add(ell((0, -1, 51.6), (5.5, 6, 6)), 'metal'); s.cut(box((0, -7.4, 52.6), (3.9, 2.4, .8), .3), 'dark'); s.cut(box((0, -7.4, 49.6), (.7, 2.4, 3.2), .3), 'dark')
    s.add(turn(np.vstack([[(6.3, 54.6)], sm((6.9, 56), (7.2, 60), (5, 66.6), (.4, 72))]), sy=.82), 'metal'); s.cut(plate([(-1.3, 73), (1.3, 73), (0, 64)], (0, 0, 0), 9), 'dark'); s.add(plate([(-1, 57), (1, 57), (1, 65.6), (-1, 65.6)], (0, -5.6, 0), .9, rot(0)), 'gold'); s.add(plate([(-3.2, 60), (3.2, 60), (3.2, 62), (-3.2, 62)], (0, -5.7, 0), .8, bulge=.05), 'gold'); s.add(ring((0, 0, 55.6), 6.8, 1.1, sy=.84), 'gold')
    arm(s, -1, (11, -1, 43), (12.4, -6, 36), (13, -11, 41), 'metal', 'trim', 3.3); arm(s, 1, (11, -1, 43), (12, -6.5, 35), (3, -12, 36.5), 'metal', 'trim', 3.3)
    s.add(cap((-13.4, -11.6, 11), (-13.4, -11.6, 58), 1.2), 'gold'); return s.add(path([(-13.4 + 0 + 4.2 * math.cos(a) - 0, -11.6, 61.5 + 4.6 * math.sin(a)) for a in np.linspace(math.pi * 1.35, -math.pi * .75, 16)], np.linspace(1.35, .9, 16)), 'gold')
def w_rook():
    s = w_foot(); r = 12.4; s.add(turn(np.vstack([sm((r * 1.12, 10), (r * 1.08, 12), (r, 15), n=6), [(r * .95, 46)]])).warp(brick(10, 5.2, 14, r)), 'metal'); s.add(turn(sm((r * .95, 44), (r * 1.18, 47), (r * 1.3, 50), n=6)), 'trim'); s.add(turn([(r * 1.32, 50), (r * 1.32, 60.5), (r * 1.02, 60.5), (r * 1.02, 55), (.1, 55)]).warp(brick(50, 5.2, 18, r * 1.3, .3)), 'metal')
    for i in range(4): s.cut(box((0, 0, 60), (2.5, 24, 3.8), .3, rot(0, 0, 45 * i + 22.5)), None)
    s.add(ring((0, 0, 50.2), r * 1.32, .9), 'trim'); sh = np.array([(-9.6, 12), (-5, 13.4), (0, 14), (5, 13.4), (9.6, 12), (9.6, 0), (7.2, -8), (0, -15.5), (-7.2, -8), (-9.6, 0)]); R = rot(-4)
    s.add(plate(sh, (0, -16.6, 32), 1.3, R, .03), 'gold'); s.add(plate(sh * .84, (0, -17.5, 32), 1.2, R, .03), 'trim'); s.add(plate(np.array([(-1.7, -12), (1.7, -12), (1.7, 2), (7.6, 2), (7.6, 5.4), (1.7, 5.4), (1.7, 11), (-1.7, 11), (-1.7, 5.4), (-7.6, 5.4), (-7.6, 2), (-1.7, 2)]), (0, -18.4, 32), 1.2, R, .03), 'gold'); return s.add(ell((0, -20, 35.6), 2.3), 'gold')
def w_knight(): return horse(w_foot(), 10.5, 'metal', 'gold', 'trim', 'gold', k=1.03)
def w_pawn():
    """A foot soldier on one knee under a broad iron hat."""
    s = w_foot(60); s.add(ell((0, 2.4, 21), (10.4, 9.6, 11.6), rot(14)).warp(mail), 'mail'); coat(s, 11, 33, 13.4, 10.6, 9.4, 'cape', gap=11, back=True); s.add(cap((5.6, 0, 16), (7, -9, 22), 4.2, 3.9), 'metal', 1); s.add(cap((7, -9.4, 21), (6.8, -9.6, 12), 3.5, 2.8), 'metal', .8); s.add(ell((7, -11, 22), 3.5), 'trim'); s.add(ell((6.8, -12, 11.8), (3, 4.8, 2.1)), 'trim')
    s.add(cap((-6, 0, 15), (-7.4, -10, 13), 4, 3.6), 'metal', 1); s.both(lambda i: ell((i * 9.4, -1, 29.4), (4.4, 5, 4), rot(0, i * 28)), 'metal'); arm(s, 1, (9.6, -1.6, 28), (11.4, -8, 23.6), (2, -13, 25), 'trim', 'metal', 3); arm(s, -1, (9.6, -1.6, 28), (11.4, -8, 22), (2.4, -13, 21), 'trim', 'metal', 3)
    s.add(cap((-1, -14.2, 11), (1, -14.4, 32), 1.4, 1.4), 'gold'); s.add(ell((0, -4.4, 36.4), (5.6, 5.8, 6.2)), 'trim')
    for i in range(-2, 3):
        for j in range(3): s.cut(ell((i * 1.75, -10 + abs(i) * .35, 37.4 - j * 1.9), .58), 'dark')
    return s.add(turn(np.vstack([sm((11.6, 38.8), (12.2, 39.8), (9.4, 41.6), (7.2, 43)), sm((6.9, 43.2), (6.4, 47.6), (3.6, 50.8), (.2, 51.8))]), (0, -3.4, 0)), 'metal').add(ring((0, -3.4, 43.2), 6.9, .75), 'gold')

# ---------- ottoman: painted court figures ----------
def o_foot(top=78): return plinth_round(Sculpt(top=top))
def turban(s, z, r, h, wrap='white', cap_='robe', plume=True, y=0.0):
    f = lambda x, yy, zz: .42 * np.sin((np.arctan2(yy - y, x) * 3 + (zz - z) * 1.5)); s.add(ell((0, y, z + h * .62), (r * .5, r * .5, h * .72)), cap_); s.add(ell((0, y, z), (r, r * .96, h * .62)).warp(f), wrap)
    if plume: s.add(ell((0, y - r * .98, z), (1.9, 1.2, 2.5)), 'gold'); s.add(ell((0, y - r * 1.1, z), (1, .9, 1.3)), 'gem'); s.add(path([(0, y - r * .9, z + 2), (.4, y - r * .85, z + h * .9), (1.8, y - r * .5, z + h * 1.38)], [.8, 1.7, .6]), 'gold')
    return s
def sash(s, z, r, m='gold', sy=.76): s.add(ring((0, 0, z), r, 1.9, sy=sy), m); return s.add(path([(2, -r * sy - 1.4, z), (3, -r * sy - 3, z - 7)], [1.7, 2]), m)
def o_king():
    s = o_foot(); man(s, 9, 49, 13.6, 8.6, 10, 'white', n=8, folds=.09); coat(s, 9, 50.4, 16.4, 11.8, 12.6, 'robe', gap=6.6, trim='gold'); sash(s, 31, 9.2); s.add(turn(sm((12.8, 44), (13.6, 47), (9, 51.6), (4.5, 52.6), n=6), sy=.84).keep(lambda x, y, z: np.minimum(2.6 - np.abs(x), -y)).warp(lambda x, y, z: .25 * np.sin(x * 2.3) * np.sin(z * 2.3)), 'fur')
    for i in range(4): s.add(ell((0, -8.4 - .25 * i, 45 - 3.6 * i), .95), 'gold')
    face(s, 55.4, beard='beard', long=6.4); turban(s, 63.6, 9.4, 10, 'white')
    arm(s, 1, (12, -1, 46), (13.6, -7, 38), (3, -13.4, 36.6), 'robe', 'skin', 3.8, 'gold'); arm(s, -1, (12, -1, 46), (13.8, -6, 37.6), (6, -12.4, 32), 'robe', 'skin', 3.8, 'gold')
    s.add(path([(2.6, -14.6, 40), (2.2, -15, 30), (4.4, -15.6, 20), (8.6, -15, 10.6)], [1.1, 1.6, 1.8, .8]), 'steel'); s.add(cap((-1.6, -14.4, 36), (6.2, -14.4, 35.2), 1.05), 'gold'); return s.add(ell((2.8, -14.2, 42), 1.8), 'gold')
def o_queen():
    s = o_foot(); man(s, 9, 47, 14.6, 6.8, 8.6, 'robe', n=9, folds=.09, zw=33); s.add(plate([(-3, 0), (3, 0), (5, -23), (-5, -23)], (0, -9.7, 32.5), .8, rot(-13)), 'white'); coat(s, 9.4, 48.6, 16.2, 9.4, 10.6, 'veil', gap=9.6, trim='gold', back=True); sash(s, 33, 7.2)
    face(s, 52.6, r=4.9); s.add(ell((0, 1.4, 53), (6.9, 6.2, 8)).keep(lambda x, y, z: -y - 2.6), 'veil'); s.add(turn(sm((6, 47), (8, 44.8), (9.6, 42), n=6), sy=.85), 'veil'); s.add(ring((0, -.6, 57), 6, 1.35, sy=1), 'gold')
    s.add(turn(np.vstack([sm((5.8, 56.6), (6.4, 61), (7, 65.4)), [(6, 66.4)], sm((5.6, 66.6), (3, 69.6), (.4, 71))]), (0, .4, 0)), 'robe'); s.add(ring((0, .4, 65.4), 6.9, 1.1), 'gold')
    for i in range(9): a = -math.pi / 2 + (i - 4) * .36; s.add(ell((6.6 * math.cos(a), -.2 + 6.6 * math.sin(a), 60.4), 1.15), 'gem' if i % 2 else 'gold')
    s.add(ell((0, .4, 71.6), 1.6), 'gold'); arm(s, 1, (10, -1, 44), (12.4, -6.5, 36), (2, -11.6, 37), 'robe', 'skin', 3.2, 'gold'); arm(s, -1, (10, -1, 44), (12.4, -6.5, 35.4), (2, -11.8, 35), 'robe', 'skin', 3.2, 'gold'); s.add(ell((0, -13.6, 38.6), (2.6, 2.4, 2.4)), 'gem'); return s
def o_bishop():
    s = o_foot(); man(s, 9, 44.5, 12.6, 9, 9.8, 'white', n=8, folds=.08); coat(s, 9, 46, 14.8, 11.4, 11.8, 'robe', gap=5, trim='gold'); sash(s, 29, 9.4); face(s, 50.6, beard='beard', long=5.6)
    s.add(turn(np.vstack([sm((6, 53.6), (6.2, 58), (7.4, 66), (7.8, 71)), sm((7.2, 72.6), (4, 73.8), (.2, 74))]), (0, .2, 0)).warp(lambda x, y, z: .25 * np.sin(np.arctan2(y, x) * 14)), 'white'); s.add(ring((0, .2, 55), 6.6, 1.8), 'robe'); s.add(ring((0, .2, 57.4), 6.4, .7), 'gold')
    arm(s, -1, (11, -1, 42), (12.6, -6, 34.6), (13, -11.4, 39), 'robe', 'skin', 3.5, 'gold'); arm(s, 1, (11, -1, 42), (12.2, -7, 33.6), (4, -12, 32), 'robe', 'skin', 3.5, 'gold'); s.add(box((3, -13.6, 34.6), (4.4, 1.6, 5.2), .6, rot(-8, 0, -6)), 'gem'); s.add(box((3, -15.2, 34.6), (2.4, .5, 3.1), .3, rot(-8, 0, -6)), 'gold')
    s.add(cap((-13.6, -12.4, 9.4), (-13.6, -12.4, 56), 1.15), 'gold'); s.add(ell((-13.6, -12.4, 55), 2), 'gold'); return crescent(s, (-13.6, -12.4, 61), 4.4)
def o_rook():
    s = o_foot(); r = 11.8; s.add(turn(np.vstack([sm((r * 1.16, 9), (r * 1.06, 12), (r, 16), n=6), [(r * .96, 38)]])).warp(brick(9, 4.6, 14, r)), 'base'); s.add(turn(np.vstack([sm((r * .96, 37), (r * 1.12, 39.6), (r * 1.34, 42.4), n=6), [(r * 1.34, 48.6), (r * 1.1, 48.6), (r * 1.1, 45), (.1, 45)]])), 'robe'); s.add(ring((0, 0, 42.6), r * 1.35, .85), 'gold')
    for i in range(5): s.cut(box((0, 0, 48.6), (1.9, 24, 2.6), .3, rot(0, 0, 36 * i)), None)
    s.add(turn([(8.4, 44), (8.4, 54)]), 'base'); s.add(ring((0, 0, 54), 8.7, 1.2), 'gold')
    for i in range(8): a = i * math.pi / 4 + math.pi / 8 * 0 - math.pi / 2; s.paint(box((8.4 * math.cos(a), 8.4 * math.sin(a), 50.4), (1.5, 1.5, 2.6), .3, rot(0, 0, math.degrees(a))), 'dark')
    s.add(turn(np.vstack([sm((8.4, 54), (9.2, 57), (7.4, 61.6), (3, 65.4), (.8, 67.6))])).warp(lambda x, y, z: .2 * np.cos(np.arctan2(y, x) * 12)), 'gold'); s.add(ell((0, 0, 68), 1.3), 'gold'); crescent(s, (0, 0, 72), 3.6)
    arch = np.array([(-3.4, 0), (3.4, 0), (3.4, 7), (2.4, 9.8), (0, 12.4), (-2.4, 9.8), (-3.4, 7)]); s.add(plate(arch * 1.35 + (0, -.4), (0, -r * 1.04, 10), 1.4), 'gold'); s.add(plate(arch, (0, -r * 1.12, 10), 1.5), 'robe'); s.add(plate(arch * .55, (0, -r * 1.02, 27.6), 1.2), 'dark'); return s
def o_knight(): return horse(o_foot(), 9.2, 'horse', 'mane', 'robe', 'gold', k=1.05)
def o_pawn():
    s = o_foot(64); man(s, 9, 32.6, 11.6, 8.8, 9, 'white', n=8, folds=.08); coat(s, 9, 34, 13.4, 10.8, 10.8, 'robe', gap=5.4, trim='gold'); sash(s, 22, 9); face(s, 38.4, r=4.9, beard='beard', long=3.6)
    s.add(turn(sm((5.6, 36), (6.6, 34), (7.4, 32), n=5), (0, .8, 0)).keep(lambda x, y, z: -y - 2), 'steel'); s.add(turn(np.vstack([[(6.5, 41)], sm((6.7, 42.6), (6.1, 46.4), (3.2, 51.4), (1, 55.4))]), (0, -.4, 0)).warp(lambda x, y, z: .2 * np.cos(np.arctan2(y, x) * 10)), 'gold'); s.add(ring((0, -.4, 41.8), 6.6, 1), 'steel'); s.add(ell((0, -.4, 56), 1.4), 'gold')
    arm(s, -1, (10, -1, 30), (11.6, -6, 24), (12, -10.4, 27.6), 'robe', 'skin', 3.2, 'gold'); s.add(cap((-12.2, -11.4, 9.4), (-12.2, -11.4, 50), 1), 'wood'); s.add(plate([(-2.2, 0), (2.2, 0), (0, 8.6)], (-12.2, -11.4, 49), .9), 'steel'); arm(s, 1, (10, -1, 30), (11.4, -6, 24), (7, -10, 24), 'robe', 'skin', 3.2)
    R = rot(78, 0, 14); s.add(ell((6.6, -13, 22), (8.6, 8.6, 2.6), R), 'gold'); s.add(ring((6.2, -14.4, 22.3), 5.6, .75, R), 'robe'); return s.add(ell((6, -15.4, 22.5), 2), 'gem')

# ---------- islamic: abstract turned shapes with inlaid ring-and-dot bands ----------
def i_new(top=78): return Sculpt(top=top, h=.29)
def dots(s, prof, z, n, rr=1.9, w=.55, m='ink', c=(0, 0), rows=1, dz=0):
    """Ring-and-dot motif laid around a turned surface. prof(z) is the radius there."""
    for k in range(rows):
        zz = z + k * dz; r = prof(zz)
        def f(p, zz=zz, r=r, k=k):
            a = np.arctan2(p[1] - c[1], p[0] - c[0]) / (2 * math.pi) * n + .5 * k + .25; u = ((a % 1) - .5) * 2 * math.pi * r / n; q = np.hypot(u, p[2] - zz); return np.minimum(np.abs(q - rr) - w, q - w * 1.15)
        s.paint(Shape(f, (c[0] - r - 2, c[1] - r - 2, zz - rr - w), (c[0] + r + 2, c[1] + r + 2, zz + rr + w)), m)
    return s
def band(s, z, w=.55, m='ink'): return s.paint(Shape(lambda p: np.abs(p[2] - z) - w + 0 * p[0] + 0 * p[1], (-25, -25, z - w), (25, 25, z + w)), m)
def body(s, pts, n=10):
    q = np.vstack([sm(*g, n=n) if len(g) > 2 else np.array(g) for g in pts]); s.add(turn(q), 'body'); return lambda z: np.interp(z, *zip(*sorted((b, a) for a, b in q)))
def felt(s, R): return s.add(turn([(R, 0), (R, 1.5)]), 'felt')
def i_king():
    s = i_new(); R = 17.6; felt(s, R); p = body(s, [[(R, 1.4), (R, 6.4), (R * .95, 8)], [(R * .86, 9), (12.6, 24), (11.8, 42)], [(14, 43), (14.3, 45), (13.6, 47)], [(12.8, 47.6), (12.8, 52), (10, 58.4), (4.6, 62), (2.6, 63)], [(2, 63.6), (3.4, 66.6), (2.4, 70.6), (.4, 75)]])
    dots(s, p, 4.6, 16, 2); dots(s, p, 12.6, 14, 1.9, rows=1); band(s, 9.4); band(s, 16.2); dots(s, p, 50.6, 12, 1.9); band(s, 47.8); band(s, 54.4); return s
def i_queen():
    s = i_new(); R = 16.8; felt(s, R); p = body(s, [[(R, 1.4), (R, 6), (R * .95, 7.6)], [(R * .84, 8.6), (11.4, 22), (10.4, 35)], [(12.8, 36), (13.2, 38), (12.4, 40)], [(11.6, 40.6), (11.4, 45), (8, 50.6), (3.6, 53)], [(2.2, 53.6), (1.8, 55.6)], [(3.4, 57), (4, 59), (2.8, 61.4), (.2, 62.2)]])
    dots(s, p, 4.4, 15, 1.95); band(s, 8.8); dots(s, p, 43.6, 11, 1.8); band(s, 40.8); band(s, 47.2); dots(s, p, 24, 9, 1.8); return s
def i_bishop():
    """The old elephant: a round body with two short tusks."""
    s = i_new(); R = 16.4; felt(s, R); p = body(s, [[(R, 1.4), (R, 4.6), (R * .92, 7.2), (9.4, 11.4)], [(7.4, 13), (6.2, 22), (6.8, 30)], [(9.6, 31), (9.9, 32.6), (9.4, 34)], [(8.4, 34.4), (10.2, 39), (9.4, 45), (4.6, 50), (.2, 51.4)]])
    s.both(lambda i: path([(i * 4, -2, 41), (i * 11.4, -4, 50.6)], [4, 2.7]), 'body', .8); s.both(lambda i: ell((i * 11.9, -4.1, 51.4), 2.2), 'ink'); dots(s, p, 4.4, 15, 1.9); band(s, 11.6); band(s, 34.6); band(s, 30); dots(s, p, 39.6, 8, 1.8); return s
def i_knight():
    """The old horse: a dome with a single head that leans out to the left."""
    s = i_new(); R = 16.6; felt(s, R); p = body(s, [[(R, 1.4), (R, 5.4), (R * .92, 8), (11.4, 12)], [(10.4, 13.6), (9.6, 20), (9.4, 24)]]); s.add(turn(sm((9.4, 22), (10.4, 28), (9.6, 36), (6.4, 43.4), (.2, 47)), (0, 0, 0)), 'body', .8)
    s.add(path([(0, 0, 38), (-7, 0, 43), (-16.6, 0, 37.6)], [7.6, 5.8, 3.7]), 'body', 3); s.both(lambda i: cap((1, 3.2 * i, 45), (3, 3.8 * i, 51), 2.2, .9), 'body', .8); dots(s, p, 4.8, 15, 1.95); band(s, 12.4); band(s, 23)
    for i in (1, -1):
        s.paint(Shape(lambda p, i=i: np.maximum(np.minimum(np.abs(np.hypot(p[0] + 7.4, p[2] - 43.2) - 1.9) - .55, np.hypot(p[0] + 7.4, p[2] - 43.2) - .7), -i * p[1]), (-11, -12, 39), (-4, 12, 47)), 'ink')
    s.paint(Shape(lambda p: np.abs(p[0] * .9 + (p[2] - 38) * .45 + 13.6) - .55 + 0 * p[1], (-20, -8, 32), (-8, 8, 46)), 'ink'); dots(s, lambda z: 10.4, 29.6, 10, 1.9); return s
def i_rook():
    """The old rukh: a broad block, split at the top by a deep notch."""
    s = i_new(); R = 17; felt(s, R); p = body(s, [[(R, 1.4), (R, 6), (R * .94, 8)], [(R * .82, 9), (11.4, 16), (11, 22)]]); out = np.vstack([sm((-10.4, 18), (-10.8, 28), (-14.8, 38), (-16, 45.6), n=8), sm((-15.4, 48.4), (-11.4, 49.4), (-7.4, 47), n=6), [(0, 37.4)], sm((7.4, 47), (11.4, 49.4), (15.4, 48.4), n=6), sm((16, 45.6), (14.8, 38), (10.8, 28), (10.4, 18), n=8)])
    s.add(plate(out, (0, 0, 0), 9.6, rd=2.6), 'body'); dots(s, p, 4.6, 16, 1.95); band(s, 9.2); band(s, 20)
    for x, z in ((-9.6, 41), (9.6, 41), (0, 29), (-5.4, 34.6), (5.4, 34.6)): s.paint(Shape(lambda p, x=x, z=z: np.maximum(np.minimum(np.abs(np.hypot(p[0] - x, p[2] - z) - 2.2) - .6, np.hypot(p[0] - x, p[2] - z) - .8), p[1]), (x - 3, -12, z - 3), (x + 3, 0, z + 3)), 'ink')
    return s
def i_pawn():
    s = i_new(56); R = 14.2; felt(s, R); p = body(s, [[(R, 1.4), (R, 4.4), (R * .92, 6.6), (8.6, 9.6)], [(6.8, 11), (5.9, 17), (6.6, 23)], [(8.8, 24), (9.2, 25.6), (8.6, 27)], [(7.6, 27.4), (8.8, 31), (7, 36.4), (2.6, 39)], [(2, 39.4), (2.8, 41.2), (.2, 43)]]); band(s, 4, .75); band(s, 10); band(s, 27.4); band(s, 23.2); dots(s, p, 31.6, 8, 1.7); return s

# ---------- mughal: palaces, elephants and horses in marble and sandstone ----------
def m_foot(top=78, R=18):
    s = Sculpt(top=top); o = ngon(8, math.pi / 8); s.add(turn([(R * 1.04, 0), (R * 1.04, 2.6)], fold=o), 'stone'); s.add(turn([(R * .98, 2.4), (R * .98, 6.4)], fold=o), 'stone'); s.add(turn([(R * 1.04, 6.4), (R * 1.04, 8.6)], fold=o), 'stone')
    f = lambda p: np.maximum(np.maximum(np.abs(np.abs(((np.arctan2(p[1], p[0]) / (2 * math.pi) * 24) % 1) - .5) * 4.6) + np.abs(p[2] - 4.5) - 1.5, -p[0] * 0 + 3.0 - p[2]), p[2] - 6); return s.paint(Shape(f, (-20, -20, 2.6), (20, 20, 6.4)), 'inlay')
def onion(s, c, r, m='stone', tip='gold', k=1.0):
    x, y, z = c; s.add(turn(sm((r * .8, 0), (r * 1.04, r * .52), (r * .92, r * 1.06), (r * .46, r * 1.55), (r * .1, r * 1.98), n=10), c).warp(lambda a, b, h: .012 * r * np.cos(np.arctan2(b - y, a - x) * 16)), m); s.add(turn(sm((r * .5, r * 1.44), (r * .3, r * 1.72), (.3, r * 2.06), n=6), c), tip)
    s.add(cap((x, y, z + r * 1.9), (x, y, z + r * 2.5), .55 * k, .4 * k), tip); return s.add(ell((x, y, z + r * 2.2), .95 * k), tip)
def kiosk(s, c, r, h, n=6, dome=.95, col=.95):
    x, y, z = c
    for i in range(n): a = 2 * math.pi * (i + .5) / n - math.pi / 2; s.add(cap((x + r * .8 * math.cos(a), y + r * .8 * math.sin(a), z), (x + r * .8 * math.cos(a), y + r * .8 * math.sin(a), z + h), col), 'stone')
    s.add(turn([(r * .45, 0), (r * .45, h)], c), 'dark'); s.add(turn([(r * .9, 0), (r * .9, h * .1)], c), 'stone'); s.add(turn([(r * 1.28, h), (r * 1.24, h + .9), (r * .9, h + 1.8)], c), 'stone'); s.add(ring((x, y, z + h + 1.6), r * .92, .5), 'gold'); return onion(s, (x, y, z + h + 1.4), r * dome, k=min(1, r / 6))
ARCH = np.array([(-1, 0), (1, 0), (1, 1.5), (.72, 2.1), (0, 2.75), (-.72, 2.1), (-1, 1.5)])
def m_king():
    s = m_foot(); o = ngon(8, math.pi / 8); s.add(turn([(14.2, 8), (14.2, 31), (15.2, 31.4), (15.2, 33.4)], fold=o), 'stone'); s.add(ring((0, 0, 32.4), 14.4, .7), 'gold')
    for i in range(8):
        R = rot(0, 0, 45 * i); c = R @ V(0, -13.2, 9.6); s.add(plate(ARCH * (4.4, 7.4), c, .9, R), 'inlay'); s.cut(plate(ARCH * (3.1, 6.4), c + R @ V(0, -.6, 0), 2.2, R), 'dark')
    for i in range(4): a = math.pi / 4 + i * math.pi / 2; kiosk(s, (12 * math.cos(a), 12 * math.sin(a), 33), 3.4, 5, 4, .95, .75)
    s.add(turn([(9, 33), (9, 38.4)]), 'stone'); s.add(ring((0, 0, 38), 9.2, .8), 'gold'); return onion(s, (0, 0, 38), 11.2, k=1.5)
def m_queen():
    s = m_foot(); o = ngon(8, math.pi / 8); s.add(turn([(12, 8), (11.4, 22), (13, 22.6), (13, 24.6)], fold=o), 'stone')
    for i in range(8): R = rot(0, 0, 45 * i); c = R @ V(0, -10.9, 9.4); s.add(plate(ARCH * (3.4, 4.2), c, .8, R), 'inlay'); s.cut(plate(ARCH * (2.3, 3.6), c + R @ V(0, -.5, 0), 2, R), 'dark')
    s.add(ring((0, 0, 24), 12.4, .7), 'gold'); return kiosk(s, (0, 0, 24.6), 9.4, 15, 8, .93, 1.35)
def m_rook():
    s = m_foot(); r = 12.6; s.add(turn([(r * 1.12, 8), (r * .98, 40)]).warp(brick(8, 5.4, 12, r, .35)), 'stone'); s.add(turn(np.vstack([sm((r, 38), (r * 1.16, 41), (r * 1.3, 43.4), n=6), [(r * 1.3, 53), (r * 1.06, 53), (r * 1.06, 47), (.1, 47)]])), 'stone')
    for i in range(12): a = i * math.pi / 6 + math.pi / 12; s.cut(box((r * 1.2 * math.cos(a), r * 1.2 * math.sin(a), 53), (4, 1.5, 4.2), .4, rot(0, 0, math.degrees(a))), None)
    s.add(ring((0, 0, 43.6), r * 1.3, .9), 'gold'); s.paint(Shape(lambda p: np.abs(p[2] - 23) - 1.6 + 0 * p[0] + 0 * p[1], (-20, -20, 21), (20, 20, 25)), 'inlay'); s.add(plate(ARCH * (4.6, 5.6), (0, -r * 1.06, 8.8), 1.6), 'inlay'); s.cut(plate(ARCH * (3.1, 4.8), (0, -r * 1.2, 8.8), 2.4), 'dark')
    s.both(lambda i: plate(ARCH * (1.3, 2.2), (i * 5.6, -r * .92, 30), 1.4, rot(0, 0, i * 26)), 'dark'); s.add(plate(ARCH * (1.4, 2.4), (0, -r * 1.02, 29.6), 1.4), 'dark'); return kiosk(s, (0, 0, 46), 6, 8, 6, .95, 1)
def m_bishop():
    """A state elephant under a howdah."""
    s = m_foot(); b = 'beast'; s.add(ell((3.6, 0, 27), (12.4, 9, 10.4)), b)
    for x, y in ((11, 4.6), (11, -4.6), (-4, 4.6), (-4, -4.6)): s.add(cap((x, y, 24), (x, y, 10.6), 4.4, 3.9), b, 2); s.add(ring((x, y, 12), 4.2, .7), 'gold')
    s.add(ell((-9, 0, 34), (7.4, 7, 8.2)), b, 3); s.add(ell((-9.6, 0, 40), (5.6, 5.6, 3.6)), b, 1.6); s.add(path([(-14, 0, 33), (-18.2, 0, 26), (-18.6, 0, 18), (-20.6, 0, 13.6), (-23, 0, 15.4)], [4.2, 3.2, 2.5, 1.9, 1.5]), b, 1.6)
    s.both(lambda i: ell((-4.4, 7.6 * i, 34), (5.6, 1.5, 7.6), rot(i * 16, 8, i * -22)), b, .8); s.both(lambda i: path([(-14, 3.8 * i, 28.6), (-18, 5 * i, 25), (-21.4, 5 * i, 27)], [1.5, 1.2, .5]), 'tusk'); s.both(lambda i: ell((-13.6, 5.4 * i, 36.4), (.9, .9, 1.1)), 'dark'); s.add(path([(15.4, 0, 29), (17.4, 0, 22), (17, 0, 15)], [1.1, .8, 1.3]), b, .6)
    s.add(ell((4, 0, 27.6), (9.4, 9.9, 10.9)).keep(lambda x, y, z: np.maximum(np.abs(x - 4) - 7.4, 20.4 - z)), 'gold'); s.add(ell((4, 0, 27.6), (9.7, 10.3, 11.3)).keep(lambda x, y, z: np.maximum(np.abs(x - 4) - 6, 22 - z)), 'cloth'); s.add(ell((-10.8, 0, 41), (4.6, 4.4, 3.2)), 'cloth'); s.add(ell((-15, 0, 40.4), (1.6, 1.8, 2)), 'gold')
    s.add(box((4, 0, 40), (6.6, 6, 2.6), .8), 'gold'); return kiosk(s, (4, 0, 42), 6.4, 8.4, 4, .92, 1)
def m_knight(): return horse(m_foot(), 8.6, 'beast2', 'mane', 'cloth', 'gold', k=1.05)
def m_pawn():
    s = m_foot(58, 15.6); s.add(turn([(11, 8), (10.6, 12.4), (12, 13), (12, 14.6)], fold=ngon(8, math.pi / 8)), 'stone'); return kiosk(s, (0, 0, 14.4), 8, 10.6, 6, .96, 1.35)

THEMES = {
 'wizard': dict(k=w_king, q=w_queen, r=w_rook, b=w_bishop, n=w_knight, p=w_pawn), 'ottoman': dict(k=o_king, q=o_queen, r=o_rook, b=o_bishop, n=o_knight, p=o_pawn),
 'islamic': dict(k=i_king, q=i_queen, r=i_rook, b=i_bishop, n=i_knight, p=i_pawn), 'mughal': dict(k=m_king, q=m_queen, r=m_rook, b=m_bishop, n=m_knight, p=m_pawn)}
# paint: colour, metallic, roughness
PAINTS = {
 'wizard': (dict(metal=('#d09f48', 1, .38), trim=('#dfe0de', 1, .32), gold=('#f0c45e', 1, .28), mail=('#b58738', 1, .48), cape=('#a97830', 1, .46), dark=('#20160a', 0, .7)),
            dict(metal=('#474d57', 1, .38), trim=('#8e97a3', 1, .34), gold=('#8d2f22', .7, .36), mail=('#31353c', 1, .48), cape=('#282b32', .8, .42), dark=('#050506', 0, .7))),
 'ottoman': (dict(base=('#eee3cd', 0, .4), robe=('#b3161b', 0, .33), white=('#f2e9d8', 0, .45), gold=('#d9a640', 1, .3), skin=('#e0ab84', 0, .45), beard=('#efe9df', 0, .6), fur=('#e9dcc0', 0, .7), gem=('#0f7f6c', 0, .15), steel=('#d5d8dc', 1, .28), veil=('#e2b85c', .6, .4), dark=('#1c1310', 0, .5), horse=('#f1e8d8', 0, .4), mane=('#c99b45', .8, .4), wood=('#6b4427', 0, .5)),
             dict(base=('#25262c', 0, .35), robe=('#173a8c', 0, .3), white=('#5b6e94', 0, .42), gold=('#c9983a', 1, .3), skin=('#b9805a', 0, .45), beard=('#1d1613', 0, .6), fur=('#2a2f3b', 0, .7), gem=('#b3202a', 0, .15), steel=('#a7adb5', 1, .28), veil=('#1f2f63', 0, .4), dark=('#0a0a0c', 0, .5), horse=('#2a211e', 0, .35), mane=('#0e0c0c', 0, .5), wood=('#3b2718', 0, .5))),
 'islamic': (dict(body=('#f6e7c4', 0, .3), ink=('#15181a', 0, .35), felt=('#0c6b46', 0, .9)), dict(body=('#0f3f38', 0, .26), ink=('#e2b452', 1, .3), felt=('#7a1c1c', 0, .9))),
 'mughal': (dict(stone=('#f4efe6', 0, .28), inlay=('#1d7f78', 0, .25), gold=('#e0b04a', 1, .28), dark=('#3a3430', 0, .6), beast=('#d9d3c8', 0, .5), tusk=('#fffaf0', 0, .3), cloth=('#16806f', 0, .4), beast2=('#f1ebdf', 0, .42), mane=('#d6bf95', 0, .5)),
            dict(stone=('#8a2f22', 0, .42), inlay=('#d8b878', 0, .4), gold=('#c48f35', 1, .3), dark=('#1a0c0a', 0, .6), beast=('#4a4340', 0, .5), tusk=('#e8dcc2', 0, .3), cloth=('#8f1d24', 0, .4), beast2=('#4e2417', 0, .4), mane=('#160d0a', 0, .5)))}
