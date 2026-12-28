"""Eisenbänder des Eisernen Heinrich: je Pose und Band ein Flicken `ganz`, einer `bruch` und die Maske des Eisens (zum Glühen). Nichts nachgezeichnet: Die gesprungenen Bänder stammen aus seiner knienden Pose, das heile aus der stehenden, beide nur auf die Lage in der anderen Pose gezogen.
python3 baender.py [probe.png]   nach boss.py heinrich, liest assets/p_blatt_heinrich.webp und schreibt assets/p_heinrich_baender.webp und src/game/blatt/heinrich_baender.json.
Wandert eine Pose im Blatt (neue Pose in boss.json), verschieben sich die Ecken mit, sie stehen hier ab der linken oberen Ecke der Pose."""
import cv2, json, os, sys, numpy as np
R = os.path.dirname(os.path.abspath(__file__)) + '/../../../'; A = cv2.imread(R + 'assets/p_blatt_heinrich.webp', -1); J = json.load(open(R + 'src/game/blatt/heinrich.json'))['posen']
# Ecken des Bands (links oben, rechts oben, rechts unten, links unten) in Bildpunkten des Blatts ab der Pose; `teil`: Nur dieser Abschnitt (0 bis 1) ist zu sehen, den Rest verdeckt die Hand
E = json.loads('''{"k1": {"1": {"q": [[70.0, 125.6], [117.6, 125.6], [112.6, 145.6], [66.6, 144.4]]}, "2": {"q": [[63.2, 169.6], [111.2, 170.4], [110.0, 190.4], [62.6, 189.6]]}, "3": {"q": [[62.0, 206.4], [110.4, 206.4], [110.0, 226.0], [60.6, 224.4]]}},
 "k2": {"1": {"q": [[272.0, 132.4], [323.0, 126.0], [328.0, 145.0], [275.0, 151.6]]}, "2": {"q": [[279.0, 173.2], [336.4, 168.0], [344.0, 185.0], [289.6, 189.6]]}, "3": {"q": [[296.0, 201.0], [350.0, 195.6], [357.0, 212.0], [298.0, 217.0]]}},
 "r1": {"1": {"q": [[128.0, 130.4], [170.6, 124.0], [173.4, 141.6], [128.0, 149.0]]}, "2": {"q": [[161.4, 167.6], [176.6, 164.4], [182.0, 182.4], [167.4, 181.2]], "teil": [0.66, 1]}, "3": {"q": [[137.0, 203.0], [185.0, 196.4], [190.0, 212.0], [137.6, 216.0]]}},
 "r2": {"1": {"q": [[116.0, 127.0], [155.0, 124.0], [158.0, 145.0], [116.6, 146.0]]}, "2": {"q": [[118.0, 163.0], [162.0, 160.6], [167.0, 181.0], [127.0, 183.0]]}, "3": {"q": [[128.0, 189.6], [170.0, 190.0], [175.4, 205.0], [130.0, 206.0]]}},
 "a1": {"1": {"q": [[189.0, 126.0], [227.0, 110.0], [235.4, 127.6], [195.4, 143.0]]}, "2": {"q": [[200.0, 167.6], [241.4, 151.0], [242.6, 170.0], [208.0, 184.0]]}},
 "a2": {"1": {"q": [[169.6, 124.0], [199.0, 124.0], [202.4, 141.0], [170.0, 139.0]]}, "3": {"q": [[191.0, 191.6], [240.4, 189.0], [249.6, 199.6], [198.0, 207.0]]}},
 "m1": {"1": {"q": [[132.1, 125.1], [177.0, 124.2], [177.0, 141.2], [132.1, 142.5]]}, "2": {"q": [[132.1, 170.4], [177.0, 170.0], [176.5, 187.0], [132.1, 187.4]]}, "3": {"q": [[133.0, 197.9], [175.7, 197.0], [175.2, 214.0], [133.0, 215.3]]}},
 "l1": {"1": {"q": [[220.0, 134.0], [264.3, 128.4], [267.0, 147.4], [221.3, 151.8]]}, "2": {"q": [[226.0, 174.5], [271.3, 170.3], [277.0, 186.0], [231.7, 190.0]]}, "3": {"q": [[237.0, 202.3], [281.0, 199.0], [287.0, 215.0], [241.7, 218.5]]}},
 "l2": {"1": {"q": [[182.8, 130.7], [232.3, 124.0], [237.7, 142.8], [185.7, 149.0]]}, "2": {"q": [[191.5, 171.0], [245.7, 166.0], [252.7, 181.7], [200.7, 187.3]]}, "3": {"q": [[205.7, 198.3], [259.0, 193.0], [267.3, 208.5], [209.5, 211.0]]}},
 "t1": {"1": {"q": [[114.0, 130.0], [160.0, 126.5], [161.5, 145.5], [114.0, 147.0]]}},
 "t2": {"1": {"q": [[282.5, 138.0], [334.5, 131.0], [339.5, 150.0], [284.0, 157.0]]}, "2": {"q": [[290.5, 180.5], [348.0, 174.5], [356.5, 191.0], [299.0, 197.0]]}, "3": {"q": [[303.0, 208.5], [362.0, 202.5], [370.5, 219.0], [309.0, 225.0]]}}}''')
warp = lambda b, v, n, g: cv2.warpPerspective(b, cv2.getPerspectiveTransform(np.float32(v), np.float32(n)), g, flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
def ecken(k, i):
    q = E[k].get(str(i)); return q and [[x + J[k]['r'][0], y + J[k]['r'][1]] for x, y in q['q']]
def weiter(q, h=.16):
    """Oben und unten etwas über das Band hinaus, damit auch seine Tuschelinie im Flicken liegt."""
    a, b, c, d = np.float32(q); return [a + (a - d) * h, b + (b - c) * h, c + (c - b) * h, d + (d - a) * h]
def abschnitt(q, t):
    a, b, c, d = np.float32(q); return [a + (b - a) * t[0], a + (b - a) * t[1], d + (c - d) * t[1], d + (c - d) * t[0]]
teile, aus, probe = [], [], [A.copy(), A.copy()]
for k in E:
    for s in E[k]:
        q = weiter(ecken(k, s)); t = E[k][s].get('teil', [0, 1]); x0, y0 = np.floor(np.min(q, 0)).astype(int) - 1; x1, y1 = np.ceil(np.max(q, 0)).astype(int) + 2; w, h = int(x1 - x0), int(y1 - y0); ziel = np.float32(q) - [x0, y0]; stueck = A[y0:y1, x0:x1].copy()
        m = np.zeros((h * 4, w * 4), 'u1'); cv2.fillPoly(m, [np.int32((ziel - [0, 0]) * 4)], 255); m = cv2.GaussianBlur(cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA), (0, 0), .5); eng = np.zeros((h * 4, w * 4), 'u1'); cv2.fillPoly(eng, [np.int32((np.float32(ecken(k, s)) - [x0, y0]) * 4)], 255); eng = cv2.resize(eng, (w, h), interpolation=cv2.INTER_AREA)
        def aus_pose(p, i):
            v = abschnitt(weiter(ecken(p, i)), t); b = warp(A, v, ziel, (w, h)); return np.dstack([b[..., :3], m])
        nativ = 'bruch' if k == 'r2' and s != '3' else 'ganz'; selbst = np.dstack([stueck[..., :3], m]); F = {nativ: selbst, ('ganz' if nativ == 'bruch' else 'bruch'): aus_pose('k1', s) if nativ == 'bruch' else aus_pose('r2', min(2, int(s)))}
        c = F['ganz'][..., :3].astype('f'); hell = c.max(2); grau = np.clip(1 - (hell - c.min(2) - 14) / 14, 0, 1) * np.clip((hell - 38) / 22, 0, 1) * eng / 255.; glut = np.dstack([np.full((h, w, 3), 255, 'u1'), (cv2.GaussianBlur(grau.astype('f'), (0, 0), .5) * 255).astype('u1')])
        aus.append(dict(pose=k, band=int(s), an=[int(x0), int(y0)], w=w, h=h, y=0)); teile.append([F['ganz'], F['bruch'], glut])
        for z, n in ((0, 'ganz'), (1, 'bruch')): u = probe[z][y0:y1, x0:x1]; a = F[n][..., 3:] / 255.; u[..., :3] = u[..., :3] * (1 - a) + F[n][..., :3] * a
W = max(a['w'] for a in aus) * 3 + 8; H = sum(a['h'] + 2 for a in aus); B = np.zeros((H, W, 4), 'u1'); y = 0
for a, T in zip(aus, teile):
    a['y'] = y
    for i, t in enumerate(T): B[y:y + a['h'], i * (a['w'] + 2):i * (a['w'] + 2) + a['w']] = t
    y += a['h'] + 2
cv2.imwrite(R + 'assets/p_heinrich_baender.webp', B, [cv2.IMWRITE_WEBP_QUALITY, 96]); json.dump(aus, open(R + 'src/game/blatt/heinrich_baender.json', 'w'), separators=(',', ':')); print(B.shape, len(aus))
if len(sys.argv) > 1:
    Z = []
    for p in probe:
        z = []
        for k in E: q = J[k]; f = json.load(open(R + 'src/game/blatt/heinrich.json'))['fein']; X, Y = int(q['r'][0] + q['fuss'][0] + q['ort']['band2'][0] * f), int(q['r'][1] + q['fuss'][1] + q['ort']['band2'][1] * f); z.append(cv2.resize(p[Y - 70:Y + 60, X - 50:X + 50, :3], None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC))
        Z.append(np.hstack(z))
    cv2.imwrite(sys.argv[1], np.vstack(Z))
