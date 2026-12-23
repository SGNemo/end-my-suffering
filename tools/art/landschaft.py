"""Nachtlandschaft hinter der Map: echter Mondhimmel (Foto), davor Berge, Wald und Glockenturm als schwarzer Stich, gebaut aus den Bildern des Kampfplatzes.
python landschaft.py <assets> <himmel.jpg> <ausgabe> [karte|schloss|stadt|lebkuchen|hoehle|schlaf]. Himmel: kloppenheim_07_puresky von Poly Haven (CC0),
https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/kloppenheim_07_puresky.jpg
karte: Wald und Moor mit dem Glockenturm. schloss: das Scherbenschloss mit dem Spiegelturm. stadt: die stille Stadt mit dem Rathausturm, dessen Uhr steht.
lebkuchen: der Lebkuchenwald mit dem Knusperhaus. hoehle: die Kerzenhöhle, ganz ohne Himmel. schlaf: das schlafende Schloss hinter der Dornenhecke, hier ist seit hundert Jahren Abend.
Ergebnis: ort_<name>.webp (so steht es im Mondlicht) und ort_<name>_l.webp (Farbe, die erst im Licht der Felder erscheint)."""
import sys, json, numpy as np, cv2
from schatten import schatten, S as SW
A, HIMMEL, OUT = sys.argv[1:4]; ORT = sys.argv[4] if len(sys.argv) > 4 else 'karte'; SCHLOSS = ORT == 'schloss'; STADT = ORT == 'stadt'; LEB = ORT == 'lebkuchen'; HOEHLE = ORT == 'hoehle'; SCHLAF = ORT == 'schlaf'; f32 = np.float32; W, H = 1920, 1080; rng = np.random.default_rng(11)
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
pan = cv2.imread(HIMMEL)[..., ::-1]; PH, PW = pan.shape[:2]; f = W/2/np.tan(np.radians(47)); az, el = np.radians(35+20 if SCHLOSS else 35+4 if STADT else 35-10 if LEB else 35-26), np.radians(24 if SCHLOSS else 20 if STADT else 17)
x, y, z = xx-W/2, -(yy-330), np.full((H, W), f, f32); y, z = y*np.cos(el)+z*np.sin(el), z*np.cos(el)-y*np.sin(el); lon = np.arctan2(x, z)+az; lat = np.arctan2(y, np.hypot(x, z))
sky = cv2.remap(pan, ((lon/2/np.pi+.5) % 1*PW).astype(f32), ((.5-np.clip(lat, .05, 1.5)/np.pi)*PH).astype(f32), cv2.INTER_AREA).astype(f32)/255
l = sky.mean(2, keepdims=True); sky = np.clip((l-.30)/.62, 0, 1)**1.9*(np.array([.62, .74, 1.0], f32)*.82+sky/np.maximum(l, .05)*.18); mond = sst(.72, .98, G(l[..., 0], 14)); sky += mond[..., None]*np.array([.24, .28, .34], f32)
hell = sst(1300, 150, np.hypot(xx-1290, (yy-120)*1.5)); sky *= (.38+.62*hell)[..., None]

if SCHLOSS: sky = np.clip(sky.mean(2, keepdims=True)*(np.array([.62, .30, .56], f32)+np.array([.30, .46, .50], f32)*sst(.18, .62, sky.mean(2))[..., None])*1.05+sky*.10, 0, 1.2)
if STADT: sky = np.clip(sky.mean(2, keepdims=True)*(np.array([.26, .50, .52], f32)+np.array([.26, .46, .32], f32)*sst(.16, .62, sky.mean(2))[..., None])*1.05+sky*.06, 0, 1.2)
if LEB: sky = np.clip(sky.mean(2, keepdims=True)*(np.array([.50, .40, .66], f32)+np.array([.42, .22, .20], f32)*sst(.16, .62, sky.mean(2))[..., None])*1.05+sky*.08, 0, 1.2)
if HOEHLE: sky = (np.array([.020, .021, .030], f32)*(1+.5*NZ[..., None]*.4)*np.exp(-(((xx-1000)/760)**2+((yy-330)/300)**2))[..., None]).astype(f32)
if SCHLAF:  # stehender Abend: unten Glut, oben Pflaume
    q_ = np.clip(yy/470, 0, 1)[..., None]; l_ = sky.mean(2, keepdims=True); sky = (l_*1.15+.10+.34*q_**2.2)*(np.array([.46, .22, .34], f32)*(1-sst(.0, .55, q_))+np.array([.98, .36, .16], f32)*sst(.0, .55, q_)*(1-sst(.6, 1, q_))+np.array([1.25, .62, .22], f32)*sst(.6, 1, q_)); sky = np.clip(sky*(.50+.50*np.exp(-((xx-1180)/760)**2))[..., None], 0, 1.1)
bild = sky.copy(); farbe = np.zeros((H, W, 3), f32); NEBEL = np.array([.125, .075, .15] if SCHLOSS else [.070, .125, .130] if STADT else [.135, .100, .165] if LEB else [.30, .115, .060] if SCHLAF else [.022, .020, .026] if HOEHLE else [.105, .135, .20], f32)

# --- Bausteine des Kampfplatzes
PRE = 'tumg' if STADT else 'lumg' if LEB else 'humg' if HOEHLE else 'fumg' if SCHLAF else 'umg'; at = json.load(open(f'{A}/atlas.json'))[PRE]; rd = lambda k, fl=cv2.IMREAD_COLOR: cv2.resize(cv2.imread(f'{A}/{PRE}_{k}.webp', fl), (at['w'], at['h']), interpolation=cv2.INTER_LINEAR).astype(f32)/255
C, S, T, L = rd('c')[..., ::-1], rd('s')[..., 0], rd('t')[..., 0]/.8, rd('l')[..., 0]/.8; S = np.clip(S*2-1, 0, 1)
NX, NY = rd('x')[..., 0]*2-1, rd('y')[..., 0]*2-1; HELL = np.clip(.5+.5*(SW['licht'][0]*NX+SW['licht'][1]*NY+.30), 0, 1)
def teil(n, h, spiegel=False):
    x0, y0, w, hh, ox, oy = at['f'][n][:6]; s = h/hh; sl = np.s_[y0:y0+hh, x0:x0+w]; sz = (max(2, round(w*s)), max(2, round(h))); k = lambda a: cv2.resize(a[sl], sz, interpolation=cv2.INTER_AREA)
    c, a, li, t, he = k(C), k(S), k(L), k(T), k(HELL)
    if spiegel: c, a, li, t, he, ox = c[:, ::-1], a[:, ::-1], li[:, ::-1], t[:, ::-1], k(np.clip(HELL-SW['licht'][0]*NX, 0, 1))[:, ::-1], w-ox
    return schatten(c, he, 1), a, np.minimum(li, 1)*(.35+.65*sst(.40, .62, he)), t, ox*s, oy*s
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
    """Wasser oder blanker Spiegelboden: spiegelt den Himmel und den Mond."""
    d = (yy-(y0+y1)/2)/((y1-y0)/2); e = 1-((xx-mitte)/breit)**2-d**2+NZ*.10; a = sst(0, .07, e)[..., None]; w = np.sin(yy*1.15+NZ*5+np.sin(xx*.021)*2.4)
    sp = cv2.remap(sky, (xx+w*7).astype(f32), np.clip(2*330-yy*.9+60, 0, 330).astype(f32), cv2.INTER_LINEAR); g = np.exp(-((xx-1290-w*22)/86)**2)*sst(-.1, .75, w+NZ*.3)
    col = sp*.42+np.array([.012, .022, .036], f32)+g[..., None]*np.array([.95, .42, .14] if SCHLAF else [.46, .56, .72], f32)*.75; bild[:] = bild*(1-a)+col*a; farbe[:] = farbe*(1-a)+np.array([.16, .34, .40], f32)*(.35+.4*(w > .6))[..., None]*a
    ufer = np.exp(-(e/.05)**2)[..., None]; bild[:] += ufer*np.array([.05, .065, .09], f32)*.8

# --- Scherbenschloss
GLAS = [hx(h) for h in ('#ff4a6a', '#ffb43a', '#3ad0ff', '#8a5aff', '#4aff9a', '#ff7ad0')]
def flaeche(pts, s=3):
    """Weiche Maske eines Vielecks."""
    P = np.array(pts, f32); x0, y0 = np.floor(P.min(0)).astype(int)-3; x1, y1 = np.ceil(P.max(0)).astype(int)+3; x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W), min(y1, H)
    if x1 <= x0 or y1 <= y0: return None
    m = np.zeros(((y1-y0)*s, (x1-x0)*s), np.uint8); cv2.fillPoly(m, [((P-[x0, y0])*s).astype(np.int32)], 255); return np.s_[y0:y1, x0:x1], cv2.resize(m, (x1-x0, y1-y0), interpolation=cv2.INTER_AREA).astype(f32)[..., None]/255
def linie(pts, br, farb, k=1.):
    P = np.array(pts, f32); x0, y0 = np.maximum(np.floor(P.min(0)-br-3).astype(int), 0); x1, y1 = np.minimum(np.ceil(P.max(0)+br+3).astype(int), [W, H])
    if x1 <= x0 or y1 <= y0: return
    m = np.zeros((y1-y0, x1-x0), np.uint8); cv2.polylines(m, [((P-[x0, y0])*8).astype(np.int32)], False, 255, max(1, round(br)), cv2.LINE_AA, 3); a = m[..., None].astype(f32)/255*k; z = np.s_[y0:y1, x0:x1]; bild[z] = bild[z]*(1-a)+np.array(farb, f32)*a
def scherbe(x, y, h, w, neig, dunst):
    """Splitter eines riesigen Spiegels: schmal, gezackt, der Himmel spiegelt sich in jedem Bruchstück anders. Der Fuß verschwindet im Boden."""
    li = [(x-w*.40, y+24)]+[(x-w*.40+(neig+w*.40)*t+w*rng.uniform(-.09, .05), y-h*t) for t in (.22, .45, .7)]; re = [(x+w*.40, y+24)]+[(x+w*.40+(neig-w*.40)*t+w*rng.uniform(-.05, .10), y-h*t) for t in (.18, .5, .66)]; sp = (x+neig, y-h); mi = [(x+neig*t+w*rng.uniform(-.14, .14), y-h*t) for t in (.0, .34, .62)]
    q = flaeche(li+[sp]+re[::-1])
    if q is None: return
    z, a = q; qx, qy = xx[z], yy[z]; hoch = np.clip((y-qy)/h, 0, 1); T = np.zeros(qx.shape, np.int32); n = [np.array(p, f32) for p in mi]
    s1 = (qx-x-neig*hoch)/w+.12*np.sin(hoch*9+x); s2 = hoch-.42-s1*.7; s3 = hoch-.70+s1*.9; T = (s1 > 0)*1+(s2 > 0)*2+(s3 > 0)*4; col = np.zeros(qx.shape+(3,), f32)
    for i in np.unique(T):
        dx, dy, k = rng.uniform(-700, 700), rng.uniform(20, 280), rng.uniform(.55, 1.35); ref = cv2.remap(sky, np.abs((qx*1.5+dx) % (2*W-2)-(W-1)).astype(f32), np.clip(dy+(y-qy)*.5, 0, 420).astype(f32), cv2.INTER_LINEAR); g = ref.mean(2, keepdims=True); c_ = (ref*.35+g*np.array([.62, .74, .98], f32)*.75)*k+.02; col = np.where((T == i)[..., None], c_, col)
    naht = np.minimum(np.minimum(np.abs(s1)*w, np.abs(s2)*h*.8), np.abs(s3)*h*.8); col = col*(1-.45*np.exp(-(naht/1.6)**2)[..., None])+.20*np.exp(-((naht-2.4)/1.1)**2)[..., None]*hoch[..., None]
    col = schatten(col, np.clip(.74-s1*1.5+(T == 6)*.2, 0, 1), 1) if dunst < .3 else col*(1-.5*sst(-.05, .05, s1))[..., None]; streif = np.exp(-(((s1+.18-hoch*.12)*w/ (w*.05+1))**2))[..., None]*hoch[..., None]; col = col+streif*np.array([.22, .26, .36], f32); fuss = sst(.0, .30, hoch+.05*NZ[z])[..., None]
    grund = NEBEL if dunst > .3 else np.array([.022, .018, .028], f32); col = grund*(1-fuss)+col*fuss; aa = a*(sst(-.02, .22, hoch) if dunst > .3 else sst(.015, .17, hoch+.05*NZ[z]))[..., None]; bild[z] = bild[z]*(1-aa)+(col*(1-dunst)+NEBEL*dunst)*aa; farbe[z] = farbe[z]*(1-aa)+np.array([.55, .56, .72], f32)*(.15+.6*hoch)[..., None]*aa
    k = .75*(1-dunst); linie(li[2:]+[sp], 1.8, (.74, .80, .98), k); linie(li[1:3], 1.3, (.60, .64, .84), k*.6); linie([sp]+re[:1:-1], 1.2, (.50, .46, .66), k*.6)
def fenster(x, y, w, h, hell=1.):
    """Spitzbogenfenster aus buntem Glas."""
    t = np.linspace(0, 1, 9); bogen = [(x-w/2*(1-k**1.9), y-h*.55-h*.45*k) for k in t]+[(x+w/2*(1-k**1.9), y-h*.55-h*.45*k) for k in t[::-1]]; q = flaeche([(x-w/2, y)]+bogen+[(x+w/2, y)])
    if q is None: return
    z, a = q; qx, qy = (xx[z]-x)/w, (y-yy[z])/h; c1 = np.floor((qx+qy*.6)*2.2+10).astype(int); c2 = np.floor((qx-qy*1.1)*2.2+20).astype(int); idx = (c1*7+c2*3+int(x)) % len(GLAS); col = np.stack(GLAS)[idx]; blei = np.minimum(np.abs(((qx+qy*.6)*2.2 % 1)-.5), np.abs(((qx-qy*1.1)*2.2 % 1)-.5)) if w > 9 else np.zeros_like(qx)
    st = (.62+.5*np.exp(-((qx*2)**2+((qy-.45)*2)**2)))[..., None]*hell; col = (col*.8+np.array([.24, .12, .03], f32))*st*(1-.8*sst(.40, .46, blei))[..., None]; bild[z] = bild[z]*(1-a)+col*a; farbe[z] = farbe[z]*(1-a)+col*.7*a; GLUEHEN.append((x, y-h*.5, h*1.5, col.mean((0, 1)), hell))
GLUEHEN = []
def mauer(pts, dunst, tint=(.50, .44, .66)):
    q = flaeche(pts); 
    if q is None: return
    z, a = q; P = np.array(pts); x0, x1 = P[:, 0].min(), P[:, 0].max(); qx, qy = xx[z], yy[z]; u = np.clip((qx-x0)/(x1-x0), 0, 1); li = np.clip(.10+.85*((1-u)**1.8)+NZ[z]*.10, 0, 1); reihe = np.floor(qy/9); fuge = np.minimum(np.abs((qy/9 % 1)*2-1), np.abs((((qx+reihe % 2*8)/16) % 1)*2-1)*1.7); str_ = sst(.30, -.22, np.abs((qy/4.6 % 1)*2-1)-li*1.1)
    v = (.014+.045*li+.11*str_*li)*(.55+.45*sst(.0, .22, fuge)); rand = np.clip(a[..., 0]-np.roll(a[..., 0], 2, 1), 0, 1)*.42; col = (v+rand)[..., None]*np.array(tint, f32)*2; bild[z] = bild[z]*(1-a)+(col*(1-dunst)+NEBEL*dunst)*a; farbe[z] = farbe[z]*(1-a)+np.array([.56, .46, .62], f32)*(.10+.5*li+.3*str_*li)[..., None]*a
def turmchen(x, y, w, h, dach, dunst, kipp=0., fen=1, bruch=False):
    """Turm mit Zinnenkranz und Spitzdach. kipp neigt ihn, bruch lässt die Spitze fehlen."""
    k = lambda px, py: (x+px+(y-py)*kipp, py); o = y-h
    if bruch: mauer([k(-w/2, y+30), k(-w/2, o+h*.12), k(-w*.28, o-6), k(-w*.05, o+h*.10), k(w*.14, o-h*.07), k(w*.34, o+h*.05), k(w/2, o+h*.2), k(w/2, y+30)], dunst)
    else:
        mauer([k(-w*.42, y+30), k(-w*.42, o), k(w*.42, o), k(w*.5, y+30)], dunst); mauer([k(-w*.56, o), k(-w*.60, o-w*.22), k(w*.60, o-w*.22), k(w*.56, o)], dunst)
        mauer([k(-w*.66, o-w*.20), k(-w*.30, o-dach*.42), k(-w*.06, o-dach), k(w*.06, o-dach), k(w*.30, o-dach*.42), k(w*.66, o-w*.20)], dunst, (.60, .30, .52))
    for j in range(fen): fenster(*k(0, o+h*(.16+j*.27)+w*.62), w*.34, w*.78, 1-dunst*.55)
def rose(x, y, r_):
    for i, (q_, c_) in enumerate(((1, '#22040a'), (.82, '#4c0a16'), (.62, '#741424'), (.42, '#38060f'), (.24, '#8e2030'))):
        n = 7; pts = [(x+np.cos(t_)*r_*q_*(1+.13*np.cos(n*t_+i*1.7))+i*.4, y+np.sin(t_)*r_*q_*.9*(1+.13*np.cos(n*t_+i*1.7))-i*.5) for t_ in np.linspace(0, 6.283, 40)]; m = flaeche(pts)
        if m: z, a = m; bild[z] = bild[z]*(1-a)+hx(c_)*(.62+.5*(yy[z] < y)[..., None])*a; farbe[z] = farbe[z]*(1-a)+hx(c_)*1.5*a
def ranke(pts, dick, rosen=3, dunst=0.):
    """Dornenranke entlang der Punkte."""
    P = np.array(pts, f32); t = np.linspace(0, len(P)-1, 60*len(P)); from_ = lambda k: np.interp(t, np.arange(len(P)), P[:, k]); X, Y = (cv2.GaussianBlur(from_(k)[None].astype(f32), (0, 0), 22, borderType=cv2.BORDER_REPLICATE)[0] for k in (0, 1)); n = len(X); X = X+np.sin(np.arange(n)*.055)*dick*1.1; Y = Y+np.cos(np.arange(n)*.047)*dick*.9; br = dick*(1-.72*np.arange(n)/n)
    for i in range(0, n-9, 7):
        w_ = br[i]; nx, ny = -(Y[i+7]-Y[i]), X[i+7]-X[i]; q = max(np.hypot(nx, ny), .01); nx, ny = nx/q, ny/q; linie([(X[i], Y[i]), (X[i+8], Y[i+8])], w_*2+3, (.012, .008, .016)); linie([(X[i], Y[i]), (X[i+8], Y[i+8])], w_*2, (.10*(1-dunst), .055, .075)); linie([(X[i]+nx*w_*.45, Y[i]+ny*w_*.45), (X[i+7]+nx*w_*.45, Y[i+7]+ny*w_*.45)], max(1, w_*.4), (.34, .24, .36), .7)
        if i % 21 == 0: s_ = 1 if i % 42 else -1; linie([(X[i]+nx*w_*s_, Y[i]+ny*w_*s_), (X[i]+nx*(w_+dick*1.3)*s_+4, Y[i]+ny*(w_+dick*1.3)*s_)], max(1.4, w_*.45), (.26, .17, .25))
        if i % 28 == 14: s_ = 1 if i % 56 == 14 else -1; bx, by = X[i]+nx*s_*w_, Y[i]+ny*s_*w_; g_ = dick*2.2; m = flaeche([(bx, by), (bx+nx*s_*g_*.6-ny*g_*.5, by+ny*s_*g_*.6+nx*g_*.5), (bx+nx*s_*g_*1.5, by+ny*s_*g_*1.5), (bx+nx*s_*g_*.6+ny*g_*.5, by+ny*s_*g_*.6-nx*g_*.5)]); 
        if i % 28 == 14 and m: z, a = m; bild[z] = bild[z]*(1-a)+np.array([.045, .085, .070], f32)*(.7+.8*(np.sin((xx[z]+yy[z])*1.3) > .3)[..., None])*a; farbe[z] = farbe[z]*(1-a)+np.array([.12, .34, .2], f32)*a
    for j in range(rosen): i = int(n*(.18+.74*j/max(1, rosen-1))) if rosen > 1 else n//2; rose(X[min(i, n-1)], Y[min(i, n-1)], dick*rng.uniform(1.3, 1.9))
def spiegelturm(x, y):
    """Der Turm der Spiegelkönigin mit dem großen Spiegel."""
    turmchen(x-104, y, 58, 250, 120, .12, -.03, 2); turmchen(x+112, y, 62, 300, 140, .12, .03, 2); mauer([(x-108, y+60), (x-92, y-330), (x+92, y-330), (x+112, y+60)], .05); mauer([(x-106, y-326), (x-112, y-352), (x+112, y-352), (x+106, y-326)], .05)
    mauer([(x-116, y-350), (x-64, y-400), (x-26, y-462), (x-5, y-530), (x+5, y-530), (x+26, y-462), (x+64, y-400), (x+116, y-350)], .05, (.62, .30, .54)); E = [(np.cos(t_), np.sin(t_)) for t_ in np.linspace(0, 6.283, 50)]; cy = y-252
    z, a = flaeche([(x+c_*74, cy+s_*96) for c_, s_ in E]); bild[z] = bild[z]*(1-a)+np.array([.30, .21, .10], f32)*(.5+.9*sst(-1, 1, (xx[z]-x)/74-(yy[z]-cy)/96)[..., None])*a; z, a = flaeche([(x+c_*62, cy+s_*83) for c_, s_ in E]); ref = cv2.remap(sky, (W-1-(xx[z]*1.9 % W)).astype(f32), np.clip((yy[z]-cy)*1.2+130, 0, 300).astype(f32), cv2.INTER_LINEAR)
    g_ = np.exp(-(((xx[z]-x+22)/26)**2+((yy[z]-cy+30)/40)**2))[..., None]; bild[z] = bild[z]*(1-a)+(ref*.9+np.array([.20, .26, .38], f32)*.8+g_*.45)*a; farbe[z] = farbe[z]*(1-a)+.5*a; [linie([(x+8, cy-10), (x+8+np.cos(w_)*l_*.62, cy-10+np.sin(w_)*l_*.86)], 1.8, (.04, .03, .07), .9) for w_, l_ in ((.3, 96), (1.2, 104), (2.0, 90), (2.9, 100), (3.8, 98), (4.6, 88), (5.5, 84))]
    GLUEHEN.append((x, cy, 260, np.array([.42, .52, .85], f32), .8)); ranke([(x-120, y+10), (x-96, y-120), (x-84, y-230), (x-60, y-352), (x+10, y-366)], 6, 4)
def schloss():
    for x, h, du in ((70, 250, .60), (250, 330, .54), (430, 210, .64), (610, 300, .58), (1270, 270, .58), (1430, 350, .54), (1590, 230, .62), (1890, 260, .6)):
        for k in (-1, 1, 0): scherbe(x+k*h*.26+rng.uniform(-9, 9), 452, h*(1 if k == 0 else rng.uniform(.45, .75)), h*(.40 if k == 0 else .27), k*h*.16+rng.uniform(-.08, .08)*h, du)
    for i, (x, w, h, d_, k_, f_, br) in enumerate(((742, 44, 120, 70, -.02, 1, False), (1112, 46, 130, 76, .03, 1, False), (800, 60, 190, 100, -.05, 2, False), (1052, 58, 200, 0, .06, 2, True), (866, 74, 235, 130, .0, 2, False), (984, 70, 215, 118, .05, 2, False))): turmchen(x, 452, w, h, d_, .30-.02*i, k_, f_, br)
    mauer([(700, 500), (712, 372), (880, 372), (898, 356), (912, 372), (926, 366), (926, 500)], .22); mauer([(944, 510), (936, 384), (1000, 366), (1130, 378), (1146, 510)], .22); fenster(925-22, 470, 44, 92); [fenster(x, 448, 20, 46, .9) for x in (742, 782, 824, 988, 1030, 1072, 1108)]
    for x, y, g, w_ in ((1050, 214, 26, .3), (1082, 186, 17, -.5), (1034, 168, 13, .9), (1070, 148, 9, .2), (948, 330, 11, .7), (934, 300, 15, -.3), (916, 322, 8, .4), (1098, 226, 10, -.8)):
        mauer([(x+np.cos(w_+t_)*g*q_, y+np.sin(w_+t_)*g*q_*.8) for t_, q_ in ((0, 1), (1.1, .8), (2.2, 1.05), (3.5, .75), (4.7, 1.1))], .2)
    for b_, k_ in (((925, 366), .8), ((866, 232), .5)):
        x, y = b_
        for _ in range(5): x2, y2 = x+rng.uniform(-13, 13), y+rng.uniform(10, 19); linie([(x, y), (x2, y2)], 3, (.02, .01, .03)); linie([(x, y), (x2, y2)], 1.2, (.75, .42, .85), k_); x, y = x2, y2
    for i, (b, amp, du) in enumerate(((452, 14, .30), (520, 22, .20), (612, 24, .12))):
        o = b+amp*fbm1(80+i, w=600, o=4); huegel(o.astype(f32), du, np.array([.42, .34, .50], f32), 1, .8+.15*i)
        for _ in range((15, 13, 9)[i]):
            x = rng.uniform(300, W); xi = int(np.clip(x, 0, W-1)); h = (34, 54, 84)[i]*rng.uniform(.6, 1.2)
            if rng.random() < .6: [scherbe(x+k*h*.3, o[xi]+8, h*(1.25 if k == 0 else rng.uniform(.5, .8)), h*.36, (k*.3+rng.uniform(-.1, .1))*h, du*.7) for k in (-1, 1, 0)]
            else: lege(rng.choice(['bogen', 'grab0', 'grab1', 'stein0', 'stein1', 'strauch0', 'baum3']), x, o[xi]+8, h, du)
        if i == 1: spiegelturm(1738, 600); [lege('stein'+str(k % 2), x, 634, h, .1) for k, (x, h) in enumerate(((1640, 46), (1724, 34), (1800, 52), (1880, 38)))]
    see(664, 742, 1120, 520); lege('karren', 122, 520, 150, .02, 1.3); lege('feuerstelle', 214, 566, 40, .0, 1.2)
    for i, (b, amp, th, n) in enumerate(((764, 22, 120, 12), (880, 24, 170, 10), (1000, 20, 210, 8))):
        o = b+amp*fbm1(90+i, w=700, o=4); huegel(o.astype(f32), .08*(i < 1), np.array([.40, .32, .46], f32), 1, 1.1+.2*i)
        for j in range(n):
            x = (j+rng.uniform(.1, .9))*W/n; xi = int(np.clip(x, 0, W-1)); h = th*rng.uniform(.6, 1.1); y = o[xi]+14
            if j % 3 == 0: [scherbe(x+k*h*.27, y, h*(1.05 if k == 0 else rng.uniform(.45, .75)), h*.34, (k*.32+rng.uniform(-.1, .1))*h, .02) for k in (-1, 1, 0)]
            elif j % 3 == 1: s_ = rng.choice([-1, 1]); ranke([(x-s_*h*.9, y+14), (x-s_*h*.3, y-h*.38), (x+s_*h*.4, y-h*.30), (x+s_*h*1.0, y-h*.05)], 4+i*1.4, 2)
            else: lege(rng.choice(['bogen', 'grab0', 'grab1', 'baum3', 'baum1']), x, y, h*(.9 if i else .8), 0)
    ranke([(-30, 1100), (60, 980), (40, 850), (130, 740), (60, 660)], 15, 5); ranke([(-20, 1040), (190, 1010), (330, 930), (400, 1010), (560, 1060)], 12, 4); ranke([(1950, 1100), (1850, 960), (1890, 820), (1800, 720), (1850, 640)], 16, 5); ranke([(1940, 1030), (1740, 1000), (1600, 930), (1500, 1020), (1340, 1070)], 12, 4)
    for x, y, r_, c_, k_ in GLUEHEN: bild[:] += np.exp(-((xx-x)**2+(yy-y)**2)/(r_*.62)**2)[..., None]*c_*.13*k_

def moor():
    # Berge
    for i, (b, h, du) in enumerate(((330, 120, .80), (352, 84, .66))):
        r = 1-np.abs(fbm1(20+i, w=430, o=2)); r = r**1.6+.34*(1-np.abs(fbm1(30+i, w=120, o=3)))-.2; o = b-h*r*(.62+.38*np.sin(np.arange(W)/W*3.1+i))-9*fbm1(40+i, w=26, o=3); huegel(o.astype(f32), du, GRAU, .9, .8, 1)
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
# --- Die stille Stadt
LIME, WARM = np.array([.20, .92, .52], f32), np.array([.16, .60, .40], f32)
def licht(x, y, w, h, farb, hell=1.):
    """Kleines Sprossenfenster, in dem jemand wach ist."""
    q = flaeche([(x-w/2, y), (x-w/2, y-h), (x+w/2, y-h), (x+w/2, y)])
    if q is None: return
    z, a = q; kreuz = np.minimum(np.abs(xx[z]-x)/w, np.abs(yy[z]-y+h*.5)/h); col = farb*(hell*(.55+.45*sst(.02, .07, kreuz)))[..., None]; bild[z] = bild[z]*(1-a)+col*a; farbe[z] = farbe[z]*(1-a)+col*.7*a; GLUEHEN.append((x, y-h*.5, h*2.0, farb, hell*.8))
def haus(x, y, w, h, dunst, wach=.2, farb=None):
    """Schiefes Fachwerkhaus: unten schmal, oben breiter, spitzes Dach mit Knick, Schornstein."""
    k = rng.uniform(-.10, .10); p = lambda u, v: (x+u*w+k*v*h, y-v*h); b = rng.uniform(.52, .62); farb = LIME if farb is None else farb
    mauer([p(-.42, -.3), p(-.44, b*.5), p(.44, b*.5), p(.42, -.3)], dunst, (.44, .50, .56)); mauer([p(-.52, b*.5), p(-.54, b), p(.54, b), p(.52, b*.5)], dunst, (.50, .52, .54))
    if rng.random() < .7: s = rng.choice([-1, 1]); mauer([p(s*.26-.05, b+.05), p(s*.26-.05, .98), p(s*.26+.06, .98), p(s*.26+.06, b+.05)], dunst, (.48, .42, .44))
    sp = rng.uniform(-.08, .08); mauer([p(-.64, b-.03), p(-.40, b+.14), p(-.16+sp, .84), p(sp-.03, 1.06), p(sp+.03, 1.06), p(.16+sp, .84), p(.40, b+.14), p(.64, b-.03)], dunst, (.34, .46, .56))
    if h > 56:
        for u in (-.5, -.18, .16, .5): linie([p(u, b*.5), p(u*1.04, b)], max(1.2, w*.022), (.012, .014, .02), .8*(1-dunst))
        linie([p(-.53, b*.5), p(.53, b*.5)], max(1.4, w*.03), (.012, .014, .02), .85*(1-dunst)); linie([p(-.18, b*.5), p(-.5, b)], max(1, w*.018), (.012, .014, .02), .6*(1-dunst)); linie([p(.16, b*.5), p(.5, b)], max(1, w*.018), (.012, .014, .02), .6*(1-dunst))
    fw = max(3.5, w*.13); fh = fw*1.35
    for u, v in ((-.34, b*.60), (0, b*.60), (.33, b*.60), (-.22, b*.16), (.22, b*.16), (sp, b+.17)):
        px, py = p(u, v)
        if rng.random() < wach: licht(px, py, fw, fh, farb if rng.random() < .8 else WARM, rng.uniform(.55, .95)*(1-.4*dunst))
        elif h > 56: q = flaeche([(px-fw/2, py), (px-fw/2, py-fh), (px+fw/2, py-fh), (px+fw/2, py)]); (q is not None) and bild.__setitem__(q[0], bild[q[0]]*(1-q[1])+np.array([.010, .014, .02], f32)*q[1])
def rathausturm(x, y):
    """Der Turm des Rattenfängers: Rathaus mit stehender Uhr, auf der Spitze eine Wetterfahne in Form einer Flöte."""
    haus(x-122, y+16, 118, 210, .10, .3); haus(x+124, y+16, 124, 190, .10, .3); mauer([(x-92, y+60), (x-84, y-330), (x+84, y-330), (x+96, y+60)], .04, (.46, .52, .56)); mauer([(x-100, y-326), (x-106, y-350), (x+106, y-350), (x+100, y-326)], .04, (.5, .52, .5))
    [mauer([(x+s_*90-16, y-346), (x+s_*90, y-412), (x+s_*90+16, y-346)], .04, (.34, .46, .56)) for s_ in (-1, 1)]; mauer([(x-108, y-348), (x-58, y-392), (x-30, y-452), (x-5, y-516), (x+5, y-516), (x+30, y-452), (x+58, y-392), (x+108, y-348)], .04, (.34, .46, .56))
    linie([(x, y-514), (x, y-560)], 3, (.03, .04, .05)); linie([(x-58, y-540), (x+50, y-560)], 6, (.05, .06, .06)); linie([(x-58, y-542), (x+50, y-562)], 1.4, (.46, .86, .62), .8); linie([(x+44, y-568), (x+58, y-552)], 6, (.05, .06, .06))
    cy = y-248; E = [(np.cos(t_), np.sin(t_)) for t_ in np.linspace(0, 6.283, 50)]; z, a = flaeche([(x+c_*70, cy+s_*70) for c_, s_ in E]); bild[z] = bild[z]*(1-a)+np.array([.10, .11, .08], f32)*(.4+.9*sst(-1, 1, (xx[z]-x)/-70-(yy[z]-cy)/70)[..., None])*a
    z, a = flaeche([(x+c_*59, cy+s_*59) for c_, s_ in E]); r_ = np.hypot(xx[z]-x, yy[z]-cy)/59; col = LIME*(.80-.42*r_)[..., None]+.10; bild[z] = bild[z]*(1-a)+col*a; farbe[z] = farbe[z]*(1-a)+col*.7*a; [linie([(x+np.cos(w_)*46, cy+np.sin(w_)*46), (x+np.cos(w_)*55, cy+np.sin(w_)*55)], 3.4, (.02, .03, .02)) for w_ in np.arange(12)*np.pi/6]
    linie([(x, cy), (x+2, cy-44)], 4, (.02, .03, .02)); linie([(x, cy), (x-15, cy-25)], 6, (.02, .03, .02)); GLUEHEN.append((x, cy, 260, LIME*.8, .9)); licht(x-34, y-120, 20, 34, LIME, .8); licht(x+36, y-120, 20, 34, LIME, .5)
    z, a = flaeche([(x-36, y+40), (x-36, y-46), (x-24, y-72), (x, y-86), (x+24, y-72), (x+36, y-46), (x+36, y+40)]); bild[z] = bild[z]*(1-a)+np.array([.012, .018, .018], f32)*a
def stadt():
    STEIN = np.array([.40, .50, .54], f32)
    for i, (b, th, du, n, wach) in enumerate(((366, 62, .62, 46, .10), (410, 84, .42, 36, .13), (456, 112, .24, 25, .16))):
        o = b+(10, 14, 16)[i]*fbm1(110+i, w=640, o=3)-(26-6*i)*np.exp(-((np.arange(W)-800)/420)**2); huegel(o.astype(f32), du, STEIN*.7, .4, .8)
        if i == 1:
            for x, h in ((786, 190), (1120, 150)): mauer([(x-17, 420), (x-15, 420-h), (x+15, 420-h), (x+17, 420)], .40, (.44, .5, .54)); mauer([(x-23, 422-h), (x, 422-h*1.75), (x+23, 422-h)], .40, (.34, .46, .56)); licht(x, 446-h, 8, 13, LIME, .7)
        for j in rng.permutation(n):
            x = (j+rng.uniform(.2, .8))*(W+60)/n-30; xi = int(np.clip(x, 0, W-1))
            if i == 2 and (x < 300 or x > 1600): continue
            h = th*rng.uniform(.75, 1.3); haus(x, o[xi]+8, h*rng.uniform(.52, .70), h, du, wach)
    o = 500+14*fbm1(120, w=600, o=4); huegel(o.astype(f32), .12, STEIN, .8, .9); rathausturm(1738, 600); lege('karren', 122, 520, 150, .02, 1.3); lege('feuerstelle', 214, 566, 40, .0, 1.2)
    [lege(n_, x_, o[x_]+16, h_, .10) for n_, x_, h_ in (('laternenpfahl', 430, 92), ('laternenpfahl', 1010, 92), ('brunnen', 720, 78), ('stand', 1260, 76), ('fass0', 560, 26), ('kisten0', 1420, 34))]
    see(664, 742, 1120, 520)
    for i, (b, amp, th, n) in enumerate(((764, 16, 74, 11), (884, 18, 104, 8), (1004, 16, 130, 7))):
        o = b+amp*fbm1(130+i, w=700, o=4); huegel(o.astype(f32), .07*(i < 1), STEIN, 1, 1.1+.2*i)
        for j in range(n):
            x = (j+rng.uniform(.15, .85))*W/n; y = o[int(np.clip(x, 0, W-1))]+14; n_ = ('fass0', 'laternenpfahl', 'kisten0', 'stand', 'fass1', 'brunnen', 'stein1')[(j*3+i*2) % 7]; lege(n_, x, y, th*{'fass0': .5, 'fass1': .5, 'kisten0': .6, 'stein1': .34, 'laternenpfahl': 1.25}.get(n_, 1.)*rng.uniform(.85, 1.1), 0)
    # Rahmen vorn: Häuser an beiden Rändern, dazwischen bleibt die Gasse offen
    haus(16, 1130, 250, 470, 0, .5); haus(1916, 1130, 260, 500, 0, .5); haus(228, 1150, 180, 250, 0, .3); haus(1700, 1150, 190, 260, 0, .3)
    for x, y, r_, c_, k_ in GLUEHEN: bild[:] += np.exp(-((xx-x)**2+(yy-y)**2)/(r_*.62)**2)[..., None]*c_*.13*k_
# --- Der Lebkuchenwald
ROSA = np.array([1., .26, .50], f32)
def scheine():
    for x, y, r_, c_, k_ in GLUEHEN: bild[:] += np.exp(-((xx-x)**2+(yy-y)**2)/(r_*.62)**2)[..., None]*c_*.13*k_
def lebkuchenwald():
    TON = np.array([.42, .40, .56], f32)
    for i, (b, h, du) in enumerate(((336, 110, .78), (360, 70, .62))):
        o = b-h*(.5+.5*fbm1(210+i, w=520, o=3))-8*fbm1(220+i, w=60, o=3); huegel(o.astype(f32), du, np.array([.58, .50, .68], f32), .8, .8)
    for i, (b, amp, th, du, n) in enumerate(STUFEN):
        o = b+amp*fbm1(230+i, w=700, o=4); huegel(o.astype(f32), du, TON, .8, .8+.12*i)
        if i == 3:
            lege('haus', 1738, 604, 380, .0, 1.35)
            for px, py, w_, h_ in ((1738, 540, 210, 96), (1690, 588, 70, 30), (1786, 588, 70, 30)): GLUEHEN.append((px, py, w_*1.25, ROSA, 1.5))
        if i == 4: see(664, 742, 1120, 520)
        for x, v in sorted(((rng.uniform(-60, W+60), rng.uniform(-.2, 1)) for _ in range(int(n*.8))), key=lambda p: p[1]):
            xi = int(np.clip(x, 0, W-1)); mitte = np.exp(-((x-960)/560)**2); y = o[xi]+v*amp*1.4+4
            if (i >= 5 and rng.random() < mitte*(.35+.2*(i-5))) or (i in (4, 5) and 640 < x < 1590 and rng.random() < .72) or (x < 330 and i in (3, 4, 5)) or (i in (2, 3, 4) and abs(x-1738) < 190): continue
            h = th*rng.uniform(.62, 1.15); q = rng.random(); lege(('stange0', 'stange1', 'stange2')[rng.integers(3)] if q < .22 else 'baum2' if q < .30 else ('guss0', 'guss1')[rng.integers(2)], x, y, h*(1.05 if q < .22 else 1), du, 1, rng.random() < .5)
        if i == 4: lege('karren', 122, 520, 150, .02, 1.3); lege('feuerstelle', 214, 566, 40, .0, 1.2)
        if i == 5: [lege(n_, x_, o[x_]+10, h_, du) for n_, x_, h_ in (('zaun0', 420, 46), ('zaun1', 500, 46), ('grab0', 1380, 54), ('grab1', 1440, 50), ('lutscher0', 1500, 90), ('lutscher1', 700, 80), ('tropfen0', 900, 34))]
        if i == 6: [lege(n_, x_, o[x_]+12, h_, du) for n_, x_, h_ in (('tropfen0', 520, 44), ('tropfen1', 1180, 40), ('lutscher1', 1340, 110), ('grab1', 330, 66))]
    lege('stange2', 1868, 1130, 620, 0, .9, True); lege('stange0', 40, 1130, 540, 0, .9); scheine()
# --- Die Kerzenhöhle
def hoehle():
    FL = json.load(open('../../src/game/flammen.json')); FC = np.array([[1, .62, .24], [.60, .34, 1], [.26, .50, 1], [1, .22, .20], [.24, .86, .36]], f32); LICHT = np.zeros((H, W, 3), f32)
    def setz(n, x, y, h, dunst, mond=1., sp=False):
        lege(n, x, y, h, dunst, mond, sp); s = h/at['f'][n][3]; a_, ox, oy = (lambda t_: (t_[1], t_[4], t_[5]))(teil(n, h, sp)); X, Y = int(x-ox), int(y-oy); x0, y0, x1, y1 = max(X, 0), max(Y, 0), min(X+a_.shape[1], W), min(Y+a_.shape[0], H)
        if x1 > x0 and y1 > y0: LICHT[y0:y1, x0:x1] *= 1-a_[y0-Y:y1-Y, x0-X:x1-X, None]
        for dx, dy, fh, c in FL.get(n, ()):
            u, v = x+dx*s*(-1 if sp else 1), y+dy*s; r_ = max(1.1, fh*s*.42); R_ = int(r_*9)+3; X, Y = int(u), int(v); z = np.s_[max(0, Y-R_):max(0, min(H, Y+R_)), max(0, X-R_):max(0, min(W, X+R_))]
            if bild[z].size == 0: continue
            d = (xx[z]-u)**2+((yy[z]-v)*.72)**2; k = (1-.55*dunst); LICHT[z] += (np.exp(-d/(r_*r_))[..., None]*(FC[c]*.6+.4)*(.85 if dunst > .2 else .7)+np.exp(-d/(r_*r_*14))[..., None]*FC[c]*.085)*k
    STEIN = np.array([.50, .42, .42], f32)
    for x, y, h, du, sp in ((420, 470, 430, .72, False), (1010, 440, 470, .80, True), (1500, 470, 430, .72, False)): setz('gewoelbe', x, y, h, du, .8, sp)
    for i, (b, th, du) in enumerate(((462, 100, .62), (516, 132, .46), (580, 168, .30))):
        for j, x in enumerate(np.linspace(60+110*(i % 2), 1860-90*(i % 2), 5-i)): setz(('terrasse0', 'terrasse1')[(i+j) % 2], x+rng.uniform(-30, 30), b+22*np.sin(j*1.9+i), th*rng.uniform(.9, 1.15), du, 1.1, j % 2 > 0)
    for x, h in ((640, 250), (1180, 210), (1420, 270)): setz('decke0' if x < 1000 else 'decke1', x, 330+h*.1, h, .45, .8, x > 1200)
    o = 536+14*fbm1(310, w=600, o=4); huegel(o.astype(f32), .10, STEIN, .8, .9, 1); LICHT *= np.clip(o[None]-yy, 0, 1)[..., None]; setz('gewoelbe', 1738, 640, 560, .02, 1.25); setz('stalagmit0', 1470, 600, 170, .08, 1.1); setz('sims2', 1738, 664, 74, .0, 1.2); setz('stalagmit0', 1610, 660, 120, .0, 1.1); setz('stalagmit0', 1868, 664, 130, .0, 1.1, True)
    setz('karren', 122, 520, 150, .02, 1.3); setz('feuerstelle', 214, 566, 40, .0, 1.2); setz('stalagmit0', 300, 480, 150, .14, 1.0)
    for i, (b, amp, th, n) in enumerate(((640, 14, 84, 9), (760, 16, 104, 8), (880, 18, 132, 7), (1010, 16, 168, 6))):
        o = b+amp*fbm1(320+i, w=700, o=4); huegel(o.astype(f32), .06*(i < 1), STEIN, 1, 1.0+.2*i, 1); LICHT *= np.clip(o[None]-yy, 0, 1)[..., None]
        for j in range(n):
            x = (j+rng.uniform(.12, .88))*W/n; y = o[int(np.clip(x, 0, W-1))]+14; n_ = ('kerzen0', 'sims0', 'stalagmit1', 'kerzen2', 'sims2', 'brocken0', 'kerzen1', 'sims1')[(j*3+i*2) % 8]
            if i == 0 and (x < 320 or x > 1540): continue
            setz(n_, x, y, th*{'kerzen0': .72, 'kerzen1': .66, 'kerzen2': .8, 'brocken0': .4, 'sims1': 1.25}.get(n_, 1.)*rng.uniform(.85, 1.1), 0, 1., rng.random() < .5)
    setz('saeule0', -62, 1150, 1330, 0, .9); setz('saeule0', 1984, 1160, 1340, 0, .9, True); setz('decke1', 760, 210, 330, .06, .8); setz('decke0', 1130, 190, 300, .10, .8, True); bild[:] = bild*.8+farbe*(G(LICHT, 26)*3.4+G(LICHT, 9)*1.6)+LICHT; farbe[:] += LICHT*.7
# --- Das schlafende Schloss
def knospe(x, y, g):
    """Geschlossene Rosenknospe, an der Spitze ein Rest Abend."""
    for dx, w, f_ in ((-.34, .55, (.10, .035, .045)), (.34, .55, (.075, .025, .035)), (0, .62, (.16, .05, .045))): m = flaeche([(x+dx*g+np.cos(t_)*w*g*(1-.35*max(0, np.sin(t_))), y-g*.6-np.sin(t_)*g*(1.25 if np.sin(t_) > 0 else .8)) for t_ in np.linspace(0, 6.283, 24)]); z, a = m if m else (np.s_[0:0, 0:0], np.zeros((0, 0, 1), f32)); bild[z] = bild[z]*(1-a)+np.array(f_, f32)*(.7+.9*sst(y, y-g*1.9, yy[z]))[..., None]*a; farbe[z] = farbe[z]*(1-a)+np.array([.5, .12, .08], f32)*a
    linie([(x-g*.10, y-g*.3), (x+g*.05, y-g*1.0), (x, y-g*1.75)], max(1, g*.10), (.95, .42, .14), .8); linie([(x-g*.7, y-g*.2), (x, y+g*.15), (x+g*.7, y-g*.3)], max(1.2, g*.2), (.05, .07, .045))
def bogen(x, y, w, h, hell=1.):
    """Hohes Spitzbogenfenster mit Stäben, dahinter der Abend."""
    t = np.linspace(0, 1, 9); m = flaeche([(x-w/2, y)]+[(x-w/2*(1-k_**1.9), y-h*.62-h*.38*k_) for k_ in t]+[(x+w/2*(1-k_**1.9), y-h*.62-h*.38*k_) for k_ in t[::-1]]+[(x+w/2, y)])
    if not m: return
    z, a = m; q = ((y-yy[z])/h)[..., None]; c = (np.array([1.1, .62, .22], f32)*(1-sst(0, .55, q))+np.array([.95, .34, .12], f32)*sst(0, .55, q)*(1-.55*sst(.55, 1, q)))*hell; n_ = max(2, round(w/20)); stab = np.minimum(np.abs(((xx[z]-x)/w*n_+.5*(n_ % 2 == 0)+.5) % 1-.5)*w/n_*1., np.abs(((y-yy[z])/max(12, h/7)) % 1-.5)*max(12, h/7)*1.6)
    c = c*(1-.85*sst(1.7, .8, stab))[..., None] if w > 9 else c; bild[z] = bild[z]*(1-a)+c*a; farbe[z] = farbe[z]*(1-a)+c*.7*a; GLUEHEN.append((x, y-h*.45, h*1.0, np.array([1., .46, .14], f32), hell*.8))
def dornen(pts, dick, knospen=0, dunst=0.):
    ranke(pts, dick, 0, dunst); P = np.array(pts, f32)
    for j in range(knospen): t_ = (.18+.74*j/max(1, knospen-1) if knospen > 1 else .5)*(len(P)-1); i_ = min(int(t_), len(P)-2); p_ = P[i_]+(P[i_+1]-P[i_])*(t_-i_); knospe(p_[0], p_[1]-dick*.4, dick*rng.uniform(1.0, 1.35))
def schlaf():
    GLUT = np.array([1., .50, .16], f32); STEIN, HECKE = np.array([.46, .36, .38], f32), np.array([.34, .34, .24], f32); grau = (.52, .42, .46)
    for i, (b, h) in enumerate(((410, 90), (436, 60))): o = b-h*(.5+.5*fbm1(410+i, w=520, o=3)); huegel(o.astype(f32), .74-.16*i, STEIN, .6, .8)
    # Dorf davor: Dächer, in denen niemand mehr Licht macht
    for x, h in ((420, 74), (486, 58), (560, 88), (640, 62), (1330, 70), (1404, 92), (1480, 60)): mauer([(x-26, 470), (x-26, 470-h*.55), (x, 470-h), (x+26, 470-h*.55), (x+26, 470)], .42, grau)
    # Das Schloss in der Mitte, schwarz vor dem Abend
    for x, w, h, d_, k_ in ((742, 42, 150, 84, -.01), (1118, 44, 170, 92, .02), (800, 56, 236, 124, -.02), (1062, 56, 214, 120, .02), (880, 70, 300, 160, .0), (986, 64, 262, 140, .01)): turmchen(x, 462, w, h, d_, .20, k_, 0)
    mauer([(700, 500), (706, 384), (1150, 384), (1156, 500)], .14, grau); mauer([(850, 384), (930, 318), (1012, 384)], .14, grau)
    [bogen(x, 446, 11, 36, .8) for x in (742, 790, 838, 1016, 1064, 1112)]; [bogen(x, y, 7, 15, .7) for x, y in ((880, 246), (986, 268), (800, 300), (1062, 318))]; bogen(930, 446, 34, 72, 1.)
    for i, (b, amp, du, n, th) in enumerate(((470, 12, .22, 15, 62), (548, 16, .10, 12, 92))):
        o = b+amp*fbm1(420+i, w=600, o=4); huegel(o.astype(f32), du, HECKE, .9, .8+.15*i)
        for j in range(n):
            x = (j+rng.uniform(.1, .9))*W/n; y = o[int(np.clip(x, 0, W-1))]+10
            if x < 330 or x > 1540: continue
            if j % 2: s_ = rng.choice([-1, 1]); dornen([(x-s_*th*.9, y+10), (x-s_*th*.4, y-th*.5), (x+s_*th*.3, y-th*.42), (x+s_*th, y+6)], 2.6+1.2*i, 0, du)
            else: lege(f'dickicht{rng.integers(4)}', x, y, th*rng.uniform(.5, .8), du, 1.2, rng.random() < .5)
    # Der Festsaal der Fee, davor schlägt die Hecke zusammen
    turmchen(1634, 640, 60, 330, 150, .06, -.01, 0); turmchen(1846, 640, 62, 370, 160, .06, .01, 0); mauer([(1622, 660), (1630, 372), (1850, 372), (1858, 660)], .04, grau); mauer([(1618, 374), (1738, 232), (1862, 374)], .04, grau)
    bogen(1738, 588, 84, 188, 1.15); [bogen(x, 578, 30, 128, .95) for x in (1668, 1808)]; bogen(1738, 338, 26, 34, .9); GLUEHEN.append((1738, 500, 250, GLUT, .8))
    dornen([(1560, 676), (1600, 590), (1646, 540), (1630, 450), (1690, 380)], 8, 2); dornen([(1910, 676), (1880, 590), (1826, 560), (1850, 460), (1796, 396)], 8, 2); dornen([(1600, 668), (1690, 616), (1770, 640), (1880, 600)], 6, 1)
    see(664, 742, 1120, 520); fremd('karren', 122, 520, 150, .02, 1.3); fremd('feuerstelle', 214, 566, 40, .0, 1.2)
    for i, (b, amp, th, n) in enumerate(((764, 18, 96, 11), (884, 20, 130, 9), (1004, 18, 170, 7))):
        o = b+amp*fbm1(430+i, w=700, o=4); huegel(o.astype(f32), .06*(i < 1), HECKE, 1, 1.1+.2*i)
        for j in range(n):
            x = (j+rng.uniform(.12, .88))*W/n; y = o[int(np.clip(x, 0, W-1))]+14; h = th*rng.uniform(.6, 1.05); q = (j*3+i) % 5
            if q in (0, 3): lege(('dickicht0', 'dickicht2', 'dickicht1', 'dickicht3')[(i+j) % 4], x, y, h*.8, 0, 1.2, rng.random() < .5)
            elif q == 1: s_ = rng.choice([-1, 1]); dornen([(x-s_*h, y+14), (x-s_*h*.4, y-h*.42), (x+s_*h*.4, y-h*.34), (x+s_*h*1.1, y+4)], 4+i*1.6, 1)
            elif q == 2: lege('pfeiler2', x, y, h*.9, 0)
            else: lege('stuhl2', x, y, h*.42, 0, 1.2, rng.random() < .5)
    dornen([(-30, 1100), (70, 970), (30, 850), (140, 740), (70, 650)], 17, 4); dornen([(-20, 1040), (190, 1000), (330, 920), (410, 1010), (580, 1070)], 13, 3); dornen([(1950, 1100), (1850, 960), (1896, 830), (1810, 740), (1860, 660)], 18, 4); dornen([(1940, 1030), (1740, 990), (1600, 920), (1500, 1020), (1320, 1080)], 13, 3); scheine()
def fremd(*a):
    """Wie lege, aber mit einem Bild aus dem Wald."""
    global at, C, S, T, L, HELL, NX, NY
    alt = at, C, S, T, L, HELL, NX, NY; at = json.load(open(f'{A}/atlas.json'))['umg']; r_ = lambda k: cv2.resize(cv2.imread(f'{A}/umg_{k}.webp'), (at['w'], at['h']), interpolation=cv2.INTER_LINEAR).astype(f32)/255
    C, S, T, L = r_('c')[..., ::-1], np.clip(r_('s')[..., 0]*2-1, 0, 1), r_('t')[..., 0]/.8, r_('l')[..., 0]/.8; NX, NY = r_('x')[..., 0]*2-1, r_('y')[..., 0]*2-1; HELL = np.clip(.5+.5*(SW['licht'][0]*NX+SW['licht'][1]*NY+.30), 0, 1); lege(*a); at, C, S, T, L, HELL, NX, NY = alt
(schlaf if SCHLAF else schloss if SCHLOSS else stadt if STADT else lebkuchenwald if LEB else hoehle if HOEHLE else moor)()
# Dort, wo die Felder liegen, ruhiger und dunkler.
ruhe = np.exp(-((yy-500)/300)**4)*sst(210, 380, xx)*sst(1720, 1560, xx); bild *= (1-.34*ruhe)[..., None]; bild *= (1-.35*sst(880, 1080, yy))[..., None]
def sichern(n, im, q, sz=None): im = im if sz is None else cv2.resize(im, sz, interpolation=cv2.INTER_AREA); cv2.imwrite(f'{OUT}/{n}.webp', (np.clip(im, 0, 1)**(1/1.12)*255+rng.uniform(-.5, .5, im.shape)+.5).clip(0, 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q])
sichern('ort_'+ORT, bild, 88); sichern(f'ort_{ORT}_l', farbe, 82, (1280, 720))
