"""Rußgänger: Kampf- und Reaktionsblatt, Gesicht und Schal aus der Nahaufnahme (gerade gedreht). Kein Drehblatt: Rückseiten sind gespiegelt, am Rücken liegt nur glatter Jackenstoff. Alle Maße in Bildpunkten der Vorlagen."""
import numpy as np, cv2
from scipy import ndimage as nd
from abwickeln import *

# Reaktionsblatt, vierte Figur: Jacke von vorn, zweite Figur: hängender Ärmel / Kampfblatt, erste Figur: Hosenbein und Schnürstiefel von der Seite
JACKE = [(2262,470,2418,470),(2243,500,2412,500),(2240,550,2411,550),(2241,600,2412,600),(2244,650,2400,650),(2238,680,2396,680),(2232,700,2399,700),(2219,750,2412,750),(2213,790,2420,790),(2207,829,2426,829)]
RUECKEN = [(2282,560,2338,560),(2282,580,2336,580),(2280,612,2336,612),(2278,632,2332,632),(2276,664,2330,664),(2272,684,2326,684),(2276,712,2316,712),(2278,735,2314,735),(2278,757,2318,757),(2276,770,2350,770),(2264,834,2390,834)]
ARM = [(1188,660,1238,655),(1178,700,1228,700),(1160,745,1222,740),(1158,800,1214,795),(1157,850,1213,850),(1156,912,1209,914),(1154,918,1209,920),(1154,948,1208,955),(1161,957,1203,959),(1162,967,1202,966)]
BEIN = [(331,856,425,864),(336,900,425,900),(344,950,421,950),(352,1000,420,1000),(356,1050,425,1050),(362,1080,424,1075),(365,1120,434,1120),(370,1160,430,1160),(366,1200,427,1195),(366,1226,432,1220),(372,1236,426,1233)]
SCHAFT = [(370,1240,427,1236),(370,1262,424,1262),(374,1286,424,1286),(378,1300,428,1300)]
STIEL = [(723,470,740,476),(695,538,711,544)]
SCHAL = [(-90,(272,1095),(262,1180)),(-50,(315,1092),(300,1192)),(-20,(390,1120),(370,1196)),(0,(440,1131),(440,1196)),(20,(490,1122),(505,1215)),(50,(545,1092),(570,1205)),(90,(572,1062),(598,1195))]

def winkel(U, bis=90):
    W = (np.arange(U) + .5) / U * 360; W = np.where(W > 180, W - 360, W); return np.where(np.abs(W) > 90, np.sign(W) * (180 - np.abs(W)), W) * bis / 90

def baue(ordner, assets, haut):
    K, R, N = [lade(f'{ordner}/russgaenger_{n}.jpg') for n in ('kampf', 'reaktion', 'nah_ganz')]; T = {}; gk, gr = grund(K), grund(R)
    N = cv2.warpAffine(N, cv2.getRotationMatrix2D((430, 960), -10, 1.), (860, 1300), flags=cv2.INTER_CUBIC)
    T['jacke'] = rohr(512, 512, [(R, JACKE, 0, 90, False, .03), (R, RUECKEN, 180, 90, True, .03)])
    # Mittelnaht und Schatten am Rücken
    u = (np.arange(512) + .5) / 512 * 360; v = (np.arange(512) + .5) / 512; naht = np.exp(-((u - 180) / 1.1) ** 2)[None] * (v > .06)[:, None]; T['jacke'] = T['jacke'] * (1 - .8 * naht[..., None])
    T['arm'] = rohr(224, 384, [(R, ARM, 0, 90, False, .08), (R, ARM, 180, 90, True, .08)]); T['bein'] = rohr(256, 512, [(K, BEIN, 0, 90, False, .08), (K, BEIN, 180, 90, True, .08)])
    T['schaft'] = rohr(256, 128, [(K, SCHAFT, 90, 90, False, .06), (K, SCHAFT, 270, 90, True, .06)])
    # Schuh: die Sohle steht im Bild schräg, hier gerade gerückt
    voll_k = lambda b, g: b[tuple(nd.distance_transform_edt(nd.binary_dilation(g, iterations=2), return_distances=False, return_indices=True))]
    F = voll_k(K, gk); y, x = np.meshgrid(np.linspace(1262, 1374, 180), np.linspace(284, 436, 244), indexing='ij'); T['schuh'] = nimm(F, x, y - .15 * (x - 300))
    # Hut: Rand und Band folgen dem Bogen der Krempe
    W = winkel(512, 74); s, c = np.sin(np.radians(W)), np.cos(np.radians(W)); q = ((np.arange(224) + .5) / 224)[:, None]; m = np.interp(q, [0, .3, .62, 1], [68, 65, 63, 66]); T['hut'] = nimm(R, 1519 + 3 * q + m * s, (1222 + 17 * c) * (1 - q) + (1335 + 20 * c) * q)
    T['schal'] = np.clip(spalten(N, SCHAL, winkel(768, 74), 768, 160) * np.float32([1.95, 1.93, 1.80]) - 44, 0, 252)
    # Besen: Fächer flach aufs Blatt gedreht, Holz und Stiel
    ex, ey = np.array([.9285, .3714]), np.array([.3714, -.9285]); a, b = np.meshgrid(np.linspace(-115, 115, 368), np.linspace(172, -4, 282)); X = 746 + a * ex[0] + b * ey[0]; Y = 437 + a * ex[1] + b * ey[1]; f = nimm(R, X, Y); al = nimm((~gr).astype(np.float32), X, Y); T['borsten'] = voll(f, np.clip(al * 1.6 - .3, 0, 1))
    T['holz'] = flach(R, [(684,418,799,463),(680,432,789,476)], 256, 48); T['stiel'] = flach(R, STIEL, 32, 160)
    # Gesicht mit Strähnen, die Haut heller und wärmer als unter dem Nachthimmel
    M = vieleck(N.shape, [[(268,850),(602,850),(598,905),(585,945),(566,985),(546,1026),(505,1070),(462,1102),(432,1108),(408,1103),(368,1068),(335,1030),(312,985),(292,945),(274,905)]])
    y0, y1, x0, x1 = 850, 1112, 236, 636; g = N[y0:y1, x0:x1]; hell = np.clip((g.mean(2) - 60) / 50, 0, 1)[..., None]; auge = np.clip((g[..., 2:] - g[..., 1:2] - 18) / 25, 0, 1); g = g * (1 + hell * (1 - auge) * (np.float32([1.42, 1.36, 1.22]) - 1)); A = nd.gaussian_filter(M.astype(np.float32), 1.5)[y0:y1, x0:x1]; A[:4] = A[4]; oben = 112 # darüber reicht das schwarze Haar bis unter die Krempe
    T['gesicht'] = voll(np.concatenate([np.full((oben, x1 - x0, 3), 1.), np.clip(g, 0, 250)]), np.concatenate([np.repeat(A[4:5], oben, 0), A]))
    # Die gemalte violette Lichtkante liegt sonst als Streifen mitten auf der runden Form, das Spiel setzt sie selbst. Der schwarze Stoff braucht im dunklen Kampf mehr Zeichnung
    for n in ('jacke', 'arm', 'bein', 'schaft', 'schuh', 'hut'): c = T[n].astype(np.float32); kante = np.clip((c[..., 2:] - c[..., 1:2] - 16) / 16, 0, 1); c = c * (1 - .70 * kante) + np.float32([8, 6, 14]) * kante; T[n] = np.clip((c - 22) * 1.28 * np.float32([1., .98, 1.12]) + 22, 0, 255)
    def L(q, breit, tief): s = leiter(q, np.zeros(1))[1]; return [[round(float(s[i]), 4), round((q[i][1] + q[i][3]) / 2, 1), breit[i], tief[i]] for i in range(len(q))]
    daten = dict(jacke=L(JACKE, [70, 84, 86, 86, 79, 80, 84, 96, 103, 110], [42, 58, 66, 66, 60, 60, 63, 72, 79, 86]), arm=L(ARM, [34, 35, 34, 30, 29, 27, 31, 30, 23, 22], [36, 37, 35, 31, 29, 27, 31, 30, 23, 22]),
        bein=L(BEIN, [50, 47, 42, 38, 36, 34, 35, 33, 33, 35, 29], [54, 51, 46, 41, 38, 36, 37, 35, 35, 37, 31]), schaft=L(SCHAFT, [27, 26, 25, 25], [29, 28, 28, 30]))
    schreibe('russ', T, daten, assets, haut, 1400)
