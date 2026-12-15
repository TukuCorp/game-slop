"""Draws the six level mock-ups and the tear. From the repo root: python -X utf8 docs/pilot/art/tools/look2/render.py [era ...]"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter
from core import *
from eras import ERAS, glow, WHITE, BLACK, mix, rgb

OUT = 'docs/pilot/art/look2/mockups/'
NAMES = {'ny': '1-newyork', 'niagara': '2-niagara', 'denmark': '3-denmark', 'europe': '4-europe', 'vietnam': '5-vietnam', 'asia': '6-asia'}
# score, clean share, lives, bat x, ball, ball tail direction, drops, enemies
S = {
'ny':      ('1250', 12, 3, 112, (146, 214), (-.5, 1), [('wind', 96, 262)], []),
'niagara': ('3600', 29, 3, 150, (196, 262), (-1, .7), [('hydro', 70, 300), ('trip', 204, 330)], ['smog']),
'denmark': ('5400', 47, 2, 60, (58, 258), (.8, 1), [('wind', 150, 290), ('negative', 214, 340)], ['train']),
'europe':  ('7300', 65, 3, 130, (170, 268), (-.9, .8), [('link', 60, 300), ('gas', 206, 322)], ['chain']),
'vietnam': ('9200', 82, 2, 92, (100, 262), (.5, 1), [('solar', 168, 286), ('curtail', 36, 330)], ['slick']),
'asia':    ('11500', 96, 1, 104, (128, 262), (-.2, -1), [('nuclear', 60, 306), ('fusion', 190, 284)], ['train', 'smog']),
}
RIP = ('2050', 20, 3, 88, (196, 262), (-1, .7), [('wind', 60, 290)], [])   # the tear: one rally, drawn in both materials
def build(era, state=None, wall=None):
    e = ERAS[era](); c = Canvas(e.u, e.hud); score, share, lives, batx, (bx, by), (tx, ty), drops, foes = state or S[era]
    e.field(c); e.frame(c); e.dock(c); e.header(c)
    cs = [(FX0+k*BW, WALL_Y+r*BH, ch) for r, k, ch in cells(wall or era)]
    clean = c.im.copy(); e.shadow(c, [q[:2] for q in cs]); u = e.u   # shadows stop at the walls
    for box in ((0, 0, FX0, H), (FX1, 0, W, H), (0, 0, W, FY0)): q = tuple(v*u for v in box); c.im.paste(clean.crop(q), q)
    for x, y, k in cs: e.brick(c, x, y, k)
    if 'train' in foes: e.train(c, 108 if era == 'denmark' else 70, 49.5 if u == 4 else 49)
    if 'smog' in foes: e.smogpatch(c, *((150, 150) if era == 'niagara' else (204, 168)))
    if 'chain' in foes: e.chain(c, WALL_Y+9*BH, FX0+2*BW, FX0+13*BW)
    if 'slick' in foes: e.slick(c, 176, BAT_Y+6)
    if era == 'niagara':                                   # the sine path, shown one second ahead
        for i in range(1, 16): c.rect(bx+i*4, by+14*math.sin(i*.55)-1, 2, 2, e.text) if bx+i*4 < FX1-3 else None
    if era == 'denmark':                                   # gust: four streaks, same direction
        for x, y, n in ((90, 240, 40), (110, 252, 60), (80, 264, 34), (120, 276, 44)): c.rect(x, y, n, 1, rgb('#7DD3FC')); c.rect(x+n, y-1, 2, 1, rgb('#7DD3FC'))
    if era == 'europe':                                    # linked countries: a gate in each wall
        for x in (0, FX1): e.bevel(c, x, 286, 9, 46, rgb('#1E6CF0'), 2); c.rect(x+2.5, 290, 4, 38, rgb('#B8E8FF'))
    if era == 'vietnam':                                   # a panel splits the ball into beams
        m = Image.new('L', c.im.size); d = ImageDraw.Draw(m)
        for q in (46, 90, 150): d.line((bx*4, by*4, q*4, (WALL_Y+(9 if q == 90 else 11)*BH)*4), fill=255, width=5)
        c.im = glow(glow(c.im, m, rgb('#FFB84A'), 10, 2.), m, rgb('#FFF0C0'), 1)
    for n, x, y in drops: e.drop(c, n, x, y)
    n = 3 if e.u == 1 else 14
    for i in range(n, 0, -1):                              # ball tail
        if era == 'ny': break
        k = i*(6 if e.u == 1 else 1.6); r = (2.4-i*.55) if e.u == 1 else 3.2*(1-i/(n+1))
        bg = c.im.getpixel((round((bx+tx*k)*e.u), round((by+ty*k)*e.u))); c.disc(bx+tx*k, by+ty*k, r, mix(bg, getattr(e, 'trail', WHITE), .75-.5*i/n))
    e.bat(c, batx, BAT_Y); e.ball(c, bx, by)
    if era == 'asia':                                      # the brick just hit prints its points
        x, y, k = max((q for q in cs if abs(q[0]+9-(bx+tx*40)) < 20), key=lambda q: q[1]); c.digits('50', x+4, y+11, rgb('#FFB020'), shadow=BLACK)
    if era == 'ny': c.digits(score, 10, 12, WHITE, D35, 4)
    else: c.digits(score, 10, 13, e.text, e.font, 2, e.textsh)
    for i in range(20): e.lamp(c, 92+i*5, 13, i < round(share/5))
    for i in range(lives): e.life(c, 246-i*18, 15)
    f, z = (D35, 2) if era == 'ny' else (D57, 1); t = f'{share}%'; c.digits(t, 142-len(t)*(4 if z == 2 else 3), 25, e.text, f, z, e.textsh)
    out = e.post(c.im).resize((1080, 1920), Image.NEAREST); return out
def tear(a, b):
    pts = [(812, 0), (784, 150), (700, 240), (790, 420), (610, 640), (720, 860), (520, 1080), (640, 1290), (430, 1500), (520, 1700), (380, 1920)]
    m = Image.new('L', a.size); ImageDraw.Draw(m).polygon(pts+[(1080, 1920), (1080, 0)], fill=255); m = m.resize((270, 480), Image.NEAREST).point(lambda v: 255 if v > 127 else 0)
    out = a.copy(); out.paste(b, mask=m.resize(a.size, Image.NEAREST))
    edge = m.filter(ImageFilter.MaxFilter(5)); edge = Image.composite(Image.new('L', m.size), edge, m); out.paste(WHITE, mask=edge.resize(a.size, Image.NEAREST)); return out
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); want = sys.argv[1:] or list(NAMES)
    for e in want: build(e).save(OUT+NAMES[e]+'.png'); print('ok', e)
    ims = [Image.open(OUT+n+'.png') for n in NAMES.values() if os.path.exists(OUT+n+'.png')]
    if len(ims) == 6:
        t = tear(build('ny', RIP), build('niagara', RIP, 'ny')); t.save(OUT+'7-tear.png'); ims.append(t)
        s = Image.new('RGB', (7*286+20, 760), '#808080')
        for i, im in enumerate(ims): s.paste(im.resize((270, 480), Image.BOX), (20+i*286, 20)); s.paste(im.resize((120, 213), Image.BOX), (95+i*286, 525))
        s.save(OUT+'0-all-seven.png')
