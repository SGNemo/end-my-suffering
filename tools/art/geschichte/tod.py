"""Gevatter Tod in der Niederlage: seine beiden Bilder (Bildpaket, schlichter Mantel) stehen freigestellt in unserer Kerzenhöhle.
python3 tod.py <ordner mit tod_ganz_alt.jpg und tod_nah_alt_1.jpg> ../../../assets <isnet-anime.onnx>   (Modell: Releases von danielgatis/rembg)
Schreibt p_story_7_tod_weit, p_story_8_tod (die Kerze unter dem Löscher brennt) und p_story_9_tod_aus (sie ist aus, sonst dasselbe Bild).
Die Figur wird nur ausgeschnitten und beleuchtet, nie nachgezeichnet. Braucht onnxruntime, opencv-python-headless."""
import sys
import cv2, numpy as np, onnxruntime
W, H = 1920, 1080
von, ziel, modell = sys.argv[1:4]
netz = onnxruntime.InferenceSession(modell, providers=['CPUExecutionProvider'])
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
def lade(n): return cv2.imread(f'{von}/{n}.jpg')
def maske(b):
    h, w = b.shape[:2]; k = 1024 / max(h, w); q = np.zeros((1024, 1024, 3), np.float32); m = cv2.resize(b[..., ::-1], (round(w * k), round(h * k)), interpolation=cv2.INTER_AREA); y, x = (1024 - m.shape[0]) // 2, (1024 - m.shape[1]) // 2
    q[y:y + m.shape[0], x:x + m.shape[1]] = m / 255. - np.float32([.485, .456, .406]); a = netz.run(None, {netz.get_inputs()[0].name: q.transpose(2, 0, 1)[None]})[0][0, 0]
    return np.clip((cv2.resize(a[y:y + m.shape[0], x:x + m.shape[1]], (w, h), interpolation=cv2.INTER_CUBIC) - .1) / .8, 0, 1)
def hoehle(mond, lampe):
    l = lambda k: (cv2.resize(cv2.imread(f'{ziel}/platz_hoehle_{k}.webp'), (W, H)).astype(np.float32) / 255) ** 2
    x = l('c') * l('m') * mond * 8 + l('f') * lampe * 2; return np.clip(x / (1 + x * .35), 0, 1) ** .5 * 255
def stelle(grund, b, a, k, x, y):
    """Setzt b mit Maske a, k-fach vergrößert, mit der linken oberen Ecke auf (x, y)."""
    m = np.float32([[k, 0, x], [0, k, y]]); f = cv2.warpAffine(b.astype(np.float32), m, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); f += .5 * (f - cv2.GaussianBlur(f, (0, 0), 1.6))
    d = cv2.warpAffine(a, m, (W, H), flags=cv2.INTER_LINEAR)[..., None]; return grund * (1 - d) + np.clip(f, 0, 255) * d
def glanz(x, y, r, farbe): return np.exp(-(((X - x) ** 2 + (Y - y) ** 2) / r ** 2))[..., None] * np.float32(farbe[::-1])
def rand(b): return b * (1 - .45 * np.clip(((X / W - .5) ** 2 * 1.5 + (Y / H - .45) ** 2 * 1.2), 0, .7))[..., None]
def schreibe(n, b): cv2.imwrite(f'{ziel}/p_story_{n}.webp', np.clip(b, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])

# Weit weg: er steht am Fuß der Treppe
b, h = lade('tod_ganz_alt'), hoehle(1.5, 1.15); a = maske(b); stab = np.zeros(a.shape, np.float32); cv2.line(stab, (180, 478), (218, 1222), 1, 14, cv2.LINE_AA); a = np.maximum(a, stab); k = .66; x, y = 960 - 390 * k, 60
s = np.exp(-(((X - 960) / 190) ** 2 + ((Y - (y + 1250 * k)) / 26) ** 2))[..., None]; g = h * (1 - .8 * s); g += glanz(960, 420, 330, (70, 74, 96))
schreibe('7_tod_weit', rand(stelle(g, b * .92, a, k, x, y)))

# Nah: die Höhle unscharf dahinter, der Löscher hängt über der Kerze auf seiner Schulter
b = lade('tod_nah_alt_1'); a = maske(b); k, x, y = 1.42, 852, -255
kerze = np.zeros(a.shape, np.float32); cv2.fillPoly(kerze, [np.int32([[164, 663], [168, 659], [197, 661], [201, 666], [201, 694], [199, 698], [199, 729], [168, 741], [168, 699], [164, 696]])], 1); kerze = cv2.GaussianBlur(kerze, (0, 0), 1); docht = np.zeros(a.shape, np.float32); cv2.line(docht, (182, 648), (182, 664), 1, 2)
yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; flamme = np.clip((b.max(2).astype(np.float32) - 105) / 110, 0, 1) * (((xx - 182) / 26) ** 2 + ((yy - 630) / 38) ** 2 < 1)
a = np.where((np.abs(xx - 181) < 18) & (yy > 592) & (yy < 730), 0, a); a = np.maximum(a, kerze)
grund = cv2.GaussianBlur(cv2.resize(hoehle(1.5, 1.3)[60:660, 0:1067], (W, H), interpolation=cv2.INTER_CUBIC), (0, 0), 9); fx, fy = x + 182 * k, y + 632 * k
schreibe('8_tod', rand(stelle(grund + glanz(fx, fy, 190, (150, 92, 34)), b, np.maximum(a, flamme), k, x, y) + glanz(fx, fy, 420, (34, 20, 6))))
kalt = b * np.float32([1.02, .94, .88]); kalt[docht > 0] = (22, 20, 24); schreibe('9_tod_aus', rand(stelle(grund * .55, kalt * .62, np.maximum(a, docht), k, x, y)))
