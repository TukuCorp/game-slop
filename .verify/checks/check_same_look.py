"""Two builds of Gridbreaker must draw the same pictures: every era's wall and boss, title, guide, card pick and both end screens,
upright and wide. Chance and the clock are fixed and frames are stepped by hand, so the same code gives the same pixels.
usage: check_same_look.py <old folder> <new folder> [out folder for the pairs that differ]"""
import base64, functools, io, os, sys, threading
import http.server
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bench_gridbreaker import ARGS, DESK, ERAS, PHONE, Pages, art_ready
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

OLD, NEW = sys.argv[1], sys.argv[2]
OUT = sys.argv[3] if len(sys.argv) > 3 else None
MAX_SHARE = 0.002   # share of pixels that may differ by more than 24 of 255

FIX = """() => {
  let s = 1, t = 1e6; window.__seed = n => { s = n; };
  Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  GB._game.loop.sleep(); performance.now = () => t; Date.now = () => 1.7e12 + t;
  window.__steps = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; GB._game.step(t, 1000 / 60); } };
  window.__shot = n => { window.__steps(n); return GB._game.canvas.toDataURL('image/png'); };
}"""
READY = "() => { const p = GB._playScene; return !(p && p.holding); }"


def shots(folder, layout):
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Pages, directory=folder))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    out = {}
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel="chrome", args=ARGS)
        page = br.new_context(**(PHONE if layout == "portrait" else DESK)).new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{srv.server_port}/?layout={layout}", timeout=90000)
        page.wait_for_function("() => { try { return GB._game.scene.isActive('TitleScene'); } catch (e) { return false; } }", timeout=90000)
        art_ready(page)
        page.wait_for_timeout(300)
        page.evaluate(FIX)

        def take(name, before, steps, seed=5):
            page.evaluate(f"() => {{ window.__seed({seed}); {before} }}")
            page.wait_for_function(READY, timeout=30000)
            uri = page.evaluate("n => window.__shot(n)", steps)
            out[name] = Image.open(io.BytesIO(base64.b64decode(uri.split(",")[1]))).convert("RGB")
        take("title", "", 3)
        take("classic", "const g = __GB_TEST__; g.startGame(); __steps(3); g.setUnlimitedLives(true);", 30)
        take("guide", "__GB_TEST__.openGuide();", 2)
        page.evaluate("() => __GB_TEST__.closeGuide()")
        for era in ERAS:
            take(f"{era} wall", "__GB_TEST__.ripOpen();" if era == "ny" else f"__GB_TEST__.jumpEra('{era}');", 70)
            page.evaluate("() => { const g = __GB_TEST__; ['rockets', 'solar', 'hydro'].forEach(w => g.fireWeapon(w)); }")
            take(f"{era} fight", "", 40)
            take(f"{era} boss", "__GB_TEST__.startBoss();", 80)
        take("card pick", "GB._playScene.queuePick(() => {});", 60)
        page.evaluate("() => GB._playScene.chooseCard(0)")
        page.evaluate("() => localStorage.removeItem('gb_cleared_eras')")   # builds up to 46d248f gave an A here for eras of earlier runs
        take("win", "__GB_TEST__.winBoss();", 20)
        take("lost", "const g = __GB_TEST__; g.startGame(); __steps(3); GB._playScene.unlimitedLives = false; GB._playScene.ended = true; GB._playScene.doEnd(false);", 20)
        assert not errors, errors
        br.close()
    return out


def main():
    jobs = [(f, l) for l in ("portrait", "landscape") for f in (OLD, NEW)]
    with ThreadPoolExecutor(2) as ex:   # each thread runs its own browser
        res = dict(zip(jobs, ex.map(lambda j: shots(*j), jobs)))
    bad = 0
    for layout in ("portrait", "landscape"):
        a, b = res[(OLD, layout)], res[(NEW, layout)]
        assert a.keys() == b.keys()
        for name in a:
            d = ImageChops.difference(a[name], b[name]) if a[name].size == b[name].size else None
            hist = d.convert("L").histogram() if d else None
            share = sum(hist[25:]) / sum(hist) if hist else 1
            ok = share <= MAX_SHARE
            bad += not ok
            print(f"{'ok  ' if ok else 'DIFF'} {layout:9s} {name:14s} {share * 100:7.3f}% of pixels differ")
            if not ok and OUT:
                os.makedirs(OUT, exist_ok=True)
                both = Image.new("RGB", (a[name].width + b[name].width, a[name].height))
                both.paste(a[name], (0, 0))
                both.paste(b[name], (a[name].width, 0))
                both.save(os.path.join(OUT, f"{layout}-{name.replace(' ', '-')}.png"))
    print("PASS" if not bad else f"FAIL: {bad} pictures differ")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
