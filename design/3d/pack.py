import sys, os, numpy as np; from PIL import Image; from post import finish
src, P = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
for d in ('pieces', 'boards', 'bots'): os.makedirs(f'{P}/{d}', exist_ok=True)
for st in ('tournament', 'rosewood', 'club', 'marble', 'metal', 'wizard', 'ottoman', 'islamic', 'mughal'):
    for cell, suf, q in ((256, '', 90), (72, '-small', 88)):
        a = Image.new('RGBA', (cell * 6, cell * 2))
        for r, c in enumerate('wb'):
            for i, k in enumerate('kqrbnp'):
                im = finish(Image.open(f'{src}/{st}/{c}{k}.png').convert('RGBA'), c == 'w', .92 if st in ('wizard', 'ottoman') else .8)
                if st == 'tournament' and c == 'w': R, G, B, A = im.split(); im = Image.merge('RGBA', (R, G.point(lambda v: int(v * .985)), B.point(lambda v: int(v * .94)), A))  # warmer than the ivory set
                a.paste(im.resize((cell, cell), 3), (i * cell, r * cell))
        a.save(f'{P}/pieces/{st}{suf}.webp', quality=q, alpha_quality=90, method=6)
def calm(b, im):
    """Veined stone is halved in contrast, and its light squares toned down, so pale pieces stay clear on it."""
    if b != 'stone': return im
    a = np.asarray(im).astype(float)
    for y in range(8):
        for x in range(8):
            s = a[y * 160:y * 160 + 160, x * 160:x * 160 + 160]; s[:] = (s.mean((0, 1)) + (s - s.mean((0, 1))) * .45) * (1 if (x + y) % 2 else .82)
    return Image.fromarray(a.clip(0, 255).astype('uint8'))
for b in ('walnut', 'rosewood', 'stone', 'club'): calm(b, Image.open(f'out/board_{b}.png').convert('RGB')).save(f'{P}/boards/{b}.webp', quality=80, method=6)
# Flat board, made for the 2D sets.
Image.fromarray(np.array([[(225, 227, 221) if (x + y) % 2 == 0 else (104, 138, 122) for x in range(8)] for y in range(8)], 'uint8')).resize((640, 640), 0).save(f'{P}/boards/sage.webp', lossless=True)
for i in range(1, 9):
    if os.path.exists(f'out/bots/{i}.png'): Image.open(f'out/bots/{i}.png').convert('RGB').save(f'{P}/bots/{i}.webp', quality=88, method=6)
