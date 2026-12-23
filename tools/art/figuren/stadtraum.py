"""Kulissen und Boden der stillen Stadt: Fachwerkhaeuser, Stadttor mit Uhr, Brunnen, Marktstand, Faesser, Wimpel. Alles schlaeft, nur hinter wenigen Fenstern glimmt das Gruen des Lieds."""
from umgebung import *
HO, PU, DA, ST2, LI, WA = '#2c2624', '#94a89f', '#2c3040', '#666c74', '#2fa870', '#5fb884'
def fensterchen(m, x, z, w, h, y, licht, R):
    """Sprossenfenster mit Laeden. licht: None dunkel, sonst Farbe."""
    m.plate([(-w, -h), (w, -h), (w, h), (-w, h)], .05, licht or '#10101a', 'root', (x, y-.02, z), (0, 0, -90), m=2 if licht else 1)
    if licht:  # Butzenscheiben, jede anders hell, unten waermer als oben
        nx, nz = (3 if w > .3 else 2), 4
        for i in range(nx):
            for k in range(nz): cx, cz, bx, bz = -w+(2*i+1)*w/nx, -h+(2*k+1)*h/nz, w/nx, h/nz; m.plate([(cx-bx, cz-bz), (cx+bx, cz-bz), (cx+bx, cz+bz), (cx-bx, cz+bz)], .02, hexc(licht)*(R.uniform(.55, 1)*(1.1-.5*k/(nz-1)) if R.random() > .1 else .12), 'root', (x, y-.05, z), (0, 0, -90), m=2)
        for i in range(1, nx): m.tube([(x-w+2*w*i/nx, y-.075, z-h), (x-w+2*w*i/nx, y-.075, z+h)], .016, HO, 'root', seg=4, n=3)
        for k in range(1, nz): m.tube([(x-w, y-.075, z-h+2*h*k/nz), (x+w, y-.075, z-h+2*h*k/nz)], .016, HO, 'root', seg=4, n=3)
    for a, b in (((-w, -h), (w, -h)), ((-w, h), (w, h)), ((-w, -h), (-w, h)), ((w, -h), (w, h)), ((0, -h), (0, h)), ((-w, .1*h), (w, .1*h))): m.tube([(x+a[0]*1.04, y-.06, z+a[1]*1.04), (x+b[0]*1.04, y-.06, z+b[1]*1.04)], .035, HO, 'root', seg=5, n=3)
    m.quader((x, y-.12, z-h-.07), (w*1.25, .11, .045), HO, 'root', rau=.01)
    for s in (-1, 1):
        q = R.uniform(-8, 8); m.quader((x+s*(w*1.62), y-.07, z), (w*.50, .03, h*1.02), '#3f5a56', 'root', (0, q*.5, 0), rau=.01); [m.quader((x+s*(w*1.62), y-.11, z+k*h), (w*.46, .02, .03), '#2f4642', 'root', (0, q*.5, 0)) for k in (-.6, .6)]
def balken(m, a, b, y, r=.075): m.tube([(a[0], y, a[1]), ((a[0]+b[0])/2, y-.01, (a[1]+b[1])/2+.02), (b[0], y, b[1])], r, HO, 'root', seg=6, n=8, wob=.08)
def haus(seed, w=2.1, licht=(), schief=.0, laden=False):
    """Schiefes Fachwerkhaus, oberer Stock ragt vor. Vorderseite bei y = 0."""
    m = M0(seed); R = m.rng; pu = hexc(PU)*R.uniform(.8, 1.05, 3)
    m.quader((0, .9, 1.15), (w, .9, 1.15), pu*.8, 'root', rau=.008, p=14); m.quader((0, .75, 3.35), (w+.22, 1.05, 1.10), pu, 'root', rau=.008, p=14)
    for i in range(int(w*5)): x = -w+.2+i*.41; m.quader((x, -.02, .16+.02*(i % 2)), (.20, .10, .17), hexc(ST2)*R.uniform(.7, 1.05), 'root', rau=.05, seg=12)
    y0, y1 = -.03, -.33
    for x in (-w, w): balken(m, (x*.97, .3), (x*.97, 2.3), y0)
    m.quader((0, -.20, 2.28), (w+.30, .18, .09), HO, 'root', rau=.01, p=10); [m.quader((x, -.36, 2.20), (.07, .10, .09), HO, 'root', rau=.02, seg=10) for x in np.linspace(-w, w, 7)]
    W = w+.18; balken(m, (-W, 4.38), (W, 4.38), y1); balken(m, (-W, 3.0), (W, 3.0), y1, .055)
    for x in (-W, -W/3, W/3, W): balken(m, (x, 2.35), (x, 4.4), y1)
    for s in (-1, 1): balken(m, (s*W, 2.4), (s*W/3, 3.0), y1, .055); balken(m, (s*W, 4.35), (s*W*.72, 3.05), y1, .055)
    fensterchen(m, 0, 3.68, .36, .42, y1, WA if 'o' in licht else LI if 'O' in licht else None, R); [fensterchen(m, s*W*.67, 3.70, .22, .36, y1, LI if ('l' if s < 0 else 'r') in licht else None, R) for s in (-1, 1)]
    # Tuer und unteres Fenster
    t = -w*.45; m.plate([(-.46, 0), (.46, 0), (.46, 1.35), (.30, 1.68), (0, 1.80), (-.30, 1.68), (-.46, 1.35)], .08, '#33241e', 'root', (t, -.02, .06), (0, 0, -90)); m.tube([(t-.50, -.06, .1), (t-.50, -.06, 1.42), (t-.32, -.06, 1.76), (t, -.06, 1.89), (t+.32, -.06, 1.76), (t+.50, -.06, 1.42), (t+.50, -.06, .1)], .07, HO, 'root', seg=6, n=26); [m.tube([(t+x, -.08, .1), (t+x, -.08, 1.6)], .012, '#1c1310', 'root', seg=4) for x in (-.22, 0, .22)]; m.ball((t+.32, -.11, .85), .045, '#c9973e', 'root', m=1, seg=8); m.quader((t, -.35, .09), (.62, .28, .09), ST2, 'root', rau=.03)
    if laden: m.quader((w*.45, -.30, .92), (.72, .26, .05), HO, 'root', rau=.01); m.cloth(lambda u, v: (w*.45+(u-.5)*1.7, -.05-.85*v, 2.02-.42*v-.05*np.sin(v*3)), '#7a3340', lambda u, v: {'root': 1+0*u}, nu=50, nv=14, hem=lambda u: .90+.08*np.sin(u*44), cols=lambda u, v: np.where((np.floor(u*9) % 2 == 0)[..., None], hexc('#7a3340'), hexc('#b9ae9c')))
    fensterchen(m, w*.45, 1.30, .42, .38, 0, WA if 'u' in licht else LI if 'U' in licht else None, R)
    # Dach mit Schindeln
    for r in range(8):
        z, y, b = 4.42+.30*r, -.55+.20*r, w+.55-.02*r
        for i in range(int(b*2/.34)): x = -b+.34*(i+.5*(r % 2))+.1; m.quader((x+schief*r*.06, y, z), (.17, .05, .20), hexc(DA)*R.uniform(.65, 1.2), 'root', (-34+R.uniform(-4, 4), 0, 0), rau=.03, seg=10)
    m.quader((w*.5+.1, .9, 6.6), (.26, .26, .85), '#5a4a4c', 'root', rau=.04); m.quader((0, 1.1, 5.5), (w*.9, .3, 1.0), DA, 'root', rau=.01)
    if schief:
        for p in m.parts: p['v'][:, 0] += schief*.09*np.maximum(p['v'][:, 2], 0)**1.25
    return m
def schild(m, x, z): pass
def tor():
    """Stadttor mit Uhr, die stehen geblieben ist."""
    m = M0(8); R = m.rng; st = '#726e80'
    for r in range(17):
        z = .22+.42*r; n = 8
        for i in range(n+1):
            x = -2.6+5.2*(i+(.5 if r % 2 else 0))/n
            if abs(x) > 2.65 or math.hypot(x/1.28, max(0, z-1.5)/1.45) < 1.02 and z < 3.0: continue
            m.quader((x, .35+R.normal(0, .015), z), (.315, .34, .205), hexc(st)*R.uniform(.7, 1.1), 'root', rau=.02, seg=12)
    m.plate([(-1.3, 0), (1.3, 0), (1.3, 1.5), (.9, 2.5), (0, 3.0), (-.9, 2.5), (-1.3, 1.5)], .05, '#07070c', 'root', (0, .5, 0), (0, 0, -90))
    for i in range(13): a = math.pi*i/12; m.quader((1.45*math.cos(a), -.02, 1.5+1.58*math.sin(a)), (.17, .22, .22), hexc(st)*R.uniform(.9, 1.25), 'root', (0, -math.degrees(a), 0), rau=.03, seg=12)
    for x in np.linspace(-1.0, 1.0, 6): m.tube([(x, .2, 1.75), (x, .2, 3.1)], .045, '#2c2a30', 'root', m=1, seg=6); m.lathe([(.05, 0), (0, -.22)][::-1], '#2c2a30', 'root', (x, .2, 1.75), m=1, seg=6)
    for z in (2.0, 2.4): m.tube([(-1.2, .2, z), (1.2, .2, z)], .035, '#2c2a30', 'root', m=1, seg=6)
    c = V(0, -.06, 4.25); m.lathe([(0, 0), (.80, 0)], '#d9d3bd', 'root', c, (90, 0, 0), m=2 if False else 0, seg=40); m.tube([c+V(.84*math.cos(a), -.03, .84*math.sin(a)) for a in np.linspace(0, 6.283, 33)], .085, '#a07c3a', 'root', n=90, m=1); [m.tube([c+V(.62*math.cos(a), -.04, .62*math.sin(a)), c+V(.72*math.cos(a), -.04, .72*math.sin(a))], .03, '#15131c', 'root', seg=5) for a in np.linspace(0, 6.283, 13)[:-1]]; m.tube([c+V(0, -.06, 0), c+V(-.05, -.06, .58)], [.045, .012], '#15131c', 'root', seg=5); m.tube([c+V(0, -.06, 0), c+V(.10, -.06, .38)], [.055, .02], '#15131c', 'root', seg=5); m.ball(c+V(0, -.07, 0), .06, '#a07c3a', 'root', m=1)
    return m
def brunnen():
    m = M0(5); R = m.rng
    for r in range(3):
        for i in range(14): a = (i+.5*(r % 2))*6.283/14; m.quader((1.05*math.cos(a), 1.05*math.sin(a), .17+.30*r), (.17, .235, .145), hexc(ST2)*R.uniform(.75, 1.15), 'root', (0, 0, math.degrees(a)), rau=.05, seg=12)
    m.lathe([(0, .62), (.92, .62)], '#141a26', 'root', seg=30, m=2)
    for x in (-1.0, 1.0): m.tube([(x, 0, .7), (x*1.02, 0, 2.5)], .085, HO, 'root', wob=.1)
    m.tube([(-1.1, 0, 2.05), (1.25, 0, 2.05)], .07, HO, 'root'); m.tube([(1.25, 0, 2.05), (1.32, -.25, 1.95), (1.45, -.25, 1.95)], .03, '#6b6f78', 'root', m=1); m.tube([(x, .075*math.cos(q), 2.05+.095*math.sin(q)) for q, x in zip(np.linspace(0, 40, 60), np.linspace(-.35, .35, 60))], .026, '#b39a68', 'root', n=140, seg=5); m.tube([(.2, -.09, 2.02), (.2, -.10, 1.35)], .024, '#b39a68', 'root'); m.lathe([(0, 0), (.15, 0), (.19, .30), (.17, .30)], '#7a5638', 'root', (.2, -.10, 1.0), seg=18, hs=1.4)
    for s in (-1, 1):
        for r in range(4): m.quader((0, s*(.80-.21*r), 2.42+.20*r), (1.35, .15, .035), hexc(DA)*R.uniform(.8, 1.2), 'root', (s*-42, 0, 0), rau=.02, seg=16)
    return m
def stand():
    m = M0(7); R = m.rng
    m.quader((0, 0, .82), (1.35, .50, .06), '#7a5638', 'root', rau=.01); [m.tube([(x, y, 0), (x, y, 2.2 if y > 0 else 1.95)], .055, HO, 'root') for x in (-1.25, 1.25) for y in (-.42, .42)]; [m.quader((-1.1+.44*i, -.48, .45), (.20, .03, .34), hexc('#6d4c36')*R.uniform(.8, 1.1), 'root', rau=.02, seg=12) for i in range(6)]
    m.cloth(lambda u, v: ((u-.5)*3.0, .62-1.45*v, 2.32-.42*v-.10*np.sin(np.pi*v)-.04*np.sin(u*19)), '#5a3a78', lambda u, v: {'root': 1+0*u}, nu=90, nv=26, hem=lambda u: .88+.10*np.abs(np.sin(u*28)), cols=lambda u, v: np.where((np.floor(u*10) % 2 == 0)[..., None], hexc('#54407e'), hexc('#b9b0a6')))
    for i in range(3):  # Kaeselaibe, angeknabbert
        x = -.85+.62*i; m.lathe([(0, .0), (.24, 0), (.26, .06), (.24, .15), (0, .16)], '#d9ae4c', 'root', (x, -.10, .88), seg=26); [m.ball((x+R.uniform(-.2, .2), -.34, .95+R.uniform(-.03, .05)), .035, '#6a4d1a', 'root', seg=8) for _ in range(4)]
    m.lathe([(0, 0), (.16, 0), (.20, .22), (.18, .22)], '#8a6a48', 'root', (1.0, -.1, .88), seg=16); [m.ball((1.0+.1*math.cos(a), -.1+.1*math.sin(a), 1.12), .085, '#a02c34', 'root', seg=10) for a in (0, 1.6, 3.1, 4.7)]
    return m
def fass(seed, n=3):
    m = M0(seed); R = m.rng
    for i, (x, y, z, l) in enumerate(((-.42, 0, 0, 0), (.42, .1, 0, 0), (0, -.50, 0, 1))[:n]):
        k = V(x, y, z); rot = (90, 0, 40) if l else (0, 0, 0); k = k+V(0, 0, .33) if l else k; m.lathe([(0, 0), (.29, 0), (.36, .25), (.375, .46), (.36, .67), (.29, .92), (.26, .90), (0, .89)], hexc('#7a5638')*R.uniform(.8, 1.1), 'root', k, rot, seg=28, hs=1.6, rf=lambda a, z: 1-.02*np.abs(np.sin(a*8))**6)
        [m.lathe([(q, w), (q+.018, w+.03), (q, w+.06)], '#5c606a', 'root', k, rot, seg=28, m=1) for q, w in ((.325, .10), (.372, .30), (.372, .56), (.325, .75))]
    return m
def kisten(seed):
    m = M0(seed); R = m.rng
    for x, y, z, s, a in ((-.35, 0, 0, .38, 8), (.45, .05, 0, .33, -14), (-.2, .05, .76, .28, 25)):
        m.quader((x, y, z+s), (s*.92, s*.92, s*.95), '#6d4c36', 'root', (0, 0, a), rau=.01, p=16); c, q = math.cos(math.radians(a)), math.sin(math.radians(a)); T = lambda u, v, w: (x+u*c-v*q, y+u*q+v*c, z+s+w)
        for u in (-1, 1): m.tube([T(u*s*.86, -s*.97, -s), T(u*s*.86, -s*.97, s)], .045, HO, 'root', seg=4, n=3); m.tube([T(-s, -s*.97, u*s*.86), T(s, -s*.97, u*s*.86)], .045, HO, 'root', seg=4, n=3)
        m.tube([T(-s*.8, -s*.98, -s*.8), T(s*.8, -s*.98, s*.8)], .04, HO, 'root', seg=4, n=3)
    return m
def laternenpfahl():
    """Schmiedeeiserne Strassenlaterne, das Licht selbst zeichnet world.ts."""
    m = M0(2); e = '#4a4754'; m.lathe([(.24, 0), (.22, .10), (.12, .22), (.075, .5), (.05, 1.3), (.075, 1.36), (.045, 1.45), (.04, 2.55), (.08, 2.6), (.0, 2.7)], e, 'root', m=1, seg=16); m.tube([(0, 0, 2.35), (.28, 0, 2.62), (.62, 0, 2.70), (.86, 0, 2.62), (.86, 0, 2.48)], .032, e, 'root', m=1, n=24); m.tube([(.05, 0, 2.05), (.30, 0, 2.18), (.40, 0, 2.42), (.28, 0, 2.48), (.24, 0, 2.38)], .022, e, 'root', m=1, n=24); return m
def wimpel(seed):
    """Wimpelkette vom Fest, zu dem niemand mehr kam. Haengt zwischen den Haeusern, Mitte im Ursprung."""
    m = M0(seed); R = m.rng; f = lambda t: V((t-.5)*7.4, 0, -.95*math.sin(math.pi*t)+.3*(t-.5)); m.tube([f(t) for t in np.linspace(0, 1, 15)], .016, '#8a7a60', 'root', n=60, seg=4)
    for i in range(13): t = (i+.7)/14; p = f(t); b, h = .20, .46+.05*(i % 2); s = R.uniform(-.06, .06); m.add(np.array([p+V(-b, 0, 0), p+V(b, 0, 0), p+V(s, -.05, -h)]), [(0, 2, 1)], ('#26332f', '#3d4a45', '#20282e', '#33403a')[i % 4], 'root', np.array([0, .1, .4]), pid=None)
    return m
def boden_stadt(seed):
    """Kopfsteinpflaster in Boegen, Rinne in der Mitte, Pfuetzen, Rattenspuren, die alle in eine Richtung laufen."""
    m = M0(seed); R = m.rng; m.quader((0, 2, -.16), (17, 17, .10), '#23212c', 'root', rau=0, p=20)
    for r in range(78):
        y0 = -13.6+.345*r
        for i in range(64):
            x = -15.2+.485*(i+.5*(r % 2)); y = y0+.42*abs(math.sin(x*.62+.4))+R.normal(0, .02)
            if y > 10.6 or R.random() < .015: continue
            rinne = abs(y+5.0-.25*math.sin(x*.5)) < .2; c = hexc(('#6b6678', '#5d5a6e', '#746c78')[R.integers(3)])*R.uniform(.72, 1.05)*(.6 if rinne else 1); m.ball((x+R.normal(0, .015), y, -.07-(.05 if rinne else 0)+R.normal(0, .010)), (.232*R.uniform(.9, 1.04), .160*R.uniform(.92, 1.04), .135), c, 'root', seg=9, rot=(0, 0, R.normal(0, 7)))
    for cx, cy, a_, b_ in ((-3.4, 5.4, 1.7, .55), (7.4, -5.8, 2.6, .8), (-8.4, -5.8, 2.0, .7), (4.6, 2.6, 1.0, .34), (11.6, 3.0, 1.5, .5)):
        w = np.linspace(0, 6.283, 60, endpoint=False); ph = R.uniform(0, 6, 3); r = 1+.15*np.sin(3*w+ph[0])+.09*np.sin(5*w+ph[1])+.05*np.sin(9*w+ph[2]); P = np.stack([cx+a_*r*np.cos(w), cy+b_*r*np.sin(w), 0*w+.055], 1); P = np.vstack([[cx, cy, .055], P]); m.add(P, [(0, 1+k, 1+(k+1) % 60) for k in range(60)], '#1a2432', 'root', np.zeros(61), 2)
    for k in range(5):  # Pfotenspuren zum Rattenfaenger
        y, x = R.uniform(-3.4, 2.6), -14.
        while x < 14: x += .42; y += R.normal(0, .06); s = .07 if int(x/.42) % 2 else -.07; [m.ball((x+dx, y+s+dy, .072), (.030, .022, .006), '#1b1822', 'root', seg=6) for dx, dy in ((0, 0), (.05, .035), (.06, 0), (.05, -.035))]
    for _ in range(120): x, y, a, s = R.uniform(-15, 15), R.uniform(-13, 10), R.uniform(0, 6.28), R.uniform(.05, .10); c, q = math.cos(a)*s, math.sin(a)*s; m.add(np.array([(x-c, y-q, .08), (x-q*.4, y+c*.4, .10), (x+c, y+q, .08), (x+q*.4, y-c*.4, .10)]), [(0, 1, 2), (0, 2, 3)], hexc('#8a7a4a')*R.uniform(.6, 1.2), 'root', np.array([0, .03, 0, .03]))
    return m
DINGE = {'haus0': lambda: haus(1, 2.1, 'Ol'), 'haus1': lambda: haus(2, 1.75, 'ur', .9, True), 'haus2': lambda: haus(3, 2.4, 'lU', -.7), 'haus3': lambda: haus(6, 1.9, 'Oru', .4, True), 'tor': tor, 'brunnen': brunnen, 'stand': stand, 'fass0': lambda: fass(1), 'fass1': lambda: fass(3, 2), 'kisten0': lambda: kisten(1), 'laternenpfahl': laternenpfahl, 'wimpel0': lambda: wimpel(1), 'wimpel1': lambda: wimpel(4),
         **{k: SACHEN[k] for k in ('karren', 'laterne', 'pfahl', 'gras1', 'gras3', 'feuerstelle', 'stein1', *(f'kraehe{i}' for i in range(6)))}}
