"""python frames.py <name> [px]: a framed board, lit like a real one. The eight squares fill 90% of the picture; the frame is the other 5% on each side."""
from render import *; import timber; from timber import timber as tb; from mats import marble
name = sys.argv[1]; px = int(sys.argv[2]) if len(sys.argv) > 2 else 1600
W = {  # light squares, dark squares, frame, inlay line
 'heirloom': (lambda: tb('l', ['#ecd3a2', '#cfac76', '#9a7548'], 0, island=True, rough=.5, tone=.25), lambda: tb('d', ['#54544a', '#3a3a33', '#1c1c18'], 0, island=True, rough=.5, tone=.25), lambda: tb('f', ['#45453d', '#2f2f29', '#161613'], 0, rough=.46, warp=.8), '#c79a48'),
 'walnut': (lambda: tb('l', ['#e6c795', '#c89f67', '#94693a'], 0, island=True, rough=.42, tone=.25), lambda: tb('d', ['#7d5233', '#58351d', '#2c180b'], 0, island=True, rough=.42, tone=.25), lambda: tb('f', ['#63402a', '#452917', '#21120a'], 0, rough=.38, warp=.8), '#d3ad6a'),
 'rosewood': (lambda: tb('l', ['#ecd2a4', '#cfa874', '#9b6f42'], 0, island=True, rough=.34, coat=.3, tone=.25), lambda: tb('d', ['#7c3322', '#4f1a0f', '#200906'], 0, island=True, rough=.34, coat=.3, tone=.25), lambda: tb('f', ['#5e2418', '#3c130b', '#190604'], 0, rough=.3, coat=.35, warp=.8), '#d0a252'),
 'stone': (lambda: marble('l', '#d9d6ce', '#a9a7a2', '#cbc8c0', .32, .8), lambda: marble('d', '#666c70', '#8d9397', '#5b6165', .32, .8, w0=.01), lambda: marble('f', '#3a3d40', '#6b6f73', '#323538', .28, .5, w0=.008), '#b9b2a2')}
l, d, f, line = W[name]; s = reset(); s.cycles.samples = 32; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('T', 4)); s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (1, .99, .97, 1); b.inputs[1].default_value = .56; light('key', (-420, 420, 700), 420, 8.0e6, color=(1, .97, .92), target=(0, 0, 0))
l, d, f = l(), d(), f(); N8 = 50; H = 200; F = H / 9  # frame width: 5% of the whole
def slab(loc, size, mat, i, bev=.5, rotz=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.rotation_euler.z = rotz; m = o.modifiers.new('b', 'BEVEL'); m.width = bev; m.segments = 3; shade(o, 40); o.data.materials.append(mat); o.pass_index = i; return o
from model import shade, mesh
if name == 'stone':
    for m in (l, d):  # shift the veins on every square
        t = m.node_tree; g = t.nodes.new('ShaderNodeObjectInfo'); n = t.nodes.new('ShaderNodeTexWhiteNoise'); n.noise_dimensions = '1D'; t.links.new(g.outputs['Object Index'], n.inputs['W']); k = t.nodes.new('ShaderNodeVectorMath'); k.operation = 'SCALE'; k.inputs['Scale'].default_value = 700; t.links.new(n.outputs['Color'], k.inputs[0]); a = t.nodes.new('ShaderNodeVectorMath'); co = [x for x in t.nodes if x.type == 'TEX_COORD'][0]; old = [q.to_socket for q in co.outputs['Object'].links]; t.links.new(co.outputs['Object'], a.inputs[0]); t.links.new(k.outputs[0], a.inputs[1]); [t.links.new(a.outputs[0], o) for o in old]
for r in range(8):
    for c in range(8): slab(((c - 3.5) * N8, (3.5 - r) * N8, -5), (N8 - .1, N8 - .1, 10), d if (r + c) % 2 else l, r * 8 + c + 1, .35)
gold = timber.plain('inlay', line, .4, Metallic=.6)
for i in range(4):  # mitred rails with a raised edge, and a thin inlay beside the squares
    a = i * math.pi / 2; o = H + .9; q = H + F; h0, h1 = 2.2, 4.4; pr = [(o, 0), (o, h0 - .6), (o + .8, h0), (q - 4.6, h1), (q - 1.6, h1 - .4), (q - .2, h1 - 2.2), (q, -6)]; n = len(pr)
    v = [(-y, -y, z) for y, z in pr] + [(y, -y, z) for y, z in pr]; fc = [[j, j + 1, n + j + 1, n + j] for j in range(n - 1)]; m = mesh('rail', v, fc, 30); m.data.materials.append(f); m.rotation_euler.z = a; m.pass_index = 90 + i
    x = slab((0, 0, -.2), (2 * H + 1.8, .9, 1.6), gold, 0, .15); x.location = ((H + .45) * math.sin(a), -(H + .45) * math.cos(a), -.2); x.rotation_euler.z = a
camera(s, 2 * (H + F), 90, 0); s.camera.location = (0, 0, 500); s.camera.rotation_euler = (0, 0, 0); s.render.resolution_x = s.render.resolution_y = px; s.render.image_settings.file_format = 'PNG'; s.render.filepath = os.path.abspath(f'out/frame_{name}.png'); bpy.ops.render.render(write_still=True)
