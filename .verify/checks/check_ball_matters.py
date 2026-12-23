"""Does the ball, and where you send it, decide the game? Full bot runs in both layouts against four targets.

usage: check_ball_matters.py [runs per bat and layout] [landscape|portrait]   -> prints BALL_MATTERS_OK
  weapon share   bricks broken by weapons, not by the ball or a chain it set off
  empty returns  the ball comes back to the bat without having scored on a wall or a boss since it left
  aim pays       what the aiming bat supplies, against the careless bat; the steady bat is as exact but does not aim,
                 so aiming against steady (printed, no target) is the part that comes from where the ball is sent
  challenges     won by the aiming bat; winning one sets off the FRENZY
  quiet time     share of the run inside gaps of more than a second in which nothing scored and nothing was paid out
Set GB_GAME to the address of another build to measure that one."""
import statistics as st, sys
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
from gb_bot import CHROME, LAYOUTS, play_out, start

RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 3
WANTED = [sys.argv[2]] if len(sys.argv) > 2 else list(LAYOUTS)
BATS = {"careless": (0.22, False), "steady": (0.05, False), "aiming": (0.05, True)}   # aim error as a share of the bat, sends the ball somewhere
MAX_WEAPON, MAX_EMPTY, MIN_AIM, MAX_QUIET, MIN_WON = 0.40, 0.25, 1.6, 0.35, 0.40

PROBE = """() => {
  const p = GB._playScene, m = window.m = { ball: 0, weapon: 0, chained: 0, full: 0, empty: 0, ev: [], power: 0, active: 0, ticks: 0, bossBall: 0, bossWeapon: 0, drops: 0, won: 0, tried: 0 };
  const wrap = (o, k, f) => { const was = o[k]; o[k] = function () { return f.call(this, was, arguments); }; };
  wrap(p, 'onBrickBroken', function (was, a) { const o = a[1] || {}; if (o.ball) { m.ball++; if (o.link) m.chained++; } else m.weapon++; return was.apply(this, a); });
  wrap(p, 'charge', function (was, a) { m.ev.push(sim.t); return was.apply(this, a); });
  wrap(p, 'bankVolley', function (was, a) { const paid = was.apply(this, a); if (paid) m.ev.push(sim.t); return paid; });
  const scoredBy = (was, self, a, ball) => { const mw = p.volley.mw, r = was.apply(self, a); if (ball && p.volley.mw > mw) ball._scored = true; return r; };
  wrap(p.world, 'hitBrick', function (was, a) { return scoredBy(was, this, a, a[2] && a[2].ball); });
  wrap(p, 'onBossHitScore', function (was, a) { const o = a[2] || {}; if (o.ball) m.bossBall += a[0]; else m.bossWeapon += a[0]; return scoredBy(was, this, a, o.ball); });
  wrap(p.weapons, 'update', function (was, a) { m.ticks++; if (p.weapons.getActiveIds().length) m.active++; return was.apply(this, a); });
  wrap(p, 'onChallengeComplete', function (was, a) { m.tried++; if (a[1]) m.won++; return was.apply(this, a); });
  wrap(p.world, 'applyDrop', function (was, a) { m.drops++; return was.apply(this, a); });
  wrap(p, 'updateBalls', function (was, a) {   // a landing sets batCd; look at every ball before and after
    const before = new Map(p.balls.map(b => [b, b.batCd])), r = was.apply(this, a);
    p.balls.forEach(b => { if (b.dead || b.beam || !(b.batCd > (before.get(b) || 0))) return;
      if (p.stageBeat !== 'challenge') { if (b._scored) m.full++; else m.empty++; if (b.power > 0) m.power++; } b._scored = false; });
    return r; });
}"""


def one(job):
    layout, bat, seed = job
    with sync_playwright() as pw:
        browser = pw.chromium.launch(**CHROME)
        page, errors = start(browser, layout, seed, *BATS[bat], PROBE)
        sim = play_out(page)
        m = page.evaluate("() => m")
        browser.close()
    ev = sorted(m["ev"])
    gaps = [b - a for a, b in zip(ev, ev[1:])]
    returns = m["full"] + m["empty"]
    return dict(layout=layout, bat=bat, seed=seed, done=sim["done"], errors=errors, minutes=round((sim["t"] + sim["picks"] * 6) / 60, 1), lost=len(sim["lost"]),
                weapon=m["weapon"] / max(1, m["weapon"] + m["ball"]), chained=m["chained"] / max(1, m["ball"]), empty=m["empty"] / max(1, returns), power=m["power"] / max(1, returns),
                quiet=sum(g for g in gaps if g > 1) / max(1, sim["t"]), gap=max(gaps, default=0), drops=m["drops"], won=m["won"] / max(1, m["tried"]), active=m["active"] / max(1, m["ticks"]),
                boss_weapon=m["bossWeapon"] / max(1, m["bossWeapon"] + m["bossBall"]), supply=st.median(e["ratio"] for e in sim["eras"].values()) if sim["eras"] else 0)


def main():
    bad = []
    jobs = [(layout, bat, seed) for layout in WANTED for bat in BATS for seed in range(1, RUNS + 1)]
    with ThreadPoolExecutor(4) as pool:
        runs = list(pool.map(one, jobs))
    for layout in WANTED:
        mine = [r for r in runs if r["layout"] == layout]
        for r in mine:
            print(layout, r["bat"].ljust(8), f"seed {r['seed']}:", ", ".join(f"{k} {v:.2f}" if isinstance(v, float) else f"{k} {v}" for k, v in r.items() if k not in ("layout", "bat", "seed", "errors")), flush=True)
            if not r["done"] or r["errors"]:
                bad.append(f"{layout} seed {r['seed']} {'did not finish' if not r['done'] else r['errors'][:2]}")
        mid = lambda key, rows=[r for r in mine if r["bat"] != "steady"]: st.median(r[key] for r in rows)
        supply = {bat: max(0.01, mid("supply", [r for r in mine if r["bat"] == bat])) for bat in BATS}
        aim = supply["aiming"] / supply["careless"]
        print("INFO", layout, f"aiming bat against an equally exact bat that does not aim: {supply['aiming'] / supply['steady']:.2f}", flush=True)
        won = st.mean(r["won"] for r in mine if r["bat"] == "aiming")
        for name, value, ok, target in (("challenges won by the aiming bat", won, won >= MIN_WON, f"at least {MIN_WON}"),
                                        ("weapon share of broken bricks", mid("weapon"), mid("weapon") <= MAX_WEAPON, f"at most {MAX_WEAPON}"),
                                        ("returns that scored nothing", mid("empty"), mid("empty") <= MAX_EMPTY, f"at most {MAX_EMPTY}"),
                                        ("aiming bat against careless bat", aim, aim >= MIN_AIM, f"at least {MIN_AIM}"),
                                        ("quiet time", mid("quiet"), mid("quiet") <= MAX_QUIET, f"at most {MAX_QUIET}")):
            print("PASS" if ok else "FAIL", layout, f"{name}: {value:.2f}, target {target}", flush=True)
            if not ok:
                bad.append(f"{layout} {name}")
    print("BALL_MATTERS_OK" if not bad else f"BALL_MATTERS_FAILED {bad}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
