"""Zerlegt die Szene „frost_auftritt“ der Person in Dorf und Figur, damit er im Intro auf dich zukommt. Gezeichnet wird nichts dazu, nur die Fläche hinter ihm gefüllt.
Aufruf: python3 tools/art/frost/auftritt.py <frost_auftritt.jpg> <isnet.onnx> assets"""
import sys, cv2, numpy as np, onnxruntime as ort
bild, modell, ziel = sys.argv[1:4]
B, HO = 2200, 1238; b = cv2.resize(cv2.imread(bild), (B, HO), interpolation=cv2.INTER_AREA)
netz = ort.InferenceSession(modell, providers=['CPUExecutionProvider']); X0, Y0, X1, Y1 = 880, 40, 1800, 1238
def frei(im):
    h, w = im.shape[:2]; q = max(h, w); c = np.zeros((q, q, 3), 'u1'); y, x = (q - h) // 2, (q - w) // 2; c[y:y + h, x:x + w] = im
    t = cv2.resize(c, (1024, 1024), interpolation=cv2.INTER_AREA)[..., ::-1].astype('f') / 255 - np.array([.485, .456, .406], 'f')
    r = netz.run(None, {netz.get_inputs()[0].name: t.transpose(2, 0, 1)[None].astype('f')})[0][0, 0]; r = (r - r.min()) / (r.max() - r.min()); return cv2.resize(r, (q, q))[y:y + h, x:x + w]
def st(a, c, x): q = np.clip((x - a) / (c - a), 0, 1); return q * q * (3 - 2 * q)
c = b[Y0:Y1, X0:X1]; m = np.maximum(frei(c), frei(np.clip((c / 255.) ** .6 * 255, 0, 255).astype('u1')))
m[:620, 770:] = 0  # Dachkante rechts
m = st(.2, .7, m)
# Innenseite des Mantels, die das Modell für Nacht hält
f = np.zeros(m.shape, 'u1')
for p in ([(385, 430), (340, 560), (322, 700), (272, 850), (236, 952), (286, 955), (319, 1000), (341, 1006), (400, 992), (473, 966), (505, 950), (500, 800), (490, 640), (470, 520)], [(556, 640), (700, 640), (700, 990), (655, 952), (610, 948), (556, 962)]): cv2.fillPoly(f, [np.array(p, 'i4')], 255)
m = np.maximum(m, cv2.GaussianBlur(f, (0, 0), 1.2) / 255.)
M = np.zeros((HO, B), 'f'); M[Y0:Y1, X0:X1] = m
fig = np.dstack([c, (m * 255).astype('u1')])
# Dorf ohne ihn: klein auffüllen, weich ansetzen, Korn der Vorlage darüber
k = .25; loch = cv2.dilate((M > .03).astype('u1') * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
kl = cv2.resize(b, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); lk = (cv2.resize(loch, (kl.shape[1], kl.shape[0])) > 0).astype('u1') * 255
g = cv2.resize(cv2.GaussianBlur(cv2.inpaint(kl, lk, 6, cv2.INPAINT_TELEA), (0, 0), 1.2), (B, HO), interpolation=cv2.INTER_CUBIC).astype('f')
g += np.random.default_rng(3).normal(0, 1.4, (HO, B, 1)); a = cv2.GaussianBlur(loch, (0, 0), 5)[..., None] / 255.; leer = np.clip(b * (1 - a) + g * a, 0, 255).astype('u1')
cv2.imwrite(f'{ziel}/p_intro_frost_dorf.webp', leer, [cv2.IMWRITE_WEBP_QUALITY, 86]); cv2.imwrite(f'{ziel}/p_intro_frost_geht.webp', fig, [cv2.IMWRITE_WEBP_QUALITY, 90]); print(leer.shape, fig.shape)
