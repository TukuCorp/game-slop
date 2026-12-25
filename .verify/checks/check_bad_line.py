"""The served page on a line that drops: the connection goes right after the title and comes back later. The run starts anyway,
waits at the first moment that needs a picture, goes on by itself when the line is back, and then shows every era and boss with
its own picture. Music stops while the page is hidden. Speeds: about 30 s.
usage: check_bad_line.py [folder, default docs/gridbreaker]   -> prints BAD_LINE_OK"""
import functools, http.server, os, sys, threading
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bench_gridbreaker import ARGS, ERAS, PHONE, Pages
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FOLDER = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "docs", "gridbreaker")
SLOW = dict(offline=False, latency=150, downloadThroughput=1.6e6 / 8, uploadThroughput=750e3 / 8)
SET_HIDDEN = "h => { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }"
SOUNDING = "() => window.__tracks.filter(a => !a.paused).length"

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Pages, directory=FOLDER))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    br = pw.chromium.launch(channel="chrome", args=ARGS)
    ctx = br.new_context(**PHONE)
    page = ctx.new_page()
    cdp = ctx.new_cdp_session(page)
    cdp.send("Network.enable")
    cdp.send("Network.emulateNetworkConditions", SLOW)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    # Chrome's own offline switch hands over whatever is under way, so the pictures are refused here
    line = {"down": True}
    page.route("**/art/**", lambda r: r.abort("internetdisconnected") if line["down"] and "/title" not in r.request.url else r.continue_())
    page.add_init_script("""window.__tracks = []; const A = window.Audio; window.Audio = function () { const a = new A(); window.__tracks.push(a); return a; };
      const t = setInterval(() => { try { if (GB._game.scene.isActive('TitleScene')) { clearInterval(t); window.__title = true; } } catch (e) {} }, 5);""")
    page.goto(f"http://127.0.0.1:{srv.server_port}/", wait_until="commit")
    page.wait_for_function("() => window.__title", timeout=60000)
    page.evaluate("() => { GB.UI.audioUnlock(); GB.Music.unlock(); __GB_TEST__.startGame(); }")
    page.wait_for_function("() => GB._playScene && GB._playScene.balls.length", timeout=10000)
    assert not page.evaluate("() => GB.Assets.settled()"), "the line dropped too late to test anything"
    y = page.evaluate("() => GB._playScene.balls[0].y")
    page.wait_for_function("y => GB._playScene.balls[0].y !== y", arg=y, timeout=10000)
    print("line down: the classic opening plays")
    page.evaluate("() => { __GB_TEST__.setUnlimitedLives(true); __GB_TEST__.ripOpen(); }")
    page.wait_for_timeout(2500)
    held = page.evaluate("() => { const p = GB._playScene; return [p.holding > 0, p.rippedOpen, p.eraTimer]; }")
    page.wait_for_timeout(500)
    assert held[0] and not held[1] and page.evaluate("() => GB._playScene.eraTimer") == held[2], f"should stand still at the rip-open: {held}"
    page.evaluate("() => GB.Assets.when(['weapons'], () => GB.Assets.when(['boss-dragon'], () => { window.__second = true; }))")
    print("line down: the run waits at the rip-open")
    line["down"] = False
    page.wait_for_function("() => { const p = GB._playScene; return p.rippedOpen && !p.holding; }", timeout=30000)
    page.wait_for_function("() => window.__second", timeout=30000)   # a wait begun while another one ends
    print("line back: the run went on by itself")
    page.wait_for_function(SOUNDING, timeout=30000)
    page.evaluate(SET_HIDDEN, True)
    assert page.evaluate(SOUNDING) == 0, "music goes on in a hidden page"
    page.evaluate(SET_HIDDEN, False)
    page.wait_for_function(SOUNDING, timeout=5000)
    print("hidden page: music stops and comes back")
    for era in ERAS:
        if era != "ny":
            page.evaluate("e => { GB._playScene.cardPick = null; __GB_TEST__.jumpEra(e); }", era)
        page.wait_for_function("e => { const p = GB._playScene; return p.eraId === e && !p.holding; }", arg=era, timeout=60000)
        page.evaluate("() => __GB_TEST__.startBoss()")
        page.wait_for_function("() => { const p = GB._playScene; return !p.holding && p.bosses.isActive(); }", timeout=60000)
        got = page.evaluate("""e => { const t = GB._game.textures, k = 'boss-' + GB.ERAS[e].bossId; return [t.exists('bg-' + e), t.exists(k), t.get('bg-' + e).getSourceImage().width]; }""", era)
        assert got[0] and got[1] and got[2] > 400, f"{era}: {got}"
    print("every era and boss has its picture")
    assert not errors, errors
    br.close()
print("BAD_LINE_OK")
