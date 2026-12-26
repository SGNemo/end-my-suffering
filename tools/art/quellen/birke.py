"""Die Birken, in denen das Einhorn stecken bleibt: WERK=<arbeitsordner> python3 -I birke.py <platz-ordner> <ziel.webp> [proben]
   Drei Felder nebeneinander, je 200 x 620: der heile Baum (Fuß bei y 600), der Stamm oberhalb des Bruchs (Bruch unten bei y 600), der Stumpf (Fuß bei y 600, Bruchkante auf Höhe des Horns bei y 441). Maßstab wie im Kampf: 57.9 Bildpunkte je Höhe, Kamera 33 Grad von oben."""
import sys; sys.path.insert(0, sys.argv[1]); from licht4 import *; from bau import *; import math, random, numpy as np
from PIL import Image
ZIEL = sys.argv[2]; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 48
B, HO = 200, 620; s = neu(B * 2, HO * 2, SPP); s.render.film_transparent = True; s.camera.data.ortho_scale = HO / 69; R = random.Random(7)
rinde = birkenrinde('birke', (.80, .77, .74), .55); holz = glatt('holz', (.52, .36, .19), .75); zw = glatt('zweig', (.05, .036, .034), .6); lb = blattstoff('gelb', (.34, .215, .045), (.20, .115, .022), .55)
r, BR = .25, 2.75 # Halbmesser, Bruchhöhe
def neuL(): return set(bpy.context.scene.collection.objects)
alt = neuL()
def splitter(z, n, auf, r_=r):
    for _ in range(n):
        a = R.random() * 6.283; k = r_ * math.sqrt(R.random()) * .92; h = R.uniform(.08, .46) * (1.25 - .7 * k / r_) * auf; rohr([(k * math.cos(a), k * math.sin(a), z - .05 * auf), (k * math.cos(a) * 1.06 + R.gauss(0, .02), k * math.sin(a) * 1.06, z + h)], [.045, .004], holz, 1)
# Stamm: die Rinde beginnt auf Bruchhöhe, damit die Striche zum Stumpf passen
n = 40; H_ = 15.5; rohr([(.10 * math.sin(i * .16), 0, BR + (H_ - BR) * i / n) for i in range(n + 1)], [r * (1 - .45 * i / n) * (1 + .03 * math.sin(i * 2.1)) for i in range(n + 1)], rinde, 10); vor = neuL(); splitter(BR + .02, 46, -1); spl = neuL() - vor; L = []
for i in range(9):
    z = R.uniform(4.6, 9.5); a = R.choice((0, 3.14)) + R.gauss(0, .5); p = Vector((0, 0, z)); d = Vector((math.cos(a), math.sin(a) * .6, .8)); Z = [p]
    for j in range(6): d = (d + Vector((R.gauss(0, .1), 0, -.30))).normalized(); Z.append(Z[-1] + d * .27)
    rohr([tuple(v) for v in Z], [.030 * (1 - j / 7.5) for j in range(7)], zw, 2)
    for v in Z[2:]:
        for _ in range(2): L.append((tuple(v + Vector((R.gauss(0, .12), -.05, R.gauss(-.08, .12)))), (R.gauss(0, .6), -1, R.gauss(.2, .5))))
blaetter(L, lb, R, (.06, .12), False); stamm = neuL() - alt; alt = neuL()
rohr([(0, 0, -.35), (0, 0, .0), (0, 0, .22), (0, 0, .6), (0, 0, 1.2), (0, 0, BR)], [r * 1.75, r * 1.45, r * 1.22, r * 1.10, r * 1.03, r], rinde, 10); vor = neuL(); splitter(BR - .02, 60, 1); spl |= neuL() - vor
stumpf = neuL() - alt
alles = stamm | stumpf
for o, w, f, g in (((-9, -1.5, 9), 1500, (.90, .90, 1), 1.6), ((8, 4, 7), 700, (1, .84, .90), 1.2)): licht('AREA', o, f, w, g, (0, 0, 3), 'L')
himmel((.5, .55, .7), .10); e = math.radians(33); F = []
def bild(da, zmitte):
    for o in alles: o.hide_render = o not in da
    d = Vector((0, -math.cos(e), math.sin(e))); s.camera.location = Vector((0, 0, zmitte)) + d * 80; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'Standard'; s.render.filepath = ZIEL + '.png'; bpy.ops.render.render(write_still=True); F.append(Image.open(ZIEL + '.png').convert('RGBA').resize((B, HO), Image.LANCZOS))
je = math.cos(e) * 69 # Bildpunkte je Höhe
bild(alles - spl, 290 / je); bild(stamm, BR + 290 / je); bild(stumpf, 290 / je)
def fuss(f): # der Fuß steckt im Laub: unregelmäßig ausgeblendet und nach unten dunkler, wie die Bäume dahinter
    a = np.asarray(f).astype(float); g = np.random.default_rng(3); rand = 588 + np.convolve(g.normal(0, 9, B + 12), np.ones(7) / 7, 'same')[:B]; y = np.arange(HO)[:, None]
    a[..., 3] *= np.clip((rand[None] - y) / 5 + .5, 0, 1); a[..., :3] *= (.30 + .70 * np.clip((594 - y) / 130, 0, 1) ** .7)[..., None]; return Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGBA')
F[0] = fuss(F[0]); F[2] = fuss(F[2])
A = Image.new('RGBA', (B * 3, HO)); [A.paste(f, (i * B, 0)) for i, f in enumerate(F)]; A.save(ZIEL, quality=88, method=6); import os; os.remove(ZIEL + '.png')
