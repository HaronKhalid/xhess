"""Draws the 2D piece sets as SVG sheets: python draw.py <out dir>. Columns K Q R B N P, white above black.
A piece lives in a 100 x 100 square inside a 130 x 130 cell. Half outlines give x as the distance from the middle and are mirrored."""
import re, sys, os, math
def segs(d):
    out = []
    for c, a in re.findall(r'([MLCQ])([^MLCQZ]*)', d):
        n = [float(x) for x in re.findall(r'-?\d*\.?\d+', a)]; p = list(zip(n[::2], n[1::2])); k = {'M': 1, 'L': 1, 'C': 3, 'Q': 2}[c]
        out += [(c, p[i:i + k]) for i in range(0, len(p), k)]
    return out
def half(d, mirror=True):
    """Mirrors a right-hand outline that starts and ends on the middle line."""
    s = segs(d); R = lambda p: f'{50 + p[0]:g},{p[1]:g}'; Lf = lambda p: f'{50 - p[0]:g},{p[1]:g}'
    o = ' '.join(c + ' '.join(map(R, p)) for c, p in s); ends = [p[-1] for _, p in s]
    for i in range(len(s) - 1, 0, -1) if mirror else (): c, p = s[i]; o += c + ' '.join(map(Lf, p[:-1][::-1] + [ends[i - 1]]))
    return o + ('Z' if mirror else '')
class Art:
    def __init__(s): s.e = []
    def shape(s, d, fill='f', shade=5.0, w=3.0): s.e.append(('shape', d, fill, shade, w)); return s
    def h(s, d, fill='f', shade=5.0, w=3.0): return s.shape(half(d), fill, shade, w)
    def line(s, d, col='o', w=2.4): s.e.append(('line', d, col, w)); return s
    def hl(s, d, col='o', w=2.4): L = ' '.join(c + ' '.join(f'{50 - x:g},{y:g}' for x, y in p) for c, p in segs(d)); return s.line(half(d, False) + ' ' + L, col, w)
    def dot(s, x, y, r, col='o'): s.e.append(('dot', x, y, r, col)); return s
    def pair(s, x, y, r, col='o'): return s.dot(50 - x, y, r, col).dot(50 + x, y, r, col)
    def ball(s, x, y, r, fill='f', w=3.0): return s.shape(f'M{x - r},{y} C{x - r},{y - r * .55} {x - r * .55},{y - r} {x},{y - r} C{x + r * .55},{y - r} {x + r},{y - r * .55} {x + r},{y} C{x + r},{y + r * .55} {x + r * .55},{y + r} {x},{y + r} C{x - r * .55},{y + r} {x - r},{y + r * .55} {x - r},{y}Z', fill, r * .35, w)
    def rings(s, y, xs, r=3.0, col='i', w=1.5):
        for x in xs: s.e.append(('ring', 50 + x, y, r, col, w)); s.dot(50 + x, y, 1.0, col)
        return s
    def svg(s, P, uid):
        o = []; defs = []
        for n, e in enumerate(s.e):
            if e[0] == 'shape':
                _, d, f, sh, w = e; i = f'{uid}{n}'; defs.append(f'<clipPath id="{i}"><path d="{d}"/></clipPath>'); fill, dark = P[f]
                o.append(f'<path d="{d}" fill="{dark if sh else fill}"/>' + (f'<g clip-path="url(#{i})"><path d="{d}" fill="{fill}" transform="translate({-sh:g} {-sh * .12:g})"/></g>' if sh else '') + (f'<path d="{d}" fill="none" stroke="{P["o"]}" stroke-width="{w}" stroke-linejoin="round"/>' if w else ''))
            elif e[0] == 'line': c = P[e[2]]; o.append(f'<path d="{e[1]}" fill="none" stroke="{c if isinstance(c, str) else c[0]}" stroke-width="{e[3]}" stroke-linecap="round" stroke-linejoin="round"/>')
            elif e[0] == 'dot': c = P[e[4]]; o.append(f'<circle cx="{e[1]:g}" cy="{e[2]:g}" r="{e[3]}" fill="{c if isinstance(c, str) else c[0]}"/>')
            else: c = P[e[4]]; o.append(f'<circle cx="{e[1]:g}" cy="{e[2]:g}" r="{e[3]}" fill="none" stroke="{c if isinstance(c, str) else c[0]}" stroke-width="{e[5]}"/>')
        return f'<defs>{"".join(defs)}</defs>' + ''.join(o)
FOOT = 'M0,77 L22,77 Q29.500,77 29.500,84 L29.500,88 Q29.500,90 27.500,90 L0,90'
def foot(a, f='f', w=0): k = w or 1; return a.h(FOOT if k == 1 else re.sub(r'29\.500', f'{29.5 * k:g}', FOOT.replace('27.500', f'{27.5 * k:g}').replace('22,', f'{22 * k:g},')), f)
HORSE = 'M29,78 C28,64 43,58 46,46 C41,51 35,51 30.500,56 C27,60.500 22,61 18,57.500 C14,54 14.500,49 17.500,45 C22,39 23.500,33 28,27.500 C30,25 32,23 34.500,21.500 L33.500,10.500 C38.500,11.500 42,14.500 44.500,17.500 C66,16 80,36 78,64 C77.700,69 77,74 75,78Z'
def cross(a, y, k=1.0, f='f'): p = lambda x, v: f'{x * k:g},{y + v * k:g}'; return a.h(f'M{p(0, 0)} L{p(2.8, 0)} L{p(2.3, 4.6)} L{p(7, 4.2)} L{p(7, 9.8)} L{p(2.3, 9.4)} L{p(2.8, 15)} L{p(0, 15)}', f, 0, 2.6)

# ---------- clean: the minimal everyday set ----------
def c_k():
    a = Art(); cross(a, 12); a.h('M0,33 C4,27.500 13,25 20.500,27.500 C32,31.500 34.500,44 27.500,54 C24,59 21.500,63 21,69 L24,78 L0,78'); a.line('M50,34 L50,56', w=2.6); a.hl('M0,57 C5,46 13,37 19,37.500 C25,38 26.500,45 22.500,51 C20,55 17.500,58 16.500,61', w=2.4); a.hl('M0,65.500 C8,65.500 15,66.500 21,69'); return foot(a)
def c_q():
    a = Art(); a.h('M0,25 L7.500,48 L17.500,24 L20,50 L34,32 L25.500,62 C24,66 23,71 24.500,78 L0,78'); a.hl('M0,60.500 C9,60.500 18,61.500 25,63.500').hl('M0,68.500 C8,68.500 16,69.500 23,71')
    for x, y in ((0, 21), (17.5, 20), (-17.5, 20), (34.5, 28.5), (-34.5, 28.5)): a.ball(50 + x, y, 4.6)
    return foot(a)
def c_r(): return foot(Art().h('M0,18 L6,18 L6,25 L13,25 L13,18 L23.500,18 Q25.500,18 25.500,20 L25.500,33 L18.500,40 L19.500,65 L25,78 L0,78').hl('M0,39.500 L18.500,39.500').hl('M0,65 L19.500,65'))
def c_b(): a = Art(); a.h('M0,18 C11,25 20,36 20,47.500 C20,53.500 17,58 12.500,61 L17,61 Q20,61 20,64 Q20,67 17,67 L11.500,67 C12.500,72 16,76 22,78 L0,78').ball(50, 14.5, 5); a.line('M56.500,30 L50,43', w=3).hl('M0,61 L12.500,61').hl('M0,67 L11.500,67'); return foot(a)
def horse(a, f='f'): a.shape(HORSE, f, 5.5); return a
def c_n(): a = horse(Art()); a.line('M54,24.500 C67,30 71.500,46 69.500,68', w=2.4).dot(35.5, 32.5, 2.7).dot(20.6, 50, 1.7).line('M20.500,55.600 L27,51.500', w=2.2).line('M46,46 C48.500,42 49,38.500 48.500,35', w=2.4); return foot(a)
def c_p(): a = Art(); a.h('M0,22 C8.200,22 14,27.800 14,35.500 C14,40.500 11.800,44 8.800,46.500 L14,46.500 Q17,46.500 17,49.500 Q17,52.500 14,52.500 L8.500,52.500 C9.500,64 14,72 22,78 L0,78').hl('M0,52.500 L8.500,52.500'); return foot(a, w=.94)

# ---------- wizard: helmets of enchanted armour ----------
def bust(a, f='c', neck='t'): return a.h('M0,58 L10,58 C22,60 29,67 30,79 L0,79', f).h('M0,57 L10,57 L13,65 L0,70', neck, 0, 2.4)
def visor(a, y, t='t'):
    a.h(f'M0,{y} L13.500,{y} C14,{y + 13} 9,{y + 21} 0,{y + 25}', t, 4, 2.6); a.hl(f'M0,{y + 6} L9.500,{y + 6}', w=4.2); a.line(f'M50,{y} L50,{y + 24}', w=2.4)
    for j in (12, 16): a.pair(4.6, y + j, 1.15)
    return a
def w_k(): a = bust(Art()); a.h('M0,27 C11,27 17,32 17,42 L15.500,58 L9,64 L0,64'); visor(a, 40); cross(a, 3, .92, 'g'); a.h('M0,18 L5.500,27 L12,16 L15,26 L23,17.500 L19,37 L0,38', 'g').dot(50, 32, 2, 'e').pair(10, 31, 1.7, 'e'); return foot(a)
def w_q():
    a = Art().h('M0,24 C17,24 23,38 23,52 C23,64 26,72 30,79 L0,79', 't'); a.hl('M22.500,60 C20,66 20,72 22,78', w=2); a.h('M0,58 L9,58 C17,61 19,70 18,79 L0,79', 'c', 4); a.h('M0,27 C10,27 14.500,33 14.500,42 L13,56 L7,62 L0,62'); visor(a, 41)
    a.h('M0,29 L16,30 L15,38 L0,38', 'g', 0, 2.6).h('M0,14 L4.600,23 L10,17.500 L12,25 L19.500,21 L16,31 L0,31', 'g', 3).ball(50, 11.5, 3.6, 'g', 2.6).dot(50, 25, 1.9, 'e'); return foot(a)
def w_r():
    a = Art().h('M0,16 L6,16 L6,23 L13,23 L13,16 L24,16 Q26,16 26,18 L26,31 L20,37 L21,66 L26,79 L0,79'); a.hl('M0,36.500 L20,36.500')
    for y, xs in ((44, (17, -17)), (52, (18,)), (60, (-18,))):
        for x in xs: a.line(f'M{50 + x - 2.5},{y} L{50 + x + 2.5},{y}', w=2)
    a.h('M0,40 L14,42 L14,55 C14,65 7,71 0,75', 't', 4).h('M0,45 L2.600,45 L2.600,51.500 L9.500,51.500 L9.500,56.500 L2.600,56.500 L2.600,68 L0,69.500', 'g', 0, 1.6); return foot(a)
def w_b(): a = bust(Art()); a.h('M0,36 L16,36 L14.500,56 L8,63 L0,63'); a.hl('M0,47 L10,47', w=4.4).line('M50,46 L50,61', w=2.6).pair(5, 53, 1.2).pair(5, 57, 1.2); a.h('M0,18 L4,9 C13,17 19,26 18,40 L0,40', 'f').h('M0,35 L18.500,35 L18,41 L0,41', 'g', 0, 2.6).h('M0,19 L2.200,19 L2.200,23.500 L6.500,23.500 L6.500,27.500 L2.200,27.500 L2.200,33 L0,33', 'g', 0, 1.6); return foot(a)
def w_n():
    a = horse(Art()); a.shape('M33.500,20.500 C28,25 24,32 20,41 L25,45 C31,41 37,32 41,20.500 C38.500,17 36,18 33.500,20.500Z', 't', 0, 2.4)
    for t in range(5): x, y = [(50, 19), (61, 23), (69.5, 32), (75, 43.5), (77.5, 56)][t]; a.line(f'M{x},{y} L{x - 7.500 + t * .8},{y + 9 - t * .8}', w=2.6)
    a.dot(34.5, 33.5, 2.6).line('M46,46 C48.500,42 49,38.500 48,34', w=2.4).line('M20.500,55.600 L27,51.500', w=2.2).shape('M30,73 C44,69 62,69 76.500,73 L75,79 L29,79Z', 'g', 0, 2.6).line('M41,23 L47,46 L30.500,55', 'o', 5.4).line('M41,23 L47,46 L30.500,55', 'g', 2.6); return foot(a)
def w_p():
    a = bust(Art()); a.h('M0,41 L13,41 L12,55 C10,61 5,64 0,65', 't', 4)
    for y in (48, 52.5, 57): a.pair(3, y, 1.15).pair(7.5, y, 1.15)
    a.h('M0,21 C11,21 16,28 16.500,36 L0,37', 'f').h('M0,34 C10,34 20,35.500 28,41 C20,44.500 10,45 0,45', 'f', 4); return foot(a, w=.96)

# ---------- ottoman: court portraits ----------
def person(a, y=42, beard=None, long=16, k=1.0):
    a.h(f'M0,{y - 4} L{11 * k:g},{y - 4} L{11 * k:g},{y + 8} C{11 * k:g},{y + 15} {5 * k:g},{y + 19} 0,{y + 19}', 's', 3, 2.6)
    if beard: a.h(f'M0,{y + 9} C3,{y + 7} 6,{y + 8} 7.500,{y + 7} L{11 * k:g},{y + 2} C{12.5 * k:g},{y + 12} 8,{y + long} 0,{y + long + 4}', beard, 3, 2.4)
    return a.pair(4.6, y + 3, 1.5)
def kaftan(a, f='f', g='g', fur=None):
    a.h('M0,58 L10,58 C23,61 29,68 30,79 L0,79', f).h('M0,60 L5,60 L7,79 L0,79', 'w', 0, 2.2).hl('M9,58.500 L10,79', g, 2.4); return a.h('M0,70 L6,68 L15,58 L20,62 L13,79 L0,79', fur, 0, 2.4) if fur else a
def o_k(): a = kaftan(Art(), fur='w'); person(a, 43, 'b', 19); a.h('M0,10 C7,10 9,16 9,22 L0,22', 'f', 3); a.h('M0,17 C14,16 26,21 26,30 C26,38 17,41.500 0,41.500', 'w'); a.line('M27.500,34 C36,24 50,20 62,20', w=2).line('M34,39.500 C46,34 62,29 74,26', w=2).line('M52,41 C62,39 70,36 75,33', w=2); a.shape('M50,34 C46,24 47,12 54,4 C58,12 56,24 53,33Z', 'g', 2, 2.4).ball(50, 34.5, 4.4, 'e', 2.4); return foot(a, 'p')
def o_q(): a = Art().h('M0,22 C16,24 21,38 21,52 C22,64 27,72 30,79 L0,79', 'v'); a.h('M0,56 L7,56 C15,60 18,68 18,79 L0,79', 'f', 4).hl('M0,68 L4,64 L6,57', 'g', 2.6); person(a, 43, None, k=.95); a.line('M47.500,55 C49,56.500 51,56.500 52.500,55', w=1.8); a.h('M0,13 C8,13 13,16 14.500,22 L13,39 L0,37', 'f', 4).h('M0,32 C6,32 11,33 14,35 L13,41.500 C8,39.500 4,39 0,39', 'g', 0, 2.4).h('M0,20 L14.500,21 L14.500,26 L0,25', 'g', 0, 2.2).ball(50, 9.5, 3.8, 'g', 2.4).dot(50, 35.5, 1.8, 'e'); return foot(a, 'p')
def moon(a, x, y, r): return a.shape(f'M{x + r * .55},{y - r * .85} A'.replace(' A', '') + f' C{x - r * .9},{y - r * 1.3} {x - r * 1.5},{y + r * .6} {x - r * .1},{y + r} C{x + r * .7},{y + r * 1.1} {x + r * 1.1},{y + r * .4} {x + r},{y - r * .05} C{x + r * .5},{y + r * .6} {x - r * .4},{y + r * .4} {x - r * .35},{y - r * .2} C{x - r * .3},{y - r * .6} {x + r * .1},{y - r * .85} {x + r * .55},{y - r * .85}Z', 'g', 0, 2.2)
def o_r():
    a = Art().h('M0,46 L19,46 L20.500,79 L0,79', 'p'); a.h('M0,37 L8,37 L8,42 L15,42 L15,36 L25,36 L24,49 L0,49', 'f').h('M0,30 L12.500,30 L12.500,39 L0,39', 'p', 3, 2.4); a.h('M0,12 C8,17 15,21 15,27 L13,32 L0,32', 'g'); a.line('M50,14 L50,31', w=1.7).line('M50,14 C44,20 42,25 43,31', w=1.7).line('M50,14 C56,20 58,25 57,31', w=1.7); moon(a, 50, 6.8, 4.8)
    a.h('M0,56 C4,59 7,62 7,67 L7,79 L0,79', 'f', 0, 2.6)
    for x, y in ((14, 57), (-14, 63), (13.5, 69)): a.line(f'M{50 + x - 2.500},{y} L{50 + x + 2.500},{y}', w=1.9)
    return foot(a, 'p')
def o_b():
    a = kaftan(Art()); person(a, 45, 'b', 17); a.h('M0,6 C10,6 18,7.500 18,11.500 L13.500,37 L0,37', 'w')
    for x in (-7, 0, 7): a.line(f'M{50 + x * 1.25},14 L{50 + x},33', w=1.7)
    a.h('M0,34 C8,34 15,35 18,38 C16,42.500 8,43.500 0,43.500', 'f', 4).ball(50, 39, 3.4, 'g', 2); return foot(a, 'p')
def bridle(a, g='g', gem='e'):
    for c, w in (('o', 5.6), (g, 2.8)): a.line('M43,19 L46.500,46 M24,39 C28,42 31,47 31,54.500 M27.500,43.500 L46,41', c, w)
    return a.ball(45.5, 41.5, 3.2, gem, 2)
def o_n(): a = horse(Art(), 'h'); a.shape('M44.500,17.500 C66,16 80,36 78,64 C77.700,69 77,74 75,78 L63,78 C69,60 66,34 47,25Z', 'm', 4, 2.6).line('M60,23 L55,30 M70,34 L63,39 M76,47 L68,50', w=2); a.dot(34.5, 31, 2.6).dot(20.6, 50, 1.6).line('M20.500,55.600 L27,51.500', w=2.2); bridle(a); a.shape('M30,72 C44,67 62,67 76.500,72 L75,79 L29,79Z', 'f', 0, 2.6).dot(44, 73.6, 1.8, 'g').dot(53, 73, 1.8, 'g').dot(62, 73.6, 1.8, 'g'); return foot(a, 'p')
def o_p(): a = kaftan(Art()); a.h('M0,36 L14,36 C15,48 17,56 20,62 L0,66', 't', 4, 2.6); person(a, 45, 'b', 12, .82); a.h('M0,12 C5,21 14,26 15.500,38 L0,38', 'g').h('M0,35 L16.500,35 L16.500,41 L0,41', 't', 0, 2.6).line('M50,16 L50,34', w=1.8).line('M46,22 C42,26 41,30 41,34', w=1.8).line('M54,22 C58,26 59,30 59,34', w=1.8).ball(50, 11, 3, 'e', 2.2); return foot(a, 'p', .96)

# ---------- islamic: abstract turned forms with ring-and-dot inlay ----------
def felt(a, k=1.0): a.h(f'M0,87 L{29.5 * k:g},87 L{29.5 * k:g},90 L0,90', 'l', 0, 3); return a
def i_foot(a, k=1.0): a.h(f'M0,73 L{25 * k:g},73 Q{30 * k:g},74 {30 * k:g},80 L{30 * k:g},88 L0,88', 'f'); return felt(a, k * 1.015).rings(80.7, [x * k for x in (-19.5, -6.5, 6.5, 19.5)])
def i_k(): a = Art().h('M0,3 C5,9 6.500,12 5,16 L3,20 L0,20', 'f', 2, 2.6).h('M0,34 L18,34 L22,74 L0,74').h('M0,18 C11,18 19,24 20,33 Q22.500,34 22.500,37 Q22.500,40.500 19,40.500 L0,40.500'); a.rings(33, (-11, 0, 11)).hl('M0,46 L18.500,46', 'i', 1.8).hl('M0,67.500 L21,67.500', 'i', 1.8); return i_foot(a)
def i_q(): a = Art().ball(50, 14, 5, w=2.6).h('M0,43 L15.500,43 L20.500,74 L0,74').h('M0,20 C3,20 3,22 5,24 C13,26 17.500,32 18,40 Q20.500,41 20.500,44 Q20.500,47 17.500,47 L0,47'); a.rings(39.6, (-10, 0, 10)).rings(59.5, (-8.5, 8.5, 0)).hl('M0,67.500 L19,67.500', 'i', 1.8); return i_foot(a, .97)
def i_r(): a = Art().h('M0,40 L14,21 C17,17 27,19 27,25 C27,38 17,48 17,60 L21,74 L0,74'); a.rings(31, (-19, 19)).rings(43, (-10.5, 10.5)).rings(54, (0,)).hl('M0,66 L18.500,66', 'i', 1.8); return i_foot(a)
def i_b():
    a = Art().h('M0,53 L9,53 L10,64 C13,70 17,73 22,74 L0,74'); a.shape('M35,33 L26.500,23 C24,19 28,14.500 32,17 L43,25Z', 'f', 2, 2.8).shape('M65,33 L73.500,23 C76,19 72,14.500 68,17 L57,25Z', 'f', 2, 2.8)
    a.h('M0,20 C11,20 17,27 17,35 C17,42 14,46 12,48 Q16,49 16,52 Q16,55 12.500,55 L0,55'); a.rings(35, (-10, 0, 10)).hl('M0,44.500 L13.500,44.500', 'i', 1.8).hl('M0,67 L11,67', 'i', 1.8); return i_foot(a, .97)
def i_n(): a = Art().shape('M33,74 C35,64 35,58 33,51 C27,53 20,54 15.500,50 C12,46.500 13.500,42 18,39 C26,34 31,27 40,23 L45,13 L51,22 C64,25 69,38 67.500,52 C67,60 67,66 69,74Z', 'f'); a.rings(36, (-11,), 3.6).line('M21,37.500 C22.500,42 22.500,46 21.500,50.500', 'i', 1.8).rings(55, (-9.5, 0.5, 10.5)).line('M34.500,65.500 L67.500,65.500', 'i', 1.8); return i_foot(a, .97)
def i_p(): a = Art().h('M0,52 L8,52 L9,64 C11,70 15,73 20,74 L0,74').ball(50, 25, 3.8, w=2.6).h('M0,28 C9,28 14,33.500 14,40 C14,45 12,48 10,50 Q13.500,51 13.500,53.500 Q13.500,56.500 10.500,56.500 L0,56.500'); a.rings(40, (-8.5, 0, 8.5), 2.5).hl('M0,49.500 L11,49.500', 'i', 1.8); a.h('M0,74 L21,74 Q26,75 26,80 L26,88 L0,88', 'f'); return felt(a, .9).hl('M0,81 L26,81', 'i', 1.8)

# ---------- mughal: domes, elephants and horses ----------
def m_foot(a, k=1.0):
    a.h(f'M0,77 L{29 * k:g},77 L{29 * k:g},90 L0,90', 'f')
    for x in (-20, -10, 0, 10, 20): x *= k; a.line(f'M{50 + x - 3},83.500 L{50 + x},80.500 L{50 + x + 3},83.500 L{50 + x},86.500 Z', 'e', 1.9)
    return a
def dome(a, x, y, r, w=2.8, f='f', ribs=True):
    q = lambda dx, dy: f'{x + dx * r:g},{y + dy * r:g}'; a.shape(f'M{q(0, -2.05)} C{q(.12, -1.6)} {q(1.12, -1.35)} {q(1.12, -.6)} C{q(1.12, -.25)} {q(.95, -.1)} {q(.8, 0)} L{q(-.8, 0)} C{q(-.95, -.1)} {q(-1.12, -.25)} {q(-1.12, -.6)} C{q(-1.12, -1.35)} {q(-.12, -1.6)} {q(0, -2.05)}Z', f, r * .3, w)
    if ribs: a.line(f'M{q(0, -1.5)} L{q(0, -.12)} M{q(-.16, -1.35)} C{q(-.55, -1)} {q(-.6, -.5)} {q(-.42, -.12)} M{q(.16, -1.35)} C{q(.55, -1)} {q(.6, -.5)} {q(.42, -.12)}', w=1.5)
    a.line(f'M{x},{y - 2 * r} L{x},{y - 2.35 * r:g}', 'o', 4.6).line(f'M{x},{y - 1.95 * r:g} L{x},{y - 2.35 * r:g}', 'g', 2.2); return a.ball(x, y - 2.2 * r, max(1.7, r * .15), 'g', 1.8)
def arch(a, x, y, w, h, f='d', lw=2.4): return a.shape(f'M{x - w},{y} L{x - w},{y - h * .6:g} C{x - w},{y - h * .82:g} {x - w * .3:g},{y - h * .86:g} {x},{y - h} C{x + w * .3:g},{y - h * .86:g} {x + w},{y - h * .82:g} {x + w},{y - h * .6:g} L{x + w},{y}Z', f, 0, lw)
def m_k(): a = Art(); dome(a, 50, 45, 16.5); dome(a, 26.5, 45, 5.2, 2.2, ribs=False); dome(a, 73.5, 45, 5.2, 2.2, ribs=False); a.h('M0,49 L25,49 L25,78 L0,78').h('M0,44 L28,44 L28,50 L0,50', 'g', 0, 2.6); arch(a, 50, 77, 8.5, 23, 'e'); arch(a, 50, 77, 5, 17); arch(a, 32.5, 75, 3.6, 14); arch(a, 67.5, 75, 3.6, 14); return m_foot(a)
def m_q():
    a = Art(); dome(a, 50, 38, 13); a.h('M0,42 L12.500,42 L12.500,60 L0,60', 'd', 0, 2.4)
    for x in (-13, -4.4, 4.4, 13): a.shape(f'M{48 + x},42 L{52 + x},42 L{52 + x},60 L{48 + x},60Z', 'f', 0, 2)
    a.h('M0,37 L19,37 L21,43 L0,43', 'g', 0, 2.6).h('M0,59 L20,59 L23,78 L0,78').hl('M0,68 L21,68', 'e', 3); return m_foot(a, .97)
def m_r(): a = Art(); a.h('M0,40 L17.500,40 L21,78 L0,78'); a.h('M0,18 L4.500,18 L4.500,25 L10.500,25 L10.500,18 L17,18 L17,25 L20,25 L20,18 L26,18 L25,36 L19,43 L0,43').hl('M0,35 L25,35', 'g', 3.2); arch(a, 50, 78, 9, 25, 'e'); arch(a, 50, 78, 5.4, 18.5); return m_foot(a)
def m_b():
    a = Art(); b = 'b'; a.shape('M36,34 C24,24 11,30 11,44 C11,56 19,64 29,64 C35,64 38,58 38,52Z', b, 0, 2.8).shape('M64,34 C76,24 89,30 89,44 C89,56 81,64 71,64 C65,64 62,58 62,52Z', b, 4, 2.8).line('M20,38 C17,44 19,52 26,56', w=1.9).line('M80,38 C83,44 81,52 74,56', w=1.9)
    a.h('M0,24 C12,24 18,31 18,40 C18,48 14,52 11,57 L10,78 L0,78', b); a.shape('M40.500,60 C35,64 31,71 33,77 C37,75 41,71 44,65Z', 't', 0, 2.2).shape('M59.500,60 C65,64 69,71 67,77 C63,75 59,71 56,65Z', 't', 0, 2.2); a.h('M0,50 L6.500,52 C6.500,62 6,70 7,78 L0,78', b, 3, 2.4)
    for y in (60, 66, 72): a.hl(f'M0,{y} L4,{y}', w=1.7)
    a.pair(10.5, 44, 2.1); a.h('M0,20 C10,20 16,25 17,33 L9,36 L0,46', 'e', 4, 2.6).ball(50, 34, 3.2, 'g', 2); dome(a, 50, 21, 6.4, 2.4, 'g', False); return m_foot(a)
def m_n(): a = horse(Art(), 'h'); a.shape('M44.500,17.500 C66,16 80,36 78,64 C77.700,69 77,74 75,78 L63,78 C69,60 66,34 47,25Z', 'm', 4, 2.6).line('M60,23 L55,30 M70,34 L63,39 M76,47 L68,50', w=2); a.shape('M39,17 C38,10 41,4 48,2 C49,8 47,14 43.500,18Z', 'e', 0, 2.2); a.dot(34.5, 31, 2.6).dot(20.6, 50, 1.6).line('M20.500,55.600 L27,51.500', w=2.2); bridle(a, 'g', 'e'); a.shape('M30,72 C44,67 62,67 76.500,72 L75,79 L29,79Z', 'e', 0, 2.6).line('M36,74.500 C48,71.500 60,71.500 71,74.500', 'g', 2.2); return m_foot(a)
def m_p(): a = Art(); dome(a, 50, 47, 13); a.h('M0,51 L11,51 L11,68 L0,68', 'd', 0, 2.4).shape('M37,51 L41,51 L41,68 L37,68Z', 'f', 0, 2).shape('M59,51 L63,51 L63,68 L59,68Z', 'f', 0, 2); a.h('M0,46 L18,46 L20,52 L0,52', 'g', 0, 2.6).h('M0,67 L19,67 L21,78 L0,78'); return m_foot(a, .9)

# ---------- carved: draped figures ----------
# f cloak, d the dark inside it, g the gown, s the face, o the lines
def d_foot(a, w=25.5): return a.h(f'M0,79 L{w - 4:g},79 Q{w:g},79 {w:g},83 L{w:g},88 Q{w:g},90 {w - 2:g},90 L0,90').hl(f'M0,83.500 L{w - 1:g},83.500', w=1.8)
def d_k():
    a = Art(); a.h('M0,22 L9,22 C10,32 13,37 19,44 C25,52 27,62 21,79 L0,79', 'f', 7)
    a.h('M0,8 L3.600,15 L10.500,7 L9.600,24 L0,24', 'f', 4, 2.8)
    a.shape('M50,26 C43,28 42,36 38,42 C32,51 34,61 45,68 C52,72 58,75 64,79 C69,66 67,54 61,43 C58,37 57,28 50,26Z', 'd', 0, 2.2)
    a.shape('M50,40 C45,44 42,52 43,61 C50,67 57,70 62,73 C64,62 60,48 50,40Z', 'g', 3, 0).ball(50, 33, 5.2, 's', 2).line('M31,53 C33,64 42,72 53,79', w=1.9).line('M28,62 C31,70 36,75 42,79', w=1.9).line('M66,46 C71,56 71,66 69,74', w=1.9)
    a.line('M25,27 L31,76', w=4.6).line('M25,27 L31,76', 'f', 1.8).shape('M24,10 C29,16 30,21 25.500,27 C20,22 20,16 24,10Z', 'f', 2, 2.2).ball(28, 50, 4, 'f', 2); return d_foot(a)
def d_q():
    a = Art(); a.h('M0,11 C9,12 10,24 12,32 C15,42 27,48 25,61 C23,70 17,75 13,79 L0,79', 'f', 7)
    a.h('M0,18 C6,19 6,27 7,34 C9,43 19,51 17,61 C15,69 8,75 2,79 L0,79', 'd', 0, 2.2).h('M0,38 C6,46 8,56 6,65 C5,71 3,76 0,79', 'g', 3, 0).ball(50, 26, 5.4, 's', 2)
    a.shape('M31,47 C35,52 41,50 46,43 L50,36 L54,43 C59,50 65,52 69,47 L66,55 C60,59 54,56 50,51 C46,56 40,59 34,55Z', 'f', 3, 2.2).line('M50,37 L50,50', w=1.9); a.line('M30,56 C29,64 34,72 40,77', w=1.9).line('M70,56 C71,64 66,72 60,77', w=1.9); return d_foot(a)
def d_b():
    a = Art(); a.h('M0,26 L8,26 C9,35 12,40 17,46 C23,54 24,64 19,79 L0,79', 'f', 7)
    a.shape('M50,29 C44,31 43,38 39,44 C34,52 35,61 45,68 C51,72 56,75 62,79 C67,67 65,55 60,45 C57,39 56,31 50,29Z', 'd', 0, 2.2).shape('M50,43 C45,47 43,54 44,62 C50,67 55,70 60,73 C62,63 59,50 50,43Z', 'g', 3, 0).ball(50, 36, 5, 's', 2)
    a.h('M0,7 C5,13 10,18 10.500,23 L8,31 C4,28.500 2,28 0,28', 'f', 4, 2.8).line('M50,11 L50,24', w=1.9).line('M33,55 C35,65 43,72 53,79', w=1.9).line('M30,64 C33,71 37,75 42,79', w=1.9)
    c = 'M57,77 L70,31 C72,22 82,21 82.500,29 C82.500,35 75,35 76,29.500'; a.line(c, w=5).line(c, 'f', 2).ball(66, 48, 4, 'f', 2); return d_foot(a)
def d_r():
    a = Art(); a.h('M0,42 L17,42 C17,54 19,68 21,79 L0,79', 'f', 7)
    for y in (0, 13, 26): a.line(f'M33,{45 + y} C43,{52 + y} 57,{57 + y} 68,{58 + y * .8:g}' if y < 26 else 'M31,70 C37,74 44,77 52,79', w=2.4)
    a.line('M46,43 C54,49 61,51 67,51', w=2.4)
    return d_foot(a.h('M0,18 L5,18 L5,25 L12,25 L12,18 L23,18 L23,38 Q23,42 19,42 L0,42', 'f', 5))
def d_n():
    a = Art(); a.shape(HORSE.replace('77.700,69 77,74 75,78', '77.700,69 76,74 73,79').replace('M29,78', 'M30,79'), 'f', 7)
    a.line('M45,18 C58,24 64,38 58,52 C54,62 42,68 38,79', w=2.2).line('M56,21 C70,32 72,48 64,60 C59,68 53,71 50,79', w=2.2).line('M68,30 C77,46 74,62 62,79', w=2.2)
    return d_foot(a.dot(34, 32, 2.5).dot(20.6, 50, 1.6).line('M21,55.600 L27,51.500', w=2.2))
def d_p(): a = Art(); a.h('M0,45 C12,46 19,52 19,60 C19,68 14,74 14,79 L0,79', 'f', 6).line('M38,50 C36,60 52,66 64,76', w=2.3).line('M52,46 C52,56 62,61 69,62', w=2.3).line('M32,62 C36,70 44,75 50,79', w=2.3).ball(50, 36, 10.5); return d_foot(a, 22.5)

CLEAN = [c_k, c_q, c_r, c_b, c_n, c_p]
SETS = {
 'tournament': (CLEAN, dict(f=('#ffffff', '#d9dadd'), o='#2f3033'), dict(f=('#5a5b60', '#46474b'), o='#1d1e20')),
 'rosewood': (CLEAN, dict(f=('#f6e6c8', '#e0c799'), o='#4a2f1c'), dict(f=('#93402c', '#752e1f'), o='#33110b')),
 'club': (CLEAN, dict(f=('#fbf6e6', '#ded5ba'), o='#22304a'), dict(f=('#2f4a78', '#22375c'), o='#0f1a2f')),
 'marble': (CLEAN, dict(f=('#f1f3f4', '#c8ced2'), o='#4c565d'), dict(f=('#3d5152', '#2b3c3d'), o='#101919')),
 'metal': (CLEAN, dict(f=('#e6e9ed', '#b3bac2'), o='#39414a'), dict(f=('#b06a35', '#8b4f23'), o='#3a1d0a')),
 'carved': ([d_k, d_q, d_r, d_b, d_n, d_p], dict(f=('#e9bd85', '#cf9b60'), d=('#8a5a31',) * 2, g=('#d9a76c', '#bd884e'), s=('#f4d3a5', '#e0b67f'), o='#4b2c14'), dict(f=('#7b543e', '#5f3e2c'), d=('#22130c',) * 2, g=('#62402f', '#4b2f22'), s=('#a07257', '#845a43'), o='#180c07')),
 'wizard': ([w_k, w_q, w_r, w_b, w_n, w_p], dict(f=('#e6b552', '#c6922f'), c=('#c08c34', '#a27325'), t=('#f1efe8', '#cfcabd'), g=('#ffd876', '#e2b144'), e=('#a4262c',) * 2, o='#3b260c'), dict(f=('#5b636f', '#454c57'), c=('#3c424c', '#2e333b'), t=('#a3adb9', '#838d99'), g=('#b8402f', '#93301f'), e=('#e8b54b',) * 2, o='#14171b')),
 'ottoman': ([o_k, o_q, o_r, o_b, o_n, o_p], dict(f=('#cf2e30', '#a81f24'), w=('#fffaf0', '#e2d7c2'), p=('#f6ecd9', '#d9c9ac'), g=('#eab84a', '#c99430'), s=('#eebf98', '#d8a279'), b=('#f4f0e8', '#d8d0c2'), v=('#e9c369', '#cda047'), t=('#d5dadf', '#b2bac1'), e=('#128a76', '#0d6b5b'), h=('#fff9ee', '#e0d5c1'), m=('#d8a245', '#b8852f'), o='#3a1512'),
             dict(f=('#2b56b5', '#1f418d'), w=('#a9bbdc', '#8499c0'), p=('#3a4358', '#2a3143'), g=('#dba63d', '#b98528'), s=('#c98f68', '#ac744f'), b=('#3b2a24', '#2a1c18'), v=('#1f3a7a', '#172c5e'), t=('#8f9cb0', '#737f93'), e=('#d23c3f', '#a82c30'), h=('#4a4e60', '#373a49'), m=('#23252f', '#181a22'), o='#0e1322')),
 'islamic': ([i_k, i_q, i_r, i_b, i_n, i_p], dict(f=('#fbf3df', '#e0d2b0'), i='#23262b', l=('#17875b',) * 2, o='#33302a'), dict(f=('#1c5a50', '#13443c'), i='#ecbf5e', l=('#a3302f',) * 2, o='#07211d')),
 'mughal': ([m_k, m_q, m_r, m_b, m_n, m_p], dict(f=('#fffaf1', '#e0d6c4'), g=('#e9b949', '#c8952f'), d=('#5b4c43',) * 2, e=('#1f9184', '#177266'), b=('#e4ddd0', '#c9bfae'), t=('#ffffff',) * 2, h=('#fff8ec', '#dfd3bf'), m=('#d9bd86', '#bc9d65'), o='#3d3029'),
            dict(f=('#b04a35', '#8e3726'), g=('#e2ac45', '#bf8a2e'), d=('#33120c',) * 2, e=('#f0d49a', '#d2b375'), b=('#6d625d', '#544a46'), t=('#f3e9d3',) * 2, h=('#7a3a26', '#5e2a1a'), m=('#2a1712', '#1b0d0a'), o='#2a0e08')),
}
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name, (art, W, B) in SETS.items():
        g = ''.join(f'<g transform="translate({i * 130 + 15} {r * 130 + 15})">{f().svg(P, f"{name}{r}{i}_")}</g>' for r, P in enumerate((W, B)) for i, f in enumerate(art))
        open(f'{out}/{name}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="512" viewBox="0 0 780 260">{g}</svg>')
