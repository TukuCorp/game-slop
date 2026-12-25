"""Captures two Gridbreaker builds at the same stages on an emulated phone, for the workflow page.
python -X utf8 docs/pilot/capture_pairs.py <old.html> <new.html> <out_dir>
Old build used on the page: git show 6595a43:games/energy-pilot/index.html"""
import functools, http.server, os, shutil, sys, tempfile, threading
from playwright.sync_api import sync_playwright

OUT = sys.argv[3]
os.makedirs(OUT, exist_ok=True)
D = tempfile.mkdtemp()
shutil.copy(sys.argv[1], D + '/old.html')
shutil.copy(sys.argv[2], D + '/new.html')


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=D))
threading.Thread(target=srv.serve_forever, daemon=True).start()
G = 'window.__GB_TEST__'
BOT = """()=>{setInterval(()=>{const g=window.__GB_TEST__;if(!g.getBalls)return;const q=g.getBalls();
const b=q.filter(x=>x.vy>0).sort((a,c)=>c.y-a.y)[0]||q[0];if(b)g.setBatX(b.x)},40)}"""

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--enable-gpu'])
    for build in ('old', 'new'):
        c = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, has_touch=True, is_mobile=True)
        p = c.new_page()
        err = []
        p.on('pageerror', lambda e: err.append(str(e)))
        p.goto(f'http://127.0.0.1:{srv.server_port}/{build}.html')
        p.wait_for_function('()=>!!window.__GB_TEST__')
        p.wait_for_timeout(1500)
        call = lambda s: p.evaluate(f'{G}.{s}')
        shot = lambda n: p.screenshot(path=f'{OUT}/{n}.png')
        call('startGame()'); call('setUnlimitedLives(true)'); p.evaluate(BOT); p.wait_for_timeout(600)
        for e in ('ny', 'niagara', 'denmark', 'europe', 'vietnam', 'asia'):
            if e != 'ny': call(f"jumpEra('{e}')")
            elif build == 'new': call('ripOpen()')
            for wait in (300, 3000):   # only the old build shows a postcard
                p.wait_for_timeout(wait)
                if build == 'old': call('dismissPostcard()')
            p.wait_for_timeout(700)
            if build == 'old':
                call("spawnDrop('wind')"); p.wait_for_timeout(700); shot(f'old-{e}')
                continue
            call("fireWeapon('rockets')")
            for i in range(3): p.wait_for_timeout(450); shot(f'new-{e}-wall{i}')
            call('startChallenge()'); p.wait_for_timeout(3000); shot(f'new-{e}-challenge')
            call('startBoss()'); p.wait_for_timeout(3600); call("fireWeapon('rockets')")
            for i in range(2): p.wait_for_timeout(600); shot(f'new-{e}-boss{i}')
        print(build, 'errors:', err)
        c.close()
    b.close()
srv.shutdown()
