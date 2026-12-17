"""Playwright E2E tests for Gridbreaker: python -X utf8 games/energy-pilot/test_game.py [out_dir]
Serves this dir on port 0, drives window.__GB_TEST__ at phone+desktop, screenshots each era.
Prints PASS/FAIL per check; ends ALL PASS [] (exit 0) or FAILED [...] (exit 1)."""
import functools, http.server, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent
DROPS = ['solar', 'wind', 'hydro', 'nuclear', 'geo', 'battery', 'link',
         'brownout', 'curtail', 'trip', 'fusion', 'gas', 'negative', 'flip']
ENEMIES = [('smog', 'wind'), ('train', 'nuclear'), ('slick', 'hydro'), ('chain', 'link')]
ERAS = ['ny', 'niagara', 'denmark', 'europe', 'vietnam', 'asia']
VIEWPORTS = [('phone', (393, 852), True, True), ('desktop', (1440, 900), False, False)]
bad = []
def ok(name, cond, detail=''):
    print('PASS' if cond else 'FAIL', name, detail)
    if not cond: bad.append(name)
def ev(page, expr, default=None):
    try: return page.evaluate(expr)
    except Exception: return default
def call(page, method, *args):
    try: return page.evaluate("([m, a]) => window.__GB_TEST__[m](...a)", [method, list(args)])
    except Exception: return None
def state(page): return ev(page, "window.__GB_TEST__.getState()", {}) or {}
def num(value):  # balls/drops/enemies may be counts or collections
    if isinstance(value, bool): return None
    if isinstance(value, (list, tuple, dict, set)): return len(value)
    return value if isinstance(value, (int, float)) else None
BAT_JS = """() => { const T = window.__GB_TEST__; if (!T) return null;
  try { if (typeof T.getBatX === 'function') return T.getBatX(); } catch (e) {}
  try { const s = T.getState();
    for (const k of ['batX', 'paddleX', 'bat_x']) if (typeof s[k] === 'number') return s[k];
    if (s.bat && typeof s.bat.x === 'number') return s.bat.x;
    if (s.paddle && typeof s.paddle.x === 'number') return s.paddle.x;
  } catch (e) {} return null; }"""
def bat_x(page): return ev(page, BAT_JS)
def wait_gb(page, expr, timeout=4000):
    try: page.wait_for_function("() => { try { const s = window.__GB_TEST__.getState();"
                                f" return {expr}; }} catch (e) {{ return false; }} }}", timeout=timeout)
    except Exception: pass
def reload_start(page):  # last resort: reload, then startGame() from TitleScene
    if getattr(page, '_gb_dead', False): return  # a failed reload won't heal by retrying
    try: page.reload(wait_until='load', timeout=15000)
    except Exception: pass
    try: page.wait_for_function("() => !!window.__GB_TEST__", timeout=8000)
    except Exception: pass
    page.wait_for_timeout(500); call(page, 'startGame')
    wait_gb(page, "s.scene === 'PlayScene'", 4000)
    if state(page).get('scene') != 'PlayScene': page._gb_dead = True
def ensure_play(page, era=None):
    st = state(page)
    if st.get('scene') != 'PlayScene' and not getattr(page, '_gb_dead', False):
        call(page, 'startGame'); page.wait_for_timeout(400)
        wait_gb(page, "s.scene === 'PlayScene'", 3000); st = state(page)
    if st.get('scene') != 'PlayScene': reload_start(page); st = state(page)
    if era and st.get('scene') == 'PlayScene' and st.get('era') != era:
        call(page, 'jumpEra', era); wait_gb(page, f"s.era === '{era}'", 4000)
    return state(page)
def run_viewport(browser, name, size, touch, mobile, out_dir, url):
    print(f'== {name} {size[0]}x{size[1]} ==')
    ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]},
                              has_touch=touch, is_mobile=mobile)
    page = ctx.new_page(); err = []
    def on_console(msg):
        loc = (msg.location or {}).get('url', '')
        if msg.type == 'error' and 'favicon' not in loc and 'favicon' not in msg.text:
            err.append(msg.text)
    page.on('pageerror', lambda e: err.append(str(e))); page.on('console', on_console)
    try:
        page.goto(url, wait_until='load', timeout=30000)
        try: page.wait_for_function("() => !!window.__GB_TEST__", timeout=10000)
        except Exception: pass
        page.wait_for_timeout(700)
        # 1-2. No errors (ignore favicon 404), no overflow, canvas rendered.
        ok(f'{name} no errors (boot)', not err, err)
        sw = ev(page, "document.documentElement.scrollWidth")
        ok(f'{name} no horizontal overflow', sw is not None and sw <= size[0], sw)
        dims = ev(page, "() => { const c = document.querySelector('canvas');"
                        " return c ? [c.width, c.height] : [0, 0]; }", [0, 0])
        ok(f'{name} canvas rendered', dims[0] > 0 and dims[1] > 0, dims)
        # 3. Contract exists; TitleScene -> startGame() -> PlayScene ny, 3 lives, a ball.
        ok(f'{name} __GB_TEST__ exists', bool(ev(page, "!!window.__GB_TEST__", False)))
        ok(f'{name} starts on TitleScene', state(page).get('scene') == 'TitleScene', state(page))
        call(page, 'startGame'); wait_gb(page, "s.scene === 'PlayScene' && s.era === 'ny'", 5000)
        page.wait_for_timeout(300); st = state(page)
        ok(f'{name} startGame enters PlayScene ny',
           st.get('scene') == 'PlayScene' and st.get('era') == 'ny' and st.get('lives') == 3
           and (num(st.get('balls')) or 0) >= 1, st)
        # 4. Input moves the bat: touch drag on phone, arrow keys on desktop.
        if touch:
            call(page, 'setBatX', 220); page.wait_for_timeout(150); x0 = bat_x(page)
            try: box = page.locator('canvas').first.bounding_box(timeout=3000)
            except Exception: box = None
            moved = False
            if box:
                cdp = ctx.new_cdp_session(page); y = box['y'] + box['height'] * 0.88
                xa, xb = box['x'] + box['width'] * 0.25, box['x'] + box['width'] * 0.75
                def tev(kind, x):
                    pts = [] if kind == 'touchEnd' else [{'x': x, 'y': y}]
                    cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': pts})
                try:
                    tev('touchStart', xa)
                    for i in range(1, 9):
                        tev('touchMove', xa + (xb - xa) * i / 8); page.wait_for_timeout(16)
                    page.wait_for_timeout(80); tev('touchEnd', xb)
                except Exception: pass
            page.wait_for_timeout(250); x1 = bat_x(page)
            moved = x0 is not None and x1 is not None and x1 > x0 + 20
            ok(f'{name} touch drag moves bat', moved, (x0, x1))
        else:
            call(page, 'setBatX', 420); page.wait_for_timeout(150); x0 = bat_x(page)
            page.keyboard.down('ArrowRight'); page.wait_for_timeout(350)
            page.keyboard.up('ArrowRight'); page.wait_for_timeout(120); x1 = bat_x(page)
            ok(f'{name} ArrowRight moves bat',
               x0 is not None and x1 is not None and x1 > x0 + 10, (x0, x1))
            call(page, 'setBatX', 620); page.wait_for_timeout(150); x2 = bat_x(page)
            page.keyboard.down('ArrowLeft'); page.wait_for_timeout(350)
            page.keyboard.up('ArrowLeft'); page.wait_for_timeout(120); x3 = bat_x(page)
            ok(f'{name} ArrowLeft moves bat',
               x2 is not None and x3 is not None and x3 < x2 - 10, (x2, x3))
        # 5. Wall damage raises clean share and score, lowers bricks remaining.
        ensure_play(page); before = state(page)
        call(page, 'damageWall', 10); page.wait_for_timeout(300); after = state(page)
        ok(f'{name} damageWall(10) helps share/score',
           before.get('bricksRemaining') is not None and after.get('bricksRemaining') is not None
           and after['bricksRemaining'] < before['bricksRemaining']
           and (after.get('share') or 0) > (before.get('share') or 0)
           and (after.get('score') or 0) > (before.get('score') or 0),
           (before.get('bricksRemaining'), after.get('bricksRemaining'), before.get('share'),
            after.get('share'), before.get('score'), after.get('score')))
        # 6. All 14 drops applied at once; fair-chaos caps hold; restore after trip.
        for drop in DROPS:
            ensure_play(page); lives_before = state(page).get('lives'); err0 = len(err)
            call(page, 'spawnDrop', drop, True); page.wait_for_timeout(120); st = state(page)
            balls, drops = num(st.get('balls')), num(st.get('drops'))
            ok(f'{name} drop {drop}', balls is not None and balls <= 30 and drops is not None
               and drops <= 12 and not err[err0:], {'balls': balls, 'drops': drops, 'err': err[err0:]})
            if isinstance(st.get('lives'), (int, float)) and isinstance(lives_before, (int, float)) \
                    and st['lives'] < lives_before:  # e.g. trip: reset lives/era
                call(page, 'jumpEra', 'ny'); page.wait_for_timeout(600)
                if (state(page).get('lives') or 0) < lives_before: reload_start(page)
        # 7. All 4 enemies, each met with its hard counter.
        ensure_play(page, 'ny')
        for enemy, counter in ENEMIES:
            err0 = len(err); call(page, 'spawnEnemy', enemy); page.wait_for_timeout(120)
            call(page, 'spawnDrop', counter, True); page.wait_for_timeout(150); st = state(page)
            ok(f'{name} enemy {enemy} countered by {counter}',
               not err[err0:] and st.get('scene') == 'PlayScene', (err[err0:], st.get('scene')))
        # 8. All 6 eras + screenshot each, then mid-rally tear into niagara.
        ensure_play(page, 'ny')
        for era in ERAS:
            call(page, 'jumpEra', era); wait_gb(page, f"s.era === '{era}'", 5000)
            page.wait_for_timeout(350); shot = out_dir / f'{name}-{era}.png'
            try: page.screenshot(path=str(shot))
            except Exception: pass
            st = state(page)
            ok(f'{name} era {era} screenshot', st.get('era') == era and shot.exists(),
               (st.get('era'), str(shot)))
        ensure_play(page, 'ny'); lives_before = state(page).get('lives')
        call(page, 'triggerTear', 'niagara'); wait_gb(page, "s.era === 'niagara'", 5000)
        page.wait_for_timeout(300); st = state(page)
        ok(f'{name} screen tear keeps lives/balls', st.get('era') == 'niagara'
           and isinstance(st.get('lives'), (int, float)) and isinstance(lives_before, (int, float))
           and st['lives'] >= lives_before and (num(st.get('balls')) or 0) >= 1, st)
        # 9. Lose every life -> Blackout (EndScene at 0 lives).
        ensure_play(page, 'ny'); saw_zero = False
        for _ in range(6):
            st = state(page); saw_zero = saw_zero or st.get('lives') == 0
            if st.get('scene') == 'EndScene': break
            call(page, 'loseLife'); page.wait_for_timeout(350)
        wait_gb(page, "s.scene === 'EndScene'", 4000); page.wait_for_timeout(300); st = state(page)
        ok(f'{name} blackout EndScene at 0 lives',
           st.get('scene') == 'EndScene' and (saw_zero or st.get('lives') == 0), st)
        # 10. Restart into PlayScene, jump to Asia, win boss at 100% share.
        call(page, 'startGame'); wait_gb(page, "s.scene === 'PlayScene'", 3000)
        if state(page).get('scene') != 'PlayScene': reload_start(page)
        call(page, 'jumpEra', 'asia'); wait_gb(page, "s.era === 'asia'", 5000)
        page.wait_for_timeout(350); call(page, 'winBoss')
        wait_gb(page, "s.scene === 'EndScene'", 6000); page.wait_for_timeout(300); st = state(page)
        ok(f'{name} Asia boss win at 100% share',
           st.get('scene') == 'EndScene' and st.get('share') == 100, st)
        ok(f'{name} no errors', not err, err)  # 1, final: whole run stayed clean
    except Exception as exc:  # keep going so the other viewport still runs
        ok(f'{name} completed without exception', False, repr(exc))
    finally:
        ctx.close()
def run_gbfix_regressions(browser, url):  # 5 playtest fixes; runs once, on fresh contexts
    print('== gbfix regressions ==')
    # 1+4a. Calm OFF by default even under prefers-reduced-motion; unlimited default OFF.
    ctx = browser.new_context(viewport={'width': 393, 'height': 852}, reduced_motion='reduce')
    page = ctx.new_page()
    try:
        page.goto(url, wait_until='load', timeout=30000)
        try: page.wait_for_function("() => !!window.__GB_TEST__", timeout=10000)
        except Exception: pass
        page.wait_for_timeout(700); st = state(page)
        ok('gbfix reduced-motion calmMode off on load', st.get('calmMode') is False, st)
        ok('gbfix unlimitedLives defaults False on TitleScene', st.get('unlimitedLives') is False, st)
        call(page, 'startGame'); wait_gb(page, "s.scene === 'PlayScene'", 5000)
        page.wait_for_timeout(250); st = state(page)
        ok('gbfix reduced-motion calmMode off in PlayScene', st.get('calmMode') is False, st)
    except Exception as exc:
        ok('gbfix reduced-motion completed without exception', False, repr(exc))
    finally:
        ctx.close()
    # 5a. Faster pacing config; 5b. guaranteed early drop; 2. no 0-ball softlock;
    # 3. Denmark clear below shareEnd advances; 4. unlimited lives on/off.
    ctx = browser.new_context(viewport={'width': 1440, 'height': 900})
    page = ctx.new_page(); err = []
    page.on('pageerror', lambda e: err.append(str(e)))
    try:
        page.goto(url, wait_until='load', timeout=30000)
        try: page.wait_for_function("() => !!window.__GB_TEST__", timeout=10000)
        except Exception: pass
        page.wait_for_timeout(700)
        call(page, 'startGame'); wait_gb(page, "s.scene === 'PlayScene' && s.era === 'ny'", 5000)
        page.wait_for_timeout(250)
        cfg = ev(page, "() => { const c = window.GB && window.GB.CONFIG;"
                       " return c ? {ballSpeed: c.ballSpeed, dropChance: c.dropChance} : null; }") or {}
        ok('gbfix CONFIG.ballSpeed >= 840', (num(cfg.get('ballSpeed')) or 0) >= 840, cfg)
        ok('gbfix CONFIG.dropChance >= 0.45', (num(cfg.get('dropChance')) or 0) >= 0.45, cfg)
        ensure_play(page, 'ny'); call(page, 'jumpEra', 'ny')
        wait_gb(page, "s.era === 'ny'", 4000); page.wait_for_timeout(80)
        call(page, 'damageWall', 3); page.wait_for_timeout(120); st = state(page)
        ok('gbfix damageWall(3) on fresh ny spawns a drop',
           (num(st.get('drops')) or 0) >= 1, st)
        call(page, 'startGame'); wait_gb(page, "s.scene === 'PlayScene'", 5000)
        page.wait_for_timeout(250); before = state(page)
        call(page, 'loseLife'); page.wait_for_timeout(250); st = state(page)
        ok('gbfix loseLife lives 3->2 keeps a ball',
           before.get('lives') == 3 and st.get('lives') == 2 and st.get('scene') == 'PlayScene'
           and (num(st.get('balls')) or 0) >= 1, (before.get('lives'), st))
        ensure_play(page); call(page, 'jumpEra', 'denmark')
        wait_gb(page, "s.era === 'denmark'", 5000); page.wait_for_timeout(200)
        call(page, 'setShare', 54); page.wait_for_timeout(120)
        call(page, 'damageWall', 500); wait_gb(page, "s.era === 'europe'", 6000)
        page.wait_for_timeout(300); st = state(page)
        ok('gbfix Denmark clear at share 54 advances to europe',
           st.get('era') == 'europe' and st.get('scene') == 'PlayScene'
           and (st.get('bricksRemaining') or 0) > 0 and (num(st.get('balls')) or 0) >= 1, st)
        call(page, 'startGame'); wait_gb(page, "s.scene === 'PlayScene'", 5000)
        page.wait_for_timeout(250); call(page, 'setUnlimitedLives', False); page.wait_for_timeout(100)
        call(page, 'setUnlimitedLives', True); page.wait_for_timeout(150); st = state(page)
        ok('gbfix setUnlimitedLives(True) sets flag', st.get('unlimitedLives') is True, st)
        for _ in range(5):
            call(page, 'loseLife'); page.wait_for_timeout(120)
        page.wait_for_timeout(250); st = state(page)
        ok('gbfix unlimited lives survives 5x loseLife',
           st.get('unlimitedLives') is True and st.get('scene') == 'PlayScene'
           and (num(st.get('balls')) or 0) >= 1, st)
        call(page, 'setUnlimitedLives', False); page.wait_for_timeout(120); st = state(page)
        ok('gbfix setUnlimitedLives(False) clears flag', st.get('unlimitedLives') is False, st)
        lives_pre = st.get('lives'); call(page, 'loseLife'); page.wait_for_timeout(150); st = state(page)
        restored = (isinstance(lives_pre, (int, float)) and lives_pre > 0
                    and isinstance(st.get('lives'), (int, float)) and st.get('lives') < lives_pre)
        ok('gbfix unlimited off restores life loss', restored, (lives_pre, st))
        ok('gbfix no page errors', not err, err)
    except Exception as exc:
        ok('gbfix completed without exception', False, repr(exc))
    finally:
        ctx.close()
def run_upgrade_checks(page, ok):  # gbup: all 10 upgrades, desktop page in PlayScene
    print('== gbup upgrade checks ==')
    ensure_play(page, 'ny')
    # 1. Asset pack: 9 look2 + 3 fam-* + 14 icon-* + 6 postcard-* = 32 keys.
    look2 = ['dock-ny', 'dock-niagara', 'dock-denmark', 'dock-europe',
             'dock-vietnam', 'dock-asia', 'mat-vietnam', 'mat-asia', 'tile-asia']
    expected = (look2 + [f'fam-{f}' for f in ('clean', 'trouble', 'gamble')]
                + [f'icon-{d}' for d in DROPS] + [f'postcard-{e}' for e in ERAS])
    keys = ev(page, "() => window.GB && window.GB.ART ? Object.keys(window.GB.ART) : []", []) or []
    missing = [k for k in expected if k not in keys]
    ok('gbup asset pack GB.ART has all 32 keys', not missing and len(keys) >= 32,
       {'missing': missing, 'count': len(keys)})
    # 2. #1 Catch toast.
    ensure_play(page); call(page, 'spawnDrop', 'nuclear', True); page.wait_for_timeout(150)
    toast = state(page).get('lastToast') or ''
    ok('gbup #1 catch toast mentions NUCLEAR', 'NUCLEAR' in toast, toast)
    # 3. #2 Power-up Field Guide; screenshot while it is open.
    call(page, 'openGuide'); page.wait_for_timeout(150)
    ok('gbup #2 guide opens', state(page).get('guideOpen') is True, state(page).get('guideOpen'))
    try:
        shot_dir = ROOT / 'shots'; shot_dir.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(shot_dir / 'desktop-guide.png'))
    except Exception: pass
    call(page, 'closeGuide'); page.wait_for_timeout(150)
    ok('gbup #2 guide closes', state(page).get('guideOpen') is False, state(page).get('guideOpen'))
    # 4. #3 & #8 Accessibility toggles & zero shake (reset both off afterwards).
    cfg = ev(page, "() => { const c = window.GB && window.GB.CONFIG;"
               " return c ? {shakeMs: c.shakeMs, shakeIntensity: c.shakeIntensity} : null; }") or {}
    call(page, 'setHighContrast', True); call(page, 'setTrailsOff', True); page.wait_for_timeout(150)
    st = state(page)
    ok('gbup #3/#8 zero shake + highContrast/trailsOff on',
       cfg.get('shakeMs') == 0 and cfg.get('shakeIntensity') == 0
       and st.get('highContrast') is True and st.get('trailsOff') is True,
       (cfg, st.get('highContrast'), st.get('trailsOff')))
    call(page, 'setHighContrast', False); call(page, 'setTrailsOff', False); page.wait_for_timeout(100)
    # 5. #4 Era postcard.
    ensure_play(page); call(page, 'jumpEra', 'niagara'); page.wait_for_timeout(300)
    cue = ev(page, "window.GB && window.GB.ERAS && window.GB.ERAS.niagara"
              " ? window.GB.ERAS.niagara.ruleCue : null")
    call(page, 'dismissPostcard'); page.wait_for_timeout(150)
    ok('gbup #4 niagara ruleCue SINE WAVE + postcard dismissed',
       cue == 'SINE WAVE' and state(page).get('postcardEra') is None,
       (cue, state(page).get('postcardEra')))
    # 6. #5 3-pip Surge.
    ensure_play(page)
    for drop in ('solar', 'wind', 'hydro'):
        call(page, 'spawnDrop', drop, True); page.wait_for_timeout(150)
    surge_before = state(page).get('surge')
    call(page, 'spawnEnemy', 'smog'); page.wait_for_timeout(150)
    fired = call(page, 'triggerSurge'); page.wait_for_timeout(150); st = state(page)
    enemy_ids = st.get('enemyIds') or []
    ok('gbup #5 surge fires at 3 pips, clears smog, resets pips',
       fired is True and (surge_before or 0) >= 3 and st.get('surge') == 0
       and 'smog' not in enemy_ids,
       {'fired': fired, 'surgeBefore': surge_before, 'surge': st.get('surge'),
        'enemyIds': enemy_ids})
    # 7. #6 One-slot Drop Reserve.
    ensure_play(page); call(page, 'stashDrop', 'link'); page.wait_for_timeout(150)
    reserved = state(page).get('reserveId')
    call(page, 'releaseReserve'); page.wait_for_timeout(150)
    ok('gbup #6 reserve stash/release',
       reserved == 'link' and state(page).get('reserveId') is None,
       (reserved, state(page).get('reserveId')))
    # 8. #7 Aim preview config.
    cfg = ev(page, "() => { const c = window.GB && window.GB.CONFIG;"
               " return c ? {aimPreview: c.aimPreview, stuckPulseSec: c.stuckPulseSec} : null; }") or {}
    ok('gbup #7 aimPreview on, stuckPulseSec >= 8',
       cfg.get('aimPreview') is True and (num(cfg.get('stuckPulseSec')) or 0) >= 8, cfg)
    # 9. #9 Era-clear cosmetic badges.
    ensure_play(page, 'asia'); call(page, 'winBoss'); page.wait_for_timeout(300)
    cleared = state(page).get('clearedEras') or []
    ok('gbup #9 asia badge in clearedEras', len(cleared) >= 1 and 'asia' in cleared, cleared)
    # 10. #10 Post-win Blackout run.
    call(page, 'unlockBlackout'); page.wait_for_timeout(150)
    unlocked = state(page).get('blackoutUnlocked')
    call(page, 'startBlackout'); page.wait_for_timeout(250); st = state(page)
    ok('gbup #10 blackout unlocked + run starts at 3 lives',
       unlocked is True and st.get('blackoutMode') is True
       and st.get('unlimitedLives') is False and st.get('lives') == 3,
       (unlocked, st.get('blackoutMode'), st.get('unlimitedLives'), st.get('lives')))
def run_gbdesk_checks(page, ok):  # gbdesk: centering, window-wide mouse steering, A/D keys (1440x900)
    print('== gbdesk desktop playability checks ==')
    ensure_play(page, 'ny')
    page.wait_for_timeout(150)
    box = ev(page, "() => { const c = document.querySelector('canvas'); if (!c) return null;"
                    " const r = c.getBoundingClientRect();"
                    " return {x: r.x, y: r.y, width: r.width, height: r.height}; }")
    ok('gbdesk canvas centered on 1440px',
       box is not None and abs((box['x'] + box['width'] / 2) - 720) <= 4, box)
    geo = ev(page, "() => { const g = window.GB && window.GB.GEO;"
                   " return g ? {FX0: g.FX0, FX1: g.FX1, BAT_W: g.BAT_W} : null; }") or {}
    lo = (geo.get('FX0') or 36) + (geo.get('BAT_W') or 232) / 2
    hi = (geo.get('FX1') or 1044) - (geo.get('BAT_W') or 232) / 2
    # Window-wide mouse steering reaches the bat even in the black sidebars.
    call(page, 'setBatX', 540); page.wait_for_timeout(100)
    page.mouse.move(80, 450); page.wait_for_timeout(150); xl = bat_x(page)
    ok('gbdesk mouse in left sidebar (x=80) clamps batX to left bound',
       xl is not None and abs(xl - lo) <= 4, {'batX': xl, 'expected': lo})
    page.mouse.move(1360, 450); page.wait_for_timeout(150); xr = bat_x(page)
    ok('gbdesk mouse in right sidebar (x=1360) clamps batX to right bound',
       xr is not None and abs(xr - hi) <= 4, {'batX': xr, 'expected': hi})
    # WASD desktop keys: D moves right, A moves left.
    call(page, 'setBatX', 420); page.wait_for_timeout(120); a0 = bat_x(page)
    page.keyboard.down('KeyD'); page.wait_for_timeout(350)
    page.keyboard.up('KeyD'); page.wait_for_timeout(120); a1 = bat_x(page)
    ok('gbdesk KeyD moves bat right', a0 is not None and a1 is not None and a1 > a0 + 10, (a0, a1))
    call(page, 'setBatX', 620); page.wait_for_timeout(120); a2 = bat_x(page)
    page.keyboard.down('KeyA'); page.wait_for_timeout(350)
    page.keyboard.up('KeyA'); page.wait_for_timeout(120); a3 = bat_x(page)
    ok('gbdesk KeyA moves bat left', a2 is not None and a3 is not None and a3 < a2 - 10, (a2, a3))
class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
def main():
    out_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'shots'
    out_dir.mkdir(parents=True, exist_ok=True)
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/index.html'
    try:
        with sync_playwright() as pw:
            try: browser = pw.chromium.launch()
            except Exception: browser = pw.chromium.launch(channel='chrome')
            run_gbfix_regressions(browser, url)
            ctx = browser.new_context(viewport={'width': 1440, 'height': 900})
            page = ctx.new_page(); err_up = []
            def _up_console(msg):
                loc = (msg.location or {}).get('url', '')
                if msg.type == 'error' and 'favicon' not in loc and 'favicon' not in msg.text:
                    err_up.append(msg.text)
            page.on('pageerror', lambda e: err_up.append(str(e)))
            page.on('console', _up_console)
            try:
                page.goto(url, wait_until='load', timeout=30000)
                try: page.wait_for_function("() => !!window.__GB_TEST__", timeout=10000)
                except Exception: pass
                page.wait_for_timeout(700)
                call(page, 'startGame'); wait_gb(page, "s.scene === 'PlayScene'", 5000)
                page.wait_for_timeout(250)
                run_upgrade_checks(page, ok)
                run_gbdesk_checks(page, ok)
                ok('gbup no console/page errors', not err_up, err_up)
            except Exception as exc:
                ok('gbup completed without exception', False, repr(exc))
            finally:
                ctx.close()
            for name, size, touch, mobile in VIEWPORTS:
                run_viewport(browser, name, size, touch, mobile, out_dir, url)
            browser.close()
    finally: server.shutdown()
    print('FAILED' if bad else 'ALL PASS', bad)
    return 1 if bad else 0
if __name__ == '__main__': sys.exit(main())
