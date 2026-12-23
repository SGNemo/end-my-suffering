"""Kulissen und Boden des Scherbenschlosses: Buntglasfenster, Saeulen, Thron, Kronleuchter, Scherben, Rosen."""
from umgebung import *
from schloss import scherbe
SI, MA, GO = '#8b98ac', '#5c5a72', '#b08a48'
def bogenform(w, z0, z1):  # Spitzbogen, halbe Breite w, Kaempfer bei z1
    a = np.linspace(0, math.radians(60), 9); r = [(w-2*w*(1-math.cos(t)), z1+2*w*math.sin(t)) for t in a]; return [(-w, z0), (w, z0)]+r+[(-y, z) for y, z in r[-2::-1]]
def fenster(motiv, seed):
    """Hohes Spitzbogenfenster. Die Scheiben leuchten von selbst, dazwischen Blei."""
    m = M0(seed); R = m.rng; w, z0, z1 = 1.0, .9, 3.9; drin = lambda x, z: abs(x) < w and z0 < z and (z < z1 or math.hypot(abs(x)+w, z-z1) < 2*w)
    m.plate(bogenform(w+.02, z0, z1), .05, '#0a0a12', 'root', (0, .06, 0), (0, 0, -90)); g = .27
    def farbe(x, z):
        q = None
        if motiv == 0:  # Apfel mit Blatt
            if math.hypot(x/1.0, (z-2.75)/.92) < .62: q = '#9c1c34' if x < .15 else '#6c1230'
            if math.hypot((x-.30)/.34, (z-3.72)/.17) < 1: q = '#3f7a3c'
            if abs(x-.02) < .10 and 3.3 < z < 3.9: q = '#6a4a28'
        elif motiv == 1:  # Krone ueber einem Herz
            if 3.0 < z < 3.95 and abs(x) < .72 and z < 3.45+.55*abs(math.sin(x*4.4+1.57)): q = '#b8862e'
            if (x/.62)**2+((z-2.15-.35*abs(x))/.62)**2 < 1: q = '#8c1a3a'
        else:  # Hand haelt einen Spiegel
            d = math.hypot(x/.58, (z-3.25)/.92); q = '#8fb8cc' if d < .72 else '#a87c34' if d < 1.05 else None
            if abs(x) < .13 and 1.2 < z < 2.5: q = '#a87c34'
        c = hexc(q or ('#1c2a5e', '#231c52', '#17365a', '#2c1a4a')[int(R.integers(4))]); return np.clip(c*R.uniform(.62, 1.05), 0, 1)
    k = g/2
    for i in range(-5, 6):
        for j in range(0, 44):
            x = i*g+(k if j % 2 else 0); z = z0+j*k*1.25; e = k*.90; P = [(x-e, z), (x, z-e*1.25), (x+e, z), (x, z+e*1.25)]
            if not all(drin(a, b) for a, b in P): continue
            if R.random() < .05: continue  # zerbrochene Scheibe
            m.add(np.array([(a, 0, b) for a, b in P]), [(0, 1, 2), (0, 2, 3)], farbe(x, z), 'root', np.zeros(4), 2)
    B = bogenform(w+.10, z0-.05, z1); m.tube([(x, -.05, z) for x, z in B[1:]]+[(-w-.10, -.05, z0-.05)], .12, MA, 'root', n=90, seg=9); m.tube([(x*1.16, -.02, z0+(z-z0)*1.03) for x, z in B[1:]]+[(-(w+.10)*1.16, -.02, z0-.05)], .07, hexc(MA)*.8, 'root', n=90, seg=8)
    for x in (-.34, .34): m.tube([(x, -.05, z0), (x, -.05, z1+.55)], .030, SI, 'root', n=20, seg=6)
    m.tube([(.34*math.cos(a), -.05, z1+.72+.34*math.sin(a)) for a in np.linspace(0, 6.283, 13)], .030, SI, 'root', n=40, seg=6); m.quader((0, -.12, z0-.18), (1.45, .22, .13), hexc(MA)*.95, 'root'); return m
def saeule(seed, h=6.6, bruch=False):
    m = M0(seed); R = m.rng; r = .46; kan = lambda a, z: 1-.07*np.abs(np.sin(a*8))**.7; h1 = 2.4 if bruch else h
    m.quader((0, 0, .14), (.80, .80, .16), MA, 'root'); m.lathe([(.74, .28), (.76, .36), (.62, .44), (.66, .54), (.52, .62)], MA, 'root', seg=40); z = np.linspace(.6, h1, 14); m.lathe([(r*(1-.10*(q-.6)/h), q) for q in z]+[(0, h1)], '#77748c', 'root', seg=72, rf=kan, hs=.9)
    if bruch:
        for i in range(9): a = i*.7; m.quader((.24*math.cos(a), .24*math.sin(a), h1+R.uniform(-.1, .32)), (R.uniform(.12, .22), .16, R.uniform(.14, .34)), '#77748c', 'root', (R.uniform(-30, 30), R.uniform(-30, 30), 0), p=3.4)
        for x, y, s in ((1.0, -.4, .30), (-.95, -.5, .24), (.7, -.75, .18)): m.quader((x, y, s*.6), (s*1.2, s, s*.8), MA, 'root', (15, 20, 30))
    else: m.lathe([(.42, h), (.56, h+.12), (.50, h+.2), (.72, h+.45), (.74, h+.6), (0, h+.6)], MA, 'root', seg=40)
    # Rosenranken klettern hoch
    for s in (0, 2.4): P = [(.56*math.cos(s+q*5.2), .56*math.sin(s+q*5.2), .1+q*(h1-.4)) for q in np.linspace(0, 1, 11)]; m.tube(P, [.045]*8+[.03, .02, .01], '#33463c', 'root', n=70, seg=6, wob=.2); [rose(m, V(*P[i])*V(1.16, 1.16, 1), .11) for i in (3, 6, 8) if P[i][1] < .3]
    return m
def rose(m, c, r, col='#8e1a34'):
    R = m.rng; m.ball(c, r*.6, hexc(col)*.6, 'root', seg=10)
    for i in range(7): a = i*2.4; m.ball(V(*c)+V(math.cos(a), math.sin(a)*.8, .35*math.sin(a*2))*r*.6, (r*.55, r*.5, r*.42), hexc(col)*R.uniform(.7, 1.25), 'root', seg=9, rot=(R.uniform(-40, 40), R.uniform(-40, 40), 0))
def rosen(seed, s=1.):
    m = M0(seed); R = m.rng
    for i in range(8):
        a = R.uniform(0, 6.28); P = [V(R.normal(0, .15), R.normal(0, .08), 0)]; d = V(math.cos(a)*.7, math.sin(a)*.4, 1.)
        for j in range(5): d = d+R.normal(0, .35, 3)-V(0, 0, .22*j*.6); d /= np.linalg.norm(d); P.append(P[-1]+d*.24*s)
        m.tube(P, [.034, .03, .026, .022, .016, .006], '#2f4238', 'root', n=26, seg=6); [m.lathe([(.014, 0), (0, .08)], '#50635a', 'root', P[j], (R.uniform(40, 140), 0, R.uniform(0, 360)), seg=4) for j in range(1, 5)]
        if i % 2 == 0: rose(m, P[-1], .10*s)
        for j in (2, 3, 4): b = R.uniform(0, 6.28); q = V(math.cos(b), math.sin(b)*.5, .4)*.15*s; t = V(-q[1], q[0], .03)*.45; m.add(np.array([P[j], P[j]+q*.5+t, P[j]+q, P[j]+q*.5-t]), [(0, 1, 2), (0, 2, 3)], hexc('#3c5a48')*R.uniform(.7, 1.2), 'root', np.array([0, .05, 0, .05]))
    return m
def splitter(seed, n=7, s=1.):
    m = M0(seed); R = m.rng
    for i in range(n): scherbe(m, (R.normal(0, .30)*s, R.normal(0, .14)*s, -.05), (R.normal(0, .55), R.normal(0, .3), 1), R.uniform(.35, 1.15)*s, R.uniform(.06, .13)*s, 'root', ('#7fa6c4', '#a9c8dc', '#5f7fa4')[i % 3])
    return m
def kandelaber(seed=3, h=2.3):
    m = M0(seed); [m.tube([(0, 0, .30), (.24*math.cos(a), .24*math.sin(a), .22), (.40*math.cos(a), .40*math.sin(a), .03)], [.04, .04, .05], GO, 'root', m=1) for a in (.5, 2.6, 4.7)]; m.lathe([(.05, .2), (.07, .5), (.035, .7), (.05, 1.2), (.03, 1.5), (.09, h-.55), (.04, h-.4)], GO, 'root', m=1, seg=20)
    for x, z in ((-.62, 0), (-.32, .16), (0, .30), (.32, .16), (.62, 0)):
        if x: m.tube([(0, 0, h-.6), (x*.6, 0, h-.62), (x, 0, h-.35+z*.3), (x, 0, h-.20+z)], .026, GO, 'root', m=1, n=22)
        kerzchen(m, (x, 0, h-.20+z), .20+.08*(abs(x) < .4))
    return m
def kerzchen(m, p, L):
    x, y, z = p; m.lathe([(0, 0), (.09, .0), (.10, .04), (.05, .05)], GO, 'root', p, m=1, seg=14); m.lathe([(.045, .04), (.045, .04+L), (.02, .05+L), (0, .05+L)], '#e4d6b8', 'root', p, seg=12, wob=.06); m.lathe([(0, 0), (.032, .04), (.028, .10), (0, .19)], '#ffc86a', 'root', (x, y, z+.07+L), m=2, seg=10)
def leuchter():
    """Kronleuchter, Aufhaengung im Ursprung, haengt nach unten."""
    m = M0(6); m.tube([(0, 0, 3), (0, 0, -.9)], .022, SI, 'root', seg=5, m=1); m.lathe([(0, -.8), (.09, -.95), (.05, -1.1), (.16, -1.35), (.06, -1.6), (.12, -1.75), (0, -1.95)], GO, 'root', m=1, seg=22)
    for r, z, n in ((1.25, -1.35, 10), (.70, -1.0, 6)):
        m.tube([(r*math.cos(a), r*math.sin(a), z) for a in np.linspace(0, 6.283, 17)], .035, GO, 'root', n=60, m=1, seg=7)
        for i in range(n):
            a = i*6.283/n+.2; c, s = math.cos(a), math.sin(a); m.tube([(.08*c, .08*s, z-.1), (r*.5*c, r*.5*s, z-.32), (r*c, r*s, z)], .022, GO, 'root', m=1, seg=6); kerzchen(m, (r*c, r*s, z+.02), .16); scherbe(m, (r*c, r*s, z-.03), (0, 0, -1), .30, .035, 'root', '#c4dcec'); scherbe(m, (r*.55*c, r*.55*s, z-.30), (0, 0, -1), .22, .03, 'root', '#9fbcd8')
    scherbe(m, (0, 0, -1.9), (0, 0, -1), .55, .07, 'root', '#d6eefa'); return m
def thron():
    m = M0(9); R = m.rng
    for i in range(3): m.quader((0, .1*i, .11+.20*i), (1.7-.28*i, 1.25-.22*i, .11), hexc(MA)*(.8+.1*i), 'root', rau=.01)
    z = .62; m.quader((0, 0, z+.42), (.62, .55, .11), '#5a1c34', 'root'); [m.tube([(x, y, z), (x*1.05, y, z+.42)], .08, SI, 'root', m=1) for x in (-.55, .55) for y in (-.45, .45)]
    m.plate([(-.58, z+.4), (.58, z+.4), (.66, z+2.1), (.30, z+2.7), (0, z+3.0), (-.30, z+2.7), (-.66, z+2.1)], .14, SI, 'root', (0, .52, 0), (0, 0, -90), m=1); m.plate([(-.42, z+.55), (.42, z+.55), (.48, z+2.0), (0, z+2.6), (-.48, z+2.0)], .10, '#5a1c34', 'root', (0, .43, 0), (0, 0, -90))
    for i in range(13): a = math.radians(-78+13*i); scherbe(m, (.60*math.sin(a), .55, z+2.15+.75*math.cos(a)), (math.sin(a), .1, math.cos(a)+.2), .55+.28*(i % 2)+.45*(i == 6), .09, 'root', ('#9fbcd8', '#c4dcec')[i % 2])
    for s in (-1, 1): m.tube([(s*.62, .45, z+1.15), (s*.66, -.1, z+1.12), (s*.66, -.55, z+1.05), (s*.60, -.62, z+.85)], .075, SI, 'root', m=1); m.tube([(s*.64, -.45, z+1.05), (s*.6, -.45, z+.45)], .06, SI, 'root', m=1)
    return m
def wandspiegel(seed, w=.62, h=1.05, z=2.1):
    m = M0(seed); R = m.rng; m.plate([(w*math.cos(a), z+h*math.sin(a)) for a in np.linspace(0, 6.283, 40, endpoint=False)], .03, '#2b405e', 'root', rot=(0, 0, -90)); m.tube([(1.05*w*math.cos(a), -.03, z+1.04*h*math.sin(a)) for a in np.linspace(0, 6.283, 25)], .07, GO, 'root', n=80, m=1)
    c = V(R.uniform(-.2, .2), -.04, z+R.uniform(-.3, .3)); [m.tube([c, c+V(math.cos(a)*.3, 0, math.sin(a)*.4), c+V(math.cos(a+.2)*.55, 0, math.sin(a+.2)*.8)], [.010, .008, .003], '#b8d8ec', 'root', seg=4, m=1) for a in np.arange(0, 6.2, 1.1)]
    for i in range(12): a = i*.5236; m.ball((1.17*w*math.cos(a), -.03, z+1.12*h*math.sin(a)), .07, GO, 'root', m=1, seg=8)
    m.tube([(0, 0, z+h), (0, 0, z+h+1.6)], .02, SI, 'root', seg=5); return m
def balustrade(seed):
    m = M0(seed); m.quader((0, 0, .08), (1.5, .2, .09), MA, 'root', rau=.01); m.quader((0, 0, .92), (1.5, .2, .08), MA, 'root', rau=.01); [m.lathe([(.10, .16), (.06, .24), (.13, .42), (.05, .68), (.09, .84)], '#77748c', 'root', (x, 0, 0), seg=16) for x in np.linspace(-1.25, 1.25, 7) if m.rng.random() > .15]; return m
def vorhang(seed):
    """Zerrissener Vorhang, haengt von oben ins Bild."""
    m = M0(seed); f = lambda u, v: ((u-.5)*(1.9-.7*np.sin(np.pi*v)*(v < .99)), .16*np.sin(u*34)+.05*np.sin(u*71), 4.6-4.4*v); m.cloth(f, '#4c1630', lambda u, v: {'root': 1+0*u}, nu=140, nv=40, hem=lambda u: .80+.10*np.sin(u*23+seed)+.08*np.sin(u*51), cols=lambda u, v: np.where((v > .93)[..., None], hexc(GO), hexc('#4c1630'))); return m
def stuhl():
    m = M0(5); w = '#6d3c30'; q = rotm(62, 18, 25); X = lambda *p: V(0, 0, .30)+q@V(*p); [m.tube([X(x, y, -.55), X(x, y, .02)], [.035, .05], w, 'root') for x in (-.28, .28) for y in (-.28, .28)]; m.quader(X(0, 0, .06), (.36, .36, .06), '#5a1c34', 'root', (62, 18, 25)); [m.tube([X(x, .30, .05), X(x*1.05, .36, 1.05)], .045, w, 'root') for x in (-.30, .30)]; m.tube([X(-.32, .36, 1.02), X(0, .38, 1.18), X(.32, .36, 1.02)], .05, GO, 'root', m=1); [m.tube([X(x, .32, .1), X(x, .36, 1.0)], .025, w, 'root') for x in (-.1, .1)]; return m
def boden_schloss(seed):
    """Schachbrett aus altem Marmor, ein zerschlissener Laeufer, Pfuetzen aus geschmolzenem Spiegel, hinten die Wand."""
    m = M0(seed); R = m.rng; G = 1.55; ca, sa = math.cos(math.radians(45)), math.sin(math.radians(45)); wall = 10.4
    for i in range(-18, 19):
        for j in range(-18, 19):
            cx, cy = (i*ca-j*sa)*G, (i*sa+j*ca)*G+1
            if abs(cx) > 16.5 or cy < -14.5 or cy > wall+.8: continue
            hell = (i+j) % 2; e = G/2-.022; t = R.normal(0, .006, 2); dz = R.normal(0, .006); n = 9; u = np.linspace(-e, e, n); U, Q = np.meshgrid(u, u, indexing='ij'); x, y = cx+U*ca-Q*sa, cy+U*sa+Q*ca; k = np.maximum(np.abs(U), np.abs(Q))/e; z = dz+t[0]*U+t[1]*Q-.05*np.clip((k-.88)/.12, 0, 1)**2
            c = np.ones(x.shape+(3,))*hexc('#565368' if hell else '#2c2a3a')*R.uniform(.86, 1.10); P = np.stack([x, y, z], -1).reshape(-1, 3); ii, jj = np.meshgrid(np.arange(n-1), np.arange(n-1), indexing='ij'); a = (ii*n+jj).ravel(); f = np.concatenate([np.stack([a, a+n, a+n+1], 1), np.stack([a, a+n+1, a+1], 1)]); m.add(P, f, np.clip(c, 0, 1).reshape(-1, 3).astype(f32), 'root', (x*.35+y*.35).ravel())
            if R.random() < .14 and abs(cy+.45) > 2.2:  # Sprung in der Platte
                a = R.uniform(0, 6.28); p = V(cx, cy, dz+.012); T = [p-V(math.cos(a), math.sin(a), 0)*e*.9]; [T.append(T[-1]+V(math.cos(a+b), math.sin(a+b), 0)*e*.45) for b in R.normal(0, .5, 4)]; m.tube(T, .012, '#0c0a14', 'root', seg=4, n=14)
    # Laeufer, am Rand ausgefranst
    x = np.linspace(-16.5, 16.5, 420); v = np.linspace(-1, 1, 25); X, Q = np.meshgrid(x, v, indexing='ij'); rand = 1.42+.05*np.sin(X*9)+.04*np.sin(X*23)+.05*np.sin(X*3.1); Y = -.45+.12*np.sin(X*.7)+Q*rand; Z = .045+.018*np.sin(X*1.3+Q*2)+.012*np.sin(X*3.7-Q); saum = (np.abs(Q) > .80) & (np.abs(Q) < .88); nx, nv = len(x), len(v); ii, jj = np.meshgrid(np.arange(nx-1), np.arange(nv-1), indexing='ij'); a = (ii*nv+jj).ravel()
    m.add(np.stack([X, Y, Z], -1).reshape(-1, 3), np.concatenate([np.stack([a, a+nv, a+nv+1], 1), np.stack([a, a+nv+1, a+1], 1)]), np.where(saum[..., None], hexc('#7a6236'), hexc('#46162a')).reshape(-1, 3).astype(f32), 'root', (X*.5).ravel())
    # Pfuetzen aus Spiegelglas
    for cx, cy, a_, b_ in ((-2.4, 5.6, 1.9, .75), (6.8, -5.6, 2.9, 1.0), (-8.6, -5.4, 2.1, .8), (3.6, 3.0, 1.15, .45), (11.8, 3.2, 1.7, .7)):
        w = np.linspace(0, 6.283, 60, endpoint=False); ph = R.uniform(0, 6, 3); r = 1+.13*np.sin(3*w+ph[0])+.08*np.sin(5*w+ph[1])+.04*np.sin(9*w+ph[2]); P = np.stack([cx+a_*r*np.cos(w), cy+b_*r*np.sin(w), 0*w+.03], 1); P = np.vstack([[cx, cy, .03], P]); m.add(P, [(0, 1+k, 1+(k+1) % 60) for k in range(60)], '#1c2638', 'root', np.zeros(61), 2)
    # Rueckwand aus Quadern
    for r_ in range(9):
        for i in range(-13, 14): m.quader(((i+(.5 if r_ % 2 else 0))*1.35, wall+.55+R.normal(0, .02), .35+.62*r_), (.655, .3, .295), hexc('#34323f')*R.uniform(.6, .95), 'root', rau=.012, seg=16)
    m.quader((0, wall+.18, .16), (17, .16, .20), MA, 'root', rau=.0, p=12)
    for _ in range(150):    # Scherben
        x, y = R.uniform(-15, 15), R.uniform(-13, 10); a, s = R.uniform(0, 6.28), R.uniform(.05, .15)*(1.3 if abs(y+.4) > 4 else .5); q = np.array([(x+s*math.cos(a+b)*l, y+s*math.sin(a+b)*l, .035+R.uniform(0, .03)) for b, l in ((0, 1.5), (2.0, .8), (4.1, 1.))]); m.add(q, [(0, 1, 2)], ('#5f7890', '#4a5f7c', '#7a92a6')[R.integers(3)], 'root', np.array([0, .1, .2]), 1)
    for _ in range(170):    # Rosenblaetter
        x, y, a, s = R.uniform(-15, 15), R.uniform(-13, 10), R.uniform(0, 6.28), R.uniform(.04, .085); c, q = math.cos(a)*s, math.sin(a)*s; m.add(np.array([(x-c, y-q, .03), (x-q*.7, y+c*.7, .06), (x+c, y+q, .04), (x+q*.7, y-c*.7, .06)]), [(0, 1, 2), (0, 2, 3)], hexc('#64142a')*R.uniform(.6, 1.2), 'root', np.array([0, .03, 0, .03]))
    return m
DINGE = {'fenster0': lambda: fenster(0, 1), 'fenster1': lambda: fenster(1, 2), 'fenster2': lambda: fenster(2, 3), 'saeule0': lambda: saeule(1), 'saeule1': lambda: saeule(2, bruch=True), 'thron': thron, 'leuchter': leuchter, 'kandelaber': kandelaber, 'wandspiegel0': lambda: wandspiegel(1), 'wandspiegel1': lambda: wandspiegel(4, .48, .74, 2.4),
         'splitter0': lambda: splitter(1), 'splitter1': lambda: splitter(2, 5, .75), 'splitter2': lambda: splitter(5, 9, 1.25), 'rosen0': lambda: rosen(1), 'rosen1': lambda: rosen(2, .8), 'rosen2': lambda: rosen(3, 1.25), 'balustrade0': lambda: balustrade(1), 'balustrade1': lambda: balustrade(5), 'vorhang0': lambda: vorhang(1), 'vorhang1': lambda: vorhang(3), 'stuhl': stuhl, 'feuerstelle': SACHEN['feuerstelle'], **{f'kraehe{k}': SACHEN[f'kraehe{k}'] for k in range(6)}}
