"""docs/gridbreaker/ (served by GitHub Pages) must be the tested single-file build in pieces: the same Phaser, game code, pictures
and music byte for byte, every address carrying the hash of its file, and nothing else in the folder."""
import base64, hashlib, json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WEB = os.path.join(ROOT, 'docs', 'gridbreaker')
MARK = '// === config.js ==='


def text(*p):
    return open(os.path.join(*p), encoding='utf-8', newline='').read()


def served(address):
    name, version = address.split('?v=')
    data = open(os.path.join(WEB, name), 'rb').read()
    assert hashlib.sha256(data).hexdigest()[:10] == version, f'{name} is not the file its address names'
    seen.add(name)
    return data


def art_of(js):
    return json.loads(re.search(r'window\.GB\.ART=(\{.*?\});window\.GB\.ATLAS', js, re.S).group(1))


seen = {'index.html'}
one, page = text(ROOT, 'games', 'energy-pilot', 'index.html'), text(WEB, 'index.html')
scripts = re.findall(r'<script src="([^"]+)"></script>', page)
assert [s.split('?')[0] for s in scripts] == ['phaser.js', 'game.js'], scripts
phaser, game = (served(s).decode() for s in scripts)
early = re.findall(r'<link rel="preload" as="fetch" crossorigin href="([^"]+)"', page)
assert page.split('<link rel="preload"')[0] == one.split('<script')[0], 'the pages around the scripts differ'
assert f'<script>{phaser}</script>' in one, 'Phaser differs'
assert one[one.index(MARK):one.rindex('\n</script>')] == game[game.index(MARK):], 'game code differs'
whole, pieces = art_of(one), art_of(game)
assert whole.keys() == pieces.keys(), whole.keys() ^ pieces.keys()
assert early == [pieces['title'], pieces['title-wide']], f'the page fetches the wrong pictures early: {early}'
for key in whole:
    assert base64.b64decode(whole[key].split(',')[1]) == served(pieces[key]), f'{key} differs'
have = {os.path.relpath(os.path.join(d, f), WEB).replace('\\', '/') for d, _, fs in os.walk(WEB) for f in fs}
assert have == seen, f'files nobody asks for: {have - seen}'
print(f'DEPLOY_COPY_OK {len(have)} files')
