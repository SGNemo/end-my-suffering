"""Die große Schere des Schneiders: zwei Hälften, einzeln drehbar um ihre Schraube (Bildpunkt 500, 580 von 1280 x 1160). Aus Höhen gerechnet, Licht von links oben.
   python3 tools/art/quellen/schere.py assets   schreibt p_schere_a.webp (Schneide nach unten) und p_schere_b.webp (gespiegelt, mit Schraube)"""
import sys, numpy as np, cv2
W, H, S = 1280, 1160, 2; PX, PY = 500, 580
rng = np.random.default_rng(5)
def kurve(P, n=40):
    P = np.array(P, float); Q = [P[0], *P, P[-1]]; o = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False): o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array([*o, P[-1]])
def flaeche(P): m = np.zeros((H * S, W * S), np.uint8); cv2.fillPoly(m, [np.round(P * S).astype(np.int32)], 255, cv2.LINE_AA); return m
def haelfte(spiegel):
    f = lambda P: np.array([[x, 2 * PY - y if spiegel else y] for x, y in P], float)
    klinge = flaeche(f(np.vstack([kurve([(440, 562), (520, 522), (640, 500), (860, 508), (1080, 538), (1262, 583)]), [[1262, 586], [900, 590], [560, 592], [450, 606]]])))
    stiel = np.zeros_like(klinge); K = f(kurve([(520, 560), (440, 592), (360, 640), (292, 668)]))
    for i in range(len(K) - 1): cv2.line(stiel, tuple(np.round(K[i] * S).astype(int)), tuple(np.round(K[i + 1] * S).astype(int)), 255, int((50 - 14 * i / len(K)) * S), cv2.LINE_AA)
    c = tuple(np.round(f([(176, 706)])[0] * S).astype(int)); ring = np.zeros_like(klinge); w = -14 if spiegel else 14
    cv2.ellipse(ring, c, (138 * S, 102 * S), -w, 0, 360, 255, 34 * S, cv2.LINE_AA)
    griff = np.maximum(stiel, ring); da = np.maximum(klinge, griff) > 127
    # Höhe: Klinge flach mit breitem Schliff zur Schneide, Griff rund
    dk = cv2.distanceTransform((klinge > 127).astype(np.uint8), cv2.DIST_L2, 5) / S; dg = cv2.distanceTransform((griff > 127).astype(np.uint8), cv2.DIST_L2, 5) / S
    yy, xx = np.mgrid[0:H * S, 0:W * S] / S; v = (yy - PY) * (-1 if spiegel else 1); schliff = np.clip((-v - 2) / 24, 0, 1)
    hk = np.where(klinge > 127, 9 * schliff + 5 * np.clip(dk / 7, 0, 1), 0); hg = np.where(griff > 127, np.sqrt(np.clip(1 - (1 - np.clip(dg / 17, 0, 1)) ** 2, 0, 1)) * 17, 0); h = np.maximum(hk, hg).astype(np.float32)
    h = cv2.GaussianBlur(h, (0, 0), 1.6)
    zug = cv2.GaussianBlur(rng.normal(size=h.shape).astype(np.float32), (0, 0), sigmaX=60, sigmaY=.8); zug /= zug.std(); fleck = cv2.GaussianBlur(rng.normal(size=(H * S // 8, W * S // 8)).astype(np.float32), (0, 0), 3); fleck = cv2.resize(fleck / fleck.std(), (W * S, H * S))
    korn = cv2.GaussianBlur(rng.normal(size=h.shape).astype(np.float32), (0, 0), 1.4); korn /= korn.std(); isk = hk >= hg
    h += np.where(isk, .05 * zug, .07 * korn)
    gx, gy = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3) / 8 * S, cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3) / 8 * S
    n = np.dstack([-gx, -gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    # Umgebung: heller Himmelsstreifen oben links, dunkler Boden, ein zweiter kühler Streifen
    r = 2 * n[..., 2:3] * n - [0, 0, 1]; o = -r[..., 1] * .8 - r[..., 0] * .5; band = np.exp(-((o - .62) / .22) ** 2) * 1.25 + np.exp(-((o + .1) / .10) ** 2) * .30 + np.clip(o, 0, 1) * .25 + .10
    lauf = .55 + .45 * np.sin(xx * .011 + (1.2 if spiegel else 0) + .8 * np.sin(xx * .004)); L = band * np.where(isk, .6 + .5 * lauf, 1) + np.where(isk, .10 + .20 * lauf * (schliff > .98) + .42 * (schliff < .98) * (.5 + .5 * lauf), .02)
    L *= 1 + np.where(isk, .07 * zug, .05 * korn) - .10 * np.clip(fleck - .4, 0, 2)
    farbe = np.where(isk[..., None], [.93, .97, 1.04], [.80, .74, .72]) * L[..., None]; farbe[~isk] *= .62
    rost = np.clip(fleck - 1.5, 0, 1)[..., None] * .35; farbe = farbe * (1 - rost) + rost * np.array([.34, .13, .08]) * (.4 + L[..., None])
    kante = np.exp(-(dk / 1.5) ** 2) * (schliff < .3) * (klinge > 127); farbe += kante[..., None] * .5
    al = np.maximum(klinge, griff).astype(np.float32) / 255
    if spiegel:
        d = np.hypot(xx - PX, yy - PY); k = np.clip((27 - d) * S, 0, 1); nz = np.sqrt(np.clip(1 - (d / 32) ** 2, .05, 1)); li = np.clip((-(xx - PX) * .5 - (yy - PY) * .7) / 32 + nz * .55, 0, 1.4); m = np.dstack([1.0 * li, .72 * li, .36 * li]) + np.clip(li - .85, 0, 1)[..., None] * 1.2
        schlitz = (np.abs((xx - PX) * .5 + (yy - PY) * .87) < 3) & (d < 23); m[schlitz] *= .18; sch = np.exp(-(np.maximum(d - 27, 0) / 7) ** 2)[..., None] * .6
        farbe = farbe * (1 - sch) * (1 - k[..., None]) + m * k[..., None]
    farbe = np.clip(farbe, 0, None); farbe = farbe / (1 + .18 * farbe); aus = np.dstack([np.clip(farbe[..., ::-1], 0, 1) ** .85, al]); aus[..., :3] *= al[..., None]; aus = cv2.resize(aus.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA); a = aus[..., 3:]; aus[..., :3] /= np.maximum(a, 1e-3)
    return (np.clip(aus, 0, 1) * 255).astype(np.uint8)
for n, s in (('a', False), ('b', True)): cv2.imwrite(f'{sys.argv[1]}/p_schere_{n}.webp', haelfte(s), [cv2.IMWRITE_WEBP_QUALITY, 90])
