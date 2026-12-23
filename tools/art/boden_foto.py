"""Echte Boeden aus Fotos: python3 tools/art/boden_foto.py <ordner mit Fotos> assets [ort,...]
Fotos: Poly Haven (CC0), mit `holen` als erstem Wort laedt das Skript sie. Braucht numpy, opencv-python-headless.
Schreibt boden_<ort>_{c,x,y,g}: Farbe, Relief, Glanz. Die gestochenen Linien (_t) und Licht/Wasser (_l) bleiben aus den Bodenbauern in figuren/.
Der Aufbau (Weg, Teppich, Keksplatten, Fliesen) kommt aus tools/art/quellen/boden/<ort>.webp, das ist die gezeichnete Farbe von frueher."""
import sys, os, json, urllib.request, numpy as np, cv2
W, H, SE = 1920, 1080, .545; HIER = os.path.dirname(os.path.abspath(__file__))
FOTOS = 'forest_leaves_03 mud_forest brown_mud_03 brown_mud_rocks_01 cobblestone_floor_08 dark_rock snow_03 rock_face_03 rock_ground grey_roof_tiles_02'.split()

def holen(ziel):
    def g(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'generic-client'}), timeout=60).read()
    os.makedirs(ziel, exist_ok=True)
    for n in FOTOS:
        d = json.loads(g(f'https://api.polyhaven.com/files/{n}'))
        for k, z in (('Diffuse', 'c'), ('nor_gl', 'n'), ('Rough', 'r'), ('Displacement', 'h')): open(f'{ziel}/{n}_{z}.jpg', 'wb').write(g(d[k]['2k']['jpg']['url']))

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
def sst(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def rausch(seed, *felder):
    r = np.random.default_rng(seed); o = np.zeros((H, W), np.float32)
    for g, k in felder: o += k*cv2.resize(r.random((int(H/g/SE)+3, int(W/g)+3)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    return o/sum(k for _, k in felder)
def fall(n):
    """Farbe, Relief (x, y), Rauheit, Hoehe eines Fotos als eine Karte mit sieben Kanaelen."""
    q = lambda z, f: cv2.imread(f'{Q}/{n}_{z}.jpg', f).astype(np.float32)/255
    c = q('c', 1)[..., ::-1]**2.2; nn = q('n', 1)[..., ::-1]; return np.dstack([c, nn[..., :2]*2-1, q('r', 0), q('h', 0)])
def lege(F, breit, dx=0, dy=0, dreh=0.):
    """Foto auf den Boden legen, eine Kachel ist `breit` Bildpunkte breit und in der Tiefe verkuerzt."""
    s = F.shape[0]; f = breit/s
    while f < .62 and s > 256: F = cv2.resize(F, (s//2, s//2), interpolation=cv2.INTER_AREA); s //= 2; f = breit/s
    X, Y = (xx+dx)/breit, (yy+dy)/(breit*SE); k, z = np.cos(dreh), np.sin(dreh); U, V = X*k-Y*z, X*z+Y*k
    o = cv2.remap(cv2.copyMakeBorder(F, 0, 2, 0, 2, cv2.BORDER_WRAP), (U%1*s).astype(np.float32), (V%1*s).astype(np.float32), cv2.INTER_LINEAR)
    if dreh: a, b = o[..., 3].copy(), o[..., 4].copy(); o[..., 3], o[..., 4] = a*k-b*z, a*z+b*k
    return o
def misch(A, B, m, h=.5):
    """B ueber A, an der Grenze gewinnt die hoehere Stelle, damit Blaetter in Schlamm liegen statt durchzuscheinen."""
    k = sst(-.10, .10, (m-.5)*(1+h)+h*(B[..., 6]-A[..., 6])*.9)[..., None]; k = np.where(m[..., None] <= .001, 0, np.where(m[..., None] >= .999, 1, k)); return A*(1-k)+B*k
def frei(F, b, seed, dreh=1.1):
    """Zwei Lagen desselben Fotos, damit sich keine Kachel sichtbar wiederholt."""
    return misch(lege(F, b, 137*seed, 91*seed), lege(F, b*1.13, 811+53*seed, 407, dreh), sst(.42, .58, rausch(seed, (330, 1), (120, .4))))
def ton(F, farbe, satt=.5, k=1.):
    g = F[..., :3]@np.float32([.3, .59, .11]); F[..., :3] = (g[..., None]*(1-satt)+F[..., :3]*satt)*np.float32(farbe)*k; return F
def relief(F, h, k):
    """Zusaetzliche Form aus einer Hoehenkarte."""
    F[..., 3] -= cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3)*k; F[..., 4] += cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3)*k; return F

def wald(alt, l):
    weg = sst(.25, .7, cv2.GaussianBlur((alt[..., 0] > alt[..., 1]).astype(np.float32), (0, 0), 16)+.5*(rausch(3, (60, 1), (16, .7))-.5))
    laub = ton(frei(fall('forest_leaves_03'), 620, 1), (.86, 1.0, .92), .55, 1.25); erde = ton(frei(fall('mud_forest'), 700, 2), (.95, 1., 1.05), .5, 1.5); B = misch(erde, laub, sst(.30, .62, rausch(4, (260, 1), (90, .5), (24, .5), (9, .4))))
    return misch(B, ton(frei(fall('brown_mud_rocks_01'), 560, 3), (.95, .97, 1.1), .35, 1.25), weg), .35
def moor(alt, l):
    weg = sst(.25, .75, cv2.GaussianBlur((alt[..., 2] > alt[..., 1]).astype(np.float32), (0, 0), 16)+.5*(rausch(3, (60, 1), (16, .7))-.5)); s = ton(frei(fall('brown_mud_03'), 760, 5), (.86, 1., .92), .5, .95)
    B = misch(s, ton(frei(fall('mud_forest'), 700, 6), (.8, 1.1, .9), .5, 1.5), sst(.40, .70, rausch(7, (240, 1), (80, .5), (22, .5), (9, .4)))); return misch(B, ton(frei(fall('brown_mud_rocks_01'), 560, 8), (.86, 1., 1.08), .3, 1.15), weg), .75
def schloss(alt, l):
    S = ton(frei(fall('dark_rock'), 760, 2), (.9, .92, 1.25), .35, 1.); a = cv2.GaussianBlur(alt, (0, 0), .8); g = a.mean(2); d = S[..., :3].mean(2); d = d/d.mean()
    S[..., :3] = a*np.clip(.55+.45*d, .4, 1.9)[..., None]*np.float32([.95, .92, 1.05]); S[..., 3:5] *= .35; S = relief(S, cv2.GaussianBlur(g, (0, 0), 1.2), 1.1)
    t = sst(.35, .6, cv2.GaussianBlur(((alt[..., 0] > alt[..., 2]*1.5)).astype(np.float32), (0, 0), 3)); web = np.sin(xx*1.9)*np.sin(yy*3.1+xx*.1)*.5+rausch(5, (7, 1), (50, 1))-.5
    S[..., :3] = S[..., :3]*(1-t[..., None])+a*(1.+.35*web[..., None])*t[..., None]; S[..., 3:5] *= (1-t*.7)[..., None]; S = relief(S, web*t, .06); S[..., 5] = .28+.6*t; return S, .85*(1-t)+.12*t
def stadt(alt, l): S = ton(lege(fall('cobblestone_floor_08'), 560, 40, 12, .62), (.86, .95, 1.02), .45, .38); S[..., :3] *= (.55+.9*rausch(6, (260, 1), (90, .7), (30, .5)))[..., None]; return S, .80
def lebkuchen(alt, l):
    a = cv2.GaussianBlur(alt, (0, 0), 1.); keks = sst(.4, .6, cv2.GaussianBlur((alt[..., 0] > alt[..., 2]*2.4).astype(np.float32), (0, 0), 2)); keks *= sst(520, 545, yy)*sst(745, 720, yy)
    erde = ton(frei(fall('mud_forest'), 700, 2), (1.05, .85, 1.), .5, 1.5); schnee = ton(frei(fall('snow_03'), 640, 4), (.94, .92, 1.08), .5, .62); m = cv2.GaussianBlur(sst(.05, .35, alt[..., 2]), (0, 0), 16); k = sst(.05, .95, m*1.1+.9*(rausch(9, (60, 1), (18, 1), (6, 1), (3, .7))-.5)+.25*(erde[..., 6]-.5))[..., None]*.92; B = erde*(1-k)+schnee*k
    K = frei(fall('rock_ground'), 420, 6); d = K[..., :3].mean(2); K[..., :3] = a*(.45+.55*d/d.mean())[..., None]; K = relief(K, cv2.GaussianBlur(a.mean(2), (0, 0), 1.2), 4.); K[..., 6] = 1; o = B*(1-keks[..., None])+K*keks[..., None]; return o, .35
def hoehle(alt, l):
    F = ton(frei(fall('rock_face_03'), 900, 3), (1., .98, 1.), .3, .62); a = cv2.GaussianBlur(alt, (0, 0), 1.2).mean(2); r = np.clip(a/(cv2.GaussianBlur(a, (0, 0), 30)+1e-4), .35, 1.5); F[..., :3] *= (r**.8)[..., None]; return relief(F, np.clip(r, .4, 1.2), .5), .45
def schlaf(alt, l):
    S = ton(frei(fall('dark_rock'), 640, 4), (1.02, .95, 1.0), .4, 1.1); a = cv2.GaussianBlur(alt, (0, 0), .8); g = a.mean(2); d = S[..., :3].mean(2); S[..., :3] = a*np.clip(.45+.55*d/d.mean(), .35, 2.1)[..., None]*1.05; S[..., 3:5] *= .55; return relief(S, cv2.GaussianBlur(g, (0, 0), 1.2), 1.3), .62
def dach(alt, l):
    """Schiefer aus dem Foto, in Flecken nass und bemoost."""
    F = ton(lege(fall('grey_roof_tiles_02'), 760, 60, 40), (.86, .95, 1.12), .35, 1.); F[..., :3] *= (.5+.9*rausch(6, (260, 1), (90, .6), (24, .4)))[..., None]; return F, .7

def bau(ort, aus):
    q = f'{HIER}/quellen/boden/{ort}.webp'
    if not os.path.exists(q): os.makedirs(os.path.dirname(q), exist_ok=True); open(q, 'wb').write(open(f'{aus}/boden_{ort}_c.webp', 'rb').read())
    alt = cv2.resize(cv2.imread(q), (W, H), interpolation=cv2.INTER_CUBIC)[..., ::-1].astype(np.float32)/255; l = cv2.resize(cv2.imread(f'{aus}/boden_{ort}_l.webp', 0), (W, H)).astype(np.float32)/255/.8
    F, nass = globals()[ort](np.clip(alt, 0, 1)**2.2, l); F[..., :3] *= (sst(*{'stadt': (150, 330), 'lebkuchen': (170, 300), 'hoehle': (120, 260), 'dach': (205, 268)}.get(ort, (-2, -1)), yy))[..., None]; rgb = np.clip(F[..., :3], 0, 1)**(1/2.2); h = F[..., 6]; tief = sst(.02, -.12, h-cv2.GaussianBlur(h, (0, 0), 14))
    g = np.clip((1-F[..., 5])*1.1*(.5+nass)+tief*nass*.8, 0, 1)*sst(.25, .55, .4*nass+rausch(11, (300, 1), (110, .6))*.8)  # nass in Flecken, Senken zuerst
    sv = lambda n, a, k: cv2.imwrite(f'{aus}/boden_{ort}_{n}.webp', (np.clip(a, 0, 1)*255+.5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, k])
    sv('c', rgb[..., ::-1], 74); sv('x', F[..., 3]*.5+.5, 60); sv('y', F[..., 4]*.5+.5, 60); sv('g', cv2.resize(g, (W//2, H//2), interpolation=cv2.INTER_AREA), 60)
    print(ort, rgb.mean().round(3), g.mean().round(3), sum(os.path.getsize(f'{aus}/boden_{ort}_{z}.webp') for z in 'cxyg')//1000, 'kB')
if __name__ == '__main__':
    if sys.argv[1] == 'holen': holen(sys.argv[2]); sys.exit()
    Q, aus = sys.argv[1:3]
    for o in (sys.argv[3].split(',') if len(sys.argv) > 3 else 'wald moor schloss stadt lebkuchen hoehle schlaf dach'.split()): bau(o, aus)
