"""Stoffe für das 3D-Modell der Zahnfee aus Drehblatt und Nahaufnahme des Auftraggebers.  python3 zahnfee.py <zahnfee_drehblatt.jpg> <zahnfee_nah_neu.jpg> <assets-ordner>"""
import sys, cv2, numpy as np
from schnitt import *
b = cv2.imread(sys.argv[1]); nah = cv2.imread(sys.argv[2]); f = lambda x0, x1: cv2.resize(b[37:728, x0:x1], None, fx=1.6, fy=1.6, interpolation=cv2.INTER_CUBIC); v = f(0, 399); h = f(948, 1344); S = {}
# Rock: linke Bildhälfte (Stab davor) aus der rechten gespiegelt
K = [(505, 272, 388), (560, 250, 410), (650, 205, 455), (730, 164, 494), (765, 168, 492), (800, 153, 506), (900, 118, 542), (1000, 116, 544)]
S['rock'] = gerade(tausche(v, spiegel(v, 330), 0, 480, 262, 1106, 4), 505, 998, K, 480, [(116, 903), (150, 950), (203, 992), (206, 958), (250, 985), (330, 994), (410, 985), (454, 958), (457, 992), (510, 950), (544, 903)], 20)
K = [(505, 254, 370), (560, 234, 392), (650, 204, 420), (730, 152, 474), (765, 158, 466), (800, 145, 480), (900, 106, 524), (1004, 102, 526)]
S['rockh'] = gerade(tausche(h, spiegel(h, 312), 425, 480, 640, 780, 4), 505, 1004, K, 480, [(102, 906), (130, 938), (200, 982), (312, 1003), (430, 982), (500, 938), (526, 906)], 24)
p = v.copy(); S['mieder'] = gerade(p, 352, 548, [(352, 262, 392), (400, 268, 388), (450, 284, 374), (490, 279, 380), (548, 276, 384)], 200, [(270, 500), (330, 546), (388, 500)], 4)
S['miederh'] = gerade(h, 402, 520, [(402, 264, 360), (450, 267, 362), (490, 258, 370), (520, 253, 372)], 180, None, 4)
S['kragen'] = voll(v[286:314, 304:348])
# Flügel von hinten, Wurzel bei (290, 350)
g = np.abs(h.astype('f') - 129).max(2); fl = (g > 15).astype('u1'); T_ = [(300, 350), (290, 351), (235, 358), (160, 373), (90, 380), (0, 380)]
def fluegel(P, x0, y0, x1, y1): a = poly(h.shape[0], h.shape[1], P); m = cv2.morphologyEx(fl, cv2.MORPH_CLOSE, np.ones((5, 5), 'u1')); m = cv2.erode(m, np.ones((3, 3), 'u1')); return np.dstack([h, np.minimum(a, cv2.GaussianBlur(m.astype('f'), (0, 0), .8) * 255).astype('u1')])[y0:y1, x0:x1]
S['oben'] = fluegel([(0, 110), (90, 122), (148, 164), (190, 200), (244, 254), (299, 328), (299, 348)] + T_, 8, 126, 300, 376); S['unten'] = fluegel([(291, 351), (284, 362), (264, 414), (236, 462), (186, 519), (150, 540), (0, 540)] + T_[::-1], 60, 346, 300, 530)
# Gesicht: Nahaufnahme, geradegedreht, Augen bei (74, 100) und (166, 100)
k = 1.344; M = cv2.getAffineTransform(np.array([[207 * k, 342 * k], [290 * k, 304 * k], [312 * k, 440 * k]], 'f'), np.array([[74, 100], [166, 100], [122, 232]], 'f')); S['gesicht'] = voll(cv2.warpAffine(nah, M, (240, 260)))
packen('zahnfee', S, sys.argv[3])
