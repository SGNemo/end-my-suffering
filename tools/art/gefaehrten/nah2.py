"""Nahbild der ausgebauten Gefährten für ihre Karte: Ausschnitt aus der Ruhepose des Auftraggebers (<name>_stark.jpg) vor dunklem Grund im Licht ihrer Farbe, nichts dazugezeichnet.
python3 nah2.py <ordner gefaehrten-ausbau-27-12> <assets> [id,…]   schreibt p_<id>2.webp (396 x 420)"""
import cv2, os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../posen')
# Blatt, Ausschnitt (links, oben, Breite), Farbe des Lichts (B, G, R), Freistellen, Lücken
F = dict(zinn=('zinnsoldat', (440, 110, 500), (255, 190, 90), 'ganz', ''), schwan=('schwan', (530, 100, 520), (70, 170, 255), 'ganz', '870,331;754,328;732,334'), reh=('reh', (570, 40, 660), (170, 235, 80), 'ganz', '1029,356;993,415'),
  falada=('falada', (450, 60, 800), (255, 225, 190), 'ganz', '339,572;801,893;2072,292'), maeher=('scheuche', (270, 70, 600), (40, 120, 255), 'ganz', '435,269;469,419'), priesterin=('priesterin', (410, 60, 580), (255, 170, 80), 'ganz,schleier', '559,602'), irrlicht=('moorfunke', (300, 380, 760), (110, 255, 120), 'locker', ''))
def rand_weich(o):
    """Läuft zum Rand weich aus wie die Nahbilder der übrigen Gefährten, sonst steht auf der Karte ein Kasten"""
    H, W = o.shape[:2]; Y, X = np.mgrid[:H, :W]; r = (np.abs((X - W / 2 + .5) / (W / 2)) ** 3.4 + np.abs((Y - H / 2 + .5) / (H / 2)) ** 3.4) ** (1 / 3.4); a = np.clip((.985 - r) / .2, 0, 1); a = a * a * (3 - 2 * a); return np.dstack([o[..., :3], 255 * a]).round().astype('u1')
if len(sys.argv) > 2 and sys.argv[2] == 'rand':   # python3 nah2.py <assets> rand   nur den Rand nachholen
    for n in F: f = f'{sys.argv[1]}/p_{n}2.webp'; b = cv2.imread(f, -1); b.shape[2] == 3 and cv2.imwrite(f, rand_weich(b), [cv2.IMWRITE_WEBP_QUALITY, 90])
    sys.exit()
for n, (b, (x, y, w), farbe, frei, loch) in F.items():
    if len(sys.argv) > 3 and n not in sys.argv[3].split(','): continue
    os.environ.update(FREI=frei, LOCH=loch)
    from schneiden import freistellen
    h = round(w * 420 / 396); p = freistellen(cv2.imread(f'{sys.argv[1]}/{b}_stark.jpg')); p = p[y:y + h, x:x + w].astype('f'); a = p[..., 3:] / 255; q = cv2.resize(np.dstack([p[..., :3] * a, a]), (396, 420), interpolation=cv2.INTER_AREA); a = q[..., 3:]; c = q[..., :3]
    Y, X = np.mgrid[:420, :396] / np.array([420, 396]).reshape(2, 1, 1); f = np.array(farbe, 'f') / 255; hsv = cv2.cvtColor((c / np.maximum(a, .05)).clip(0, 255).astype('u1'), cv2.COLOR_BGR2HSV).astype('f')
    schein = np.exp(-(((X - .55) / .42) ** 2 + ((Y - .36) / .46) ** 2)); g = np.dstack([14 + 62 * schein * v for v in f])  # Grund
    form = cv2.GaussianBlur(a[..., 0], (0, 0), 3); rand = np.clip(cv2.GaussianBlur(form, (0, 0), 5) - cv2.warpAffine(cv2.GaussianBlur(form, (0, 0), 5), np.float32([[1, 0, 9], [0, 1, 9]]), (396, 420), borderMode=cv2.BORDER_REPLICATE), 0, 1)[..., None] * a  # Licht von links oben
    glut = ((hsv[..., 1] > 110) & (hsv[..., 2] > 150)).astype('f') * a[..., 0]; hell = (.98 - .55 * np.clip((Y - .35) / .65, 0, 1) - .18 * np.clip(X - .5, 0, 1))[..., None]; hell = np.maximum(hell, glut[..., None])
    o = g * (1 - a) + c * hell * .92 + rand * 190 * f + (cv2.GaussianBlur(glut, (0, 0), 7) * 60)[..., None] * f
    cv2.imwrite(f'{sys.argv[2]}/p_{n}2.webp', rand_weich(o.clip(0, 255)), [cv2.IMWRITE_WEBP_QUALITY, 86]); print(n)
