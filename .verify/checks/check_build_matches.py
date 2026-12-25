"""Rebuild the game into a temp file and compare it with the shipped games/energy-pilot/index.html.
build.py itself stops over 9 MB or 1000 lines a file. Also: nothing private or third-party is committed. Writes nothing in the repo (temp under _bbassets/)."""
import glob, os, re, subprocess, sys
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
# independent of build.py: each src file's text is embedded verbatim
for f in sorted(glob.glob(os.path.join(GAME, 'src', '*.js'))):
    txt = open(f, encoding='utf-8').read().replace('\r\n', '\n').encode('utf-8')
    assert txt in shipped, 'not embedded: ' + f
assert shipped == fresh, 'shipped index.html is not what build.py produces now'
for d, _, names in os.walk(build.WEB_DIR):
    for n in names:
        at = os.path.relpath(os.path.join(d, n), build.WEB_DIR)
        assert open(os.path.join(d, n), 'rb').read() == open(os.path.join(ROOT, 'docs', 'gridbreaker', at), 'rb').read(), 'served file is not what build.py produces now: ' + at
files = [f for f in subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', check=True).stdout.split('\n') if f]
assert not [f for f in files if f.startswith('_refs/') or '__pycache__' in f], 'third-party screenshots or cache files would be committed'
new = [f for f in files if f.startswith(('research/', 'docs/pilot/', 'design/')) and f.endswith(('.md', '.html', '.py', '.txt')) and os.path.exists(os.path.join(ROOT, f))]
assert new, 'no text files to scan'
bad = [f for f in new if re.search(r'photos\.(app\.goo\.gl|google\.com)|gemini\.google\.com/(app|share)/|\b[\w.]+@[\w-]+\.(com|org|net)\b', open(os.path.join(ROOT, f), encoding='utf-8').read())]
assert not bad, 'private links or addresses in: ' + ', '.join(bad)
print(f'size_bytes={len(shipped)} text_files_scanned={len(new)}')
print('BUILD_MATCH_OK')
