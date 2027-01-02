"""python packw.py <render dir> <public dir>"""
import sys,glob,os; from PIL import Image
for f in glob.glob(sys.argv[1]+'/*.png'):
    n=os.path.basename(f)[:-4]; im=Image.open(f).convert('RGBA'); t=n.startswith('tile'); im=im.resize((288,288) if t else (384,384),3); im.save(f'{sys.argv[2]}/scenery/{n}.webp',quality=86,method=4)
