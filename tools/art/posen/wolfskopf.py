"""Rotkappe als Wolf im Hieb, solange es dafür keine eigene Zeichnung gibt: setzt den Wolfskopf aus ihrer Zeichnung m1 (Blatt moment) unverändert auf ihren Ausfallschritt m2. Nichts nachgezeichnet.
python3 wolfskopf.py <ordner mit rot_moment.jpg>     schreibt rot_wolfersatz.jpg daneben, danach boss.py rot <ordner> und tiefe.py rot <modell>.
Sobald rotkappe_wolf*.jpg vom Auftraggeber da ist, wird das Blatt unter "paare" in boss.json durch seine Zeichnungen ersetzt."""
import cv2, sys, numpy as np
b = cv2.imread(sys.argv[1] + '/rot_moment.jpg'); f = 1.36
# Umriss des Kopfs in m1, unten entlang der Zähne und um den Handschuh herum
P = np.array([[366, 262], [366, 205], [396, 100], [428, 92], [434, 48], [575, 48], [622, 140], [618, 200], [596, 200], [580, 190], [563, 196], [552, 184], [530, 180], [508, 186], [490, 200], [482, 184], [466, 164], [446, 168], [424, 186], [418, 215], [414, 250]]) * f
m = np.zeros(b.shape[:2], 'f'); cv2.fillPoly(m, [P.astype(int)], 1.); m = cv2.GaussianBlur(m, (0, 0), 1.3)
bg = np.median(b[:20].reshape(-1, 3), 0); a = np.clip((np.abs(cv2.GaussianBlur(b.astype('f'), (0, 0), .8) - bg).max(2) - 10) / 26, 0, 1); L = cv2.connectedComponents((a < .5).astype('u1'))[1]; a = np.where(L == L[0, 0], a, 1.) * m
dreh, (dx, dy) = 9, (966 * f, 62 * f); M = cv2.getRotationMatrix2D((520 * f, 200 * f), -dreh, 1.04); M[:, 2] += dx, dy
k = cv2.warpAffine(b.astype('f'), M, (b.shape[1], b.shape[0]), flags=cv2.INTER_CUBIC); ka = cv2.warpAffine(a.astype('f'), M, (b.shape[1], b.shape[0]))[..., None]
o = np.clip(b * (1 - ka) + k * ka, 0, 255).astype('u1'); cv2.imwrite(sys.argv[1] + '/rot_wolfersatz.jpg', o[:, 1290:], [cv2.IMWRITE_JPEG_QUALITY, 97])
