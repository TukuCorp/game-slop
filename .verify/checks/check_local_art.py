"""The shipped page must embed all 20 pictures from docs/pilot/art/local, with weak spots on the painted glow."""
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
}
for era in build.ERA_IDS:
    spec[f'bg-{era}'] = (f'bg-{era}.png', dict(max_w=900, max_h=1600, q=72, rgba=False))
    spec[f'bg-{era}-wide'] = (f'bg-{era}-wide.png', dict(max_w=1600, max_h=900, q=70, rgba=False))
for bid in build.BOSS_IDS:
    spec[f'boss-{bid}'] = (f'boss-{bid}.png', dict(max_w=840, max_h=840, q=80, rgba=True, clean_boss=True))
assert len(spec) == 20
wrong = []
for key, (fn, kw) in spec.items():
    if key not in local['used'] or art.get(key) != build.encode_img(os.path.join(L, fn), **kw):
        wrong.append(key)
        continue
    fp = os.path.join(F, fn)
    assert not os.path.exists(fp) or art[key] != build.encode_img(fp, **kw), f'{key} equals the old fever picture'
assert not wrong, f'not the local picture: {wrong}'
# "as before": byte for byte the pictures the committed page shipped, so editing the source files cannot hide a change
import subprocess
old = subprocess.run(['git', 'show', 'HEAD:games/energy-pilot/index.html'], cwd=ROOT, capture_output=True, check=True).stdout.decode('utf-8')
old = json.loads(old[old.index('window.GB.ART=') + len('window.GB.ART='):old.index(';window.GB.ATLAS=')])
changed = [k for k in spec if old.get(k) != art.get(k)]
assert not changed, f'differs from the committed build: {changed}'
print('same_as_HEAD=20')
# Each weak spot must land on a bright warm patch of the figure as the game crops it.
for bid in build.BOSS_IDS:
    im = build.clean_boss_rgba(build.Image.open(os.path.join(L, f'boss-{bid}.png')))
    x, y = local['weak'][bid]
    cx, cy = int(x * im.width), int(y * im.height)
    patch = im.crop((cx - 45, cy - 45, cx + 45, cy + 45)).resize((1, 1), build.Image.BOX)   # mean: a grate bar or needle may sit on the exact point
    r, g, b, alpha = patch.getpixel((0, 0))
    print(f'boss-{bid}: crop {im.size} weak patch {(r, g, b, alpha)}')
    assert alpha > 200 and r > 130 and r > b * 1.3, f'boss-{bid} weak spot is off the glow'
print('used=' + ','.join(local['used']))
print('LOCAL_ART_OK')
