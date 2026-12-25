"""Menu regressions from the 2026-12-20 review, driven with real keys and clicks in the landscape layout."""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
URL = 'file:///' + os.path.join(ROOT, 'games', 'energy-pilot', 'index.html').replace(os.sep, '/')
bad, errs = [], []


def ok(name, cond, detail=''):
    print('PASS' if cond else 'FAIL', name, detail)
    if not cond:
        bad.append(name)


with sync_playwright() as pw:
    try:
        b = pw.chromium.launch()
    except Exception:
        b = pw.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio'])

    def open_page(w=1600, h=900):
        page = b.new_context(viewport={'width': w, 'height': h}).new_page()
        page.set_default_timeout(240000)   # on a busy PC the graphics card can take over 30 s to load the art
        page.on('pageerror', lambda e: errs.append(str(e)))
        page.goto(URL)
        page.wait_for_function("() => window.GB && GB._game && GB._game.scene.isActive('TitleScene')", timeout=240000)
        page.wait_for_timeout(400)
        return page

    def key(page, k, ms=200):
        page.keyboard.press(k)
        page.wait_for_timeout(ms)

    def click(page, x, y):
        """Click a game-world position."""
        pos = page.evaluate("([x, y]) => { const r = document.querySelector('canvas').getBoundingClientRect(), g = GB.GEO; return [r.x + ((x - g.CX) / g.VW + 0.5) * r.width, r.y + y / g.H * r.height]; }", [x, y])
        page.mouse.click(*pos)
        page.wait_for_timeout(250)

    def active(page):
        return page.evaluate("() => GB._game.scene.getScenes(true).map(s => s.sys.settings.key).join()")

    S = "GB._game.scene.getScene('PlayScene')"
    labels = "(() => " + S + ".children.list.map(o => o.texture && o.texture.key).filter(k => /^txt_p_sound_/.test(k)).join())()"

    # 1a. Title guide blocks the buttons under it
    p = open_page()
    start = p.evaluate("() => { const r = GB._game.scene.getScene('TitleScene').menuItems[0].btn.rect; return [r.x, r.y]; }")
    p.evaluate("() => GB._game.scene.getScene('TitleScene').menuItems[1].cb()")
    p.wait_for_timeout(200)
    click(p, *start)
    ok('title guide: a click does not reach START RUN', active(p) == 'TitleScene', active(p))
    p.context.close()

    # 1b, 3, 4, 8. Pause menu
    p = open_page()
    key(p, 'Enter', 900)
    cx = p.evaluate('GB.GEO.CX')
    key(p, 'p')
    ok('pause: state says paused', p.evaluate('__GB_TEST__.getState().paused') is True)
    x0 = p.evaluate(S + '.batX')
    p.mouse.move(400, 500); p.mouse.move(1100, 520); p.wait_for_timeout(200)
    ok('pause: the mouse does not move the bat', p.evaluate(S + '.batX') == x0)
    before = p.evaluate(labels)
    key(p, 'm')
    ok('pause: M updates the SOUND label', before and p.evaluate(labels) != before)
    key(p, 'm')
    key(p, 'ArrowDown'); key(p, 'ArrowDown'); key(p, 'Enter')
    ok('pause: GUIDE opens', p.evaluate(S + '.guideOpen') is True)
    hidden = p.evaluate("() => { const l = " + S + ".children.list, top = re => Math.max(...l.filter(o => o.texture && re.test(o.texture.key)).map(o => o.depth)); return [top(/^ov_tex_guide_title/), top(/^txt_p(ause|_)/)]; }")
    ok('pause: the guide is drawn over the pause menu', hidden[0] > hidden[1], hidden)
    click(p, cx, 760)
    ok('pause: a click on the guide does not reach RESTART RUN', p.evaluate('!!' + S + '.pauseMenu') is True)
    if p.evaluate(S + '.guideOpen'):
        key(p, 'Escape')
    ok('pause: closing the guide returns to the pause menu', p.evaluate(S + '.paused') is True and not p.evaluate(S + '.guideOpen'))
    if p.evaluate(S + '.paused'):
        key(p, 'Escape')
    ok('pause: Escape resumes', p.evaluate('__GB_TEST__.getState().paused') is False)
    n = p.evaluate(S + ".events.listenerCount('shutdown')")
    for _ in range(4):
        key(p, 'p', 120); key(p, 'p', 120)
    ok('pause: no listeners left behind', p.evaluate(S + ".events.listenerCount('shutdown')") == n)

    # 6b. Window made wider while paused
    p.set_viewport_size({'width': 1280, 'height': 900})
    p.evaluate("() => { __GB_TEST__.setUnlimitedLives(true); __GB_TEST__.jumpEra('niagara'); }")
    p.wait_for_timeout(2500)
    p.wait_for_timeout(300)
    key(p, 'p')
    assert p.evaluate(S + '.paused'), 'could not pause in niagara'
    p.set_viewport_size({'width': 1900, 'height': 900}); p.wait_for_timeout(500)
    fit = p.evaluate("() => [" + S + ".children.list.find(o => (o.type === 'Shader' || (o.texture && o.texture.key.startsWith('bg-'))) && o.visible).displayWidth, GB.GEO.VW]")
    ok('pause: backdrop still fills a widened window', fit[0] >= fit[1], fit)
    edge = p.evaluate("() => { const o = " + S + ".children.list.find(o => o.type === 'Shader' && o.visible), g = GB.GEO; return o ? [o.x - o.displayOriginX * o.scaleX - (g.CX - g.VW / 2), o.x + (o.width - o.displayOriginX) * o.scaleX - (g.CX + g.VW / 2)] : [0, 0]; }")
    ok('pause: no bare strip beside the backdrop', edge[0] <= 1 and edge[1] >= -1, edge)
    p.context.close()

    # A second run starts clean (2026-12-23 review)
    p = open_page()
    key(p, 'Enter', 900)
    p.evaluate("() => { __GB_TEST__.setUnlimitedLives(true); __GB_TEST__.jumpEra('asia'); }"); p.wait_for_timeout(1500)
    p.evaluate("() => { const s = " + S + "; s.batShockTimer = 3; s.scene.restart({ unlimitedLives: true }); }"); p.wait_for_timeout(700)
    shock = p.evaluate(S + '.batShockTimer')
    ok('second run: the bat is not still shrunk', not shock, shock)
    p.evaluate("() => __GB_TEST__.jumpEra('asia')"); p.wait_for_timeout(1500)
    halo = p.evaluate("() => (" + S + ".halos || []).filter(h => h.scene && h.visible).length")
    ok('second run: the ball glows in Asia', halo > 0, halo)
    p.context.close()

    # 2 and 5. End screen
    for downs, want in ((1, 'blackout'), (2, 'title')):
        p = open_page()
        key(p, 'Enter', 700)
        p.evaluate('() => __GB_TEST__.winBoss()')
        p.wait_for_function("() => GB._game.scene.isActive('EndScene')"); p.wait_for_timeout(400)
        if downs == 1:
            off = p.evaluate("""() => { const s = GB._game.scene.getScene('EndScene'), g = GB.GEO, xs = [], real = s.endFw.burst;
              s.endFw.burst = x => xs.push(x); for (let i = 0; i < 40; i++) { s.fwCd = 0; s.update(0, 16); } s.endFw.burst = real;
              return [xs.length, xs.filter(x => x < g.FX0 || x > g.FX1).length]; }""")
            ok('end: fireworks stay over the field', off[0] >= 40 and off[1] == 0, off)
        for _ in range(downs):
            key(p, 'ArrowDown')
        key(p, 'Enter', 700)
        got = active(p)
        if want == 'blackout':
            ok('end: Enter on BLACKOUT RUN starts a blackout run', got == 'PlayScene' and p.evaluate(S + '.blackoutMode') is True, got)
        else:
            ok('end: Enter on TITLE goes to the title', got == 'TitleScene', got)
        p.context.close()

    # A lost run shows no grade for eras it never reached, whatever earlier runs cleared
    p = open_page()
    p.evaluate("() => { localStorage.setItem('gb_cleared_eras', JSON.stringify(GB.ERA_ORDER)); GB._game.scene.getScene('TitleScene').scene.start('EndScene', { win: false, grades: { ny: 'B' } }); }")
    p.wait_for_function("() => GB._game.scene.isActive('EndScene')"); p.wait_for_timeout(400)
    dash = p.evaluate("() => GB.UI.textImage(GB._game.scene.getScene('EndScene'), 'probe', '-', '#64748B', 5, 0, 0, ...(GB.UI.textImage.length === 9 ? ['D57', '#000000'] : ['#000000'])).texture.getSourceImage().toDataURL()")
    shown = p.evaluate("() => { const s = GB._game.scene.getScene('EndScene'); return GB.ERA_ORDER.map(e => s.children.list.find(o => o.texture && o.texture.key.startsWith('txt_gr_v_' + e)).texture.getSourceImage().toDataURL()); }")
    ok('end: eras not reached in this run show a dash', [g == dash for g in shown] == [False] + [True] * 5, [g == dash for g in shown])
    p.context.close()

    # A finger moves the bat after the arrow keys were used (a tablet with a keyboard)
    ctx = b.new_context(viewport={'width': 820, 'height': 1180}, has_touch=True)
    p = ctx.new_page(); p.set_default_timeout(240000); p.on('pageerror', lambda e: errs.append(str(e))); p.goto(URL)
    p.wait_for_function("() => window.GB && GB._game && GB._game.scene.isActive('TitleScene')"); p.wait_for_timeout(400)
    key(p, 'Enter', 900)
    p.evaluate("() => __GB_TEST__.setUnlimitedLives(true)")
    p.keyboard.press('ArrowRight', delay=250); p.wait_for_timeout(200)
    x0 = p.evaluate(S + '.batX')
    cdp = ctx.new_cdp_session(p)
    touch = lambda kind, pts: cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': 1000} for x in pts]})
    touch('touchStart', [500])
    for x in range(480, 180, -20):
        touch('touchMove', [x]); p.wait_for_timeout(16)
    p.wait_for_timeout(100); x1 = p.evaluate(S + '.batX'); touch('touchEnd', [])
    ok('touch: a finger moves the bat after the keys did', x0 - x1 > 150, [round(x0), round(x1)])
    ctx.close()

    # Buttons work by click, the title guide by key, and the end screen after a resize
    p = open_page()
    T0 = "GB._game.scene.getScene('TitleScene')"
    at = lambda i: p.evaluate("(i) => { const r = " + T0 + ".menuItems[i].btn.rect; return [r.x, r.y]; }", i)
    key(p, 'ArrowDown'); key(p, 'Enter')
    ok('title: arrows and Enter open the guide', p.evaluate(T0 + '.guideOpen') is True)
    key(p, 'Escape', 500)
    click(p, *at(1))
    ok('title: a click opens the guide', p.evaluate(T0 + '.guideOpen') is True)
    key(p, 'Escape', 500)
    click(p, *at(0)); p.wait_for_timeout(900)
    ok('title: a click on START RUN starts', active(p) == 'PlayScene', active(p))
    cx = p.evaluate('GB.GEO.CX')
    key(p, 'p'); click(p, cx, 880)
    ok('pause: a click opens the guide', p.evaluate(S + '.guideOpen') is True)
    key(p, 'Escape', 500)
    click(p, cx, 640)
    ok('pause: a click on RESUME resumes', p.evaluate('__GB_TEST__.getState().paused') is False)
    p.evaluate('() => __GB_TEST__.winBoss()')
    p.wait_for_function("() => GB._game.scene.isActive('EndScene')"); p.wait_for_timeout(500)
    p.set_viewport_size({'width': 1100, 'height': 900}); p.wait_for_timeout(900)
    cut = p.evaluate("() => { const g = GB.GEO; return GB._game.scene.getScene('EndScene').menuItems.filter(i => { const r = i.btn.rect; return r.x - r.width / 2 < g.CX - g.VW / 2 || r.x + r.width / 2 > g.CX + g.VW / 2; }).length; }")
    ok('end: every button stays in a narrowed window', cut == 0, cut)
    click(p, cx, 1444); p.wait_for_timeout(500)
    ok('end: a click on TITLE goes to the title after a resize', active(p) == 'TitleScene', active(p))
    p.context.close()

    # 6a. Title after the window gets narrower
    p = open_page(2100, 900)
    p.set_viewport_size({'width': 1200, 'height': 900}); p.wait_for_timeout(900)
    cut = p.evaluate("() => { const g = GB.GEO, s = GB._game.scene.getScene('TitleScene'); return s.menuItems.filter(i => { const r = i.btn.rect; return r.x - r.width / 2 < g.CX - g.VW / 2; }).map(i => i.btn.label); }")
    ok('title: every button stays in a narrowed window', cut == [], cut)
    T = "GB._game.scene.getScene('TitleScene')"
    p.evaluate("() => " + T + ".menuItems[1].cb()"); p.wait_for_timeout(200)
    p.set_viewport_size({'width': 2100, 'height': 900}); p.wait_for_timeout(900)
    ok('title: a resize does not close the guide', p.evaluate(T + '.guideOpen') is True)
    if p.evaluate(T + '.guideOpen'):
        key(p, 'Escape', 900)
    at = p.evaluate("() => { const r = " + T + ".menuItems[0].btn.rect, g = GB.GEO; return [r.x, g.CX - g.VW * 0.31]; }")
    ok('title: laid out again after the guide closes', abs(at[0] - at[1]) < 2, at)
    p.context.close()
    b.close()

ok('no page errors', not errs, errs[:3])
print('MENUS_OK' if not bad else f'MENUS_BAD {bad}')
raise SystemExit(1 if bad else 0)
