"""python theme_glb.py <set>: exports both sides of a themed set as one GLB, one material per paint."""
import sys; sys.argv.insert(1, 'out'); sys.argv[2:2] = ['64', '1']
from theme_sprites import *
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for side, c in enumerate(('White', 'Black')):
    M = {n: mats.plain(f'{c} {n}', r[0], r[2], Metallic=float(r[1])) for n, r in themed.PAINTS[st][side].items()}
    for i, k in enumerate(['k', 'q', 'b', 'n', 'r', 'p']):
        o = load(k, side); d = np.load(f'out/sculpt/{st}_{k}.npz'); m = o.data; m.materials.clear(); [m.materials.append(M[str(n)]) for n in d['names']]; m.polygons.foreach_set('material_index', np.median(d['m'][d['f']], axis=1).astype('i4'))
        for a in list(m.color_attributes): m.color_attributes.remove(a)
        q = o.modifiers.new('d', 'DECIMATE'); q.ratio = .16; o.name = f"{c} {dict(k='King', q='Queen', b='Bishop', n='Knight', r='Rook', p='Pawn')[k]}"; o.location = ((i - 2.5) * 52, side * 70, 0)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=os.path.abspath(f'out/xhess-{st}-set.glb'), export_format='GLB', export_apply=True, export_yup=True)
