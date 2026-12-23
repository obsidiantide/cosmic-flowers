"""Surface textures of the promo: petal veins, wax grain, wrapping paper. Heights are drawn in numpy and stored as normal maps.

    python blender/textures.py       # writes src/home/tex/*.avif
"""
import os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../src/home/tex')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(3)


def noise(n, lo, hi, stretch=1.0):
    """Tileable noise with detail between lo and hi cycles per side; stretch > 1 draws it out along y."""
    fy, fx = np.fft.fftfreq(n)[:, None] * n * stretch, np.fft.rfftfreq(n)[None] * n
    f = np.hypot(fx, fy)
    amp = np.exp(-(f / hi) ** 2) * (1 - np.exp(-(f / lo) ** 4)) / np.maximum(f, 1)
    z = np.fft.irfft2(np.fft.rfft2(rng.standard_normal((n, n))) * amp, (n, n))
    return (z / z.std()).astype(np.float32)


def save_normal(name, h, depth):
    """h: height, depth: how many pixels tall one unit is. glTF convention, y up."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * depth
    dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) / 2 * depth
    k = 1 / np.sqrt(dx * dx + dy * dy + 1)
    save(name, np.stack([-dx * k, -dy * k, k], -1) * .5 + .5)


def save(name, a):
    path = os.path.join(OUT, name + '.avif')
    dither = rng.random(a.shape, dtype=np.float32) if a.ndim == 2 else .5
    a = (np.clip(a, 0, 1) * 255 + dither).clip(0, 255).astype(np.uint8)
    Image.fromarray(a).save(path, quality=93, subsampling='4:4:4', speed=5)  # full colour resolution: these are directions, not a photo
    b = np.asarray(Image.open(path).convert('RGB' if a.ndim == 3 else 'L'), np.float32)
    print(name, os.path.getsize(path) // 1024, 'KB, off by', round(float(np.abs(b - a).mean()), 2), 'of 255 on average')


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- petal: x across, bottom row is the base
n = 2048
y, x = np.mgrid[0:n, 0:n].astype(np.float32) / n
x, v = x * 2 - 1, 1 - y
bend = noise(n, 1, 5) * .018 + noise(n, 4, 14) * .006
fan = np.arctan2(x * (.55 + .45 * v), v * 1.15 + .16) + bend * smooth(.02, .5, v)  # veins leave the base like a fan
veins = np.zeros((n, n), np.float32)
for count, start, width, k in ((13, -.1, .10, 1), (26, .22, .11, .7), (52, .48, .13, .5), (104, .70, .17, .32)):  # and fork on the way up
    c = fan / 1.35 * count
    d = np.abs(c - np.round(c)) / count * 26
    veins = np.maximum(veins, np.exp(-(d / (width * 26 / count + .055)) ** 2) * k * smooth(start, start + .22, v))
veins *= 1 - .75 * smooth(.80, 1, v)
cells = noise(n, 90, 420, 1.8)
pucker = noise(n, 3, 14, 3)
save_normal('petal', -veins * 1.0 + cells * .10 + pucker * .55, 1.9)
save('petal-tone', .93 - .13 * veins + .012 * cells + .022 * pucker)

# ---------------------------------------------------------------- wax: slow hand-made dents, fine grain, a few air bubbles
n = 1024
h = noise(n, 2, 7) * 2.4 + noise(n, 20, 70) * .12 + noise(n, 120, 400) * .035
yy, xx = np.mgrid[0:n, 0:n]
for _ in range(26):
    cx, cy, r = *rng.integers(20, n - 20, 2), rng.uniform(1.6, 4.2)
    h -= np.exp(-((xx - cx) ** 2 + (yy - cy) ** 2) / r ** 2).astype(np.float32) * r * .35
save_normal('wax', h, 1)

# ---------------------------------------------------------------- paper: crushed facets over a fibre weave
n = 2048
h = np.zeros((n, n), np.float32)
for count, k in ((26, 46), (90, 15)):
    p = rng.random((count, 2)) * n
    first = np.full((n, n), 1e9, np.float32)
    second = first.copy()
    for px, py in p:  # distance to the two nearest points: their difference is a field of flat facets
        dx = np.abs(np.arange(n, dtype=np.float32) - px)
        dy = np.abs(np.arange(n, dtype=np.float32) - py)
        d = np.sqrt(np.minimum(dx, n - dx)[None] ** 2 + np.minimum(dy, n - dy)[:, None] ** 2)
        second = np.minimum(second, np.maximum(first, d))
        first = np.minimum(first, d)
    h += k * np.sqrt((second - first) / n + .0004)
h += noise(n, 60, 500, 3) * .10 + noise(n, 60, 500, .33) * .10
save_normal('paper', h, 1)
