"""python carved_sprites.py <out> <px> <samples> <pieces> [elevation]: the Carved set in pear wood and dark walnut."""
from render import *; import numpy as np; from timber import timber; from heirloom_sprites import rig
def load(k, scale=1.0):
    d = np.load(f'out/sculpt/carved_{k}.npz'); v, f = d['v'] * scale, d['f']; m = bpy.data.meshes.new(k); m.vertices.add(len(v)); m.vertices.foreach_set('co', v.ravel()); m.loops.add(f.size); m.loops.foreach_set('vertex_index', f.ravel()); m.polygons.add(len(f)); m.polygons.foreach_set('loop_start', np.arange(0, f.size, 3)); m.update(calc_edges=True); m.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    o = bpy.data.objects.new(k, m); bpy.context.scene.collection.objects.link(o); q = o.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = 5; return o
WOOD = {'w': (lambda: timber('Pear', ['#dba870', '#bd8550', '#8a5730'], ring=5.5, rough=.38, coat=.22, warp=1.2, tone=.2, dirt=('#4a2510', .85)), .12), 'b': (lambda: timber('Walnut', ['#6b4430', '#472a1b', '#22120a'], ring=5.5, rough=.36, coat=.25, warp=1.2, tone=.25, dirt=('#170b05', .85)), .2)}
if __name__ == '__main__':
    out, px, spp, ks = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; el = float(sys.argv[5]) if len(sys.argv) > 5 else 38
    s = reset(); rig(s, px, spp, el); bpy.ops.mesh.primitive_plane_add(size=1200); bpy.context.object.is_shadow_catcher = True
    for c, (mk, ex) in WOOD.items():
        if c not in os.environ.get("SIDES", "wb"): continue
        m = mk(); s.view_settings.exposure = ex
        for k in ks: o = load(k); o.data.materials.append(m); s.render.filepath = f'{os.path.abspath(out)}/carved/{c}{k}.png'; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o)
