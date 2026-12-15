"""Puts the current look into the workflow page: python -X utf8 docs/pilot/art/tools/look2/page_art.py"""
import base64, io, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from core import *
from eras import ERAS
from render import NAMES, OUT

PAGE = 'docs/pilot/first-game-workflow.html'
def uri(im, q=82, **k):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, **k); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
def cut(era, draw, w, h, out):
    """draws once on black and once on white; the difference is the transparency"""
    a = []
    for bg in ((0, 0, 0), (255, 255, 255)):
        e = ERAS[era](); e.t = None; c = Canvas(e.u, bg); draw(e, c); a.append(np.asarray(c.im.crop((0, 0, w*e.u, h*e.u)), float))
    al = np.clip(1-(a[1]-a[0]).mean(2)/255, 0, 1); rgbv = np.where(al[..., None] > .01, a[0]/np.maximum(al, .01)[..., None], 0)
    im = Image.fromarray(np.dstack([np.clip(rgbv, 0, 255), al*255]).astype('uint8'), 'RGBA')
    return uri(im.resize((out, round(out*h/w)), Image.NEAREST), lossless=True)
drop = lambda era, n, out=112: cut(era, lambda e, c: e.drop(c, n, 2, 2), 30, 18, out)
def brick(k, y): return cut('denmark', lambda e, c: e.brick(c, 0, 0, k), 18, 9, 72)
foe = {
 'train': lambda e, c: e.train(c, -92, 8), 'smog': lambda e, c: e.smogpatch(c, 2, 4),
 'slick': lambda e, c: e.slick(c, 0, 2),
 'chain': lambda e, c: ([e.brick(c, x, 6, 'G') for x in (0, 18, 36)], e.chain(c, 6, 0, 54)),
}
pic = {e: uri(Image.open(OUT+n+'.png').convert('RGB').resize((540, 960), Image.BOX if ERAS[e].u == 4 else Image.NEAREST), 78) for e, n in NAMES.items()}
pic['drop'] = {n: drop('denmark', n) for n in G}
pic['brick'] = {k: brick(k, 0) for k in 'CGO'}
pic['foe'] = {k: cut('denmark', f, *((36, 30) if k == 'train' else {'smog': (56, 24), 'slick': (56, 9), 'chain': (54, 18)}[k]), 112 if k != 'train' else 72) for k, f in foe.items()}
pic['row'] = {e: [drop(e, n) for n in ('solar', 'trip', 'fusion')] for e in NAMES}
s = open(PAGE, encoding='utf-8').read(); new, k = re.subn(r'const PIC=\{.*?\};\n', lambda m: 'const PIC='+json.dumps(pic, separators=(',', ':'))+';\n', s, count=1, flags=re.S)
assert k == 1; open(PAGE, 'w', encoding='utf-8', newline='\n').write(new); print('page', len(new)//1024, 'KB')
if len(sys.argv) > 1:                       # contact sheet for a look
    ims = [Image.open(io.BytesIO(base64.b64decode(v.split(',')[1]))).convert('RGBA') for g in ('drop', 'brick', 'foe') for v in pic[g].values()] + [Image.open(io.BytesIO(base64.b64decode(v.split(',')[1]))).convert('RGBA') for r in pic['row'].values() for v in r]
    sh = Image.new('RGBA', (7*130, 120*((len(ims)+6)//7)), '#0b0d10')
    for i, im in enumerate(ims): sh.alpha_composite(im, (i%7*130+5, i//7*120+5))
    sh.save(sys.argv[1])
