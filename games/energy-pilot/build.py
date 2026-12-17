"""Bundle Gridbreaker into one self-contained HTML file: games/energy-pilot/index.html."""
import base64, io, json, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GAME_DIR = os.path.join(ROOT, 'games', 'energy-pilot')
SRC_DIR = os.path.join(GAME_DIR, 'src')
ART_DIR = os.path.join(ROOT, 'docs', 'pilot', 'art', 'look2')
PU_DIR = os.path.join(ROOT, 'docs', 'pilot', 'art', 'powerups')
PC_DIR = os.path.join(ROOT, 'docs', 'pilot', 'art', 'postcards')
PHASER_JS = os.path.join(ROOT, 'node_modules', 'phaser', 'dist', 'phaser.min.js')
OUT_HTML = os.path.join(GAME_DIR, 'index.html')

ART_SPECS = {
    'dock-ny':      (540, 136, 76),
    'dock-niagara': (540, 136, 76),
    'dock-denmark': (540, 136, 76),
    'dock-europe':  (540, 136, 76),
    'dock-vietnam': (540, 136, 78),
    'dock-asia':    (540, 136, 78),
    'mat-vietnam':  (360, 480, 72),
    'mat-asia':     (360, 480, 72),
    'tile-asia':    (256, 256, 72),
}

FAM_IDS = ['clean', 'trouble', 'gamble']
ICON_IDS = [
    'solar', 'wind', 'hydro', 'nuclear', 'geo', 'battery', 'link',
    'brownout', 'curtail', 'trip', 'fusion', 'gas', 'negative', 'flip',
]
ERA_IDS = ['ny', 'niagara', 'denmark', 'europe', 'vietnam', 'asia']

SRC_FILES = ['config.js', 'audio.js', 'render.js', 'overlays.js', 'entities.js', 'game.js']


def encode_img(path, w, h, q, rgba=False):
    if not os.path.exists(path):
        raise FileNotFoundError(f'Missing approved art asset: {path}')
    im = Image.open(path).convert('RGBA' if rgba else 'RGB')
    if w and h and (im.width != w or im.height != h):
        im = im.resize((w, h), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=q, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode('ascii')


def encode_art():
    out = {}
    for key, (w, h, q) in ART_SPECS.items():
        out[key] = encode_img(os.path.join(ART_DIR, key + '.png'), w, h, q, rgba=False)
    for fam in FAM_IDS:
        out['fam-' + fam] = encode_img(os.path.join(PU_DIR, f'family-{fam}.png'), 480, 270, 78, rgba=False)
    for iid in ICON_IDS:
        out['icon-' + iid] = encode_img(os.path.join(PU_DIR, 'icons', f'{iid}.png'), 192, 96, 84, rgba=True)
    for era in ERA_IDS:
        out['postcard-' + era] = encode_img(os.path.join(PC_DIR, f'postcard-{era}.png'), 640, 360, 78, rgba=False)
    return out


def build():
    if not os.path.exists(PHASER_JS):
        raise FileNotFoundError(f'Missing Phaser 4.3 bundle: {PHASER_JS}')
    phaser = open(PHASER_JS, encoding='utf-8').read()
    art_json = json.dumps(encode_art(), separators=(',', ':'))

    parts = []
    for name in SRC_FILES:
        p = os.path.join(SRC_DIR, name)
        if not os.path.exists(p):
            raise FileNotFoundError(f'Missing source module: {p}')
        parts.append(f'// === {name} ===\n' + open(p, encoding='utf-8').read())

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>Gridbreaker</title>
<style>
html,body{{margin:0;padding:0;width:100%;height:100%;background:#06080b;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none}}
#game{{width:100%;height:100%;position:relative;overflow:hidden}}
canvas{{display:block;touch-action:none;outline:none}}
</style>
</head>
<body>
<div id="game" tabindex="0"></div>
<script>{phaser}</script>
<script>window.GB=window.GB||{{}};window.GB.ART={art_json};</script>
<script>
{chr(10).join(parts)}
</script>
</body>
</html>
"""
    open(OUT_HTML, 'w', encoding='utf-8', newline='\n').write(html)
    size_kb = os.path.getsize(OUT_HTML) / 1024
    print(f'Built {OUT_HTML}: {size_kb:.1f} KB ({size_kb/1024:.2f} MB)')
    if size_kb > 16 * 1024:
        print('ERROR: exceeds 16 MB artifact limit', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    build()
