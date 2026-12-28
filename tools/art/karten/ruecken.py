"""Rückseite der Karten aus den vorhandenen Eisenteilen (assets/ui_*, rahmen_common): python3 tools/art/karten/ruecken.py assets
Geschwärzte Platte mit eingeritztem Muster, darauf Kette und Dornenreif, in der Mitte die Glut."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
A = sys.argv[1]; W, H = 880, 1220; rng = np.random.default_rng(7)
def rausch(k): return np.asarray(Image.fromarray((rng.random((H // k + 2, W // k + 2)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC), float) / 255
hoehe = sum(rausch(k) * g for k, g in ((160, .9), (60, .5), (22, .28), (8, .15), (3, .09)))
# eingeritztes Rautengitter und Strahlenkranz aus Ringen
r = Image.new('L', (W * 2, H * 2), 0); d = ImageDraw.Draw(r); cx, cy = W, H
for i in range(-40, 41):
    x = cx + i * 84; d.line([(x - H, 0), (x + H, 2 * H)], fill=120, width=4); d.line([(x + H, 0), (x - H, 2 * H)], fill=120, width=4)
d.ellipse([cx - 560, cy - 560, cx + 560, cy + 560], fill=0)
for q, b in ((548, 10), (520, 4), (430, 4)): d.ellipse([cx - q, cy - q, cx + q, cy + q], outline=210, width=b)
for i in range(48):
    a = i / 48 * 2 * np.pi; k = 505 if i % 2 else 480; d.line([(cx + np.cos(a) * 436, cy + np.sin(a) * 436), (cx + np.cos(a) * k, cy + np.sin(a) * k)], fill=200, width=5)
ritz = np.asarray(r.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7)), float) / 255
h = hoehe * 5 - ritz * 3.2; gy, gx = np.gradient(h); n = np.dstack([-gx, -gy, np.ones_like(h) * 1.1]); n /= np.linalg.norm(n, axis=2, keepdims=True)
l = np.array([-.5, -.62, .6]); l /= np.linalg.norm(l); licht = np.clip(n @ l, 0, 1); glanz = np.clip(n @ ((l + [0, 0, 1]) / np.linalg.norm(l + [0, 0, 1])), 0, 1) ** 26
yy, xx = np.mgrid[0:H, 0:W]; dist = np.hypot(xx - W / 2, yy - H / 2); rand = np.clip(1.25 - dist / 760, .22, 1)
bild = (np.array([.10, .10, .125]) * (.25 + 1.2 * licht[..., None]) + np.array([.42, .44, .52]) * glanz[..., None] * .5) * rand[..., None]
glut = np.exp(-(dist / 190) ** 2); bild += np.array([1, .34, .06]) * (glut * .34)[..., None] + np.array([1, .32, .05]) * (ritz * np.exp(-(dist / 330) ** 2) * .55)[..., None]
b = Image.fromarray((np.clip(bild, 0, 1) ** (1 / 1.25) * 255).astype('uint8')).convert('RGBA')
def lege(t, x, y): s = Image.new('RGBA', b.size); s.paste(t, (x - t.width // 2, y - t.height // 2), t); f = Image.new('RGBA', b.size, (0, 0, 0, 0)); f.putalpha(s.getchannel('A').filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * .85))); b.alpha_composite(f, (0, 8)); b.alpha_composite(s)
ui = lambda n: Image.open(f'{A}/{n}.webp').convert('RGBA'); g = ui('ui_glied').resize((288, 96), Image.LANCZOS)
for w in (0, 180): t = g.rotate(90, expand=True); [lege(t, W // 2, H // 2 + s * k) for s in (-1, 1) for k in (330, 500)]; break
[lege(g, W // 2 + s * 330, H // 2) for s in (-1, 1)]
# In der Mitte ein Siegel aus Glut: schwarze Kruste, darunter leuchtet es
sch = Image.new('RGBA', b.size); sd = ImageDraw.Draw(sch); sd.ellipse([W // 2 - 150, H // 2 - 150, W // 2 + 150, H // 2 + 150], fill=(9, 7, 9, 255)); b.alpha_composite(sch)
grat = lambda k: 1 - np.abs(2 * (rausch(k) * .7 + rausch(k // 2) * .3) - 1)
riss = np.clip(grat(58) ** 9 * 1.1 + grat(30) ** 14 * .5, 0, 1); in_ = np.clip((168 - dist) / 14, 0, 1); hitze = np.exp(-(dist / 105) ** 2); M = np.clip(riss * (.35 + 1.1 * hitze) + hitze ** 3 * .55, 0, 1.4) * in_
weich = np.asarray(Image.fromarray((np.clip(M, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(16)), float) / 255
feuer = M[..., None] * np.array([1.1, .30, .04]) + (np.clip(M - .45, 0, 1) ** 1.2)[..., None] * np.array([.5, .75, .4]) + weich[..., None] * np.array([.8, .2, .03])
q = np.asarray(b.convert('RGB'), float) / 255; b = Image.fromarray((np.clip(q + feuer * (1 - q * .4), 0, 1) * 255).astype('uint8')).convert('RGBA'); lege(ui('ui_fassung').resize((470, 470), Image.LANCZOS), W // 2, H // 2)
# Kontur wie auf den Vorderseiten, dann der Rahmen
k = 92; x0, y0, x1, y1 = 37, 32, W - 37, H - 32; ma = Image.new('L', (W * 2, H * 2)); ImageDraw.Draw(ma).polygon([(2 * a, 2 * c) for a, c in ((x0 + k, y0), (x1 - k, y0), (x1, y0 + k), (x1, y1 - k), (x1 - k, y1), (x0 + k, y1), (x0, y1 - k), (x0, y0 + k))], fill=255)
b.putalpha(ma.resize((W, H), Image.LANCZOS)); b.alpha_composite(ui('rahmen_common')); b.resize((660, 915), Image.LANCZOS).save(f'{A}/karte_ruecken.webp', quality=86, method=6)
