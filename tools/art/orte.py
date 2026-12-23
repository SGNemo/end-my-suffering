"""Legt über die gerenderten Orte sechs bewusst verschiedene, aber gleich düstere Stile:
python orte.py <ordner mit renderbildern> <ausgabe> [name,...]. Ergebnis je Ort: ort_<name>.webp und ort_<name>_m.webp (Maske: R flackert, G Nähe, B lebt)."""
import sys, numpy as np, cv2
from schatten import schatten, hell_aus_form
SRC, OUT = sys.argv[1:3]; only = sys.argv[3].split(',') if len(sys.argv) > 3 else None; f32 = np.float32; W, H = 1920, 1080
sst = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1)); G = lambda im, s: cv2.GaussianBlur(im, (0, 0), s)
yy, xx = np.mgrid[0:H, 0:W].astype(f32); rng = np.random.default_rng(4)
def fbm(seed, beta, n=2048):
    r = np.random.default_rng(seed); fy = np.fft.fftfreq(n)[:, None]; fx = np.fft.fftfreq(n)[None]; f = np.hypot(fx, fy); f[0, 0] = 1
    z = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n)))/f**beta).real; o = np.argsort(np.argsort(z.ravel())).reshape(z.shape).astype(f32); return (o/o.max())[:H, :W]
NZ = [fbm(i, b) for i, b in enumerate((1.5, 1.9, 1.0, .55))]
def rd(n, k): return cv2.resize(cv2.imread(f'{SRC}/{n}_{k}.png', cv2.IMREAD_COLOR), (W, H), interpolation=cv2.INTER_AREA)[..., ::-1].astype(f32)/255
hx = lambda h: np.array([int(h[i:i+2], 16)/255 for i in (1, 3, 5)], f32)
mix = lambda a, b, k: a+(b-a)*(k[..., None] if isinstance(k, np.ndarray) and k.ndim == 2 else k)
lum = lambda c: c@np.array([.30, .59, .11], f32)
def sat(c, k): l = lum(c)[..., None]; return np.clip(l+(c-l)*k, 0, 1)
def kante(n, z, kn=.8, breit=1.):
    """Umrisse aus Form und Tiefe, nur im Vordergrund."""
    g = sum(np.abs(cv2.Sobel(n[..., c], cv2.CV_32F, 1, 0, ksize=3))+np.abs(cv2.Sobel(n[..., c], cv2.CV_32F, 0, 1, ksize=3)) for c in range(3))/4; d = np.abs(G(z, 1)-G(z, 3.2)); return np.clip(G(np.maximum(sst(kn*.5, kn, g)*.8, sst(.006, .018, d)*(z < .9)), .7*breit)*1.3, 0, 1)
FORM = [None]
def load(n):
    b, no, z = rd(n, 'b'), rd(n, 'n'), rd(n, 'z')[..., 0]; leer = no.max(2) < .02; z = np.where(leer, 1, cv2.medianBlur((z*255).astype(np.uint8), 3).astype(f32)/255).astype(f32)
    N = np.dstack([no[..., 0], no[..., 2], 1-no[..., 1]])*2-1; FORM[0] = G(np.where(leer, .66, np.minimum(hell_aus_form(N), .66)).astype(f32), 1.4); return b, no, z
def links(n, k):
    """Rückt ein Bild k Punkte nach links, damit die Auswahl nichts Wichtiges verdeckt."""
    r = load(n); FORM[0] = np.roll(FORM[0], -k, 1); return [np.concatenate([v[:, k:], v[:, -1:].repeat(k, 1)], 1) for v in r]
def save(n, c, m, q=84, k=.45, leucht=0):
    """k: Stärke der gemeinsamen Schattierung des Spiels. Was selbst leuchtet, bleibt hell."""
    c = np.clip(c, 0, 1)
    if c.shape[0] == H: licht = np.maximum(sst(.72, .95, G(c.max(2), 2)), leucht); c = mix(c, schatten(c, FORM[0], 1).astype(f32), k*(1-licht))
    cv2.imwrite(f'{OUT}/ort_{n}.webp', (np.clip(c, 0, 1)*255+.5).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q])
    cv2.imwrite(f'{OUT}/ort_{n}_m.webp', cv2.resize((np.clip(m, 0, 1)*255).astype(np.uint8)[..., ::-1], (640, 360), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 80])
nah = lambda z, a=.24, b=.6: 1-np.clip((z-a)/b, 0, 1)

def brunnen():  # Sternkarte: Kupferstich auf Nachtblau, Gold nur auf Münzen, Kreisen und Sternen
    b, n, z = load('brunnen'); L = np.clip(lum(b)*1.9, 0, 1)**.8; gold = sst(.05, .22, b[..., 0]-b[..., 2])*(z < .5); far = sst(.30, .42, z)
    c = np.zeros((H, W, 3), f32)+hx('#03050f')
    for t0, t1, h in ((.03, .24, '#081230'), (.22, .55, '#1a3a68'), (.52, .92, '#6fa0c0'), (.85, 1.1, '#e0f0f6')): c = mix(c, hx(h), sst(t0, t1, L))
    N = G(n, 7); ph = (N[..., 2]*30+N[..., 0]*20)+yy*.13; st = sst(.15, .8, np.abs((ph % 1)*2-1)); c = c*(.62+.55*st*(1-far)+.38*far)[..., None]  # Stichlinien folgen der Form
    ov = np.zeros((H, W), np.uint8); cx, cy = 750, 420
    for r, th in ((330, 1), (342, 1), (470, 2), (482, 1), (640, 1), (820, 2), (832, 1), (1080, 1)): cv2.circle(ov, (cx, cy), r, 255, th, cv2.LINE_AA)
    for i in range(144): t = i*np.pi/72; r1 = 500 if i % 6 else 516; cv2.line(ov, (int(cx+482*np.cos(t)), int(cy+482*np.sin(t))), (int(cx+r1*np.cos(t)), int(cy+r1*np.sin(t))), 255, 1, cv2.LINE_AA)
    for i in range(12): t = i*np.pi/6+.13; cv2.line(ov, (int(cx+342*np.cos(t)), int(cy+342*np.sin(t))), (int(cx+1400*np.cos(t)), int(cy+1400*np.sin(t))), 120, 1, cv2.LINE_AA)
    c += (ov.astype(f32)/255*far*.42)[..., None]*hx('#c8a050'); e = kante(n, z, 1.0); c = mix(c, hx('#c8a868'), e**1.6*(1-far)*(.05+.42*sst(.05, .5, L))); c = mix(c, hx('#ffc65a')*np.clip(.35+lum(b)*1.9, 0, 1.1)[..., None], gold*.9)
    s = np.zeros((H, W), f32)
    for _ in range(620):
        x, y, k = int(rng.uniform(20, W-20)), int(rng.uniform(20, H*.7)), rng.uniform(.3, 1.5)
        if far[y, x] > .5: q = np.mgrid[-14:15, -14:15].astype(f32); d = np.hypot(q[0], q[1]); s[y-14:y+15, x-14:x+15] += np.exp(-(d/(.7+k*.7))**2)*k+np.exp(-np.abs(q[0])*1.6)*np.exp(-np.abs(q[1])/(3*k))*.7*(k > 1.1)+np.exp(-np.abs(q[1])*1.6)*np.exp(-np.abs(q[0])/(3*k))*.7*(k > 1.1)
    s = np.clip(s, 0, 1.2); c += s[..., None]*hx('#dfe8f4')*.8; wasser = sst(.05, .3, b[..., 2]-b[..., 0])*(z < .30)*np.exp(-((xx-750)/220)**2-((yy-700)/170)**2); c = 1-(1-np.clip(c, 0, 1))*np.exp(-G(gold[..., None]*hx('#ffb040')*(yy > 380)[..., None], 26)*.5)
    save('brunnen', c, np.dstack([wasser, nah(z), np.clip(s, 0, 1)]))

def riesenkind():  # Weiße Kreide auf schwarzem Papier, Farbe nur am Funkeln in der Tasche
    b, n, z = load('riesenkind'); L = np.clip(lum(b)*1.2, 0, 1)**.85; gold = sst(.06, .3, b[..., 0]-b[..., 2]); rot = sst(.05, .12, b[..., 0]-np.maximum(b[..., 1], b[..., 2]))*np.exp(-((xx-640)/160)**2-((yy-680)/160)**2)
    N = G(n, 5); ang = np.arctan2(N[..., 2]-.5, N[..., 0]-.5)+np.pi/2; ang = np.where(z > .5, 1.3, ang); basis = np.random.default_rng(8).standard_normal((H, W)).astype(f32); S = np.zeros((H, W), f32); wsum = S.copy()
    for k in range(9):
        t = k*np.pi/9; K = np.zeros((49, 49), f32); d = np.array([np.cos(t), np.sin(t)])*22; cv2.line(K, (int(24-d[0]), int(24-d[1])), (int(24+d[0]), int(24+d[1])), 1, 1, cv2.LINE_AA); s = G(cv2.filter2D(basis, -1, K/K.sum()), .5); s = (s-s.mean())/s.std(); w = np.exp(-((np.abs((ang-t+np.pi/2) % np.pi-np.pi/2))/.2)**2); S += s*w; wsum += w
    S /= wsum+1e-3; korn = np.random.default_rng(9).standard_normal((H, W)).astype(f32); d = sst(-.55, .75, S*.6+korn*.30+(L-.42)*3.4)*sst(.02, .16, L)
    c = np.zeros((H, W, 3), f32)+hx('#08080a')*(.7+.6*NZ[3])[..., None]; c = mix(c, hx('#d9d6cd')*(.18+.86*L)[..., None], d); c = mix(c, hx('#0a0a0c'), G((L < .10).astype(f32), 2)*.35); e = kante(n, z, .9); c = mix(c, hx('#cfccc4'), e*sst(-1.2, .8, korn+S)*np.where(z > .42, .10, .42)*(.25+L)); wisch = G(L*(z < .5), 28)*.10; c += wisch[..., None]*hx('#c8ccd8')
    c = mix(c, c*hx('#d88a86')*1.1, np.clip(rot*1.6, 0, 1)); fk = sst(.55, .95, b.max(2))*np.exp(-((xx-860)/220)**2-((yy-990)/150)**2)*gold; c = mix(c, c*hx('#ffcf80')*1.5, gold*(z < .4)*.9*(1-np.clip(rot*2, 0, 1))); c = 1-(1-np.clip(c, 0, 1))*np.exp(-G(fk[..., None]*hx('#ffb84a'), 24)*4-G(fk[..., None]*hx('#ffb84a'), 5)*2)
    sub = G(((z < .45) & (yy > 380)).astype(f32), 40)*.35; save('riesenkind', c, np.dstack([G(fk, 14)*3, nah(z), sub]), 80, .2)

def suppe():  # Schwarzer Comic: harte Flächen, nur Giftgrün und Violett
    b, n, z = load('suppe'); L = np.clip(b.max(2), 0, 1)*np.where(z > .29, .55, .80); L = cv2.bilateralFilter(L.astype(f32), 9, .12, 7); gr = cv2.bilateralFilter((b[..., 1]-np.maximum(b[..., 0]*.75, b[..., 2])).astype(f32), 9, .1, 7); feuer = sst(.10, .3, b[..., 0]-b[..., 2])*(yy > 900)*(b[..., 0] > b[..., 1])
    gk = sst(-.01, .02, gr); far = sst(.285, .30, z); r = np.hypot(((xx*.7071+yy*.7071)/8.5) % 1-.5, ((-xx*.7071+yy*.7071)/8.5) % 1-.5); P = lambda t: sst(.05, -.05, r-.72*np.sqrt(np.clip(t, 0, 1)))
    dunkel = mix(np.tile(hx('#160a26'), (H, W, 1)), hx('#0c2010'), gk); mitte = mix(np.tile(hx('#3d1c66'), (H, W, 1)), hx('#2f6a1c'), gk); hell = mix(np.tile(hx('#6a3aa0'), (H, W, 1)), hx('#74c832'), gk)
    c = np.zeros((H, W, 3), f32)+hx('#050308'); c = mix(c, dunkel, sst(.055, .07, L)); c = mix(c, mitte, np.maximum(sst(.20, .215, L), P((L-.10)/.12)*sst(.09, .11, L))*(1-far*.75)); c = mix(c, hell, np.maximum(sst(.46, .48, L), P((L-.32)/.17)*sst(.31, .33, L))*(1-far*.8)); glanz = sst(.93, .97, lum(np.clip(b*1.2, 0, 1)))*((yy > 640) | ((yy > 300) & (yy < 460) & (np.abs(xx-770) < 120))); c = mix(c, hx('#e6ffb0'), glanz)
    c = mix(c, hx('#ff8a2a')*np.clip(b[..., 0]*1.4+.1, 0, 1)[..., None], feuer); e = kante(n, z, 1.1, 1.3); c = mix(c, hx('#040206'), np.clip(e*1.3, 0, 1)*(1-far*.6)); licht = (glanz+sst(.6, .9, L)*gk*.35)[..., None]*hx('#7aff3a'); c = 1-(1-np.clip(c, 0, 1))*np.exp(-G(licht, 45)*.8)
    save('suppe', c, np.dstack([np.clip(G(np.maximum(feuer, gk*sst(.1, .5, L)), 12), 0, 1), nah(z), G(glanz, 6)]), 86, 0)

def fuchs():  # 8-Bit: 320 x 180, 28 Farben, Kerzenlicht
    b, n, z = links('fuchs', 70); em = sst(.75, .98, b.max(2)); w, h = 320, 180; far = sst(.30, .42, z); c = sat(np.clip(b*1.35, 0, 1)**.86, 1.12); e = kante(n, z, 1.2, 1.4)
    k = lambda v: cv2.resize(v, (w, h), interpolation=cv2.INTER_AREA); s = k(c.astype(f32)); s = mix(s, np.maximum(k(cv2.dilate(c*em[..., None], np.ones((3, 3)))), s), k(em)); s = mix(s, s*.35, sst(.35, .6, k(e))*(1-k(far))*(1-k(em)))
    B = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], f32)/16-.47; s = np.clip(s+np.tile(B, (h//4, w//4))[..., None]*.045*np.clip(s.max(2, keepdims=True)*6, .3, 1), 0, 1); X = s.reshape(-1, 3).astype(f32); cv2.setRNGSeed(3); w8 = np.vstack([X, X[X.max(1) > .22].repeat(3, 0)]); _, _, P = cv2.kmeans(w8, 28, None, (3, 40, 1e-4), 2, cv2.KMEANS_PP_CENTERS); i = np.argmin(((X[:, None]-P[None])**2).sum(2), 1)
    save('fuchs', P[i].reshape(h, w, 3), np.dstack([np.clip(G(em, 16)*2+G(em, 90)*1.5, 0, 1), nah(z), 1-far]), 101)

def galgen():  # Buntglas mit Bleiruten bei Nacht, nur der Mond steht dahinter
    b, n, z = links('galgen', 80); mond = sst(.5, .7, b[..., 0])*sst(.45, .6, b[..., 1])*(z > .4); my, mx = (float((q*mond).sum()/mond.sum()) for q in (yy, xx)); far = z > .36
    def vor(num, seed, jit):
        r = np.random.default_rng(seed); g = int(np.sqrt(num*W/H)); gy = int(g*H/W)+1; px = ((np.arange(g)+.5)/g*W)[None]+r.uniform(-jit, jit, (gy, g))*W/g; py = ((np.arange(gy)+.5)/gy*H)[:, None]+r.uniform(-jit, jit, (gy, g))*H/gy; im = np.ones((H, W), np.uint8); im[np.clip(py, 0, H-1).astype(int), np.clip(px, 0, W-1).astype(int)] = 0; return cv2.distanceTransformWithLabels(im, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)[1].astype(np.int64)
    r = np.hypot(xx-mx, yy-my); strahl = (np.floor((np.arctan2(yy-my, xx-mx)+np.pi)/(np.pi/14))*20+np.floor(np.sqrt(r)/4.4)).astype(np.int64); teil = np.digitize(z, [.265, .30, .36, .5]); zell = np.where(far, strahl+5000, vor(620, 1, .42)+teil*20000); hl = np.digitize(G(lum(b), 5), [.03, .09, .2])*(~far); key = zell*8+hl+mond.round().astype(np.int64)*400000
    _, lab = np.unique(key, return_inverse=True); lab = lab.reshape(H, W); cnt = np.bincount(lab.ravel()); m = np.dstack([np.bincount(lab.ravel(), b[..., i].ravel().astype(np.float64))/cnt for i in range(3)])[0]; v = np.random.default_rng(6); q = m[lab].astype(f32); hell = v.uniform(.65, 1.35, len(cnt))[lab].astype(f32)[..., None]
    farben = np.array([hx(h) for h in ('#1c3a8a', '#3a1f7a', '#123a5a', '#5a1a4a', '#241a5a')]); ton = farben[v.integers(0, 5, len(cnt))[lab]]; himmel = ton*(.16+.95*np.exp(-r/330))[..., None]; vorn = mix(q*1.7, ton*lum(q)[..., None]*4.2, .55); c = np.where(far[..., None], himmel, vorn)*hell; c = mix(c, hx('#ffc860')*(.80+.35*NZ[0])[..., None]*hell**.4, mond); c = mix(c, b*1.6, np.where(far, 0, .30))
    g = np.zeros((H, W), f32); g[:, 1:] += zell[:, 1:] != zell[:, :-1]; g[1:] += zell[1:] != zell[:-1]; naht = cv2.dilate(np.clip(g, 0, 1), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))*np.where(far, .9, .62); um = cv2.dilate(sst(.008, .02, np.abs(G(z, 1)-G(z, 3.2))), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))); blei = np.clip(G(np.maximum(naht, um).astype(f32), .9)*1.2, 0, 1)
    auge = sst(.25, .5, b[..., 0]-b[..., 2])*(z < .30)*(np.hypot(xx-mx-58, yy-my-72) < 42); blei *= 1-G(auge, 2).clip(0, 1); c *= (.82+.36*NZ[0])[..., None]; bev = np.clip(cv2.Sobel(G(blei, 1.6), cv2.CV_32F, 0, 1, ksize=3)*-.25, 0, 1); c = mix(c, hx('#040308'), blei)+(bev*blei)[..., None]*hx('#6a7090')*.5; c = mix(c, b*1.3, auge)
    c = 1-(1-np.clip(c, 0, 1))*np.exp(-G((mond*1.0)[..., None]*hx('#ff9a40'), 60)*.55); save('galgen', c, np.dstack([G(np.maximum(mond*.7, auge), 10), nah(z), 1-blei]), 80, .25); print('mond', mx, my)

def shop():  # Neon im Regen: dunkle Bude, wenige Röhren, Spiegelung
    b, n, z = load('shop'); em = sst(.82, .97, b.max(2)); c = sat(b, 1.1)*1.35; c = np.clip(c, 0, 1); c = mix(c*c*1.1, c, .6)*1.15; fern = sst(.33, .5, z); e = kante(n, z, .9); L = lum(b)
    rand = cv2.dilate(sat(b, 1.6), np.ones((5, 5)))*e[..., None]*(1-em)[..., None]; c = c*(1-e*.45)[..., None]+rand*.85*(1-fern)[..., None]; zahn = em*(yy < 230)*(np.abs(xx-750) < 160); kern = em[..., None]*np.where((zahn > .1)[..., None], hx('#ff7ac8'), sat(b, 1.7)); c += G(kern, 6)*.45+G(kern, 24)*.6+G(kern, 95)*1.3
    c = c+(G(NZ[1], 6)*fern*.05*np.exp(-((xx-750)/700)**2))[..., None]*hx('#7a5aff'); c = c*(1-.07*(np.abs((yy/3.2) % 1*2-1) > .55))[..., None]; nass = sst(1000, 1070, yy)*.6; c = 1-np.exp(-np.clip(c, 0, None)*1.2); save('shop', c, np.dstack([G(zahn, 10).clip(0, 1)*2, nah(z), nass]), 86, .35, np.clip(G(em, 2)*2, 0, 1))

for nme in ('brunnen', 'riesenkind', 'suppe', 'fuchs', 'galgen'):  # der Shop ist ein Bild des Auftraggebers
    if not only or nme in only: globals()[nme]()
