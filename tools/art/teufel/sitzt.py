"""Stellt den sitzenden Teufel aus dem Ganzkörperbild des Auftraggebers frei (Pose k0 für boss.py), nichts wird nachgezeichnet.
python3 sitzt.py <teufel_ganz.jpg> <isnet-anime.onnx> <isnet-general-use.onnx> <ziel ordner>     Modelle: https://github.com/danielgatis/rembg/releases/tag/v0.0.0"""
import sys
import cv2
import numpy as np
import onnxruntime as ort

bild, anime, sonst, ziel = sys.argv[1:5]
im = cv2.imread(bild); h, w = im.shape[:2]; hell = 255 * (im / 255.) ** .6


def maske(modell, mitte, st):
    s = ort.InferenceSession(modell); x = cv2.resize(hell[..., ::-1], (1024, 1024)) / 255; x = ((x - np.array(mitte)) / st).transpose(2, 0, 1)[None].astype('f')
    y = s.run(None, {s.get_inputs()[0].name: x})[0][0, 0]; return cv2.resize((y - y.min()) / (y.max() - y.min()), (w, h), interpolation=cv2.INTER_CUBIC)


a, b = maske(anime, (.485, .456, .406), 1), maske(sonst, (.5, .5, .5), 1)
# Das zweite Modell kennt die Stuhlbeine und den Schweif besser, oben gilt nur das erste
f = np.clip((np.arange(h) / h - .52) / .04, 0, 1)[:, None]; k = np.maximum(a, b * f); k = np.clip((k - .42) / .3, 0, 1)
k[2200:2370, 940:1042] = 0  # Rest vom Boden zwischen Mantel und Stuhlbein
# Der Stiefel vorn hat im zweiten Modell ein Loch, im ersten nicht; kleine Löcher schließen, das große zwischen Armlehne und Sitz bleibt zu
m = (k > .5).astype('u1'); n, L, S, _ = cv2.connectedComponentsWithStats(m); m = (L == 1 + S[1:, 4].argmax()); n, L, S, _ = cv2.connectedComponentsWithStats((~m).astype('u1')); zu = np.isin(L, [i for i in range(1, n) if S[i, 4] < 30000])
k = np.where(zu, 1, k) * cv2.GaussianBlur(cv2.dilate((m | zu).astype('f'), np.ones((3, 3))), (0, 0), .8)
cv2.imwrite(f'{ziel}/teufel_sitzt.png', np.dstack([im, k * 255]).clip(0, 255).astype('u1'))
