"""Geschmiedete Zeichen: macht aus den Umrissen in src/game/icons.ts kleine Reliefs aus Metall, Stein und Glut.
WERK=<arbeitsordner> python3 tools/art/ui/zeichen.py assets   schreibt assets/ui_zeichen.webp, die Reihenfolge steht in src/game/zeichenorte.json. Neues Zeichen: Form in icons.ts, dann neu bauen."""
import json, os, re, subprocess, sys
import numpy as np, cv2
from scipy.ndimage import distance_transform_edt as weit, gaussian_filter as weich
WURZEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'); W = os.environ['WERK']; N, FELD, SP = 4, 96, 10
# Was selbst leuchtet, behält seine Farbe, alles andere wird Metall, Stein oder Knochen
GLUEHT = {'feuer', 'glut', 'blitz', 'irr', 'kerze', 'krit', 'getroffen'}
P = dict(re.findall(r"^  (\w+): '(<.*?)',$", open(f'{WURZEL}/src/game/icons.ts').read(), re.M)); namen = list(P); G = FELD * N
html = '<body style="margin:0;background:transparent">' + ''.join(f'<svg viewBox="-3 -3 54 54" style="position:absolute;left:{i % SP * G}px;top:{i // SP * G}px;width:{G}px;height:{G}px">{P[n]}</svg>' for i, n in enumerate(namen)); Z = (len(namen) + SP - 1) // SP
open(W + '/z.html', 'w').write(html); open(W + '/z.mjs', 'w').write("import{createRequire}from'node:module';const{chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');const b=await chromium.launch(),p=await b.newPage({viewport:{width:%d,height:%d}});await p.goto('file://%s/z.html');await p.screenshot({path:'%s/z.png',omitBackground:true});await b.close();" % (SP * G, Z * G, W, W)); subprocess.run(['node', W + '/z.mjs'], check=True)
R = cv2.imread(W + '/z.png', -1).astype(np.float32) / 255; aus = np.zeros((Z * FELD, SP * FELD, 4), np.float32); rng = np.random.default_rng(3); korn = weich(rng.random((G, G)), 2.2); korn = (korn - korn.mean()) / korn.std(); fleck = weich(rng.random((G, G)), 22); fleck = (fleck - fleck.mean()) / fleck.std()
for i, n in enumerate(namen):
    y, x = i // SP * G, i % SP * G; t = R[y:y + G, x:x + G]; a = t[..., 3]; c = t[..., :3] ** 2.2; v = a > .5; lum = c @ np.array([.07, .72, .21], np.float32)
    # Höhe: gewölbte Kante, dazu jede Farbfläche für sich, damit innere Linien wie geschnitten wirken
    kante = np.abs(np.gradient(weich(lum, 1.2))[0]) + np.abs(np.gradient(weich(lum, 1.2))[1]); innen = weit(v & (kante < .02)); d = np.minimum(weit(v), 26.) / 26; e = np.minimum(innen, 12.) / 12
    h = weich(np.sqrt(np.clip(1 - (1 - d) ** 2, 0, 1)) * 26 + np.sqrt(np.clip(1 - (1 - e) ** 2, 0, 1)) * 9 + korn * .22, 1.6); gy, gx = np.gradient(h); nn = np.stack([-gx, -gy, np.full_like(h, .85)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
    li = lambda q: (nn @ (np.array(q, np.float32) / np.linalg.norm(q))); L = np.clip(li((-.55, -.70, .60)), 0, 1); H = np.array((-.55, -.70, .6)); H = H / np.linalg.norm(H) + (0, 0, 1); sp = np.clip(li(H), 0, 1) ** 34; kalt = np.clip(li((.8, .45, .35)), 0, 1) ** 2
    if n in GLUEHT: grau = lum[..., None]; f = grau + (c - grau) * 1.05; o = f * (.30 + .85 * L[..., None]) * (1 + .10 * fleck[..., None]) + sp[..., None] * np.array([.75, .9, 1.]) * .38 + f * f * .35
    else: grau = lum[..., None]; f = (grau + (c - grau) * (.95 if n in ('tropfen', 'herz', 'gift') else .62)) * .74; o = f * (.10 + 1.15 * L[..., None]) * np.clip(1 + .20 * fleck + .10 * korn, .4, 1.6)[..., None] + sp[..., None] * np.array([.70, .85, 1.]) * .60 + kalt[..., None] * np.array([.30, .20, .13]) * .10
    # dunkler Saum, der das Zeichen von jedem Grund abhebt
    saum = np.clip(1 - weit(~v) / 9, 0, 1) ** .8 * .92; A = np.maximum(a, weich(saum, 1.5)); o = o * a[..., None]; q = np.dstack([np.clip(o, 0, 1), A]); q = cv2.resize(q, (FELD, FELD), interpolation=cv2.INTER_AREA); aa = np.maximum(q[..., 3:], 1e-4); Y, X = i // SP * FELD, i % SP * FELD
    aus[Y:Y + FELD, X:X + FELD, :3] = np.clip(q[..., :3] / aa, 0, 1) ** (1 / 2.2); aus[Y:Y + FELD, X:X + FELD, 3] = q[..., 3]
cv2.imwrite(sys.argv[1] + '/ui_zeichen.webp', (aus * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84]); json.dump({'spalten': SP, 'zeilen': Z, 'namen': namen}, open(f'{WURZEL}/src/game/zeichenorte.json', 'w')); print(len(namen), os.path.getsize(sys.argv[1] + '/ui_zeichen.webp'))
