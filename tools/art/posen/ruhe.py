"""Kleine Berichtigungen an den Blättern „ruhe“ (zweite Ruhe, Drohen), bevor sie freigestellt werden. Nichts wird gezeichnet, nur weggenommen oder von derselben Figur geholt.
python3 ruhe.py <ordner mit <boss>_ruhe.jpg> <ziel>, danach je nach Boss kugelfrei.py, schwestern.py, menschenfresser.py und boss.py mit DAZU=ruhe."""
import cv2, glob, os, sys, numpy as np
Q, Z = sys.argv[1:3]
def flaeche(b, v): m = np.zeros(b.shape[:2], 'u1'); cv2.fillPoly(m, [np.int32(v)], 255, cv2.LINE_AA); return cv2.GaussianBlur(m, (0, 0), .8)[..., None] / 255.
def fuell(b, v, farbe): f = flaeche(b, v); return b * (1 - f) + np.float32(farbe) * f
for d in glob.glob(f'{Q}/*_ruhe.jpg'):
    n = os.path.basename(d)[:-9]; b = cv2.imread(d).astype('f'); grund = np.median(b[:20].reshape(-1, 3), 0)
    if n == 'nixe': b = fuell(b, [(1604, 375), (1612, 377), (1622, 390), (1640, 396), (1660, 422), (1700, 455), (1760, 490), (1812, 500), (1815, 514), (1822, 522), (1822, 530), (1760, 526), (1690, 506), (1630, 440), (1602, 400), (1598, 392), (1600, 383)], grund)  # Kettenende, das ins Leere lief
    if n == 'geist': b = fuell(b, [(2312, 628), (2345, 628), (2345, 655), (2312, 655)], grund)  # loses Glied hinter der Kette
    if n == 'maus': b = fuell(b, [(1853, 412), (1886, 413), (1890, 414), (1901, 437), (1898, 462), (1893, 472), (1878, 470), (1858, 446), (1849, 436), (1850, 420)], (32, 27, 27)); b = fuell(b, [(1854, 409), (1876, 390), (1887, 398), (1886, 414)], (32, 27, 27))  # achter Schädel, er hat sieben
    if n == 'teufel':  # Der Dreizack steht auch beim Drohen neben ihm: derselbe wie links im Blatt
        k = b[60:1425, 285:520]; m = cv2.GaussianBlur(cv2.dilate((np.abs(k - grund).max(2) > 30).astype('u1'), np.ones((5, 5), 'u1')).astype('f'), (0, 0), 1.2)[..., None]; m[330:560, 200:] = 0; z = b[60:1425, 1262:1497]; b[60:1425, 1262:1497] = z * (1 - m) + k * m
    cv2.imwrite(f'{Z}/{n}_ruhe.jpg', b.clip(0, 255).astype('u1'), [cv2.IMWRITE_JPEG_QUALITY, 98])
