"""The two claimed targets of check_ball_matters.py, read from its printed lines: weapon share and challenges won, both layouts, all runs finished."""
import os, re, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__))
r = subprocess.run([sys.executable, '-u', '-X', 'utf8', os.path.join(here, 'check_ball_matters.py'), '3'], capture_output=True, text=True, encoding='utf-8', errors='replace')
out = r.stdout + r.stderr
print(out)
runs = re.findall(r'^(landscape|portrait) (careless|steady|aiming)\s+seed (\d): done (\w+),', out, re.M)
assert len(runs) == 18, f'{len(runs)} run lines, want 18'
assert all(x[3] == 'True' for x in runs), [x for x in runs if x[3] != 'True']
tail = [l for l in out.splitlines() if l.startswith('BALL_MATTERS')]
assert tail and not re.search(r'seed \d', tail[-1]), f'unfinished or erroring runs: {tail}'
for layout in ('landscape', 'portrait'):
    for name in ('challenges won by the aiming bat', 'weapon share of broken bricks'):
        assert re.search(rf'^PASS {layout} {name}: ', out, re.M), f'not met: {layout} {name}'
print('BALL_CLAIM_OK')
