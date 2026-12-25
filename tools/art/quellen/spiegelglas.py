"""Glas im Spiegel der Königin: der Saal selbst, spiegelverkehrt, durch altes, blindes Glas. python3 spiegelglas.py <assets>"""
import sys, cv2, numpy as np
A = sys.argv[1]; L = lambda k: cv2.imread(f'{A}/platz_schloss_{k}.webp').astype(np.float32)[0:900, 610:1300] / 255
b = L('h') * .62 + L('f') * 1.5 + L('c') * np.array([.10, .07, .08]); b = b[:, ::-1]; r = np.random.default_rng(4); H, W = b.shape[:2]
def rausch(s): return cv2.resize(r.random((max(2, H // s), max(2, W // s)), dtype=np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
y, x = np.mgrid[0:H, 0:W].astype(np.float32); d = (rausch(160) - .5) * 26; b = cv2.remap(b, x + d, y + (rausch(190) - .5) * 20, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
b = cv2.GaussianBlur(b, (0, 0), 1.5) * .7 + cv2.GaussianBlur(b, (0, 0), 14) * .45
n = rausch(70) * .5 + rausch(22) * .3 + rausch(7) * .2; rand = np.minimum(np.minimum(x, W - x) / 210, np.minimum(y, H - y) / 200); blind = np.clip((n - .38 - rand * .75) * 3.4, 0, 1)[..., None]
b = b * (1 - blind * .85) + blind * np.array([.035, .045, .06]); staub = np.clip(rausch(90) * .7 + rausch(12) * .5 - .55, 0, 1)[..., None]; b += staub * np.array([.10, .085, .085]) * .8 + np.array([.030, .020, .022])
b *= (1 - .35 * (y / H) ** 2)[..., None]; b[..., 2] += .16 * np.clip(y / H - .6, 0, 1) ** 1.3
cv2.imwrite(f'{A}/p_spiegel_glas.webp', (np.clip(b, 0, 1) ** .9 * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84])
