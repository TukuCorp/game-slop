"""Ball edge cases in the built game, stepped frame by frame without waiting in real time.

A ball must always climb or fall fast enough to come back, whatever it hits, in every era and both layouts.
The page's own loop is paused and PlayScene.update is called with a fixed frame time; nothing in the game is replaced
except the weapons, which are switched off so they cannot rescue the ball."""
import json, os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
URL = 'file:///' + os.path.join(ROOT, 'games', 'energy-pilot', 'index.html').replace(os.sep, '/')
MAX_SHALLOW = 0.2     # seconds a ball may travel flatter than SHALLOW
SHALLOW = 0.2         # |vy| as a share of speed
MAX_IDLE = 8.0        # seconds without the ball touching the bat or scoring

RUN = """async (c) => {
  const p = GB._playScene, g = GB.GEO, sp = GB.CONFIG.ballSpeed, ms = c.ms || 16.7, dt = Math.min(ms / 1000, ms > 26 ? 0.02 : 0.033);
  GB._game.loop.sleep();
  p.unlimitedLives = true; p.rippedOpen = true; p.weapons.resetAll(); p.weapons.activate = () => {};
  p.tearing = false; p.jumpEra(c.era); if (GB.Overlays) GB.Overlays.dismissPostcard(); p.postcardEra = null; p.paused = false; p.hitStopTimer = 0;
  const noPick = () => { p.pendingPick = null; if (p.cardPick) p.closePick(null); };   // a card pick pauses play, which is not a stuck ball
  noPick();
  if (c.boss) { p.startBossBeat(); }
  const step = () => { noPick(); p._lastWallMs = 0; p.eraTimer = Math.min(p.eraTimer, 5); p.hitStopTimer = 0; p.slowMoTimer = 0; p.paused = false; p.update(0, ms); };
  if (c.boss) for (let i = 0; i < 90; i++) { p.batX = g.CX; step(); }
  if (c.locked) p.world.bricks.forEach(b => { b.locked = true; });
  if (c.one) p.world.bricks.slice(1).forEach(b => { b.alive = false; if (b.sprite) b.sprite.setVisible(false); });
  p.pruneBallsTo(1); p.aimTimer = 0; p.combo = 0;
  const list = [p.balls[0]];
  if (c.balls) while (list.length < c.balls) { const b = p.addBall(g.CX, 1200, sp, 0, {}); if (!b) break; list.push(b); }
  const at = { CX: g.CX, L: g.FX0 + g.BALL / 2 + 1, R: g.FX1 - g.BALL / 2 - 1, TOP: g.FY0 + g.BALL / 2 + 1 };
  const boss = c.boss && p.bosses.getHitbox();
  list.forEach((b, i) => {
    b.x = c.x === 'boss' ? boss.x : c.x === 'batL' ? p.batX - p.batW / 2 - 4 : typeof c.x === 'string' ? at[c.x] : g.fx(c.x || 540);
    b.y = c.y === 'boss' ? boss.y : c.y === 'TOP' ? at.TOP : (c.y || 1250);
    if (c.balls) { b.x = g.FX0 + 60 + (g.FX1 - g.FX0 - 120) * i / c.balls; b.y = 900 + (i % 9) * 60; }
    b.vx = (c.balls && i % 2 ? -1 : 1) * c.vx * sp; b.vy = c.vy * sp; b.batCd = 0; b.portalCd = 0;
  });
  const n = Math.round((c.secs || 24) / dt), out = { shallow: 0, idle: 0, bad: '', x: [1e9, -1e9], inBoss: 0 };
  const tr = list.map(() => ({ sh: 0, idle: 0, cd: 0 }));
  const earned = () => p.score + p.volley.mw;   // the score itself only moves when the bat banks a volley
  let score = earned(), inside = 0;
  for (let f = 0; f < n; f++) {
    const live = list.filter(b => !b.dead);
    if (!live.length) break;
    if (!c.still) { const low = live.slice().sort((a, b) => b.y - a.y)[0]; p.batX = p.clampBatX(low.x + 0.25 * p.batW * Math.sin(f / 40)); }
    else p.batX = p.clampBatX(g.CX);
    step();
    const scored = earned() !== score; score = earned();
    list.forEach((b, i) => {
      if (b.dead) return;
      const t = tr[i], s = Math.hypot(b.vx, b.vy);
      if (!isFinite(b.x + b.y + b.vx + b.vy) || s < 100) out.bad = out.bad || 'velocity ' + [b.vx, b.vy];
      if (b.x < g.FX0 - 2 || b.x > g.FX1 + 2 || b.y < g.FY0 - 2) out.bad = out.bad || 'left the field ' + [b.x, b.y].map(Math.round);
      t.sh = Math.abs(b.vy) < SHALLOW * s ? t.sh + dt : 0; out.shallow = Math.max(out.shallow, t.sh);
      t.idle = (b.batCd > t.cd || scored) ? 0 : t.idle + dt; t.cd = b.batCd; out.idle = Math.max(out.idle, t.idle);
      out.x = [Math.min(out.x[0], b.x), Math.max(out.x[1], b.x)];
    });
    if (boss) {
      const h = p.bosses.getHitbox(), b = list[0];
      if (h && !b.dead && Math.abs(b.x - h.x) < h.w * 0.44 - 20 && Math.abs(b.y - h.y) < h.h * 0.42 - 20) { inside += dt; out.inBoss = Math.max(out.inBoss, inside); } else inside = 0;
      if (!h) break;
    }
  }
  out.x = out.x.map(Math.round); out.shallow = +out.shallow.toFixed(2); out.idle = +out.idle.toFixed(2); out.inBoss = +out.inBoss.toFixed(2);
  return out;
}""".replace('SHALLOW', str(SHALLOW))

ERAS = ['ny', 'niagara', 'denmark', 'europe', 'vietnam', 'asia']
CASES = [(f'flat in {e}', dict(era=e, vx=1, vy=0)) for e in ERAS] + [
    ('nearly flat, falling', dict(era='ny', vx=1, vy=0.01)),
    ('nearly flat, climbing', dict(era='ny', vx=-1, vy=-0.01)),
    ('square into the left wall', dict(era='ny', x='L', vx=-1, vy=0.003)),
    ('square into the right wall', dict(era='denmark', x='R', vx=1, vy=-0.003)),
    ('along the ceiling', dict(era='ny', y='TOP', vx=1, vy=0)),
    ('along the ceiling in the gust', dict(era='denmark', y='TOP', vx=1, vy=0)),
    ('straight up, bat still', dict(era='ny', x='CX', vx=0, vy=-1, one=True, still=True, secs=30, drift=True)),
    ('portal to portal', dict(era='europe', x=226, y=920, vx=1, vy=0)),
    ('between the turbines', dict(era='denmark', x=540, y=1020, vx=1, vy=0)),
    ('between a moving brick and the wall', dict(era='niagara', x='L', y=420, vx=-1, vy=0, locked=True)),
    ('locked wall from above', dict(era='asia', x=540, y='TOP', vx=0.9, vy=0.05)),
    ('inside a boss', dict(era='ny', boss=True, x='boss', y='boss', vx=1, vy=0, secs=12)),
    ('inside the last boss, straight down', dict(era='asia', boss=True, x='boss', y='boss', vx=0, vy=1, secs=12)),
    ('beside the bat', dict(era='ny', x='batL', y=1576, vx=1, vy=0.02)),
    ('30 balls', dict(era='europe', vx=1, vy=0, balls=30, secs=15)),
    ('slow frames', dict(era='denmark', vx=1, vy=0, ms=120)),
    ('stopped dead', dict(era='ny', vx=0, vy=0)),
]
assert len(CASES) == 23, len(CASES)
bad, errs = [], []
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio'])
    for layout, size in (('landscape', (1440, 900)), ('portrait', (393, 852))):
        page = b.new_page(viewport={'width': size[0], 'height': size[1]})
        page.on('pageerror', lambda e: errs.append(str(e)))
        page.goto(URL + '?layout=' + layout)
        page.wait_for_function("() => window.__GB_TEST__ && GB._game && GB._game.scene.isActive('TitleScene')", timeout=240000)
        page.evaluate('__GB_TEST__.startGame()')
        page.wait_for_function('() => GB._playScene && GB._playScene.world')
        page.wait_for_timeout(300)
        for name, case in CASES:
            r = page.evaluate(RUN, case)
            why = [r['bad']] if r['bad'] else []
            if r['shallow'] > MAX_SHALLOW: why.append(f"flat for {r['shallow']} s")
            if r['idle'] > MAX_IDLE: why.append(f"out of play for {r['idle']} s")
            if r['inBoss'] > 1.5: why.append(f"stuck in the boss for {r['inBoss']} s")
            if case.get('drift') and r['x'][1] - r['x'][0] < 40: why.append('never leaves the vertical line')
            print('FAIL' if why else 'PASS', layout, name, '; '.join(why) or json.dumps(r))
            if why: bad.append(f'{layout} {name}')
        page.close()
    b.close()
assert not errs, errs[:3]
assert not bad, f'{len(bad)} ball cases fail: {bad}'
print('BALL_EDGES_OK')
