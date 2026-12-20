"""Title, subtitle and best score must sit on clear paper: little dark ink of the title picture behind them."""
import os, sys
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
URL = 'file:///' + os.path.join(ROOT, 'games', 'energy-pilot', 'index.html').replace(os.sep, '/')
JS = """() => { const s = GB._game.scene.getScene('TitleScene'), g = s.coverImg.getBounds();
  return s.children.list.filter(o => o.texture && /^txt_(title|subtitle|best)_/.test(o.texture.key)).map(o => {
    const b = o.getBounds(); return [o.texture.key.split('_')[1], (b.x - g.x) / g.width, (b.y - g.y) / g.height, b.width / g.width, b.height / g.height]; }); }"""
bad = []
with sync_playwright() as p:
    try:
        b = p.chromium.launch()
    except Exception:
        b = p.chromium.launch(channel='chrome')
    for name, pic, opts in (('phone', 'title', dict(viewport={'width': 393, 'height': 852}, has_touch=True, is_mobile=True)),
                            ('desktop', 'title-wide', dict(viewport={'width': 1600, 'height': 900}))):
        page = b.new_context(**opts).new_page()
        page.goto(URL)
        page.wait_for_function("() => window.GB && GB._game && GB._game.scene.isActive('TitleScene') && GB._game.scene.getScene('TitleScene').coverImg")
        rows = page.evaluate(JS)
        assert sorted(r[0] for r in rows) == ['best', 'subtitle', 'title'], rows
        im = Image.open(os.path.join(ROOT, 'docs', 'pilot', 'art', 'local', pic + '.png')).convert('L')
        for key, x, y, w, h in rows:
            assert x >= 0 and x + w <= 1, (name, key, x, w)
            box = im.crop((int(x * im.width), int(y * im.height), int((x + w) * im.width), int((y + h) * im.height)))
            px = box.tobytes()
            dark = sum(v < 150 for v in px) / len(px)
            print(f'{name} {key}: {dark:.1%} dark ink behind')
            if dark > 0.02:
                bad.append(f'{name} {key}')
    b.close()
assert not bad, f'lettering over dark ink: {bad}'
print('TITLE_CLEAR_OK')
