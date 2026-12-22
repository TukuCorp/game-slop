"""The generator's four-point mark is painted out of every title and backdrop, and nothing else in them changed.

Compares docs/pilot/art/local with the last commit that still had the mark. Usage: check_marks_gone.py
"""
import io
import os
import subprocess

import numpy as np
from PIL import Image
from scipy import ndimage as ni

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DIR = 'docs/pilot/art/local'
BEFORE = '9fcc248'
N, T = 130, 2.2
# centre of the mark from the lower right corner (y, x), and its scale; measured on the marked pictures
SPOTS = {'bg-asia-wide': [(179.7, 173.2, 1.02)], 'bg-asia': [(172.7, 181.2, 1.08)], 'bg-denmark-wide': [(181.2, 180.7, 1.04), (77.0, 77.5, 0.96)]}
DEFAULT = [(180.2, 180.2, 1.02)]


def star():
    a = np.asarray(Image.open(os.path.join(ROOT, DIR, 'boss-kraken.png')))[-220:, -220:, 3] / 255.0
    lab, _ = ni.label(a > 0.05)
    m = np.where(lab == lab[ni.maximum_position(a)], a, 0)
    ys, xs = np.nonzero(m > 0.1)
    return np.clip(m / 0.302, 0, 1), (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2


STAR, CY, CX = star()


def strength(im, cy, cx, s):
    """How much whiter the picture is just inside the star outline than just outside, 0 to 1; best of small shifts."""
    y, x = np.mgrid[0:N, 0:N].astype(float)
    m = ni.map_coordinates(STAR, [(y - N / 2) / s + CY, (x - N / 2) / s + CX], order=1, cval=0)
    edge = np.argwhere((m > 0.5) & ~ni.binary_erosion(m > 0.5)).astype(float)
    gy, gx = np.gradient(ni.gaussian_filter(m, 1.5))
    g = np.stack([ni.map_coordinates(z, edge.T, order=1) for z in (gy, gx)], 1)
    g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9
    planes = [ni.gaussian_filter(im[..., k].astype(float), 0.6) for k in range(3)]
    best = 0
    for dy in np.arange(-3, 3.1, 1):
        for dx in np.arange(-3, 3.1, 1):
            at = edge + [im.shape[0] - cy - N / 2 + dy, im.shape[1] - cx - N / 2 + dx]
            i, o = (sum(ni.map_coordinates(z, (at + k * g * T).T, order=1) for z in planes) for k in (1, -1))
            best = max(best, float(np.median((i - o) / (765 - o + 30))))
    return best


bad, n = [], 0
for f in sorted(os.listdir(os.path.join(ROOT, DIR))):
    if not (f.endswith('.png') and f.startswith(('bg-', 'title'))):
        continue
    now = np.asarray(Image.open(os.path.join(ROOT, DIR, f)).convert('RGB'))
    raw = subprocess.run(['git', 'show', f'{BEFORE}:{DIR}/{f}'], cwd=ROOT, capture_output=True, check=True).stdout
    old = np.asarray(Image.open(io.BytesIO(raw)).convert('RGB'))
    n += 1
    ys, xs = np.nonzero((now != old).any(2))
    outside = bool(len(ys)) and (ys.min() < now.shape[0] - 250 or xs.min() < now.shape[1] - 250)
    for spot in SPOTS.get(f[:-4], DEFAULT):
        was, left = strength(old, *spot), strength(now, *spot)
        ok = was > 0.15 and left < was * 0.4 and not outside
        print(f'{f}: mark {was:.2f} -> {left:.2f}, outside corner changed: {outside}{"" if ok else "  <-- FAIL"}')
        bad += [] if ok else [f]
assert n == 14, f'{n} pictures'
assert not bad, f'mark still there, or more than the corner changed: {bad}'
print('MARKS_GONE_OK')
