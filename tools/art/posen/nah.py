"""Setzt die neuen Nah- und Ganzkörperbilder (9:16) ins Spiel ein. Nur zuschneiden und verkleinern.
python3 nah.py gefaehrte <id> <bild> [x0,y0,x1,y1]     schreibt assets/p_<id>.webp für Auswahl, Karte und Shop (Ausschnitt als Anteile 0 bis 1, sonst oben mittig, fast quadratisch)
python3 nah.py intro <name> <bild> [oben] [fein]       schreibt assets/p_intro_<name>.webp in 768 × 1280 mal fein (Orte zählen im Spiel weiter in 768, siehe `feiner` in intro.ts), oben: Anteil der überzähligen Höhe, der oben wegfällt (.3)
python3 nah.py doppel <name> <bild> x0,x1 x0,x1 y0,y1     schneidet ein Doppelbild (links nah, rechts ganz) auseinander: gloeckner 35,1339 1380,2684 35,1494, koenigin 46,1333 1386,2673 46,1483
python3 nah.py krit <name> <freigestellte pose.png>    schreibt assets/p_nah_<name>.webp für die Nahaufnahme vor kritischen Hieben (Eintrag `nah` in helden.ts)
python3 nah.py krit <name> <pose.png> x0,y0,x1,y1 <gross>   nur dieser Ausschnitt, vergrößert und nachgeschärft
python3 nah.py klinge <posenblatt> <pose.png> <ziel.png> <ecken> <x,y>   setzt eine abgetrennte Waffe wieder an
python3 nah.py flammen <posenblatt> <pose.png> <ziel.png> <zeilen>   holt die Kerzenflammen zurück
intro und krit legen zum Ablesen von Augen, Flammen und Klinge ein Raster nach PROBE=<ordner>."""
import cv2, os, sys, numpy as np
R = os.path.dirname(os.path.abspath(__file__)) + '/../../../'

def raster(b, name):
    o = os.environ.get('PROBE')
    if not o: return
    k = 2 if b.shape[1] < 1000 else 1; z = cv2.resize(b[..., :3], None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
    for x in range(0, b.shape[1], 50): cv2.line(z, (x * k, 0), (x * k, z.shape[0]), (0, 255, 255) if x % 100 == 0 else (90, 120, 90), 1); cv2.putText(z, str(x), (x * k + 2, 12), 0, .4, (0, 255, 0), 1)
    for y in range(0, b.shape[0], 50): cv2.line(z, (0, y * k), (z.shape[1], y * k), (0, 255, 255) if y % 100 == 0 else (90, 120, 90), 1); cv2.putText(z, str(y), (2, y * k - 2), 0, .4, (0, 255, 0), 1)
    cv2.imwrite(f'{o}/{name}_raster.png', z)

def gefaehrte(n, pfad, wo=None):
    b = cv2.imread(pfad); H, W = b.shape[:2]
    x0, y0, x1, y1 = [float(v) for v in wo.split(',')] if wo else (.0, .04, 1., .04 + 1.06 * W / H)
    b = b[int(y0 * H):int(min(1, y1) * H), int(x0 * W):int(x1 * W)]; h, w = b.shape[:2]; m = 420 / max(h, w); b = cv2.resize(b, None, fx=m, fy=m, interpolation=cv2.INTER_AREA); h, w = b.shape[:2]
    y, x = np.mgrid[:h, :w]; r = (np.abs(x / (w - 1) * 2 - 1) ** 2.6 + np.abs(y / (h - 1) * 2 - 1) ** 2.6) ** (1 / 2.6); a = np.clip((1 - r) / .42, 0, 1); a = a * a * (3 - 2 * a)
    for z in [n] + (['irrlichtG'] if n == 'irrlicht' else []): cv2.imwrite(R + f'assets/p_{z}.webp', np.dstack([b, a * 255]).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 88])
    print(n, w, h)

def intro(n, pfad, oben='.3', fein='1'):
    b = cv2.imread(pfad); H, W = b.shape[:2]; h = round(W * 1280 / 768)
    if h <= H: o = int((H - h) * float(oben)); b = b[o:o + h]
    else: w = round(H * 768 / 1280); o = (W - w) // 2; b = b[:, o:o + w]
    f = float(fein); b = cv2.resize(b, (round(768 * f), round(1280 * f)), interpolation=cv2.INTER_AREA); cv2.imwrite(R + f'assets/p_intro_{n}.webp', b, [cv2.IMWRITE_WEBP_QUALITY, 88]); raster(b, n); print(n, 'aus', (W, H))

def doppel(n, pfad, links, rechts, hoch):
    """Doppelbild: links Nahaufnahme, rechts ganze Figur, dunkler Rahmen drumherum. Kästen als x0,x1 und y0,y1 in Punkten der Vorlage, je Hälfte 1280 hoch."""
    b = cv2.imread(pfad); y0, y1 = map(int, hoch.split(','))
    for t, q in (('nah', links), ('ganz', rechts)): x0, x1 = map(int, q.split(',')); c = b[y0:y1, x0:x1]; c = cv2.resize(c, (round(c.shape[1] * 1280 / c.shape[0]), 1280), interpolation=cv2.INTER_AREA); cv2.imwrite(R + f'assets/p_intro_{n}_{t}.webp', c, [cv2.IMWRITE_WEBP_QUALITY, 88]); raster(c, f'{n}_{t}'); print(n, t, c.shape[1::-1])

def krit(n, pfad, kasten=None, gross='1'):
    b = cv2.imread(pfad, -1)
    if kasten: x0, y0, x1, y1 = map(int, kasten.split(',')); b = b[y0:y1, x0:x1]
    k = float(gross) if kasten else min(1, 1400 / b.shape[0]); a = b[..., 3:] / 255.; q = cv2.resize(np.dstack([b[..., :3] * a, a * 255]).astype('f'), None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k <= 1 else cv2.INTER_CUBIC); q[..., :3] /= np.maximum(q[..., 3:] / 255, .02)
    if k > 1: q[..., :3] += .7 * (q[..., :3].clip(0, 255) - cv2.GaussianBlur(q[..., :3].clip(0, 255), (0, 0), 1.6 * k)); q[..., 3] = ((q[..., 3] / 255 - .5) * k + .5).clip(0, 1) * 255  # vergrößerte Linien wieder scharf
    q = q.clip(0, 255).astype('u1'); cv2.imwrite(R + f'assets/p_nah_{n}.webp', q, [cv2.IMWRITE_WEBP_QUALITY, 86]); raster(q, n); print(n, q.shape[1::-1])

def lage(g, p):
    a = (p[..., 3] > 250).astype('u1') * 255; r = cv2.matchTemplate(g, p[..., :3], cv2.TM_SQDIFF, mask=cv2.merge([a] * 3)); return cv2.minMaxLoc(r)[2]

def flammen(blatt, pose, ziel, hoehe):
    """Kerzenflammen sind heller als der graue Grund und gehen beim Freistellen verloren: In den obersten Zeilen der Pose kommt zurück, was heller oder wärmer als der Grund ist."""
    g, p = cv2.imread(blatt), cv2.imread(pose, -1); x, y = lage(g, p); h = int(hoehe); q = g[y:y + h, x:x + p.shape[1]].astype('f'); hell = np.clip((q.max(-1) - 172) / 50, 0, 1); a = p[:h, :, 3] / 255.; n = np.maximum(a, hell)
    m = np.clip((hell - a * .5) * 2, 0, 1)[..., None]; p[:h, :, :3] = (p[:h, :, :3] * (1 - m) + q * m).clip(0, 255); p[:h, :, 3] = n * 255; cv2.imwrite(ziel, p)

def klinge(blatt, pose, ziel, ecken, frei):
    """Eine Waffe, die im Posenblatt über der Nachbarfigur liegt, kommt zu ihrer Pose zurück. ecken: Umriss der Waffe im Blatt (x,y;x,y;…), frei (x,y): links davon und darunter zählt nur, was sich vom grauen Grund abhebt."""
    g, p = cv2.imread(blatt), cv2.imread(pose, -1); H, W = g.shape[:2]; h, w = p.shape[:2]
    x, y = lage(g, p); print('Lage im Blatt', x, y)
    z = np.zeros((H, W, 4), 'u1'); z[y:y + h, x:x + w] = p; m = np.zeros((H * 4, W * 4), 'u1'); cv2.fillPoly(m, [np.array([[4 * float(v) for v in e.split(',')] for e in ecken.split(';')]).round().astype('i4')], 255); m = cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA) / 255.
    grund = np.median(g[:40], axis=(0, 1)); d = np.abs(g - grund).max(-1); fx, fy = map(int, frei.split(',')); links = (np.arange(W)[None] < fx) | (np.arange(H)[:, None] > fy); m = np.where(links, m * np.clip((d - 14) / 26, 0, 1), m)[..., None]
    A = m + z[..., 3:] / 255. * (1 - m); f = (g * m + z[..., :3] * (z[..., 3:] / 255.) * (1 - m)) / np.maximum(A, .01); z = np.dstack([f, A * 255]).clip(0, 255).astype('u1'); ys, xs = np.where(z[..., 3] > 8); cv2.imwrite(ziel, z[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); print(ziel, xs.max() - xs.min() + 1, ys.max() - ys.min() + 1)

if __name__ == '__main__': dict(gefaehrte=gefaehrte, intro=intro, doppel=doppel, krit=krit, klinge=klinge, flammen=flammen)[sys.argv[1]](*sys.argv[2:])
