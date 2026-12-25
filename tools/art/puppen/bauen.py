"""ALT: Die Figuren im Kampf sind seit den gezeichneten Posen (tools/art/posen) nicht mehr zerlegt. Vom Ergebnis benutzt das Spiel nur noch assets/p_spiegel_rahmen.webp.
Glöckner und Spiegelkönigin: zerlegt die Ganzkörperbilder des Auftraggebers in bewegliche Teile (nichts wird nachgezeichnet, nur Verdecktes schwarz aufgefüllt).
python3 bauen.py <ordner mit gloeckner-ganz-2.png, koenigin-ganz-2.png, koenigin-nah.png, koenigin-ganz-1.png>
schreibt assets/p_puppe_<name>.webp (alle Teile nebeneinander) und src/game/puppe_<name>.json (Netz, Gewichte, Knochen). Masken: isnet-anime (rembg). Braucht numpy, opencv, scipy."""
import cv2, json, os, sys, numpy as np
from scipy import ndimage as nd
H = os.path.dirname(os.path.abspath(__file__)); R = H + '/../../../'; V = sys.argv[1] + '/'
def lies(n): return cv2.imread(V + n)[..., :3].astype('f')
def poly(sh, *P, weich=.8):
    m = np.zeros(sh, 'u1')
    for p in P: cv2.fillPoly(m, [np.array(p, 'i4')], 255)
    return cv2.GaussianBlur(m, (0, 0), weich).astype('f') / 255
def stufe(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
class Puppe:
    def __init__(s, name, knochen, fuss): s.name, s.k, s.fuss, s.t = name, knochen, fuss, []; s.namen = list(knochen)
    def teil(s, name, rgb, a, gewicht, masche=16, gross=1.0):
        """gewicht(X, Y) -> {knochen: gewicht}. gross: so viel größer liegt das Teil im Bild als im Netz."""
        # Lose Krümel am Rand weglassen
        L, n = nd.label(a > .02)
        if n > 1: q = np.bincount(L.ravel()); a = np.where((L > 0) & (q[L] > 500) | (q[L] == q[1:].max()), a, 0)
        ys, xs = np.where(a > .02); x0, x1, y0, y1 = max(0, xs.min() - 2), min(a.shape[1], xs.max() + 3), max(0, ys.min() - 2), min(a.shape[0], ys.max() + 3)
        s.t.append(dict(name=name, bild=np.dstack([np.clip(rgb, 0, 255), a * 255])[y0:y1, x0:x1], ort=(x0, y0), g=gewicht, m=masche))
    def fertig(s):
        # Teile in ein Blatt packen, höchste zuerst
        W = 1536; x = y = h = 0; F = {}
        for i in sorted(range(len(s.t)), key=lambda i: -s.t[i]['bild'].shape[0]):
            b = s.t[i]['bild']
            if x + b.shape[1] + 2 > W: x, y, h = 0, y + h + 2, 0
            F[i] = (x, y); x += b.shape[1] + 2; h = max(h, b.shape[0])
        blatt = np.zeros((y + h, W, 4), 'f'); teile = []
        for i, t in enumerate(s.t):
            b = t['bild']; fx, fy = F[i]; blatt[fy:fy + b.shape[0], fx:fx + b.shape[1]] = b; hh, w = b.shape[:2]; S = t['m']; nx, ny = max(1, -(-w // S)), max(1, -(-hh // S)); feld = cv2.dilate((b[..., 3] > 4).astype('u1'), np.ones((5, 5), 'u1'))
            ix = {}; v = []; tri = []
            def ecke(i_, j_):
                if (i_, j_) not in ix: ix[i_, j_] = len(ix); v.append((min(w, i_ * S), min(hh, j_ * S)))
                return ix[i_, j_]
            for j in range(ny):
                for q in range(nx):
                    if feld[j * S:(j + 1) * S, q * S:(q + 1) * S].any(): A, B, C, D = ecke(q, j), ecke(q + 1, j), ecke(q, j + 1), ecke(q + 1, j + 1); tri += [A, B, C, B, D, C]
            v = np.array(v, 'f'); X, Y = v[:, 0] + t['ort'][0], v[:, 1] + t['ort'][1]; g = t['g'](X, Y) if callable(t['g']) else {t['g']: np.ones(len(X))}
            G = np.zeros((len(X), len(s.namen)), 'f')
            for n, q in g.items(): G[:, s.namen.index(n)] += q
            o = np.argsort(-G, 1)[:, :3]; w3 = np.take_along_axis(G, o, 1); w3 /= w3.sum(1, keepdims=True)
            teile.append(dict(name=t['name'], v=[int(q) for p in zip(X, Y) for q in p], u=[int(q) for p in zip(v[:, 0] + fx, v[:, 1] + fy) for q in p], t=tri, k=[int(q) for q in o.ravel()], g=[round(float(q), 3) for q in w3.ravel()]))
        cv2.imwrite(R + f'assets/p_puppe_{s.name}.webp', np.clip(blatt, 0, 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 93])
        json.dump(dict(w=W, h=blatt.shape[0], fuss=s.fuss, knochen=s.k, teile=teile), open(R + f'src/game/puppe_{s.name}.json', 'w'), separators=(',', ':'))
        print(s.name, blatt.shape, sum(len(t['t']) // 3 for t in teile), 'Dreiecke', [t['name'] for t in teile])
def kette(*ab):
    """Gewichte entlang eines Glieds: ab = (knochen, y-Mitte des Übergangs zum nächsten, Breite), …"""
    def f(X, Y):
        g, rest = {}, np.ones_like(Y)
        for n, y, b in ab[:-1]: q = stufe(y - b, y + b, Y); g[n] = rest * (1 - q); rest = rest * q
        g[ab[-1][0]] = rest; return g
    return f

def gloeckner():
    RAND = 60; b = cv2.copyMakeBorder(lies('gloeckner-ganz-2.png'), 0, 0, RAND, 0, cv2.BORDER_CONSTANT); a = cv2.copyMakeBorder(cv2.imread(H + '/maske_gloeckner.png', 0), 0, 0, RAND, 0, cv2.BORDER_CONSTANT).astype('f') / 255
    hh, w = a.shape; Y, X = np.mgrid[:hh, :w].astype('f'); a = np.clip((a - .35) / .5, 0, 1); a[Y < 19] = 0; a[(Y < 60) & (np.abs(X - 385 - RAND) > 19)] = 0
    o = lambda P: [(x + RAND, y) for x, y in P]; p = lambda *P, weich=.8: poly((hh, w), *[o(q) for q in P], weich=weich)
    # Die Glocke ist links angeschnitten: fehlendes Stück an ihrer Achse gespiegelt
    c0, r = np.array([118. + RAND, 1020]), np.array([-62., 120]); r /= np.linalg.norm(r); dx, dy = X - c0[0], Y - c0[1]; l = dx * r[0] + dy * r[1]; q = -dx * r[1] + dy * r[0]; sx, sy = c0[0] + l * r[0] + q * r[1], c0[1] + l * r[1] - q * r[0]
    fehlt = (X < RAND + 1) & (Y > 1060); sp = cv2.remap(np.dstack([b, a * 255]), sx.astype('f'), sy.astype('f'), cv2.INTER_LINEAR); b[fehlt] = sp[fehlt][:, :3]; a[fehlt] = sp[fehlt][:, 3] / 255
    armL = p([(130, 250), (229, 262), (243, 303), (259, 322), (262, 384), (246, 404), (262, 408), (262, 432), (251, 462), (247, 520), (247, 600), (252, 640), (247, 700), (238, 745), (222, 800), (246, 812), (239, 870), (222, 930), (212, 985), (165, 1010), (160, 1240), (-60, 1240), (-60, 700)])
    armR = p([(556, 262), (549, 300), (530, 322), (524, 372), (527, 420), (540, 452), (541, 520), (565, 590), (548, 640), (545, 740), (575, 752), (570, 840), (560, 878), (538, 955), (548, 976), (560, 974), (574, 946), (590, 934), (594, 950), (584, 976), (552, 990), (552, 1010), (590, 1022), (768, 1100), (768, 250)])
    kopf = p([(362, 18), (402, 18), (402, 85), (440, 110), (456, 215), (480, 247), (462, 262), (440, 270), (438, 290), (424, 325), (402, 350), (374, 350), (350, 328), (334, 290), (330, 270), (305, 262), (284, 246), (310, 215), (316, 120), (362, 85)])
    beinL = p([(240, 1080), (304, 1108), (310, 1275), (160, 1275), (160, 1236), (232, 1170)]); beinR = p([(480, 1118), (533, 1092), (545, 1150), (630, 1240), (630, 1275), (460, 1275), (460, 1160)])
    ket = [p([(60, 716), (92, 716), (94, 870), (60, 870)]), p([(686, 737), (720, 730), (722, 856), (686, 856)]), p([(673, 856), (686, 838), (702, 862), (702, 1086), (670, 1086)])]
    alle = np.maximum.reduce([armL, armR, kopf, beinL, beinR]); f = a[..., None]
    K = dict(becken=[None, 400, 660], saum=['becken', 400, 700], rumpf=['becken', 390, 640], kopf=['rumpf', 388, 318], oaL=['rumpf', 203, 352], uaL=['oaL', 182, 598], haL=['uaL', 160, 838], oaR=['rumpf', 588, 352], uaR=['oaR', 616, 598], haR=['uaR', 612, 838], fL=[None, 240, 1250], fR=[None, 545, 1250], kL=['uaL', 78, 716], kR=['uaR', 703, 737], kR2=['haR', 684, 850], seil=['saum', 410, 690])
    P = Puppe('gloeckner', {n: [k[0], k[1] + RAND, k[2]] for n, k in K.items()}, [392 + RAND, 1252])
    def bein(m, n):
        # Unter dem Saum geht das Bein schwarz weiter
        x0, x1 = (248, 300) if n == 'fL' else (476, 530); hoch = poly((hh, w), o([(x0, 960), (x1, 960), (x1 + 2, 1130), (x0, 1130)])); al = np.maximum(a * m, hoch * (m < .5)); P.teil(n, b * m[..., None], al, n)
    bein(beinL, 'fL'); bein(beinR, 'fR')
    # Gewand: Löcher hinter Kopf und Fingern schwarz und in Stofffarbe gefüllt
    koerper = a * (1 - alle); loch = np.maximum(p([(318, 200), (452, 200), (478, 250), (478, 300), (430, 350), (346, 350), (290, 300), (290, 250)]), p([(530, 850), (566, 850), (584, 1000), (592, 1050), (530, 1050)]) ); rgb = b * (1 - alle[..., None]); st = np.median(b[870:1000, 480 + RAND:506 + RAND].reshape(-1, 3), 0); hand = (alle > .02) & (Y > 830) & (X > 500 + RAND); rgb[hand] = st
    koerper = np.maximum(koerper, loch * (alle > .02)); koerper = np.maximum(koerper, nd.binary_closing(koerper > .5, iterations=1) * koerper)
    def gewand(X, Y): q = stufe(540, 700, Y); s = stufe(690, 1150, Y); z = stufe(0, 1, 1 - np.abs(X - RAND - 410) / 48) * stufe(700, 780, Y) * (Y < 1000); return dict(rumpf=1 - q, becken=q * (1 - s) * (1 - z), saum=q * s * (1 - z), seil=q * z)
    P.teil('gewand', rgb, koerper, gewand)
    def arm(m, S, ks, n):
        dicht = np.clip(1 - sum(ks), 0, 1); al = a * m * dicht
        # Schulter unter dem Kragen weiterführen, damit beim Heben keine Lücke entsteht
        ball = np.clip(26 - (np.hypot(X - S[0] - RAND, Y - S[1]) - 45), 0, 1) * (al < .5) * (a > .9); haut = np.array([46., 44, 40]); P.teil(n, b * al[..., None] ** .0 * (1 - ball[..., None]) + haut * ball[..., None], np.maximum(al, ball), kette(('oa' + n[-1], 598, 46), ('ua' + n[-1], 836, 16), ('ha' + n[-1], 0, 0)))
    arm(armL, (205, 352), ket[:1], 'armL'); arm(armR, (586, 352), ket[1:], 'armR')
    for n, m, q in (('kL', ket[0], armL), ('kR', ket[1], armR), ('kR2', ket[2], armR)): P.teil(n, b, a * m * q, n)
    P.teil('kragen', rgb, koerper * (1 - stufe(500, 560, Y)), gewand)
    P.teil('kopf', b, a * kopf, 'kopf'); P.fertig()

def koenigin():
    b = lies('koenigin-ganz-2.png'); a = cv2.imread(H + '/maske_koenigin.png', 0).astype('f') / 255; hh, w = a.shape; Y, X = np.mgrid[:hh, :w].astype('f'); hell = b.max(2); p = lambda *P, weich=.8: poly((hh, w), *P, weich=weich)
    dunkel = 1 - stufe(34, 72, hell); weiss = stufe(105, 150, hell); schwarz = np.median(b[860:1000, 400:425].reshape(-1, 3), 0)
    K = dict(becken=[None, 425, 520], saum=['becken', 420, 640], rumpf=['becken', 425, 510], kopf=['rumpf', 405, 318], oaL=['rumpf', 352, 368], uaL=['oaL', 322, 476], haL=['uaL', 292, 392], oaR=['rumpf', 474, 380], uaR=['oaR', 497, 505], haR=['uaR', 522, 586], hL=['kopf', 352, 330], hL2=['hL', 300, 450], hR=['kopf', 462, 330], hR2=['hR', 492, 440])
    P = Puppe('koenigin', K, [400, 1228])
    # Haar hinter dem Körper
    hL = p([(352, 250), (352, 330), (322, 385), (290, 440), (235, 500), (218, 560), (262, 566), (322, 582), (356, 556), (400, 500), (420, 330), (400, 250)]); hR = p([(448, 250), (470, 262), (468, 330), (492, 420), (520, 470), (538, 530), (534, 552), (508, 545), (480, 500), (440, 400)])
    haarL = np.maximum(hL * np.maximum(dunkel, np.clip((b[..., 2] - b[..., 1] - 12) / 20, 0, 1) * (X > 300)), p([(352, 300), (352, 330), (330, 380), (300, 450), (345, 500), (395, 500), (410, 320)])); haarR = np.maximum(hR * np.maximum(dunkel, np.clip((b[..., 2] - b[..., 1] - 12) / 20, 0, 1)), p([(440, 300), (464, 320), (490, 440), (470, 460), (440, 400)]))
    def lang(k1, k2, y): return lambda X, Y: (lambda q, s: {'kopf': 1 - q, k1: q * (1 - s), k2: q * s})(stufe(270, 360, Y), stufe(y, 540, Y))
    rot = nd.binary_dilation(b[..., 2] - b[..., 1] > 25, iterations=1); gl = b.copy(); gl[(X > 300) & (Y < 505) & ~(rot & (X < 352) & (Y > 300))] = schwarz; gr = b.copy(); gr[(Y < 460) & ~rot] = schwarz; gr[(X < 462)] = schwarz
    P.teil('haarL', gl, haarL, lang('hL', 'hL2', 380)); P.teil('haarR', gr, haarR, lang('hR', 'hR2', 380))
    # Kleid
    kleid = p([(386, 306), (420, 312), (424, 336), (452, 352), (478, 366), (486, 402), (478, 440), (480, 495), (500, 560), (512, 640), (522, 700), (534, 780), (549, 870), (562, 960), (590, 1020), (622, 1072), (648, 1130), (694, 1204), (690, 1220), (600, 1212), (480, 1204), (452, 1208), (425, 1231), (300, 1230), (240, 1222), (180, 1228), (40, 1206), (14, 1174), (50, 1130), (84, 1082), (114, 1050), (150, 1000), (180, 950), (214, 900), (249, 830), (279, 760), (302, 690), (314, 650), (334, 610), (354, 560), (380, 512), (392, 484), (372, 430), (350, 420), (334, 352), (372, 338), (380, 310)], weich=1.0)
    rgb = b.copy(); scherbe = nd.binary_dilation((hell > 62) & (Y > 795) & (kleid > .1), iterations=4) & ~((np.abs(b[..., 2] - b[..., 1]) > 30)); 
    rgb[scherbe & (kleid > .02)] = schwarz; rgb[(Y > 960) & (hell > 26) & (b[..., 2] - b[..., 1] < 30)] = schwarz
    rgb[(Y < 500) & (hell > 90) & (Y > 320)] = schwarz
    def gew(X, Y): q = stufe(470, 580, Y); s = stufe(600, 1180, Y); return dict(rumpf=1 - q, becken=q * (1 - s), saum=q * s)
    P.teil('kleid', rgb, kleid, gew)
    # Scherben am Saum, jede für sich
    keime = [(340, 870), (377, 955), (188, 985), (195, 1060), (270, 1070), (343, 1080), (290, 1170), (525, 1010), (563, 1115), (478, 1120), (90, 1120), (40, 1185), (357, 1225), (376, 737)]
    m = (hell > 50) & (np.abs(b[..., 2] - b[..., 1]) < 34); m = nd.binary_opening(nd.binary_closing(m, iterations=1), iterations=1); L, n = nd.label(m); schon = set(); N = 0
    for (x, y) in keime:
        l = L[y, x]
        if l == 0: f = L[y - 12:y + 13, x - 12:x + 13]; f = f[f > 0]; l = np.bincount(f).argmax() if len(f) else 0
        if l == 0 or l in schon: print('Scherbe', x, y, 'fehlt'); continue
        schon.add(l); q = L == l
        if q.sum() > 40000: print('Scherbe', x, y, 'zu groß', q.sum()); continue
        pk = np.argwhere(q)[:, ::-1].astype('i4'); hu = cv2.convexHull(pk)[:, 0]; M = cv2.moments(hu.reshape(-1, 1, 2)); cx, cy = M['m10'] / M['m00'], M['m01'] / M['m00']; N += 1; kn = f's{N}'; P.k[kn] = ['saum', round(cx), round(cy)]; P.namen.append(kn); P.teil(kn, b, cv2.GaussianBlur(cv2.fillPoly(np.zeros((hh, w), 'u1'), [hu], 255), (0, 0), .7).astype('f') / 255, kn, 400)
    for z in ([(590, 1120), (606, 1124), (640, 1160), (686, 1204), (688, 1226), (662, 1224), (612, 1190), (594, 1150)], [(632, 1083), (700, 1126), (767, 1186), (767, 1214), (740, 1214), (690, 1196), (640, 1152)], [(581, 1050), (610, 1078), (632, 1106), (632, 1134), (608, 1108)], [(110, 1216), (130, 1180), (163, 1162), (181, 1181), (162, 1222), (141, 1254), (114, 1250)], [(174, 1165), (188, 1152), (188, 1146), (208, 1117), (229, 1158), (176, 1229)], [(38, 1226), (102, 1192), (118, 1206), (108, 1220), (62, 1235)]):
        N += 1; kn = f's{N}'; z = np.array(z, 'i4'); P.k[kn] = ['saum', int(z[:, 0].mean()), int(z[:, 1].mean())]; P.namen.append(kn); P.teil(kn, b, p(z, weich=.7), kn, 400)
    # Arme
    aR = p([(474, 372), (492, 415), (508, 470), (520, 545), (546, 566), (538, 588), (546, 628), (540, 664), (518, 648), (516, 590), (506, 590), (496, 520), (478, 470)]); al = np.where((X > 512) & (Y > 583), np.maximum(aR * stufe(128, 168, hell), aR * p([(520, 584), (536, 584), (545, 626), (540, 655), (530, 640)])), aR)
    P.teil('armR', b, al, kette(('oaR', 500, 26), ('uaR', 584, 8), ('haR', 0, 0)))
    aL = p([(262, 402), (276, 384), (306, 382), (314, 392), (320, 398), (336, 350), (362, 346), (378, 380), (376, 430), (348, 478), (320, 488), (296, 462), (284, 430)]); hd = p([(246, 322), (280, 312), (296, 318), (312, 328), (306, 366), (310, 392), (292, 408), (278, 392), (252, 362)]) * np.maximum(weiss, p([(262, 352), (300, 350), (307, 372), (304, 396), (288, 404)])); al = np.maximum(aL * (X < 400), hd); g = b.copy(); g[(aL > .5) & (hd < .5) & (hell > 80)] = schwarz
    def armL(X, Y): u = stufe(334, 312, X + (Y - 430) * .25) * (Y < 500); h_ = stufe(404, 388, Y) * (X < 316); return dict(oaL=1 - u, uaL=u * (1 - h_), haL=u * h_)
    P.teil('armL', g, al, armL)
    # Kopf ohne die gezeichnete Krone: Scheitel schwarz ergänzt, darüber schweben die Scherben aus der Nahaufnahme
    kpf = p([(352, 262), (356, 226), (374, 204), (408, 196), (442, 206), (456, 228), (459, 262), (458, 330), (448, 344), (440, 300), (418, 314), (404, 318), (384, 304), (386, 330), (364, 352), (350, 336)]); g = b.copy(); krone = (Y < 246) & (hell > 40) & ~((X > 384) & (X < 446) & (Y > 236)); g[nd.binary_dilation(krone, iterations=2) & (Y < 247)] = schwarz; g[(X < 368) & (Y < 280) & (hell > 90)] = schwarz; g[(X > 455) & (Y < 280) & (hell > 90) & (b[..., 1] > 80)] = schwarz
    P.teil('kopf', g, kpf, 'kopf')
    nah = lies('koenigin-nah.png'); Z = [[(50, 141), (105, 184), (121, 271), (90, 256)], [(84, 0), (100, 0), (147, 80), (181, 172), (164, 219), (108, 130)], [(210, 0), (244, 0), (270, 108), (305, 186), (262, 244), (204, 126)], [(338, 0), (352, 0), (386, 44), (417, 37), (437, 128), (386, 241), (328, 150)], [(540, 0), (550, 0), (556, 108), (487, 234), (464, 146)], [(655, 0), (664, 0), (650, 92), (584, 229), (578, 132)], [(705, 99), (675, 182), (630, 245), (640, 160)]]; f = .30
    for i, z in enumerate(Z):
        z = np.array(z, 'f'); al = cv2.GaussianBlur(cv2.fillPoly(np.zeros(nah.shape[:2], 'u1'), [z.astype('i4')], 255), (0, 0), .8).astype('f') / 255; mx = z[:, 0].mean(); r = (mx - 385) / 320; zx, zy = 407 + r * 62, 214 + 34 * r * r + (0 if i % 6 else 8)
        A = np.array([[f, 0, zx - mx * f], [0, f, zy - 240 * f]], 'f'); kl = lambda q: cv2.warpAffine(cv2.GaussianBlur(q, (0, 0), 1.3), A, (w, hh), flags=cv2.INTER_AREA); al2 = kl(al); rgb2 = kl(nah * al[..., None]) / np.maximum(al2, .02)[..., None]
        kn = f'z{i}'; P.k[kn] = ['kopf', round(zx), round(zy)]; P.namen.append(kn); P.teil(kn, rgb2 * 1.25 + 12, al2, kn, 200)
    P.fertig()
def spiegel():
    """Rahmen aus koenigin-ganz-1.png: jede Seite einmal frei von Scherben, daraus gespiegelt. Das Glas malt spiegel.ts, damit es Risse bekommen kann."""
    b = lies('koenigin-ganz-1.png'); M = 388; hh, w = b.shape[:2]; g = b[:, ::-1].copy(); g = np.roll(g, 2 * M - (w - 1), 1); X = np.mgrid[:hh, :w][1]; Y = np.mgrid[:hh, :w][0]
    # rechts sind Rahmen und Ecken frei bis y 840, darunter links
    r = np.where((X >= M)[..., None], b, g); l = np.where((X <= M)[..., None], b, g); k = stufe(830, 850, Y.astype('f'))[..., None]; f = r * (1 - k) + l * k
    aussen = poly((hh, w), [(388, 6), (440, 38), (500, 52), (560, 86), (600, 140), (690, 150), (694, 205), (672, 240), (690, 300), (690, 420), (706, 500), (690, 600), (692, 760), (706, 830), (690, 930), (712, 1010), (712, 1046), (64, 1046), (64, 1010), (86, 930), (70, 830), (84, 760), (86, 600), (70, 500), (86, 420), (86, 300), (104, 240), (82, 205), (86, 150), (176, 140), (216, 86), (276, 52), (336, 38)])
    innen = poly((hh, w), [(388, 108), (450, 92), (520, 118), (570, 160), (590, 212), (618, 214), (618, 988), (158, 988), (158, 214), (186, 212), (206, 160), (256, 118), (326, 92)])
    f[858:968] = f[738:848]  # hier liegt links wie rechts eine Scherbe davor
    # Bodenleiste läuft hinter dem Kleid durch
    st = b[985:1046, 92:150]; f[985:1046, 150:627] = np.tile(np.concatenate([st, st[:, ::-1]], 1), (1, 5, 1))[:, :477]
    cv2.imwrite(R + 'assets/p_spiegel_rahmen.webp', np.clip(np.dstack([f, np.clip(aussen - innen, 0, 1) * 255])[0:1036, 60:718], 0, 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 92])
gloeckner(); koenigin(); spiegel()
