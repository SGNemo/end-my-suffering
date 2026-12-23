"""Kulissen und Boden des Lebkuchenwalds: Knusperhaus, Zuckerstangenbaeume, Kekszaun, Lutscher, Gummitropfen, Lebkuchen-Grabsteine. Ein gewoehnlicher Nachtwald, den jemand mit Zuckerguss ueberzogen hat, damit Kinder naeherkommen."""
import cv2
from umgebung import *
GU, TE, TD, RO, LE, HO = '#d9d3e2', '#8a5836', '#5d3822', '#b02c48', '#ff5c92', '#3a2620'
BUNT = ('#b02c48', '#c98a3a', '#5a8a6a', '#7a5aa0', '#c8b8a0')
def guss(m, P, r=.10, tropf=6, L=.35):
    """Zuckergussrand mit Zapfen, die nach unten gelaufen sind."""
    P = np.array(P, float); R = m.rng; m.tube(P, r, GU, 'root', n=len(P)*8, wob=.12, seg=9)
    for i in range(tropf): q = (i+.5)/tropf*(len(P)-1); k = int(q); p = P[k]+(P[min(k+1, len(P)-1)]-P[k])*(q-k); l = L*R.uniform(.35, 1.2); m.tube([p+V(0, -.02, 0), p+V(0, -.04, -l*.6), p+V(0, -.03, -l)], [r*.9, r*.55, r*.35], GU, 'root', seg=8); m.ball(p+V(0, -.03, -l), r*.45, GU, 'root', seg=8)
def spirale(m, c, r, col, rot=0, d=.05):
    """Schneckenbonbon, dem Betrachter zugewandt."""
    c = V(*c); m.lathe([(0, 0), (r, 0), (r*1.03, d*.5), (r, d), (0, d)], GU, 'root', c, (90, 0, 0), seg=30, m=1); m.tube([c+V((.06+.94*k)*r*.92*math.cos(k*15+rot), -d-.012, (.06+.94*k)*r*.92*math.sin(k*15+rot)) for k in np.linspace(0, 1, 46)], r*.10, col, 'root', n=130, seg=6, m=1)
def stange(m, P, r, n=None, col=RO):
    """Zuckerstange: heller Schlauch mit rotem Band darum."""
    m.tube(P, r, GU, 'root', seg=16, n=60, m=1); p = np.array(P, float); t = np.linspace(0, len(p)-1, 240); Q = np.vstack([2*p[0]-p[1], p, 2*p[-1]-p[-2]]); i = np.minimum(t.astype(int), len(p)-2); u = (t-i)[:, None]; a, b, c, d = Q[i], Q[i+1], Q[i+2], Q[i+3]
    q = .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3); T = np.gradient(q, axis=0); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; T /= np.linalg.norm(T, axis=1, keepdims=True); A = np.cross(T, V(0, 1, 0)); A /= np.linalg.norm(A, axis=1, keepdims=True); B = np.cross(A, T); w = L/(r*.62); m.tube(q+(A*np.cos(w)[:, None]+B*np.sin(w)[:, None])*r*.62, r*.52, col, 'root', n=420, seg=8, m=1)
def baumstange(seed, h=5.6, r=.24, s=1):
    """Baum aus einer riesigen Zuckerstange, unten Wurzeln, oben der Haken mit Zuckerguss."""
    m = M0(seed); R = m.rng; k = h*.20; P = [(0, 0, -.1), (.05*s, 0, h*.30), (-.06*s, 0, h*.62), (0, 0, h*.84), (s*k*.45, 0, h), (s*k*1.15, 0, h*.97), (s*k*1.5, 0, h*.80)]; stange(m, P, r); wurzeln(m, r*.95, 7, r*2.4, TD)
    guss(m, [(s*k*(.05+.12*i), -r*.55, h*(.93+.065*math.sin(i*.42))) for i in range(9)], .09, 6, .5)
    for _ in range(12): a, z = R.uniform(0, 6.28), R.uniform(.02, .16)*h; m.ball((r*math.cos(a), r*math.sin(a), z), (.11, .08, .06), '#3f5a48', 'root', seg=8)
    return m
def lutscher(seed, n=3):
    m = M0(seed); R = m.rng
    for i in range(n): x, h, r = (i-(n-1)/2)*.62+R.normal(0, .08), R.uniform(1.0, 2.2), R.uniform(.26, .44); k = R.normal(0, .12); m.tube([(x, .1*i, -.05), (x+k*.4, .1*i, h*.5), (x+k, .1*i, h)], .035, GU, 'root', seg=8); spirale(m, (x+k, .1*i-.03, h+r*.7), r, BUNT[(i+seed) % 4], R.uniform(0, 6), .09)
    return m
def tropfen(seed, n=6):
    """Gummitropfen mit Zucker, wachsen wie Pilze."""
    m = M0(seed); R = m.rng
    for i in range(n):
        x, y, s = R.normal(0, .42), R.normal(0, .2), R.uniform(.14, .32); c = hexc(BUNT[R.integers(4)])*R.uniform(.8, 1.1); m.lathe([(0, 0), (s, 0), (s*1.02, s*.25), (s*.86, s*.9), (s*.5, s*1.28), (0, s*1.38)], c, 'root', (x, y, 0), seg=24, m=1); [m.ball((x+s*.97*math.cos(a)*(1-z*.35), y+s*.97*math.sin(a)*(1-z*.35), z*s), s*.055, GU, 'root', seg=5) for a, z in zip(R.uniform(3.4, 6.0, 12), R.uniform(.1, 1.0, 12))]
    return m
def kekszaun(seed):
    m = M0(seed); R = m.rng
    for i in range(6):
        x = -1.15+.46*i; h = R.uniform(.82, 1.02)*(.45 if i == seed % 5+1 else 1); c = hexc(TE)*R.uniform(.75, 1.05); m.plate([(-.17, -.05), (.17, -.05), (.17, h-.14), (.10, h), (0, h+.05), (-.10, h), (-.17, h-.14)], .09, c, 'root', (x, 0, 0), (0, R.uniform(-4, 4), -90)); m.tube([(x-.12, -.065, h-.20), (x, -.075, h-.09), (x+.12, -.065, h-.20)], .024, GU, 'root', seg=6)
        if h > .6: m.ball((x, -.07, h*.55), (.05, .035, .05), BUNT[i % 4], 'root', m=1, seg=10)
    [m.quader((0, .06, z), (1.32, .04, .055), hexc(TD), 'root', rau=.02, p=9) for z in (.28, .62)]; return m
def grabkeks(seed, art=0):
    """Lebkuchenmaenner stecken als Grabsteine im Boden. Auf jedem stand einmal ein Name."""
    m = M0(seed); R = m.rng; w = R.uniform(-8, 8); q = rotm(0, w, 0); T = lambda x, z: q@V(x, 0, z); P = [E(T(0, .42), (.30, .09, .36), 'root', TE), E(T(0, 1.02), (.33, .09, .31), 'root', TE)]
    for s in (-1, 1): P.append(C(T(s*.2, .64), T(s*.56, .78+.1*(s > 0)), .11, .115, 'root', TE))
    if art: P += [E(T(.26, 1.24), (.17, .3, .14), 'root', TD, cut=1), E(T(.10, 1.33), (.10, .3, .10), 'root', TD, cut=1)]
    m.blob(P, k=.05, res=.022, noise=(.006, 20)); y = -.10
    for s in (-1, 1): p = T(s*.12, 1.06); [m.tube([p+V(-.05, y, -.05*k), p+V(.05, y, .05*k)], .016, GU, 'root', seg=5) for k in (1, -1)]
    m.tube([T(-.14, .88)+V(0, y, 0), T(0, .94)+V(0, y-.01, 0), T(.14, .88)+V(0, y, 0)], .017, GU, 'root', seg=6); [m.ball(T(0, z)+V(0, y, 0), (.04, .03, .04), RO, 'root', m=1, seg=10) for z in (.62, .46)]; m.quader((0, 0, .02), (.5, .24, .09), '#4a4038', 'root'); guss(m, [T(x, 1.33-1.3*x*x)+V(0, -.05, 0) for x in np.linspace(-.24, .12 if art else .24, 5)], .05, 3, .16); return m
def knusperhaus():
    """Das Haus aus dem Bild der Person: steiles Dach unter Zuckerguss, Kringel im Giebel, grosses rosa Fenster mit Bonbonrahmen, darunter die Theke."""
    m = M0(12); R = m.rng; w, h = 2.0, 2.75
    m.quader((0, 1.0, h/2), (w, 1.0, h/2), hexc(TD)*.9, 'root', rau=.006, p=16)
    for r in range(7): m.quader((0, -.02, .22+.39*r), (w+.02, .05, .185), hexc(TD)*R.uniform(.85, 1.1), 'root', rau=.012, p=12, seg=40)
    m.plate([(-w-.05, h-.05), (w+.05, h-.05), (.02, h+2.15), (-.02, h+2.15)], .16, hexc(TD)*1.05, 'root', (0, 0, 0), (0, 0, -90))
    # Dach: dicke Gussbahnen, vorn der tropfende Rand
    for s in (-1, 1):
        for r in range(9): t = (r+.3)/9; m.quader((s*(w+.42)*(1-t), .85, h-.30+(2.72)*t), (.26, 1.15, .13), hexc(GU)*R.uniform(.60, .85), 'root', (0, s*49, 0), rau=.05, p=5, seg=20)
        guss(m, [(s*(w+.55)*(1-t), -.32, h-.36+2.80*t) for t in np.linspace(0, 1, 7)], .17, 8, .38)
    m.ball((0, -.32, h+2.45), .20, GU, 'root', seg=14)
    # Giebel: drei Kringel
    for x, z, r in ((0, h+1.02, .40), (-.98, h+.34, .27), (.98, h+.34, .27)): m.tube([(x+r*math.cos(a), -.16, z+r*math.sin(a)) for a in np.linspace(0, 6.283, 17)], r*.26, GU, 'root', n=60, seg=10); m.lathe([(0, 0), (r*.78, 0)], hexc(RO)*.75, 'root', (x, -.12, z), (90, 0, 0), seg=26, m=1)
    [m.ball((.40*math.cos(a), -.27, h+1.02+.40*math.sin(a)), .06, RO, 'root', m=1, seg=8) for a in np.linspace(0, 6.283, 9)[:-1]]; [m.lathe([(0, 0), (.16, .06), (.13, .16), (0, .05)], GU, 'root', (0, -.22, h+.56), (0, s*78, 0), seg=14) for s in (-1, 1)]
    # Fenster, warm rosa, Regale voller Naschwerk als Schattenriss
    fw, z0, z1 = 1.42, .98, 2.52; n = 9
    for i in range(n):
        for k in range(4): cx, cz = -fw+(2*i+1)*fw/n, z0+(k+.5)*(z1-z0)/4; m.quader((cx, -.075, cz), (fw/n*1.02, .02, (z1-z0)/8*1.02), np.clip(hexc(LE)*(1.05-.16*abs(cx)-.10*k+R.uniform(-.05, .05)), 0, 1), 'root', rau=0, p=20, seg=8); m.parts[-1]['m'][:] = 2
    for z in (1.42, 1.96): m.tube([(-fw, -.11, z), (fw, -.11, z)], .028, '#3a0c1e', 'root', seg=5)
    for i in range(13): x = -1.25+.21*i; z = (1.0, 1.45, 1.99)[i % 3]; s = R.uniform(.07, .13); (m.ball((x, -.11, z+s), (s, .03, s), '#3a0c1e', 'root', seg=10) if i % 2 else m.tube([(x, -.11, z), (x, -.11, z+.28), (x+.06, -.11, z+.36), (x+.12, -.11, z+.28)], .025, '#3a0c1e', 'root', seg=6))
    for x in (-.48, .48): m.tube([(x, -.13, z0), (x, -.13, z1)], .035, HO, 'root', seg=6)
    for x0, za, x1, zb, c in ((-fw, z0, -fw, z1, 7), (fw, z0, fw, z1, 7), (-fw, z1, fw, z1, 11)): m.tube([(x0, -.10, za), (x1, -.10, zb)], .075, '#6a2c34', 'root', seg=8); [m.ball((x0+(x1-x0)*t+R.normal(0, .015), -.20, za+(zb-za)*t), (.10, .07, .095), hexc((GU, '#c8a0b4', '#b8a4c8')[i % 3])*R.uniform(.8, 1), 'root', m=1, seg=10) for i, t in enumerate(np.linspace(0, 1, c))]
    # Theke mit leuchtenden Faechern
    m.quader((0, -.42, .84), (1.62, .36, .07), hexc(GU)*.8, 'root', rau=.02, p=9); m.quader((0, -.36, .40), (1.5, .26, .40), hexc(TD)*.8, 'root', rau=.01, p=14); guss(m, [(x, -.76, .82) for x in np.linspace(-1.58, 1.58, 7)], .05, 13, .16)
    for s in (-1, 1): m.quader((s*.74, -.63, .42), (.52, .02, .25), hexc(LE)*.8, 'root', rau=0, p=20, seg=10); m.parts[-1]['m'][:] = 2; [m.ball((s*.74+R.uniform(-.42, .42), -.655, .22+R.uniform(0, .1)), R.uniform(.05, .085), '#4a1024', 'root', seg=8) for _ in range(7)]
    m.quader((1.15, 1.2, h+2.0), (.24, .24, .75), TD, 'root', rau=.04); guss(m, [(1.15+.26*math.cos(a), 1.2+.26*math.sin(a), h+2.75) for a in np.linspace(3.1, 6.4, 5)], .09, 4, .3); return m
def tannenguss(seed, h=6.0, w=1.25):
    """Tanne, auf der Zuckerguss liegt wie Schnee, mit ein paar vergessenen Kugeln."""
    m = tanne(seed, h, w); R = m.rng; n = 9
    for i in range(1, n):
        q = i/(n-1); z = h*(.10+.80*q**.92); rr = w*(1-q)**.82+.12
        for _ in range(int(12*(1-q))+3): a = R.uniform(3.0, 6.4); m.ball((rr*.86*math.cos(a), rr*.86*math.sin(a), z+.05), (R.uniform(.12, .24)*(1.1-.6*q), .13, .055), GU, 'root', seg=9)
        if i % 2: a = R.uniform(3.6, 5.8); m.ball((rr*1.0*math.cos(a), rr*1.0*math.sin(a), z-.10), .10, BUNT[i % 4], 'root', m=1, seg=12)
    return m
def boden_lebkuchen(seed):
    """Waldboden unter Puderzucker, quer ein Weg aus Keksplatten, Kruemel und ein paar Pfuetzen aus rosa Sirup."""
    m = M0(seed); R = m.rng; n = 230; x = np.linspace(-17, 17, n); y = np.linspace(-15, 11.4, 180); X, Y = np.meshgrid(x, y, indexing='ij'); hue = .10*np.sin(X*.9+Y*.5)+.07*np.sin(X*1.7-Y*1.3+2)+.05*np.sin(X*3.1+Y*2.3); Zr = R.normal(0, 1, X.shape); Zr = cv2.GaussianBlur(Zr, (0, 0), 1.2); Zr /= Zr.std(); wege = np.abs(Y+.5+.35*np.sin(X*.45)); Z = -.12+hue*np.clip((wege-1.6)/1.5, 0, 1)*.7+.018*Zr
    zuck = np.clip((hue*4+.45*np.sin(X*.63-Y*.8)+.5*Zr-.15)*1.1, 0, 1)*np.clip((wege-1.4)/1.0, 0, 1); c = hexc('#33262c')*(1-zuck[..., None])+hexc('#5e5870')*zuck[..., None]; c = c*(1+.10*Zr[..., None]); nx, ny = X.shape; ii, jj = np.meshgrid(np.arange(nx-1), np.arange(ny-1), indexing='ij'); a = (ii*ny+jj).ravel()
    m.add(np.stack([X, Y, Z], -1).reshape(-1, 3), np.concatenate([np.stack([a, a+ny, a+ny+1], 1), np.stack([a, a+ny+1, a+1], 1)]), np.clip(c, 0, 1).reshape(-1, 3).astype(f32), 'root', (X*.3+Y*.55+hue*2).ravel())
    for r in range(4):
        for i in range(30):
            cx = -16.4+1.14*(i+.5*(r % 2)); cy = -.5-.35*math.sin(cx*.45)+(r-1.5)*.78+R.normal(0, .05)
            if R.random() < .07: continue
            m.quader((cx+R.normal(0, .04), cy, -.02+R.normal(0, .012)), (.50*R.uniform(.88, 1.02), .34*R.uniform(.9, 1.02), .10), hexc('#6d472e')*R.uniform(.70, 1.08), 'root', (R.normal(0, 1.4), R.normal(0, 1.4), R.normal(0, 5)), rau=.02, p=5, seg=18)
            if R.random() < .55: e = R.uniform(.85, 1); m.tube([(cx-.38*e, cy-.20, .085), (cx, cy-.25, .09), (cx+.38*e, cy-.20, .085), (cx+.40*e, cy+.18, .085), (cx, cy+.23, .09), (cx-.38*e, cy+.18, .085)], .020, hexc('#b8aec0')*R.uniform(.6, 1), 'root', n=40, seg=5)
    for cx, cy, a_, b_ in ((-3.8, 5.2, 1.5, .5), (7.0, -5.8, 2.4, .75), (-8.6, -5.6, 1.8, .6), (11.4, 3.0, 1.4, .5)):
        w = np.linspace(0, 6.283, 60, endpoint=False); ph = R.uniform(0, 6, 3); r = 1+.15*np.sin(3*w+ph[0])+.09*np.sin(5*w+ph[1])+.05*np.sin(9*w+ph[2]); P = np.stack([cx+a_*r*np.cos(w), cy+b_*r*np.sin(w), 0*w+.05], 1); P = np.vstack([[cx, cy, .05], P]); m.add(P, [(0, 1+k, 1+(k+1) % 60) for k in range(60)], '#3c0f22', 'root', np.zeros(61), 2)
    for _ in range(420): m.ball((R.uniform(-15, 15), R.uniform(-13, 10), .02), R.uniform(.025, .07), hexc(('#7a5236', '#7a5236', '#8f88a2', BUNT[R.integers(4)])[R.integers(4)])*R.uniform(.6, 1.05), 'root', seg=6)
    return m
DINGE = {'haus': knusperhaus, 'stange0': lambda: baumstange(1), 'stange1': lambda: baumstange(4, 4.6, .20, -1), 'stange2': lambda: baumstange(7, 6.6, .30, -1), 'guss0': lambda: tannenguss(1, 7.2, 1.5), 'guss1': lambda: tannenguss(2, 6.0, 1.2), 'lutscher0': lambda: lutscher(1), 'lutscher1': lambda: lutscher(6, 2), 'tropfen0': lambda: tropfen(1), 'tropfen1': lambda: tropfen(5, 4), 'zaun0': lambda: kekszaun(1), 'zaun1': lambda: kekszaun(3), 'grab0': lambda: grabkeks(1), 'grab1': lambda: grabkeks(4, 1),
         **{k: SACHEN[k] for k in ('baum0', 'baum2', 'baum3', 'karren', 'laterne', 'pfahl', 'gras0', 'gras3', 'farn0', 'feuerstelle', 'stein1', *(f'kraehe{i}' for i in range(6)))}}
