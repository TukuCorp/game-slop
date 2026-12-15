"""The brief states the renderer's sizes, the page carries the new art, and nothing private or third-party is committed."""
import re, subprocess, sys
sys.path.insert(0, 'docs/pilot/art/tools/look2')
import core
brief = open('design/game-brief.md', encoding='utf-8').read(); page = open('docs/pilot/first-game-workflow.html', encoding='utf-8').read()
px = lambda v: v*4
for want in (f'{core.COLS} columns of {px(core.BW)}x{px(core.BH)} px', f'bat {px(core.BAT_W)}x{px(core.BAT_H)} at y {px(core.BAT_Y)}', f'ball {px(core.BALL)} px', f'drops {px(core.CAP_W)}x{px(core.CAP_H)}', f'from y {px(core.FY1)}'):
    assert want in brief, 'brief does not say: ' + want
for key in ('drop', 'brick', 'foe', 'row'): assert re.search(r'const PIC=\{.*"%s":' % key, page), 'page art missing: ' + key
assert not re.search(r'PIC\.(clean|fossil|era1|era4)\b', page), 'page still uses the old sheets'
files = [f for f in subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], capture_output=True, text=True, encoding='utf-8').stdout.split('\n') if f]
assert not [f for f in files if f.startswith('_refs/') or '__pycache__' in f], 'third-party screenshots or cache files would be committed'
new = [f for f in files if f.startswith(('research/', 'docs/pilot/', 'design/')) and f.endswith(('.md', '.html', '.py', '.txt'))]
bad = [f for f in new if re.search(r'photos\.(app\.goo\.gl|google\.com)|gemini\.google\.com/(app|share)/|\b[\w.]+@[\w-]+\.(com|org|net)\b', open(f, encoding='utf-8').read())]
assert not bad, 'private links or addresses in: ' + ', '.join(bad)
print('breakout look ok:', len(new), 'text files scanned')
