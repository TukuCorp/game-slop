"""The shipped page must embed the new art from docs/pilot/art/local for title, title-wide, bg-ny, boss-baron."""
import json, os, sys
sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GAME = os.path.join(ROOT, 'games', 'energy-pilot')
sys.path.insert(0, GAME)
import build
html = open(os.path.join(GAME, 'index.html'), encoding='utf-8').read()
a = html.index('window.GB.ART=') + len('window.GB.ART=')
b = html.index(';window.GB.ATLAS=', a)
art = json.loads(html[a:b])
c = html.index('window.GB.LOCAL_ART=') + len('window.GB.LOCAL_ART=')
d = html.index(';</script>', c)
local = json.loads(html[c:d])
L = build.LOCAL_DIR; F = build.FEVER_DIR
spec = {
    'title': ('title.png', dict(max_w=900, max_h=1600, q=78, rgba=False)),
    'title-wide': ('title-wide.png', dict(max_w=1600, max_h=900, q=76, rgba=False)),
    'bg-ny': ('bg-ny.png', dict(max_w=900, max_h=1600, q=72, rgba=False)),
    'boss-baron': ('boss-baron.png', dict(max_w=840, max_h=840, q=80, rgba=True, clean_boss=True)),
}
for key, (fn, kw) in spec.items():
    assert key in local['used'], f'{key} not in LOCAL_ART.used: {local["used"]}'
    assert key in art, f'{key} not in ART'
    expect = build.encode_img(os.path.join(L, fn), **kw)
    assert art[key] == expect, f'embedded {key} is not the encoding of local/{fn}'
    fp = os.path.join(F, fn)
    if os.path.exists(fp) and key != 'title-wide':
        old = build.encode_img(fp, **kw)
        assert art[key] != old, f'{key} equals the old fever picture'
    print(f'{key}: embedded == local/{fn}')
print('used=' + ','.join(local['used']))
print('LOCAL_ART_OK')
