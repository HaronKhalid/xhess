"""python sprites.py <out> <px> <samples> <set...>"""
from render import *; import mats
out, px, spp, sets = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
E_, SQ, FR = 26, 80, 104
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('out/set.blend')); s = bpy.context.scene; s.cycles.samples = spp; s.render.film_transparent = True
s.cycles.use_adaptive_sampling = True; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('T', 4))
s.render.resolution_x = s.render.resolution_y = px; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.look = 'AgX - Punchy'; s.view_settings.exposure = -.42
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.8, .86, 1, 1); bg.inputs[1].default_value = .2
light('key', (-95, -110, 300), 95, 1.15e6, color=(1, .95, .88)); light('rim', (170, 110, 150), 80, .95e6, color=(.88, .93, 1)); light('strip', (-190, -40, 60), 50, 2.6e5); light('low', (120, -190, 60), 60, .9e5)
bpy.ops.mesh.primitive_plane_add(size=900); bpy.context.object.is_shadow_catcher = True
camera(s, FR, E_, 27 / math.cos(math.radians(E_)))
O = {k: bpy.data.objects[n] for k, n in dict(k='King', q='Queen', r='Rook', b='Bishop', n='Knight', p='Pawn').items()}
for k, o in O.items(): model.for_board(o, k); o.rotation_euler = (0, 0, math.radians(0 if k != 'n' else 14))
for st in sets:
    for c, mk in zip('wb', mats.SETS[st]):
        m = mk(); s.view_settings.exposure = -.1 if c == 'w' else .5
        for k, o in O.items():
            if os.environ.get('ONLY') and k not in os.environ['ONLY']: continue
            for q in O.values(): q.hide_render = q is not o
            o.data.materials.clear(); o.data.materials.append(m); s.render.filepath = f'{os.path.abspath(out)}/{st}/{c}{k}.png'; bpy.ops.render.render(write_still=True)
