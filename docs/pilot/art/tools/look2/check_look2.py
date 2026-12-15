"""Checks the Gridbreaker look: python -X utf8 docs/pilot/art/tools/look2/check_look2.py"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from core import *
from eras import ERAS
from render import NAMES, OUT, S, build

bad = []
def ok(name, cond, note=''):
    print('ok  ' if cond else 'FAIL', name, note)
    if not cond: bad.append(name)
px = {}
for e, n in NAMES.items():
    im = Image.open(OUT+n+'.png').convert('RGB'); a = np.asarray(im); px[e] = a
    ok(f'{e}: 1080x1920', im.size == (1080, 1920))
    ok(f'{e}: saved picture is what the code draws', np.array_equal(a, np.asarray(build(e))))
    b = 4 // ERAS[e].u
    if b > 1: g = a[::b, ::b]; ok(f'{e}: one pixel size, {b}x{b}', np.array_equal(np.repeat(np.repeat(g, b, 0), b, 1), a))
    cap = ERAS[e].colours
    if cap: k = len(np.unique(a.reshape(-1, 3), axis=0)); ok(f'{e}: at most {cap} colours', k <= cap, f'({k})')
    rows = [set(r.upper()) - {'.', '*'} for r in LEVELS[e]]; first = {k: min(i for i, r in enumerate(rows) if k in r) for k in 'CGO'}; last = {k: max(i for i, r in enumerate(rows) if k in r) for k in 'CGO'}
    ok(f'{e}: coal starts on top, oil ends at the bottom', first['C'] < first['G'] < first['O'] and last['C'] < last['O'] and last['G'] <= last['O'])
    ok(f'{e}: every wall row is {COLS} bricks wide', all(len(r) == COLS for r in LEVELS[e]))
    y, x = S[e][4][1]*4, S[e][4][0]*4; white = a[y-4:y+4, x-4:x+4]
    ok(f'{e}: ball core is pure white', (white == 255).all())
ok('six different brick pictures', len({tuple(v) for v in LEVELS.values()}) == 6)
ok('14 drops, 14 different glyphs', len(G) == len(set(G.values())) == len(FAMILY) == 14)
src = open(os.path.dirname(os.path.abspath(__file__))+'/render.py', encoding='utf-8').read() + open(os.path.dirname(os.path.abspath(__file__))+'/eras.py', encoding='utf-8').read()
ok('no system font', not re.search(r'truetype|ImageFont', src))
for f in os.listdir(os.path.dirname(os.path.abspath(__file__))):
    if f.endswith('.py'): k = len(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f), encoding='utf-8').read().splitlines()); ok(f'{f}: at most 1000 lines', k <= 1000, f'({k})')
print('ALL PASS' if not bad else f'{len(bad)} FAILED: {bad}'); sys.exit(bool(bad))
