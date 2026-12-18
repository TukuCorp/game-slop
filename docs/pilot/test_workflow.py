import functools
import http.server
import os
import sys
import threading
from playwright.sync_api import sync_playwright

D = os.path.dirname(os.path.abspath(__file__))
O = sys.argv[1]
os.makedirs(O, exist_ok=True)

HTML_PATH = os.path.join(D, "first-game-workflow.html")
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=D)
H.log_message = lambda *a: None
s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
threading.Thread(target=s.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{s.server_port}/first-game-workflow.html"

bad = []
OLD = [
    "2.02 MB",
    "up next",
    "Up next",
    "45 seconds",
    "14-column",
    "fal.",
    "papercraft",
    "look2",
    "All 14",
    "10 upgrades",
]
REQUIRED_FACTS = [
    "6.48 MB",
    "6 eras",
    "18 beats",
    "6 bosses",
    "15 drops",
    "7 weapons",
    "6 fusions",
    "at most 1,000 lines",
    "DeepSeek v4.1 Flash",
    "Nano Banana 3",
    "Flow Music",
    "21 files",
    "0 credits",
    "Gemini 4 Neon High",
    "47 seconds",
    "7 to 8 minutes",
    "nobody has listened",
]
HISTORY_FACTS = [
    "4 September 1882",
    "16 November 1896",
    "11 turbines",
    "30% against 29%",
    "16,500 MW",
    "82%",
]


def ok(name, cond, extra=""):
    print("PASS" if cond else "FAIL", name, extra)
    if not cond:
        bad.append(name)


size_bytes = os.path.getsize(HTML_PATH)
ok("file size < 4 MB", size_bytes < 4 * 1024 * 1024, f"{size_bytes / 1024 / 1024:.2f} MB")

with sync_playwright() as p:
    try:
        b = p.chromium.launch()
    except Exception:
        b = p.chromium.launch(channel="chrome")

    for name, vp, touch, scheme in [
        ("phone", (393, 852), True, "light"),
        ("small", (360, 700), True, "dark"),
        ("pane", (720, 900), False, "light"),
        ("desktop", (1440, 900), False, "light"),
    ]:
        c = b.new_context(
            viewport={"width": vp[0], "height": vp[1]},
            has_touch=touch,
            is_mobile=touch,
            color_scheme=scheme,
        )
        g = c.new_page()
        err = []
        g.on("pageerror", lambda e: err.append(str(e)))
        g.on(
            "console",
            lambda m: err.append(m.text)
            if m.type == "error" and "favicon" not in (m.location or {}).get("url", "")
            else None,
        )
        g.goto(U, wait_until="load")
        g.wait_for_selector("#era-grid .era")
        go = lambda sel: (g.tap(sel) if touch else g.click(sel))

        text = g.inner_text("body")
        ok(name + " no outdated text", not any(x in text for x in OLD), [x for x in OLD if x in text])
        ok(name + " required facts present", all(x in text for x in REQUIRED_FACTS), [x for x in REQUIRED_FACTS if x not in text])
        ok(name + " history facts present", all(x in text for x in HISTORY_FACTS), [x for x in HISTORY_FACTS if x not in text])

        img_count = g.evaluate("document.images.length")
        img_loaded = g.evaluate("[...document.images].every(i=>i.complete && i.naturalWidth>0)")
        ok(name + " all 20 images load", img_count == 20 and img_loaded, (img_count, img_loaded))

        ok(name + " 7 workflow steps", g.locator(".pipe li").count() == 7, g.locator(".pipe li").count())
        ok(name + " 4 live shots", g.locator(".shot img").count() == 4, g.locator(".shot img").count())
        ok(name + " 6 eras & 6 fusions", g.locator(".era").count() == 6 and g.locator(".fusion").count() == 6)
        ok(name + " 19 sources", g.locator("#srcs li").count() == 19, g.locator("#srcs li").count())
        ok(name + " live game link", g.locator('a[href="../gridbreaker/"]').count() >= 1)

        # Era art view toggles
        go('[data-view="bg"]')
        ok(name + " view bg", g.locator(".era-art.only-bg").count() == 6)
        go('[data-view="boss"]')
        ok(name + " view boss", g.locator(".era-art.only-boss").count() == 6)
        go('[data-view="both"]')
        ok(name + " view both", g.locator(".era-art.only-bg, .era-art.only-boss").count() == 0)

        # 15 drops filters
        ok(name + " drops all 15", g.locator(".drop-item").count() == 15)
        go('[data-fam="clean"]')
        ok(name + " drops clean 8", g.locator(".drop-item").count() == 8)
        go('[data-fam="trouble"]')
        ok(name + " drops trouble 3", g.locator(".drop-item").count() == 3)
        go('[data-fam="bet"]')
        ok(name + " drops bet 4", g.locator(".drop-item").count() == 4)
        go('[data-fam="all"]')
        ok(name + " drops reset 15", g.locator(".drop-item").count() == 15)

        w = g.evaluate("document.documentElement.scrollWidth")
        ok(name + " no overflow", w <= vp[0], f"{w} <= {vp[0]}")

        small_btns = g.evaluate(
            "[...document.querySelectorAll('button, a.go, a.plain')].filter(b=>b.offsetHeight && b.offsetHeight < 43.5).map(b=>b.textContent.trim().slice(0,24))"
        )
        ok(name + " touch targets >= 44px", not small_btns, small_btns)

        g.evaluate("scrollTo(0,0)")
        g.screenshot(path=f"{O}/{name}-top.png", full_page=False)
        if name in ("phone", "small", "desktop"):
            g.screenshot(path=f"{O}/{name}-full.png", full_page=True)

        ok(name + " no errors", not err, err)
        c.close()

    b.close()

print("FAILED" if bad else "ALL PASS", bad)
sys.exit(bool(bad))
