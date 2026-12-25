import bpy, sys, math, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import model
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.use_denoising = True; s.cycles.max_bounces = 8
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    return s
def light(name, loc, size, power, target=(0, 0, 35), color=(1, 1, 1)):
    from mathutils import Vector
    l = bpy.data.lights.new(name, 'AREA'); l.size = size; l.energy = power; l.color = color; o = bpy.data.objects.new(name, l); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
def studio(s, elev=28):
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .8, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .42
    light('key', (-150, -170, 260), 110, 2.6e6, color=(1, .95, .88)); light('rim', (190, 120, 170), 90, 1.3e6, color=(.86, .92, 1)); light('strip', (-190, -60, 70), 60, 4.5e5)
def camera(s, scale, elev=28, z=40):
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = scale; o = bpy.data.objects.new('c', c); e = math.radians(elev)
    o.location = (0, -400 * math.cos(e), z + 400 * math.sin(e)); o.rotation_euler = (math.pi / 2 - e, 0, 0); c.clip_end = 2000; bpy.context.collection.objects.link(o); s.camera = o
