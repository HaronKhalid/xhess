from render import *; import mats
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('out/set.blend')); s = bpy.context.scene; s.cycles.samples = 64; s.render.resolution_x = s.render.resolution_y = 224; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('T', 2)); s.view_settings.look = 'AgX - Punchy'
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.8, .86, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .12
light('key', (-130, -170, 190), 70, 1.0e6, color=(1, .94, .86)); light('rim', (150, 90, 140), 60, 1.3e6, color=(.85, .92, 1)); light('strip', (-160, 40, 90), 40, 5e5)
bpy.ops.mesh.primitive_plane_add(size=1400, location=(0, 260, 0), rotation=(math.radians(68), 0, 0)); back = bpy.context.object; back.data.materials.append(mats.plain('back', '#3b4046', .8))
bpy.ops.mesh.primitive_plane_add(size=1400); fl = bpy.context.object; fl.data.materials.append(mats.plain('floor', '#3b4046', .8))
O = {k: bpy.data.objects[n] for k, n in dict(k='King', q='Queen', r='Rook', b='Bishop', n='Knight', p='Pawn').items()}
top = dict(p=48, n=64, r=54, b=71, q=81, k=95)
for lvl, k, st, i in [(1, 'p', 'tournament', 0), (2, 'n', 'rosewood', 0), (3, 'r', 'tournament', 0), (4, 'b', 'rosewood', 1), (5, 'q', 'marble', 0), (6, 'n', 'tournament', 1), (7, 'k', 'metal', 1), (8, 'k', 'metal', 0)]:
    for q in O.values(): q.hide_render = q is not O[k]
    o = O[k]; o.data.materials.clear(); o.data.materials.append(mats.SETS[st][i]()); o.rotation_euler = (0, 0, math.radians(22 if k == 'n' else 12))
    s.view_settings.exposure = .55 if i else .05
    t = top[k]; span = max(40, t * .62 + 10); camera(s, span * 1.06, 10, t - span * .42); s.render.filepath = os.path.abspath(f'out/bots/{lvl}.png'); bpy.ops.render.render(write_still=True)
