"""Baut aus den gerenderten Bildern (Blender) die Texturen des Spiels: python build.py <cartoon-ordner> <helden-ordner> <ausgabe>
Je Figur: *_a Farbe, *_l Licht, *_n Normalen. Ergebnis: Atlanten (c Farbe, d Maske/Umriss/Schraffur, n Normalen) und Kachel-Rauschen."""
import sys, json, math, numpy as np, cv2, os
C, HD, OUT = sys.argv[1:4]; f32 = np.float32; EL = math.radians(33); W, H = 1920, 1080
sst = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def fbm(n, seed, beta):
    r = np.random.default_rng(seed); fy = np.fft.fftfreq(n)[:, None]; fx = np.fft.fftfreq(n)[None]; f = np.hypot(fx, fy); f[0, 0] = 1
    z = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n)))/f**beta).real; z -= z.min(); return (z/z.max()).astype(f32)
def eq(z):  # gleichmaessige Verteilung
    o = np.argsort(np.argsort(z.ravel())).reshape(z.shape).astype(f32); return o/o.max()
N1, N2, N3 = fbm(1024, 1, 1.5), fbm(1024, 2, 1.9), fbm(1024, 3, 1.1)
rd = lambda p: cv2.imread(p, -1).astype(f32)/255
INK = np.array([.055, .035, .10], f32)
def shade(p, env=False):
    a, l, nn = (rd(f'{p}_{k}.png') for k in 'aln'); al = a[..., 3] if a.shape[2] == 4 else np.ones(a.shape[:2], f32)
    A = a[..., 2::-1] if a.shape[2] == 4 else a[..., ::-1]; L = l[..., 0]; NN = (nn[..., 2::-1] if nn.shape[2] == 4 else nn[..., ::-1])*2-1; h, w = al.shape
    no = np.tile(N1, (2, 2))[:h, :w]; n3 = np.tile(N3, (2, 2))[:h, :w]; e = np.zeros((h, w), f32)
    for S, k in ((NN, .55), (A, .35 if env else .5)):
        g = sum(np.abs(cv2.Sobel(S[..., c], cv2.CV_32F, 1, 0, ksize=3))+np.abs(cv2.Sobel(S[..., c], cv2.CV_32F, 0, 1, ksize=3)) for c in range(3))/4
        e = np.maximum(e, sst(k*.55, k*1.25, g*(.75+.5*no)))
    e = np.clip(cv2.GaussianBlur(e, (0, 0), .8)*(.8 if env else 1.3), 0, 1); Lz = L+(no-.5)*(.24 if env else .16)
    s1, s2, s3 = sst(.40, .45, Lz), sst(.66, .71, Lz), sst(.93, .97, Lz); q = A**1.05
    sh = q*np.array([.20, .17, .34], f32)+np.array([.012, .008, .035], f32); mid = q*np.array([.62, .58, .74], f32); m = lambda a, b, s: a+(b-a)*s[..., None]
    c = m(m(m(sh, mid, s1), q, s2), np.clip(q*1.2+.03, 0, 1), s3*.7); c *= (.72+.56*no[..., None]) if env else (.86+.28*n3[..., None]); c = m(c, INK, e)
    return c.astype(f32), al, NN.astype(f32), A
def scr(n): return n[..., 0], n[..., 2]*math.cos(EL)+n[..., 1]*math.sin(EL)
def figure(p):
    c, al, nn, _ = shade(p); o = np.clip(cv2.GaussianBlur(cv2.dilate(al, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))), (0, 0), .9)*1.25, 0, 1)
    yy, xx = np.mgrid[0:al.shape[0], 0:al.shape[1]].astype(f32); nb = cv2.GaussianBlur(nn, (0, 0), 2.5); wob = N2[:al.shape[0], :al.shape[1]]*9
    h = np.abs((((yy*.94+xx*.34+nb[..., 0]*15-nb[..., 2]*13+wob)/6.2) % 1)*2-1); h2 = np.abs((((yy*.5-xx*.86+nb[..., 0]*10+wob)/6.6) % 1)*2-1)
    nx, ns = scr(nn*al[..., None]); return c*al[..., None]+INK*(1-al[..., None]), np.dstack([al, o, h]), np.dstack([nx*.5+.5, ns*.5+.5, h2])
def hero(f):
    A, N = rd(f'{HD}/hq_anime/{f}_A.png'), rd(f'{HD}/hq_anime/{f}_N.png'); a = A[..., 3]; c = A[..., 2::-1]; n = N[..., 2::-1]*2-1; e = np.zeros_like(a)
    for S, k in ((n, 1.5), (c, .75)):
        g = sum(np.abs(cv2.Sobel(S[..., j], cv2.CV_32F, 1, 0, ksize=3))+np.abs(cv2.Sobel(S[..., j], cv2.CV_32F, 0, 1, ksize=3)) for j in range(3))/3; e = np.maximum(e, sst(k*.7, k*1.3, g))
    e = e*a*.8; ink = cv2.GaussianBlur(cv2.dilate(a, np.ones((3, 3), np.uint8)), (0, 0), .6)
    o = np.clip(cv2.GaussianBlur(cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))), (0, 0), .7)*1.1, 0, 1)
    c = c*a[..., None]+(1-a[..., None])*(np.array([.07, .05, .14], f32)*ink[..., None]+(1-ink[..., None])); nx, ns = scr(n*a[..., None])
    return c, np.dstack([a, o, e]), np.dstack([nx*.5+.5, ns*.5+.5, np.zeros_like(a)])
save = lambda n, im, q=101: cv2.imwrite(f'{OUT}/{n}.webp', (np.clip(im, 0, 1)*255+.5).astype(np.uint8)[..., ::-1] if im.ndim == 3 else im, [cv2.IMWRITE_WEBP_QUALITY, q])
def pack(items, name, width):
    """items: [(name, (c,d,n), ankerx, ankery)]"""
    boxes = []
    for nm, t, ax, ay in items:
        ys, xs = np.where(t[1][..., 1] > .01); x0, x1, y0, y1 = max(0, xs.min()-2), xs.max()+3, max(0, ys.min()-2), ys.max()+3
        boxes.append((nm, [k[y0:y1, x0:x1] for k in t], ax-x0, ay-y0))
    boxes.sort(key=lambda b: -b[1][0].shape[0]); x = y = rowh = 0; meta = {}; place = []
    for nm, t, ax, ay in boxes:
        h, w = t[0].shape[:2]
        if x+w > width: x = 0; y += rowh+2; rowh = 0
        place.append((t, x, y)); meta[nm] = [int(x), int(y), int(w), int(h), round(float(ax), 1), round(float(ay), 1)]; x += w+2; rowh = max(rowh, h)
    HH = y+rowh; at = [np.zeros((HH, width, 3), f32) for _ in range(3)]
    for t, x, y in place:
        for k in range(3): at[k][y:y+t[k].shape[0], x:x+t[k].shape[1]] = t[k]
    print(name, width, HH); save(name+'_c', at[0], 93); save(name+'_d', at[1], 101); save(name+'_n', at[2], 90)
    return {'w': width, 'h': int(HH), 'f': meta}
AX, AY = 234, 204+69*1.45*math.cos(EL)
old = {'egel': 'leech', 'wolf': 'wolf', 'scheuche': 'scare', 'moorkroete': 'toad', 'ratte0': 'rat0', 'ratte1': 'rat1', 'ratte2': 'rat2', **{f'priesterin{i}': f'priest_{i}' for i in range(6)}}
items = [(k, figure(f'{C}/hd/{v}'), AX, AY) for k, v in old.items()]
items += [(k, figure(f'{C}/neu/{k}'), 234, 405) for k in ('knecht', 'kroete', 'irrlicht', 'irrlichtG')]+[(k, figure(f'{C}/neu/{k}'), 310, 514.6) for k in ('riese', 'gloeckner')]
M = {'fig': pack(items, 'fig', 1024)}
HF = [30, 32, 34, 36]+list(range(38, 54))+[54, 56, 58, 62, 66, 70, 72, 74, 76, 78, 80, 82, 84, 86, 88, 92, 96]+list(range(180, 240, 6))
# Der Held wird seit src/game/anime.ts im Spiel gezeichnet. Seine Texturen und der Eintrag 'hero' in atlas.json werden nicht mehr gebraucht.
heroes = [(str(f), hero(f), 299, 374) for f in HF]; M['hero'] = pack(heroes, 'hero', 2048)
# Axtblatt je Bild (fuer Aufladung) aus den alten Daten
# Welt
c, _, nn, _ = shade(f'{C}/hd/env', True); A = cv2.GaussianBlur(cv2.imread(f'{C}/hd/env_a.png').astype(f32)[..., :3]/255, (0, 0), 1); b = cv2.GaussianBlur(nn, (0, 0), 1); YY, XX = np.mgrid[0:H, 0:W].astype(f32)
g = sum(np.hypot(cv2.Sobel(S[..., k], cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(S[..., k], cv2.CV_32F, 0, 1, ksize=3))*w for S, w in ((b, .35), (A, 1.1)) for k in range(3))
EED = sst(.30, .62, g)*sst(-.02, .05, g-cv2.GaussianBlur(g, (0, 0), 3)); nb = cv2.GaussianBlur(nn, (0, 0), 5); wn = np.tile(N2, (2, 2))[:H, :W]
EH = np.abs((((YY*.97+XX*.2+nb[..., 0]*34-nb[..., 2]*22+wn*14)/8.4) % 1)*2-1); EH2 = np.abs((((YY*.5-XX*.87+nb[..., 0]*18+wn*10)/9.4) % 1)*2-1)
d = sst(430, 0, YY)[..., None]; c = c*np.array([.50, .56, .80], f32); c = c*(1-.55*d)+np.array([.10, .17, .27], f32)*d*.55; c *= (1-.72*sst(.45, 1.15, np.hypot((XX-960)/1250, (YY-590)/690)))[..., None]
save('welt_c', np.clip(c*2, 0, 1), 92); save('welt_d', np.dstack([EED, EH, EH2]), 88)
save('rauschen', cv2.resize(np.dstack([N1, N2, N3]), (512, 512), interpolation=cv2.INTER_AREA), 92)
json.dump(M, open(f'{OUT}/atlas.json', 'w'), separators=(',', ':'))
# Portraits: farbig mit hellem Umriss
def por(nm, t, size=300):
    c, d, _ = t; ys, xs = np.where(d[..., 1] > .01); sl = (slice(max(0, ys.min()-2), ys.max()+3), slice(max(0, xs.min()-2), xs.max()+3)); c, d = c[sl], d[sl]
    rim = np.clip(d[..., 1]-cv2.erode(d[..., 1], np.ones((3, 3), np.uint8)), 0, 1)[..., None]; q = np.clip(c*1.35, 0, 1)*(1-rim)+np.array([.86, .83, .78], f32)*rim
    im = np.dstack([q[..., ::-1], d[..., 1]]); s = size/max(im.shape[:2]); im = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC); cv2.imwrite(f'{OUT}/p_{nm}.webp', (np.clip(im, 0, 1)*255+.5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
for nm, t, *_ in items:
    if nm[-1] in '0123456789' and nm not in ('ratte0', 'priesterin0'): continue
    por(nm.rstrip('0'), t)
por('held', heroes[-1][1], 420)
