"""Totengräber: Kampf- und Reaktionsblatt, Gesicht aus der Nahaufnahme. Kein Drehblatt: Rückseiten sind die gespiegelten Seiten der Posen. Alle Maße in Bildpunkten der Vorlagen."""
import numpy as np, cv2
from scipy import ndimage as nd
from abwickeln import *

# Reaktionsblatt, vierte Figur: Bein mit Stulpe und Schaft / Kampfblatt, zweite Figur: Ärmel, dann Wickel bis zum Handgelenk
BEIN = [(2320,840,2382,840),(2314,900,2392,900),(2302,950,2405,950),(2320,1000,2414,1000),(2334,1050,2416,1050),(2330,1095,2426,1095),(2342,1128,2424,1124),(2334,1138,2428,1130),(2337,1184,2430,1174),(2356,1194,2424,1184),(2366,1222,2430,1214),(2376,1250,2436,1240),(2386,1275,2444,1262)]
ARM = [(1006,548,1012,606),(968,543,980,618),(930,553,945,630),(890,563,905,638),(878,566,858,610),(866,562,846,599),(848,549,826,584),(820,530,800,561),(796,511,776,541)]
RUMPF = [(2300,560,2420,560),(2285,590,2428,590),(2262,625,2432,625),(2256,650,2432,650),(2262,672,2426,672),(2268,690,2424,690),(2262,712,2426,712)]
UMH1 = [(246,600,199,600),(242,650,184,650),(234,700,181,700),(236,750,181,750),(230,800,174,800),(222,850,164,850),(208,900,152,900),(206,950,141,950),(200,1000,126,1000),(182,1050,112,1050),(172,1100,100,1100),(178,1150,92,1150),(182,1200,100,1200),(190,1275,112,1275)]
UMH2 = [(1022,600,1118,600),(1048,650,1126,650),(1072,700,1143,700),(1092,750,1148,750),(1110,800,1158,800),(1134,850,1178,850),(1150,900,1198,900),(1178,950,1221,950),(1200,1000,1243,1000),(1218,1050,1263,1050),(1232,1100,1281,1100),(1238,1150,1295,1150),(1238,1200,1300,1200),(1236,1275,1310,1275)]
KAPUZE = [(2378,264,2304,272),(2384,286,2300,294),(2346,326,2293,320),(2328,362,2285,354),(2322,404,2275,394),(2336,438,2296,434)]
# Überwurf: je Winkel oben und unten, vorn aus der stehenden, hinten aus der knienden Figur
WURF = [(-90,(2270,427),(2152,634)),(-60,(2288,430),(2208,612)),(-30,(2312,436),(2284,576)),(0,(2354,458),(2346,522)),(30,(2398,450),(2418,568)),(60,(2418,447),(2462,562)),(90,(2430,452),(2482,558))]
WURF_H = [(180,(990,738),(900,858)),(150,(1030,745),(936,874)),(120,(1060,772),(986,876)),(90,(1086,802),(1030,860))]
BLATT = [(394,1201,518,1192),(398,1240,518,1240),(406,1280,517,1280),(421,1315,503,1315),(443,1345,487,1345),(463,1361,471,1361)]

def baue(ordner, assets, haut):
    K, R, N = [lade(f'{ordner}/totengraeber_{n}.jpg') for n in ('kampf', 'reaktion', 'nah')]; T = {}
    gk = grund(K); rund = lambda b, L, U, V, rand: rohr(U, V, [(b, L, 0, 90, False, rand), (b, L, 180, 90, True, rand)])
    T['bein'] = rund(R, BEIN, 256, 640, .08); T['arm'] = rund(K, ARM, 224, 384, .09)
    T['rumpf'] = rund(R, RUMPF, 384, 256, .05)
    # Umhang: vorn der linke Rand der ersten, hinten der rechte der zweiten Figur, die zerfetzten Säume bleiben
    a = 1 - nd.gaussian_filter(gk.astype(np.float32), .8); U, V = 512, 768; c1, c2 = flach(K, UMH1, U // 2, V), flach(K, UMH2, U // 2, V)[:, ::-1]; a1, a2 = flach(a, UMH1, U // 2, V), flach(a, UMH2, U // 2, V)[:, ::-1]
    C, A = np.concatenate([c1, c2], 1), np.concatenate([a1, a2], 1); k = np.exp(-((np.arange(U) - U / 2) / 14) ** 2)[None, :, None]; C = C * (1 - k) + cv2.GaussianBlur(C, (0, 0), 16) * k; T['umhang'] = voll(C, np.where(C.min(2) > 105, 0, A))
    # Der große Riss hinten würde sich spiegeln: mit Stoff schließen
    B = np.clip(T['umhang'][..., :3], 0, 255).astype(np.uint8); m = (nd.gaussian_filter(B.max(2).astype(np.float32), 2) < 30) & (np.arange(V)[:, None] < .66 * V); m = nd.binary_dilation(nd.binary_opening(m, iterations=9), iterations=16)
    st = np.clip(B.astype(np.float32), 0, 255); w = (~m).astype(np.float32); f = nd.gaussian_filter(w, 22) + 1e-4; fuell = np.stack([nd.gaussian_filter(st[..., i] * w, 22) / f for i in range(3)], 2); kw = nd.gaussian_filter(m.astype(np.float32), 3)[..., None]; T['umhang'] = np.concatenate([st * (1 - kw) + fuell * kw, T['umhang'][..., 3:]], 2)
    q = flach(R, KAPUZE, 224, 384); T['kapuze'] = q
    U = 768; W = (np.arange(U) + .5) / U * 360; W = np.where(W > 180, W - 360, W); v = spalten(R, WURF, W, U, 256); h = spalten(R, WURF_H[::-1], np.abs(W), U, 256); k = np.clip((np.abs(W) - 90) / 12 + .5, 0, 1)[None, :, None]; T['wurf'] = v * (1 - k) + h * k
    # Schoß des Kittels mit Falten, hängendem Seil und zerrissenem Saum
    M = vieleck(K.shape, [[(925,742),(1090,742),(1108,850),(1135,950),(1178,1082),(1162,1092),(1140,1086),(1120,1098),(1100,1072),(1090,1090),(1085,1125),(1070,1145),(1055,1160),(1047,1205),(1035,1160),(1025,1110),(1010,1065),(997,1045),(992,1080),(976,1030),(968,980),(952,960),(944,900),(934,850)]])
    S = [(928,752,1078,752),(932,800,1088,800),(936,850,1106,850),(946,900,1122,900),(950,950,1136,950),(964,1000,1150,1000),(974,1050,1166,1050),(984,1100,1178,1100),(990,1150,1180,1150),(995,1206,1185,1206)]
    p, m = flach(K, S, 512, 512), flach(nd.gaussian_filter(M.astype(np.float32), 1.), S, 512, 512); T['schoss'] = voll(p, m)
    T['blatt'] = flach(K, BLATT, 192, 256); T['stiel'] = flach(K, [(442,740,458,740),(442,1140,458,1140)], 48, 384)
    y, x = np.meshgrid(np.arange(1244, 1342), np.arange(706, 866), indexing='ij'); weg = nd.binary_dilation(gk, iterations=2); i = nd.distance_transform_edt(weg, return_distances=False, return_indices=True); g = K[i[0], i[1]]; T['schuh'] = cv2.resize(g[1244:1342, 706:866], None, fx=1.6, fy=1.6, interpolation=cv2.INTER_LANCZOS4)
    # Gesicht mit Strähnen und Stoppeln, der Ausschnitt der Kapuze
    M = vieleck(N.shape, [[(655,512),(700,484),(722,478),(745,470),(800,498),(850,560),(865,600),(908,652),(950,655),(963,690),(984,748),(980,795),(945,828),(925,870),(900,930),(830,1010),(785,1076),(690,1080),(640,1030),(590,970),(555,915),(525,835),(490,790),(492,750),(512,690),(550,650),(570,600),(606,551),(650,543)]])
    f = N[460:1100, 490:990]; T['gesicht'] = cv2.resize(voll(f, nd.gaussian_filter(M.astype(np.float32), 1.5)[460:1100, 490:990]), None, fx=.9, fy=.9, interpolation=cv2.INTER_AREA)
    def L(q, breit, tief): s = leiter(q, np.zeros(1))[1]; return [[round(float(s[i]), 4), round((q[i][1] + q[i][3]) / 2, 1), breit[i], tief[i]] for i in range(len(q))]
    daten = dict(bein=L(BEIN, [52, 54, 54, 50, 47, 50, 44, 50, 49, 34, 31, 29, 30], [58, 58, 56, 51, 48, 50, 45, 52, 51, 37, 34, 33, 36]), arm=L(ARM, [30, 38, 39, 38, 31, 24, 22, 20, 18], [32, 38, 39, 37, 30, 24, 23, 20, 18]))
    # Der Stoff ist in der Zeichnung nachtblau, die Schmutzstellen am Saum bleiben braun
    for n in ('umhang', 'kapuze', 'wurf'): c = T[n][..., :3].astype(np.float32); warm = np.clip((c[..., :1] - c[..., 2:]) / 14 + .2, 0, 1); T[n] = np.concatenate([c * (np.float32([.78, .86, 1.00]) * (1 - warm) + np.float32([.96, .94, .92]) * warm), T[n][..., 3:]], 2)
    # Kräftigere Falten: im dunklen Kampf bleibt sonst nur ein grauer Fleck
    for n in ('umhang', 'kapuze', 'wurf', 'schoss', 'rumpf', 'arm', 'bein'): c = T[n][..., :3].astype(np.float32); T[n] = np.concatenate([np.clip((c - 34) * 1.55 + 40, 0, 255), T[n][..., 3:]], 2)
    schreibe('graeber', T, daten, assets, haut, 1600)
