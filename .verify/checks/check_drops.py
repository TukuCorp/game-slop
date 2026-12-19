"""Drop data in the shipped page: exactly two families, 8 catch + 3 dodge, no gamble anywhere in game code."""
import os, re, glob
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GAME = os.path.join(ROOT, 'games', 'energy-pilot')
for f in glob.glob(os.path.join(GAME, 'src', '*.js')):
    assert not re.search('gambl', open(f, encoding='utf-8').read(), re.I), 'gamble in ' + f
html = open(os.path.join(GAME, 'index.html'), encoding='utf-8').read()
game = html[html.index('// === config.js ==='):]
assert not re.search('gambl', game, re.I), 'gamble in shipped game code'
import http.server, functools, threading
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=GAME))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome')
    p = b.new_page(); p.goto(f'http://127.0.0.1:{srv.server_port}/index.html')
    p.wait_for_function('() => !!window.GB && !!window.GB.DROPS')
    d = p.evaluate('() => Object.values(window.GB.DROPS).map(x => [x.id, x.family])')
    fam = p.evaluate('() => Object.keys(window.GB.DROP_FAMILIES || {})')
    b.close()
srv.shutdown()
kinds = sorted({f for _, f in d})
n = {k: sum(1 for _, f in d if f == k) for k in kinds}
print('drops', d, 'families', kinds, n, 'family_table', fam)
assert kinds == ['catch', 'dodge'], kinds
assert n == {'catch': 8, 'dodge': 3}, n
print('DROPS_OK catch=8 dodge=3')
