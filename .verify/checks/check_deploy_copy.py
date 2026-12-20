"""docs/gridbreaker/index.html (served by GitHub Pages) must be byte-identical to the tested build."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
a = open(os.path.join(ROOT, 'games', 'energy-pilot', 'index.html'), 'rb').read()
b = open(os.path.join(ROOT, 'docs', 'gridbreaker', 'index.html'), 'rb').read()
assert a == b, f'deploy copy differs: {len(a)} vs {len(b)} bytes'
print(f'DEPLOY_COPY_OK {len(a)} bytes')
