"""Path scenery: statues of the Heirloom pieces and original props for six lands, and the jewelled path tiles.
python world.py <out> <px> <samples> <name...>   names: meadow-0 .. night-5, tile-<zone>, tile-gold"""
from render import *; import numpy as np; import timber, heirloom as H; from timber import gilt, timber as wood; from mats import N, srgb, plain, metal, marble
from model import mesh, shade, cut, smooth, lathe, ball, bead
from mathutils import noise as mn, Vector
rng = np.random.default_rng(4); pi = math.pi
# ---- materials
def stone(name, cols, rough=.85, cap=None, sc=.05, glow=None, coat=0):
    """cap=(colour, how much) settles moss, sand or snow on whatever faces up. glow lights the cracks."""
    n = N(name); a = n.noise(n.co, sc, 8, .62); c = n.ramp(a, [(.3, cols[0]), (.5, cols[1]), (.7, cols[2])]); ao = n.new('ShaderNodeAmbientOcclusion', Distance=12.0); ao.samples = 6; c = n.mix(c, n.ramp(ao.outputs['AO'], [(.3, '#3a3634'), (.9, '#ffffff')]), .8, 'MULTIPLY'); f = n.noise(n.co, sc * 9, 6, .65)
    if cap:
        g = n.new('ShaderNodeNewGeometry'); s = n.new('ShaderNodeSeparateXYZ'); n.link(g.outputs['Normal'], s.inputs[0]); m = n.new('ShaderNodeMath', operation='ADD'); k = n.new('ShaderNodeMath', operation='MULTIPLY'); k.inputs[1].default_value = .9; n.link(n.noise(n.co, sc * 2.4, 6, .7), k.inputs[0]); n.link(s.outputs[2], m.inputs[0]); n.link(k.outputs[0], m.inputs[1]); w = n.ramp(m.outputs[0], [(1.42 - cap[1], '#000000'), (1.52 - cap[1], '#ffffff')]) if cap[1] >= .52 else n.ramp(m.outputs[0], [(.93, '#000000'), (1, '#ffffff')]); c = n.mix(c, n.ramp(f, [(.35, cap[2] if len(cap) > 2 else cap[0]), (.65, cap[0])]), w)
    n.link(c, n.b.inputs['Base Color']); n.bump(f, .5, .9)
    if glow: v = n.new('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); v.inputs['Scale'].default_value = .07; n.link(n.co, v.inputs['Vector']); e = n.ramp(v.outputs['Distance'], [(0, glow), (.035, '#5a0a00'), (.08, '#000000')]); n.link(e, n.b.inputs['Emission Color']); n.b.inputs['Emission Strength'].default_value = 3
    return n.set(Roughness=rough, Coat_Weight=coat, Coat_Roughness=.15).m
def glass(name, col, rough=.06, tr=.82, em=.12): n = N(name); c = srgb(col); n.b.inputs['Emission Color'].default_value = c if len(c) == 4 else (*c, 1); return plain2(n, col, Roughness=rough, Transmission_Weight=tr, IOR=1.4, Emission_Strength=em, Coat_Weight=.6, Coat_Roughness=.05)
def plain2(n, col, **kw): c = srgb(col); n.b.inputs['Base Color'].default_value = c if len(c) == 4 else (*c, 1); return n.set(**kw).m
def lit(name, col, k): n = N(name); c = srgb(col); c = c if len(c) == 4 else (*c, 1); n.b.inputs['Emission Color'].default_value = c; n.b.inputs['Base Color'].default_value = c; n.b.inputs['Emission Strength'].default_value = k; return n.m
# ---- shapes
def put(o, m, loc=(0, 0, 0), rot=(0, 0, 0), sc=1):
    o.data.materials.clear(); o.data.materials.append(m); o.location = loc; o.rotation_euler = rot; o.scale = (sc,) * 3 if np.isscalar(sc) else sc; return o
def rock(m, r=(40, 34, 16), loc=(0, 0, 0), seed=0, rough=.34, flat=None):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6, radius=1); o = bpy.context.object
    for v in o.data.vertices:
        p = v.co * 1.25 + Vector((seed * 7.3, seed * 3.1, 0)); d = 1 + rough * (mn.hetero_terrain(p * 1.4, .8, 2.1, 5, .6) - .75) * .55 - rough * .5 * abs(mn.noise(p * 2.3)); v.co = v.co * max(.5, d); v.co.z = min(v.co.z, flat if flat is not None else 9)
    o.scale = r; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); shade(o, 28); return put(o, m, loc, (0, 0, seed))
def turn(pts, m, loc=(0, 0, 0), n=10, rot=(0, 0, 0), sc=1, sm=True): return put(lathe('t', [smooth([list(p) for p in pts], n) if sm else np.array(pts, float)]), m, loc, rot, sc)
def tube(path, r, m, loc=(0, 0, 0)):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = 6; c.use_fill_caps = True; s = c.splines.new('NURBS'); s.points.add(len(path) - 1); s.use_endpoint_u = True; s.order_u = 4; c.resolution_u = 14; rr = r if hasattr(r, '__len__') else [r] * len(path)
    for p, q, t in zip(s.points, path, rr): p.co = (*q, 1); p.radius = t
    o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); o.location = loc; return o
def orb(r, m, loc, sc=1): bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=28, radius=r); o = bpy.context.object; shade(o, 180); return put(o, m, loc, sc=sc)
def box(s, m, loc, rz=0, bev=1, rx=0):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(scale=True); b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; shade(o, 40); return put(o, m, loc, (rx, 0, rz))
def man(k, body, trim, loc=(0, 0, 0), sc=1.0, rot=(0, 0, 0)):
    """One of the Heirloom pieces as a statue."""
    e = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(e)
    for o in H.SET[k]():
        o.parent = e; mm = o.data.materials
        if o.name.startswith('mixed'): mm[0] = body; mm[1] = trim
        else: mm.clear(); mm.append(trim if o.name.startswith('gilt') else body)
    e.location = loc; e.scale = (sc,) * 3; e.rotation_euler = rot; return e
def crystals(m, spots):
    for x, y, h, r, tx, ty in spots:
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r * .82, radius2=r, depth=h * .74); a = bpy.context.object; a.location = (0, 0, h * .37); bpy.ops.object.transform_apply(location=True); bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r, radius2=r * .12, depth=h * .26); b = bpy.context.object; b.location = (0, 0, h * .87); bpy.ops.object.transform_apply(location=True)
        for o in bpy.context.selected_objects: o.select_set(False)
        a.select_set(True); b.select_set(True); bpy.context.view_layer.objects.active = a; bpy.ops.object.join(); bm = a.modifiers.new('w', 'WELD'); bv = a.modifiers.new('b', 'BEVEL'); bv.width = .5; bv.segments = 2; put(a, m, (x, y, -2), (tx, ty, x))
def leaf(m, loc, L=26, w=5, az=0., lift=.9, bend=.9):
    """A fern frond made of small leaflets."""
    vs, fs = [], []
    for i in range(15):
        t = i / 14; ang = lift - bend * t; x = L * t * math.cos(ang * .6); z = L * t * math.sin(max(ang, -.5)) ; s = w * math.sin(pi * (.12 + .86 * t)) * 1.5
        for sg in (1, -1): k = len(vs); vs += [(x, 0, z), (x + L * .035, sg * s * .5, z + 1), (x + L * .09, sg * s, z - .4), (x + L * .05, sg * s * .45, z - .6)]; fs.append([k, k + 1, k + 2, k + 3])
    o = mesh('leaf', vs, fs, 60); return put(o, m, loc, (0, 0, az))
def fern(m, loc, n=9, L=28, seed=0):
    for i in range(n): leaf(m, loc, L * (.75 + .25 * ((i * 7 + seed) % 5) / 4), 4.6, i * 2 * pi / n + seed, .95 + .25 * (i % 3), 1.0)
def mushroom(loc, h, r, cap, stem, dots=None, tilt=0., az=0.):
    e = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(e); a = turn([(h * .17, 0), (h * .15, h * .2), (h * .1, h * .6), (h * .11, h * .95)], stem); b = turn([(0, h * .93), (r * .6, h * .9), (r * .96, h * .84), (r, h * .9), (r * .86, h * 1.06), (r * .5, h * 1.22), (0, h * 1.29)], cap); a.parent = b.parent = e
    if dots:
        for i in range(13): t = i * 2.4; q = .25 + .6 * ((i * 5) % 13) / 13; z = h * (1.28 - .4 * q ** 2.4); d = orb(r * (.07 + .04 * (i % 3)), dots, (r * q * math.cos(t), r * q * math.sin(t), z), (1, 1, .5)); d.parent = e
    e.location = loc; e.rotation_euler = (tilt, 0, az)
def flame(loc, h, k=1): turn([(0, 0), (h * .2, h * .12), (h * .24, h * .3), (h * .12, h * .62), (0, h)], lit('fl', '#ff6a10', 2.6 * k), loc); turn([(0, 0), (h * .1, h * .12), (h * .12, h * .25), (0, h * .55)], lit('fl2', '#ffc040', 5 * k), (loc[0] + .1, loc[1] - h * .16, loc[2])); light('fire', (loc[0], loc[1] - 20, loc[2] + h * 1.2), 8, 6e4 * k, color=(1, .55, .2), target=(loc[0], loc[1], 0))
def lantern(loc, br, glow='#ffc25a', s=1.0):
    x, y, z = loc; e = lambda *a: (x + a[0] * s, y + a[1] * s, z + a[2] * s)
    for zz, r in ((0, 17), (44, 17)): turn([(0, 0), (r, 0), (r + 1, 1.5), (r - .5, 4), (0, 4.4)], br, e(0, 0, zz), sc=s, n=6)
    for i in range(6): a = i * pi / 3 + .3; tube([(0, 0, 0), (0, 0, 20), (0, 0, 30), (0, 0, 46)], 1.1 * s, br, e(14 * math.cos(a), 14 * math.sin(a), 0))
    turn([(16, 0), (13, 5), (6, 11), (4, 15), (0, 16)], br, e(0, 0, 47), sc=s); tube([(7 * math.cos(t), 0, 7 * math.sin(t)) for t in np.linspace(0, 2 * pi, 20)], 1 * s, br, e(0, 0, 69)); turn([(4, 0), (4.2, 10), (4, 20), (0, 20.4)], plain('wax', '#efe3c8', .5), e(0, 0, 4), sc=s); flame(e(0, 0, 25), 15 * s); orb(12.5 * s, glassy(glow), e(0, 0, 25), (1, 1, 1.45))
def glassy(c): n = N('pane'); return plain2(n, '#fff3d8', Transmission_Weight=1.0, Roughness=.02, IOR=1.05, Alpha=.25)
def tree(loc, m, trunk, h=80, snow=None):
    turn([(4, 0), (3, h * .3), (1, h * .8)], trunk, loc)
    for k in range(9):
        t = k / 8; z = h * (.2 + .76 * t); r = h * .33 * (1 - t) ** .85 + 2; nn = 22; v, f = [], []
        for i in range(nn * 2): a = pi * i / nn; q = r * (1.08 if i % 2 else .66) * (1 + .13 * math.sin(i * 5.1 + k)); v.append((q * math.cos(a), q * math.sin(a), -h * .1 + (2 if i % 2 == 0 else -1)))
        v.append((0, 0, h * .085)); f = [[i, (i + 1) % (nn * 2), nn * 2] for i in range(nn * 2)]; o = mesh('fir', v, f, 50); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = 1.6; put(o, m, (loc[0], loc[1], loc[2] + z), (0, 0, k * .7))
G = lambda: gilt('Gilt'); BR = lambda: gilt('Brass', '#c79a4c', '#4a3314', .3); SI = lambda: metal('Silver', '#dfe3ea', .2)
GREY = ['#4d4f4c', '#7d7e78', '#a8a79e']; SAND = ['#9a6b3c', '#c9975a', '#e6bd80']; BAS = ['#1f1a1b', '#352c2d', '#4d4140']; ICE = ['#7e9db8', '#b4cbe0', '#e4f0fa']; SEA = ['#2c4750', '#54757a', '#8ea8a4']; NITE = ['#28253f', '#454064', '#6c6590']
MOSS = ('#5f7a30', .62, '#2f4a1c'); SNOW = ('#f4f8ff', .8, '#dfe9f6'); DUNE = ('#eec88c', .6, '#d9a866')
LEAF = lambda: plain('leaf', '#4d7d33', .55, Subsurface_Weight=.2, Subsurface_Scale=2.0)
def P(name):
    z, i = name.rsplit('-', 1); i = int(i)
    if z == 'meadow':
        mr = stone('mossy', GREY, cap=MOSS)
        if i == 0: rock(mr, (48, 40, 17), seed=1, flat=.55); man('n', stone('st', ['#8b8b82', '#b5b3a8', '#d6d3c6'], cap=('#8da04c', .5, '#56702c')), G(), (0, 2, 8), 1.0); mushroom((-38, -24, 4), 17, 10, plain('cap', '#a8392a', .35, Coat_Weight=.4), plain('stem', '#eadfc8', .7), plain('dot', '#f6efdf', .7), .1); mushroom((-26, -32, 0), 11, 7, plain('cap', '#a8392a', .35, Coat_Weight=.4), plain('stem', '#eadfc8', .7), plain('dot', '#f6efdf', .7)); fern(LEAF(), (40, -18, 4), 9, 27)
        if i == 1: rock(mr, (40, 30, 10), seed=3); c = plain('cap', '#b23c28', .3, Coat_Weight=.5); s = plain('stem', '#ece2cc', .7); d = plain('dot', '#f8f1e2', .7); mushroom((6, 4, 5), 56, 30, c, s, d, -.05); mushroom((-28, -12, 3), 34, 19, c, s, d, .12, .5); mushroom((32, -14, 2), 24, 13, c, s, d, .1, -1); fern(LEAF(), (-10, -24, 3), 8, 20, 2)
        if i == 2: rock(mr, (50, 42, 14), seed=5, flat=.5); man('r', stone('st', GREY, cap=('#7e9a42', .58, '#45662a')), stone('st2', GREY, cap=('#7e9a42', .7, '#45662a')), (0, 0, 5), 1.22); fern(LEAF(), (-36, -26, 4), 9, 28, 1); fern(LEAF(), (38, -20, 4), 8, 20, 3)
        if i == 3: turn([(36, 0), (30, 7), (26, 18), (25, 27), (26, 30)], wood('bark', ['#6a5038', '#46331f', '#1f150c'], rough=.9, coat=0, warp=3), n=8); turn([(0, 30.4), (22, 30.2), (25.4, 29.6), (26.2, 27)], wood('end', ['#e0bd88', '#a87a48', '#6b4826'], axis=2, pith=(2, 1), ring=2.6, rough=.7, coat=0, warp=.35)); man('p', *[f() for f in timber.SETS['tournament'][1][:2]], (-3, 2, 30.4), .8); rock(mr, (20, 16, 9), (38, -14, 0), 2); mushroom((-34, -18, 0), 15, 9, plain('cap2', '#c58a4a', .5), plain('stem', '#eadfc8', .7)); fern(LEAF(), (26, -26, 0), 8, 20)
        if i == 4: rock(mr, (36, 30, 14), seed=7, flat=.5); lantern((0, 0, 6), BR(), s=1.05); fern(LEAF(), (-30, -18, 3), 9, 24, 1)
        if i == 5: tree((6, 6, 0), stone('fir', ['#1f3d24', '#335c33', '#4f7c42'], .8), wood('trunk', ['#6a5038', '#46331f', '#1f150c'], coat=0), 105); rock(mr, (20, 15, 10), (-30, -18, 0), 4); fern(LEAF(), (30, -24, 0), 8, 20)
    if z == 'desert':
        sr = stone('sand', SAND, cap=DUNE); st = lambda: stone('ss', ['#b07a42', '#d2a164', '#edcb92'], .8, sc=.035); cl = stone('clay', ['#7c3a20', '#b25a31', '#cf7a48'], .6)
        if i == 0: rock(sr, (54, 44, 12), seed=2, flat=.5); man('r', st(), G(), (0, 0, 4), 1.2); rock(sr, (15, 12, 9), (-42, -22, 0), 6)
        if i == 1: [turn([(0, 0), (9, 0), (11, 3), (20, 22), (24, 40), (20, 54), (10, 62), (8, 67), (12, 72), (10.4, 72.4), (6, 66)], cl, p, sc=s, rot=r) for p, s, r in (((8, 6, 0), 1.05, (0, 0, 0)), ((-28, -12, 15), .68, (pi / 2 - .15, 0, .9)))]; [tube([(s * 11, 0, 60), (s * 24, 0, 62), (s * 25, 0, 50), (s * 20, 0, 43)], 2.3, cl, (8, 6, 3)) for s in (1, -1)]; rock(sr, (50, 36, 5), (0, 0, -1), 3)
        if i == 2:
            g = stone('cact', ['#3c6a3a', '#578a4a', '#76a860'], .6); rock(sr, (46, 34, 8), seed=4)
            def rib(h, r, loc, tx=0.):
                v, f = [], []; A = 72; B = 26
                for b in range(B): t = b / (B - 1); q = r * (min(1, .75 + t) if t < .25 else 1) * math.sqrt(max(0, 1 - max(0, (t - .72) / .28) ** 2)); v += [(q * (1 + .1 * math.cos(12 * a)) * math.cos(a), q * (1 + .1 * math.cos(12 * a)) * math.sin(a), h * t) for a in np.linspace(0, 2 * pi, A, endpoint=False)]
                f = [[b * A + i, b * A + (i + 1) % A, (b + 1) * A + (i + 1) % A, (b + 1) * A + i] for b in range(B - 1) for i in range(A)]; put(mesh('rib', v, f, 60), g, loc, (0, tx, 0))
            rib(78, 13, (0, 4, 3)); rib(36, 8, (25, 2, 38)); rib(28, 7.4, (-24, 2, 30)); tube([(8, 2, 34), (18, 2, 32), (25, 2, 33), (25, 2, 42)], 7.5, g); tube([(-8, 2, 26), (-18, 2, 24), (-24, 2, 25), (-24, 2, 34)], 7, g); [orb(4, plain('fl', '#d8456a', .5), p, (1, 1, .8)) for p in ((0, 2, 81), (25, 2, 75), (-24, 2, 59))]; rock(sr, (14, 11, 9), (-30, -20, 0), 8)
        if i == 3: man('k', st(), G(), (0, 4, -7), 1.22, (-.12, .2, 0)); rock(sr, (54, 44, 13), (0, 0, -3), 5); rock(sr, (16, 12, 10), (36, -24, 0), 9)
        if i == 4:
            b = BR(); [turn([(0, 0), (26, 0), (27, 2), (25, 6), (0, 6.4)], b, (0, 0, zz), n=6) for zz in (0, 74)]; [turn([(1.6, 0), (2.8, 8), (1.5, 20), (2.6, 34), (1.5, 48), (2.8, 60), (1.6, 68)], b, (21 * math.cos(a), 21 * math.sin(a), 6)) for a in (.5, .5 + 2 * pi / 3, .5 + 4 * pi / 3)]; gl = N('g'); plain2(gl, '#ffffff', Transmission_Weight=1.0, Roughness=.01, IOR=1.12); turn([(0, 6), (14, 7), (17, 18), (12, 30), (2.6, 39), (2.6, 41), (12, 50), (17, 62), (14, 73), (0, 74)], gl.m); sd = stone('s', ['#d98f3c', '#eeb262', '#f9d08c'], sc=.5); turn([(0, 27), (6, 22), (14, 15), (15, 11), (12, 8), (0, 7.4)], sd); turn([(0, 43), (3, 45), (10, 51), (13, 56), (0, 57)], sd); rock(sr, (44, 34, 4), (0, 0, -2), 1)
        if i == 5: m = st(); rock(sr, (52, 38, 8), seed=6); [box((30, 30, 7), m, (x, 2, 7), .1, 1.4) for x in (-22, 22)]; [turn([(11, 0), (12, 2), (9.6, 5), (9, 30), (8.4, 56), (11, 60), (11, 62)], m, (x, 2, 10)) for x in (-22, 22)]; box((74, 26, 9), m, (0, 2, 76), 0, 1.4); box((66, 22, 5), m, (0, 2, 83), 0, 1.2); orb(6, G(), (0, 2, 91))
    if z == 'ocean':
        sr = stone('reef', SEA, .75, cap=('#4f8f7a', .5, '#2a5a52')); pearl = plain('pearl', '#f1ece6', .18, Coat_Weight=1.0, Coat_Roughness=.05, Sheen_Weight=.3); co = plain('coral', '#e0604f', .55, Subsurface_Weight=.25, Subsurface_Scale=3.0)
        if i == 0:
            rock(sr, (46, 38, 9), seed=2); sh = plain('shell', '#e7b9a6', .3, Coat_Weight=.6)
            for up in (0, 1):  # two fans of ribs on one hinge
                v, f = [], []; A, B = 120, 22
                for b in range(B):
                    t = b / (B - 1)
                    for a in np.linspace(-.12, pi + .12, A): q = 46 * t * (1 + .035 * math.cos(20 * a)); rib = 1.5 * t * math.cos(20 * a); c = 11 * (t * t - t) * 1.6; x, h = q * math.cos(a), q * math.sin(a) * .92; v.append((x, 16 - c * 1.2 + h * .28 + rib, 10 + h) if up else (x, 16 - h, 12 + c * .8 + rib))
                f = [[b * A + i, b * A + i + 1, (b + 1) * A + i + 1, (b + 1) * A + i] for b in range(B - 1) for i in range(A - 1)]; o = mesh('sh', v, f, 60); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = 1.8; put(o, sh)
            man('p', pearl, G(), (0, -6, 9), .82)
        if i == 1:
            rock(sr, (38, 30, 12), seed=3)
            def br(p, d, L, r, k):
                q = p + d * L; tube([p, p + d * L * .4 + Vector((rng.normal(0, 1), 0, 0)), q - d * L * .2, q], [r, r * .9, r * .8, r * .75], co); orb(r * .8, co, q)
                if k:
                    for s in (-1, 1): e = Vector((d.x * .75 + s * .55 + rng.normal(0, .1), rng.normal(0, .3), d.z * .9 + .2)); br(q, e.normalized(), L * .74, r * .72, k - 1)
            for x, t in ((-10, -.3), (8, .25)): br(Vector((x, 0, 6)), Vector((t, 0, 1)).normalized(), 27, 4.6, 4)
        if i == 2: rock(sr, (44, 36, 13), seed=4, flat=.5); man('b', glass('gb', '#3fa6d8'), G(), (0, 0, 5), 1.2)
        if i == 3:
            w = wood('ch', ['#8a5c34', '#5c3a1e', '#2c1a0c'], 0, coat=.1); b = BR(); rock(sr, (54, 38, 6), seed=5); box((62, 38, 26), w, (0, 4, 19), 0, 1.5)
            bpy.ops.mesh.primitive_cylinder_add(radius=19, depth=62, vertices=64, rotation=(0, pi / 2, 0)); l = bpy.context.object; bpy.ops.object.transform_apply(rotation=True); c = box((70, 50, 30), w, (0, 0, -15)); bpy.context.view_layer.update(); cut(l, [c]); put(l, w, (0, 23, 44), (-1.0, 0, 0)); [box((5, 39.6, 27.4), b, (x, 4, 19), 0, .8) for x in (-24, 24)]; box((11, 3, 12), b, (0, -15.6, 27), 0, 1)
            for k in range(150): a, r = rng.uniform(0, 6.28), rng.uniform(0, 1) ** .5; x, y = r * 27 * math.cos(a), 4 + r * 15 * math.sin(a); bpy.ops.mesh.primitive_cylinder_add(radius=5, depth=1.3, vertices=32); o = bpy.context.object; q = o.modifiers.new('b', 'BEVEL'); q.width = .3; put(o, G() if k == 0 else bpy.data.materials['Gilt'], (x, y, 32 + 9 * (1 - r * r) + rng.uniform(0, 2)), tuple(rng.normal(0, .35, 3)))
            man('p', pearl, bpy.data.materials['Gilt'], (-12, 2, 38), .55, (.2, .3, 0))
        if i == 4: rock(sr, (48, 40, 14), seed=6, flat=.5); man('n', stone('verd', ['#1f5b55', '#3f8f80', '#7cc0a8'], .45, sc=.07), BR(), (0, 0, 6), 1.1)
        if i == 5:
            rock(sr, (44, 32, 14), seed=8); gl = glass('bub', '#8fd6f2', .02, .95, .05); [orb(r, gl, p) for r, p in ((13, (4, 0, 28)), (7, (-20, -8, 30)), (5, (22, -10, 42)), (4, (-8, -6, 52)), (3, (12, -4, 62)))]; s = plain('star', '#e88a3c', .6)
            for k in range(5): a = k * 2 * pi / 5 + .3; turn([(0, 20), (2, 16), (5.5, 4), (6, 0)], s, (-20, -25, 9), rot=(0, pi / 2, a)).scale = (.55, 1, 1)
            for k in range(7): tube([(0, 0, 0), (rng.normal(0, 4), 0, 16), (rng.normal(0, 8), 0, 34), (rng.normal(4, 9), 0, 52)], [2.2, 2.4, 1.8, .4], plain('weed', '#3f9a68', .5), (22 + k * 2.4, 10 + (k % 3) * 4, 4))
    if z == 'ice':
        sr = stone('snow', ICE, .6, cap=SNOW, coat=.3); gl = glass('ice', '#a9dcf6', .1, .8, .16)
        if i == 0: rock(sr, (50, 42, 15), seed=1, flat=.5); man('q', gl, SI(), (0, 0, 6), 1.2)
        if i == 1: rock(sr, (44, 36, 10), seed=2); man('p', marble('wm', '#f1efea', '#85888f', '#d6d5d2', rough=.2), G(), (0, -14, 7), .85); crystals(gl, [(-4, 12, 84, 12, .04, -.03), (18, 8, 62, 9.5, .05, .26), (-24, 8, 56, 9, 0, -.3), (32, -4, 36, 7, .1, .5), (-36, -4, 32, 6, .1, -.55)])
        if i == 2: rock(sr, (50, 42, 15), seed=3, flat=.5); man('n', stone('frost', ICE, .35, cap=('#ffffff', .55, '#e8f2ff'), coat=.5), SI(), (0, 0, 7), 1.1)
        if i == 3: rock(sr, (42, 34, 9), seed=4); crystals(glass('ice2', '#7cc4ee', .05, .85, .14), [(0, 4, 92, 13, 0, .04), (20, 0, 66, 10, .1, .25), (-20, 0, 70, 10.5, .06, -.22), (4, -14, 42, 8, .25, .05), (33, -6, 34, 7, .15, .5), (-33, -8, 38, 7, .15, -.45)])
        if i == 4: rock(sr, (52, 42, 13), seed=5, flat=.5); man('r', stone('snr', ['#5d7389', '#8aa2b8', '#b6c9da'], .6, cap=SNOW), SI(), (0, 0, 5), 1.2)
        if i == 5: tree((4, 6, 0), stone('sf', ['#234038', '#36594c', '#4c7362'], .8, cap=('#f5f9ff', .78, '#dce8f5'), sc=.12), wood('trunk', ['#6a5038', '#46331f', '#1f150c'], coat=0), 108); rock(sr, (50, 38, 7), seed=6); rock(sr, (15, 12, 11), (-32, -18, 2), 7)
    if z == 'ember':
        sr = stone('bas', BAS, .7, glow='#ff6a1a'); ob = lambda: marble('obs', '#16110f', '#7a2a1a', '#241815', rough=.14, w0=.006, s=.8)
        if i == 0: rock(sr, (54, 44, 16), seed=1, flat=.5); man('k', ob(), G(), (0, 0, 7), 1.2)
        if i == 1: b = gilt('iron', '#6b5a4c', '#1d1613', .45); [tube([(30 * math.cos(a), 30 * math.sin(a), 0), (14 * math.cos(a), 14 * math.sin(a), 22), (20 * math.cos(a), 20 * math.sin(a), 46), (26 * math.cos(a), 26 * math.sin(a), 54)], 2, b) for a in (.5, .5 + 2 * pi / 3, .5 + 4 * pi / 3)]; turn([(0, 30), (12, 31), (23, 39), (28, 50), (30, 50.6), (29, 53), (25, 51), (18, 42), (0, 38)], b); [orb(6, sr, (13 * math.cos(k * 1.1), 13 * math.sin(k * 1.1), 48)) for k in range(6)]; [flame((x, y, 46), h) for x, y, h in ((0, 0, 50), (-11, -5, 34), (12, -4, 30), (4, -12, 24))]; rock(stone('b2', BAS, .8), (42, 32, 4), (0, 0, -1), 2)
        if i == 2: rock(sr, (44, 36, 30), seed=3, rough=.6); rock(sr, (20, 16, 14), (38, -18, 0), 4, .8); rock(sr, (14, 12, 10), (-40, -20, 0), 6, .8)
        if i == 3:
            w = wood('tb', ['#6e2a1c', '#47160d', '#1c0704'], 0, rough=.3, coat=.5); turn([(0, 0), (26, 0), (27, 3), (20, 7), (8, 11), (5, 20), (7, 28), (5, 36), (12, 43), (0, 44)], w); box((74, 74, 6), w, (0, 0, 46), .5, 1.6); li, dk = wood('a', ['#ecd3a2', '#cfac76', '#9a7548'], 0, rough=.4), wood('bb', ['#3a2a24', '#2a1c18', '#120a08'], 0, rough=.4)
            e = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(e); e.location = (0, 0, 49); e.rotation_euler.z = .5
            for r in range(8):
                for c in range(8): o = box((8, 8, 1.4), (li, dk)[(r + c) % 2], ((c - 3.5) * 8, (3.5 - r) * 8, 0), 0, .1); o.parent = e
            ww, bb = timber.SETS['tournament'][0], timber.SETS['tournament'][1]; W, B, g = ww[0](), bb[0](), G()
            for k, c, r, m in (('k', 4, 7, W), ('q', 3, 6, W), ('r', 0, 7, W), ('p', 5, 5, W), ('p', 6, 6, W), ('n', 2, 5, W), ('k', 5, 1, B), ('r', 7, 1, B), ('n', 2, 1, B), ('p', 3, 3, B), ('p', 6, 2, B)): a = man(k, m, g, ((c - 3.5) * 8, (3.5 - r) * 8, .7), .135); a.parent = e
        if i == 4: rock(sr, (52, 42, 16), seed=5, flat=.5); man('n', ob(), G(), (0, 0, 7), 1.14)
        if i == 5: wx = plain('wax', '#8c1218', .4, Subsurface_Weight=.2, Subsurface_Scale=3.0); b = BR(); turn([(0, 0), (40, 0), (43, 3), (41, 5), (36, 3), (0, 3)], b); [(turn([(r, 0), (r, h * .5), (r * .98, h * .96), (r * .8, h), (r * .5, h * .97), (0, h * .96)], wx, (x, y, 3), n=8), flame((x, y, h + 4), 17, .8)) for x, y, r, h in ((-2, 10, 10, 62), (19, 0, 9, 42), (-20, -4, 9, 34), (2, -16, 8, 22))]
    if z == 'night':
        sr = stone('nr', NITE, .6, coat=.2); en = plain('enam', '#27306e', .18, Coat_Weight=1.0, Coat_Roughness=.05); s = SI()
        if i == 0: rock(sr, (50, 42, 15), seed=1, flat=.5); man('q', metal('Silver2', '#cfd6e4', .24), G(), (0, 0, 6), 1.2)
        if i == 1:
            b = BR(); turn([(0, 0), (26, 0), (27, 3), (17, 8), (6, 13), (4, 22), (6, 26), (3, 30), (0, 31)], b); v = []; A = 60
            m = plain2(N('moon'), '#f6e3ae', Roughness=.35, Emission_Strength=.35, Metallic=.3); m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, .8, .42, 1)
            v = []; A, B = 64, 20  # a crescent: a round section that swells in the middle
            for k in range(A):
                t = k / (A - 1); a = math.radians(50 + 260 * t); w = max(.02, math.sin(pi * t)) ** .8; cx, cz = (32 - 10 * w) * math.cos(a), (32 - 10 * w) * math.sin(a); v += [(cx + 10.5 * w * math.cos(a) * math.cos(p), 7.5 * w * math.sin(p), 64 + cz + 10.5 * w * math.sin(a) * math.cos(p)) for p in np.linspace(0, 2 * pi, B, endpoint=False)]
            put(mesh('moon', v, [[k * B + i, k * B + (i + 1) % B, (k + 1) * B + (i + 1) % B, (k + 1) * B + i] for k in range(A - 1) for i in range(B)], 60), m); o = orb(5, s, (9, 0, 60)); tube([(9, 0, 90), (9, 0, 80), (9, 0, 72), (9, 0, 64)], .45, b)
        if i == 2:
            b = BR(); e = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(e); e.location = (0, 0, 60); e.rotation_euler = (0, -.5, -.45); w = wood('tw', ['#7a3a24', '#4c2012', '#200b05'], 2, coat=.5, rough=.3)
            for p, m in (([(0, -48), (5, -48), (6, -46), (5.4, -42), (5.4, -22)], b), ([(5.4, -22), (7.4, -21), (7.4, -19), (7.2, 8)], w), ([(7.2, 8), (9.6, 9), (9.6, 12), (9.4, 40)], b), ([(9.4, 40), (11.6, 41), (11.8, 48), (10, 49), (9, 46), (0, 46)], b)): o = turn(p, m, sm=False); o.rotation_euler = (0, pi / 2, 0); o.parent = e
            orb(5.5, b, (0, 0, 52)); [tube([(0, 0, 50), (10 * math.cos(a), 10 * math.sin(a), 34), (20 * math.cos(a), 20 * math.sin(a), 16), (29 * math.cos(a), 29 * math.sin(a), 0)], [2.4, 2.2, 2, 1.6], w) for a in (-.6, -.6 + 2 * pi / 3, -.6 + 4 * pi / 3)]; rock(sr, (44, 36, 3), (0, 0, -1), 3)
        if i == 3: rock(sr, (42, 34, 10), seed=4); crystals(glass('am', '#9a6be0', .05, .8, .2), [(0, 4, 88, 13, 0, .05), (20, 0, 60, 10, .1, .28), (-20, 0, 66, 10.5, .06, -.24), (4, -14, 40, 8, .25, .05), (33, -6, 32, 7, .15, .5), (-33, -8, 36, 7, .15, -.45)])
        if i == 4: rock(sr, (50, 42, 15), seed=5, flat=.5); man('n', en, G(), (0, 0, 7), 1.14)
        if i == 5:
            b = BR(); turn([(0, 0), (25, 0), (26, 3), (15, 8), (5, 13), (4, 20), (6, 24), (0, 26)], b); c = (0, 0, 60)
            for rx, ry, r in ((pi / 2, 0, 35), (.35, .2, 32), (1.1, .8, 29.5), (1.9, -.5, 27)): o = tube([(r * math.cos(t), r * math.sin(t), 0) for t in np.linspace(0, 2 * pi, 40)], 1.5, b, c); o.rotation_euler = (rx, ry, 0)
            orb(12, en, c); tube([(0, 0, -38), (0, 0, -12), (0, 0, 12), (0, 0, 38)], .9, b, c).rotation_euler = (0, .4, 0); [orb(2.6, s, (c[0] + r * math.cos(a), -r * .6 * math.sin(a), c[2] + r * .5 * math.sin(a))) for r, a in ((30, .4), (28, 2.5), (31, 4.2))]
GEM = dict(meadow='#1fa37a', desert='#e08a2c', ocean='#2489d6', ice='#6fb7e6', ember='#d3303a', night='#7a55d6', gold='#ffc53a')
def tile(z):
    """A square jewel in a bevelled setting, turned on its corner."""
    def block(s, h0, h1, r, bev, m, top=None):
        pts = [(sx * (s - r) + r * math.cos(a), sy * (s - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for a in np.linspace(a0, a0 + pi / 2, 14)]; n = len(pts); rings = [(1, h0), (1, h1 - bev), *[(1 - (bev * (1 - math.cos(t))) / s, h1 - bev + bev * math.sin(t)) for t in np.linspace(.2, pi / 2, 7)]]
        if top: rings += [(1 - (bev + 2.2) / s, h1), (1 - (bev + 4) / s, h1 - top)]
        v = [(x * k, y * k, zz) for k, zz in rings for x, y in pts]; R = len(rings); f = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(R - 1) for i in range(n)] + [[(R - 1) * n + i for i in range(n)]]; o = mesh('blk', v, f, 35); return put(o, m, rot=(0, 0, pi / 4))
    c = GEM[z]; gold = z == 'gold'; n = N('gem'); k = srgb(c); k = k if len(k) == 4 else (*k, 1); n.b.inputs['Emission Color'].default_value = k
    gem = plain2(n, c, Roughness=.16, Coat_Weight=1.0, Coat_Roughness=.04, Subsurface_Weight=.35, Subsurface_Scale=6.0, Emission_Strength=.55 if gold else .06); d = [x * .32 for x in k[:3]]; e = N('edge'); e.b.inputs['Base Color'].default_value = (*d, 1); side = e.set(Roughness=.3, Coat_Weight=.6, Coat_Roughness=.1).m if not gold else gilt('Gilt', '#e8a92e', '#8a5a14', .3)
    block(39, 0, 13, 9, 3, side); block(35.5, 12, 18.5, 7, 3.6, gem, top=1.1)
if __name__ == '__main__':
    from heirloom_sprites import rig
    out, px, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    for nme in sys.argv[4:]:
        s = reset(); t = nme.startswith('tile-'); rng = np.random.default_rng(4)
        tile(nme[5:]) if t else P(nme); bpy.ops.mesh.primitive_plane_add(size=1500); bpy.context.object.is_shadow_catcher = True
        rig(s, px, spp, *((42, 7, 124) if t else (30, 42, 142))); s.view_settings.exposure = -.2;
        if t: s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.view_settings.exposure = -.95
        s.render.filepath = f'{os.path.abspath(out)}/{nme}.png'; bpy.ops.render.render(write_still=True)
