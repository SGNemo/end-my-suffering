"""Stoffe für das 3D-Modell von Gevatter Tod, ausgeschnitten aus dem Drehblatt des Auftraggebers (nichts nachgezeichnet, nur freigestellt, gespiegelt und wo Haar oder Hand davor liegt mit dem Stoff daneben gefüllt).
python3 tod.py <tod_drehblatt.jpg> <assets-ordner>  → p_modell_tod.webp, Lage der Stücke in src/game/modell/tod.json"""
import sys, json, os, cv2, numpy as np
b = cv2.imread(sys.argv[1]); aus = sys.argv[2]; f = b.astype('f'); hell = f.max(2); bunt = f.max(2) - f.min(2)
grau = (np.abs(f - 129).max(2) < 14)
def flicken(p, maske, r=7): return cv2.inpaint(p, cv2.dilate(maske.astype('u1') * 255, np.ones((5, 5), 'u1')), r, cv2.INPAINT_TELEA)
def poly(h, w, P, x0, y0): m = np.zeros((h * 4, w * 4), 'u1'); cv2.fillPoly(m, [np.array([[(x - x0) * 4, (y - y0) * 4] for x, y in P], 'i4')], 255); return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)
S = {}
# Robe von vorn: linke Bildhälfte ist frei von Hand und Umhang, die rechte entsteht unterhalb des Gürtels gespiegelt
x0, x1, y0, y1, cx = 190, 640, 372, 1352, 414; p = b[y0:y1, x0:x1].copy()
strahn = np.zeros(p.shape[:2], bool); q = p.astype('f'); hx = (q.max(2) > 118) & (q.max(2) - q.min(2) < 34); yy, xx = np.mgrid[:p.shape[0], :p.shape[1]]; strahn = hx & (yy < 175) & (np.abs(xx + x0 - cx) > 14) & (np.abs(xx + x0 - cx) < 78); p = flicken(p, strahn, 5)
c = cx - x0; m = 735 - y0; n = min(c, p.shape[1] - c); p[m:, c:c + n] = p[m:, c - n + 1:c + 1][:, ::-1]; p[:m, c + 60:c + n] = p[:m, c - n + 1:c - 59][:, ::-1]
# Außerhalb der Robe steht der Umhang: Randfarbe nach außen ziehen
rand = [(372, 60), (415, 72), (450, 74), (505, 80), (525, 106), (700, 110), (735, 113), (900, 146), (1100, 180), (1345, 205), (1352, 205)]
for y in range(p.shape[0]):
    w = int(np.interp(y + y0, *zip(*rand))) - 6
    for s in (-1, 1):
        r = c + s * w
        if 0 < r < p.shape[1] - 1: p[y, (slice(0, r) if s < 0 else slice(r, None))] = p[y, r - 4:r + 4].mean(0) if s < 0 else p[y, r - 4:r + 4].mean(0)
a = np.full(p.shape[:2], 255, 'u1'); a[925:][(np.abs(p[925:].astype('f') - 129).max(2) < 20)] = 0; S['robe'] = np.dstack([p, cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), 'u1'))])
# Seite der Robe: Faltenbahn mit goldenem Saum
p = cv2.resize(b[760:1352, 1632:1690], (164, 592)); S['seite'] = np.dstack([p, np.full(p.shape[:2], 255, 'u1')])
# Umhang von hinten, geradegezogen: jede Zeile von Kante zu Kante
def glatt(y0, y1, K, W, tief=0):
    p = b[y0:y1].copy(); q = p.astype('f'); h = (q.max(2) > 78) & (q.max(2) - q.min(2) < 40) & ~grau[y0:y1]; h &= np.arange(b.shape[1])[None] < 2440; h &= np.arange(b.shape[1])[None] > 2165; h[(790 - y0 if y0 < 790 else 0):] = False
    p[:, 2060:2560] = flicken(p[:, 2060:2560], h[:, 2060:2560], 9); a = np.where(cv2.morphologyEx(grau[y0:y1].astype('u1'), cv2.MORPH_OPEN, np.ones((3, 3), 'u1')) > 0, 0, 255).astype('u1')
    # Gold der Robe unter dem zerrissenen Saum gehört nicht zum Umhang
    Y = np.arange(y0, y1); L = np.interp(Y, *zip(*[(k[0], k[1]) for k in K])); R = np.interp(Y, *zip(*[(k[0], k[2]) for k in K])); u = np.linspace(0, 1, W)[None]; X = (L[:, None] + (R - L)[:, None] * u).astype('f'); YY = np.repeat((Y - y0)[:, None], W, 1).astype('f')
    return np.dstack([cv2.remap(p, X, YY, cv2.INTER_LINEAR), cv2.remap(a, X, YY, cv2.INTER_LINEAR)])
z = glatt(665, 1330, [(665, 2098, 2520), (900, 2058, 2560), (1100, 2022, 2595), (1250, 2003, 2611), (1330, 2003, 2611)], 560)
saum = [(2003, 1262), (2018, 1255), (2030, 1262), (2062, 1325), (2056, 1200), (2082, 1184), (2084, 1202), (2140, 1188), (2170, 1172), (2200, 1192), (2215, 1212), (2245, 1236), (2252, 1216), (2262, 1232), (2304, 1256), (2370, 1222), (2408, 1170), (2412, 1188), (2450, 1168), (2470, 1176), (2540, 1212), (2546, 1172), (2585, 1200), (2562, 1320), (2596, 1262), (2611, 1250)]
u = (np.linspace(0, 1, 560) * (2611 - 2003) + 2003); H = np.interp(u, *zip(*saum)); z[..., 3] = np.minimum(z[..., 3], np.where(np.arange(665, 1330)[:, None] < H[None], 255, 0)); z[:260, -50:] = z[:260, :50][:, ::-1]; S['umhang'] = z
z = glatt(566, 668, [(566, 2150, 2470), (650, 2110, 2500), (668, 2110, 2500)], 420); u = np.linspace(2086, 2524, 420); H = np.interp(u, [2086, 2098, 2110, 2130, 2160, 2190, 2230, 2300, 2370, 2410, 2440, 2470, 2500, 2524], [648, 640, 652, 634, 650, 640, 664, 656, 666, 654, 660, 632, 634, 622]); z[..., 3] = np.where(np.arange(566, 668)[:, None] < H[None], 255, 0); S['kragen'] = z
# Schulterstück von der Seite in drei Lagen
def teil(P, x0, y0, x1, y1): p = b[y0:y1, x0:x1].copy(); return np.dstack([p, poly(y1 - y0, x1 - x0, P, x0, y0)])
S['schulter'] = teil([(1650, 385), (1680, 391), (1700, 408), (1712, 435), (1722, 455), (1733, 470), (1731, 498), (1724, 509), (1716, 500), (1703, 501), (1690, 514), (1642, 533), (1598, 514), (1590, 500), (1580, 512), (1575, 480), (1576, 465), (1588, 450), (1598, 425), (1615, 402)], 1572, 382, 1736, 536)
S['lasche'] = teil([(1594, 508), (1642, 533), (1698, 508), (1696, 543), (1642, 574), (1597, 544)], 1590, 505, 1702, 577)
p = b[505:668, 1550:1740].copy(); m = poly(163, 190, [(1590, 505), (1700, 505), (1698, 545), (1642, 576), (1595, 546)], 1550, 505) > 60; p = flicken(p, m, 5); a = poly(163, 190, [(1580, 505), (1572, 560), (1560, 620), (1551, 657), (1565, 664), (1576, 650), (1592, 658), (1610, 652), (1617, 640), (1630, 642), (1650, 622), (1667, 625), (1682, 612), (1690, 604), (1702, 603), (1712, 616), (1726, 622), (1734, 620), (1722, 505)], 1550, 505); S['fetzen'] = np.dstack([p, a])
# Armschiene, geradegedreht (links Ellbogen, rechts Handgelenk)
M = cv2.getAffineTransform(np.array([[1692, 670], [1838, 618], [1846, 664]], 'f'), np.array([[4, 48], [196, 6], [196, 74]], 'f')); p = cv2.warpAffine(b, M, (200, 90)); P = [(1690, 672), (1712, 640), (1722, 622), (1800, 622), (1822, 610), (1844, 630), (1838, 662), (1806, 668), (1762, 692), (1738, 704), (1716, 692)]
S['schiene'] = np.dstack([p, cv2.warpAffine(poly(b.shape[0], b.shape[1], P, 0, 0), M, (200, 90))])
# Stabkopf und Glocke, ohne Grund und Ketten
def gold(x0, y0, x1, y1):
    p = b[y0:y1, x0:x1].copy(); q = p.astype('f'); g = (q[..., 2] - q[..., 0] > 16) | (q.max(2) < 58); k = cv2.morphologyEx(g.astype('u1'), cv2.MORPH_OPEN, np.ones((3, 3), 'u1')); n, L, st, _ = cv2.connectedComponentsWithStats(k); k = (L == 1 + st[1:, 4].argmax()); return np.dstack([p, cv2.GaussianBlur(k.astype('f'), (0, 0), .8) * 255]).astype('u1')
S['stab'] = gold(56, 54, 246, 330); S['glocke'] = gold(72, 338, 152, 432)
S['gesicht'] = np.dstack([b[205:385, 350:478], np.full((180, 128), 255, 'u1')])
S['haar'] = np.dstack([b[250:630, 2262:2362], np.full((380, 100), 255, 'u1')])
# Packen
W, H = 1536, 1088; C = np.zeros((H, W, 4), 'u1'); O = {}; x = y = z = 0; ecken = {'robe': (0, 0), 'umhang': (454, 0), 'seite': (1018, 0), 'kragen': (454, 670), 'stab': (1186, 0), 'schulter': (1186, 280), 'lasche': (1360, 280), 'fetzen': (1186, 440), 'schiene': (1186, 610), 'glocke': (1380, 0), 'haar': (1186, 706), 'gesicht': (1390, 440)}
for n, p in S.items(): X, Y = ecken[n]; h, w = p.shape[:2]; C[Y:Y + h, X:X + w] = p; O[n] = [X, Y, w, h]
cv2.imwrite(f'{aus}/p_modell_tod.webp', C, [cv2.IMWRITE_WEBP_QUALITY, 92]); ort = os.path.dirname(os.path.abspath(__file__)) + '/../../../src/game/modell'; os.makedirs(ort, exist_ok=True); json.dump(dict(w=W, h=H, teile=O), open(ort + '/tod.json', 'w')); print(O)
a = C[..., 3:] / 255.; cv2.imwrite('/tmp/a.png', (C[..., :3] * a + np.array([180, 0, 180]) * (1 - a)).astype('u1'))
