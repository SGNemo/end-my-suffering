"""Die Gefährten: schneidet die Ganzkörperbilder des Auftraggebers aus und macht sie beweglich. Nichts wird nachgezeichnet, nur ausgeschnitten, zerlegt und beleuchtet.
python3 bauen.py <ordner mit <id>_ganz.jpg> [id,…]  (dazu <id>_nah.jpg für assets/p_<id>.webp) schreibt assets/p_gef_<id>.webp (Lagen untereinander), assets/p_gef_<id>_l.webp (R: was leuchtet, G: wann es beim Aufladen angeht, B: was flackert)
und src/game/gefaehrten/<id>.json (Netz mit Knochengewichten). Alle Punkte unten gelten für das Bild auf 1344 × 756. Braucht numpy, scipy, opencv."""
import cv2, json, os, sys, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from fell import fell
R = os.path.dirname(os.path.abspath(__file__)) + '/../../../'; W, H = 1344, 756; Y, X = np.mgrid[:H, :W]
# Umriss für die beiden Bilder, deren Hintergrund der Figur zu ähnlich ist (in 2000stel der Bildbreite), sonst genügt Fluten vom Rand
UMRISS = dict(
  egel=[(137,1040),(175,1010),(215,960),(280,890),(370,835),(470,800),(560,787),(650,790),(760,815),(880,848),(1000,862),(1110,855),(1180,838),(1220,800),(1245,745),(1245,680),(1215,600),(1175,500),(1155,420),(1150,340),(1170,260),(1210,190),(1270,135),(1350,100),(1440,88),(1530,97),(1600,120),(1660,160),(1700,215),(1740,240),(1746,275),(1732,315),(1690,342),(1658,334),(1650,308),(1600,308),(1560,300),(1500,268),(1440,262),(1390,290),(1362,330),(1360,400),(1385,470),(1440,560),(1475,640),(1500,720),(1498,820),(1470,920),(1410,990),(1320,1040),(1200,1055),(1060,1047),(900,1028),(780,1008),(700,982),(600,965),(480,960),(390,985),(335,1015),(355,1045),(240,1062)],
  kroete=[(225,770),(235,730),(290,700),(330,690),(322,600),(345,540),(375,490),(440,470),(450,420),(478,400),(465,310),(490,288),(530,300),(560,330),(620,295),(605,255),(630,235),(665,262),(725,245),(705,150),(720,120),(770,110),(800,130),(835,230),(850,160),(885,165),(890,210),(930,185),(980,200),(1000,110),(1040,93),(1080,120),(1080,200),(1130,190),(1135,145),(1160,138),(1180,150),(1180,185),(1230,168),(1330,185),(1370,175),(1430,175),(1500,200),(1560,185),(1610,195),(1650,230),(1650,270),(1700,310),(1728,400),(1715,460),(1640,525),(1560,610),(1440,690),(1440,740),(1490,830),(1520,900),(1590,935),(1650,975),(1640,985),(1560,980),(1550,1000),(1480,990),(1440,975),(1340,985),(1330,965),(1365,925),(1330,860),(1295,790),(1200,850),(1110,890),(1135,935),(1240,985),(1325,1030),(1320,1045),(1250,1040),(1220,1075),(1150,1060),(1100,1040),(1000,1045),(975,1010),(945,965),(850,940),(700,935),(600,905),(500,935),(610,990),(610,1003),(520,990),(575,1030),(560,1045),(480,1020),(400,1000),(400,1040),(380,1047),(340,1020),(275,970),(250,880),(235,820)])
LOCH = dict(wolf=[(570, 520), (330, 600), (640, 600), (775, 560), (912, 366), (911, 420), (911, 452), (910, 480), (290, 480), (296, 430)], knecht=[(730, 450), (625, 650), (730, 640), (735, 600), (708, 668), (713, 676), (700, 660)], priesterin=[(738, 295), (645, 340), (744, 260)], irrlicht=[(672, 70), (720, 150), (760, 200), (671, 15), (824, 311), (824, 368), (822, 425), (811, 483), (800, 538), (792, 603), (756, 158), (795, 193), (822, 250), (726, 112)])
SCHNAUZE = [(1050, 304), (1062, 308), (1075, 313), (1090, 320), (1108, 326), (1128, 329), (1150, 329)]
MAUL = [(836, 325), (890, 323), (905, 316), (960, 303), (1000, 299), (1080, 290), (1130, 286), (1150, 291), (1165, 284)]
KETTE = [(690, 88), (745, 160), (800, 212), (824, 290), (824, 370), (818, 440), (804, 520), (790, 610), (796, 678)]
WURM = [(160, 690), (240, 615), (370, 585), (520, 605), (660, 630), (800, 622), (900, 562), (930, 470), (900, 370), (850, 280), (850, 180), (910, 110), (1000, 100), (1080, 135), (1150, 190)]
kette = lambda n, P, an='': {f'{n}{i}': [f'{n}{i-1}' if i else an, *P[i], *P[i + 1]] for i in range(len(P) - 1)}
F = dict(
  egel=dict(raus=(90, 50, 1185, 722), mass=.62, fuss=(740, 700), knochen=kette('k', WURM)),
  priesterin=dict(raus=(448, 22, 812, 742), mass=.9, fuss=(675, 728), knochen=dict(saum=['', 590, 690, 750, 700], rock=['', 680, 640, 680, 420], rumpf=['', 680, 350, 685, 225], kopf=['rumpf', 688, 205, 690, 130], schirm=['rumpf', 765, 295, 560, 110], arm=['rumpf', 625, 250, 643, 420], hand=['arm', 643, 425, 652, 485], haar=['rumpf', 604, 285, 604, 345], zug=['saum', 540, 675, 465, 706])),
  knecht=dict(raus=(515, 38, 875, 738), mass=.9, fuss=(655, 715), knochen=dict(fuss=['', 580, 712, 635, 715], fuss2=['', 650, 690, 720, 695], bein=['', 640, 690, 650, 460], rumpf=['', 640, 400, 632, 190], kopf=['rumpf', 640, 150, 655, 80], mantel=['rumpf', 610, 420, 555, 600], schoss=['rumpf', 695, 420, 712, 610], unterarm=['rumpf', 645, 292, 745, 300], beil=['unterarm', 758, 305, 752, 700])),
  kroete=dict(raus=(160, 58, 1175, 725), mass=.66, fuss=(800, 690), knochen=dict(rumpf=['', 330, 330, 700, 330], kopf=['rumpf', 800, 240, 1110, 240], kiefer=['kopf', 842, 335, 1130, 320], vorn=['', 650, 600, 860, 695], arm=['rumpf', 610, 380, 630, 540], hinten=['', 235, 620, 375, 690], knie=['', 300, 480, 380, 570], fern=['', 960, 560, 1080, 645])),
  irrlicht=dict(raus=(520, 0, 845, 700), mass=.9, fuss=(672, 640), knochen=dict(ring=['', 672, 30, 672, 88], laterne=['ring', 672, 120, 672, 590], flamme=['laterne', 672, 432, 672, 330], **kette('g', KETTE, 'laterne'))))

q_ = lambda e, *P: [e, *(round(v * .672) for v in P)]  # Knochen des Wolfs in 2000stel
F['wolf'] = dict(raus=(132, 92, 1186, 716), mass=.66, fuss=(640, 700), knochen=dict(
  rumpf=q_('', 560, 400, 1150, 410), hals=q_('rumpf', 1210, 420, 1370, 370), kopf=q_('hals', 1450, 320, 1720, 440), kiefer=q_('kopf', 1562, 460, 1700, 505), schwanz=q_('rumpf', 480, 390, 395, 590), spitze=q_('schwanz', 385, 610, 225, 850),
  hoberN=q_('rumpf', 540, 500, 410, 800), hunterN=q_('hoberN', 392, 830, 392, 990), hpfoteN=q_('hunterN', 395, 1015, 460, 1030), hoberF=q_('rumpf', 690, 560, 590, 820), hunterF=q_('hoberF', 590, 850, 665, 985), hpfoteF=q_('hunterF', 670, 1000, 735, 1012),
  voberN=q_('rumpf', 1090, 520, 1075, 740), vunterN=q_('voberN', 1075, 770, 1082, 990), vpfoteN=q_('vunterN', 1095, 1015, 1170, 1035), voberF=q_('rumpf', 1185, 600, 1185, 760), vunterF=q_('voberF', 1190, 790, 1235, 980), vpfoteF=q_('vunterF', 1250, 1000, 1335, 1018),
  kette1=q_('hals', 1355, 540, 1355, 640), kette2=q_('kette1', 1355, 650, 1355, 750)))

poly = lambda P: cv2.fillPoly(np.zeros((H, W), 'u1'), [np.round(np.array(P)).astype('i4')], 255) > 0
scheibe = lambda r: cv2.getStructuringElement(2, (2 * r + 1,) * 2)
weich = lambda m, s: cv2.GaussianBlur(m.astype('f'), (0, 0), s)

def maske(n, b):
    f = cv2.bilateralFilter(b, 7, 18, 5); m = np.zeros((H + 2, W + 2), 'u1'); flut = lambda x, y, t: m[y + 1, x + 1] == 0 and cv2.floodFill(f.copy(), m, (int(x), int(y)), 0, (t,) * 3, (t,) * 3, 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    if n in UMRISS:
        p = poly(np.array(UMRISS[n]) * .672).astype('u1'); innen, fern = cv2.erode(p, scheibe(9)), cv2.dilate(p, scheibe(9)); m[1:-1, 1:-1][(innen > 0) | (fern == 0)] = 1
        if n == 'egel': m[1:-1, 1:-1][poly([(1085, 205), (1110, 160), (1160, 150), (1175, 190), (1150, 228), (1116, 226), (1110, 208)])] = 1
        for y, x in np.argwhere((cv2.dilate((fern == 0).astype('u1'), scheibe(1)) > 0) & (fern > 0))[::3]: flut(x, y, 3 if n == 'egel' else 4)
        a = (fern > 0) & (m[1:-1, 1:-1] != 255)
        if n == 'egel': a &= ~poly([(1146, 222), (1165, 192), (1172, 176), (1230, 178), (1230, 300), (1060, 300), (1086, 212), (1112, 212), (1122, 223)]); a |= poly([(1085, 205), (1110, 160), (1160, 150), (1171, 176), (1165, 191), (1146, 221), (1122, 222), (1112, 206)])
        a = cv2.morphologyEx(cv2.morphologyEx(a.astype('u1'), cv2.MORPH_OPEN, scheibe(2)), cv2.MORPH_CLOSE, scheibe(2))
    else:
        t = 3 if n == 'priesterin' else 4
        for x in range(0, W, 40): [flut(x, y, t) for y in (1, H - 2)]
        for y in range(0, H, 40): [flut(x, y, t) for x in (1, W - 2)]
        for x, y in LOCH[n]: flut(x, y, 6)
        a = (m[1:-1, 1:-1] != 255).astype('u1')
        if n == 'wolf': a[(b.min(2) > 128) & (X > 893) & (X < 930) & (Y > 352) & (Y < 512)] = 0; a[(b.min(2) > 105) & (cv2.erode((b.min(2) > 60).astype('u1'), scheibe(9)) > 0)] = 0
        # Bodenschatten im Bild: glatt und grau
        if n == 'knecht': a[(Y > 690) & (X < 567)] = 0; a[(Y > 700) & (X > 641) & (X < 736)] = 0; a[(Y > 717) & (X > 760) & (X < 846)] = 0; a[(Y > 718) & (X > 852)] = 0; a[(Y > 640) & (X > 612) & (X < 638) & (b.max(2) > 45) & (Y < 690)] = 0
        if n == 'priesterin': a[(Y > 700) & (b.min(2) > 70)] = 0; a[(X > 759) & (Y > 690)] = 0; a[Y > 738] = 0
        a = cv2.morphologyEx(a, cv2.MORPH_OPEN, scheibe(1))
    _, l, st, _ = cv2.connectedComponentsWithStats(a); a = (l == 1 + np.argmax(st[1:, 4])).astype('f'); a = weich(a, .8); a = np.clip((a - .42) / .5, 0, 1)
    if n == 'irrlicht': a *= np.clip((Y - 2) / 30, 0, 1)
    return a

def lagen(n, b, a):
    """Von hinten nach vorn: (Farbe, Deckung, erlaubte Knochen oder None)."""
    if n == 'kroete':
        unten = poly(MAUL + [(1165, 480), (860, 480), (800, 430), (795, 360)]); u = weich(unten, .8); o = np.maximum(1 - u, 0)
        rachen = poly([(845, 322), (905, 300), (1000, 280), (1120, 268), (1135, 300), (1100, 330), (980, 345), (880, 340)]); tief = np.zeros_like(b); tief[:] = (16, 14, 9)
        kief = a * u; oben = a * np.where(poly(MAUL + [(1165, 480), (900, 480), (870, 420), (850, 360)]), 1 - u, 1)
        return [(tief, weich(rachen, 2) * a, ['kopf']), (b, kief, ['kiefer', 'rumpf', 'kopf']), (b, oben, [k for k in F[n]['knochen'] if k != 'kiefer'])]
    if n == 'wolf':
        unten = poly(SCHNAUZE + [(1165, 334), (1165, 360), (1060, 360), (1030, 338), (1034, 316)]); u = weich(unten, .6); rachen = poly([(1048, 303), (1080, 298), (1130, 310), (1136, 326), (1110, 330), (1075, 322)]); tief = np.zeros_like(b); tief[:] = (12, 8, 26)
        return [(tief, weich(rachen, 1.2) * a, ['kopf']), (b, a * u, ['kiefer', 'kopf']), (b, a * (1 - np.where(X > 1052, u, 0)), [k for k in F[n]['knochen'] if k != 'kiefer'])]
    if n == 'knecht':
        arm = poly([(652, 262), (672, 262), (700, 262), (712, 252), (760, 265), (805, 290), (880, 520), (880, 740), (735, 740), (719, 702), (719, 640), (742, 600), (745, 345), (728, 332), (700, 327), (668, 315), (648, 302)]); frei = poly([(662, 268), (700, 262), (712, 252), (760, 265), (805, 290), (880, 520), (880, 740), (735, 740), (721, 698), (721, 640), (738, 600), (738, 345), (730, 330), (700, 325), (672, 312)])
        fuellen = frei & (X < 716) & (a > .02); hinten = cv2.inpaint(b, cv2.dilate(fuellen.astype('u1') * 255, scheibe(2)), 9, cv2.INPAINT_TELEA); ha = np.where(frei & ~(poly([(655, 230), (700, 235), (716, 262), (712, 330), (655, 330)])), 0, a)
        return [(hinten, ha, [k for k in F[n]['knochen'] if k not in ('unterarm', 'beil')]), (b, a * weich(arm, .7), ['unterarm', 'beil', 'rumpf'])]
    return [(b, a, None)]

def strich(P, d, s): m = np.zeros((H, W), 'f'); cv2.polylines(m, [np.array(P, 'i4')], False, 1, d, cv2.LINE_AA); return weich(m, s)
def entlang(P):
    """Anteil 0..1 entlang einer Linie, für jeden Bildpunkt der nächste Ort."""
    P = np.array(P, 'f'); L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; best = np.full((H, W), 1e9); s = np.zeros((H, W))
    for i in range(len(P) - 1):
        d = P[i + 1] - P[i]; u = np.clip(((X - P[i][0]) * d[0] + (Y - P[i][1]) * d[1]) / (d @ d), 0, 1); q = np.hypot(X - P[i][0] - u * d[0], Y - P[i][1] - u * d[1]); m = q < best; best[m] = q[m]; s[m] = (L[i] + u * (L[i + 1] - L[i]))[m]
    return s / L[-1]

def leuchten(n, bild, a):
    b, g, r = bild.astype('f').transpose(2, 0, 1); null = np.zeros((H, W), 'f'); k = lambda q, u, o: np.clip((q - u) / (o - u), 0, 1)
    if n == 'egel': m = k(r - 1.6 * g, 25, 90) * (X > 690) * (Y > 330) * (cv2.erode((a > .5).astype('u1'), scheibe(7)) > 0); return m, .06 + .94 * entlang([(700, 690), (800, 680), (900, 640), (960, 560), (965, 470), (930, 390)]), m
    if n == 'wolf':
        hell = bild.min(2).astype('f'); auge = weich(poly([(1050, 232), (1084, 232), (1084, 252), (1050, 252)]), 1) * k(hell, 90, 190); ruecken = [(150, 560), (165, 490), (240, 370), (290, 270), (420, 200), (640, 208), (760, 175), (860, 180), (960, 165), (1020, 105), (1100, 225), (1165, 300)]
        m = np.maximum(auge, k(hell, 95, 190) * np.where((Y > 330) & (X > 330), .45, 1)); return m, np.where(auge > .02, 0, .04 + .94 * entlang(ruecken)), null
    if n == 'kroete':
        m = k(g - 1.35 * r, 14, 60); _, l = cv2.connectedComponents((weich(m, 3) > .06).astype('u1')); o = null.copy()
        for i in range(1, l.max() + 1): q = l == i; o[q] = np.clip(.05 + .95 * (X[q].min() - 230) / 800, .05, 1)
        o[poly([(915, 165), (1005, 165), (1005, 215), (915, 215)])] = 0; return m, o, null
    if n == 'knecht':
        e = weich(poly([(838, 535), (870, 600), (872, 660), (850, 724), (836, 716), (846, 660), (842, 600)]), 1); auge = weich(poly([(664, 96), (686, 96), (686, 114), (664, 112)]), 1) * k(r - g, 20, 70); m = np.maximum(e * k(r, 90, 190), auge); return m, np.where(X > 800, .05 + .95 * (725 - Y) / 190, 0), null
    if n == 'irrlicht':
        fl = weich(poly([(628, 285), (716, 285), (722, 440), (622, 445)]), 5) * k(g - 1.12 * r, 14, 70); glied = (entlang(KETTE)); m = weich(poly([(686, 80), (712, 92), (815, 195), (838, 260), (842, 480), (812, 690), (775, 690), (785, 500), (808, 440), (808, 235), (690, 105)]), 1) * k(np.maximum(r, g), 45, 110) * .8
        return np.maximum(fl, np.where(fl > .02, 0, m)), np.where(fl > .02, 0, .04 + .96 * np.floor(glied * 13) / 13), (fl > .02) * k(440 - Y, 0, 110).astype('f')
    NABE = (608, 123); RIPPEN = [[(607, 238), (600, 210), (588, 165)], [(540, 278), (541, 230), (545, 180), (572, 158)], [(490, 262), (500, 200), (525, 158), (565, 133)], [(545, 92), (583, 104)], [(600, 72), (602, 88)], [(655, 52), (640, 72)], [(752, 103), (710, 90), (665, 85), (640, 93)]]
    auge = weich(poly([(674, 142), (712, 142), (712, 158), (674, 156)]), 1) * k(b - r, 30, 90); funke = k(b - 1.2 * r, 40, 110) * (Y < 290) * (X < 800) * (auge < .02); m = np.maximum(auge, funke); o = np.where(auge > .02, 0, .02)
    for i, P in enumerate(RIPPEN): q = np.maximum(strich(P + [NABE], 1, .8) * 1.7, strich(P + [NABE], 3, 5) * .55); q = q * (1 - poly([(632, 130), (650, 108), (690, 96), (725, 130), (725, 260), (625, 260)])); s = q > np.maximum(m, .03); o[s] = ((i + 1 - .7 * entlang(P + [NABE])) / len(RIPPEN))[s]; m = np.maximum(m, q)
    return np.clip(m, 0, 1), np.clip(o, 0, 1), null

def netz(n, al, erlaubt, S):
    """Gitter über die Lage, Gewicht nach dem Weg durch den Körper statt Luftlinie."""
    x0, y0, x1, y1 = F[n]['raus']; nx, ny = int(np.ceil((x1 - x0) / S)) + 1, int(np.ceil((y1 - y0) / S)) + 1; fest = cv2.dilate((al > .03).astype('u1'), scheibe(2)); q = lambda i, j: fest[min(H - 1, max(0, int(y0 + j * S))), min(W - 1, max(0, int(x0 + i * S)))]
    zellen = [(i, j) for j in range(ny - 1) for i in range(nx - 1) if fest[int(y0 + j * S):int(y0 + (j + 1) * S) + 1, int(x0 + i * S):int(x0 + (i + 1) * S) + 1].any()]; idx = {}
    for i, j in zellen:
        for p in ((i, j), (i + 1, j), (i, j + 1), (i + 1, j + 1)): idx.setdefault(p, len(idx))
    P = np.array([(x0 + i * S, y0 + j * S) for i, j in idx], 'f'); zs = set(zellen); A, B, D = [], [], []
    for (i, j), k in idx.items():
        for di, dj in ((1, 0), (0, 1), (1, 1), (1, -1)):
            m = idx.get((i + di, j + dj)); z = {(1, 0): [(i, j), (i, j - 1)], (0, 1): [(i, j), (i - 1, j)], (1, 1): [(i, j)], (1, -1): [(i, j - 1)]}[(di, dj)]
            if m is not None and any(c in zs for c in z): A.append(k); B.append(m); D.append(np.hypot(di, dj) * S)
    G = coo_matrix((D, (A, B)), (len(P), len(P))).tocsr(); K = F[n]['knochen']; namen = list(K); d = np.full((len(namen), len(P)), 1e6)
    for z, k in enumerate(namen):
        if erlaubt and k not in erlaubt: continue
        _, ax, ay, bx, by = K[k]; v = np.array([bx - ax, by - ay], 'f'); u = np.clip(((P - (ax, ay)) @ v) / (v @ v), 0, 1); L = np.hypot(*(P - (ax, ay) - u[:, None] * v).T); nah = np.where(L <= max(S * 1.1, L.min() + 1))[0]
        D_ = dijkstra(G, False, nah); d[z] = (D_ + L[nah][:, None]).min(0); d[z][~np.isfinite(d[z])] = L[~np.isfinite(d[z])] * 3
    if n == 'irrlicht':
        an = poly([(680, 78), (712, 90), (815, 190), (842, 250), (846, 700), (770, 700), (785, 500), (806, 440), (806, 232), (700, 110)])[np.clip(P[:, 1], 0, H - 1).astype(int), np.clip(P[:, 0], 0, W - 1).astype(int)]
        for z, k in enumerate(namen): d[z][an != (k[0] == 'g')] += 400
        d[namen.index('flamme')][~poly([(625, 285), (720, 285), (725, 445), (620, 445)])[P[:, 1].astype(int).clip(0, H - 1), P[:, 0].astype(int).clip(0, W - 1)]] += 300
    if n == 'priesterin':
        an = poly([(440, 0), (790, 0), (790, 110), (724, 128), (700, 104), (672, 104), (640, 128), (632, 200), (605, 250), (480, 300)])[P[:, 1].astype(int).clip(0, H - 1), P[:, 0].astype(int).clip(0, W - 1)]
        for z, k in enumerate(namen): d[z][an & (k != 'schirm')] += 90
    w = (1 / (d + 7)) ** (3 if n in ('egel', 'priesterin') else 3.6); w /= w.sum(0); I = np.argsort(-w, 0)[:4]; g = np.take_along_axis(w, I, 0); g /= g.sum(0)
    t = [k for i, j in zellen for k in (idx[(i, j)], idx[(i + 1, j)], idx[(i, j + 1)], idx[(i + 1, j)], idx[(i + 1, j + 1)], idx[(i, j + 1)])]
    return dict(v=[int(round(c)) for p in P for c in (p[0] - x0, p[1] - y0)], t=t, b=I.T.flatten().tolist(), g=np.round(g.T * 100).astype(int).flatten().tolist())

def verfeinert(n, b, a, ordner):
    if n != 'wolf': return b
    v = cv2.imread(f'{ordner}/{n}_ganz.jpg'); return cv2.resize(fell(v, cv2.resize(a, (v.shape[1], v.shape[0])), 'ganz') * .74, (W, H), interpolation=cv2.INTER_AREA).astype('u1')

def baue(n, ordner):
    b = cv2.resize(cv2.imread(f'{ordner}/{n}_ganz.jpg'), (W, H), interpolation=cv2.INTER_AREA); a = maske(n, b); b = verfeinert(n, b, a, ordner); C = F[n]; x0, y0, x1, y1 = C['raus']; s = C['mass']; L = lagen(n, b, a); B_, H_ = round((x1 - x0) * s), round((y1 - y0) * s)
    klein = lambda q: cv2.resize(q[y0:y1, x0:x1], (B_, H_), interpolation=cv2.INTER_AREA); teile = []
    for f, al, _ in L:
        rand = cv2.erode((a > .9).astype('u1'), scheibe(2)); hell = np.clip((f.max(2).astype('f') - 80) / 60, 0, 1) * (1 - rand) * (n in ('priesterin', 'irrlicht')); f = f * (1 - .6 * hell[..., None]); teile.append(np.dstack([klein(f.astype('f')), klein(np.clip(al, 0, 1).astype('f')) * 255]))
    cv2.imwrite(R + f'assets/p_gef_{n}.webp', np.vstack(teile).clip(0, 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 90])
    m, o, z = leuchten(n, b, a); m = m * np.clip(a * 1.2, 0, 1); o = np.where(m > .03, o, 0).astype('f'); d = cv2.dilate(o, scheibe(14)); o = np.where(m > .03, o, d)  # auch der Hof um die Stelle weiß, wann er angeht
    q = lambda v: cv2.resize(klein(v.astype('f')), (B_ // 1, H_ // 1)) * 255
    cv2.imwrite(R + f'assets/p_gef_{n}_l.webp', np.dstack([q(z), q(o), q(m)]).clip(0, 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 88])
    N = [netz(n, al, e, 14 if s > .8 else 20) for _, al, e in L]
    json.dump(dict(w=x1 - x0, h=y1 - y0, null=[x0, y0], teile=len(L), fuss=[C['fuss'][0] - x0, C['fuss'][1] - y0], knochen={k: [e, ax - x0, ay - y0, bx - x0, by - y0] for k, (e, ax, ay, bx, by) in C['knochen'].items()}, lagen=N), open(R + f'src/game/gefaehrten/{n}.json', 'w'), separators=(',', ':'))
    print(n, B_, H_, [len(l['v']) // 2 for l in N]); return b, teile, (m, o)

def gesicht(n, ordner):
    """Nahaufnahme für Auswahl, Karte und Shop: nur ein Ausschnitt, der am Rand ins Dunkel ausläuft."""
    B = dict(egel=(300, 60, 2300, 1512), priesterin=(150, 300, 1650, 1900), knecht=(130, 60, 1630, 1660), kroete=(150, 60, 2350, 1512), irrlicht=(494, 0, 2194, 1512), wolf=(560, 0, 2260, 1512))[n]; b = cv2.imread(f'{ordner}/{n}_nah.jpg')
    if n == 'wolf':
        q = cv2.bilateralFilter(cv2.resize(b, (W, H), interpolation=cv2.INTER_AREA), 7, 18, 5); m = np.zeros((H + 2, W + 2), 'u1')
        for x, y in [(x, 1) for x in range(0, W, 30)] + [(W - 2, y) for y in range(0, H, 30)] + [(900, 750)]: cv2.floodFill(q.copy(), m, (x, y), 0, (4,) * 3, (4,) * 3, 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
        a = cv2.resize(weich(m[1:-1, 1:-1] != 255, .8), (b.shape[1], b.shape[0])); b = fell(b, a, 'nah'); b = (b * (a + (1 - a) * .42)[..., None]).astype('u1')  # Hintergrund dunkel wie bei den anderen
    b = b[B[1]:B[3], B[0]:B[2]]; h, w = b.shape[:2]; m = 420 / max(h, w); b = cv2.resize(b, None, fx=m, fy=m, interpolation=cv2.INTER_AREA); h, w = b.shape[:2]
    y, x = np.mgrid[:h, :w]; r = (np.abs(x / (w - 1) * 2 - 1) ** 2.6 + np.abs(y / (h - 1) * 2 - 1) ** 2.6) ** (1 / 2.6); a = np.clip((1 - r) / .42, 0, 1); a = a * a * (3 - 2 * a)
    for z in [n] + (['irrlichtG'] if n == 'irrlicht' else []): cv2.imwrite(R + f'assets/p_{z}.webp', np.dstack([b, a * 255]).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 88])

if __name__ == '__main__':
    os.makedirs(R + 'src/game/gefaehrten', exist_ok=True); proben = os.environ.get('PROBE')
    for n in (sys.argv[2].split(',') if len(sys.argv) > 2 else F):
        _, T, (m, o) = baue(n, sys.argv[1]); gesicht(n, sys.argv[1]); x0, y0, x1, y1 = F[n]['raus']
        if proben:
            v = np.hstack([t[..., :3] * t[..., 3:] / 255 + np.array([200, 60, 200]) * (1 - t[..., 3:] / 255) for t in T]); hs = np.dstack([o * 150, np.full_like(o, 255), m * 255]).clip(0, 255).astype('u1')[y0:y1, x0:x1]; g = cv2.resize(cv2.cvtColor(hs, cv2.COLOR_HSV2BGR), (T[0].shape[1], T[0].shape[0])); cv2.imwrite(f'{proben}/{n}_teile.jpg', np.hstack([v, g]))
