# Measures real brick-breaker screenshots against a set of Gridbreaker mock-ups.
# python -X utf8 research/measure_look.py   (needs the git-ignored _refs/ screenshots and _look/ art)
import csv, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

R = '_refs/img/'
# empty play area (no bricks, no paddle) and brick area, as x0,y0,x1,y1 in image pixels
AREAS = {
 '1976-breakout': ((10,115,200,245),(8,52,205,92)), '1986-arkanoid-arcade': ((10,112,208,222),(8,56,216,102)),
 '1986-arkanoid-nes': ((20,115,170,195),(16,62,120,100)), '1987-arkanoid-revenge-of-doh': ((12,132,205,222),(10,58,214,112)),
 '1987-batty': ((14,88,236,165),(70,34,200,56)), '1989-alleyway': ((10,62,118,122),(10,32,110,56)),
 '1990-thunder-and-lightning': ((20,190,350,240),(52,64,330,135)), '1996-dx-ball': ((24,330,612,440),(22,150,616,210)),
 '1997-arkanoid-doh-it-again': ((62,170,235,232),(60,50,190,150)), '1998-dx-ball-2': ((24,330,610,450),(95,290,260,320)),
 '2002-jardinains': ((10,310,590,560),(50,170,150,240)), '2004-breakquest': ((20,310,610,410),None),
 '2007-arkanoid-ds': ((62,140,196,310),(60,55,200,125)), '2011-wizorb': ((54,160,262,186),(115,26,205,150)),
 '2022-breakout-recharged': ((390,1330,3450,1850),(390,290,3450,1200)),
}
def noise(im, width_of_field):
    """mean brightness step between neighbouring pixels once the field is scaled to 256 px wide"""
    s = 256 / width_of_field
    g = np.asarray(im.convert('L').resize((max(8, round(im.width*s)), max(8, round(im.height*s))), Image.BOX), float)
    return (np.abs(np.diff(g, axis=0)).mean() + np.abs(np.diff(g, axis=1)).mean()) / 2
def chroma(px):
    """how saturated the colourful quarter of the wall is: 75th percentile of max-min channel"""
    a = np.asarray(px, int).reshape(-1, 3); return float(np.percentile(a.max(1) - a.min(1), 75))
def num(v):
    try: return float(v)
    except ValueError: return None
def main():
    rows = []
    for f in ('_refs/refs-a.tsv', '_refs/refs-b.tsv'):
        for r in csv.DictReader(open(f, encoding='utf-8'), delimiter='\t'):
            k = r['file'].split('/')[-1][:-4]
            if k not in AREAS: continue
            im = Image.open(R + k + '.png').convert('RGB'); e, b = AREAS[k]
            bw, bh, gx, gy = (num(r[c]) for c in ('brick_w', 'brick_h', 'gap_x', 'gap_y'))
            rows.append((k, r['columns'], 100*(1 - bw*bh/((bw+gx)*(bh+gy))), bw/bh, noise(im.crop(e), num(r['field_w'])), chroma(im.crop(b)) if b else None))
    print(f"{'image':32}{'columns':>8}{'gap %':>8}{'w:h':>7}{'field noise':>13}{'brick colour':>14}")
    show = lambda r: print(f"{r[0]:32}{r[1]:>8}{r[2]:8.0f}{r[3]:7.1f}{r[4]:13.1f}{r[5] if r[5] is not None else '-':>14}")
    for r in sorted(rows): show(r)
    med = lambda i: float(np.median([float(r[i]) for r in rows if r[i] is not None]))
    print(f"{'MEDIAN of real games':32}{med(1):>8.0f}{med(2):8.0f}{med(3):7.1f}{med(4):13.1f}{med(5):>14.0f}\n")
    sys.path.insert(0, 'docs/pilot/art/tools')
    import mockups as m
    import json
    scenes = json.load(open('docs/pilot/art/tools/scenes.json', encoding='utf-8'))
    names = {'ny':'1-newyork','niagara':'2-niagara','denmark':'3-denmark','europe':'4-europe','vietnam':'5-vietnam','asia':'6-asia'}
    ours = []
    for s, (era, n) in zip(scenes, names.items()):
        bg = m.load_bg(era).convert('RGB'); mk = np.asarray(Image.open(f'docs/pilot/art/mockups/{n}.png').convert('RGB'))
        px = [mk[r['y']+8:r['y']+48, int(31+57.5-57+c*129)+8:int(31+57.5-57+c*129)+107].reshape(-1, 3) for r in s['rows'] for c in range(8) if c not in r['missing']]
        ours.append(('old ' + n, '8', 100*(1 - 115*56/(129*80)), 115/56, noise(bg.crop((0,800,1080,1560)), 1080), chroma(np.concatenate(px)), noise(bg.crop((0,290,1080,800)), 1080)))
    for r in ours: show(r); print(f"{'    same, behind the bricks':32}{'':23}{r[6]:13.1f}")
    print()
    sys.path.insert(0, 'docs/pilot/art/tools/look2')
    from core import cells, WALL_Y
    gap = {'ny': (17, 7), 'niagara': (17, 8), 'denmark': (18, 9), 'europe': (18, 9), 'vietnam': (17.5, 8.5), 'asia': (17.75, 9)}
    for era, n in names.items():
        mk = np.asarray(Image.open(f'docs/pilot/art/look2/mockups/{n}.png').convert('RGB')); w, h = gap[era]
        px = [mk[(WALL_Y+r*9)*4+4:(WALL_Y+r*9)*4+32, 36+c*72+4:36+c*72+66].reshape(-1, 3) for r, c, k in cells(era)]
        show(('new ' + n, '14', 100*(1 - w*h/(18*9)), w/h, noise(Image.fromarray(mk[860:1130, 40:340]), 1008), chroma(np.concatenate(px))))
    print('\nNot measured (no regular brick grid or a tilted camera):', ', '.join(sorted(set(f[:-4] for f in os.listdir(R)) - set(AREAS))))
if __name__ == '__main__': main()
