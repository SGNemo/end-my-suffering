"""Zerlegt die Szene „einhorn_auftritt“ der Person in Birkenwald und Einhorn, damit es im Intro aus dem Nebel näher kommt. Gezeichnet wird nichts dazu, nur die Fläche hinter ihm gefüllt.
Aufruf: python3 tools/art/einhorn/auftritt.py <einhorn_auftritt_2.jpg> <isnet-anime.onnx> <isnet-general-use.onnx> assets   (Modelle: Releases von danielgatis/rembg)"""
import sys, cv2, numpy as np, onnxruntime as ort
bild, anime, foto, ziel = sys.argv[1:5]
B, HO = 2400, 1350; b = cv2.resize(cv2.imread(bild), (B, HO), interpolation=cv2.INTER_AREA); X0, Y0, X1, Y1 = 936, 72, 2088, 1296; c = b[Y0:Y1, X0:X1]
def frei(im, netz, mitte):
    h, w = im.shape[:2]; q = max(h, w); s = np.zeros((q, q, 3), 'u1'); s[:h, :w] = im
    t = (cv2.resize(s, (1024, 1024), interpolation=cv2.INTER_AREA)[..., ::-1] / 255. - np.array(mitte)).astype('f')
    r = netz.run(None, {netz.get_inputs()[0].name: t.transpose(2, 0, 1)[None]})[0][0, 0]; r = (r - r.min()) / (r.max() - r.min()); return cv2.resize(r, (q, q))[:h, :w]
def st(a, e, x): q = np.clip((x - a) / (e - a), 0, 1); return q * q * (3 - 2 * q)
# Das eine Modell sieht die dunklen Beine und Ohren besser, das andere die Speere
m = np.zeros(c.shape[:2], 'f')
for pfad, mitte in ((anime, (.485, .456, .406)), (foto, (.5, .5, .5))):
    netz = ort.InferenceSession(pfad, providers=['CPUExecutionProvider'])
    for ga in (1, .55): m = np.maximum(m, frei((np.clip((c / 255.) ** ga, 0, 1) * 255).astype('u1'), netz, mitte))
m = st(.16, .72, m)
# Rindenstück der Birke, das an der Hornspitze klebt
cv2.fillPoly(m, [np.array([(191, 134), (216, 153), (238, 170), (258, 186), (272, 193), (272, 130), (195, 120)], 'i4')], 0)
M = np.zeros((HO, B), 'f'); M[Y0:Y1, X0:X1] = m
# Wald ohne das Einhorn: klein auffüllen, weich ansetzen, etwas Korn darüber
k = .25; loch = cv2.dilate((M > .03).astype('u1') * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
kl = cv2.resize(b, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); lk = (cv2.resize(loch, (kl.shape[1], kl.shape[0])) > 0).astype('u1') * 255
voll = cv2.inpaint(kl, lk, 6, cv2.INPAINT_TELEA).astype('f')
# Schmale Stellen (Beine, Horn vor der Birke) bleiben scharf, nur die große Fläche hinter dem Körper wird Nebel
tief = cv2.GaussianBlur(st(10, 34, cv2.distanceTransform(lk, cv2.DIST_L2, 5)).astype('f'), (0, 0), 5)[..., None]
g = cv2.resize(cv2.GaussianBlur(voll * (1 - tief) + cv2.GaussianBlur(voll, (0, 0), 15) * tief, (0, 0), 2), (B, HO), interpolation=cv2.INTER_CUBIC).astype('f')
g += np.random.default_rng(3).normal(0, 1.4, (HO, B, 1)); a = cv2.GaussianBlur(loch, (0, 0), 5)[..., None] / 255.; leer = np.clip(b * (1 - a) + g * a, 0, 255).astype('u1')
cv2.imwrite(f'{ziel}/p_intro_einhorn_wald.webp', leer, [cv2.IMWRITE_WEBP_QUALITY, 80]); cv2.imwrite(f'{ziel}/p_intro_einhorn_kommt.webp', np.dstack([c, (m * 255).astype('u1')]), [cv2.IMWRITE_WEBP_QUALITY, 84]); print(leer.shape, c.shape)
