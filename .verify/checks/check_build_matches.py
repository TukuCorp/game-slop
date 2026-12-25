"""Rebuild the game into a temp file and compare it with the shipped games/energy-pilot/index.html.
Checks: shipped sources match src/, size <= 9 MB, every src/*.js <= 1000 lines. Writes nothing in the repo (temp under _bbassets/)."""
import glob, os, sys
sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GAME = os.path.join(ROOT, 'games', 'energy-pilot')
sys.path.insert(0, GAME)
import build
tmp_dir = os.path.join(ROOT, '_bbassets', 'verify-build'); os.makedirs(tmp_dir, exist_ok=True)
tmp = os.path.join(tmp_dir, 'index.html')
build.OUT_HTML, build.WEB_DIR = tmp, os.path.join(tmp_dir, 'web')
build.build()
shipped_path = os.path.join(GAME, 'index.html')
shipped = open(shipped_path, 'rb').read(); fresh = open(tmp, 'rb').read()
M = b'// === config.js ==='
def tail(b):
    i = b.find(M); assert i >= 0, 'source marker missing'; return b[i:]
assert tail(shipped) == tail(fresh), 'shipped index.html game sources differ from src/'
print('sources_match=True')
# independent of build.py: each src file's text is embedded verbatim
for f in sorted(glob.glob(os.path.join(GAME, 'src', '*.js'))):
    txt = open(f, encoding='utf-8').read().replace('\r\n', '\n').encode('utf-8')
    assert txt in shipped, 'not embedded: ' + f
    n = len(open(f, encoding='utf-8').read().splitlines())
    assert n <= 1000, f'{f} has {n} lines'
    print(f'{os.path.basename(f)} lines={n}')
size = os.path.getsize(shipped_path)
print(f'size_bytes={size} full_byte_identical={shipped == fresh}')
assert shipped == fresh, 'shipped index.html is not what build.py produces now'
for d, _, names in os.walk(build.WEB_DIR):
    for n in names:
        at = os.path.relpath(os.path.join(d, n), build.WEB_DIR)
        assert open(os.path.join(d, n), 'rb').read() == open(os.path.join(ROOT, 'docs', 'gridbreaker', at), 'rb').read(), 'served file is not what build.py produces now: ' + at
assert size <= 9 * 1024 * 1024, 'index.html over 9 MB'
print('BUILD_MATCH_OK')
