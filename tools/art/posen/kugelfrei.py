"""Nimmt die gemalte goldene Kugel aus den Blättern des Froschkönigs, die Finger davor bleiben. Im Spiel liegt dort die echte Kugel, hinter der Figur.
python3 kugelfrei.py <ordner mit froschkoenig_*.jpg> <zielordner>, danach boss.py froschkoenig <zielordner>. `HAND` ist grob, wo Finger liegen dürfen, der Rest entscheidet die Farbe (Haut ist kaum gesättigt, Gold stark)."""
import cv2, sys, numpy as np
from scipy import ndimage as nd
# Blatt: (Mitte x, y, Radius, Umrisse der Hände)
K = {'kampf': [(308, 1230, 147, [[(140, 930), (420, 930), (400, 1150), (340, 1150), (300, 1080), (270, 1215), (160, 1215)]]), (1303, 363, 74, [])],
     'angriff': [(1164, 1178, 130, [[(1040, 940), (1290, 940), (1300, 1160), (1270, 1180), (1190, 1185), (1140, 1080), (1050, 1130)]]), (1697, 1198, 134, [[(1520, 1020), (1690, 1020), (1650, 1125), (1600, 1130), (1590, 1240), (1520, 1240)], [(1680, 1040), (1860, 1040), (1860, 1240), (1810, 1300), (1715, 1290), (1735, 1200), (1690, 1236), (1672, 1222), (1672, 1195), (1740, 1130)]])],
     'reaktion': [(237, 893, 74, []), (1828, 1085, 106, [[(1660, 1010), (1732, 1010), (1732, 1090), (1660, 1090)], [(1715, 1100), (1840, 1118), (1900, 1180), (1800, 1230), (1715, 1180)], [(1800, 1190), (1845, 1110), (1920, 1010), (1960, 1100), (1960, 1240)]])],
     'moment': [(749, 1236, 197, [[(540, 1000), (960, 1000), (960, 1192), (925, 1190), (840, 1175), (815, 1212), (700, 1218), (640, 1192), (500, 1192)]]), (1901, 175, 103, [[(1770, 105), (1823, 112), (1823, 165), (1809, 196), (1816, 235), (1852, 262), (1820, 300), (1770, 300)], [(1932, 145), (1952, 112), (1968, 102), (2020, 105), (2020, 300), (1985, 300), (1962, 250), (1966, 196)]])],
     'ruhe': [(378, 775, 95, [[(395, 670), (660, 690), (640, 830), (430, 850), (405, 760)]]), (1889, 235, 65, [[(1795, 170), (1900, 185), (1912, 300), (1892, 335), (1795, 335)]])]}
# Blatt „ablauf“: Beim Gehen trägt er sie vor dem Bauch. Dahinter ist Mantel, kein Grund: Umriss der Kugel ohne die Hand, gefüllt mit seinem Stoff.
VORM = {'ablauf': [(780, 640), (758, 616), (744, 580), (741, 545), (750, 515), (768, 490), (795, 472), (835, 464), (875, 472), (900, 488), (917, 506), (918, 536), (908, 541), (904, 562), (888, 582), (893, 589), (873, 586), (845, 581), (828, 585), (815, 586), (814, 596), (822, 604), (844, 605), (857, 612), (858, 622), (848, 636), (820, 643), (803, 641), (788, 637)]}
# letzte Striche ihrer Kontur zwischen den Fingern (Kästen) und Stoff, den die Kugel abschnitt (läuft jetzt in einer Spitze aus)
REST = {'moment': [(655, 1126, 704, 1206)], 'kampf': [(300, 1086, 350, 1106), (381, 1108, 410, 1132), (160, 1186, 180, 1220)], 'angriff': [(1782, 1246, 1830, 1302), (1562, 1228, 1578, 1244)]}
# Gold zwischen den Fingern und Bögen der Kontur, als Umrisse
GOLD = {'ruhe': [[(392, 682), (412, 688), (412, 694), (392, 690)], [(444, 706), (478, 713), (452, 721), (445, 717)], [(462, 735), (470, 735), (503, 743), (503, 747), (470, 750)], [(470, 771), (512, 770), (512, 777), (490, 789), (471, 804)], [(1838, 188), (1850, 174), (1872, 166), (1900, 166), (1900, 174), (1874, 175), (1856, 182), (1841, 195)], [(1850, 200), (1872, 182), (1886, 196), (1876, 216), (1860, 214), (1859, 205)], [(1879, 290), (1914, 283), (1914, 292), (1881, 297)]]}
SPITZE = {'kampf': [[(458, 1200), (420, 1238), (400, 1258), (436, 1254), (458, 1248)]]}
for n, L in {**K, 'ablauf': []}.items():
    b = cv2.imread(f'{sys.argv[1]}/froschkoenig_{n}.jpg')
    if b is None: continue
    bg = np.median(b[:20].reshape(-1, 3), 0); c = b.astype('f'); y, x = np.mgrid[:b.shape[0], :b.shape[1]]; w = cv2.GaussianBlur(c, (0, 0), 1); satt = (w[..., 2] - w[..., 0]) / np.maximum(w[..., 2], 1)
    for cx, cy, r, H in L:
        k = np.hypot(x - cx, y - cy) < r; hand = np.zeros(k.shape, 'u1')
        for h in H: cv2.fillPoly(hand, [np.array(h)], 1)
        haut = (hand > 0) & (satt < .19) & (w.max(2) > 105); haut = nd.binary_opening(haut, iterations=2); stoff = (hand > 0) & (w.max(2) < 92) & (satt < .22); L_, z = nd.label(stoff); g = np.bincount(L_.ravel()); g[0] = 0; stoff = (g > 1500)[L_]
        bleibt = nd.binary_dilation(haut, iterations=5) & ((w.max(2) < 120) | (satt < .24)) | haut | nd.binary_dilation(haut, iterations=2) | nd.binary_dilation(stoff, iterations=1)
        rand = (np.hypot(x - cx, y - cy) > r - 12) & ~nd.binary_dilation(haut, iterations=3) & ~stoff; bleibt &= ~rand  # Reste der Kontur der Kugel
        weg = k & ~bleibt; weg = nd.binary_opening(weg, iterations=1); m = cv2.GaussianBlur(weg.astype('f'), (0, 0), .8)[..., None]; c = c * (1 - m) + bg * m
    for x0, y0, x1, y1 in REST.get(n, []): c[y0:y1, x0:x1] = bg
    for q in GOLD.get(n, []): u = np.zeros(c.shape[:2], 'u1'); cv2.fillPoly(u, [np.array(q)], 1); u = cv2.GaussianBlur(u.astype('f'), (0, 0), .8)[..., None]; c = c * (1 - u) + bg * u
    for q in SPITZE.get(n, []): u = np.zeros(c.shape[:2], 'u1'); cv2.fillPoly(u, [np.array(q)], 1); u = cv2.GaussianBlur(u.astype('f'), (0, 0), 1)[..., None]; c = c * (1 - u) + 14 * u
    if n in VORM: u = np.zeros(c.shape[:2], 'u1'); cv2.fillPoly(u, [np.array(VORM[n])], 255, cv2.LINE_AA); u = cv2.GaussianBlur(cv2.dilate(u, np.ones((3, 3), 'u1')).astype('f') / 255, (0, 0), .8)[..., None]; c = c * (1 - u) + np.array([37, 33, 34]) * u
    cv2.imwrite(f'{sys.argv[2]}/froschkoenig_{n}.jpg', c.clip(0, 255).astype('u1'), [cv2.IMWRITE_JPEG_QUALITY, 97])
