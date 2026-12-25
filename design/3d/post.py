import numpy as np; from PIL import Image
def fade(im):
    """Lets the baked shadow die out before the edge of the picture. Dark, half-clear pixels are shadow; the piece itself is solid."""
    a = np.asarray(im).astype(float); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; x = x / w; y = y / h
    m = np.clip((.985 - x) / .2, 0, 1) * np.clip((x - .015) / .15, 0, 1) * np.clip((.985 - y) / .06, 0, 1) * np.clip((y - .3) / .3, 0, 1)
    al = a[..., 3] / 255; shadow = np.clip((.97 - al) / .25, 0, 1) * (a[..., :3].max(-1) < 60)
    a[..., 3] = 255 * al * (1 - shadow * (1 - m * .85)); return Image.fromarray(a.round().astype('uint8'), 'RGBA')

def finish(im, white, lift=.8):
    """Fade the shadow at the frame edge and lay a fine contour behind the solid piece, dark for white and pale for black."""
    import numpy as np
    from PIL import Image, ImageFilter
    im = fade(im)
    if white:  # lift the pale materials, highlights least
        r, g, b, a = im.split(); up = lambda v: int(255 * (v / 255) ** lift); im = Image.merge('RGBA', [c.point(up) for c in (r, g, b)] + [a])
    k = 4; big = im.size[0] * k
    solid = im.getchannel('A').point(lambda a: 255 if a > 235 else 0)
    r = im.size[0] / 104 * (.62 if white else .5)
    ring = solid.resize((big // 2,) * 2, 3).filter(ImageFilter.GaussianBlur(r * 2)).point(lambda a: min(255, int(a * 2.4))).resize(im.size, 1)
    line = Image.new('RGBA', im.size, (62, 38, 20, 0) if white else (236, 226, 210, 0)); line.putalpha(ring.point(lambda a: int(a * (.62 if white else .26))))
    return Image.alpha_composite(line, im)
