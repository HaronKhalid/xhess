from render import *
os.makedirs('out', exist_ok=True); reset()
for k in 'kqrbnp':
    o = model.ALL[k](); o.name = o.data.name = dict(k='King', q='Queen', r='Rook', b='Bishop', n='Knight', p='Pawn')[k]
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('out/set.blend'))
