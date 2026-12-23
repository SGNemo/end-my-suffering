"""Der Lahme Wolf im Kampf: schneidet Körper und Kopf aus der Seitenansicht des Auftraggebers (Maske liegt daneben) und rechnet das Netz mit Knochengewichten.
python3 bauen.py  schreibt assets/p_altwolf_koerper.webp, p_altwolf_kopf.webp, p_altwolf.webp und src/game/altwolf.json. Braucht numpy, scipy, opencv."""
import cv2, json, os, numpy as np
from scipy.sparse import lil_matrix
from scipy.sparse.csgraph import dijkstra
H = os.path.dirname(os.path.abspath(__file__)); R = H + '/../../../'
bild = cv2.imread(R + 'assets/p_intro_wolf_seite.webp')[560:1200].astype('f'); a = cv2.imread(H + '/maske.png', 0).astype('f') / 255
hh, w = a.shape; Y, X = np.mgrid[:hh, :w]
a = np.clip((a - .45) / .4, 0, 1)
# Reste vom Boden an den Pfoten weg
b, g, r = bild.transpose(2, 0, 1); a[(Y > 560) & (b - r > 38)] = 0; a[Y > 612] = 0; a[(Y > 575) & (((X < 137) | ((X > 206) & (X < 246)) | ((X > 343) & (X < 590)) | (X > 676)) & (Y > 592))] = 0; a[(X < 60) | ((X > 690) & (Y > 505))] = 0
for q in ((112, 347, 9), (170, 343, 12)): a[np.hypot(X - q[0], Y - q[1]) < q[2]] = 1
n, l, st, _ = cv2.connectedComponentsWithStats((a > .3).astype('u1')); a[l != 1 + np.argmax(st[1:, 4])] = 0
a = cv2.GaussianBlur(a, (0, 0), .7)
# Helle Ränder vom Hintergrund: nur oben bleibt Mondlicht am Fell, unten wird der Rand dunkel
innen = cv2.erode((a > .9).astype('u1'), np.ones((5, 5), 'u1')); dunkel = np.clip((Y - 250) / 120, 0, 1) * (1 - innen); hell = bild.max(2); k = dunkel * np.clip((hell - 60) / 60, 0, 1); bild = bild * (1 - k[..., None] * .85)
bild = bild * .97 + np.array([9, 6, 5])            # Schwarz etwas anheben, damit das Fell im Dunkeln lesbar bleibt
P = np.array([[55, 190], [128, 246], [152, 254], [218, 186], [240, 250], [250, 285], [266, 300], [258, 345], [246, 374], [215, 392], [196, 394], [172, 440], [110, 455], [100, 385], [66, 376], [66, 300], [78, 262]], 'i4')
kopf = np.zeros((hh, w), 'u1'); cv2.fillPoly(kopf, [P], 255); kopf = cv2.GaussianBlur(kopf, (0, 0), 1.6).astype('f') / 255
def ab(name, rgb, al, s=94): cv2.imwrite(R + 'assets/' + name, np.dstack([np.clip(rgb, 0, 255), al * 255]).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, s])
ab('p_altwolf_kopf.webp', bild[180:460, 50:280], (a * kopf)[180:460, 50:280])
# Körper: hinter dem Kopf geht der Hals schwarz weiter
hals = np.zeros((hh, w), 'u1'); cv2.fillPoly(hals, [np.array([[150, 262], [214, 214], [262, 214], [275, 380], [214, 392], [176, 356], [150, 310]], 'i4')], 255); hals = cv2.GaussianBlur(hals, (0, 0), 3).astype('f') / 255
fell = np.median(bild[250:320, 300:400].reshape(-1, 3), 0).astype('f') + 1 * np.random.default_rng(3).normal(size=(hh, w, 1)); maehne = np.zeros((hh, w), 'u1'); cv2.fillPoly(maehne, [np.array([[162, 262], [217, 197], [246, 187], [276, 186], [290, 250], [250, 300], [170, 300]], 'i4')], 255); maehne = cv2.GaussianBlur(maehne, (0, 0), 2.2).astype('f') / 255  # füllt die Lücke hinter dem Ohr, wenn er den Kopf senkt
rumpf_a = np.maximum(np.maximum(a * (1 - kopf), hals * (a > .5)), maehne); m = np.maximum(kopf * (a > .3), maehne * (a < .6))[..., None]; koerper = bild * (1 - m) + fell * m
ab('p_altwolf_koerper.webp', koerper, rumpf_a)
# ---- Netz: Knochen als Strecken, Gewicht nach dem Weg durch den Körper (nicht Luftlinie), damit Beine einander nicht mitziehen
J = dict(hinten=[(640, 210), (520, 215)], mitte=[(520, 215), (400, 210)], brust=[(400, 210), (290, 230)], hals=[(262, 225), (190, 290)],
  vn0=[(338, 335), (358, 432)], vn1=[(358, 432), (330, 545)], vn2=[(330, 545), (268, 602)], vf0=[(238, 350), (228, 440)], vf1=[(228, 440), (186, 552)], vf2=[(186, 552), (152, 604)],
  hn0=[(585, 300), (602, 412)], hn1=[(602, 412), (646, 446)], hn2=[(646, 446), (640, 556)], hn3=[(640, 556), (608, 602)], hf0=[(490, 300), (478, 412)], hf1=[(478, 412), (524, 450)], hf2=[(524, 450), (502, 556)], hf3=[(502, 556), (446, 584)],
  sw0=[(655, 235), (690, 335)], sw1=[(690, 335), (712, 425)], sw2=[(712, 425), (764, 500)])
S = 10; nx, ny = w // S + 1, hh // S + 1; feld = cv2.dilate((rumpf_a > .04).astype('u1'), np.ones((3, 3), 'u1')); drin = np.zeros((ny - 1, nx - 1), bool)
for j in range(ny - 1):
    for i in range(nx - 1): drin[j, i] = feld[j*S:j*S+S, i*S:i*S+S].any()
idx = -np.ones((ny, nx), int); V = []
for j in range(ny):
    for i in range(nx):
        if drin[max(0, j-1):j+1, max(0, i-1):i+1].any(): idx[j, i] = len(V); V.append((i * S, j * S))
T = [];  G = lil_matrix((len(V), len(V)))
for j in range(ny - 1):
    for i in range(nx - 1):
        if not drin[j, i]: continue
        p, q, u, v = idx[j, i], idx[j, i+1], idx[j+1, i], idx[j+1, i+1]; T += [int(k) for k in (p, q, u, q, v, u)]; voll = .3 + .7 * rumpf_a[j*S:j*S+S, i*S:i*S+S].mean()
        for e, f, d in ((p, q, 1), (p, u, 1), (q, v, 1), (u, v, 1), (p, v, 1.414), (q, u, 1.414)): G[e, f] = G[f, e] = d * S / voll ** 2
V = np.array(V, 'f'); namen = list(J); D = []
for k in namen:
    p, q = (np.array(x, 'f') for x in J[k]); s = np.unique([np.argmin(((V - (p + (q - p) * t)) ** 2).sum(1)) for t in np.linspace(.04, .96, 14)]); d = dijkstra(G.tocsr(), indices=s, min_only=True); D.append(np.where(np.isfinite(d), d, 3 * np.linalg.norm(V - (np.array(p) + q) / 2, axis=1)))
D = np.array(D).T; Wt = 1 / (D + 9) ** 3.4; Wt /= Wt.sum(1, keepdims=True)
for _ in range(3): # glätten, damit Übergänge an Schulter und Hüfte weich sind
    N = G.tocsr(); N.data = np.ones_like(N.data); Wt = .5 * Wt + .5 * (N @ Wt) / np.asarray(N.sum(1))
o = np.argsort(-Wt, 1)[:, :4]; wo = np.take_along_axis(Wt, o, 1); wo /= wo.sum(1, keepdims=True)
json.dump(dict(w=w, h=hh, knochen={k: [list(p) for p in v] for k, v in J.items()}, v=V.astype(int).ravel().tolist(), t=T, b=o.ravel().tolist(), g=np.round(wo * 255).astype(int).ravel().tolist()), open(R + 'src/game/altwolf.json', 'w'), separators=(',', ':'))
# Bild für Karte und Texte: Kopf und Schulter, Schwarz angehoben, helle Kante gegen den dunklen Grund
aus = np.dstack([bild, a * 255])[40:440, 20:420]; al = aus[..., 3] / 255; kante = np.clip(al - cv2.GaussianBlur(al, (0, 0), 5), 0, 1) * 2.4; rgb = aus[..., :3] * 1.05 + np.array([44, 33, 26]) + kante[..., None] * np.array([190, 165, 145])
ab('p_altwolf.webp', cv2.resize(rgb, (360, 360), interpolation=cv2.INTER_AREA), cv2.resize(al, (360, 360), interpolation=cv2.INTER_AREA), 88)
print(len(V), 'Punkte', os.path.getsize(R + 'src/game/altwolf.json'))
v = lambda n: (lambda i: (i[..., :3] * (i[..., 3:] / 255.) + np.array([70, 90, 60]) * (1 - i[..., 3:] / 255.)))(cv2.imread(R + 'assets/' + n, -1)); q = v('p_altwolf_koerper.webp'); q[:280, :230] = v('p_altwolf_kopf.webp'); cv2.imwrite('/tmp/altwolf.png', q)
