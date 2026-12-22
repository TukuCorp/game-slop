"""Natural keyboard-only bot run of Gridbreaker (desktop landscape).

Usage:
  python -X utf8 .verify/checks/gridbreaker_keys.py OUT_DIR [WIDTH HEIGHT]

Defaults to 1600x900. Uses real key presses only (page.keyboard.down/up for
ArrowLeft, ArrowRight, Space, Enter, Escape, 1 for a card) and reads state through
window.__GB_TEST__ without calling any mutating game method.
"""
import functools
import http.server
import json
import os
import sys
import threading
import time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = sys.argv[1]
WIDTH = int(sys.argv[2]) if len(sys.argv) > 2 else 1600
HEIGHT = int(sys.argv[3]) if len(sys.argv) > 3 else 900
os.makedirs(OUT, exist_ok=True)


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(
    ('127.0.0.1', 0),
    functools.partial(H, directory=os.path.join(ROOT, 'games', 'energy-pilot')),
)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/index.html'
G = 'window.__GB_TEST__'
DEADZONE = 24
SURGE_COOLDOWN = 2.0
SURGE_SAFE_BALL_Y = 1380


def st(p):
    return p.evaluate(G + '.getState()')


def get_balls(p):
    return p.evaluate(G + '.getBalls()') or []


def tap_key(p, key, hold_ms=80):
    p.keyboard.down(key)
    p.wait_for_timeout(hold_ms)
    p.keyboard.up(key)


def is_pause_state(s):
    if not s:
        return False
    if s.get('scene') == 'PauseScene':
        return True
    return any(s.get(k) is True for k in ('paused', 'pauseOpen', 'menuOpen', 'pauseMenuOpen'))


def lowest_ball(balls):
    if not balls:
        return None
    falling = sorted((b for b in balls if b.get('vy', 0) > 0), key=lambda q: q.get('y', 0), reverse=True)
    if falling:
        return falling[0]
    return sorted(balls, key=lambda q: q.get('y', 0), reverse=True)[0]


def canvas_rect(p):
    return p.evaluate(
        """() => {
            const c = document.querySelector('canvas');
            if (!c) return null;
            const r = c.getBoundingClientRect();
            return { x: r.x, y: r.y, width: r.width, height: r.height };
        }"""
    )


def covers_window(rect, width, height, tol=2):
    if not rect:
        return False
    return (
        abs(rect['x']) <= tol
        and abs(rect['y']) <= tol
        and abs(rect['width'] - width) <= tol
        and abs(rect['height'] - height) <= tol
    )


res = {
    'viewport': [WIDTH, HEIGHT],
    'canvas_rect': None,
    'canvas_covers_window': False,
    'pause_check': {'opened': False, 'closed': False, 'reason': ''},
    'beat_shots': [],
    'bot': [],
    'bot_err': [],
    'state_end': {},
    'picks': 0,
    'pick_screens': 0,
    'not_taken': [],
}

with sync_playwright() as pw:
    try:
        b = pw.chromium.launch(
            args=['--use-angle=d3d11', '--enable-gpu', '--autoplay-policy=no-user-gesture-required']
        )
    except Exception:
        b = pw.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio'])

    ctx = b.new_context(
        viewport={'width': WIDTH, 'height': HEIGHT},
        device_scale_factor=1,
        has_touch=False,
        is_mobile=False,
    )
    p = ctx.new_page()
    errs = []
    p.on('pageerror', lambda e: errs.append(str(e)))
    p.on(
        'console',
        lambda m: errs.append(m.text) if m.type == 'error' and 'favicon' not in m.text else None,
    )

    held = [None]

    def set_held(key):
        if held[0] == key:
            return
        if held[0] is not None:
            p.keyboard.up(held[0])
            held[0] = None
        if key is not None:
            p.keyboard.down(key)
            held[0] = key

    try:
        p.goto(URL, timeout=120000)
        p.wait_for_function("() => window.__GB_TEST__ && GB._game && GB._game.scene.isActive('TitleScene')", timeout=240000)
        p.wait_for_timeout(1500)

        rect = canvas_rect(p)
        res['canvas_rect'] = rect
        res['canvas_covers_window'] = covers_window(rect, WIDTH, HEIGHT, tol=2)

        p.screenshot(path=os.path.join(OUT, 'k-title.png'))

        # Start from the title with Enter only
        tap_key(p, 'Enter', hold_ms=90)
        deadline = time.time() + 5.0
        while time.time() < deadline:
            if st(p).get('scene') == 'PlayScene':
                break
            p.wait_for_timeout(80)

        t0 = time.time()
        log = []
        last = None
        shots = 0
        last_surge = 0.0
        picks = 0
        hand = None   # cards held when the open pick screen appeared
        swapped = False

        # Let the serve ball start moving, then open and close the pause menu once with Escape
        p.wait_for_timeout(700)
        tap_key(p, 'Escape', hold_ms=90)
        p.wait_for_timeout(300)
        s_open = st(p)
        balls_a = get_balls(p)
        p.wait_for_timeout(350)
        balls_b = get_balls(p)
        p.screenshot(path=os.path.join(OUT, 'k-pause.png'))
        flag_open = is_pause_state(s_open)
        frozen_open = (
            bool(balls_a)
            and len(balls_a) == len(balls_b)
            and all(
                abs(a['x'] - c['x']) <= 1 and abs(a['y'] - c['y']) <= 1
                for a, c in zip(balls_a, balls_b)
            )
        )
        tap_key(p, 'Escape', hold_ms=90)
        p.wait_for_timeout(400)
        s_closed = st(p)
        res['pause_check'] = {
            'opened': bool(flag_open or frozen_open),
            'flag_open': flag_open,
            'frozen_open': frozen_open,
            'closed': (s_closed.get('scene') == 'PlayScene') and not is_pause_state(s_closed),
            'open_scene': s_open.get('scene'),
            'closed_scene': s_closed.get('scene'),
        }

        # Natural keyboard-only run: steer under the lowest falling ball, dodge nothing on purpose
        while time.time() - t0 < 1200:
            s = st(p)
            k = (s.get('scene'), s.get('era'), s.get('stageBeat'))
            if k != last:
                set_held(None)
                log.append(
                    (round(time.time() - t0),)
                    + k
                    + (s.get('lives'), s.get('score'), s.get('bestCombo'))
                )
                last = k
                p.wait_for_timeout(900)
                if k[0] == 'PlayScene':
                    shot_path = os.path.join(OUT, f'k-{shots:02d}-{k[1]}-{k[2]}.png')
                    p.screenshot(path=shot_path)
                    res['beat_shots'].append(os.path.basename(shot_path))
                    shots += 1
                else:
                    p.screenshot(path=os.path.join(OUT, 'k-end.png'))
            if s.get('scene') != 'PlayScene':
                break
            if not s.get('cardPick') and hand is not None:
                # the screen closed: unless a full hand declined the new card, the hand must have changed
                if not swapped and s.get('cards') == hand:
                    res['not_taken'].append(k)
                hand = None
            if s.get('cardPick'):
                if hand is None:
                    hand, swapped = s.get('cards') or [], False
                    res['pick_screens'] += 1
                swapped = swapped or s['cardPick']['stage'] == 'swap'
                set_held(None)
                picks += s['cardPick']['stage'] == 'pick'
                p.wait_for_timeout(450)
                tap_key(p, '1' if s['cardPick']['stage'] == 'pick' else 'Escape', hold_ms=60)
                p.wait_for_timeout(300)
                continue

            balls = get_balls(p)
            ball = lowest_ball(balls)
            bat_x = s.get('batX')
            if ball is not None and isinstance(bat_x, (int, float)):
                dx = ball['x'] - bat_x
                if dx < -DEADZONE:
                    set_held('ArrowLeft')
                elif dx > DEADZONE:
                    set_held('ArrowRight')
                else:
                    set_held(None)
            else:
                set_held(None)

            now = time.time()
            if (
                s.get('surge', 0) >= 3
                and now - last_surge >= SURGE_COOLDOWN
                and (ball is None or ball.get('y', 0) < SURGE_SAFE_BALL_Y)
            ):
                tap_key(p, 'Space', hold_ms=35)
                last_surge = now

            p.wait_for_timeout(30)
    finally:
        set_held(None)
        res['bot'] = log if 'log' in locals() else []
        res['bot_err'] = errs
        res['picks'] = picks
        try:
            res['state_end'] = st(p)
        except Exception as exc:
            res['state_end'] = {'error': str(exc)}
        ctx.close()
        b.close()
        srv.shutdown()

with open(os.path.join(OUT, 'res.json'), 'w', encoding='utf-8') as f:
    json.dump(res, f, indent=0, default=str)
print(json.dumps(res, default=str))

L = res['bot']
assert not res['bot_err'], res['bot_err']
assert res['canvas_covers_window'], res['canvas_rect']
assert res['pause_check']['opened'] and res['pause_check']['closed'], res['pause_check']
assert L, 'no beat transitions recorded'
end = L[-1]
beats = [(a[2], a[3], b[0] - a[0]) for a, b in zip(L, L[1:])]
# One run, so it may end in a blackout: what must hold is that keys alone play every beat reached and every card pick
assert end[1] == 'EndScene', end
assert len(beats) >= 6, beats
# a card screen follows every wall and boss that the run got past
due = sum(a[3] in ('wall', 'boss') and b[1] == 'PlayScene' for a, b in zip(L, L[1:]))
assert res['pick_screens'] == due and res['picks'] >= due, (res['pick_screens'], res['picks'], due)
assert not res['not_taken'], res['not_taken']
print(f"OK {'win' if res['state_end'].get('win') else 'blackout'} in {end[0]}s, {len(beats)} beats, {res['pick_screens']} card screens taken by key, {WIDTH}x{HEIGHT}")
