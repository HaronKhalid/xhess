"""python heirloom_sprites.py <out> <px> <samples> <set> [pieces]: board sprites seen from 38 degrees above. The frame is 1.3 squares; a square is 80 mm."""
from render import *; import timber
out, px, spp, st = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; ks = sys.argv[5] if len(sys.argv) > 5 else 'kqrbnp'; EL = 38; SIN, COS = math.sin(math.radians(EL)), math.cos(math.radians(EL))
def rig(s, px, spp, el=EL, lift=27.0, span=104):
    """Camera and light. `lift` is how far the foot sits below the middle of the picture."""
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.use_denoising = True; s.cycles.samples = spp; s.cycles.max_bounces = 8; s.cycles.use_adaptive_sampling = True; s.render.film_transparent = True; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('T', 4)); s.render.resolution_x = s.render.resolution_y = px
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Punchy'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (.92, .95, 1, 1); b.inputs[1].default_value = .42
    light('key', (-130, 60, 330), 150, 1.9e6, color=(1, .95, .87)); light('fill', (60, -260, 200), 160, 5.5e5, color=(.95, .96, 1)); light('rim', (190, 150, 120), 90, 4.5e5, color=(.9, .95, 1))
    camera(s, span, el, lift / math.cos(math.radians(el)))
if __name__ == '__main__':
    bpy.ops.wm.open_mainfile(filepath=os.path.abspath('out/heirloom.blend')); s = bpy.context.scene; rig(s, px, spp); bpy.ops.mesh.primitive_plane_add(size=1200); bpy.context.object.is_shadow_catcher = True
    cols = {k: bpy.data.collections[k] for k in 'kqrbnp'}
    for c, (body, trim, ex) in zip('wb', timber.SETS[st]):
        if c not in os.environ.get('SIDES', 'wb'): continue
        a, g = body(), trim(); s.view_settings.exposure = ex
        for k in ks:
            for j, q in cols.items(): q.hide_render = j != k
            for o in cols[k].objects:
                m = o.data.materials
                if o.name.startswith('mixed'): m[0] = a; m[1] = g
                else: m.clear(); m.append(g if o.name.startswith('gilt') else a)
            s.render.filepath = f'{os.path.abspath(out)}/{st}/{c}{k}.png'; bpy.ops.render.render(write_still=True)
