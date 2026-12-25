"""Setzt die neuen Nah- und Ganzkörperbilder (9:16) ins Spiel ein. Nur zuschneiden und verkleinern.
python3 nah.py gefaehrte <id> <bild> [x0,y0,x1,y1]     schreibt assets/p_<id>.webp für Auswahl, Karte und Shop (Ausschnitt als Anteile 0 bis 1, sonst oben mittig, fast quadratisch)
python3 nah.py intro <name> <bild> [oben] [fein]       schreibt assets/p_intro_<name>.webp in 768 × 1280 mal fein (Orte zählen im Spiel weiter in 768, siehe `feiner` in intro.ts), oben: Anteil der überzähligen Höhe, der oben wegfällt (.3)
python3 nah.py doppel <name> <bild> x0,x1 x0,x1 y0,y1     schneidet ein Doppelbild (links nah, rechts ganz) auseinander: gloeckner 35,1339 1380,2684 35,1494, koenigin 46,1333 1386,2673 46,1483
python3 nah.py krit <name> <freigestellte pose.png>    schreibt assets/p_nah_<name>.webp für die Nahaufnahme vor kritischen Hieben (Eintrag `nah` in helden.ts)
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

def krit(n, pfad):
    b = cv2.imread(pfad, -1); k = min(1, 1400 / b.shape[0]); a = b[..., 3:] / 255.; q = cv2.resize(np.dstack([b[..., :3] * a, a * 255]).astype('f'), None, fx=k, fy=k, interpolation=cv2.INTER_AREA); q[..., :3] /= np.maximum(q[..., 3:] / 255, .02)
    q = q.clip(0, 255).astype('u1'); cv2.imwrite(R + f'assets/p_nah_{n}.webp', q, [cv2.IMWRITE_WEBP_QUALITY, 88]); raster(q, n); print(n, q.shape[1::-1])

if __name__ == '__main__': dict(gefaehrte=gefaehrte, intro=intro, doppel=doppel, krit=krit)[sys.argv[1]](*sys.argv[2:])
