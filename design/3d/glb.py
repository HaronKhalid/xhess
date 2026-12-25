from render import *
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('out/set.blend')); m = bpy.data.materials.new('Boxwood'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.7, .45, .2, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .32
for i, n in enumerate(['King', 'Queen', 'Bishop', 'Knight', 'Rook', 'Pawn']):
    o = bpy.data.objects[n]; o.data.materials.clear(); o.data.materials.append(m); o.location.x = (i - 2.5) * 48; bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    if n == 'Knight': d = o.modifiers.new('d', 'DECIMATE'); d.ratio = .25
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=os.path.abspath('out/xhess-staunton-set.glb'), export_format='GLB', export_apply=True, export_yup=True)
