"""Kulissen und Boden des schlafenden Schlosses, nach dem Festsaal der Person: zerbrochene Masswerkfenster mit Abendhimmel, Buendelpfeiler, die lange Tafel, Stuehle, ueberall Dornen.
Der Abend hinter den Scheiben ist das einzige Licht, den Schein auf dem Boden zeichnet world.ts (schlafLicht)."""
from umgebung import *
from schlossraum import bogenform
from schlaf import dornen, knospe
ST, SD, HO, HD, TU = '#5f5a5e', '#454148', '#4a332a', '#33231d', '#7d7364'
def abend(z, x=0., R=None):
    """Himmel hinter den Fenstern: unten Glut, oben Pflaume."""
    t = np.clip((z-1.1)/4.0, 0, 1); a, b, c, d = hexc('#ffb24a'), hexc('#ff7a24'), hexc('#c2482c'), hexc('#5c2a3c'); f = a+(b-a)*sst(0, .28, t); f = f+(c-f)*sst(.28, .62, t); f = f+(d-f)*sst(.62, 1, t); return f*(R.uniform(.86, 1.06) if R is not None else 1)
def fenster(seed, ranken=True):
    """Hohes Masswerkfenster, manche Scheibe fehlt, dahinter Tuerme im Abend."""
    m = M0(seed); R = m.rng; w, z0, z1 = 1.12, 1.0, 4.0; drin = lambda x, z, e=0: abs(x) < w-e and z0 < z and (z < z1 or math.hypot(abs(x)+w, z-z1) < 2*w-e); n, k = 22, 44
    for i in range(n):  # Himmel in kleinen Feldern, unten die Schattenrisse ferner Tuerme
        for j in range(k):
            x0, x1 = -w+2*w*i/n, -w+2*w*(i+1)/n; q0, q1 = z0+(z1+2*w*.87-z0)*j/k, z0+(z1+2*w*.87-z0)*(j+1)/k; x, z = (x0+x1)/2, (q0+q1)/2
            if not drin(x, z): continue
            c = abend(z)*(1+.10*math.sin(z*5+x*1.3+seed)); m.add(np.array([(x0, .10, q0), (x1, .10, q0), (x1, .10, q1), (x0, .10, q1)]), [(0, 1, 2), (0, 2, 3)], np.clip(c, 0, 1), 'root', np.zeros(4), 2, pid=None)
    fl = lambda P, c: m.add(np.array([(x, .07, z) for x, z in P]), [(0, i, i+1) for i in range(1, len(P)-1)], c, 'root', np.zeros(len(P)), 2)
    for c, b, h in (((-.55, .10, 2.25), (-.2, .07, 1.85), (.66, .11, 2.05)) if seed % 2 else ((-.72, .09, 1.85), (.15, .11, 2.35), (.47, .06, 1.95))): fl([(c-b, z0), (c+b, z0), (c+b, h), (c-b, h)], '#74301f'); fl([(c-b*1.35, h), (c+b*1.35, h), (c, h+b*4.2)], '#6a2a20')
    X = np.linspace(-w, w, 40); Y = 1.42+.12*np.sin(X*9+seed)+.05*np.sin(X*23)
    for i in range(39): fl([(X[i], z0), (X[i+1], z0), (X[i+1], Y[i+1]), (X[i], Y[i])], '#5a2019')
    for _ in range(9):  # stehen gebliebene Scherben, dunkler als der Himmel
        x, z = R.uniform(-.95, .95), R.uniform(1.2, 4.8)
        if drin(x, z, .2): s = R.uniform(.12, .26); a = R.uniform(0, 6.28, 3); m.add(np.array([(x+s*math.cos(q), .04, z+s*1.3*math.sin(q)) for q in a]), [(0, 1, 2)], abend(z)*.55, 'root', np.zeros(3), 2)
    B = bogenform(w+.10, z0-.05, z1); m.tube([(x, -.05, z) for x, z in B[1:]]+[(-w-.10, -.05, z0-.05)], .125, ST, 'root', n=90, seg=9); m.tube([(x*1.17, -.02, z0+(z-z0)*1.03) for x, z in B[1:]]+[(-(w+.10)*1.17, -.02, z0-.05)], .085, SD, 'root', n=90, seg=8)
    for x in (-.37, .37): m.tube([(x, -.02, z0), (x, -.02, z1+.25)], .042, SD, 'root', n=20, seg=6)
    for c in (-.745, 0, .745): m.tube([(c+.37*math.cos(a), -.02, z1+.20+.46*math.sin(a)) for a in np.linspace(0, math.pi, 11)], .036, SD, 'root', n=26, seg=6)
    [m.tube([(.30*math.cos(q)*(1+.28*math.cos(4*q)), -.02, z1+1.12+.30*math.sin(q)*(1+.28*math.cos(4*q))) for q in np.linspace(0, 6.283, 33)], .036, SD, 'root', n=80, seg=6)]
    for z in np.arange(1.55, 4.1, .52): m.tube([(-w, -.01, z), (0, -.01, z+R.normal(0, .01)), (w, -.01, z)], .017, '#1d1a1e', 'root', n=16, seg=5)
    m.quader((0, -.14, z0-.20), (1.5, .26, .14), ST, 'root')
    if ranken:
        s = 1 if seed % 2 else -1; dornen(m, [(s*1.9, -.55, .02), (s*1.6, -.42, .55), (s*1.15, -.36, .95), (s*.75, -.10, 1.4), (s*.95, .0, 2.0), (s*.45, -.08, 2.5), (s*.62, -.05, 3.1), (s*.30, -.10, 3.5)], .085, None, seed+4, (.55, .8, .995)); dornen(m, [(-s*1.7, -.5, .02), (-s*1.35, -.42, .7), (-s*.95, -.2, 1.15), (-s*.6, -.10, 1.7), (-s*.85, -.06, 2.2)], .060, None, seed+7, (.99,))
    return m
def pfeiler(seed, h=6.8, bruch=False):
    m = M0(seed); R = m.rng; h1 = 2.6 if bruch else h; m.quader((0, 0, .16), (.86, .80, .18), SD, 'root'); m.lathe([(.76, .32), (.80, .42), (.66, .52), (.70, .62), (.58, .70)], ST, 'root', seg=32)
    bue = lambda a, z: 1-.20*np.abs(np.sin(a*4))**.55; zz = np.linspace(.66, h1, 16); m.lathe([(.55, q) for q in zz]+[(0, h1)], ST, 'root', seg=96, rf=bue, hs=.9)
    for z in np.arange(1.4, h1-.2, .82): m.lathe([(.545, z-.012), (.552, z), (.545, z+.012)], '#2c292e', 'root', seg=96, rf=bue)
    if bruch:
        for i in range(9): a = i*.7; m.quader((.26*math.cos(a), .26*math.sin(a), h1+R.uniform(-.1, .34)), (R.uniform(.13, .24), .17, R.uniform(.14, .36)), ST, 'root', (R.uniform(-30, 30), R.uniform(-30, 30), 0), p=3.4)
        for x, y, s in ((1.05, -.4, .32), (-1.0, -.5, .25), (.7, -.8, .19)): m.quader((x, y, s*.6), (s*1.2, s, s*.8), SD, 'root', (15, 20, 30))
    else: m.lathe([(.50, h), (.64, h+.10), (.58, h+.2), (.80, h+.5), (.84, h+.7), (0, h+.7)], ST, 'root', seg=40)
    q = np.linspace(0, 1, 14); P = [(.72*math.cos(seed+t*7.2), .70*math.sin(seed+t*7.2), .05+t*(h1-.3)) for t in q]; P[0] = (P[0][0]*1.9, P[0][1]-.5, .02); dornen(m, P, .085, None, seed+3, [t for t in (.35, .6, .8, .995) if .70*math.sin(seed+t*7.2) < .25])
    q = np.linspace(0, 1, 9); P = [(.70*math.cos(seed+2.6-t*4.4), .68*math.sin(seed+2.6-t*4.4), .05+t*(h1*.62)) for t in q]; dornen(m, P, .060, None, seed+9); return m
TAFEL = (9.2, .92, 1.08)  # Laenge, halbe Tiefe, Hoehe der Tafel. world.ts und der Boss stellen darauf die dreizehn Teller
def tafel():
    """Lange Tafel, das Tuch vergilbt und voller Flecken, Ranken kriechen darueber. Die Teller sind eigene Bilder."""
    m = M0(4); R = m.rng; L, T, Hh = TAFEL; a = L/2
    [m.lathe([(.12, 0), (.16, .10), (.09, .22), (.13, .5), (.09, Hh-.1)], HO, 'root', (x, y, 0), seg=14) for x in (-a+.3, -a/3, a/3, a-.3) for y in (-T+.18, T-.18)]
    def fl(u, v): k = np.sin(u*31+1.3)*np.sin(v*5+u*17)+.6*np.sin(u*67+v*9); return np.where((k > .95)[..., None], hexc('#5c4a38'), hexc(TU))
    U, Q = np.meshgrid(np.linspace(-a, a, 180), np.linspace(-T, T, 24), indexing='ij'); Z = Hh+.012*np.sin(U*5)*np.sin(Q*4)+.008*np.sin(U*13+Q*7); nx, nv = U.shape; ii, jj = np.meshgrid(np.arange(nx-1), np.arange(nv-1), indexing='ij'); f = (ii*nv+jj).ravel()
    m.add(np.stack([U, Q, Z], -1).reshape(-1, 3), np.concatenate([np.stack([f, f+nv, f+nv+1], 1), np.stack([f, f+nv+1, f+1], 1)]), fl((U+a)/L, (Q+T)/2/T).reshape(-1, 3).astype(f32), 'root', (U*.35).ravel())
    m.cloth(lambda u, v: ((u-.5)*L, -T-.02-.10*v-.055*np.sin(u*92)*v-.04*np.sin(u*37)*v, Hh-.98*v), TU, lambda u, v: {'root': 1+0*u}, nu=420, nv=20, hem=lambda u: .80+.10*np.sin(u*23)+.06*np.sin(u*71)+.05*np.sin(u*9), cols=lambda u, v: np.where((v > .90)[..., None], hexc('#5f5647'), fl(u, v)))
    for s in (1, -1): m.cloth(lambda u, v, s=s: (s*(a+.02+.10*v+.04*np.sin(u*17)*v), (u-.5)*2*T*s, Hh-.98*v), TU, lambda u, v: {'root': 1+0*u}, nu=60, nv=18, hem=lambda u: .82+.10*np.sin(u*7))
    # Zwei Ranken quer ueber das Tuch, eine haengt vorn herunter
    dornen(m, [(-a-.7, -1.2, .02), (-a-.25, -1.02, .5), (-a+.15, -.75, 1.14), (-a+1.0, -.55, 1.15), (-a+1.9, -.74, 1.14), (-a+2.7, -.60, 1.15)], .055, None, 5, (.6, .995)); dornen(m, [(a+.6, -1.2, .02), (a+.2, -1.05, .6), (a-.3, -.70, 1.14), (a-1.1, -.82, 1.13), (a-1.9, -.98, 1.0), (a-2.3, -1.1, .55), (a-2.9, -1.16, .30)], .055, None, 6, (.45, .995)); return m
def teller():
    """Ein leerer Zinnteller."""
    m = M0(1); m.lathe([(0, .012), (.155, .012), (.175, .030), (.262, .046), (.272, .040), (.262, .034), (.17, .0), (0, .0)], '#8f9096', 'root', m=1, seg=48); return m
def stuhl(seed, liegt=False):
    """Hochlehniger Stuhl der Gaeste, schaut nach vorn weg, mit Ranken."""
    m = M0(seed); q = rotm(74, 14, 30) if liegt else rotm(0, 0, 0); o = V(0, 0, .36 if liegt else 0); X = lambda *p: o+q@(V(*p)-(V(0, 0, .5) if liegt else 0)); ro = (74, 14, 30) if liegt else (0, 0, 0)
    [m.tube([X(x, y, 0), X(x, y, .56)], [.045, .055], HO, 'root') for x in (-.30, .30) for y in (-.28, .28)]; m.quader(X(0, 0, .60), (.40, .38, .06), HO, 'root', ro, rau=.01); m.quader(X(0, 0, .67), (.34, .32, .04), '#4a1c1a', 'root', ro, rau=.03)
    for x in (-.34, .34): m.tube([X(x, .32, .56), X(x, .34, 1.62)], .050, HO, 'root'); k = X(x, .34, 1.70); m.ball(k, (.055, .055, .085), HO, 'root', seg=10)
    for z in (.82, 1.50): m.tube([X(-.34, .33, z), X(.34, .33, z)], .045, HO, 'root')
    m.tube([X(-.34, .34, 1.52), X(-.2, .34, 1.78), X(0, .34, 1.94), X(.2, .34, 1.78), X(.34, .34, 1.52)], .045, HO, 'root', n=26); P = [X(*p) for p in ((-.30, .33, .84), (.30, .33, .84), (.30, .33, 1.52), (.17, .33, 1.74), (0, .33, 1.88), (-.17, .33, 1.74), (-.30, .33, 1.52))]; m.add(np.array(P), [(0, i, i+1) for i in range(1, 6)], '#3a1716', 'root', np.array([p[2] for p in P])*1.2)
    if not liegt: s = 1 if seed % 2 else -1; dornen(m, [(s*.9, -.5, .02), (s*.45, -.36, .25), (s*.10, -.30, .52), (-s*.30, -.10, .74), (-s*.36, .20, 1.1), (s*.0, .24, 1.36), (s*.36, .22, 1.66), (s*.22, .2, 2.02)], .045, None, seed+2, (.995,))
    else: dornen(m, [(-1.0, -.6, .02), (-.5, -.5, .20), (.0, -.42, .48), (.4, -.1, .70), (.8, .2, .4)], .045, None, seed, (.7,))
    return m
def dickicht(seed, g=1., n=5, hoch=1.):
    """Ranken, die aus dem gesprungenen Boden kommen und sich wieder hinein graben."""
    m = M0(seed); R = m.rng
    for i in range(3): a = R.uniform(0, 6.28); r = R.uniform(.1, .5)*g; m.quader((r*math.cos(a), r*math.sin(a)*.6, .04), (R.uniform(.16, .3)*g, R.uniform(.14, .24)*g, .07), SD, 'root', (R.uniform(-18, 18), R.uniform(-18, 18), R.uniform(0, 90)))
    for i in range(n):
        a = (i+R.uniform(.1, .9))/n*6.28; x, y = R.normal(0, .16)*g, R.normal(0, .10)*g; l = R.uniform(.7, 1.3)*g; h = R.uniform(.45, 1.0)*g*hoch; c, s = math.cos(a), math.sin(a)*.6; auf = R.random() < .55
        dornen(m, [(x, y, -.05), (x+c*l*.16-s*.1, y+s*l*.16, h*.55), (x+c*l*.45, y+s*l*.45, h), (x+c*l*.8+s*.12, y+s*l*.8, h*(.95 if auf else .5)), (x+c*l, y+s*l, h*1.25 if auf else .0)], R.uniform(.045, .075)*g, None, seed*10+i, (.995,) if auf else (.5,) if R.random() < .4 else ())
    return m
def vorhang(seed):
    m = M0(seed); m.cloth(lambda u, v: ((u-.5)*(1.7-.6*np.sin(np.pi*v)*(v < .99)), .15*np.sin(u*34)+.05*np.sin(u*71), 4.9-4.7*v), '#3a1a1e', lambda u, v: {'root': 1+0*u}, nu=140, nv=40, hem=lambda u: .74+.12*np.sin(u*23+seed)+.09*np.sin(u*51)); return m
def bogenrippe(seed):
    """Gewoelberippe unter der Decke, haengt von oben ins Bild."""
    m = M0(seed); [m.tube([(s*3.4*math.cos(a), 0, 4.2+2.5*math.sin(a)) for a in np.linspace(0, math.pi/2, 12)], .15, SD, 'root', n=50, seg=8) for s in (1, -1)]; return m
def boden_schlaf(seed):
    """Grosse Steinplatten, gesprungen, Ranken in den Fugen, hinten die Wand."""
    m = M0(seed); R = m.rng; wall = 10.4; y = -14.; r = 0
    while y < wall+.4:
        h = (1.25, 1.05, 1.4)[r % 3]; x = -17.+(r*.83 % 1.6)
        while x < 17:
            b = R.uniform(1.2, 2.1); m.quader((x+b/2, y+h/2, -.09+R.normal(0, .012)), (b/2-.025, h/2-.025, .10), hexc(('#4b474d', '#423e46', '#544e50')[R.integers(3)])*R.uniform(.8, 1.12), 'root', (R.normal(0, .5), R.normal(0, .5), 0), p=14, seg=22, rau=.006)
            if R.random() < .20: a = R.uniform(0, 6.28); T = [V(x+b/2, y+h/2, .02)-V(math.cos(a), math.sin(a), 0)*.6]; [T.append(T[-1]+V(math.cos(a+q), math.sin(a+q), 0)*.32) for q in R.normal(0, .6, 4)]; m.tube(T, .014, '#0c0a0e', 'root', seg=4, n=14)
            x += b
        y += h; r += 1
    for r_ in range(9):
        for i in range(-13, 14): m.quader(((i+(.5 if r_ % 2 else 0))*1.45, wall+.55+R.normal(0, .02), .35+.66*r_), (.705, .3, .315), hexc('#37333a')*R.uniform(.6, .95), 'root', rau=.012, seg=16)
    m.quader((0, wall+.18, .16), (17, .16, .20), SD, 'root', rau=.0, p=12)
    for k in range(9):  # Wurzeln und Ranken flach am Boden, die Mitte bleibt ruhig
        x0 = -15+3.6*k+R.uniform(-.8, .8); oben = k % 2; y0 = wall-.2 if oben else -9.5; P = [V(x0, y0, .03)]; a = R.uniform(-.6, .6)
        for _ in range(7): a += R.normal(0, .45); P.append(P[-1]+V(math.sin(a)*.75, (-1 if oben else 1)*abs(math.cos(a))*.62, R.uniform(.0, .03)))
        dornen(m, P, R.uniform(.045, .08), None, 40+k, (), dichte=.6)
    for _ in range(130): x, y, a, s = R.uniform(-15, 15), R.uniform(-13, 10), R.uniform(0, 6.28), R.uniform(.04, .085); c, q = math.cos(a)*s, math.sin(a)*s; m.add(np.array([(x-c, y-q, .03), (x-q*.7, y+c*.7, .06), (x+c, y+q, .04), (x+q*.7, y-c*.7, .06)]), [(0, 1, 2), (0, 2, 3)], hexc('#4c1a14')*R.uniform(.6, 1.2), 'root', np.array([0, .03, 0, .03]))
    return m
DINGE = {'fenster0': lambda: fenster(1), 'fenster1': lambda: fenster(2), 'pfeiler0': lambda: pfeiler(1), 'pfeiler1': lambda: pfeiler(4), 'pfeiler2': lambda: pfeiler(2, bruch=True), 'tafel': tafel, 'teller': teller, 'stuhl0': lambda: stuhl(1), 'stuhl1': lambda: stuhl(2), 'stuhl2': lambda: stuhl(3, True), 'dickicht0': lambda: dickicht(1), 'dickicht1': lambda: dickicht(2, .8, 4), 'dickicht2': lambda: dickicht(3, 1.35, 7, 1.2), 'dickicht3': lambda: dickicht(6, .6, 3, .8), 'vorhang0': lambda: vorhang(1), 'vorhang1': lambda: vorhang(3), 'rippe': lambda: bogenrippe(1), 'feuerstelle': SACHEN['feuerstelle'], **{f'kraehe{k}': SACHEN[f'kraehe{k}'] for k in range(6)}}
