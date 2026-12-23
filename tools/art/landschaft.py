"""Nachtlandschaft hinter der Map: echter Mondhimmel (Foto), davor Berge, Wald und Glockenturm als schwarzer Stich, gebaut aus den Bildern des Kampfplatzes.
python landschaft.py <assets> <himmel.jpg> <ausgabe>. Himmel: kloppenheim_07_puresky von Poly Haven (CC0),
https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/kloppenheim_07_puresky.jpg
Ergebnis: ort_karte.webp (so steht es im Mondlicht) und ort_karte_l.webp (Farbe, die erst im Licht der Felder erscheint)."""
import sys, json, numpy as np, cv2
A, HIMMEL, OUT = sys.argv[1:4]; f32 = np.float32; W, H = 1920, 1080; rng = np.random.default_rng(11)
sst = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1)); G = lambda im, s: cv2.GaussianBlur(im, (0, 0), s)
yy, xx = np.mgrid[0:H, 0:W].astype(f32); hx = lambda h: np.array([int(h[i:i+2], 16)/255 for i in (1, 3, 5)], f32)
def fbm1(seed, n=W, w=300, o=5):
    r = np.random.default_rng(seed); v = np.zeros(n, f32)
    for k in range(o): p = r.random(int(n*2**k/w)+4); v += np.interp(np.arange(n)*2**k/w, np.arange(len(p)), p).astype(f32)/2**k
    v = cv2.GaussianBlur(v[None], (0, 0), 3)[0]; return (v-v.min())/(v.max()-v.min())*2-1
def fbm2(seed, beta):
    r = np.random.default_rng(seed); n = 2048; f = np.hypot(np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None]); f[0, 0] = 1
    z = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n)))/f**beta).real; return ((z-z.mean())/z.std()).astype(f32)[:H, :W]
NZ = fbm2(1, 1.5); FELS = fbm2(7, 2.1); FELS = G(1-np.abs(FELS), 2); FELS = (FELS-np.roll(np.roll(FELS, -7, 1), 5, 0)); FELS /= FELS.std()*2.2

# --- Himmel: Blick nach oben zum Mond, aus dem Rundumfoto herausgerechnet
pan = cv2.imread(HIMMEL)[..., ::-1]; PH, PW = pan.shape[:2]; f = W/2/np.tan(np.radians(47)); az, el = np.radians(35-26), np.radians(17)
x, y, z = xx-W/2, -(yy-330), np.full((H, W), f, f32); y, z = y*np.cos(el)+z*np.sin(el), z*np.cos(el)-y*np.sin(el); lon = np.arctan2(x, z)+az; lat = np.arctan2(y, np.hypot(x, z))
sky = cv2.remap(pan, ((lon/2/np.pi+.5) % 1*PW).astype(f32), ((.5-np.clip(lat, .05, 1.5)/np.pi)*PH).astype(f32), cv2.INTER_AREA).astype(f32)/255
l = sky.mean(2, keepdims=True); sky = np.clip((l-.30)/.62, 0, 1)**1.9*(np.array([.62, .74, 1.0], f32)*.82+sky/np.maximum(l, .05)*.18); mond = sst(.72, .98, G(l[..., 0], 14)); sky += mond[..., None]*np.array([.24, .28, .34], f32)
hell = sst(1300, 150, np.hypot(xx-1290, (yy-120)*1.5)); sky *= (.38+.62*hell)[..., None]
bild = sky.copy(); farbe = np.zeros((H, W, 3), f32); NEBEL = np.array([.105, .135, .20], f32)

# --- Bausteine des Kampfplatzes
at = json.load(open(f'{A}/atlas.json'))['umg']; rd = lambda k, fl=cv2.IMREAD_COLOR: cv2.resize(cv2.imread(f'{A}/umg_{k}.webp', fl), (at['w'], at['h']), interpolation=cv2.INTER_LINEAR).astype(f32)/255
C, S, T, L = rd('c')[..., ::-1], rd('s')[..., 0], rd('t')[..., 0]/.8, rd('l')[..., 0]/.8; S = np.clip(S*2-1, 0, 1)
def teil(n, h, spiegel=False):
    x0, y0, w, hh, ox, oy = at['f'][n][:6]; s = h/hh; sl = np.s_[y0:y0+hh, x0:x0+w]; sz = (max(2, round(w*s)), max(2, round(h))); k = lambda a: cv2.resize(a[sl], sz, interpolation=cv2.INTER_AREA)
    c, a, li, t = k(C), k(S), k(L), k(T); 
    if spiegel: c, a, li, t, ox = c[:, ::-1], a[:, ::-1], li[:, ::-1], t[:, ::-1], w-ox
    return c, a, np.minimum(li, 1), t, ox*s, oy*s
def lege(n, x, y, h, dunst, mond=1., spiegel=False):
    """Setzt ein Teil mit dem Fuß auf (x, y). dunst 0..1: wie tief es im Nebel steht."""
    c, a, li, t, ox, oy = teil(n, h, spiegel); hh, w = a.shape; X, Y = int(x-ox), int(y-oy); x0, y0, x1, y1 = max(X, 0), max(Y, 0), min(X+w, W), min(Y+hh, H)
    if x1 <= x0 or y1 <= y0: return
    q = np.s_[y0-Y:y1-Y, x0-X:x1-X]; z = np.s_[y0:y1, x0:x1]; c, a, li, t = c[q], a[q][..., None], li[q][..., None], t[q][..., None]
    strich = sst(-.16, .16, li*.62-t)*li; v = .022+.045*li+strich*.20*mond; col = v*(c*.45+np.array([.50, .60, .80], f32)*.55)*1.9; dn = dunst*(.65+.35*np.linspace(0, 1, hh, dtype=f32)[y0-Y:y1-Y, None, None])
    bild[z] = bild[z]*(1-a)+(col*(1-dn)+NEBEL*dn)*a; farbe[z] = farbe[z]*(1-a)+c*(.10+.55*li+.5*strich)*(1-.45*dunst)*a
def huegel(oben, dunst, tint, schr=1., k=1., fels=0):
    """Füllt alles unter der Linie, mit Strichen, die der Kuppe folgen."""
    d = yy-oben[None]; a = np.clip(d+.5, 0, 1)[..., None]; g = np.gradient(oben)[None]; licht = np.clip(.45+g*.9*np.ones((H, 1), f32)+NZ*.13, 0, 1) if not fels else sst(-.5, .9, FELS); licht = licht*np.exp(-d.clip(0)/170)
    s = np.abs(((d*.9+NZ*9+xx*.10)/(5.5*k) % 1)*2-1); strich = sst(.2, -.2, s-licht*1.15); kante = np.exp(-np.abs(d-1.2)/1.3)*.5
    v = (.018+.040*licht+strich*.085*schr*licht+kante*.13*licht)[..., None]; col = v*(tint*.5+np.array([.5, .62, .85], f32)*.5)*2; dn = (dunst+(1-dunst)*.34*sst(0, 150, d)*(dunst > .05))[..., None]
    bild[:] = bild*(1-a)+(col*(1-dn)+NEBEL*dn)*a; farbe[:] = farbe*(1-a)+(tint*(.10+.30*licht+.32*strich*licht)[..., None])*(1-.4*dunst)*a

GRUEN, GRAU = np.array([.36, .62, .40], f32), np.array([.44, .46, .66], f32)
# Berge
for i, (b, h, du) in enumerate(((330, 120, .80), (352, 84, .66))):
    r = 1-np.abs(fbm1(20+i, w=430, o=2)); r = r**1.6+.34*(1-np.abs(fbm1(30+i, w=120, o=3)))-.2; o = b-h*r*(.62+.38*np.sin(np.arange(W)/W*3.1+i))-9*fbm1(40+i, w=26, o=3); huegel(o.astype(f32), du, GRAU, .9, .8, 1)
# Waldstufen, von fern nach nah. Rechts wird der Wald kahl, dort liegt das Moor.
STUFEN = [(392, 16, 34, .58, 260), (436, 20, 46, .47, 200), (492, 24, 62, .37, 150), (560, 28, 84, .27, 116), (648, 30, 112, .18, 86), (752, 30, 150, .10, 60), (868, 26, 205, .04, 40), (990, 24, 270, .0, 24)]
def turm():
    """Der Glockenturm im Moor, von Hand gezeichnet, steht hinter dem Boss."""
    s = 4; K = np.zeros((H*s//2, 460*s), np.uint8); P = lambda *p: cv2.fillPoly(K, [np.array(p, f32).__mul__(s).astype(np.int32)], 255)
    P((150, 470), (172, 230), (288, 230), (312, 470)); P((158, 236), (152, 214), (308, 214), (302, 236)); [P((a, 216), (a, 146), (a+15, 146), (a+15, 216)) for a in (164, 194, 252, 281)]
    P((140, 150), (166, 122), (206, 92), (236, 2), (262, 92), (296, 122), (324, 150)); P((20, 560), (70, 500), (112, 452), (150, 420), (170, 398), (300, 396), (330, 424), (372, 446), (410, 500), (470, 560)); P((284, 300), (330, 290), (330, 316), (286, 330)); P((214, 206), (222, 172), (232, 166), (244, 172), (254, 206))
    a = cv2.resize(K, (460, H//2), interpolation=cv2.INTER_AREA).astype(f32)/255; k = np.zeros_like(a); u = lambda *p: cv2.fillPoly(k, [np.array(p, np.int32)], 1.); u((222, 330), (222, 300), (232, 288), (242, 300), (242, 330)); u((200, 262), (200, 250), (208, 250), (208, 262)); u((262, 380), (262, 366), (270, 366), (270, 380)); return a, G(k, .7)
def setze_turm(x, y):
    a, k = turm(); hh, w = a.shape; X, Y = x-w//2, y-440; gx = np.linspace(-1, 1, w, dtype=f32)[None]; w = min(w, W-X); hh = min(hh, H-Y); gx = gx[:, :w]; z = np.s_[Y:Y+hh, X:X+w]; a, k = a[:hh, :w, None], k[:hh, :w, None]; Yl = np.arange(hh, dtype=f32)[:, None]
    li = np.clip(.42-gx*1.0+NZ[:hh, :w]*.10, 0, 1); fuge = np.maximum(np.abs((Yl/11 % 1)*2-1), 0); sch = sst(.25, -.25, fuge-li*1.1); rand = np.clip(a[..., 0]-np.roll(a[..., 0], 2, 1), 0, 1)
    fuss = sst(400, 470, Yl); li = li*(1-.85*fuss); rand = rand*(1-fuss)
    v = (.020+.05*li+.13*sch*li+.34*rand)[..., None]; col = v*np.array([.62, .72, .95], f32)*1.6; bild[z] = bild[z]*(1-a)+(col*.84+NEBEL*.16)*a+k*np.array([1.0, .62, .22], f32); farbe[z] = farbe[z]*(1-a)+np.array([.55, .50, .66], f32)*(.12+.5*li+.3*sch*li)[..., None]*a+k*np.array([1, .6, .2], f32)
def see(y0, y1, mitte, breit):
    """Wasser: spiegelt den Himmel und den Mond."""
    d = (yy-(y0+y1)/2)/((y1-y0)/2); e = 1-((xx-mitte)/breit)**2-d**2+NZ*.10; a = sst(0, .07, e)[..., None]; w = np.sin(yy*1.15+NZ*5+np.sin(xx*.021)*2.4)
    sp = cv2.remap(sky, (xx+w*7).astype(f32), np.clip(2*330-yy*.9+60, 0, 330).astype(f32), cv2.INTER_LINEAR); g = np.exp(-((xx-1290-w*22)/86)**2)*sst(-.1, .75, w+NZ*.3)
    col = sp*.42+np.array([.012, .022, .036], f32)+g[..., None]*np.array([.46, .56, .72], f32)*.75; bild[:] = bild*(1-a)+col*a; farbe[:] = farbe*(1-a)+np.array([.16, .34, .40], f32)*(.35+.4*(w > .6))[..., None]*a
    ufer = np.exp(-(e/.05)**2)[..., None]; bild[:] += ufer*np.array([.05, .065, .09], f32)*.8
for i, (b, amp, th, du, n) in enumerate(STUFEN):
    o = b+amp*fbm1(60+i, w=700, o=4)+(10 if i > 2 else 0)*np.sin(np.arange(W)/W*np.pi)
    huegel(o.astype(f32), du, GRUEN if i else GRUEN*.8, 1, .8+.12*i)
    if i == 3: setze_turm(1738, 548)
    if i == 4: see(664, 742, 1120, 520)
    pos = sorted((rng.uniform(-60, W+60), rng.uniform(-.2, 1)) for _ in range(n))
    for x, v in sorted(pos, key=lambda p: p[1]):
        xi = int(np.clip(x, 0, W-1)); moor = sst(1150, 1500, x); mitte = np.exp(-((x-960)/560)**2)
        if i >= 5 and rng.random() < mitte*(.35+.2*(i-5)): continue
        if i in (4, 5) and 640 < x < 1590 and rng.random() < .72: continue
        if x < 330 and i in (3, 4, 5): continue
        h = th*rng.uniform(.62, 1.15); y = o[xi]+v*amp*1.4+4
        if rng.random() < moor*.8: lege(rng.choice(['baum0', 'baum1', 'baum2', 'baum3']), x, y, h*1.05, du, 1, rng.random() < .5) if rng.random() < .34 else (i > 3 and lege(rng.choice(['schilf0', 'schilf1', 'stein0', 'strauch0', 'grab0', 'grab1', 'gras2']), x, y, h*.30, du))
        else: lege(rng.choice(['tanne0', 'tanne1', 'tanne2']), x, y, h, du, 1, rng.random() < .5)
    if i == 3: lege('bogen', 1010, o[1010]+6, 92, du); lege('pfahl', 560, o[560]+8, 60, du)
    if i == 4: lege('karren', 122, 520, 150, .02, 1.3); lege('feuerstelle', 214, 566, 40, .0, 1.2)
    if i == 5: [lege(n_, x_, o[x_]+10, h_, du) for n_, x_, h_ in (('zaun0', 420, 50), ('zaun1', 500, 48), ('grab0', 1380, 54), ('grab1', 1440, 50), ('grab2', 1490, 46))]
# Rahmen vorn: zwei alte Bäume fassen das Bild ein.
lege('baum2', 1880, 1120, 760, 0, .9, True); lege('baum0', 20, 1130, 620, 0, .9)
# Dort, wo die Felder liegen, ruhiger und dunkler.
ruhe = np.exp(-((yy-500)/300)**4)*sst(210, 380, xx)*sst(1720, 1560, xx); bild *= (1-.34*ruhe)[..., None]; bild *= (1-.35*sst(880, 1080, yy))[..., None]
def sichern(n, im, q, sz=None): im = im if sz is None else cv2.resize(im, sz, interpolation=cv2.INTER_AREA); cv2.imwrite(f'{OUT}/{n}.webp', (np.clip(im, 0, 1)**(1/1.12)*255+rng.uniform(-.5, .5, im.shape)+.5).clip(0, 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q])
sichern('ort_karte', bild, 88); sichern('ort_karte_l', farbe, 82, (1280, 720))
