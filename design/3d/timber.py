"""Materials for the Heirloom set and boards. Wood is cut from a virtual log: growth rings around an off-centre pith, long fibres and open pores."""
import bpy; from mats import N, srgb, marble, plain, metal
def timber(name, cols, axis=2, pith=(34, 17), ring=4.2, rough=.42, fibre=1.0, coat=.18, warp=1.5, dirt=('#2a1c12', .75), tone=.35, island=False):
    """cols: early wood, late wood, pore line. axis is the direction of the grain."""
    n = N(name); n.co0 = n.co
    if island:  # every block is cut from another part of the log
        g = n.new('ShaderNodeObjectInfo'); c = n.new('ShaderNodeVectorMath', operation='SCALE'); w = n.new('ShaderNodeTexWhiteNoise', noise_dimensions='1D'); n.link(g.outputs['Object Index'], w.inputs['W']); n.link(w.outputs['Color'], c.inputs[0]); c.inputs['Scale'].default_value = 420; a = n.new('ShaderNodeVectorMath', operation='ADD'); n.link(n.co, a.inputs[0]); n.link(c.outputs[0], a.inputs[1]); n.rand = w.outputs['Value']; co = a.outputs[0]
    else: co = n.co
    sc = lambda along, across: n.scale([along if i == axis else across for i in range(3)], co)
    big = n.noise(sc(.012, .03), 1, 3, .5); big2 = n.noise(sc(.02, .05), 1.3, 2, .5)
    s = n.new('ShaderNodeSeparateXYZ'); n.link(n.co if not island else co, s.inputs[0]); cross = [i for i in range(3) if i != axis]
    def m(op, a, b=None, v=None):
        q = n.new('ShaderNodeMath', operation=op); n.link(a, q.inputs[0])
        if b is not None: n.link(b, q.inputs[1])
        elif v is not None: q.inputs[1].default_value = v
        return q.outputs[0]
    def off(ax, d, nz):
        a = s.outputs[ax]
        if island: a = m('MODULO', a, v=90.0)
        return m('ADD', m('SUBTRACT', a, v=d), m('MULTIPLY', m('SUBTRACT', nz, v=.5), v=warp * 9))
    x, y = off(cross[0], pith[0], big), off(cross[1], pith[1], big2); r = m('SQRT', m('ADD', m('MULTIPLY', x, x), m('MULTIPLY', y, y))); ph = m('FRACT', m('DIVIDE', r, v=ring))
    base = n.ramp(ph, [(0, cols[0]), (.35, cols[0]), (.86, cols[1]), (1, cols[0])]); fib = n.noise(sc(.03, 2.6 * fibre), 1, 5, .7); pore = n.noise(sc(.045, 4.2 * fibre), 1, 3, .6)
    c = n.mix(base, n.ramp(fib, [(.32, cols[1]), (.66, '#ffffff')]), .8, 'MULTIPLY'); c = n.mix(c, n.ramp(pore, [(.36, cols[2]), (.47, '#ffffff')]), .75, 'MULTIPLY'); c = n.mix(c, n.ramp(n.noise(sc(.01, .02), 1.6, 4), [(.3, '#b9ab9c'), (.7, '#ffffff')]), tone, 'MULTIPLY')
    if island: h = n.new('ShaderNodeHueSaturation'); q = n.new('ShaderNodeMapRange'); q.inputs[3].default_value = .86; q.inputs[4].default_value = 1.1; n.link(n.rand, q.inputs[0]); n.link(q.outputs[0], h.inputs['Value']); n.link(c, h.inputs['Color']); c = h.outputs[0]
    if dirt: ao = n.new('ShaderNodeAmbientOcclusion', Distance=9.0); ao.samples = 8; c = n.mix(c, n.ramp(ao.outputs['AO'], [(.35, dirt[0]), (.95, '#ffffff')]), dirt[1], 'MULTIPLY')
    n.link(c, n.b.inputs['Base Color']); n.bump(fib, .12, .12); return n.set(Roughness=rough, Coat_Weight=coat, Coat_Roughness=.28).m
def gilt(name, col='#d9a441', worn='#6b4a1e', rough=.34):
    """Leaf that has rubbed thin: bright on the edges, brown in the hollows."""
    n = N(name); ao = n.new('ShaderNodeAmbientOcclusion', Distance=3.0); ao.samples = 8; a = n.ramp(ao.outputs['AO'], [(.3, worn), (.85, col)]); t = n.ramp(n.noise(n.co, .5, 6, .65), [(.36, worn), (.5, '#ffffff')]); n.link(n.mix(a, t, .45, 'MULTIPLY'), n.b.inputs['Base Color']); n.bump(n.noise(n.co, .9, 5), .08, .2); return n.set(Metallic=.92, Roughness=rough).m
OAK = ['#c9ad86', '#a38460', '#6b5138']; COAL = ['#57524b', '#3d3934', '#1b1815']
SETS = {  # white side, black side: (body, details, exposure)
 'tournament': ((lambda: timber('Limed oak', ['#f0dcb6', '#cdaa7c', '#8d6b48']), lambda: gilt('Gilt'), .12), (lambda: timber('Bog oak', ['#5f574f', '#3f3933', '#1b1714'], dirt=('#0d0a08', .8)), lambda: gilt('Gilt dark', '#d09a3a'), .25)),
 'rosewood': ((lambda: timber('Maple', ['#ecd6ae', '#d3b483', '#9c7748'], rough=.3, coat=.35), lambda: gilt('Gilt'), -.05), (lambda: timber('Rosewood', ['#8a3a22', '#55200f', '#200b06'], rough=.28, coat=.45, dirt=('#1a0805', .7)), lambda: gilt('Gilt dark'), .2)),
 'club': ((lambda: plain('Ivory', '#eadfc4', .36, Subsurface_Weight=.15, Subsurface_Scale=3.0), lambda: plain('Felt red', '#8e2f2b', .5), -.1), (lambda: plain('Black', '#16161a', .33), lambda: plain('Felt red', '#a13a33', .5), .35)),
 'marble': ((lambda: marble('Carrara', '#f1efea', '#85888f', '#d6d5d2', rough=.2), lambda: gilt('Gilt'), -.1), (lambda: marble('Marquina', '#121316', '#b6ada0', '#1f2024', rough=.18, w0=.007, s=.8), lambda: gilt('Gilt dark'), .35)),
 'metal': ((lambda: metal('Pewter', '#c9ccd0', .33), lambda: gilt('Gilt'), -.05), (lambda: metal('Gunmetal', '#4b4a4e', .36), lambda: gilt('Copper', '#c9713c', '#4a2413'), .35)),
}
