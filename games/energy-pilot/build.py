"""Bundle Gridbreaker twice from the same sources and art:
  games/energy-pilot/index.html  one self-contained file, for file:// and the checks
  docs/gridbreaker/              the page GitHub Pages serves: a small page, Phaser, the game and one file per picture or
                                 track, so that a phone starts after the title picture and gets the rest behind it
Enforces:
  - Every games/energy-pilot/src/*.js <= 1000 lines
  - All required Fever Dream art assets in docs/pilot/art/fever/ present (unless --allow-standins)
  - Built games/energy-pilot/index.html <= 9 MB
"""
import base64, glob, hashlib, io, json, os, shutil, subprocess, sys, tempfile
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GAME_DIR = os.path.join(ROOT, 'games', 'energy-pilot')
SRC_DIR = os.path.join(GAME_DIR, 'src')
FEVER_DIR = os.path.join(ROOT, 'docs', 'pilot', 'art', 'fever')
LOCAL_DIR = os.path.join(ROOT, 'docs', 'pilot', 'art', 'local')   # period art: title, backdrops, bosses
PHASER_JS = os.path.join(ROOT, 'node_modules', 'phaser', 'dist', 'phaser-arcade-physics.min.js')   # all of Phaser but Matter physics, which the game does not use
OUT_HTML = os.path.join(GAME_DIR, 'index.html')
WEB_DIR = os.path.join(ROOT, 'docs', 'gridbreaker')

ERA_IDS = ['ny', 'niagara', 'denmark', 'europe', 'vietnam', 'asia']
BOSS_IDS = ['baron', 'sturgeon', 'kraken', 'hydra', 'junk', 'dragon']
SRC_FILES = [
    'config.js', 'assets.js', 'audio.js', 'music.js', 'fireworks.js', 'weapons.js',
    'city.js', 'stages.js', 'bossrig.js', 'bosses.js', 'challenges.js', 'render.js', 'eralook.js', 'eraframe.js', 'debris.js', 'overlays.js',
    'chains.js', 'entities.js', 'scenes.js', 'focus.js', 'cards.js', 'hud.js', 'scoring.js', 'balls.js', 'game.js',
]

MAX_HTML_BYTES = 9 * 1024 * 1024
MAX_SRC_LINES = 1000


def drop_corner_mark(im):
    """Erase the small generator mark that floats alone in the bottom-right corner, so it cannot widen the crop."""
    k = 4
    w, h = im.width // k, im.height // k
    solid = im.getchannel('A').resize((w, h), Image.BOX).point(lambda a: 255 if a > 10 else 0).load()
    seen, parts = set(), []
    for start in ((x, y) for y in range(h) for x in range(w)):
        if start in seen or not solid[start]:
            continue
        seen.add(start)
        part, stack = [], [start]
        while stack:
            x, y = stack.pop()
            part.append((x, y))
            for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= n[0] < w and 0 <= n[1] < h and n not in seen and solid[n]:
                    seen.add(n)
                    stack.append(n)
        parts.append(part)
    biggest = max((len(p) for p in parts), default=0)
    for part in parts:
        x0, y0 = min(p[0] for p in part), min(p[1] for p in part)
        if len(part) < biggest * 0.03 and x0 > w * 0.78 and y0 > h * 0.72:
            x1, y1 = max(p[0] for p in part) + 1, max(p[1] for p in part) + 1
            im.paste((0, 0, 0, 0), (max(0, x0 - 1) * k, max(0, y0 - 1) * k, (x1 + 1) * k, (y1 + 1) * k))
    return im


def clean_boss_rgba(im):
    """Crop only the empty margin around visible pixels; near-invisible specks do not count."""
    im = drop_corner_mark(im.convert('RGBA'))
    bbox = im.getchannel('A').point(lambda a: 255 if a > 10 else 0).getbbox()
    if bbox:
        im = im.crop(bbox)
    return im


def encode_img(path, max_w, max_h, q, rgba=False, exact_size=False, clean_boss=False):
    im = Image.open(path).convert('RGBA' if rgba else 'RGB')
    if clean_boss and rgba:
        im = clean_boss_rgba(im)
    if exact_size and max_w and max_h:
        if im.width != max_w or im.height != max_h:
            im = im.resize((max_w, max_h), Image.LANCZOS)
    elif max_w and max_h:
        scale = min(max_w / im.width, max_h / im.height, 1.0)
        if scale < 1.0:
            im = im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=q, method=4)
    return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode('ascii')


def scale_atlas_json(atlas, sx, sy):
    """Scale Phaser atlas frame coordinates cleanly if atlas image is downsized."""
    if sx == 1.0 and sy == 1.0:
        return atlas
    out = json.loads(json.dumps(atlas))
    frames = out.get('frames')
    def scale_rect(r):
        if isinstance(r, dict):
            if 'x' in r: r['x'] = int(round(r['x'] * sx))
            if 'y' in r: r['y'] = int(round(r['y'] * sy))
            if 'w' in r: r['w'] = max(1, int(round(r['w'] * sx)))
            if 'h' in r: r['h'] = max(1, int(round(r['h'] * sy)))
    if isinstance(frames, dict):
        for f in frames.values():
            scale_rect(f.get('frame'))
            scale_rect(f.get('spriteSourceSize'))
            scale_rect(f.get('sourceSize'))
    elif isinstance(frames, list):
        for f in frames:
            scale_rect(f.get('frame'))
            scale_rect(f.get('spriteSourceSize'))
            scale_rect(f.get('sourceSize'))
    if isinstance(out.get('meta'), dict) and isinstance(out['meta'].get('size'), dict):
        scale_rect(out['meta']['size'])
    return out


def encode_atlas(png_path, json_path, max_dim=1024, q=80):
    im = Image.open(png_path).convert('RGBA')
    ow, oh = im.size
    scale = min(max_dim / ow, max_dim / oh, 1.0)
    nw, nh = max(1, int(round(ow * scale))), max(1, int(round(oh * scale)))
    if (nw, nh) != (ow, oh):
        im = im.resize((nw, nh), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=q, method=4)
    uri = 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode('ascii')
    atlas = json.loads(open(json_path, encoding='utf-8').read())
    atlas = scale_atlas_json(atlas, nw / ow, nh / oh)
    return uri, atlas


def encode_audio(path):
    """Compress audio to compact mono MP3 (via ffmpeg if available) to stay under the 9 MB budget."""
    ext = os.path.splitext(path)[1].lower()
    ffmpeg = shutil.which('ffmpeg')
    if ffmpeg and (ext == '.wav' or os.path.getsize(path) > 450 * 1024):
        with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as tf:
            tmp_mp3 = tf.name
        try:
            cmd = [ffmpeg, '-y', '-i', path, '-ac', '1', '-ar', '32000', '-b:a', '56k', tmp_mp3]
            res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            if res.returncode == 0 and os.path.exists(tmp_mp3) and os.path.getsize(tmp_mp3) > 0:
                raw = open(tmp_mp3, 'rb').read()
                return 'data:audio/mpeg;base64,' + base64.b64encode(raw).decode('ascii')
        finally:
            try: os.remove(tmp_mp3)
            except OSError: pass
    raw = open(path, 'rb').read()
    mime = 'audio/mpeg' if ext == '.mp3' else ('audio/ogg' if ext == '.ogg' else 'audio/wav')
    return f'data:{mime};base64,' + base64.b64encode(raw).decode('ascii')


def encode_all_art(allow_standins=False):
    art = {}
    atlases = {}
    missing = []

    def require_fever(fname):
        p = os.path.join(FEVER_DIR, fname)
        if not os.path.exists(p):
            missing.append(fname)
            return None
        return p

    local_used = []

    def picture(name):
        """Period art from local/ once it exists, else the fever picture."""
        p = os.path.join(LOCAL_DIR, f'{name}.png')
        if os.path.exists(p):
            local_used.append(name)
            return p
        return require_fever(f'{name}.png')

    def add_wide(name, q):
        p = os.path.join(LOCAL_DIR, f'{name}-wide.png')
        if os.path.exists(p):
            local_used.append(f'{name}-wide')
            art[f'{name}-wide'] = encode_img(p, 1600, 900, q, rgba=False)

    # 1. Title screen, portrait and landscape
    p = picture('title')
    if p:
        art['title'] = encode_img(p, 900, 1600, 78, rgba=False)
    add_wide('title', 76)

    # 2. Six full-height era backdrops (crisp for 1080x1920)
    for era in ERA_IDS:
        p = picture(f'bg-{era}')
        if p:
            art[f'bg-{era}'] = encode_img(p, 900, 1600, 72, rgba=False)
        add_wide(f'bg-{era}', 70)

    # 3. Six transparent boss sprites (high-res for 75-92% field width bosses)
    for bid in BOSS_IDS:
        p = picture(f'boss-{bid}')
        if p:
            art[f'boss-{bid}'] = encode_img(p, 840, 840, 80, rgba=True, clean_boss=True)

    # 4. Weapons & bricks atlases
    for name, dim in (('weapons', 1024), ('bricks', 768)):
        pp = require_fever(f'{name}.png')
        jp = require_fever(f'{name}.json')
        if pp and jp:
            uri, atlas = encode_atlas(pp, jp, max_dim=dim, q=82)
            art[name] = uri
            atlases[name] = atlas

    # 5. Music tracks (music-*.mp3 or music-*.wav)
    music_files = sorted(
        glob.glob(os.path.join(FEVER_DIR, 'music-*.mp3')) +
        glob.glob(os.path.join(FEVER_DIR, 'music-*.wav'))
    )
    if not music_files:
        missing.append('music-*.mp3|wav')
    else:
        for mf in music_files:
            stem = os.path.splitext(os.path.basename(mf))[0]
            art[stem] = encode_audio(mf)

    if missing and not allow_standins:
        raise FileNotFoundError(
            'Missing required Fever Dream art assets in docs/pilot/art/fever/: ' + ', '.join(missing)
        )
    if missing:
        print(f'WARN (--allow-standins): missing {len(missing)} fever assets: {", ".join(missing)}')

    # Where each local boss is hurt, as fractions of the cropped figure
    manifest = os.path.join(LOCAL_DIR, 'manifest.json')
    files = json.load(open(manifest, encoding='utf-8'))['files'] if os.path.exists(manifest) else []
    weak = {f['name'][5:-4]: f['weak'] for f in files
            if f.get('weak') and f['name'].startswith('boss-') and f['name'][:-4] in local_used}
    wanted = [n + s for n in ['title'] + [f'bg-{e}' for e in ERA_IDS] for s in ('', '-wide')] + [f'boss-{b}' for b in BOSS_IDS]
    still_old = [n for n in wanted if n not in local_used]
    print(f'  period art: {len(local_used)} of {len(wanted)}' + (f'; still missing: {", ".join(still_old)}' if still_old else ''))
    return art, atlases, {'used': local_used, 'weak': weak}


def check_src_lines():
    over = []
    for name in SRC_FILES:
        p = os.path.join(SRC_DIR, name)
        if not os.path.exists(p):
            raise FileNotFoundError(f'Missing source module: {p}')
        lines = len(open(p, encoding='utf-8').readlines())
        print(f'  src/{name}: {lines} lines')
        if lines > MAX_SRC_LINES:
            over.append(f'{name} ({lines} > {MAX_SRC_LINES})')
    if over:
        raise RuntimeError('Source file(s) exceed 1000-line cap: ' + ', '.join(over))


def page(scripts):
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<link rel="icon" href="data:,">
<title>Gridbreaker</title>
<style>
html,body{{margin:0;padding:0;width:100%;height:100%;background:#060812;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none}}
#game{{width:100%;height:100%;position:relative;overflow:hidden}}
canvas{{display:block;touch-action:none;outline:none}}
</style>
</head>
<body>
<div id="game" tabindex="0"></div>
{scripts}
</body>
</html>
"""


def data_js(art, atlases, local_art):
    pack = lambda o: json.dumps(o, separators=(',', ':'))
    return f'window.GB=window.GB||{{}};window.GB.ART={pack(art)};window.GB.ATLAS={pack(atlases)};window.GB.LOCAL_ART={pack(local_art)};'


# config.js wantsLandscape() as a media query
WIDE_MEDIA = '(pointer: fine) and (min-height: 600px) and (min-aspect-ratio: 6/5)'


def write_web(phaser, game, art, atlases, local_art):
    """The served page. The address of each file carries its hash, so a browser never mixes two versions."""
    files = {}

    def add(name, data):
        files[name] = data
        return f'{name}?v={hashlib.sha256(data).hexdigest()[:10]}'

    where = {}
    for key, uri in art.items():
        kind, body = uri.split(';base64,')
        ext = {'data:image/webp': 'webp', 'data:audio/mpeg': 'mp3', 'data:audio/ogg': 'ogg', 'data:audio/wav': 'wav'}[kind]
        where[key] = add(f'art/{key}.{ext}', base64.b64decode(body))
    srcs = [add('phaser.js', phaser.encode()), add('game.js', (data_js(where, atlases, local_art) + '\n' + game).encode())]
    # The title's picture comes down beside the scripts, not after they have run
    early = [f'<link rel="preload" as="fetch" crossorigin href="{where[key]}" media="{media}">'
             for key, media in (('title', f'not all and {WIDE_MEDIA}'), ('title-wide', WIDE_MEDIA))]
    files['index.html'] = page('\n'.join(early + [f'<script src="{s}"></script>' for s in srcs])).encode()
    os.makedirs(os.path.join(WEB_DIR, 'art'), exist_ok=True)
    for name, data in files.items():
        open(os.path.join(WEB_DIR, name), 'wb').write(data)
    for old in glob.glob(os.path.join(WEB_DIR, 'art', '*')):
        if f'art/{os.path.basename(old)}' not in files:
            os.remove(old)
    print(f'Built {WEB_DIR}: {len(files)} files, {sum(map(len, files.values()))/1024:.1f} KB')


def build(allow_standins=False):
    if not os.path.exists(PHASER_JS):
        raise FileNotFoundError(f'Missing Phaser 4.3 bundle: {PHASER_JS}')
    check_src_lines()
    phaser = open(PHASER_JS, encoding='utf-8').read()
    art, atlases, local_art = encode_all_art(allow_standins=allow_standins)
    game = '\n'.join(f'// === {name} ===\n' + open(os.path.join(SRC_DIR, name), encoding='utf-8').read() for name in SRC_FILES)

    html = page(f'<script>{phaser}</script>\n<script>{data_js(art, atlases, local_art)}</script>\n<script>\n{game}\n</script>')
    open(OUT_HTML, 'w', encoding='utf-8', newline='\n').write(html)
    size_bytes = os.path.getsize(OUT_HTML)
    size_mb = size_bytes / (1024 * 1024)
    print(f'Built {OUT_HTML}: {size_bytes/1024:.1f} KB ({size_mb:.2f} MB) | {len(art)} art/music keys')
    if size_bytes > MAX_HTML_BYTES:
        print(f'ERROR: exceeds 9 MB limit ({size_mb:.2f} MB)', file=sys.stderr)
        sys.exit(1)
    write_web(phaser, game, art, atlases, local_art)


if __name__ == '__main__':
    allow = '--allow-standins' in sys.argv
    build(allow_standins=allow)
