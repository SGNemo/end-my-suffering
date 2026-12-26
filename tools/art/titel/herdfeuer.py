"""Bild hinter dem Herdfeuer: python3 herdfeuer.py <bild 1344x768 aus tools/art/bildki> <assets>
Rückt das Bild so, dass der Kamin rechts neben der Auswahl steht, und trennt die Flamme ab, damit sie sich im Spiel bewegt (herdplatz.ts)."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
quelle, ziel = sys.argv[1:3]
W, H, X = 1920, 1080, 215
a = Image.open(quelle).convert('RGB')
b = np.asarray(a, np.float32) / 255
b[725:760, 1225:1344] = b[690:725, 1225:1344] * .8  # Kritzel des Modells unten rechts
# Flamme: hell und nicht rot, nur vor der Rückwand des Kamins
yy, xx = np.mgrid[0:768, 0:1344]
hell = np.clip((b[..., 1] - .66) / .16, 0, 1) * np.clip((b[..., 0] - .85) / .1, 0, 1)
box = np.clip((xx - 752) / 26, 0, 1) * np.clip((1040 - xx) / 22, 0, 1) * np.clip((yy - 262) / 12, 0, 1) * np.clip((566 - yy) / 26, 0, 1)
m = hell * box
teile, n = nd.label(m > .3)
gross = 1 + int(np.argmax(nd.sum(m > .3, teile, range(1, n + 1))))
m = nd.gaussian_filter(m * nd.binary_dilation(teile == gross, iterations=4), 1.0)
loch = nd.binary_dilation(m > .06, iterations=5)
idx = nd.distance_transform_edt(loch, return_distances=False, return_indices=True)
fuell = nd.gaussian_filter(b[idx[0], idx[1]], (9, 9, 0))
w = nd.gaussian_filter(loch.astype(np.float32), 3)[..., None]
grund = b * (1 - w) + fuell * w
def lage(z):
    k = Image.fromarray((np.clip(z, 0, 1) * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)
    c = Image.new(k.mode, (W, H)); c.paste(k, (X, 0)); return np.asarray(c, np.float32) / 255
g = lage(grund) * np.clip((np.arange(W) - X) / 420, 0, 1)[None, :, None]
Image.fromarray((g * 255).astype(np.uint8)).save(f'{ziel}/p_herdfeuer.webp', quality=80, method=6)
f = np.dstack([lage(b), lage(m)])
ys, xs = np.where(f[..., 3] > .02)
l, o, r, u = int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1
Image.fromarray((f[o:u, l:r] * 255).astype(np.uint8), 'RGBA').save(f'{ziel}/p_herdfeuer_f.webp', quality=84, method=6)
print('FLAMME', dict(x=l, y=o, b=r - l, h=u - o))
