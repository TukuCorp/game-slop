"""Fast full runs of Gridbreaker with a human-like bat: late, limited in speed and a little off. Used to tune run length and demand.
usage: gridbreaker_sim.py [runs per layout] [aim error as a share of the bat]"""
import statistics, sys
from playwright.sync_api import sync_playwright
from gb_bot import CHROME, LAYOUTS, play_out, start

RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 4
ERR = float(sys.argv[2]) if len(sys.argv) > 2 else 0.22
PICK_SEC = 6   # reading three cards; the simulator picks at once

with sync_playwright() as pw:
    browser = pw.chromium.launch(**CHROME)
    for layout in LAYOUTS:
        totals, ratios = [], {}
        for seed in range(1, RUNS + 1):
            page, errors = start(browser, layout, seed, ERR)
            sim = play_out(page)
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
