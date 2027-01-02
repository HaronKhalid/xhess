"""python packh.py <public dir> <set..>: sprite sheets from out/h3, 320 px cells plus a small copy."""
import sys; from PIL import Image, ImageEnhance; import numpy as np
from post import fade, finish
pub=sys.argv[1]
for st in sys.argv[2:]:
    sh=Image.new('RGBA',(1920,640))
    for r,c in enumerate('wb'):
        for i,k in enumerate('kqrbnp'):
            im=Image.open(f'out/h3/{st}/{c}{k}.png').convert('RGBA')
            z = 1.1 if st in ('wizard', 'ottoman', 'islamic', 'mughal') else (1.2 if k == 'p' else 1.04 if k == 'k' else 1.08) if st == 'carved' else 1  # enlarged about the middle of the foot, which stays where it is
            if z > 1: w = im.width; im = im.resize((round(w * z),) * 2, 3); x, y = round(w * (z - 1) * .5), round(w * (z - 1) * .76); im = im.crop((x, y, x + w, y + w))
            a=np.asarray(im).astype('f4')
            if c=='w' and st in('tournament','rosewood'): l=a[...,:3].mean(-1,keepdims=True); a[...,:3]=np.clip(l+(a[...,:3]-l)*(.78 if st=='tournament' else 1.0),0,255); a[...,:3]=255*(a[...,:3]/255)**.86
            sd=(a[...,:3].max(-1)<60)&(a[...,3]<240); a[...,3]=np.where(sd,np.clip(a[...,3]*1.7-26,0,235),a[...,3])
            sh.paste(fade(Image.fromarray(a.astype('u1'))),(i*320,r*320))
    sh.save(f'{pub}/pieces/{st}.webp',quality=88,method=4); sh.resize((864,288),3).save(f'{pub}/pieces/{st}-small.webp',quality=86,method=4)
