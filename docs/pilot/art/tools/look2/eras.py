"""Six materials for one skeleton. Each class repaints the same wall, bat, capsule, frame and field in its own generation."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageChops
from core import *

ART = 'docs/pilot/art/look2/'          # generated sources; every one has a .txt prompt next to it
CLEAN = {'mat-asia': 780, 'mat-vietnam': 780, 'tile-asia': 512}   # square from the top left: clear of the generator's corner mark; the floor repeats every 512
def art(n):
    if not os.path.exists(ART + n + '.png'): return None
    im = Image.open(ART + n + '.png').convert('RGB'); return im.crop((0, 0, CLEAN[n], CLEAN[n])) if n in CLEAN else im
def cover(im, w, h, cy=.5, f=Image.BOX):
    s = max(w/im.width, h/im.height); im = im.resize((round(im.width*s), round(im.height*s)), f)
    x, y = (im.width-w)//2, round((im.height-h)*cy); return im.crop((x, y, x+w, y+h))
def flat(im, n): return im.quantize(n, dither=Image.Dither.NONE).convert('RGB')
def topal(im, hexes):                   # nearest colour in a fixed era palette
    p = np.array([rgb(h) for h in hexes], float); a = np.asarray(im, float)
    return Image.fromarray(p[((a[:, :, None]-p)**2).sum(-1).argmin(-1)].astype('uint8'))
def vgrad(w, h, stops):
    a = np.zeros((h, w, 3), 'uint8')
    for y in range(h):
        t = y/max(1, h-1)*(len(stops)-1); i = min(int(t), len(stops)-2); a[y] = mix(stops[i], stops[i+1], t-i)
    return Image.fromarray(a)
def rrmask(w, h, r):
    m = Image.new('L', (w*4, h*4)); ImageDraw.Draw(m).rounded_rectangle((0, 0, w*4-1, h*4-1), r*4, fill=255); return m.resize((w, h), Image.BOX)
def shade(im, t, k):                    # texture as light and dark on a colour
    g = np.asarray(t.convert('L').resize(im.size), float); g = 1 + (g-g.mean())/255*k
    return Image.fromarray(np.clip(np.asarray(im, float)*g[..., None], 0, 255).astype('uint8'))
def glow(im, mask, colour, r, k=1.):
    m = mask.filter(ImageFilter.GaussianBlur(r)).point(lambda v: min(255, int(v*k)))
    return ImageChops.add(im, Image.composite(Image.new('RGB', im.size, colour), Image.new('RGB', im.size), m))
WHITE = (255, 255, 255); BLACK = (0, 0, 0)

class Era:
    u = 1; font = D57; colours = None
    fam = {'catch': rgb('#10B981'), 'dodge': rgb('#DC2626'), 'gamble': rgb('#F59E0B')}
    ink = WHITE; hud = BLACK; text = WHITE; textsh = None; rail = rgb('#8a8f98'); smog = (rgb('#5a5560'), rgb('#7c7682')); wagon = rgb('#4b4f58'); hot = rgb('#ffb020')
    def field(s, c): pass
    def frame(s, c): pass
    def dock(s, c): pass
    def brick(s, c, x, y, k): pass
    def bat(s, c, x, y): pass
    def ball(s, c, x, y): c.disc(x, y, BALL/2, WHITE)
    def post(s, im): return im
    def header(s, c): c.rect(0, 0, W, 40, s.hud)
    def shadow(s, c, cells): pass
    # one capsule size; the outline says catch, dodge or gamble
    def plate(s, fam, x, y, w, h):
        if fam == 'gamble': k = h*.38; return [(x+k,y),(x+w-k,y),(x+w,y+k),(x+w,y+h-k),(x+w-k,y+h),(x+k,y+h),(x,y+h-k),(x,y+k)]
        k = h*.5; return [(x,y),(x+w,y),(x+w-k*.7,y+k),(x+w,y+h),(x,y+h),(x+k*.7,y+k)]
    def shape(s, c, fam, x, y, w, h, col):
        if fam == 'catch':
            r = h/2; c.rect(x+r, y, w-2*r, h, col); c.disc(x+r, y+r, r, col); c.disc(x+w-r, y+r, r, col)
        elif c.u == 1:                  # hand-stepped corners, no polygon jaggies
            for j in range(int(h)):
                e = min(j, h-1-j); n = max(0, 4-e) if fam == 'gamble' else min(e, 5)
                c.rect(x+n, y+j, w-2*n, 1, col)
        else: c.poly(s.plate(fam, x, y, w, h), col)
    def drop(s, c, name, x, y):
        fam = FAMILY[name]; col = s.fam[fam]
        s.shape(c, fam, x, y, CAP_W, CAP_H, s.ink); s.shape(c, fam, x+1, y+1, CAP_W-2, CAP_H-2, col)
        c.glyph(G[name], x+9, y+3, mix(col, BLACK, .75)); c.glyph(G[name], x+8, y+2, WHITE)
    def life(s, c, x, y): c.rect(x, y, 14, 4, s.text)
    def lamp(s, c, x, y, on): c.rect(x, y, 4, 8, s.fam['catch'] if on else mix(s.hud, WHITE, .18))
    def train(s, c, x, y):                 # runs on a rail under the top wall, as tall as two bricks
        c.rect(FX0, y+19, FX1-FX0, 1, s.rail); c.rect(FX0, y+21, FX1-FX0, 1, mix(s.rail, BLACK, .5)); w = s.wagon; lo = mix(w, BLACK, .5); hi = mix(w, WHITE, .4); coal = mix(w, BLACK, .72)
        for i in range(3):
            a = x+i*32; c.poly([(a+3,y+6),(a+7,y+2),(a+12,y+3),(a+17,y),(a+22,y+3),(a+26,y+6)], coal)
            c.rect(a+1, y+6, 27, 9, w); c.rect(a+1, y+6, 27, 1, hi); c.rect(a+1, y+14, 27, 1, lo); c.rect(a+28, y+13, 4, 1, s.rail)
            for b in (9, 18): c.rect(a+b, y+7, 1, 7, lo)
            for b in (7, 21): c.disc(a+b+.5, y+16.5, 2.6, lo); c.disc(a+b+.5, y+16.5, 1.2, s.rail)
        a = x+96; c.rect(a+1, y+7, 22, 8, w); c.rect(a+1, y+7, 22, 1, hi); c.rect(a+1, y+14, 26, 1, lo); c.rect(a, y, 10, 15, w); c.rect(a-1, y, 12, 1, hi); c.rect(a+2, y+3, 5, 5, s.hot)
        c.rect(a+18, y+1, 4, 6, w); c.rect(a+17, y+1, 6, 1, hi); c.rect(a+13, y+5, 3, 2, lo); c.rect(a+23, y+9, 1, 5, s.rail)
        for b in (4, 12, 20): c.disc(a+b+.5, y+16.5, 2.6, lo); c.disc(a+b+.5, y+16.5, 1.2, s.rail)
    def smogpatch(s, c, x, y):
        for dx, dy, r in ((6,9,6),(15,6,8),(26,8,9),(37,7,7),(44,11,5),(21,12,7),(33,13,6)):
            c.disc(x+dx, y+dy+1, r, s.smog[0])
        for dx, dy, r in ((6,8,4.5),(15,4.5,6),(26,6,7),(37,6,5)): c.disc(x+dx-1, y+dy-1, r, s.smog[1])
    def slick(s, c, x, y):
        c.rect(x+4, y, 48, 1, rgb('#D9C8FF')); c.rect(x, y+1, 56, 3, rgb('#1b1724')); c.rect(x+6, y+1, 14, 1, rgb('#A77BFF')); c.rect(x+20, y+1, 12, 1, rgb('#4FD0E0')); c.rect(x+32, y+1, 14, 1, rgb('#E86FB0')); c.rect(x+6, y+4, 42, 1, rgb('#0d0a12'))
    def chain(s, c, y, x0, x1):
        for i, x in enumerate(range(int(x0), int(x1)-3, 5)):
            if i % 2: c.rect(x, y+4, 5, 1, s.rail)
            else: c.rect(x, y+2.5, 5, 4, mix(s.rail, BLACK, .6)); c.rect(x+1, y+3.5, 3, 2, s.rail)
        m = (x0+x1)/2-6; c.rect(m+2, y-3, 8, 2, s.rail); c.rect(m+2, y-3, 2, 5, s.rail); c.rect(m+8, y-3, 2, 5, s.rail)
        c.rect(m, y+1, 12, 9, BLACK); c.rect(m+1, y+2, 10, 7, s.hot); c.rect(m+5, y+4, 2, 3, BLACK)

class NewYork(Era):
    """1976: one brightness, black screen, colour gels taped on the glass."""
    font = D35; colours = 7
    def frame(s, c): c.rect(0, 40, W, 8, WHITE); c.rect(1, 40, 8, 372, WHITE); c.rect(FX1, 40, 8, 372, WHITE)
    def dock(s, c):
        a = art('dock-ny')
        if a: c.paste(cover(a, W, 68, .5).convert('L').point(lambda v: 255 if v > 110 else 0).convert('RGB'), 0, 412)
        c.rect(0, 412, W, 1, BLACK)
    def brick(s, c, x, y, k): c.rect(x, y+1, 17, 7, WHITE)
    def bat(s, c, x, y): c.rect(x, y+2, BAT_W, 5, WHITE)
    def ball(s, c, x, y): c.rect(x-2.5, y-2.5, 5, 5, WHITE)
    def drop(s, c, n, x, y):
        s.shape(c, FAMILY[n], x, y, CAP_W, CAP_H, WHITE); c.glyph(G[n], x+8, y+2, BLACK)
    def lamp(s, c, x, y, on):
        c.rect(x, y, 4, 8, WHITE)
        if not on: c.rect(x+1, y+1, 2, 6, BLACK)
    def post(s, im):
        a = np.asarray(im).copy(); lit = a[..., 0] > 127; gel = np.full((H, 3), 255, 'uint8')
        for i, h in enumerate(('#E0442E', '#E08A2E', '#3FA34D', '#E6D23C')): gel[WALL_Y+i*18:WALL_Y+(i+1)*18] = rgb(h)
        gel[BAT_Y-4:BAT_Y+14] = rgb('#3F8FE0'); a[:] = np.where(lit[..., None], gel[:, None], 0); return Image.fromarray(a)

class Niagara(Era):
    """1986: hard shadows, a few flat colours, one small repeated tile."""
    colours = 25; hud = BLACK; text = rgb('#F8F4E3')
    fam = {'catch': rgb('#00A844'), 'dodge': rgb('#D82800'), 'gamble': rgb('#E89000')}; wagon = rgb('#7C7C7C'); rail = rgb('#BCBCBC'); smog = (rgb('#503070'), rgb('#8060B0')); hot = rgb('#FFD23F')
    PAL = '#000000 #F8F8F8 #F8F4E3 #BCBCBC #8C8C8C #404040 #081C28 #0B2838 #12405A #5A34C0 #8B5CF6 #C0A8FF #503070 #8060B0 #D82800 #F87858 #FFC8B8 #901800 #FFD23F #E89000 #00A844 #006028'.split()
    def post(s, im): return topal(im, s.PAL+['#FFFFFF'])
    P = {'C': '#BCBCBC', 'c': '#8C8C8C', 'G': '#8B5CF6', 'g': '#5A34C0', 'O': '#F87858', 'o': '#D82800', '*': '#FFD23F'}
    def field(s, c):
        a, b, d = rgb('#0B2838'), rgb('#12405A'), rgb('#081C28')
        for y in range(FY0, FY1, 12):
            for x in range(FX0, FX1, 12):
                o = 6 if (y//12) % 2 else 0; c.rect(x, y, 12, 12, a)
                for i in range(3): c.rect(x+(o+i) % 12, y+6-i, 1, 1, b); c.rect(x+(o+5-i) % 12, y+6-i, 1, 1, b)
                c.rect(x+(o+2) % 12, y+9, 2, 1, d)
    def frame(s, c):
        st = ['#F8F8F8', '#BCBCBC', '#BCBCBC', '#7C7C7C', '#7C7C7C', '#404040']
        for i, h in enumerate(st):
            c.rect(1+i, 44, 1, 368, rgb(h)); c.rect(FX1+1+i, 44, 1, 368, rgb(h)); c.rect(3, 41+i, W-6, 1, rgb(h))
        for y in range(84, 400, 64):
            for x in (0, FX1):
                c.rect(x, y, 9, 10, BLACK); c.rect(x, y+1, 9, 8, rgb('#BCBCBC')); c.rect(x, y+1, 9, 1, WHITE); c.rect(x, y+8, 9, 1, rgb('#404040')); c.rect(x+2, y+4, 1, 2, BLACK); c.rect(x+6, y+4, 1, 2, BLACK)
        for x in (0, W-10): c.rect(x, 40, 10, 10, BLACK); c.rect(x+1, 41, 8, 8, rgb('#8B5CF6')); c.rect(x+1, 41, 8, 1, WHITE); c.rect(x+3, 44, 4, 3, rgb('#FFD23F'))
    def dock(s, c):
        a = art('dock-niagara'); c.rect(0, 412, W, 68, rgb('#0B2838'))
        if a: c.paste(topal(ImageEnhance.Color(cover(a, W, 68, .47)).enhance(1.3), ['#081C28', '#0B2838', '#12405A', '#5A34C0', '#8B5CF6', '#F8F4E3', '#FFD23F', '#E89000']), 0, 412)
        c.rect(0, 412, W, 1, BLACK)
    def shadow(s, c, cs):
        for x, y in cs: c.rect(x+5, y+5, 17, 8, rgb('#04101A'))
    def brick(s, c, x, y, k):
        col = rgb(s.P[k]); c.rect(x, y, 18, 9, BLACK); c.rect(x, y, 17, 8, col); c.rect(x, y, 16, 1, mix(col, WHITE, .55)); c.rect(x, y, 1, 7, mix(col, WHITE, .55)); c.rect(x+1, y+7, 16, 1, mix(col, BLACK, .4)); c.rect(x+16, y+1, 1, 7, mix(col, BLACK, .4))
        if k == 'C': c.rect(x+3, y+3, 2, 2, mix(col, BLACK, .4)); c.rect(x+12, y+3, 2, 2, mix(col, BLACK, .4))
        if k == '*': c.rect(x+5, y+2, 7, 4, WHITE)
    def bat(s, c, x, y):
        c.rect(x+3, y+3, BAT_W, BAT_H, rgb('#04101A')); c.rect(x+1, y, BAT_W-2, BAT_H, BLACK); c.rect(x, y+1, BAT_W, BAT_H-2, BLACK)
        c.rect(x+1, y+1, BAT_W-2, 7, rgb('#8B5CF6')); c.rect(x+1, y+2, BAT_W-2, 1, WHITE); c.rect(x+1, y+6, BAT_W-2, 2, rgb('#5A34C0'))
        for a in (x+1, x+BAT_W-11): c.rect(a, y+1, 10, 7, rgb('#FFD23F')); c.rect(a, y+2, 10, 1, WHITE); c.rect(a, y+6, 10, 2, rgb('#E89000'))
    def ball(s, c, x, y): c.disc(x+3, y+3, BALL/2, rgb('#04101A')); c.disc(x, y, BALL/2, WHITE)
    def lamp(s, c, x, y, on): c.rect(x, y, 5, 8, BLACK); c.rect(x, y, 4, 7, rgb('#00A844' if on else '#404040')); c.rect(x, y, 4, 1, rgb('#F8F8F8' if on else '#7C7C7C'))

class Denmark(Era):
    """1990-97: colour ramps, embossed tiles, soft shadows, all still on the pixel grid."""
    colours = 128; hud = rgb('#0C1E3C'); text = rgb('#FFE9A8'); textsh = rgb('#7A3A10'); smog = (rgb('#4A4458'), rgb('#857C94')); wagon = rgb('#5A5F70'); rail = rgb('#A9B4C4')
    fam = {'catch': rgb('#1FA86A'), 'dodge': rgb('#D03A3A'), 'gamble': rgb('#E08A1E')}
    def post(s, im):
        q = im.quantize(120, dither=Image.Dither.NONE); w = np.all(np.asarray(im) == 255, axis=2); a = np.asarray(q.convert('RGB')).copy(); a[w] = 255; return Image.fromarray(a)
    P = {'C': '#8C93A8', 'c': '#B9A9B8', 'G': '#2F8FE0', 'g': '#1F63B8', 'O': '#F97316', 'o': '#C8431A', '*': '#FFE27A'}
    def field(s, c):
        c2 = Canvas(1, rgb('#1B3B6C')); c2.rect(0, 0, 36, 1, rgb('#264C86')); c2.rect(0, 0, 1, 36, rgb('#264C86')); c2.rect(0, 35, 36, 1, rgb('#122C56')); c2.rect(35, 0, 1, 36, rgb('#122C56')); tile = c2.im.crop((0, 0, 36, 36))
        for y in range(FY0, FY1, 36):
            for x in range(FX0, FX1, 36): c.paste(tile, x, y)
        c.rect(0, FY1, W, 68, rgb('#0C1E3C')); c.rect(FX0, FY0, 5, FY1-FY0, rgb('#0E2346')); c.rect(FX0, FY0, FX1-FX0, 5, rgb('#0E2346'))
    def frame(s, c):
        ramp = ['#E8EEF4', '#C2CEDC', '#97A8BE', '#6E829C', '#4D6080', '#6E829C', '#97A8BE', '#4D6080', '#24344E']
        for i, h in enumerate(ramp): c.rect(i, 40, 1, 372, rgb(h)); c.rect(FX1+i, 40, 1, 372, rgb(h))
        for i, h in enumerate(ramp[:8]): c.rect(i, 40+i, W-2*i, 1, rgb(h))
        for y in range(62, 408, 24):
            for x in (2, FX1+2): c.rect(x, y, 4, 4, rgb('#24344E')); c.rect(x, y, 3, 3, rgb('#F97316')); c.rect(x, y, 2, 1, rgb('#FFE27A'))
    def dock(s, c):
        a = art('dock-denmark')
        if a: c.paste(flat(cover(a.filter(ImageFilter.MaxFilter(7)), W, 68, .55), 40), 0, 412)
        c.rect(0, 412, W, 1, rgb('#0C1E3C'))
    def shadow(s, c, cs):
        for x, y in cs: c.rect(x+4, y+4, 17, 9, rgb('#0E2346'))
    def brick(s, c, x, y, k):
        col = rgb(s.P[k])
        for j in range(9): c.rect(x, y+j, 18, 1, mix(mix(col, WHITE, .42), mix(col, BLACK, .38), j/8))
        c.rect(x, y, 18, 1, mix(col, WHITE, .7)); c.rect(x, y, 1, 9, mix(col, WHITE, .5)); c.rect(x, y+8, 18, 1, mix(col, BLACK, .62)); c.rect(x+17, y, 1, 9, mix(col, BLACK, .55))
        if k in 'cCgG': c.rect(x+4, y+3, 10, 3, mix(col, BLACK, .25)); c.rect(x+4, y+5, 10, 1, mix(col, WHITE, .4))
        if k == 'O': c.rect(x+2, y+4, 14, 1, mix(col, BLACK, .45))
        if k == '*': c.rect(x+3, y+2, 12, 5, rgb('#FFF6CF')); c.rect(x+8, y+2, 1, 5, rgb('#C87A1E'))
    def bat(s, c, x, y):
        c.rect(x+4, y+5, BAT_W, 8, rgb('#0E2346'))
        for j, h in enumerate(['#24344E', '#C2CEDC', '#FFFFFF', '#C2CEDC', '#97A8BE', '#6E829C', '#4D6080', '#4D6080', '#24344E']): e = 2 if j in (0, 8) else (1 if j in (1, 7) else 0); c.rect(x+e, y+j, BAT_W-2*e, 1, rgb(h))
        for a in (x+2, x+BAT_W-13):
            for j in range(1, 8): c.rect(a, y+j, 11, 1, mix(rgb('#FFC07A'), rgb('#9A3A08'), j/7))
    def ball(s, c, x, y): c.disc(x+3, y+4, BALL/2, rgb('#0E2346')); c.disc(x, y, BALL/2, rgb('#B8C6D8')); c.disc(x-.5, y-.5, BALL/2-.9, WHITE)
    def lamp(s, c, x, y, on):
        col = rgb('#1FA86A' if on else '#24344E')
        for j in range(8): c.rect(x, y+j, 4, 1, mix(mix(col, WHITE, .5 if on else .1), mix(col, BLACK, .4), j/7))

class Europe(Era):
    """1996: 640x480 SVGA. Mitred bevels, chrome, black behind everything."""
    u = 2; hud = BLACK; text = rgb('#FFE27A'); textsh = rgb('#5A3A00'); rail = rgb('#C0C8D0'); wagon = rgb('#6A6F78'); smog = (rgb('#3c3c44'), rgb('#70707a'))
    fam = {'catch': rgb('#12A84A'), 'dodge': rgb('#D01818'), 'gamble': rgb('#E0A000')}
    P = {'C': ['#C038D8', '#7A2BE0', '#4A34E8'], 'G': ['#1E6CF0', '#10A8E8', '#10C8B0'], 'O': ['#F8D810', '#F89010', '#F04818']}
    def frame(s, c):
        n = 18; ramp = [mix(rgb('#30343C'), WHITE, max(0, 1-abs(i-6)/9)) for i in range(n)]
        for i in range(n): c.rect(i/2, 40, .5, 372, ramp[i]); c.rect(FX1+i/2, 40, .5, 372, ramp[i])
        for i in range(16): c.rect(i/2, 40+i/2, W-i, .5, ramp[i])
    def dock(s, c):
        a = art('dock-europe')
        if a: c.paste(cover(a, W*2, 136, .5, Image.LANCZOS), 0, 412)
        c.rect(0, 412, W, 1, BLACK)
    def bevel(s, c, x, y, w, h, col, b=2):
        c.rect(x, y, w, h, col)
        c.poly([(x,y),(x+w-.5,y),(x+w-b-.5,y+b),(x+b,y+b)], mix(col, WHITE, .62)); c.poly([(x,y),(x+b,y+b),(x+b,y+h-b-.5),(x,y+h-.5)], mix(col, WHITE, .35))
        c.poly([(x,y+h-.5),(x+w-.5,y+h-.5),(x+w-b-.5,y+h-b-.5),(x+b,y+h-b-.5)], mix(col, BLACK, .6)); c.poly([(x+w-.5,y),(x+w-.5,y+h-.5),(x+w-b-.5,y+h-b-.5),(x+w-b-.5,y+b)], mix(col, BLACK, .4))
    def brick(s, c, x, y, k):
        t = {'C': (y-WALL_Y)/90, 'G': (y-WALL_Y-45)/72, 'O': (y-WALL_Y-81)/50}[k.upper()]; p = s.P[k.upper()]; t = min(max(t, 0), .999)*2; i = int(t)
        col = mix(rgb(p[i]), rgb(p[i+1]), round((t-i)*3)/3); s.bevel(c, x, y, 18, 9, col)
        for j in range(5): c.rect(x+2+j*2.8, y+2, 2.8, 4.5, mix(mix(col, WHITE, .22), mix(col, BLACK, .18), j/4))
        if k == 'C': c.rect(x+6, y+3.5, 6, 2, mix(col, BLACK, .5)); c.rect(x+6, y+5, 6, .5, mix(col, WHITE, .5))
    def bat(s, c, x, y):
        for j in range(18): c.rect(x+(1 if j in (0, 17) else 0), y+j/2, BAT_W-(2 if j in (0, 17) else 0), .5, mix(rgb('#282C34'), WHITE, max(0, 1-abs(j-5)/9)))
        for a in (x, x+BAT_W-9): 
            for j in range(18): c.rect(a, y+j/2, 9, .5, mix(rgb('#043818'), rgb('#A8FFC8'), max(0, 1-abs(j-5)/9)))
        c.rect(x+9, y, .5, 9, BLACK); c.rect(x+BAT_W-9.5, y, .5, 9, BLACK)
    def ball(s, c, x, y):
        for i in range(6): c.disc(x-i*.28, y-i*.28, BALL/2-i*.55, mix(rgb('#A8B0C0'), WHITE, min(1, i/2)))
    def lamp(s, c, x, y, on): s.bevel(c, x, y, 5, 8, rgb('#12A84A' if on else '#30343C'), 1)
    def life(s, c, x, y): s.bevel(c, x, y, 14, 4, rgb('#C0C8D0'), 1)

class Modern(Era):
    u = 4
    def soft(s, c, x, y, w, h, im, r):
        c.im.paste(im, (round(x*4), round(y*4)), rrmask(im.width, im.height, r))
    def drop(s, c, n, x, y):
        fam = FAMILY[n]; w, h = CAP_W*4, CAP_H*4; big = Image.new('L', (w*4, h*4)); d = ImageDraw.Draw(big)
        if fam == 'catch': d.rounded_rectangle((0, 0, w*4-1, h*4-1), h*2, fill=255)
        else: d.polygon([(a*16, b*16) for a, b in s.plate(fam, 0, 0, CAP_W, CAP_H)], fill=255)
        m = big.resize((w, h), Image.LANCZOS); inner = m.filter(ImageFilter.MinFilter(7)); col = s.fam[fam]
        body = vgrad(w, h, [mix(col, WHITE, .3), col, mix(col, BLACK, .45)]); rim = Image.new('RGB', (w, h), s.capsule_rim)
        sh = Image.new('L', c.im.size); sh.paste(m, (round(x*4)+8, round(y*4)+12)); c.im.paste(BLACK, mask=sh.filter(ImageFilter.GaussianBlur(6)).point(lambda v: v*.6))
        c.im.paste(rim, (round(x*4), round(y*4)), m); c.im.paste(body, (round(x*4), round(y*4)), inner)
        c.glyph(G[n], x+8.5, y+2.5, mix(col, BLACK, .7)); c.glyph(G[n], x+8.5, y+2, WHITE)
    def ball(s, c, x, y):
        m = Image.new('L', c.im.size); ImageDraw.Draw(m).ellipse(((x-3.5)*4, (y-3.5)*4, (x+3.5)*4, (y+3.5)*4), fill=255)
        c.im = glow(c.im, m, s.trail, 14, 1.2); c.im.paste(WHITE, mask=m.filter(ImageFilter.GaussianBlur(.8)))
    def lamp(s, c, x, y, on):
        if on: m = Image.new('L', c.im.size); ImageDraw.Draw(m).rectangle((x*4, y*4, x*4+15, y*4+31), fill=200); c.im = glow(c.im, m, mix(BLACK, s.fam['catch'], .6), 6)
        c.rect(x, y, 4, 8, s.fam['catch'] if on else mix(s.hud, WHITE, .14)); c.rect(x, y, 4, 1, mix(s.fam['catch'], WHITE, .6) if on else mix(s.hud, WHITE, .25))

class Vietnam(Modern):
    """2007-11: HD. A plain lit field, lacquer bricks, light does the work."""
    hud = rgb('#170A08'); text = rgb('#FFE2A8'); trail = rgb('#FFB84A'); capsule_rim = rgb('#FFE2A8'); rail = rgb('#C99A4A'); wagon = rgb('#3A3034'); smog = (rgb('#3A3436'), rgb('#6A5F60'))
    fam = {'catch': rgb('#0E9F6E'), 'dodge': rgb('#C81E1E'), 'gamble': rgb('#D98A0B')}
    P = {'C': '#4A4E66', 'c': '#7E6A74', 'G': '#127C86', 'g': '#0E5A6C', 'O': '#C4261E', 'o': '#8E1616', '*': '#FFC24A'}
    def field(s, c):
        s.t = art('mat-vietnam'); yy, xx = np.mgrid[0:1920, 0:1080]; dx, dy = xx-540, yy-1500; d = np.hypot(dx, dy)
        v = np.clip(1-d/1500, 0, 1)**1.4; cell = ((xx-36) % 126 < 3) | ((yy-192) % 126 < 3); wire = (xx-36) % 42 < 1      # the field is one big solar panel, lit from below
        lo, hi = np.array(rgb('#0A0D1C')), np.array(rgb('#24346A')); a = lo+(hi-lo)*(.25+.75*v[..., None]); a = np.where(wire[..., None], a*1.18+2, a); a = np.where(cell[..., None], a*.45, a)
        c.im = Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
        if s.t: c.im = shade(c.im, cover(s.t, 1080, 1920, .5, Image.LANCZOS), .25)
    def wallpiece(s, w, h):
        im = vgrad(w, h, [rgb('#5A1410'), rgb('#2A0A08')]); return shade(im, s.t.crop((0, 0, min(w, s.t.width), min(h, s.t.height))), .5) if s.t else im
    def frame(s, c):
        for x in (0, FX1): c.paste(s.wallpiece(36, 1488), x, 40); c.rect(x+(7.5 if x == 0 else .5), 47 , 1, 365, rgb('#D9A441'))
        c.paste(s.wallpiece(1080, 32), 0, 40); c.rect(7.5, 46.5, W-15, 1, rgb('#D9A441'))
    def dock(s, c):
        a = art('dock-vietnam'); c.rect(0, 412, W, 68, s.hud)
        if a: c.paste(ImageEnhance.Brightness(cover(a, 1080, 272, .6, Image.LANCZOS)).enhance(.8), 0, 412)
        c.rect(0, 412, W, .75, rgb('#D9A441'))
    def shadow(s, c, cs):
        m = Image.new('L', c.im.size); d = ImageDraw.Draw(m)
        for x, y in cs: d.rectangle((x*4+8, y*4+14, x*4+80, y*4+50), fill=170)
        c.im.paste(BLACK, mask=m.filter(ImageFilter.GaussianBlur(8)))
    def brick(s, c, x, y, k):
        col = rgb(s.P[k]); w, h = 70, 34; im = vgrad(w, h, [mix(col, WHITE, .30), col, mix(col, BLACK, .18), mix(col, BLACK, .45)])
        if s.t: ox, oy = int(x*37) % (s.t.width-140), int(y*53) % (s.t.height-70); im = shade(im, s.t.crop((ox, oy, ox+140, oy+68)), 1.1)
        d = ImageDraw.Draw(im, 'RGBA'); d.rounded_rectangle((3, 3, w-4, h-4), 5, outline=(255, 214, 130, 120 if k != '*' else 255), width=1); d.line((8, 4, w-9, 4), fill=(255, 255, 255, 170), width=2)
        if k == '*': d.rectangle((14, 9, w-15, h-10), fill=(255, 246, 210, 255)); d.line((w//2, 9, w//2, h-10), fill=(150, 80, 20, 255), width=3)
        s.soft(c, x+.25, y+.25, w, h, im, 7)
    def bat(s, c, x, y):
        w, h = BAT_W*4, BAT_H*4; m = Image.new('L', c.im.size); ImageDraw.Draw(m).rounded_rectangle((x*4, y*4, x*4+w, y*4+h), 18, fill=255); c.im = glow(c.im, m, rgb('#7A3A10'), 18)
        im = vgrad(w, h, [rgb('#FF8A6A'), rgb('#C4261E'), rgb('#8E1616'), rgb('#4A0A0A')]); d = ImageDraw.Draw(im)
        for a in (0, w-34): d.rectangle((a, 0, a+34, h), fill=rgb('#D9A441')); d.rectangle((a, 5, a+34, 9), fill=rgb('#FFF0C0')); d.rectangle((a, h-9, a+34, h), fill=rgb('#8A5A14'))
        d.line((34, 6, w-35, 6), fill=rgb('#FFC8B0'), width=3); s.soft(c, x, y, w, h, im, 17)

class Asia(Modern):
    """2018-25: bricks are blocks with a front face, the room is dark, hits print numbers."""
    hud = rgb('#0B0D10'); text = rgb('#F2E9D8'); trail = rgb('#7CF0C0'); capsule_rim = rgb('#F2E9D8'); rail = rgb('#8A7A60'); wagon = rgb('#3C3E46'); smog = (rgb('#2C2C32'), rgb('#54545C')); hot = rgb('#FF7A1A')
    fam = {'catch': rgb('#0E9F6E'), 'dodge': rgb('#D02020'), 'gamble': rgb('#D98A0B')}
    P = {'C': '#777C90', 'c': '#50546A', 'G': '#3E8C98', 'O': '#D8481E', '*': '#FFB020'}
    def field(s, c):
        t = art('tile-asia'); s.t = art('mat-asia')
        if t:
            t = cover(t, 252, 252, .5, Image.LANCZOS); t = ImageEnhance.Brightness(ImageEnhance.Contrast(ImageEnhance.Color(t).enhance(.5)).enhance(.8)).enhance(.42)
            for y in range(FY0*4, FY1*4, 252):
                for x in range(FX0*4, FX1*4, 252): c.im.paste(t, (x, y))
        else: c.rect(0, 0, W, H, rgb('#15171C'))
        yy, xx = np.mgrid[0:1920, 0:1080]; v = np.clip(1.25-np.hypot((xx-540)/760, (yy-1000)/1150)**2, .25, 1.15)
        c.im = Image.fromarray(np.clip(np.asarray(c.im, float)*v[..., None], 0, 255).astype('uint8'))
    def slab(s, w, h, top, bot):
        im = vgrad(w, h, [top, bot]); return shade(im, cover(s.t, w, h), 1.2) if s.t else im
    def frame(s, c):
        for x in (0, FX1): c.paste(s.slab(36, 1488, rgb('#4A4640'), rgb('#25231F')), x, 40)
        c.paste(s.slab(1080, 32, rgb('#5A554C'), rgb('#3A362F')), 0, 40); c.paste(s.slab(1008, 20, rgb('#1E1C19'), rgb('#0E0D0C')), 9, 48)
        c.rect(8.5, 48, .5, 364, rgb('#7A7264')); c.rect(FX1, 48, .5, 364, rgb('#7A7264')); c.rect(9, 47.5, 252, .5, rgb('#8A8272'))
    def dock(s, c):
        a = art('dock-asia'); c.rect(0, 412, W, 68, s.hud)
        if a: c.paste(ImageEnhance.Brightness(cover(a, 1080, 272, .6, Image.LANCZOS)).enhance(.85), 0, 412)
        c.rect(0, 412, W, .75, rgb('#7A7264'))
    shadow = Vietnam.shadow
    def brick(s, c, x, y, k):
        col = rgb(s.P[k]); w = 71; top = vgrad(w, 26, [mix(col, WHITE, .25), col]); front = vgrad(w, 10, [mix(col, BLACK, .5), mix(col, BLACK, .72)])
        if s.t: ox, oy = int(x*41) % (s.t.width-142), int(y*59) % (s.t.height-72); top = shade(top, s.t.crop((ox, oy, ox+142, oy+52)), 1.5); front = shade(front, s.t.crop((ox, oy, ox+142, oy+20)), 1.0)
        d = ImageDraw.Draw(top); d.line((0, 0, w, 0), fill=mix(col, WHITE, .6), width=2); d.line((0, 0, 0, 26), fill=mix(col, WHITE, .35), width=2); d.line((w-1, 0, w-1, 26), fill=mix(col, BLACK, .4), width=2)
        c.paste(top, x, y); c.paste(front, x, y+6.5)
        if k == '*':
            m = Image.new('L', c.im.size); ImageDraw.Draw(m).rectangle((x*4, y*4, x*4+w, y*4+35), fill=255); c.im = glow(c.im, m, rgb('#8A3000'), 22); c.paste(vgrad(w, 34, [rgb('#FFF3B0'), rgb('#FFB020'), rgb('#E04808')]), x, y)
            c.rect(x+7.5, y, 3, 8.5, rgb('#3A0A00'))
    def bat(s, c, x, y):
        w, h = BAT_W*4, BAT_H*4; m = Image.new('L', c.im.size); ImageDraw.Draw(m).rectangle((x*4, y*4, x*4+w, y*4+h), fill=255); c.im = glow(c.im, m, rgb('#0A5A40'), 24)
        c.paste(vgrad(w, 26, [rgb('#B8FFE0'), rgb('#20C890'), rgb('#0E9F6E')]), x, y); c.paste(vgrad(w, 10, [rgb('#075A40'), rgb('#03301F')]), x, y+6.5)
        for a in (x, x+BAT_W-8): c.paste(vgrad(32, 26, [rgb('#F2E9D8'), rgb('#A89878')]), a, y); c.paste(vgrad(32, 10, [rgb('#5A5040'), rgb('#2A251C')]), a, y+6.5)

ERAS = {'ny': NewYork, 'niagara': Niagara, 'denmark': Denmark, 'europe': Europe, 'vietnam': Vietnam, 'asia': Asia}
