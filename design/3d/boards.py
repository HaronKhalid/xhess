"""Top-down board surfaces, 8 x 8, a8 at the top left (a light square)."""
from render import *; import mats, random
from mats import *
B = {
 'walnut': (lambda: wood('l', ['#dcc096', '#d5b688', '#cba978', '#ad8757'], .42, along=0, coat=.15, k=.8), lambda: wood('d', ['#8a5f3e', '#795132', '#694427', '#4a2e1a'], .42, along=0, coat=.15, k=.8)),
 'rosewood': (lambda: wood('l', ['#dcc29c', '#d5b88e', '#cbab7e', '#ae8a5c'], .4, along=0, coat=.2, k=.8), lambda: wood('d', ['#84463a', '#74382d', '#632c22', '#421a13'], .4, along=0, coat=.2, k=.8)),
 'stone': (lambda: marble('l', '#e4e2dc', '#a4a5a8', '#d3d2ce', .3, .7), lambda: marble('d', '#737a80', '#a9aeb2', '#646b71', .3, .7, w0=.01)),
 'club': (lambda: plain('l', '#e9e6db', .7), lambda: plain('d', '#5c7f9e', .7)),
}
name = sys.argv[1]; s = reset(); w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 1.0; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.cycles.samples = 40; s.render.threads_mode = 'FIXED'; s.render.threads = 1
l, d = [f() for f in B[name]]; random.seed(4)
for m in (l, d):  # every square is its own piece of material
    if name != 'club':
        t = m.node_tree; info = t.nodes.new('ShaderNodeObjectInfo'); mul = t.nodes.new('ShaderNodeVectorMath'); mul.operation = 'ADD'; sc = t.nodes.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; sc.inputs['Scale'].default_value = 900
        comb = t.nodes.new('ShaderNodeCombineXYZ'); 
        for i in range(3): t.links.new(info.outputs['Random'], comb.inputs[i])
        t.links.new(comb.outputs[0], sc.inputs[0]); co = [n for n in t.nodes if n.type == 'TEX_COORD'][0]
        old = [(k.to_socket) for k in co.outputs['Object'].links]; t.links.new(co.outputs['Object'], mul.inputs[0]); t.links.new(sc.outputs[0], mul.inputs[1])
        for o in old: t.links.new(mul.outputs[0], o)
        v = t.nodes.new('ShaderNodeHueSaturation'); mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .93; mr.inputs[4].default_value = 1.06; t.links.new(info.outputs['Random'], mr.inputs[0]); t.links.new(mr.outputs[0], v.inputs['Value'])
        bc = m.node_tree.nodes['Principled BSDF'].inputs['Base Color']; src = bc.links[0].from_socket; t.links.new(src, v.inputs['Color']); t.links.new(v.outputs[0], bc)
for r in range(8):
    for f in range(8):
        bpy.ops.mesh.primitive_plane_add(size=50, location=((f - 3.5) * 50, (3.5 - r) * 50, 0)); o = bpy.context.object; o.data.materials.append(d if (r + f) % 2 else l)
camera(s, 400, 90, 0); s.camera.location = (0, 0, 300); s.camera.rotation_euler = (0, 0, 0)
s.render.resolution_x = s.render.resolution_y = 1280; s.render.filepath = os.path.abspath(f'out/board_{name}.png'); bpy.ops.render.render(write_still=True)
