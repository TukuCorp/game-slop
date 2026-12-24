"""Record the README pictures and clips from the built game: python -X utf8 docs/media/capture.py <out-dir>
A bot moves the bat and aims at the best brick. Each era is opened through the test hook with its supply part-way to demand,
so the city is partly lit, as it is in the middle of a run. Frames come straight from the game canvas."""
import base64, functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
ERAS = ['ny', 'niagara', 'denmark', 'europe', 'vietnam', 'asia']


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


BOT = """() => setInterval(() => {
  const p = GB._playScene, G = GB.GEO;
  if (!p || p.cardPick || !p.world) return;
  p.lives = 3;
  const b = p.balls.filter(q => !q.dead && !q.beam && q.vy > 0).sort((a, c) => c.y - a.y)[0];
  if (!b) return;
  const boss = p.bosses && p.bosses.isActive() ? p.bosses.getHitbox() : null;
  const low = p.world.bricks.filter(q => q.alive).sort((m, n) => n.y - m.y)[0];
  const t = boss ? { x: boss.weakX || boss.x, y: boss.weakY || boss.y } : low;
  const off = t ? Math.max(-0.85, Math.min(0.85, Math.atan((t.x - b.x) / (G.BAT_Y - t.y)) / (Math.PI / 3))) : 0;
  const want = b.x - off * p.batW / 2, step = 45 * G.SX;
  p.testSetBatX(p.batX + Math.max(-step, Math.min(step, want - p.batX)));
}, 16)"""
RECORD = """async (ms) => {
  const rec = new MediaRecorder(document.querySelector('canvas').captureStream(30), { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 16e6 });
  const parts = []; rec.ondataavailable = e => parts.push(e.data);
  const done = new Promise(r => rec.onstop = r);
  rec.start(); await new Promise(r => setTimeout(r, ms)); rec.stop(); await done;
  const url = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(new Blob(parts)); });
  return url.slice(url.indexOf(',') + 1);
}"""
SUPPLY = "(share) => { const p = GB._playScene; p.banked = Math.round(p.demand * share); }"

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.join(ROOT, 'docs', 'gridbreaker')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio'])
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{srv.server_port}/index.html?layout=landscape')
    page.wait_for_function("() => window.__GB_TEST__ && GB._game && GB._game.scene.isActive('TitleScene')", timeout=240000)
    page.wait_for_timeout(1500)
    page.screenshot(path=f'{OUT}/title.png')

    def clip(name, ms):
        with open(f'{OUT}/{name}.webm', 'wb') as f:
            f.write(base64.b64decode(page.evaluate(RECORD, ms)))
        page.screenshot(path=f'{OUT}/{name}.png')
        print(name, page.evaluate('() => { const s = __GB_TEST__.getState(); return [s.era, s.stageBeat, s.fps] }'), flush=True)

    page.evaluate('() => __GB_TEST__.startGame()')
    page.wait_for_function('() => GB._playScene && GB._playScene.bat', timeout=60000)
    page.evaluate(BOT)
    clip('opening', 22000)   # plain 1976 start, then the screen rips open
    for era in ERAS:
        page.evaluate('(e) => __GB_TEST__.jumpEra(e)', era)
        page.wait_for_timeout(2500)
        page.evaluate(SUPPLY, 0.75)
        page.evaluate("() => __GB_TEST__.fireWeapon('rockets')")
        clip(f'{era}-wall', 9000)
        page.evaluate('() => __GB_TEST__.startBoss()')
        page.wait_for_timeout(2500)
        page.evaluate(SUPPLY, 0.9)
        clip(f'{era}-boss', 8000)
    browser.close()
assert not errors, errors
print('CAPTURE_OK')
