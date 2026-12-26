"""Zerlegt die Szene „nixe_auftritt“ der Person in Teich und Nixe, damit sie im Intro aus dem Wasser steigt. Gezeichnet wird nichts dazu, nur die Fläche hinter ihr gefüllt.
Aufruf: python3 tools/art/nixe/auftritt.py <nixe_auftritt.jpg> <isnet-anime.onnx> <isnet-general-use.onnx> assets   (Modelle: Releases von danielgatis/rembg)"""
import sys, cv2, numpy as np, onnxruntime as ort
bild, anime, foto, ziel = sys.argv[1:5]
B, HO = 2400, 1350; b = cv2.resize(cv2.imread(bild), (B, HO), interpolation=cv2.INTER_AREA); X0, Y0, X1, Y1 = 1220, 180, 1840, 1110; c = b[Y0:Y1, X0:X1]
def frei(im, netz, mitte):
    h, w = im.shape[:2]; q = max(h, w); s = np.zeros((q, q, 3), 'u1'); s[:h, :w] = im
    t = (cv2.resize(s, (1024, 1024), interpolation=cv2.INTER_AREA)[..., ::-1] / 255. - np.array(mitte)).astype('f')
    r = netz.run(None, {netz.get_inputs()[0].name: t.transpose(2, 0, 1)[None]})[0][0, 0]; r = (r - r.min()) / (r.max() - r.min()); return cv2.resize(r, (q, q))[:h, :w]
def st(a, e, x): q = np.clip((x - a) / (e - a), 0, 1); return q * q * (3 - 2 * q)
m = np.zeros(c.shape[:2], 'f')
for pfad, mitte in ((anime, (.485, .456, .406)), (foto, (.5, .5, .5))):
    netz = ort.InferenceSession(pfad, providers=['CPUExecutionProvider'])
    for ga in (1, .55): m = np.maximum(m, frei((np.clip((c / 255.) ** ga, 0, 1) * 255).astype('u1'), netz, mitte))
m = st(.16, .72, m)
# Unter dem Saum beginnt das Wasser: gerade so tief, wie das Kleid eintaucht
y, x = np.mgrid[Y0:Y1, X0:X1].astype('f'); saum = 1004 + 22 * np.sqrt(np.clip(1 - ((x - 1522) / 150) ** 2, 0, 1)); m *= 1 - st(-3, 5, y - saum)
M = np.zeros((HO, B), 'f'); M[Y0:Y1, X0:X1] = m
# Teich ohne sie: klein auffüllen, weich ansetzen, etwas Korn darüber. Der gemalte Schein um ihren Umriss geht mit weg.
loch = cv2.dilate((M > .03).astype('u1') * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))); loch[1012:] = np.minimum(loch[1012:], cv2.dilate((M > .03).astype('u1') * 255, np.ones((9, 9), 'u1'))[1012:])
cv2.fillPoly(loch, [np.array([(1545, 990), (1600, 990), (1600, 1100), (1545, 1100)], 'i4')], 255)  # Haken
# Zeile für Zeile von links nach rechts: Wasser und Nebel laufen waagerecht, so gehen Ringe und Ufer von selbst weiter
g = cv2.GaussianBlur(b, (0, 0), 1.5).astype('f'); weit = g.copy()
for r in range(HO):
    q = np.flatnonzero(loch[r])
    if len(q):
        l, e = q[0], q[-1]; u = np.linspace(0, 1, e - l + 1)[:, None]; u = u * u * (3 - 2 * u); weit[r, l:e + 1] = g[r, l - 34:l].mean(0) * (1 - u) + g[r, e + 1:e + 35].mean(0) * u
w = cv2.GaussianBlur(weit, (0, 0), 30); n = cv2.GaussianBlur(weit, (0, 0), sigmaX=14, sigmaY=1.6); t = st(640, 700, np.arange(HO, dtype='f'))[:, None, None]; g = w * (1 - t) + n * t
# Kleine Wellen aus dem freien Wasser links daneben
wr = b[700:, 900:1100].astype('f'); wr -= cv2.GaussianBlur(wr, (0, 0), 12); wr = np.hstack([wr, wr[:, ::-1]] * 3)[:, :760]; g[700:, 1130:1890] += wr * st(700, 780, np.arange(700, HO, dtype='f'))[:, None, None] * .8
g += np.random.default_rng(3).normal(0, 1.4, (HO, B, 1)); a = cv2.GaussianBlur(loch, (0, 0), 5)[..., None] / 255.; leer = np.clip(b * (1 - a) + g * a, 0, 255).astype('u1')
cv2.imwrite(f'{ziel}/p_intro_nixe_auftritt.webp', b, [cv2.IMWRITE_WEBP_QUALITY, 82]); cv2.imwrite(f'{ziel}/p_intro_nixe_teich.webp', leer[:, 1100:1960], [cv2.IMWRITE_WEBP_QUALITY, 82]); cv2.imwrite(f'{ziel}/p_intro_nixe_steigt.webp', np.dstack([c, (m * 255).astype('u1')]), [cv2.IMWRITE_WEBP_QUALITY, 86])
