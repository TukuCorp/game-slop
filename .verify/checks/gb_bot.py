"""A human-like bat for the built game, shared by the run simulator and the balance check.

The careless bat is late, limited in speed and a little off. The aiming bat is just as fast, but sends the ball at the best target
and hits it on the move. The page's own loop is stopped and the game is stepped by hand, so results do not depend on frame rate."""
import os
from pathlib import Path

GAME = os.environ.get("GB_GAME") or (Path(__file__).resolve().parents[2] / "games" / "energy-pilot" / "index.html").as_uri()
LAYOUTS = {"landscape": (1600, 900), "portrait": (393, 852)}
CHROME = dict(channel="chrome", args=["--use-angle=d3d11", "--enable-gpu", "--mute-audio"])

SETUP = """([seed, err, aiming]) => {
  let s = seed; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const game = GB._game; game.loop.sleep();
  const p = GB._playScene, G = GB.GEO;
  const sim = window.sim = { t: 0, picks: 0, beats: [], lost: [], bat: p.batX, done: false, eras: {} };
  const lose = p.loseLife; p.loseLife = function (why) { const was = p.lives; p.lives = 9; const r = lose.apply(p, arguments); if (p.lives < 9) sim.lost.push([p.eraId, p.stageBeat, String(why || 'ball')]); p.lives = Math.max(3, was); return r; };
  const settle = p.settleDemand; p.settleDemand = function () { const r = settle.apply(p, arguments); sim.eras[p.eraId] = { ratio: +(p.banked / p.demand).toFixed(2), banked: p.banked, best: p.bestVolley }; return r; };
  let key = '', clock = 1000, chased = null, noise = 0, side = 1;
  // Where on the bat (-1 to 1) the ball has to land to fly at the target: the boss's weak spot, else a furnace, else the lowest brick
  const aimOff = (b) => {
    const h = p.bosses && p.bosses.isActive() ? p.bosses.getHitbox() : null; let tx = null, ty = 500;
    if (h) { tx = h.weakX || h.x; ty = h.weakY || h.y; }
    else { const al = p.world.bricks.filter(q => q.alive).sort((m, n) => (n.type === 'furnace') - (m.type === 'furnace') || n.y - m.y); if (al[0]) { tx = al[0].x; ty = al[0].y; } }
    return tx == null ? 0 : Math.max(-0.85, Math.min(0.85, Math.atan((tx - b.x) / (G.BAT_Y - ty)) / (Math.PI / 3)));
  };
  window.play = (sec) => {
    for (let i = 0; i < sec * 60 && !sim.done; i++) {
      if (!game.scene.isActive('PlayScene')) { sim.done = true; break; }
      if (p.cardPick) {
        if (p.pickReady()) { sim.picks++; if (p.cardPick.stage === 'swap') p.chooseSwap(Math.floor(Math.random() * 6) - 1); else { const own = p.cards.map(c => c.id), o = p.cardPick.offers, up = o.findIndex(c => own.includes(c.id)); p.chooseCard(up >= 0 ? up : Math.floor(Math.random() * o.length)); } }
      } else {
        const b = p.balls.filter(q => !q.dead && !q.beam && q.vy > 0 && q.y > 620).sort((a, c) => c.y - a.y)[0];
        if (b !== chased) { chased = b; noise = (Math.random() + Math.random() + Math.random() - 1.5) * 2 * err * p.batW; side = Math.random() < 0.5 ? -1 : 1; }
        if (b) {
          let want = b.x + noise;
          if (aiming) {   // sends the ball at the best brick or the open core, and hits it on the move
            want = b.x - aimOff(b) * p.batW / 2 + noise;
            const left = (G.BAT_Y - b.y) / b.vy;
            if (left > 0.08) want -= side * 110 * G.SX;
          }
          const step = 34 * G.SX, d = want - sim.bat; sim.bat += Math.max(-step, Math.min(step, d)); p.testSetBatX(sim.bat); sim.bat = p.batX;
        }
      }
      const k = p.eraId + ' ' + p.stageBeat; if (k !== key) { key = k; sim.beats.push([k, Math.round(sim.t)]); }
      p._lastWallMs = 0; clock += 1000 / 60; game.headlessStep(clock, 1000 / 60);
      if (!p.cardPick) sim.t += 1 / 60;
    }
    return sim;
  };
}"""


def start(browser, layout, seed, err, aiming=False, probe=None):
    """A page at the first wall with the bot in place. Returns (page, errors)."""
    w, h = LAYOUTS[layout]
    page = browser.new_page(viewport={"width": w, "height": h})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(f"{GAME}?layout={layout}")
    page.wait_for_function("() => window.__GB_TEST__ && GB._game && GB._game.scene.isActive('TitleScene')", timeout=240000)
    page.evaluate("() => __GB_TEST__.startGame()")
    page.wait_for_function("() => GB._playScene && GB._playScene.bat", timeout=60000)
    page.evaluate(SETUP, [seed, err, aiming])
    if probe:
        page.evaluate(probe)
    return page, errors


def play_out(page):
    """Plays to the end of the run, at most 30 minutes of game time."""
    for _ in range(60):
        sim = page.evaluate("() => play(30)")
        if sim["done"]:
            break
    return sim
