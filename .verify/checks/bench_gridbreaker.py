"""Speed of Gridbreaker as a phone and a desktop see it. Same script before and after a change.
usage: bench_gridbreaker.py <folder with index.html, or a live URL> [parts, default load,frames,live,memory] [out.json]
  load    bytes, requests and waiting time on an emulated phone (slow 4G, 4x CPU throttle) and on a desktop (fast line)
  frames  work per frame (script plus GPU) in each era's busiest scene, stepped by hand so both builds draw the same frames
  live    frames a second on the throttled phone in real time, where the game cuts its own effects when it falls behind
  memory  script heap, textures and display objects after each of 3 runs through all eras in one session
A folder is served the way GitHub Pages does it: text is gzipped, pictures and music are not. Take the heavy lock first."""
import functools, gzip, http.server, json, os, statistics, sys, threading, time
from playwright.sync_api import sync_playwright

TARGET = sys.argv[1] if len(sys.argv) > 1 else ""
PARTS = (sys.argv[2] if len(sys.argv) > 2 else "load,frames,live,memory").split(",")
OUT = sys.argv[3] if len(sys.argv) > 3 else None
ERAS = ["ny", "niagara", "denmark", "europe", "vietnam", "asia"]
SLOW_4G = dict(offline=False, latency=150, downloadThroughput=1.6e6 / 8, uploadThroughput=750e3 / 8)
PHONE = dict(viewport={"width": 393, "height": 852}, device_scale_factor=2, has_touch=True, is_mobile=True)
DESK = dict(viewport={"width": 1440, "height": 900})
ARGS = ["--use-angle=d3d11", "--enable-gpu", "--mute-audio", "--autoplay-policy=no-user-gesture-required", "--enable-precise-memory-info"]


class Pages(http.server.SimpleHTTPRequestHandler):
    zipped = {}

    def log_message(self, *a):
        pass

    def do_GET(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            path = os.path.join(path, "index.html")
        if not os.path.isfile(path):
            return self.send_error(404)
        kind = self.guess_type(path)
        body = open(path, "rb").read()
        self.send_response(200)
        if kind.startswith("text/") or "javascript" in kind or "json" in kind:
            if path not in self.zipped:
                self.zipped[path] = gzip.compress(body, 6)
            body = self.zipped[path]
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "max-age=600")
        self.end_headers()
        self.wfile.write(body)


# Marks when the title can be used and when the first frame of play is on screen, with a player who taps START at once
WATCH = """() => {
  const m = window.__marks = {}, on = k => { try { return GB._game.scene.isActive(k); } catch (e) { return false; } };
  const tick = () => {
    const t = performance.now();
    if (!m.title && on('TitleScene')) { m.title = t; if (window.__tap) requestAnimationFrame(() => window.__GB_TEST__.startGame()); }
    if (m.title && !m.play && on('PlayScene')) requestAnimationFrame(() => { m.play = m.play || performance.now(); });
    if (!m.play) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}"""

# The page's clock is replaced while frames are stepped by hand: the game then sees a steady 60 a second and never cuts its effects
STEP = """(n) => {
  const g = GB._game, gl = g.renderer.gl, real = window.__now, px = new Uint8Array(4), js = [], all = [];
  for (let i = 0; i < n; i++) {
    window.__fake += 1000 / 60;
    const p = GB._playScene; if (p) { p.lives = 9; if (i % 45 === 0) window.__busy(p, i); }
    const b = p && p.balls.filter(q => !q.dead && q.vy > 0).sort((a, c) => c.y - a.y)[0]; if (b) p.testSetBatX(b.x + (i % 3 - 1) * 60);
    const t0 = real(); g.step(window.__fake, 1000 / 60);
    const t1 = real(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    js.push(t1 - t0); all.push(real() - t0);
  }
  return [js, all];
}"""
SETUP = """() => {
  let s = 7; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const ids = ['rockets', 'solar', 'wind', 'hydro', 'nuclear', 'geo', 'link'];
  window.__busy = (p, i) => { if (p.cardPick) p.chooseCard(0); p.fireWeapon(ids[(i / 45) % ids.length]); if (p.balls.length < 8) p.spawnMultiBall(3); };
}"""
FAKE = """() => { window.__now = performance.now.bind(performance); window.__fake = window.__now(); performance.now = () => window.__fake; GB._game.loop.sleep(); }"""


def pct(v, q):
    v = sorted(v)
    return round(v[min(len(v) - 1, int(len(v) * q))], 2)


def open_page(browser, url, phone, throttle=None, net=None, tap=False):
    ctx = browser.new_context(**(PHONE if phone else DESK))
    page = ctx.new_page()
    cdp = ctx.new_cdp_session(page)
    cdp.send("Network.enable")
    if net:
        cdp.send("Network.emulateNetworkConditions", net)
    if throttle:
        cdp.send("Emulation.setCPUThrottlingRate", {"rate": throttle})
    got = {"bytes": 0, "requests": 0}

    def done(e):
        got["bytes"] += e["encodedDataLength"]
        got["requests"] += 1
    cdp.on("Network.loadingFinished", done)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script(f"window.__tap = {json.dumps(tap)}; ({WATCH})()")
    page.goto(url, timeout=180000, wait_until="commit")
    page.wait_for_function("() => window.__marks && " + ("window.__marks.play" if tap else "window.__marks.title"), timeout=240000)
    return ctx, page, cdp, got, errors


def art_ready(page):
    page.wait_for_function("() => !GB.Assets || GB.Assets.settled()", timeout=240000)


def seam(page):
    """The web page may still be turning a picture into a texture when an era or a boss is asked for."""
    page.wait_for_function("() => { const p = GB._playScene; return p && !p.holding; }", timeout=60000)


def play_era(page, era):
    if era == "ny":
        page.evaluate("() => window.__GB_TEST__.startGame()")
        page.wait_for_function("() => { const p = GB._playScene; return p && p.balls.length; }", timeout=60000)
    page.evaluate("e => { const g = window.__GB_TEST__; g.setUnlimitedLives(true); if (e === 'ny') g.ripOpen(); else { GB._playScene.cardPick = null; g.jumpEra(e); } }", era)
    page.wait_for_function("e => { const p = GB._playScene; return p && p.eraId === e && p.rippedOpen; }", arg=era, timeout=60000)


def load(browser, url):
    out = {}
    for name, phone, throttle, net in (("phone_slow4g", True, 4, SLOW_4G), ("desktop", False, None, None)):
        rows = []
        for _ in range(1 if phone else 3):
            ctx, page, cdp, got, errors = open_page(browser, url, phone, throttle, net, tap=True)
            m, first = page.evaluate("() => window.__marks"), dict(got)
            fcp = page.evaluate("() => { const e = performance.getEntriesByName('first-contentful-paint')[0]; return e ? e.startTime : null; }")
            art_ready(page)
            page.wait_for_timeout(1500)
            rows.append(dict(title_ms=round(m["title"]), play_ms=round(m["play"]), paint_ms=fcp and round(fcp), kb_at_play=first["bytes"] // 1024,
                             kb_total=got["bytes"] // 1024, requests=got["requests"], errors=errors))
            ctx.close()
        rows.sort(key=lambda r: r["play_ms"])
        out[name] = rows[len(rows) // 2]
    return out


def frames(browser, url):
    out = {}
    for name, phone, throttle in (("phone", True, 4), ("desktop", False, None)):
        ctx, page, cdp, got, errors = open_page(browser, url, phone)
        art_ready(page)
        page.evaluate(SETUP)
        page.evaluate(FAKE)
        out[name] = {}
        for era in ERAS:
            page.evaluate("e => { const g = window.__GB_TEST__; if (e === 'ny') g.startGame(); GB._game.step(window.__fake += 17, 17); GB._game.step(window.__fake += 17, 17); g.ripOpen(); if (e !== 'ny') g.jumpEra(e); }", era)
            seam(page)
            if era == "asia":   # its light shader compiles in the background: every build must be timed with it on
                page.wait_for_function("() => { GB._game.step(window.__fake += 17, 17); return GB.Look.lit(GB._playScene, 'asia') || !GB._game.renderer.parallelShaderCompileExtension; }", timeout=60000)
            page.evaluate(STEP, 60)
            if throttle:
                cdp.send("Emulation.setCPUThrottlingRate", {"rate": throttle})
            js, both = page.evaluate(STEP, 240 if phone else 400)
            if throttle:
                cdp.send("Emulation.setCPUThrottlingRate", {"rate": 1})
            out[name][era] = dict(js_median=pct(js, .5), js_p95=pct(js, .95), median=pct(both, .5), p95=pct(both, .95), worst=pct(both, 1))
        out[name]["errors"] = errors
        ctx.close()
    return out


def live(browser, url):
    ctx, page, cdp, got, errors = open_page(browser, url, True)
    art_ready(page)
    page.evaluate(SETUP)
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    out = {}
    for era in ERAS:
        play_era(page, era)
        page.wait_for_timeout(700)
        gaps = page.evaluate("""() => new Promise(done => { const g = []; let last = 0, i = 0; const t0 = performance.now();
          const f = t => { if (last) g.push(t - last); last = t; const p = GB._playScene; if (p && i % 45 === 0) window.__busy(p, i); if (p) { p.lives = 9; const b = p.balls.filter(q => !q.dead && q.vy > 0)[0]; if (b) p.testSetBatX(b.x); }
            i++; if (performance.now() - t0 < 5000) requestAnimationFrame(f); else done(g); }; requestAnimationFrame(f); })""")
        out[era] = dict(fps=round(1000 / statistics.mean(gaps), 1), median=pct(gaps, .5), p95=pct(gaps, .95), scale=page.evaluate("() => GB._resScale"))
    ctx.close()
    return out


def memory(browser, url):
    ctx, page, cdp, got, errors = open_page(browser, url, True)
    art_ready(page)
    page.evaluate(SETUP)

    def look():
        cdp.send("HeapProfiler.collectGarbage")
        cdp.send("HeapProfiler.collectGarbage")
        heap = cdp.send("Runtime.getHeapUsage")["usedSize"]
        dom = cdp.send("Memory.getDOMCounters")
        t = page.evaluate("""() => { let n = 0, px = 0; GB._game.textures.each(t => { n++; t.source.forEach(s => { px += s.width * s.height; }); (t.dataSource || []).forEach(s => { px += s.width * s.height; }); });
          const p = GB._playScene; return [n, px * 4, p ? p.children.length : 0]; }""")
        return dict(heap_mb=round(heap / 1048576, 1), textures=t[0], texture_mb=round(t[1] / 1048576, 1), objects=t[2], listeners=dom["jsEventListeners"])
    rows = [dict(at="title", **look())]
    page.evaluate(FAKE)
    for n in range(3):
        page.evaluate("() => { window.__GB_TEST__.startGame(); for (let i = 0; i < 3; i++) GB._game.step(window.__fake += 17, 17); window.__GB_TEST__.ripOpen(); }")
        seam(page)
        for era in ERAS:
            page.evaluate("e => { if (e !== 'ny') window.__GB_TEST__.jumpEra(e); }", era)
            seam(page)
            page.evaluate(STEP, 240)
            page.evaluate("() => window.__GB_TEST__.startBoss()")
            seam(page)
            page.evaluate(STEP, 180)
        rows.append(dict(at=f"run {n + 1}", **look()))
    ctx.close()
    return dict(rows=rows, errors=errors)


def main():
    if TARGET.startswith("http"):
        url = TARGET
    else:
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Pages, directory=TARGET))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{srv.server_port}/"
    res = {"target": TARGET}
    with sync_playwright() as pw:
        for part in PARTS:
            browser = pw.chromium.launch(channel="chrome", args=ARGS)   # a fresh browser each time, so nothing is cached
            t0 = time.time()
            res[part] = {"load": load, "frames": frames, "live": live, "memory": memory}[part](browser, url)
            print(f"== {part} ({time.time() - t0:.0f} s)")
            for k, v in (res[part].items() if part != "memory" else [(r["at"], r) for r in res[part]["rows"]]):
                if part == "frames":
                    print(f"  {k}: errors {v['errors']}")
                    for e in ERAS:
                        print(f"    {e:8s}", v[e])
                else:
                    print(f"  {k}", v)
            sys.stdout.flush()
            browser.close()
            if OUT:
                json.dump(res, open(OUT, "w"), indent=1)


if __name__ == "__main__":
    main()
