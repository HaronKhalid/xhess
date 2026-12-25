import bpy
def srgb(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(((x + .055) / 1.055) ** 2.4 if x > .04 else x / 12.92 for x in c) + (1,)
class N:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.b = s.t.nodes['Principled BSDF']; s.co = s.t.nodes.new('ShaderNodeTexCoord').outputs['Object']
    def new(s, k, **a):
        n = s.t.nodes.new(k)
        for i, v in a.items():
            if hasattr(n, i): setattr(n, i, v)
            else: n.inputs[i.replace('_', ' ')].default_value = v
        return n
    def link(s, a, b): s.t.links.new(a, b)
    def scale(s, v, src=None, rot=(0, 0, 0)):
        n = s.new('ShaderNodeMapping'); n.inputs['Scale'].default_value = v; n.inputs['Rotation'].default_value = rot; s.link(src or s.co, n.inputs[0]); return n.outputs[0]
    def noise(s, vec, scale, detail=6, rough=.6, dist=0): n = s.new('ShaderNodeTexNoise', Scale=scale, Detail=detail, Roughness=rough, Distortion=dist); s.link(vec, n.inputs['Vector']); return n.outputs[0]
    def ramp(s, f, stops):
        n = s.new('ShaderNodeValToRGB'); e = n.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for x, (p, c) in zip(e, stops): x.position = p; x.color = srgb(c)
        s.link(f, n.inputs[0]); return n.outputs[0]
    def mix(s, a, b, f, mode='MIX'):
        n = s.new('ShaderNodeMix', data_type='RGBA', blend_type=mode); ins = [i for i in n.inputs if i.enabled]
        n.inputs[0].default_value = f if isinstance(f, (int, float)) else 0
        if not isinstance(f, (int, float)): s.link(f, n.inputs[0])
        s.link(a, n.inputs[6]); s.link(b, n.inputs[7]); return n.outputs[2]
    def bump(s, h, k, d=.2): n = s.new('ShaderNodeBump', Strength=k, Distance=d); s.link(h, n.inputs['Height']); s.link(n.outputs[0], s.b.inputs['Normal'])
    def set(s, **a):
        for k, v in a.items(): s.b.inputs[k.replace('_', ' ')].default_value = v
        return s
def wood(name, cols, rough=.3, along=2, coat=.35, k=1.0):
    n = N(name); v = [1, 1, 1]; v[along] = .06; vec = n.scale(v)
    warp = n.noise(vec, .055 * k, 3, .5, 1.2); g = n.ramp(warp, [(.28, cols[0]), (.45, cols[1]), (.56, cols[2]), (.72, cols[1])])
    rings = n.new('ShaderNodeTexWave', Scale=.09 * k, Distortion=5.0, Detail=3); rings.bands_direction = 'X'; n.link(vec, rings.inputs['Vector'])
    r = n.ramp(rings.outputs[1], [(.0, cols[3]), (.35, '#ffffff')]); c = n.mix(g, r, .30, 'MULTIPLY')
    v2 = [1, 1, 1]; v2[along] = .035; pores = n.noise(n.scale(v2), 1.6 * k, 4, .7); p = n.ramp(pores, [(.36, cols[3]), (.5, '#ffffff')]); c = n.mix(c, p, .42, 'MULTIPLY')
    n.link(c, n.b.inputs['Base Color']); n.bump(pores, .06, .1); return n.set(Roughness=rough, Coat_Weight=coat, Coat_Roughness=.16).m
def marble(name, base, vein, soft, rough=.14, s=1.0, w0=.018):
    n = N(name); a = n.noise(n.co, .035 * s, 8, .62, 2.2); w = n.new('ShaderNodeMath', operation='ABSOLUTE'); q = n.new('ShaderNodeMath', operation='SUBTRACT'); q.inputs[1].default_value = .5; n.link(a, q.inputs[0]); n.link(q.outputs[0], w.inputs[0])
    veins = n.ramp(w.outputs[0], [(0, vein), (w0, soft), (w0 * 3.6, base)]); cloud = n.ramp(n.noise(n.co, .02 * s, 4), [(.3, soft), (.62, '#ffffff')])
    n.link(n.mix(veins, cloud, .35, 'MULTIPLY') if base[1] > '8' else veins, n.b.inputs['Base Color']); return n.set(Roughness=rough, Coat_Weight=.4, Coat_Roughness=.05, Subsurface_Weight=.12 if base[1] > '8' else 0, Subsurface_Scale=2.0).m
def plain(name, col, rough, **a): return N(name).set(Base_Color=srgb(col), Roughness=rough, **a).m
def metal(name, col, rough): 
    n = N(name).set(Base_Color=srgb(col), Metallic=1.0, Roughness=rough); n.bump(n.noise(n.scale((.05, .05, 3)), 2.0, 3), .035, .1); return n.m
SETS = {
 'tournament': (lambda: wood('Boxwood', ['#f8e0ac', '#f3d498', '#ebc784', '#c4934f'], .30), lambda: wood('Ebony', ['#2a1d16', '#1d1410', '#140e0b', '#3a281c'], .30, coat=.3)),
 'rosewood': (lambda: wood('Maple', ['#f8ecd4', '#f4e4c6', '#eed9b4', '#d2b485'], .32), lambda: wood('Rosewood', ['#7a2f1c', '#5f2114', '#471710', '#2a0d08'], .25, coat=.55)),
 'club': (lambda: plain('Ivory', '#efe2c0', .34, Subsurface_Weight=.15, Subsurface_Scale=2.5), lambda: plain('Black', '#0c0c0e', .34)),
 'marble': (lambda: marble('White marble', '#f3f1ec', '#8d9096', '#d9d8d5'), lambda: marble('Black marble', '#0b0c0e', '#8f877a', '#17181b', w0=.006, s=.8)),
 'metal': (lambda: metal('Silver', '#dfe2e6', .24), lambda: metal('Bronze', '#5a3216', .30)),
}
