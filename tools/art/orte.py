"""Macht aus den gerenderten Orten Bilder in sechs bewusst verschiedenen Stilen und die gestochene Landschaft der Map:
python orte.py <ordner mit renderbildern> <ausgabe> [name,...]. Ergebnis je Ort: ort_<name>.webp und ort_<name>_m.webp (Maske: R flackert, G Nähe, B lebt)."""
import sys, numpy as np, cv2
SRC, OUT = sys.argv[1:3]; only = sys.argv[3].split(',') if len(sys.argv) > 3 else None; f32 = np.float32; W, H = 1920, 1080
sst = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1)); G = lambda im, s: cv2.GaussianBlur(im, (0, 0), s)
yy, xx = np.mgrid[0:H, 0:W].astype(f32); rng = np.random.default_rng(4)
def fbm(seed, beta, n=2048):
    r = np.random.default_rng(seed); fy = np.fft.fftfreq(n)[:, None]; fx = np.fft.fftfreq(n)[None]; f = np.hypot(fx, fy); f[0, 0] = 1
    z = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n)))/f**beta).real; o = np.argsort(np.argsort(z.ravel())).reshape(z.shape).astype(f32); return (o/o.max())[:H, :W]
def rd(n, k): return cv2.resize(cv2.imread(f'{SRC}/{n}_{k}.png', cv2.IMREAD_COLOR), (W, H), interpolation=cv2.INTER_AREA)[..., ::-1].astype(f32)/255
hx = lambda h: np.array([int(h[i:i+2], 16)/255 for i in (1, 3, 5)], f32)
mix = lambda a, b, k: a+(b-a)*(k[..., None] if isinstance(k, np.ndarray) and k.ndim == 2 else k)
lum = lambda c: c@np.array([.30, .59, .11], f32)
def near(a, h, w=.16): return 1-sst(w*.5, w, np.linalg.norm(a-hx(h), axis=2))
def edges(a, n, z, ka=.5, kn=.7, kz=.02):
    e = np.zeros((H, W), f32)
    for S, k in ((a, ka), (n, kn)):
        g = sum(np.abs(cv2.Sobel(S[..., c], cv2.CV_32F, 1, 0, ksize=3))+np.abs(cv2.Sobel(S[..., c], cv2.CV_32F, 0, 1, ksize=3)) for c in range(3))/4; e = np.maximum(e, sst(k*.5, k, g))
    g = np.abs(G(z, 1)-G(z, 3.2)); return np.maximum(e, sst(.008, .02, g)*(kz < .5))
def sat(c, k): l = lum(c)[..., None]; return np.clip(l+(c-l)*k, 0, 1)
def save(n, c, m, q=84):
    cv2.imwrite(f'{OUT}/ort_{n}.webp', (np.clip(c, 0, 1)*255+.5).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q])
    if m is not None: cv2.imwrite(f'{OUT}/ort_{n}_m.webp', cv2.resize((np.clip(m, 0, 1)*255).astype(np.uint8)[..., ::-1], (640, 360), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 80])
WELT = dict(brunnen=('#2a3560', .25), riesenkind=('#3a3f78', .4), suppe=('#3a1a4a', .35), fuchs=('#1a2a4a', .35), galgen=('#5a4a8a', .5), shop=('#0a0a1e', .3))
def load(n):
    a, no, l, z = (rd(n, k) for k in 'anlz'); md = lambda v, k: cv2.medianBlur((v*255).astype(np.uint8), k).astype(f32)/255; z = md(z[..., 0], 5)
    if n in WELT:  # Himmel steht im Tiefenbild nicht drin: an der Farbe des leeren Hintergrunds erkennen
        h, k = WELT[n]; c = hx(h); c = np.where(c > .04045, ((c+.055)/1.055)**2.4, c/12.92)*k; c = np.where(c > .0031308, 1.055*c**(1/2.4)-.055, c*12.92); z = np.where(np.abs(a-c).max(2) < .012, 1, z).astype(f32)
    return a, md(no, 5), l, z
def warp(im, dx, dy): return cv2.remap(im, xx+dx.astype(f32), yy+dy.astype(f32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
NZ = [fbm(i, b) for i, b in enumerate((1.5, 1.9, 1.0, .55))]

def brunnen():  # Sternkarte: Gold auf Nachtblau
    a, n, l, z = load('brunnen'); L = G(lum(a*l), 1.2)*2.2; warm = np.maximum(near(a, '#ffd070', .3), np.maximum(near(a, '#ffc84a', .3), near(a, '#ffe08a', .3)))
    c = np.zeros((H, W, 3), f32)+hx('#040818')
    for t0, t1, h in ((.0, .10, '#0a1a48'), (.10, .30, '#1c4aa0'), (.32, .62, '#4ab8f0'), (.7, 1.2, '#e4fbff')): c = mix(c, hx(h), sst(t0, t1, L+(NZ[0]-.5)*.05))
    c = mix(c, hx('#ffcf58')*np.clip(.35+L*.7, 0, 1)[..., None], warm); far = sst(.27, .33, z)
    # Himmelskreise hinter allem
    ov = np.zeros((H, W), np.uint8); cx, cy = 560, 330
    for r, th in ((250, 1), (262, 1), (410, 1), (560, 2), (572, 1), (760, 1), (1000, 2), (1012, 1), (1260, 1)): cv2.circle(ov, (cx, cy), r, 255, th, cv2.LINE_AA)
    for i in range(144):
        t = i*np.pi/72; r0, r1 = (572, 590 if i % 6 else 606); cv2.line(ov, (int(cx+r0*np.cos(t)), int(cy+r0*np.sin(t))), (int(cx+r1*np.cos(t)), int(cy+r1*np.sin(t))), 255, 1, cv2.LINE_AA)
    for i in range(12): t = i*np.pi/6+.13; cv2.line(ov, (int(cx+262*np.cos(t)), int(cy+262*np.sin(t))), (int(cx+1400*np.cos(t)), int(cy+1400*np.sin(t))), 120, 1, cv2.LINE_AA)
    c += (ov.astype(f32)/255*(.12+.5*far))[..., None]*hx('#c8a050')
    e = edges(a, n, z, .55, .8, .015); keep = sst(.36, .20, z); line = G(e, .6)*(.25+.75*keep); c = mix(c, hx('#ffd884'), np.clip(line*(.35+.8*sst(.05, .5, L)), 0, 1)*.85)
    # Sternbilder: Ecken der Figur werden Sterne, verbunden durch feine Linien
    st = np.zeros((H, W), f32); P = cv2.goodFeaturesToTrack((np.clip(L*keep, 0, 1)*255).astype(np.uint8), 150, .03, 34)[:, 0]; ln = np.zeros((H, W), np.uint8)
    for p in P:
        d = np.linalg.norm(P-p, axis=1)
        for j in np.argsort(d)[1:3]:
            if d[j] < 130: cv2.line(ln, tuple(int(v) for v in p), tuple(int(v) for v in P[j]), 255, 1, cv2.LINE_AA)
    c += (ln/255.)[..., None]*hx('#bfe6ff')*.35
    dust = [(rng.uniform(0, W), rng.uniform(0, H), rng.uniform(.4, 1.5)) for _ in range(900)]
    def star(x, y, s):
        r = int(4+s*16); x, y = int(x), int(y)
        if not(r < x < W-r and r < y < H-r): return
        q = np.mgrid[-r:r+1, -r:r+1].astype(f32); d = np.hypot(q[0], q[1]); st[y-r:y+r+1, x-r:x+r+1] += np.exp(-(d/(1+s))**2)*1.2+np.exp(-np.abs(q[0])*1.3)*np.exp(-np.abs(q[1])/(3*s+1))*.7*(s > .7)+np.exp(-np.abs(q[1])*1.3)*np.exp(-np.abs(q[0])/(3*s+1))*.7*(s > .7)
    for x, y in P: star(x, y, rng.uniform(.8, 2.0))
    for x, y, s in dust:
        if far[int(y), int(x)] > .2 or rng.random() < .25: star(x, y, s*.7)
    st = np.clip(st, 0, 1.3); gl = near(a, '#5fd8ff', .25)+near(a, '#ffd070', .2)
    c += st[..., None]*np.array([1, .97, .86], f32); c = 1-(1-np.clip(c, 0, 1))*np.exp(-G(np.clip(c-.45, 0, 1), 18)*.8-G(np.dstack([warm*.9, warm*.6, warm*.2]), 40)*.7)
    save('brunnen', c, np.dstack([np.clip(G(gl, 14)*1.6, 0, 1), 1-np.clip((z-.18)/.3, 0, 1), np.clip(st, 0, 1)]))

def riesenkind():  # Wachsmalkreide auf schwarzem Papier
    a, n, l, z = load('riesenkind'); sky = sst(.9, 1, z); wx, wy = (NZ[1]-.5)*26, (np.roll(NZ[1], 300, 1)-.5)*26; a, n, l = (warp(v, wx*.5, wy*.5) for v in (a, n, l)); z = warp(z, wx*.5, wy*.5)
    L = np.clip(lum(G(l, 3))*1.5, 0, 1); q = np.round(a*5); key = (q[..., 0]*1.7+q[..., 1]*2.9+q[..., 2]*4.1); ang = (key*1.3) % 3.14; ang = np.where(z < .5, np.round(ang*2)/2, .3)
    far = G(sst(.6, .75, z), 1.5); night = mix(np.tile(hx('#16235e'), (H, W, 1)), hx('#4a3a9a'), np.clip(yy/420, 0, 1)); a = mix(a, night, far); L = np.where(far > .5, .62-.25*yy/H, L)
    # Striche: Rauschen, das entlang einer Richtung verschmiert ist; jede Farbfläche hat ihre eigene Richtung
    base = np.random.default_rng(8).standard_normal((H, W)).astype(f32); S = np.zeros((H, W), f32); wsum = S.copy()
    for k in range(7):
        t = k*np.pi/7; K = np.zeros((61, 61), f32); d = np.array([np.cos(t), np.sin(t)])*28; cv2.line(K, (int(30-d[0]), int(30-d[1])), (int(30+d[0]), int(30+d[1])), 1, 2, cv2.LINE_AA); s = cv2.filter2D(base, -1, K/K.sum()); s = G(s, .7); s = (s-s.mean())/s.std()
        w = np.exp(-((np.abs((ang-t+np.pi/2) % np.pi-np.pi/2))/.25)**2); S += s*w; wsum += w
    S = S/(wsum+1e-3); gr = G(np.random.default_rng(9).standard_normal((H, W)).astype(f32), .9)*1.5; cov = sst(-.35, .35, S*.55+gr*.45+(L-.36)*2.3)
    col = sat(a, 1.25)*(.55+.62*L)[..., None]; paper = hx('#0c0a10')*(.8+.4*NZ[3])[..., None]; c = mix(paper, col, cov*.96)
    hi = sst(.55, 1.6, S*.5+(L-.75)*3); c = mix(c, np.clip(col*1.5+.12, 0, 1), hi*.7)
    # Umriss: zweimal unsicher nachgezogen
    e = edges(a, n, np.minimum(z, .6), .45, .75, .012)
    for dx, dy, h, k in ((4, -3, '#fff4dc', .75), (-5, 4, '#ffd9a0', .5)):
        o = cv2.dilate(warp(e, (NZ[1]-.5)*30+dx, (np.roll(NZ[1], 500, 0)-.5)*30+dy), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))); c = mix(c, hx(h), G(o, .8)*sst(-.7, .5, gr+S*.4)*k*np.where(z > .42, .45, 1)*(1-G(cv2.dilate((z > .8).astype(f32), np.ones((25, 25))), 6)))
    # Mond und Sterne wie vom Kind gemalt
    m = np.zeros((H, W), np.uint8); cv2.circle(m, (1130, 120), 72, 255, -1, cv2.LINE_AA); cv2.circle(m, (1168, 100), 66, 0, -1, cv2.LINE_AA)
    for i in range(13):
        x, y = 90+i*142+int(rng.integers(-40, 40)), int(rng.integers(30, 175)); r = int(rng.integers(12, 24))
        if abs(x-1130) < 120: continue
        pts = [(int(x+r*np.cos(k*2.513-1.57+i)), int(y+r*np.sin(k*2.513-1.57+i))) for k in range(6)]; cv2.polylines(m, [np.array(pts)], False, 255, 4, cv2.LINE_AA)
    mm = warp(m.astype(f32)/255, (NZ[1]-.5)*20, (NZ[2]-.5)*4); c = mix(c, hx('#ffe680'), mm*sst(-.9, .2, gr+S*.5)*far)
    sub = np.zeros((H, W), f32); cv2.ellipse(sub, (690, 640), (600, 330), 0, 0, 360, 1, -1); sub = G(sub, 60)
    save('riesenkind', c, np.dstack([G(mm+near(a, '#ffd25a', .12)*.6, 8), 1-np.clip((z-.25)/.35, 0, 1), sub]), 80)

def suppe():  # Comicdruck mit Rasterpunkten
    a, n, l, z = load('suppe'); far = sst(.30, .5, z); L = lum(G(l, 2))*1.35; em = np.max([near(a, '#ffd84a', .15), near(a, '#ff9a2a', .15), near(a, '#8aff3a', .2), near(a, '#c8ff7a', .15)], axis=0); L = np.maximum(L, em)
    A = sat(np.clip(a**.85*1.08, 0, 1), 1.35); hue = l/(l.max(2, keepdims=True)+.05); A = A*(.55+.45*hue)*1.12
    t = np.arctan2(yy-640, xx-690); ray = sst(-.12, .12, np.sin(t*18)); r = np.hypot(xx-690, yy-640); burst = mix(np.tile(hx('#1a0726'), (H, W, 1)), hx('#5c1474'), ray*np.clip(1.25-r/1500, 0, 1)); sky = (z > .55).astype(f32); sky = G(sky, .8)
    tree = np.clip(near(a, '#452460', .12)+near(a, '#3a1f52', .12)+near(a, '#2f1a44', .12), 0, 1); A = mix(A, hx('#120420'), tree); u, v = (xx+yy)*.7071/11, (xx-yy)*.7071/11; dot = np.hypot((u % 1)-.5, (v % 1)-.5)
    s1 = sst(.20, .23, L); s2 = sst(.52, .55, L); c = A*.24+hx('#1a0630')*.5; c = mix(c, A*.62, s1); c = mix(c, A, s2); tone = np.clip((L-.06)/.5, 0, 1)
    dots = sst(.02, -.02, dot-(.60*np.sqrt(np.clip(tone, 0, 1)))); c = mix(c, A*.95, dots*(1-s2)*.85); c = mix(c, np.clip(A*1.25+.18, 0, 1), sst(.98, 1.02, L)*(1-em)*.6)
    d2 = sst(.02, -.02, dot-.62*np.sqrt(np.clip((1-r/1050)*.9, 0, 1))); c = mix(c, mix(burst, hx('#9a2ab0'), d2*.5), sky*(1-tree))
    e = edges(a, n, np.minimum(z, .6), .4, .8, .012)*(1-sky*.0); e = cv2.dilate(e, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))); fg = 1-far; big = cv2.dilate(edges(a*0, n*0, np.minimum(z, .4), 1, 1, .02)*fg, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))); c = mix(c, hx('#08020c'), np.clip(G(np.maximum(e*(.4+.6*fg), big), .8)*1.3, 0, 1))
    c = np.dstack([warp(c[..., 0], xx*0+1.6, xx*0), c[..., 1], warp(c[..., 2], xx*0-1.6, xx*0)]); gl = near(a, '#8aff3a', .2)+near(a, '#c8ff7a', .15); c = 1-(1-np.clip(c, 0, 1))*np.exp(-G(np.dstack([gl*.3, gl, gl*.15]), 60)*.8-G(np.dstack([em, em*.5, em*.05]), 50)*.5)
    save('suppe', c, np.dstack([np.clip(G(em, 12)*1.4, 0, 1), 1-np.clip((z-.2)/.3, 0, 1), G(gl, 10)]), 80)

def fuchs():  # 8-Bit, 320 x 180
    a, n, l, z = load('fuchs'); em = np.maximum(near(a, '#fff27a', .15), near(a, '#ffb347', .12)); c = np.clip(sat(a, 1.15)*(l*1.55+.05)+em[..., None]*a, 0, 1); far = sst(.27, .36, z); c = mix(c, c*np.array([.5, .75, 1.1], f32)*.75, far)
    w, h = 320, 180; s = cv2.resize(c, (w, h), interpolation=cv2.INTER_AREA); e = cv2.resize(edges(a*0, n*0, np.minimum(z, .5), .6, 1.1, .014), (w, h), interpolation=cv2.INTER_AREA); f = cv2.resize(far, (w, h), interpolation=cv2.INTER_AREA); s = mix(s, s*.22, sst(.3, .55, e)*(1-f))
    s = np.clip((s-.02)*1.12, 0, 1)**.92; B = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], f32)/16-.47; s = np.clip(s+np.tile(B, (h//4, w//4))[..., None]*.055, 0, 1)
    X = s.reshape(-1, 3).astype(f32); cv2.setRNGSeed(3); w8 = np.vstack([X, X[(X.max(1)-X.min(1)) > .4].repeat(2, 0)]); _, _, P = cv2.kmeans(w8, 40, None, (3, 40, 1e-4), 2, cv2.KMEANS_PP_CENTERS); i = np.argmin(((X[:, None]-P[None])**2).sum(2), 1); s = P[i].reshape(h, w, 3)
    m = np.dstack([np.clip(G(em, 16)*1.8, 0, 1), 1-np.clip((z-.2)/.3, 0, 1), 1-far]); save('fuchs', s, m, 101)

def galgen():  # Buntglas mit Bleiruten, von hinten beleuchtet
    a, n, l, z = load('galgen'); c0 = np.clip(sat(a, 1.2)*(.45+l*.85), 0, 1); moon = np.maximum(near(a, '#ffb84a', .12), near(a, '#ffe27a', .12))
    q = np.round(cv2.bilateralFilter(a, 7, .08, 5)*9).astype(np.int64); reg = q[..., 0]*121+q[..., 1]*11+q[..., 2]; fine = np.where(z < .36, 1, 0)
    def vor(num, seed, jit):
        r = np.random.default_rng(seed); g = int(np.sqrt(num*W/H)); gy = int(g*H/W)+1; px = ((np.arange(g)+.5)/g*W)[None]+r.uniform(-jit, jit, (gy, g))*W/g; py = ((np.arange(gy)+.5)/gy*H)[:, None]+r.uniform(-jit, jit, (gy, g))*H/gy
        im = np.ones((H, W), np.uint8); im[np.clip(py, 0, H-1).astype(int), np.clip(px, 0, W-1).astype(int)] = 0; _, lab = cv2.distanceTransformWithLabels(im, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); return lab.astype(np.int64)
    r = np.hypot(xx-1035, yy-240); rays = (np.floor((np.arctan2(yy-240, xx-1035)+np.pi)/(np.pi/14))*20+np.floor(np.sqrt(r)/4.6)).astype(np.int64); cell = np.where(fine == 1, vor(420, 1, .42), np.where((z > .55) | (moon > .3), rays+5000, vor(150, 2, .4)+9000))
    k = reg*100003+cell; _, lab = np.unique(k, return_inverse=True); lab = lab.reshape(H, W); cnt = np.bincount(lab.ravel()); v = np.random.default_rng(6).uniform(.72, 1.28, len(cnt)); m = np.dstack([np.bincount(lab.ravel(), c0[..., i].ravel().astype(np.float64))/cnt for i in range(3)])[0]
    tone = m[lab].astype(f32)*v[lab][..., None].astype(f32); c = mix(tone, c0, .28)*1.35; small = (cnt[lab] < 90).astype(f32)
    b = np.zeros((H, W), f32); b[:, 1:] += (cell[:, 1:] != cell[:, :-1]); b[1:] += (cell[1:] != cell[:-1]); cl = cv2.dilate(np.clip(b, 0, 1), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (4, 4)))
    e = edges(a, n*0, np.minimum(z, .7), .3, 9, .012); strong = cv2.dilate(e, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (6, 6))); lead = np.clip(G(np.maximum(strong, cl*.92), .9)*1.25, 0, 1)
    c *= (.80+.42*NZ[0])[..., None]; c *= (.92+.16*sst(.45, .55, (np.sin(xx*.05+NZ[1]*20)*.5+.5)))[..., None]; bev = np.clip(cv2.Sobel(G(lead, 1.6), cv2.CV_32F, 0, 1, ksize=3)*-.25, 0, 1); c = mix(c, hx('#07050d'), lead)+(bev*lead)[..., None]*hx('#8a90b0')*.7
    # Spitzbogenfenster als Rahmen
    glow = G(c*(moon*1.0+.12)[..., None], 40); c = 1-(1-np.clip(c, 0, 1))*np.exp(-glow*1.1); save('galgen', c, np.dstack([G(np.maximum(moon*.7, near(a, '#ff7a3a', .15)), 10), 1-np.clip((z-.2)/.4, 0, 1), 1-lead]), 80)

def shop():  # Neonröhren in der Nacht, gespiegelt auf nassem Boden
    a, n, l, z = load('shop'); mx = a.max(2, keepdims=True); hue = np.clip(a/np.maximum(mx, .02), 0, 1); hue = mix(lum(hue)[..., None], hue, 1.7).clip(0, 1); near_ = 1-sst(.30, .36, z)
    # Röhren: Umrisse, eingefärbt in der hellsten Farbe daneben
    e = edges(a, n*0, np.minimum(z, .6), .75, 9, .02); e = np.maximum(e, edges(a*0, n, np.minimum(z, .3), .6, 1.5, .9)*.7*near_); core = np.clip(G(e, .8)*1.5, 0, 1); k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)); bri = cv2.dilate(hue*sst(.08, .5, mx), k); bri = np.clip(mix(lum(bri)[..., None], bri, 1.35), 0, 1)
    amp = near_*.95+.05; amp = np.maximum(amp, (1-near_)*(z < .9)*.42); tube = core*amp
    L = lum(l); fig_ = np.clip(1-np.hypot((xx-W*.335)/(W*.13), (yy-H*.63)/(H*.2)), 0, 1)**.5; c = a*(.05+(.30+.75*fig_)[..., None]*(L**1.7)[..., None])*mix(hx('#5a6aff'), np.ones(3, f32), near_)*(.5+.5*near_[..., None]); lamp = near(a, '#fff2ff', .14)*near_
    c += lamp[..., None]*hx('#ff9ae0')*.30; c = c*(1-tube[..., None]*.9)+bri*tube[..., None]*1.15+(np.clip(G(e, .6)*2.1-1.1, 0, 1)*amp)[..., None]*.55
    em = bri*tube[..., None]; glow = G(em, 7)*.75+G(em, 26)*.95+G(em, 90)*1.1; c = c+glow
    # Nasser Boden: Spiegelbild ab der Standlinie
    y0 = 1022*0+int(H*.965); base = np.clip((z < .30)*(yy < y0), 0, 1); line = sst(H*.79, H*.93, yy)*(np.abs(a-hx('#101024')).max(2) < .06); q = np.clip(2*H*.955-yy, 0, H-1)
    wob = (NZ[3]-.5)*22+np.sin(yy*.55)*3; ref = cv2.remap(c, (xx+wob).astype(f32), (q-(yy-H*.80)*.6).clip(0, H-1).astype(f32), cv2.INTER_LINEAR); ref = cv2.GaussianBlur(ref, (0, 0), sigmaX=2, sigmaY=13); wet = G(line.astype(f32), 1.5)*(.35+.65*sst(.35, .6, NZ[1])); c = c+ref*wet[..., None]*.62
    c = c*(1-.10*(np.abs((yy/3.2) % 1*2-1) > .55))[..., None]; c = 1-np.exp(-np.clip(c, 0, None)*1.25); c = np.clip(c+hx('#05030f'), 0, 1)
    sign = G(((yy < H*.33) & (near_ > .5) & (np.abs(xx-W*.325) < W*.2)).astype(f32), 8); save('shop', c, np.dstack([sign, G(near_, 14), wet]), 86)

def karte():  # Schwarzer Stich, Farbe liegt im Farbbild bereit und erscheint nur im Licht
    a, n, l, z = load('karte'); L = lum(l)*1.15; q = a**1.05; sh = q*np.array([.20, .17, .34], f32)+np.array([.012, .008, .035], f32); c = mix(sh, q*np.array([.72, .68, .84], f32), sst(.36, .46, L)); c = mix(c, np.clip(q*1.15, 0, 1), sst(.62, .72, L))*(.72+.56*NZ[0])[..., None]
    e = np.clip(G(edges(a, n, z, .42, .8, .01), .7)*1.2, 0, 1); c = mix(c, hx('#0e0920'), e*.8)
    nb = G(n, 2)*2-1; h = np.abs((((yy*.94+xx*.34+nb[..., 0]*12-nb[..., 2]*10+NZ[1]*14)/5.4) % 1)*2-1); h2 = np.abs((((yy*.5-xx*.86+nb[..., 0]*10+NZ[1]*14)/6.0) % 1)*2-1); k = L*(.35+.65*lum(a))*1.5
    eng = np.clip(sst(.62, .30, h+(.5-k)*1.0)*sst(.10, .35, k)*.75+sst(.5, .2, h2)*sst(.45, .8, k)*.5, 0, 1)*(1-e*.7)+e*sst(.15, .6, k)*.55
    save('karte', c, None, 80); cv2.imwrite(f'{OUT}/ort_karte_l.webp', (np.clip(eng, 0, 1)*255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 72])
for nme in ('brunnen', 'riesenkind', 'suppe', 'fuchs', 'galgen', 'shop', 'karte'):
    if not only or nme in only: globals()[nme]()
