"""Fast full runs of Gridbreaker with a human-like bat: late, limited in speed and a little off. Used to tune run length and demand.
usage: gridbreaker_sim.py [runs per layout] [aim error as a share of the bat]"""
import statistics, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

GAME = (Path(__file__).resolve().parents[2] / "games" / "energy-pilot" / "index.html").as_uri()
RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 4
ERR = float(sys.argv[2]) if len(sys.argv) > 2 else 0.22
PICK_SEC = 6   # reading three cards; the simulator picks at once

SETUP = """([seed, err]) => {
  let s = seed; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const game = GB._game; game.loop.sleep();
  const p = GB._playScene, G = GB.GEO;
  const sim = window.sim = { t: 0, picks: 0, beats: [], lost: [], bat: p.batX, aim: 0, done: false, eras: {} };
  const lose = p.loseLife; p.loseLife = function (why) { const was = p.lives; p.lives = 9; const r = lose.apply(p, arguments); if (p.lives < 9) sim.lost.push([p.eraId, p.stageBeat, String(why || 'ball')]); p.lives = Math.max(3, was); return r; };
  const settle = p.settleDemand; p.settleDemand = function () { const r = settle.apply(p, arguments); sim.eras[p.eraId] = { ratio: +(p.banked / p.demand).toFixed(2), banked: p.banked, best: p.bestVolley }; return r; };
  let key = '', clock = 1000, chased = null;
  window.play = (sec) => {
    for (let i = 0; i < sec * 60 && !sim.done; i++) {
      if (!game.scene.isActive('PlayScene')) { sim.done = true; break; }
      if (p.cardPick) {
        if (p.pickReady()) { sim.picks++; if (p.cardPick.stage === 'swap') p.chooseSwap(Math.floor(Math.random() * 6) - 1); else { const own = p.cards.map(c => c.id), o = p.cardPick.offers, up = o.findIndex(c => own.includes(c.id)); p.chooseCard(up >= 0 ? up : Math.floor(Math.random() * o.length)); } }
      } else {
        const b = p.balls.filter(q => !q.dead && !q.beam && q.vy > 0 && q.y > 620).sort((a, c) => c.y - a.y)[0];
        if (b !== chased) { chased = b; sim.aim = (Math.random() + Math.random() + Math.random() - 1.5) * 2 * err * p.batW; }
        if (b) { const step = 34 * G.SX, d = b.x + sim.aim - sim.bat; sim.bat += Math.max(-step, Math.min(step, d)); p.testSetBatX(sim.bat); }
      }
      const k = p.eraId + ' ' + p.stageBeat; if (k !== key) { key = k; sim.beats.push([k, Math.round(sim.t)]); }
      p._lastWallMs = 0; clock += 1000 / 60; game.headlessStep(clock, 1000 / 60);
      if (!p.cardPick) sim.t += 1 / 60;
    }
    return sim;
  };
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--use-angle=d3d11", "--enable-gpu", "--mute-audio"])
    for layout, size in (("landscape", (1600, 900)), ("portrait", (393, 852))):
        totals, ratios = [], {}
        for seed in range(1, RUNS + 1):
            page = browser.new_page(viewport={"width": size[0], "height": size[1]})
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(f"{GAME}?layout={layout}")
            page.wait_for_function("() => window.__GB_TEST__ && GB._game && GB._game.scene.isActive('TitleScene')", timeout=240000)
            page.evaluate("() => __GB_TEST__.startGame()")
            page.wait_for_function("() => GB._playScene && GB._playScene.bat", timeout=60000)
            page.evaluate(SETUP, [seed, ERR])
            for _ in range(60):
                sim = page.evaluate("() => play(30)")
                if sim["done"]:
                    break
            total = sim["t"] + sim["picks"] * PICK_SEC
            totals.append(total)
            beats = sim["beats"]
            lengths = [f"{a[0].split()[0][:3]}-{a[0].split()[1][:2]} {b[1] - a[1]}" for a, b in zip(beats, beats[1:] + [["end", round(sim["t"])]])]
            for era, e in sim["eras"].items():
                ratios.setdefault(era, []).append(e["ratio"])
            print(f"{layout} seed {seed}: {total / 60:.1f} min, {'finished' if sim['done'] else 'NOT FINISHED'}, lives lost {len(sim['lost'])} {[' '.join(x) for x in sim['lost']]}", flush=True)
            print("   ", ", ".join(lengths))
            print("   ", {k: (v["ratio"], v["best"]) for k, v in sim["eras"].items()}, errors[:2], flush=True)
            page.close()
        print(f"== {layout}: median {statistics.median(totals) / 60:.1f} min; supplied / demand median", {k: statistics.median(v) for k, v in ratios.items()}, flush=True)
    browser.close()
