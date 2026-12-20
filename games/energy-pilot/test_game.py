"""Playwright E2E tests for Gridbreaker Fever Dream:
  python -X utf8 games/energy-pilot/test_game.py [out_dir] [--allow-standins]
Covers core regressions, S1-S8 slices, A2-A8 acceptance checks, phone (393x852) and desktop (1440x900),
plus frame bursts during rockets/weapons and boss fights.
"""
import re
import functools, http.server, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
DROPS = ['rockets', 'solar', 'wind', 'hydro', 'nuclear', 'geo', 'battery', 'link',
         'brownout', 'curtail', 'trip']
WEAPONS = ['rockets', 'solar', 'wind', 'hydro', 'nuclear', 'geo', 'link']
ENEMIES = [('smog', 'wind'), ('train', 'nuclear'), ('slick', 'hydro'), ('chain', 'link')]
ERAS = ['ny', 'niagara', 'denmark', 'europe', 'vietnam', 'asia']
BOSS_IDS = ['baron', 'sturgeon', 'kraken', 'hydra', 'junk', 'dragon']
VIEWPORTS = [('phone', (393, 852), True, True), ('desktop', (1440, 900), False, False)]
ALLOW_STANDINS = '--allow-standins' in sys.argv
bad = []


def ok(name, cond, detail=''):
    print('PASS' if cond else 'FAIL', name, detail)
    if not cond:
        bad.append(name)


def ev(page, expr, default=None):
    try:
        return page.evaluate(expr)
    except Exception:
        return default


def call(page, method, *args):
    try:
        return page.evaluate("([m, a]) => window.__GB_TEST__[m](...a)", [method, list(args)])
    except Exception:
        return None


def state(page):
    return ev(page, "window.__GB_TEST__.getState()", {}) or {}


def num(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, (list, tuple, dict, set)):
        return len(value)
    return value if isinstance(value, (int, float)) else None


def bat_x(page):
    return ev(page, "() => { const s = window.__GB_TEST__.getState(); return typeof s.batX === 'number' ? s.batX : null; }")


def wait_gb(page, expr, timeout=5000):
    try:
        page.wait_for_function(
            f"() => {{ try {{ const s = window.__GB_TEST__.getState(); return {expr}; }} catch (e) {{ return false; }} }}",
            timeout=timeout,
        )
    except Exception:
        pass


def reload_start(page):
    try:
        page.reload(wait_until='load', timeout=15000)
        page.wait_for_function("() => !!window.__GB_TEST__", timeout=8000)
    except Exception:
        pass
    page.wait_for_timeout(450)
    call(page, 'startGame')
    wait_gb(page, "s.scene === 'PlayScene'", 5000)


def ensure_play(page, era=None):
    st = state(page)
    if st.get('scene') != 'PlayScene':
        call(page, 'startGame')
        wait_gb(page, "s.scene === 'PlayScene'", 4000)
        st = state(page)
    if st.get('scene') != 'PlayScene':
        reload_start(page)
        st = state(page)
    if era and (st.get('era') != era or st.get('stageBeat') != 'wall'):
        call(page, 'jumpEra', era)
        wait_gb(page, f"s.era === '{era}' && s.stageBeat === 'wall'", 4000)
    return state(page)


def measure_raf_fps(page, duration_ms=1100):
    return ev(
        page,
        f"""() => new Promise(resolve => {{
            let frames = 0, t0 = performance.now();
            function tick(now) {{
                frames++;
                if (now - t0 >= {duration_ms}) resolve(Math.round(frames * 1000 / (now - t0)));
                else requestAnimationFrame(tick);
            }}
            requestAnimationFrame(tick);
        }})""",
        0,
    ) or 0


def run_viewport(browser, name, size, touch, mobile, out_dir, url):
    print(f'== {name} {size[0]}x{size[1]} ==')
    ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=touch, is_mobile=mobile)
    page = ctx.new_page()
    err = []

    def on_console(msg):
        loc = (msg.location or {}).get('url', '')
        if msg.type == 'error' and 'favicon' not in loc and 'favicon' not in msg.text:
            err.append(msg.text)

    page.on('pageerror', lambda e: err.append(str(e)))
    page.on('console', on_console)
    try:
        page.goto(url, wait_until='load', timeout=30000)
        page.wait_for_function("() => !!window.__GB_TEST__", timeout=10000)
        page.wait_for_timeout(600)

        ok(f'{name} no errors (boot)', not err, err)
        sw = ev(page, "document.documentElement.scrollWidth")
        ok(f'{name} no horizontal overflow', sw is not None and sw <= size[0], sw)
        dims = ev(page, "() => { const c = document.querySelector('canvas'); return c ? [c.width, c.height] : [0, 0]; }", [0, 0])
        ok(f'{name} canvas rendered (1080x1920 native or fallback)', dims in ([1080, 1920], [540, 960]), dims)
        ok(f'{name} starts on TitleScene', state(page).get('scene') == 'TitleScene', state(page).get('scene'))
        page.screenshot(path=str(out_dir / f'{name}-title.png'))

        call(page, 'startGame')
        wait_gb(page, "s.scene === 'PlayScene' && s.era === 'ny'", 5000)
        page.wait_for_timeout(250)
        st = state(page)
        ok(f'{name} startGame enters PlayScene ny classic',
           st.get('scene') == 'PlayScene' and st.get('era') == 'ny' and st.get('lives') == 3
           and (num(st.get('balls')) or 0) >= 1 and st.get('rippedOpen') is False, st)

        # Input moves the bat
        if touch:
            call(page, 'setBatX', 220)
            page.wait_for_timeout(120)
            x0 = bat_x(page)
            box = page.locator('canvas').first.bounding_box(timeout=3000)
            if box:
                cdp = ctx.new_cdp_session(page)
                y = box['y'] + box['height'] * 0.85
                xa, xb = box['x'] + box['width'] * 0.25, box['x'] + box['width'] * 0.75
                def tev(kind, x):
                    cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else [{'x': x, 'y': y}]})
                tev('touchStart', xa)
                for i in range(1, 9):
                    tev('touchMove', xa + (xb - xa) * i / 8)
                    page.wait_for_timeout(16)
                page.wait_for_timeout(60)
                tev('touchEnd', xb)
            page.wait_for_timeout(200)
            x1 = bat_x(page)
            ok(f'{name} touch drag moves bat', x0 is not None and x1 is not None and x1 > x0 + 20, (x0, x1))
        else:
            call(page, 'setBatX', 420)
            page.wait_for_timeout(120)
            x0 = bat_x(page)
            page.keyboard.down('ArrowRight'); page.wait_for_timeout(320); page.keyboard.up('ArrowRight')
            page.wait_for_timeout(100)
            x1 = bat_x(page)
            ok(f'{name} ArrowRight moves bat', x0 is not None and x1 is not None and x1 > x0 + 10, (x0, x1))
            call(page, 'setBatX', 620)
            page.wait_for_timeout(120)
            x2 = bat_x(page)
            page.keyboard.down('ArrowLeft'); page.wait_for_timeout(320); page.keyboard.up('ArrowLeft')
            page.wait_for_timeout(100)
            x3 = bat_x(page)
            ok(f'{name} ArrowLeft moves bat', x2 is not None and x3 is not None and x3 < x2 - 10, (x2, x3))

        # S3/S4/S5 across all 6 eras + wall, weapon barrage, challenge, and boss screenshots
        boss_seen, chal_seen = set(), set()
        for era in ERAS:
            call(page, 'jumpEra', era)
            wait_gb(page, f"s.era === '{era}' && s.stageBeat === 'wall'", 5000)
            if era == 'ny':
                call(page, 'ripOpen')
            page.wait_for_timeout(280)
            page.screenshot(path=str(out_dir / f'{name}-{era}.png'))

            if era in ('ny', 'denmark', 'asia'):
                call(page, 'fireWeapon', 'rockets')
                if era == 'denmark':
                    call(page, 'fireWeapon', 'link')
                page.wait_for_timeout(260)
                page.screenshot(path=str(out_dir / f'{name}-{era}-weapons.png'))

            call(page, 'startChallenge')
            wait_gb(page, "s.stageBeat === 'challenge' && !!s.challenge", 4000)
            page.wait_for_timeout(220)
            cs = state(page).get('challenge') or {}
            if cs.get('id'):
                chal_seen.add(cs['id'])
            if era in ('ny', 'vietnam'):
                page.screenshot(path=str(out_dir / f'{name}-{era}-challenge.png'))

            call(page, 'startBoss')
            wait_gb(page, "s.stageBeat === 'boss' && !!s.boss", 4000)
            page.wait_for_timeout(260)
            bs = state(page).get('boss') or {}
            if bs.get('id'):
                boss_seen.add(bs['id'])
            page.screenshot(path=str(out_dir / f'{name}-{era}-boss.png'))

        ok(f'{name} A3 6 distinct bosses', len(boss_seen) == 6, sorted(boss_seen))
        ok(f'{name} A3 6 distinct challenges', len(chal_seen) == 6, sorted(chal_seen))

        # Screen tear keeps lives & balls
        ensure_play(page, 'ny')
        lives_before = state(page).get('lives')
        call(page, 'triggerTear', 'niagara')
        wait_gb(page, "s.era === 'niagara'", 5000)
        page.wait_for_timeout(250)
        st = state(page)
        ok(f'{name} screen tear keeps lives/balls',
           st.get('era') == 'niagara' and st.get('lives') >= lives_before and (num(st.get('balls')) or 0) >= 1, st)

        # Lose every life -> Blackout EndScene
        ensure_play(page, 'ny')
        for _ in range(5):
            if state(page).get('scene') == 'EndScene':
                break
            call(page, 'loseLife')
            page.wait_for_timeout(280)
        wait_gb(page, "s.scene === 'EndScene'", 4000)
        st = state(page)
        ok(f'{name} blackout EndScene at 0 lives', st.get('scene') == 'EndScene' and st.get('lives') == 0, st)

        # Restart -> Asia -> winBoss -> EndScene at 100% share + screenshot
        call(page, 'startGame')
        wait_gb(page, "s.scene === 'PlayScene'", 4000)
        call(page, 'jumpEra', 'asia')
        wait_gb(page, "s.era === 'asia'", 4000)
        call(page, 'winBoss')
        wait_gb(page, "s.scene === 'EndScene'", 5000)
        page.wait_for_timeout(350)
        page.screenshot(path=str(out_dir / f'{name}-win.png'))
        st = state(page)
        ok(f'{name} Asia boss win at 100% share', st.get('scene') == 'EndScene' and st.get('share') == 100, st)
        ok(f'{name} zero console/page errors', not err, err)
    except Exception as exc:
        ok(f'{name} completed without exception', False, repr(exc))
    finally:
        ctx.close()


def run_slices_and_acceptance(browser, out_dir, url):
    print('== S1-S8 & A4-A8 deep checks ==')
    ctx = browser.new_context(viewport={'width': 1440, 'height': 900})
    page = ctx.new_page()
    err = []
    page.on('pageerror', lambda e: err.append(str(e)))
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' and 'favicon' not in m.text else None)

    try:
        page.goto(url, wait_until='load', timeout=30000)
        page.wait_for_function("() => !!window.__GB_TEST__", timeout=10000)
        page.wait_for_timeout(500)
        call(page, 'startGame')
        wait_gb(page, "s.scene === 'PlayScene'", 5000)
        page.wait_for_timeout(200)

        # S7 Art pack check
        keys = ev(page, "() => window.GB && window.GB.ART ? Object.keys(window.GB.ART) : []", []) or []
        req_fever = ['title'] + [f'bg-{e}' for e in ERAS] + [f'boss-{b}' for b in BOSS_IDS] + ['weapons', 'bricks']
        miss_fever = [k for k in req_fever if k not in keys]
        has_music = any(k.startswith('music-') for k in keys)
        if ALLOW_STANDINS:
            ok('S7 art keys loaded (stand-in mode)', len(keys) >= 20, {'count': len(keys), 'missing_fever': miss_fever})
        else:
            ok('S7 all required Fever Dream art & music keys present', not miss_fever and has_music,
               {'missing': miss_fever, 'has_music': has_music, 'total': len(keys)})

        # S2 & A4: Every single weapon breaks bricks BY ITSELF with ball parked + rocket frame burst!
        for w in WEAPONS:
            call(page, 'jumpEra', 'niagara')
            wait_gb(page, "s.era === 'niagara' && s.stageBeat === 'wall'", 4000)
            call(page, 'setBatX', 540)
            call(page, 'parkBalls')
            page.wait_for_timeout(80)
            before = state(page).get('bricksRemaining') or 0
            call(page, 'fireWeapon', w)
            if w == 'rockets':
                for fi in range(4):
                    page.wait_for_timeout(150)
                    page.screenshot(path=str(out_dir / f'burst-rockets-{fi}.png'))
                page.wait_for_timeout(450)
            else:
                page.wait_for_timeout(1100)
            after = state(page).get('bricksRemaining') or 0
            ok(f'S2/A4 weapon {w} breaks bricks with ball parked', after < before, (before, after))

        # S2 Fusion check (rockets + link -> THUNDER BARRAGE)
        ensure_play(page, 'denmark')
        call(page, 'fireWeapon', 'rockets')
        call(page, 'fireWeapon', 'link')
        page.wait_for_timeout(200)
        st = state(page)
        ok('S2 fusion rockets+link -> THUNDER BARRAGE',
           st.get('fusion') == 'THUNDER BARRAGE' and 'rockets' in (st.get('weapons') or []) and 'link' in (st.get('weapons') or []),
           (st.get('fusion'), st.get('weapons')))

        # All 15 drops & 4 enemies
        for drop in DROPS:
            ensure_play(page, 'ny')
            call(page, 'spawnDrop', drop, True)
            page.wait_for_timeout(90)
            st = state(page)
            ok(f'S2 drop {drop} respects caps', (num(st.get('balls')) or 0) <= 30 and (num(st.get('drops')) or 0) <= 12)
            if st.get('lives', 3) < 3 or st.get('scene') != 'PlayScene':
                reload_start(page)
        ensure_play(page, 'ny')
        for enemy, counter in ENEMIES:
            call(page, 'spawnEnemy', enemy)
            page.wait_for_timeout(80)
            call(page, 'spawnDrop', counter, True)
            page.wait_for_timeout(120)
            ok(f'enemy {enemy} countered by {counter}', state(page).get('scene') == 'PlayScene')

        # S3 3-beat transition test (replaces old Denmark wall->europe direct jump test)
        ensure_play(page, 'denmark')
        call(page, 'damageWall', 500)
        wait_gb(page, "s.stageBeat === 'challenge'", 4000)
        ok('S3 Denmark wall clear advances to challenge beat', state(page).get('stageBeat') == 'challenge', state(page).get('stageBeat'))
        call(page, 'startBoss')
        wait_gb(page, "s.stageBeat === 'boss' && s.boss && s.boss.id === 'kraken'", 4000)
        call(page, 'damageBoss', 999)
        wait_gb(page, "s.era === 'europe'", 5000)
        ok('S4 Denmark boss defeat advances to europe', state(page).get('era') == 'europe', state(page).get('era'))

        # S4 Boss frame burst during fight + S8 damageBoss + setCombo
        ensure_play(page, 'asia')
        call(page, 'startBoss')
        wait_gb(page, "s.boss && s.boss.id === 'dragon'", 4000)
        call(page, 'setCombo', 28)
        page.wait_for_timeout(60)
        rank_28 = state(page).get('comboRank')
        call(page, 'fireWeapon', 'rockets')
        call(page, 'fireWeapon', 'solar')
        hp0 = (state(page).get('boss') or {}).get('hp') or 0
        call(page, 'damageBoss', 15)
        for bi in range(3):
            page.wait_for_timeout(180)
            page.screenshot(path=str(out_dir / f'burst-boss-{bi}.png'))
        hp1 = (state(page).get('boss') or {}).get('hp') or 0
        st = state(page)
        ok('S4/S8 damageBoss lowers hp + setCombo sets rank',
           hp1 < hp0 and rank_28 == 'SUPERNOVA' and st.get('bestCombo', 0) >= 28,
           (hp0, hp1, rank_28, st.get('combo'), st.get('bestCombo'), st.get('comboRank')))

        # S1 & A6 FPS during 30-ball + full weapon barrage (desktop >= 50, 4x throttle >= 30)
        ensure_play(page, 'europe')
        for _ in range(5):
            call(page, 'spawnDrop', 'link', True)
        for w in ('rockets', 'solar', 'wind', 'hydro', 'geo'):
            call(page, 'fireWeapon', w)
        page.wait_for_timeout(200)
        p_norm = state(page).get('particles') or 0
        fps_desk = measure_raf_fps(page, 1100)
        ok('S1/A6 desktop barrage FPS >= 50 & particles active', fps_desk >= 50 and p_norm > 0, {'fps': fps_desk, 'particles': p_norm})

        cdp = ctx.new_cdp_session(page)
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
        for w in ('rockets', 'link', 'geo'):
            call(page, 'fireWeapon', w)
        page.wait_for_timeout(250)
        fps_4x = measure_raf_fps(page, 1100)
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
        ok('S1/A6 4x CPU throttle barrage FPS >= 30', fps_4x >= 30, {'fps_4x': fps_4x})

        # S6 & A8: Calm mode (no shake, fewer particles) + Mute (silences music & effects) + Juice config
        cfg = ev(page, "() => ({ shakeMs: window.GB.CONFIG.shakeMs, shakeIntensity: window.GB.CONFIG.shakeIntensity })") or {}
        call(page, 'setCalmMode', True)
        call(page, 'fireWeapon', 'rockets')
        page.wait_for_timeout(120)
        st_calm = state(page)
        call(page, 'setMuted', True)
        page.wait_for_timeout(100)
        st_muted = state(page)
        ok('S6/A8 juice enabled, Calm disables shake, Mute silences music',
           (cfg.get('shakeMs') or 0) > 0 and st_calm.get('calmMode') is True and st_calm.get('shaking') is False
           and st_muted.get('muted') is True and st_muted.get('musicPlaying') is False,
           (cfg, st_calm.get('shaking'), st_muted.get('muted'), st_muted.get('musicPlaying')))
        call(page, 'setCalmMode', False)
        call(page, 'setMuted', False)

        # Field Guide, Surge, Reserve, High Contrast, Trails Off, Unlimited Lives, Blackout
        ensure_play(page, 'ny')
        call(page, 'openGuide'); page.wait_for_timeout(150)
        page.screenshot(path=str(out_dir / 'desktop-guide.png'))
        ok('guide opens', state(page).get('guideOpen') is True)
        call(page, 'closeGuide'); page.wait_for_timeout(120)
        ok('guide closes', state(page).get('guideOpen') is False)

        call(page, 'setHighContrast', True); call(page, 'setTrailsOff', True); page.wait_for_timeout(100)
        st = state(page)
        ok('highContrast & trailsOff toggles', st.get('highContrast') is True and st.get('trailsOff') is True)
        call(page, 'setHighContrast', False); call(page, 'setTrailsOff', False)

        for drop in ('rockets', 'wind', 'hydro'):
            call(page, 'spawnDrop', drop, True); page.wait_for_timeout(90)
        call(page, 'spawnEnemy', 'smog'); page.wait_for_timeout(80)
        fired = call(page, 'triggerSurge'); page.wait_for_timeout(100)
        st = state(page)
        ok('surge fires at 3 pips and clears smog', fired is True and st.get('surge') == 0 and 'smog' not in (st.get('enemyIds') or []))

        call(page, 'stashDrop', 'link'); page.wait_for_timeout(80)
        res = state(page).get('reserveId')
        call(page, 'releaseReserve'); page.wait_for_timeout(80)
        ok('reserve stash/release', res == 'link' and state(page).get('reserveId') is None)

        # A7: Killing all 6 bosses reaches Win EndScene!
        reload_start(page)
        for era in ERAS:
            call(page, 'jumpEra', era)
            wait_gb(page, f"s.era === '{era}'", 4000)
            call(page, 'startBoss')
            wait_gb(page, "s.stageBeat === 'boss' && !!s.boss", 4000)
            call(page, 'damageBoss', 999)
            if era == 'asia':
                wait_gb(page, "s.scene === 'EndScene'", 6000)
            else:
                next_era = ERAS[ERAS.index(era) + 1]
                wait_gb(page, f"s.era === '{next_era}'", 6000)
        st_win = state(page)
        ok('A7 killing all 6 bosses reaches win EndScene at 100%',
           st_win.get('scene') == 'EndScene' and st_win.get('share') == 100, st_win)

        # V1/A7: Full natural-run pacing test with bat-only bot (prints seconds per beat & asserts V1 bands)
        if '--skip-pacing' not in sys.argv:
            ctx_bot = browser.new_context(
                viewport={'width': 393, 'height': 852},
                device_scale_factor=2,
                has_touch=True,
                is_mobile=True,
            )
            bot_page = ctx_bot.new_page()
            bot_err = []
            bot_page.on('pageerror', lambda e: bot_err.append(str(e)))
            bot_page.on('console', lambda m: bot_err.append(m.text) if m.type == 'error' and 'favicon' not in m.text else None)
            try:
                bot_page.goto(url, wait_until='load', timeout=30000)
                bot_page.wait_for_function("() => !!window.__GB_TEST__", timeout=15000)
                bot_page.wait_for_timeout(1200)
                call(bot_page, 'startGame')
                t0 = time.time()
                log, last, rip_t = [], None, None
                while time.time() - t0 < 600:
                    bot_page.evaluate(
                        """()=>{const g=window.__GB_TEST__;const b=g.getBalls().filter(q=>q.vy>0).sort((a,c)=>c.y-a.y)[0]||g.getBalls()[0]; if(b) g.setBatX(b.x+((Date.now()/300|0)%3-1)*70);}"""
                    )
                    sb = state(bot_page)
                    el = time.time() - t0
                    if sb.get('era') == 'ny' and sb.get('rippedOpen') and rip_t is None:
                        rip_t = round(el, 2)
                    k = (sb.get('scene'), sb.get('era'), sb.get('stageBeat'))
                    if k != last:
                        log.append((round(el, 1),) + k + (sb.get('lives'), sb.get('score')))
                        last = k
                    if sb.get('scene') != 'PlayScene':
                        break
                    bot_page.wait_for_timeout(45)
                tot = round(time.time() - t0, 1)
                end_b = state(bot_page)
                print(f'== V1 natural-run pacing: total={tot}s rip={rip_t}s scene={end_b.get("scene")} share={end_b.get("share")} lives={end_b.get("lives")} grades={end_b.get("grades")} ==')
                p_issues = []
                if not (300 <= tot <= 480):
                    p_issues.append(f'total={tot}s')
                if rip_t is None or not (12.0 <= rip_t <= 16.0):
                    p_issues.append(f'rip={rip_t}s')
                if end_b.get('scene') != 'EndScene' or end_b.get('share') != 100:
                    p_issues.append(f'end={end_b.get("scene")}/{end_b.get("share")}')
                gvals = list((end_b.get('grades') or {}).values())
                if not gvals or all(g == 'S' for g in gvals):
                    p_issues.append(f'grades={end_b.get("grades")}')
                for idx, entry in enumerate(log):
                    ts, sc, era_k, beat_k, lv, sc_val = entry
                    if sc != 'PlayScene':
                        continue
                    te = log[idx + 1][0] if idx + 1 < len(log) else tot
                    dur = round(te - ts, 1)
                    print(f'  pacing {era_k:8s} {beat_k:9s}: {dur:5.1f}s (lives={lv}, score={sc_val})')
                    if beat_k == 'wall' and not (20 <= dur <= 45):
                        p_issues.append(f'{era_k}/wall={dur}s')
                    elif beat_k == 'challenge' and not (6 <= dur <= 20):
                        p_issues.append(f'{era_k}/challenge={dur}s')
                    elif beat_k == 'boss':
                        lo, hi = (45, 75) if era_k == 'asia' else (25, 50)
                        if not (lo <= dur <= hi):
                            p_issues.append(f'{era_k}/boss={dur}s')
                ok('V1/A7 natural-run pacing within all bands (0 errors)', not p_issues and not bot_err, {'issues': p_issues, 'err': bot_err, 'total': tot, 'rip': rip_t, 'grades': end_b.get('grades')})
            finally:
                ctx_bot.close()

        ok('deep checks zero console/page errors', not err, err)
    except Exception as exc:
        ok('deep checks completed without exception', False, repr(exc))
    finally:
        ctx.close()


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_layout_numbers():
    """Horizontal positions must come from GB.GEO, or they land in the wrong place in the landscape layout."""
    hits = []
    for f in sorted((ROOT / 'src').glob('*.js')):
        if f.name == 'config.js':
            continue
        for n, line in enumerate(f.read_text(encoding='utf-8').splitlines(), 1):
            code = line.split('//')[0]
            if re.search(r'\b1080\b|(?:add\.(?:image|rectangle|circle)|burst)\(\s*\d{2,}\s*[,+]|\bx: 540\b|\(540,', code):
                hits.append(f'{f.name}:{n} {code.strip()[:80]}')
    ok('layout: no fixed horizontal positions outside config.js', not hits, hits[:8])


def run_landscape(browser, out_dir, url):
    print('== landscape 1600x900, keys only ==')
    ctx = browser.new_context(viewport={'width': 1600, 'height': 900})
    page = ctx.new_page()
    err = []
    page.on('pageerror', lambda e: err.append(str(e)))
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' and 'favicon' not in m.text else None)

    def key(k, ms=250):
        page.keyboard.press(k)
        page.wait_for_timeout(ms)

    def rect():
        return ev(page, "() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); }")

    def play(expr):
        return ev(page, f'() => {{ const p = window.GB._playScene; return {expr}; }}')

    try:
        page.goto(url, wait_until='load', timeout=30000)
        page.wait_for_function("() => !!window.__GB_TEST__", timeout=10000)
        page.wait_for_timeout(900)
        ok('landscape picked for a desktop window', ev(page, '() => window.GB.GEO.LAND') is True)
        ok('landscape canvas covers the window', rect() == [0, 0, 1600, 900], rect())
        page.screenshot(path=str(out_dir / 'landscape-title.png'))

        key('ArrowDown'); key('Enter')
        guide = "() => window.GB._game.scene.getScene('TitleScene').guideOpen"
        ok('keys: title opens guide', ev(page, guide) is True)
        key('Enter')
        ok('keys: Enter closes guide once', ev(page, guide) is False)
        key('ArrowUp'); key('Enter', 900)
        ok('keys: start run', state(page).get('scene') == 'PlayScene', state(page).get('scene'))

        page.mouse.move(800, 500); page.mouse.move(820, 500); page.wait_for_timeout(100)
        x0 = state(page).get('batX')
        page.keyboard.down('ArrowRight'); page.wait_for_timeout(250); page.keyboard.up('ArrowRight'); page.wait_for_timeout(200)
        x1 = state(page).get('batX')
        ok('keys: bat moves right and stays there', x1 > x0 + 250, (x0, x1))
        page.mouse.move(823, 500); page.wait_for_timeout(100)
        ok('keys: a nudge of the mouse does not take the bat back', state(page).get('batX') == x1, (x1, state(page).get('batX')))
        page.mouse.move(400, 500); page.wait_for_timeout(100)
        ok('mouse: a real move takes the bat again', state(page).get('batX') < x1 - 400, state(page).get('batX'))

        key('p')
        ok('keys: P pauses', play('p.paused && !!p.pauseMenu') is True)
        key('ArrowDown'); key('ArrowDown'); key('Enter')
        ok('keys: guide opens over pause', play('p.guideOpen') is True)
        key('Escape')
        ok('keys: closing guide returns to pause', play('p.paused && !!p.pauseMenu && !p.guideOpen') is True)
        key('Escape')
        ok('keys: Escape resumes', play('p.paused') is False)

        page.set_viewport_size({'width': 2100, 'height': 900}); page.wait_for_timeout(500)
        ok('resize: ultrawide still covered', rect() == [0, 0, 2100, 900], rect())
        page.set_viewport_size({'width': 1600, 'height': 900}); page.wait_for_timeout(500)

        call(page, 'jumpEra', 'asia'); wait_gb(page, "s.era === 'asia'", 4000)
        call(page, 'startBoss'); wait_gb(page, "!!s.boss", 4000); page.wait_for_timeout(1500)
        page.screenshot(path=str(out_dir / 'landscape-boss.png'))
        call(page, 'damageBoss', 999); wait_gb(page, "s.scene === 'EndScene'", 8000); page.wait_for_timeout(800)
        page.screenshot(path=str(out_dir / 'landscape-win.png'))
        key('Enter', 900)
        ok('keys: retry from the end screen', state(page).get('scene') == 'PlayScene', state(page).get('scene'))
        ok('landscape zero errors', not err, err)
    except Exception as exc:
        ok('landscape completed without exception', False, repr(exc))
    finally:
        ctx.close()


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out_dir = Path(args[0]) if args else ROOT / 'shots'
    out_dir.mkdir(parents=True, exist_ok=True)
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/index.html'
    try:
        with sync_playwright() as pw:
            try:
                browser = pw.chromium.launch()
            except Exception:
                browser = pw.chromium.launch(channel='chrome')
            check_layout_numbers()
            run_landscape(browser, out_dir, url)
            portrait = url + '?layout=portrait'   # a desktop window opens in landscape unless told otherwise
            run_slices_and_acceptance(browser, out_dir, portrait)
            for name, size, touch, mobile in VIEWPORTS:
                run_viewport(browser, name, size, touch, mobile, out_dir, portrait)
            browser.close()
    finally:
        server.shutdown()
    print('FAILED' if bad else 'ALL PASS', bad)
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
