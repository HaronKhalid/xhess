"""python theme_sprites.py <out> <px> <samples> <set> [pieces]: paints the sculpted pieces and renders the board sprites, white side then black."""
from render import *; import mats, themed, numpy as np
out, px, spp, st = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; ks = sys.argv[5] if len(sys.argv) > 5 else 'kqrbnp'
s = reset(); s.cycles.samples = spp; s.render.film_transparent = True; s.cycles.use_adaptive_sampling = True; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('T', 4)); s.render.use_persistent_data = False
s.render.resolution_x = s.render.resolution_y = px; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.look = 'AgX - Punchy'
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.86, .9, 1, 1); bg.inputs[1].default_value = .3
light('key', (-95, -110, 300), 95, 1.15e6, color=(1, .95, .88)); light('rim', (170, 110, 150), 80, .95e6, color=(.88, .93, 1)); light('strip', (-190, -40, 60), 50, 2.6e5); light('low', (90, -200, 70), 70, 2.4e5)
bpy.ops.mesh.primitive_plane_add(size=900); bpy.context.object.is_shadow_catcher = True
EL = 38; camera(s, 104, EL, 27 / math.cos(math.radians(EL)))  # the same high camera as the Heirloom set
def painted():
    """One material for every paint: colour, metal and roughness come from the mesh, and hollows are darkened as on a hand-painted cast."""
    n = mats.N('painted'); a = n.new('ShaderNodeVertexColor', layer_name='Col'); b = n.new('ShaderNodeVertexColor', layer_name='Mat'); ao = n.new('ShaderNodeAmbientOcclusion', Distance=4.5); ao.samples = 6
    dirt = n.ramp(ao.outputs['AO'], [(.3, '#2a1a0e'), (.92, '#ffffff')] if st == 'wizard' else [(.25, '#6a5648'), (.8, '#ffffff')]); tone = n.ramp(n.noise(n.co, .16, 5), [(.32, '#8f7c66'), (.6, '#ffffff')] if st == 'wizard' else [(.3, '#dcd6cf'), (.65, '#ffffff')])
    n.link(n.mix(n.mix(a.outputs[0], dirt, .85, 'MULTIPLY'), tone, .5, 'MULTIPLY'), n.b.inputs['Base Color']); sep = n.new('ShaderNodeSeparateColor'); n.link(b.outputs[0], sep.inputs[0]); n.link(sep.outputs[0], n.b.inputs['Metallic']); n.link(sep.outputs[1], n.b.inputs['Roughness']); return n.set(Coat_Weight=.15, Coat_Roughness=.2).m
def load(k, side):
    d = np.load(f'out/sculpt/{st}_{k}.npz'); P = themed.PAINTS[st][side]; m = bpy.data.meshes.new(k); v, f = d['v'] * np.array([1.15, 1.15, 1], 'f4'), d['f']; m.vertices.add(len(v)); m.vertices.foreach_set('co', v.ravel()); m.loops.add(f.size); m.loops.foreach_set('vertex_index', f.ravel()); m.polygons.add(len(f)); m.polygons.foreach_set('loop_start', np.arange(0, f.size, 3)); m.update(calc_edges=True); m.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    rows = [P[str(n)] for n in d['names']]; col = np.array([mats.srgb(r[0]) for r in rows], 'f4')[d['m']]; mt = np.array([(r[1], r[2], 0, 1) for r in rows], 'f4')[d['m']]
    for name, data in (('Col', col), ('Mat', mt)): a = m.color_attributes.new(name, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', data.ravel())
    o = bpy.data.objects.new(k, m); bpy.context.collection.objects.link(o); m.materials.append(MAT); q = o.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = 2; return o
MAT = painted()
if __name__ == '__main__':
    for side, c in enumerate('wb'):
        if c not in os.environ.get('SIDES', 'wb'): continue
        s.view_settings.exposure = -.05 if c == 'w' else .45
        for k in ks: o = load(k, side); s.render.filepath = f'{os.path.abspath(out)}/{st}/{c}{k}.png'; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o)
