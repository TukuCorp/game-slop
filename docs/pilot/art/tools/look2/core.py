"""Gridbreaker look: the parts that never change between eras. 1 unit = 4 px on the 1080x1920 screen."""
import numpy as np
from PIL import Image, ImageDraw

W, H = 270, 480
FX0, FX1, FY0, FY1 = 9, 261, 48, 412      # field, inside the walls
COLS, BW, BH = 14, 18, 9                  # brick cell: 14 x 18 = 252 units
WALL_Y = 72                               # top of the brick picture
BAT_Y, BAT_W, BAT_H, BALL = 394, 58, 9, 7
CAP_W, CAP_H = 26, 13                     # every drop, every era

CATCH = 'solar wind hydro nuclear geo battery link'.split()
DODGE = 'brownout curtail trip'.split()
GAMBLE = 'fusion gas negative flip'.split()
FAMILY = {**{n: 'catch' for n in CATCH}, **{n: 'dodge' for n in DODGE}, **{n: 'gamble' for n in GAMBLE}}

G = {  # 9x9 drop glyphs
'solar':    '....#....|.#.....#.|...###...|..#####..|#.#####.#|..#####..|...###...|.#.....#.|....#....',
'wind':     '..##.....|...##....|....#..##|....####.|..###....|.##.##...|.#..##...|....##...|....##...',
'hydro':    '....#....|....#....|...###...|..#####..|.#######.|.##.####.|.##.####.|..##.##..|...###...',
'nuclear':  '.##...##.|#..#.#..#|#...#...#|.#.###.#.|..#####..|.#.###.#.|#...#...#|#..#.#..#|.##...##.',
'geo':      '..#...#..|.#...#...|..#...#..|...#...#.|..#...#..|.........|#########|.#######.|...###...',
'battery':  '...###...|.#######.|.#.....#.|.#.###.#.|.#.###.#.|.#.###.#.|.#.###.#.|.#.....#.|.#######.',
'link':     '......###|......###|....##...|###.#....|#########|###.#....|....##...|......###|......###',
'brownout': '..#####..|.#.....#.|.#..#..#.|.#.#.#.#.|..#...#..|...###...|.........|...###...|....#....',
'curtail':  '..#####..|.#.....#.|#.....#.#|#....#..#|#...#...#|#..#....#|#.#.....#|.#.....#.|..#####..',
'trip':     '.....##..|....##...|...##....|..######.|.....##..|....##...|...##....|..##.....|..#......',
'fusion':   '....#....|.#..#..#.|..#.#.#..|....#....|####.####|....#....|..#.#.#..|.#..#..#.|....#....',
'gas':      '....#....|...##....|...###...|..####.#.|.##.####.|.##..###.|.#....##.|.##..##..|..####...',
'negative': '..#####..|.#######.|#########|#########|##.....##|#########|#########|.#######.|..#####..',
'flip':     '..#......|.###.....|#.#.#....|..#...#..|..#...#..|..#...#..|....#.#.#|.....###.|......#..',
}
D57 = {  # 5x7 digits
'0': '.###.|##.##|##.##|##.##|##.##|##.##|.###.', '1': '..##.|.###.|..##.|..##.|..##.|..##.|.####',
'2': '####.|...##|...##|.###.|##...|##...|#####', '3': '####.|...##|...##|.###.|...##|...##|####.',
'4': '##.##|##.##|##.##|#####|...##|...##|...##', '5': '#####|##...|##...|####.|...##|...##|####.',
'6': '.###.|##...|##...|####.|##.##|##.##|.###.', '7': '#####|...##|...##|..##.|..##.|.##..|.##..',
'8': '.###.|##.##|##.##|.###.|##.##|##.##|.###.', '9': '.###.|##.##|##.##|.####|...##|...##|.###.', '%': '##..#|##.##|..##.|.##..|##.##|#..##|.....'}
D35 = {  # 3x5 digits: the 1976 look
'0': '###|#.#|#.#|#.#|###', '1': '..#|..#|..#|..#|..#', '2': '###|..#|###|#..|###', '3': '###|..#|###|..#|###',
'4': '#.#|#.#|###|..#|..#', '5': '###|#..|###|..#|###', '6': '###|#..|###|#.#|###', '7': '###|..#|..#|..#|..#',
'8': '###|#.#|###|#.#|###', '9': '###|#.#|###|..#|###', '%': '#.#|..#|.#.|#..|#.#'}

# brick pictures. C/c coal (top), G/g gas, O/o oil (bottom); small letter = second tone; * = furnace light
LEVELS = {
'ny': ['C'*14]*3 + ['G'*14]*3 + ['O'*14]*2,
'niagara': ['...CC.........', '...cC.........', '...CC....CC...', '...cC....cC...', '..CCCC..CCCC..', '.CCCCCCCCCCCC.',
            '.GGGGGGGGGGGG.', '.G*GG*GG*GG*G.', '.GGGGGGGGGGGG.', 'gggggggggggggg', 'OOOOOOOOOOOOOO', 'OoOoOoOoOoOoOo'],
'denmark': ['....ccc...ccc.', '..ccccc.cccccc', '...ccc...ccc..', '...cc....cc...', '...CC....CC...', '...CC....CC...', '..CCCC..CCCC..',
            'GGGGGGGGGGGGGG', 'G*GG*GGGG*GG*G', 'gggggggggggggg', 'OOOO.OOOO.OOOO', 'OooO.OooO.OooO', 'OOOO.OOOO.OOOO'],
'europe': ['......C.......', '......CC......', '.....CCC......', '.....CCCC.....', '....CCCCCC....', '...CCCGGCC....', '...CCGGGGCCC..',
           '..CCGGGGGGCC..', '..CGGGOGGGGCC.', '..CGGOOOGGGGC.', '..GGGOOOOGGG..', '...GGOOOOGGG..', '....GGOOGGG...', '.OOOOOOOOOOOO.', 'OOOOOOOOOOOOOO'],
'vietnam': ['...cc.........', '..CC..........', '..CC....C...C.', '.CCCC..CCC.CCC', '.CCCC.CCCCCCCC', '.G*G*.GGGGGGGG', '.GGGGGGGGGGGGG',
            'gGgGgGgGgGgGgG', 'OOOOOOOOOOOOOO', '.OoOoOoOoOoOo.', '..OOOOOOOOOO..'],
'asia': ['C............C', 'CC..........CC', '.CC..CCCC..CC.', '.CCCCCCCCCCCC.', '..CccCCCCccC..', '..C**cCCc**C..', '..CC*cCCc*CC..',
         '...CCCCCCCC...', '..GGCcCCcCGG..', '.GGGGGGGGGGGG.', '.G.OOOOOOOO.G.', '...O.OO.OO....', '....OOOOOO....'],
}
GONE = {  # bricks the ball has already cleared: a tunnel, not random holes
'ny': [(7,c) for c in (5,6,7,8,11)] + [(6,c) for c in (6,7,8)] + [(5,7),(5,8),(4,8)],
'niagara': [(11,9),(11,10),(11,11),(10,10),(10,11),(9,11)],
'denmark': [(12,0),(12,1),(12,2),(11,1),(11,2),(10,2)],
'europe': [(14,9),(14,10),(13,9),(13,10),(12,10),(12,9),(11,10)],
'vietnam': [(10,3),(10,4),(10,5),(9,4),(9,5),(8,5)],
'asia': [(12,6),(12,7),(11,6),(10,6)],
}
def cells(era):
    for r, row in enumerate(LEVELS[era]):
        assert len(row) == COLS, (era, r, len(row))
        for c, k in enumerate(row):
            if k != '.' and (r, c) not in GONE[era]: yield r, c, k

def rgb(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
def mix(a, b, t): return tuple(round(x + (y - x) * t) for x, y in zip(a, b))
def bits(s): return np.array([[ch == '#' for ch in r] for r in s.split('|')])
def epx(a):
    """Scale2x: doubles a bitmap and rounds its corners, so 540 and 1080 eras get smooth glyphs from the same drawing"""
    p = np.pad(a, 1); c = p[1:-1, 1:-1]; u, d, l, r = p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]
    o = np.zeros((a.shape[0]*2, a.shape[1]*2), bool)
    o[0::2, 0::2] = np.where((l == u) & (l != d) & (u != r), l, c); o[0::2, 1::2] = np.where((u == r) & (u != l) & (r != d), r, c)
    o[1::2, 0::2] = np.where((d == l) & (d != r) & (l != u), l, c); o[1::2, 1::2] = np.where((r == d) & (r != u) & (d != l), d, c)
    return o
def stamp(s, u):
    a = bits(s)
    while u > 1: a = epx(a); u //= 2
    return Image.fromarray((a * 255).astype('uint8'))

class Canvas:
    """Draws in units; u = native pixels per unit (1, 2 or 4)."""
    def __init__(s, u, bg=(0, 0, 0)):
        s.u = u; s.im = Image.new('RGB', (W*u, H*u), bg)
    def rect(s, x, y, w, h, c):
        u = s.u; x0, y0, x1, y1 = round(x*u), round(y*u), round((x+w)*u)-1, round((y+h)*u)-1
        if x1 >= x0 and y1 >= y0: ImageDraw.Draw(s.im).rectangle((x0, y0, x1, y1), fill=c)
    def poly(s, pts, c): ImageDraw.Draw(s.im).polygon([(round(x*s.u), round(y*s.u)) for x, y in pts], fill=c)
    def disc(s, cx, cy, r, c):
        u = s.u; yy, xx = np.mgrid[0:H*u, 0:W*u]
        m = (xx+.5-cx*u)**2 + (yy+.5-cy*u)**2 <= (r*u)**2
        s.im.paste(c, mask=Image.fromarray((m*255).astype('uint8')))
    def glyph(s, bitmap, x, y, c, scale=1):
        m = stamp(bitmap, s.u)
        if scale != 1: m = m.resize((m.width*scale, m.height*scale), Image.NEAREST)
        s.im.paste(c, (round(x*s.u), round(y*s.u)), m)
    def digits(s, text, x, y, c, font=D57, scale=1, shadow=None):
        w = len(font['0'].split('|')[0]) * scale + scale
        for i, ch in enumerate(text):
            if shadow: s.glyph(font[ch], x+i*w+1, y+1, shadow, scale)
            s.glyph(font[ch], x+i*w, y, c, scale)
        return len(text) * w
    def paste(s, im, x, y):
        s.im.paste(im, (round(x*s.u), round(y*s.u)), im if im.mode == 'RGBA' else None)
    def final(s): return s.im.resize((1080, 1920), Image.NEAREST)
