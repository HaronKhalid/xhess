"""python packf.py <public dir> <name..>: cuts a rendered board into its squares and its frame."""
import sys; from PIL import Image; import numpy as np
for n in sys.argv[2:]:
    im=Image.open(f'out/frame_{n}.png').convert('RGB'); w=im.width;
    if n=='stone':  # quieter veins, so the pieces stand out
        b=np.asarray(im).astype('f4'); k=b.mean(-1,keepdims=True)>168; b=np.where(k,b*.5+np.array([226,221,210])*.5,b); im=Image.fromarray(b.astype('u1'))
    m=round(w*.05); im.crop((m,m,w-m,w-m)).resize((1200,1200),3).save(f'{sys.argv[1]}/boards/{n}.webp',quality=82,method=4)
    a=np.asarray(im).copy(); k=m+round(w*.004); a[k:-k,k:-k]=a[k-3,k-3]; Image.fromarray(a).save(f'{sys.argv[1]}/boards/{n}-frame.webp',quality=84,method=4)
