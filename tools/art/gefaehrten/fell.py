"""Wolfswelpe: gibt dem glatt gemalten Fell Strähnen und Körper, damit er neben den anderen Gefährten nicht flach wirkt (ausdrücklich erlaubt). Umriss, Gesicht, Halsband und Kette bleiben, wie der Auftraggeber sie geliefert hat.
Punkte in 2000stel der Bildbreite."""
import cv2, numpy as np
# Wuchsrichtung an einzelnen Stellen: (x, y, Winkel in Grad, 0 = rechts, 90 = unten), dazwischen wird gemittelt
STRICH = dict(
  ganz=[(1690, 440, 200), (1600, 420, 190), (1600, 300, 215), (1500, 330, 165), (1480, 430, 150), (1500, 210, 100), (1590, 230, 110), (1400, 300, 160), (1390, 440, 120), (1300, 350, 150), (1200, 330, 165), (1230, 480, 115), (1150, 420, 150), (1000, 340, 178), (1000, 480, 165), (1100, 560, 110), (900, 560, 170), (800, 340, 180), (780, 460, 175), (640, 340, 178), (600, 480, 135), (500, 380, 150), (520, 600, 110), (430, 480, 115), (380, 620, 120), (300, 730, 128), (240, 820, 110), (430, 780, 100), (395, 900, 90), (420, 1010, 20), (660, 650, 110), (600, 830, 95), (640, 930, 65), (700, 1000, 20), (1080, 740, 92), (1075, 900, 88), (1130, 1020, 25), (1190, 740, 85), (1220, 900, 78), (1300, 1010, 20)],
  nah=[(1530, 690, 200), (1420, 620, 205), (1400, 740, 185), (1300, 420, 225), (1200, 330, 240), (1150, 560, 170), (1250, 650, 180), (1000, 480, 150), (1050, 650, 140), (1060, 200, 100), (1350, 200, 105), (1000, 820, 115), (1100, 850, 105), (850, 420, 145), (800, 560, 130), (900, 760, 120), (600, 640, 150), (560, 800, 125), (650, 1000, 112), (800, 1000, 105), (400, 760, 160), (350, 1000, 150), (100, 760, 175), (100, 1000, 165), (900, 1050, 105)])
# Hier wächst kein Fell: Halsband, Kette, Auge, Nase, Maul, Ohrinneres
FREI = dict(
  ganz=[[(1280, 280), (1325, 272), (1322, 400), (1345, 470), (1385, 545), (1335, 545), (1290, 470), (1270, 370)], [(1335, 530), (1385, 530), (1380, 790), (1330, 790)], [(1555, 340), (1620, 340), (1620, 380), (1555, 380)], [(1700, 430), (1750, 430), (1750, 480), (1700, 480)], [(1570, 450), (1700, 485), (1690, 505), (1600, 485)], [(1470, 230), (1510, 175), (1530, 260), (1480, 300)], [(1560, 240), (1612, 180), (1605, 270)]],
  nah=[[(690, 490), (745, 480), (760, 560), (800, 660), (880, 780), (1070, 900), (1090, 960), (1070, 1125), (985, 1125), (960, 960), (800, 860), (720, 720), (675, 580)], [(1150, 455), (1300, 455), (1295, 540), (1150, 520)], [(1370, 455), (1430, 455), (1430, 545), (1380, 530)], [(1450, 650), (1580, 650), (1580, 770), (1450, 770)], [(1200, 695), (1530, 780), (1500, 815), (1380, 810), (1200, 730)], [(985, 330), (1020, 130), (1060, 85), (1120, 250), (1060, 340)], [(1300, 250), (1390, 120), (1385, 300), (1330, 300)]])

def fell(b, a, art):
    """b: Bild in voller Größe, a: Deckung 0..1 gleich groß."""
    H, W = b.shape[:2]; k = W / 2000; rng = np.random.default_rng(7); f = b.astype('f'); P = np.array(STRICH[art], 'f'); h_, w_ = H // 8, W // 8; y, x = np.mgrid[:h_, :w_] * 8 / k
    g = 1 / (((x[..., None] - P[:, 0]) ** 2 + (y[..., None] - P[:, 1]) ** 2) + 900) ** 1.6; w = np.deg2rad(P[:, 2]); feld = np.dstack([(g * np.cos(w)).sum(2), (g * np.sin(w)).sum(2)]); feld /= np.linalg.norm(feld, axis=2, keepdims=True) + 1e-6
    fest = (a > .5).astype('u1'); frei = np.zeros((H, W), 'u1')
    for p in FREI[art]: cv2.fillPoly(frei, [np.round(np.array(p) * k).astype('i4')], 1)
    # Körper: aus dem Abstand zum Rand eine gewölbte Form, Licht von oben links
    d = cv2.distanceTransform(cv2.copyMakeBorder(fest, 1, 1, 1, 1, cv2.BORDER_REPLICATE), cv2.DIST_L2, 5)[1:-1, 1:-1] / k; R = 95 if art == 'ganz' else 210; hoch = np.sqrt(np.clip(1 - (1 - np.clip(d / R, 0, 1)) ** 2, 0, 1)) * R; hoch = cv2.GaussianBlur(hoch, (0, 0), 9 * k); gy, gx = np.gradient(hoch, 1 / k); n = np.sqrt(gx ** 2 + gy ** 2 + 1); licht = np.clip((gx * .38 + gy * .82 + .42) / n, 0, 1.2)
    # Strähnen: kurze, spitz zulaufende Striche, hell wo Licht ist, dazwischen dunkle Lücken
    hell = np.zeros((H, W), 'f'); dunkel = np.zeros((H, W), 'f'); L = 34 if art == 'ganz' else 74; ys, xs = np.nonzero(fest & (1 - frei)); zahl = 15000 if art == 'ganz' else 9000
    for i in rng.integers(0, len(ys), zahl):
        p = np.array([xs[i], ys[i]], 'f'); pts = [p.copy()]; l = L * k * rng.uniform(.45, 1.25) * (.55 + .45 * min(1, d[ys[i], xs[i]] / 60)); dreh = rng.normal(0, .24); biege = rng.normal(0, .05)
        for s in range(7):
            v = feld[min(h_ - 1, max(0, int(p[1] / 8))), min(w_ - 1, max(0, int(p[0] / 8)))]; q = dreh + biege * s; p = p + l / 7 * np.array([v[0] * np.cos(q) - v[1] * np.sin(q), v[0] * np.sin(q) + v[1] * np.cos(q)]); pts.append(p.copy())
        z, t = (hell, rng.uniform(.25, 1)) if rng.random() < .56 else (dunkel, rng.uniform(.3, .9))
        for s in range(7): cv2.line(z, *[tuple(int(c * 16) for c in pts[s + j]) for j in (0, 1)], float(t * (1 - .1 * s)), max(1, round((2.3 if s < 3 else 1.4) * k * (1 if art == 'ganz' else 1.5))), cv2.LINE_AA, 4)
    zart = cv2.GaussianBlur(frei.astype('f'), (0, 0), 3 * k); wo = (1 - zart) * fest; alt = f.max(2); wo *= np.clip((120 - alt) / 60, 0, 1)  # das gemalte Mondlicht am Rücken bleibt
    ton = np.array([1.12, 1.0, .93], 'f'); neu = f * (.62 + .75 * licht)[..., None] + ((hell * (7 + 62 * licht ** 1.5)) - dunkel * 13)[..., None] * ton
    out = f * (1 - wo[..., None]) + neu * wo[..., None]
    metall = zart * fest * (alt > 30) * (alt < 170); m = (cv2.GaussianBlur(rng.random((H, W), 'f'), (0, 0), 2.2 * k) - .5) * 9; out *= (1 + metall * (m * .5 + (.7 if art == 'ganz' else .12)))[..., None]  # Rost und Kratzer auf Halsband und Kette
    return out.clip(0, 255).astype('u1')
