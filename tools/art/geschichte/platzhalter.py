"""Platzhalter für die Bilder der Geschichte, zusammengesetzt aus den Kampfplätzen und den Figuren des Spiels.
Sie gelten nur, bis die Bilder des Auftraggebers da sind (einbau.py ersetzt sie unter demselben Namen).
python3 platzhalter.py <werk> ../../../assets [name,…]
In <werk> liegen Figuren ohne Grund, gebaut im Hauptordner mit
  node tools/held.mjs <werk>/tod.png tod:ruhe:3.6:130:320:1000:1240:frei      faenger:ruhe:4.6:118:275:1000:1400:frei
  blaubart:ruhe:4:140:300:1120:1300:frei      zahnfee:ruhe:4.8:112:282:1200:1390:frei
  node tools/held.mjs <werk>/prinz.png karte schwert      russ.png karte besen      grab.png karte schaufel
  (alt, Werkzeug und Puppen gibt es nicht mehr) FREI=1 node tools/puppe.mjs <werk>/gloeckner.png gloeckner treff2      koenigin.png koenigin steht"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 1920, 1080
werk, ziel = sys.argv[1], sys.argv[2]; nur = sys.argv[3].split(',') if len(sys.argv) > 3 else None
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)

def platz(ort, mond, lampe, himmel, feld, farbe=(1, 1, 1)):
    """Kampfplatz aus seinen Lichtlagen, linear."""
    l = lambda k: (np.asarray(Image.open(f'{ziel}/platz_{ort}_{k}.webp').convert('RGB').resize((W, H)), np.float32) / 255) ** 2
    c = l('c'); return (c * l('m') * mond * 8 + l('f') * lampe * 2 + l('h') * himmel * 2 + c * (l('p').sum(2) + l('q').sum(2))[..., None] * feld * 4) * np.float32(farbe)
def bild(x): return Image.fromarray((np.clip(x / (1 + x * .35), 0, 1) ** .5 * 255).astype(np.uint8))
def fleck(x, y, rx, ry, hart=2.): return np.exp(-(((X - x) / rx) ** 2 + ((Y - y) / ry) ** 2) ** (hart / 2))[..., None]
def rausch(n, saat, okt=4):
    """Weiches Rauschen 0..1, n: Zahl der Felder in der Breite."""
    r = np.random.default_rng(saat); s = np.zeros((H, W), np.float32); g = 0
    for o in range(okt): k = n * 2 ** o; a = .55 ** o; g += a; s += a * np.asarray(Image.fromarray(r.random((max(2, k * 9 // 16), k)).astype(np.float32)).resize((W, H), Image.BICUBIC))
    return s / g
def figur(name, hoch, spiegel=False):
    m = Image.open(f'{werk}/{name}.png' if name != 'wolf' else f'{ziel}/p_altwolf.webp').convert('RGBA'); m = m.crop(m.getbbox())
    if spiegel: m = m.transpose(Image.FLIP_LEFT_RIGHT)
    return m.resize((round(m.width * hoch / m.height), hoch), Image.LANCZOS)
def stelle(b, m, x, y, hell=1., rand=None, weich=0.):
    """Figur mit den Füßen auf (x, y), dazu Schatten. rand: Farbe der Lichtkante, weich: Deckkraft fällt nach unten ab."""
    a = m.getchannel('A'); g = np.asarray(m, np.float32).copy(); g[..., :3] *= hell
    if rand: innen = np.asarray(a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(2.2)), np.float32) / 255; k = (np.asarray(a, np.float32) / 255 * (1 - innen))[..., None]; g[..., :3] += k * np.float32(rand) * .75
    if weich: g[..., 3] *= 1 - weich * np.linspace(0, 1, m.height)[:, None] ** 2
    s = Image.new('L', (W, H)); ImageDraw.Draw(s).ellipse([x - m.width * .5, y - 26, x + m.width * .5, y + 22], fill=170); b.paste((2, 2, 4), (0, 0), s.filter(ImageFilter.GaussianBlur(14)))
    if rand: q = Image.new('RGBA', (W, H)); q.paste(tuple(int(c) for c in rand) + (255,), (round(x - m.width / 2), y - m.height), a); q = q.filter(ImageFilter.GaussianBlur(22)); b.paste(q.convert('RGB'), (0, 0), q.getchannel('A').point(lambda v: int(v * .30)))
    m = Image.fromarray(np.clip(g, 0, 255).astype(np.uint8)); b.paste(m, (round(x - m.width / 2), y - m.height), m)
def nebel(b, k, farbe, y=620, h=260, saat=5):
    n = (rausch(5, saat) - .25).clip(0, 1) * 1.6 * np.exp(-((Y - y) / h) ** 2); n = (n * k).clip(0, 1)[..., None]; return Image.fromarray((np.asarray(b, np.float32) * (1 - n) + np.float32(farbe) * n).astype(np.uint8))
def licht(b, x, y, rx, ry, farbe, k): a = np.asarray(b, np.float32) / 255; return Image.fromarray((np.clip(1 - (1 - a) * (1 - fleck(x, y, rx, ry) * np.float32(farbe) / 255 * k), 0, 1) * 255).astype(np.uint8))
def tusche(b):
    """Flache Farben mit dunklen Linien, so sieht aus, was die Tinte berührt hat."""
    f = np.asarray(b.filter(ImageFilter.MedianFilter(9)), np.float32); s = np.asarray(b.filter(ImageFilter.MedianFilter(5)).convert('L').filter(ImageFilter.GaussianBlur(1.5)), np.float32); gy, gx = np.gradient(s); l = ((np.hypot(gx, gy) - 3) / 5).clip(0, 1)[..., None]
    q = np.round(f / 38) * 38; m = q.mean(2, keepdims=True); return (np.clip(m + (q - m) * 1.5, 0, 255) * np.float32((.95, .85, 1.25)) + 14) * (1 - .9 * l)
HELDEN = [('russ', (150, 80, 255)), ('prinz', (255, 170, 70)), ('grab', (60, 140, 255))]

def welt_bricht():
    b = bild(platz('stadt', 1, .9, .22, .10, (.8, .9, 1.1))); a = np.asarray(b, np.float32); r = rausch(26, 3, 5); q = rausch(9, 8, 4); cx = 1010 + (rausch(7, 1, 3) - .5) * 190
    breit = 74 * np.clip((Y - 40) / 330, 0, 1) ** .7 * np.clip((690 - Y) / 210, 0, 1) ** .8; spalt = np.abs(X - cx) + (r - .5) * 46; auf = (spalt < breit) & (Y < 690)
    lache = np.sqrt(((X - 1000) / 640) ** 2 + ((Y - 760) / 210) ** 2) + (q - .5) * 1.5 + (r - .5) * .35; nass = (lache < .92) & (Y > 430) | (spalt < breit + 70 * (q + .1)) & (Y > 60)
    saum = ((lache < 1.) & (lache > .84) & (Y > 420)) | (spalt < breit + 14)
    a = np.where(nass[..., None], tusche(b), a); a = np.where(saum[..., None], np.float32((5, 3, 10)), a)
    innen = np.float32((236, 226, 255)) * (.55 + .45 * np.exp(-((X - cx) / 50) ** 2))[..., None]; a = np.where(auf[..., None], innen, a); b = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    return licht(licht(b, 1010, 400, 300, 420, (150, 110, 255), .6), 1010, 700, 760, 160, (120, 90, 220), .28)
def bosse():
    b = nebel(bild(platz('wald', .5, 0, .6, 0, (.7, .8, 1.15))), .95, (52, 58, 78), 420, 330, 2)
    for n, x, y, h, f, s in [('wolf', 500, 790, 430, (225, 230, 240), False), ('faenger', 1420, 800, 560, (40, 220, 110), False), ('gloeckner', 260, 850, 640, (190, 220, 40), False), ('zahnfee', 1190, 830, 570, (255, 50, 190), False), ('blaubart', 1690, 850, 620, (50, 90, 255), False), ('koenigin', 690, 850, 570, (255, 40, 50), False), ('tod', 950, 870, 800, (235, 235, 245), False)]: stelle(b, figur(n, h, s), x, y, .7 if n == 'wolf' else .26, f, .5)
    return nebel(nebel(b, 1., (40, 45, 62), 850, 130, 9), .5, (70, 76, 100), 640, 200, 14)
def ankunft():
    b = bild(platz('wald', 1, .7, .55, .05, (.72, .84, 1.15))); x0 = 980; r = rausch(24, 4, 4)
    a = np.asarray(b, np.float32); breit = 120 * np.clip((Y + 60) / 260, 0, 1) * np.clip((640 - Y) / 120, 0, 1) ** .6; auf = np.abs(X - x0 + (rausch(6, 7, 3) - .5) * 120) + (r - .5) * 40 < breit; auf &= Y < 640; a = np.where(auf[..., None], np.float32((255, 246, 255)), a); b = Image.fromarray(a.astype(np.uint8))
    b = licht(licht(b, x0, 330, 330, 520, (190, 150, 255), .85), x0, 720, 760, 170, (190, 160, 255), .5)
    for (n, f), x, y, h in [(HELDEN[0], 660, 740, 500), (HELDEN[2], 1310, 750, 480), (HELDEN[1], 985, 850, 640)]: b = licht(b, x, y, 260, 70, f, .5); stelle(b, figur(n, h), x, y, .92, f)
    return nebel(b, .55, (110, 105, 150), 860, 120, 6)
def sieg():
    b = bild(platz('hoehle', .8, .85, .18, .12)); b = licht(licht(b, 840, 120, 210, 260, (255, 214, 130), 1.35), 880, 520, 520, 430, (255, 180, 90), .5)
    stelle(b, figur('tod', 620), 560, 640, .85, (255, 215, 150))
    for (n, f), x, y, h in [(HELDEN[0], 800, 560, 330), (HELDEN[1], 960, 690, 430), (HELDEN[2], 1180, 760, 440)]: stelle(b, figur(n, h), x, y, .85, (255, 200, 120))
    return licht(b, 850, 60, 420, 330, (255, 220, 150), .55)
def welt_gerettet():
    b = bild(platz('stadt', 1.4, 0, 3.4, .34, (1.35, 1.08, .72))); b = licht(licht(b, 1500, -60, 1300, 700, (255, 206, 130), .8), 960, 60, 700, 240, (255, 226, 180), .45)
    for (n, f), x, y, h in [(HELDEN[2], 130, 640, 270), (HELDEN[0], 270, 660, 285), (HELDEN[1], 400, 690, 300)]: b = licht(b, x, y - h // 2, 110, 190, (255, 240, 200), .7); stelle(b, figur(n, h), x, y, 1., (255, 240, 200), .85)
    return b
def niederlage():
    b = bild(platz('wald', .75, .16, .30, .02, (.62, .78, 1.12))); w = np.asarray(b, np.float32); b = Image.fromarray(np.clip(np.roll(w, 0, 1), 0, 255).astype(np.uint8)).crop((0, 330, 1100, 949)).resize((W, H), Image.LANCZOS)
    fx, fy = 445, 300
    p = figur('prinz', 900); krone = p.crop((0, 0, p.width, 66)); krone = krone.crop(krone.getbbox()); krone = krone.resize((round(krone.width * 1.5), round(krone.height * 1.5)), Image.LANCZOS).rotate(16, expand=True, resample=Image.BICUBIC)
    u = figur('russ', 900); hut = u.crop((round(u.width * .28), 0, round(u.width * .82), 190))
    d = Image.new('RGBA', (W, H)); z = ImageDraw.Draw(d); z.line([(1010, 250), (900, 690)], fill=(24, 17, 14, 255), width=20); z.line([(1006, 252), (897, 690)], fill=(66, 48, 38, 255), width=7); z.line([(975, 236), (1046, 254)], fill=(24, 17, 14, 255), width=20)
    z.polygon([(840, 672), (956, 700), (930, 830), (872, 872), (826, 806)], fill=(44, 58, 76, 255), outline=(8, 9, 14, 255), width=5); z.line([(893, 700), (876, 840)], fill=(96, 122, 150, 255), width=6); b.paste(d, (0, 0), d)
    stelle(b, krone, 640, 700, .55); stelle(b, hut, 330, 800, .7)
    return licht(licht(b, fx, fy, 60, 30, (255, 120, 30), .95), fx, fy, 420, 260, (255, 110, 40), .28)
ALLE = {'1_welt_bricht': welt_bricht, '2_bosse': bosse, '3_ankunft': ankunft, '4_sieg': sieg, '5_welt_gerettet': welt_gerettet, '6_niederlage': niederlage}
if __name__ == '__main__':
    for n, f in ALLE.items():
        if not nur or n in nur: f().save(f'{ziel}/p_story_{n}.webp', quality=86, method=6); print(n)
