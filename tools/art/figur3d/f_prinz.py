"""Kerzenprinz: Drehblatt (vorn, Seite, hinten) und Nahaufnahme. Alle Maße in Bildpunkten der Vorlagen."""
import numpy as np, cv2
from scipy import ndimage as nd
from abwickeln import *

# linker Arm: innen, außen (vorn) / vorn, hinten (Seite) / außen, innen (hinten)
ARM_V = [(512,408,530,404),(503,440,541,440),(495,480,546,478),(488,520,549,520),(484,556,554,552),(490,600,561,598),(497,628,562,622),(505,670,570,665),(513,718,574,712),(509,735,595,722),(514,770,590,765),(520,800,588,800)]
ARM_S = [(1716,412,1762,404),(1698,440,1786,440),(1692,480,1790,480),(1700,520,1785,520),(1705,555,1787,555),(1712,600,1787,600),(1712,625,1788,625),(1702,670,1782,670),(1692,715,1772,718),(1686,726,1774,742),(1682,765,1765,772),(1678,795,1757,811)]
ARM_H = [(2187,404,2205,412),(2180,440,2216,440),(2177,480,2222,480),(2173,520,2226,520),(2170,555,2222,555),(2160,600,2216,600),(2157,622,2212,625),(2149,670,2219,670),(2146,712,2213,718),(2129,723,2214,738),(2134,765,2208,772),(2132,797,2203,801)]
# Rumpf bis zum Schritt, das Verdeckte unter dem Rock bekommt Hosenstoff
RUMPF = [(339,338,407,338),(337,352,409,352),(330,370,418,370),(300,382,450,382),(258,392,490,392),(222,404,524,404),(220,430,522,430),(228,460,515,460),(240,500,503,500),(252,540,490,540),(262,575,481,575),(270,612,473,612),(274,640,470,640),(274,664,470,664),(268,690,476,690),(262,730,482,730),(260,776,484,776),(262,800,482,800),(262,840,482,840)]
BEIN_V = [(373,768,436,768),(378,850,442,850),(388,920,457,920),(400,1000,477,1000),(406,1080,488,1080),(414,1120,494,1120),(410,1170,498,1168),(411,1184,500,1180),(419,1240,496,1240),(430,1300,492,1300),(437,1348,489,1348),(434,1366,495,1364),(439,1392,497,1392),(437,1420,500,1420)]
def teile(ordner):
    D = lade(ordner + '/prinz_drehblatt.jpg'); G = grund(D); H = lila(D); T = {}; M = {}
    ohne = flicke(D, H & ~G, 5)                                          # Stoff ohne Haar
    def ansicht(b, m): return np.concatenate([b, (~m).astype(np.float32)[..., None]], 2)
    haar_weich = cv2.dilate((H | G).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; frei = ansicht(D, haar_weich)
    T['arm'] = rohr(320, 512, [(frei, ARM_V, 0, 14, False, .05), (frei, ARM_S, 90, 76, False, .05), (frei, ARM_H, 180, 14, True, .05), (ansicht(ohne * .92, G), ARM_V, 0, 360, False, .10)])
    # Rumpf: vorn die Zeichnung, hinten der Stoff seiner Rückansicht mit ihren Nähten, denn dort liegt sonst Haar darüber
    for y in range(664, 842):
        k = int(np.interp(y, [660,720,800,880], [414,422,437,452])) - 17
        for a, b, d in ((k, 545, 1), (743 - k, 198, -1)): ohne[y, a:b:d] = (43, 43, 46) if y > 730 else ohne[y, a - d * 12:a:d].mean(0)
    RUECK = [(2222, 966, 2478, 966), (2240, 890, 2460, 890), (2258, 800, 2442, 800)]  # die Bahnen des Mantels über dem Schlitz, auf dem Kopf: oben breit, zur Taille schmal
    R = rohr(512, 640, [(ohne, RUMPF, 0, 88, False, .012), (D, RUECK, 180, 88, False, .0)]); T['rumpf'] = R
    # Beine: hinten ohne die Verzierung
    B = rohr(256, 640, [(D, BEIN_V, 0, 100, False, .09)]); seit = B[:, 40:47].mean(1, keepdims=True); k = np.clip((np.abs((np.arange(256) + .5) / 256 * 360 - 180) - 70) / -14, 0, 1)[None, :, None]; T['bein'] = B * (1 - k) + seit * k
    T['bein'] = np.where((T['bein'].max(2, keepdims=True) > 118) & (np.linspace(0, 1, 640)[:, None, None] < .55), T['bein'][:, 60:61], T['bein'])
    # Schuh von der Seite, Ferse bis Spitze: oben, unten
    T['schuh'] = nimm(D, *np.meshgrid(np.linspace(1772, 1598, 192), np.linspace(1372, 1484, 128))); m = nimm(G.astype(np.float32), *np.meshgrid(np.linspace(1772, 1598, 192), np.linspace(1372, 1484, 128))); T['schuh'] = voll(T['schuh'], 1 - np.clip(m, 0, 1))[..., :3]
    # Krone und Kerze aus der Nahaufnahme
    N = lade(ordner + '/prinz_nah.jpg'); q = N[430:730, 425:1125].copy(); r, g, b = q[..., 0], q[..., 1], q[..., 2]; l = (r - b > .34 * r) & (r > 92) & (g < r * .93); l = nd.binary_opening(l, iterations=1); k, n = nd.label(l); gr = np.bincount(k.ravel()); gr[0] = 0; l = np.isin(k, np.where(gr > 260)[0])
    a = l | ((nd.distance_transform_edt(~l) < 4.5) & (q.max(2) < 95)); a = nd.binary_closing(a, iterations=2); T['krone'] = voll(q, np.clip((cv2.GaussianBlur(a.astype(np.float32), (0, 0), 1.4) - .5) * 2.5 + .5, 0, 1))
    T['kerze'] = N[348:548, 737:823].copy()
    # unter dem Gürtel liegt außerhalb der Goldkante der Mantel, der hängt im Spiel als Stoff davor: Hose einsetzen
    kopf(ordner, D, G, T, M); rock(D, G, H, T, M); return D, G, H, T, M

def kopf(ordner, D, G, T, M):
    """Gesicht aus der Nahaufnahme (Haar davor mit Haut gefüllt), Stirnhaar, lange Locke und Haar am Rücken aus dem Drehblatt."""
    N = lade(ordner + '/prinz_nah.jpg'); X0, X1, Y0, Y1 = 545, 985, 700, 1240; g = N[Y0:Y1, X0:X1].copy(); h, w = g.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]; x, y = xx + X0, yy + Y0
    r, gr, b = g[..., 0], g[..., 1], g[..., 2]; haut = (r > 150) & (r - b > 6) & (r - b < 90) & (gr > 105)
    umriss = vieleck((2720, 1530), [[(572,700),(960,700),(958,900),(950,1000),(934,1060),(905,1108),(850,1160),(800,1200),(766,1210),(732,1200),(682,1160),(627,1108),(598,1060),(582,1000),(574,900)]])[Y0:Y1, X0:X1]
    augen = vieleck((2720, 1530), [[(592,905),(620,893),(700,900),(742,935),(735,962),(610,965)], [(790,940),(822,905),(900,893),(948,905),(940,955),(900,965),(800,962)], [(600,882),(700,893),(735,918),(700,915),(600,896)], [(800,922),(840,893),(940,880),(945,892),(850,910)], [(700,1110),(835,1110),(835,1150),(700,1150)], [(735,1040),(800,1040),(800,1100),(735,1100)]])[Y0:Y1, X0:X1]
    fehlt = umriss & ~haut & ~augen; fehlt = cv2.dilate(fehlt.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0; fehlt &= ~augen
    ton = np.array([238, 206, 194], np.float32); f = np.where((~umriss)[..., None], ton, g); f = flicke(f, fehlt | ~umriss, 4); weich = cv2.GaussianBlur(f, (0, 0), 9); k = nd.gaussian_filter((fehlt | ~umriss).astype(np.float32), 3)[..., None]; f = f * (1 - k) + (weich * .4 + ton * .6) * k
    T['gesicht'] = np.concatenate([f, np.clip(nd.gaussian_filter(umriss.astype(np.float32), 3), 0, 1)[..., None] * 255], 2)
    # Haar freistellen: violett, dazu die Tuschelinien daran
    S = 3
    def haar(x0, y0, x1, y1):
        q = cv2.resize(D[y0:y1, x0:x1], None, fx=S, fy=S, interpolation=cv2.INTER_LANCZOS4); gg = cv2.resize(G[y0:y1, x0:x1].astype(np.float32), None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC) > .5
        w = cv2.bilateralFilter(np.clip(q, 0, 255).astype(np.uint8), 7, 30, 5).astype(np.float32); l = lila(w) & (w.max(2) < 190); l = nd.binary_opening(l, iterations=2); nah = nd.distance_transform_edt(~l) < 5.5; dunkel = w.max(2) < 84; a = (l | (nah & dunkel)) & ~gg
        k, n = nd.label(a); gr = np.bincount(k.ravel()); gr[0] = 0; a = np.isin(k, np.where(gr > 500)[0]); a = nd.binary_fill_holes(a) if False else nd.binary_closing(a, iterations=3)
        a = np.clip((cv2.GaussianBlur(a.astype(np.float32), (0, 0), 2.4) - .5) * 3 + .5, 0, 1); return voll(q, a)
    # Unter der Krone läuft das Stirnhaar weiter nach oben
    q = haar(270, 150, 474, 326); a = q[..., 3] > 200; oben = a.argmax(0).astype(float); da = np.where(a.any(0) & (oben < 240))[0]; mitte = np.arange(110, 500); oben = np.interp(np.arange(q.shape[1]), da, oben[da]).astype(int)
    for i in mitte: j = min(oben[i] + 8, q.shape[0] - 1); q[:j, i] = np.r_[q[j, i, :3] * .92, 255]
    T['stirn'] = q
    T['seite'] = haar(1590, 150, 1790, 340)
    T['locke'] = haar(270, 320, 336, 512); T['locke'][..., 3] *= cv2.GaussianBlur(vieleck(D.shape, [[(304,318),(337,318),(335,400),(320,440),(313,470),(332,512),(300,505),(278,450),(290,400)]])[320:512, 270:336].astype(np.float32), (0, 0), .6).repeat(3, 0).repeat(3, 1)
    BAND = [(557,908,577,900),(568,932,586,924),(583,960,603,955),(605,1000,628,995),(623,1040,648,1037),(633,1080,660,1078),(637,1120,669,1118),(656,1152,662,1152)]; R, _ = leiter(BAND, (np.arange(320) + .5) / 320); q = (np.arange(48) + .5) / 48 * .86 + .07; T['band'] = nimm(D, R[:, :1] + (R[:, 2:3] - R[:, :1]) * q, R[:, 1:2] + (R[:, 3:] - R[:, 1:2]) * q)
    T['hinten'] = haar(2085, 120, 2640, 800)[::2, ::2]

def rock(D, G, H, T, M):
    """Mantelschoß: u 0 = Vorderkante, 1 = Mitte hinten. Drei Ansichten, jede dort, wo sie frontal steht."""
    U, V, Y0, Y1 = 512, 640, 662, 1364; y = np.linspace(Y0, Y1, V)
    haut = vieleck(D.shape, [[(1670,690),(1830,690),(1830,850),(1790,860),(1760,920),(1668,920),(1650,850)], [(1700,800),(1770,800),(1850,930),(1905,980),(1960,1090),(1970,1160),(1905,1130),(1890,1060),(1850,1000),(1790,960),(1740,900)], [(505,690),(610,690),(610,820),(600,900),(520,910),(500,830)], [(520,880),(570,880),(690,1100),(690,1170),(630,1130),(610,1000),(540,930)],
        [(2030,1170),(2030,1120),(2080,1010),(2200,840),(2290,680),(2310,680),(2210,900),(2130,1000),(2095,1130),(2070,1170)]])
    # Unter Band und Hand läuft der Stoff einfach weiter: in Richtung der Falten füllen
    haut |= vieleck(D.shape, [[(2125,690),(2250,690),(2222,800),(2200,910),(2140,910),(2118,800)]]); haut |= G & (cv2.dilate(haut.astype(np.uint8), np.ones((45, 45), np.uint8)) > 0)
    C = flicke(D, haut | (H & ~G), 9); alpha = 1 - nd.gaussian_filter(G.astype(np.float32), .7)
    kante = np.interp(y, [660,720,800,880,960,1040,1120,1200,1280,1360], [414,422,437,452,470,488,507,521,532,543]); aussen = np.interp(y, [660,720,800,880,960,1040,1120,1200,1240,1360], [470,492,516,540,563,584,611,641,652,682])
    r = aussen - 371; te = np.degrees(np.arcsin(np.clip((kante - 371 - 5) / r, -1, 1))); u = (np.arange(U) + .5) / U; th = te[:, None] + (180 - te[:, None]) * u[None]
    Y = np.repeat(y[:, None], U, 1); s = np.sin(np.radians(th)); xv = 371 + r[:, None] * s
    hk = np.interp(y, [660,700,800,920,1040,1120,1200,1240,1360], [1742,1757,1792,1835,1871,1895,1920,1929,1960]); co = np.cos(np.radians(te)); RS = (hk - 1594) / (1 + co); cS = hk - RS; xs = cS[:, None] - RS[:, None] * np.cos(np.radians(th))
    ah = np.interp(y, [660,720,800,960,1040,1120,1200,1270,1360], [2247,2228,2205,2163,2142,2119,2096,2076,2050]); xh = 2352 - (2352 - ah)[:, None] * s
    def g(a, b, w=5): return np.clip((th - a) / w + .5, 0, 1) * np.clip((b - th) / w + .5, 0, 1)
    gv, gs, gh = g(-90, 62), g(62, 128), g(128, 999); c = 0; a = 0
    for x, w in ((xv, gv), (xs, gs), (xh, gh)): c = c + nimm(C, x, Y) * w[..., None]; a = a + nimm(alpha, x, Y) * w
    a = np.clip(a / (gv + gs + gh), 0, 1); a[: int(V * .62)] = np.maximum(a[: int(V * .62)], (u[None] < .93)[..., None][..., 0])
    # violettes Futter, das unter dem Saum hervorschaut, gehört nicht zur Außenseite
    ty = np.interp(th.ravel(), [0, 35, 62, 95, 128, 150, 180], [1364, 1360, 1322, 1312, 1276, 1262, 1306]).reshape(th.shape); a = a * np.clip((ty - Y) / 3 + .5, 0, 1)
    T['rock'] = voll(c / (gv + gs + gh)[..., None], a); M['rock'] = dict(y0=Y0, y1=Y1, te=[round(float(q), 1) for q in te[:: V // 8]], r=[round(float(q), 1) for q in r[:: V // 8]])

def baue(ordner, assets, haut):
    D, G, H, T, M = teile(ordner)
    # je Sprosse: Stelle auf dem Bild, Höhe, halbe Breite, halbe Tiefe, Mitte (Rumpf: über der Körpermitte)
    def L(q, breit, tief): s = leiter(q, np.zeros(1))[1]; return [[round(float(s[i]), 4), round((q[i][1] + q[i][3]) / 2, 1), breit[i], tief[i]] for i in range(len(q))]
    daten = dict(arm=L(ARM_V, [10, 28, 31, 31, 32, 35, 34, 32, 31, 43, 37, 34], [16, 40, 46, 42, 40, 37, 37, 38, 38, 43, 40, 38]),
        rumpf=L(RUMPF, [round((c - a) / 2, 1) for a, _, c, _ in RUMPF[:-4]] + [106, 96, 70, 30], [34, 36, 40, 47, 55, 62, 68, 72, 72, 68, 63, 59, 57, 58, 60, 62, 64, 44, 28]),
        bein=L(BEIN_V, [47, 50, 47, 43, 42, 41, 43, 44, 38, 32, 28, 31, 31, 30], [62, 60, 54, 49, 46, 45, 46, 47, 43, 36, 32, 34, 34, 34]), **M)
    schreibe('prinz', T, daten, assets, haut, 1600)
