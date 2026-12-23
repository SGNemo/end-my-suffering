"""Kulissen und Boden der Kerzenhoehle: Tropfsteinsaeulen unter Wachs, Felsterrassen, tausend Lebenslichter. Nach dem Bild der Person (intro-tod/vorlagen/hoehle.jpg).
Wo eine Flamme sitzt, steht in FLAMMEN; hoehlenbau.py schreibt daraus src/game/flammen.json, das Flackern zeichnet world.ts."""
from umgebung import *
FE, FD, WX = '#5a4c48', '#3a3236', '#cfc3ab'
FARBEN = ('#ffb04a', '#a46cff', '#4f8cff', '#ff4a4a', '#4fd86a'); FLAMMEN = {}
def kerze(m, x, y, z, h, r, f=0):
    """Eine Lebenskerze, schon angebrannt. Merkt sich ihre Flamme in m.fl."""
    R = m.rng; k = R.normal(0, r*.25); s = 14 if r > .05 else 8; m.lathe([(r*1.7, 0), (r*1.25, r*.35), (r*1.02, r*.9), (r*.96, h*.6), (r*1.05, h-r*.3), (r*.98, h), (r*.55, h-r*.35), (0, h-r*.35)], hexc(WX)*R.uniform(.82, 1.08), 'root', (x, y, z), (R.normal(0, 1.5), R.normal(0, 1.5), 0), seg=s, wob=.07)
    if r > .05:
        for _ in range(R.integers(2, 5)): a, l = R.uniform(3.0, 6.4), h*R.uniform(.25, .8); q = V(x+r*1.0*math.cos(a), y+r*1.0*math.sin(a), z+h-r*.1); m.tube([q, q+V(0, -.01, -l*.6), q+V(0, -.012, -l)], [r*.22, r*.16, r*.24], WX, 'root', seg=6, n=8)
    F = r*3.1+.035; m.lathe([(0, 0), (F*.17, F*.12), (F*.22, F*.32), (F*.13, F*.66), (0, F)], FARBEN[f], 'root', (x+k*.3, y, z+h-r*.1), m=2, seg=8); m.fl.append((x+k*.3, y, z+h+F*.38, F, f))
def farbe(R): return int(R.choice(5, p=(.62, .12, .10, .09, .07)))
def M1(seed): m = M0(seed); m.fl = []; return m
def fels(m, c, g, q=1., rau=.055): m.quader(c, g, hexc(FE)*m.rng.uniform(.72, 1.05)*q, 'root', (m.rng.uniform(-5, 5), m.rng.uniform(-5, 5), m.rng.uniform(-14, 14)), p=4.2, rau=rau, seg=26)
def zapfen(m, x, y, z, L, r, auf=False, col=FE):
    """Tropfstein, haengt oder steht."""
    s = 1 if auf else -1; o = m.rng.uniform(0, 6); m.lathe([(0, 0), (r*1.25, .0), (r, s*L*.10), (r*.80, s*L*.28), (r*.62, s*L*.33), (r*.55, s*L*.55), (r*.32, s*L*.60), (r*.22, s*L*.82), (0, s*L)][::s], hexc(col)*m.rng.uniform(.75, 1.05), 'root', (x, y, z), seg=20, wob=.16, rf=lambda a, h: 1+.10*np.sin(a*6+o)+.06*np.sin(a*11+h*4))
def wachs(m, P, L, r=.06):
    """Erstarrtes Wachs, ueber die Kante gelaufen."""
    R = m.rng; P = np.array(P, float); n = len(P)*3; t = np.sort(R.uniform(0, len(P)-1.001, n))
    for q in t:
        k = int(q); p = P[k]+(P[k+1]-P[k])*(q-k)+V(0, R.normal(0, .03), R.normal(0, .02)); l = L*R.uniform(.12, 1.1)*(.35+.65*abs(math.sin(q*2.3+n))); m.ball(p+V(0, .05, .02), (r*R.uniform(1.8, 3.4), r*2.2, r*.8), hexc(WX)*R.uniform(.7, .95), 'root', seg=10); m.tube([p, p+V(0, -.05, -l*.55), p+V(0, -.03, -l)], [r*1.3, r*.8, r*.9], hexc(WX)*R.uniform(.8, 1), 'root', seg=7, n=9)
def saeule(seed, h=8.2, r=.95):
    """Zusammengewachsener Tropfstein in Wuelsten, Wachs in Faeden, auf den Absaetzen Kerzen."""
    m = M1(seed); R = m.rng; z = np.array([0, .05, .12, .17, .19, .30, .36, .38, .50, .60, .63, .78, .9, 1.02])*h; rr = np.array([1.5, 1.35, 1.25, 1.22, .98, .92, 1.0, .80, .70, .78, .72, .86, 1.15, 1.6])*r; o = R.uniform(0, 6, 2); K = lambda a, q: 1+.07*np.sin(a*7+o[0])+.05*np.sin(a*13+o[1]+q)
    m.lathe(np.c_[np.interp(np.linspace(0, 1, 50), np.linspace(0, 1, 14), rr), np.interp(np.linspace(0, 1, 50), np.linspace(0, 1, 14), z)], hexc(FE)*.92, 'root', seg=60, wob=.05, rf=K)
    for q, e, n in ((.19, 1.24, 17), (.38, 1.0, 14), (.63, .78, 11)):
        for a in np.linspace(3.0, 6.5, n): c = V(e*r*math.cos(a), e*r*math.sin(a), q*h); l = R.uniform(.3, 1.15); m.tube([c, c+V(0, -.05, -l*.5), c+V(0, -.03, -l)], [.085, .055, .06], hexc(WX)*R.uniform(.55, .9), 'root', seg=7, n=9)
    for q, e, n in ((.185, 1.1, 6), (.375, .88, 4)): [kerze(m, e*r*math.cos(a), e*r*math.sin(a), q*h, R.uniform(.22, .5), R.uniform(.045, .07), farbe(R)) for a in np.linspace(3.4, 6.0, n)+R.normal(0, .1, n)]
    return m
def sims(seed, w=1.7, h=1.1, n=11):
    """Felsabsatz voller Kerzen, das Wachs laeuft vorn herunter."""
    m = M1(seed); R = m.rng
    for i in range(5): x = -w+2*w*(i+.5)/5; fels(m, (x, .15+R.normal(0, .06), h*.46), (w*.27, .52, h*.50), .9)
    for i in range(6): x = -w*1.05+2.1*w*(i+.5)/6; fels(m, (x, .02, h*.93), (w*.24, .72, .16), 1.12, .04)
    wachs(m, [(x, -.66+.05*math.sin(x*4), h*1.03) for x in np.linspace(-w*.8, w*.8, 5)], h*.62)
    for x in np.sort(R.uniform(-w*.92, w*.92, n)): s = R.uniform(.7, 1.3); kerze(m, x, R.uniform(-.45, .45), h*1.06, .42*s*R.uniform(.5, 1.5), .068*s, farbe(R))
    return m
def terrasse(seed):
    """Ferne Terrassen: Reihe um Reihe winziger Lichter bis in die Dunkelheit."""
    m = M1(seed); R = m.rng
    for k, (z, y, b, n) in enumerate(((.55, 0, 5.4, 34), (1.35, .8, 5.0, 36), (2.0, 1.6, 4.5, 34), (2.5, 2.4, 3.8, 28))):
        f = lambda x: z+.16*math.sin(x*.8+k*1.7+seed)+.06*x*x*.12
        for i in range(int(b*2/.62)): x = -b+.62*(i+.5); fels(m, (x, y+.2, f(x)*.5), (.40, .36, f(x)*.52), .62-.09*k)
        for x in np.linspace(-b*.96, b*.96, n)+R.normal(0, .07, n): kerze(m, x, y-R.uniform(.0, .12), f(x)+.02, R.uniform(.12, .26), .030-.003*k, farbe(R))
    return m
def gewoelbe(seed):
    """Ferner Felsbogen, dahinter nichts."""
    m = M1(seed); R = m.rng
    for s in (-1, 1):
        for i in range(9): fels(m, (s*(3.4-.05*i*i+.10*i+R.normal(0, .1)), 0, .5+.86*i), (.95-.03*i, .6, .60), .55)
    for i in range(11): a = math.pi*i/10; fels(m, (2.7*math.cos(a), 0, 6.2+1.5*math.sin(a)), (.95, .6, .85), .5)
    for i in range(9): x = -2.4+.6*i; zapfen(m, x, -.3, 7.2+.6*math.sin(i*.8), R.uniform(.7, 2.1), R.uniform(.14, .26), col=FD)
    return m
def decke(seed, n=6):
    """Tropfsteine, die von oben ins Bild haengen."""
    m = M1(seed); R = m.rng
    for i in range(n): x = -1.5+3.*i/(n-1)+R.normal(0, .12); zapfen(m, x, R.normal(0, .15), 8.6, R.uniform(1.2, 3.6)*(1.3 if i == seed % n else .8), R.uniform(.22, .42))
    [fels(m, (-1.4+.9*i, .1, 8.8), (.7, .5, .45), .8) for i in range(4)]; return m
def stalagmit(seed, h=2.1):
    m = M1(seed); R = m.rng; zapfen(m, 0, 0, 0, h, .52, True); zapfen(m, .55, -.1, 0, h*.42, .28, True); zapfen(m, -.5, .1, 0, h*.55, .30, True); [kerze(m, x, -.42, .0, R.uniform(.15, .32), .055, farbe(R)) for x in (-.75, -.28, .3, .85)]; return m
def kerzen(seed, n=6, s=1.):
    """Gruppe auf dem Boden, unten zu einem Fladen verlaufen."""
    m = M1(seed); R = m.rng; w = np.linspace(0, 6.283, 40, endpoint=False); ph = R.uniform(0, 6, 2); r = 1+.16*np.sin(3*w+ph[0])+.10*np.sin(5*w+ph[1]); P = np.vstack([[0, 0, .05], np.stack([.62*s*r*np.cos(w), .36*s*r*np.sin(w), 0*w+.02], 1)]); m.add(P, [(0, 1+k, 1+(k+1) % 40) for k in range(40)], hexc(WX)*.75, 'root', np.r_[0, np.ones(40)*.2])
    P = []; [P.append(p) for p in R.uniform(-1, 1, (80, 2)) if p@p < 1 and all(np.hypot(*(p-q)) > .52 for q in P)]
    for x, y in P[:n]: t = R.uniform(.6, 1.5)*s; kerze(m, x*.52*s, y*.30*s, .03, .34*t, .085*s*R.uniform(.75, 1.15), farbe(R))
    return m
def brocken(seed): m = M1(seed); R = m.rng; [fels(m, (R.normal(0, .3), R.normal(0, .12), .14), (R.uniform(.2, .42), R.uniform(.2, .3), R.uniform(.16, .30))) for _ in range(4)]; return m
def boden_hoehle(seed):
    """Fels in grossen, gesprungenen Platten, dazwischen Wachsfladen und dunkle Spalten."""
    m = M0(seed); R = m.rng; m.quader((0, -2, -.30), (17.5, 14.5, .10), '#0c0a0e', 'root', rau=0, p=20)
    P = np.stack(np.meshgrid(np.arange(-17, 18, 1.55), np.arange(-15, 12, 1.25)), -1).reshape(-1, 2)+R.normal(0, .34, (len(np.arange(-17, 18, 1.55))*len(np.arange(-15, 12, 1.25)), 2))
    from scipy.spatial import Voronoi; vo = Voronoi(P)
    for i, reg in enumerate(vo.point_region):
        g = vo.regions[reg]
        if -1 in g or not g: continue
        q = vo.vertices[g]; c = q.mean(0)
        if abs(c[0]) > 16.5 or c[1] < -14.5 or c[1] > 11: continue
        n = 40; T = np.linspace(0, len(q), n, endpoint=False); k = T.astype(int); u = (T-k)[:, None]; E_ = q[k]*(1-u)+q[(k+1) % len(q)]*u; E_ = E_+R.normal(0, .015, E_.shape); z = R.normal(0, .035); nei = R.normal(0, .02, 2); rows = []
        for s_, dz in ((.965, -.16), (.945, -.02), (.88, .0), (.6, .012), (.3, .0)): p = c+(E_-c)*s_; rows.append(np.c_[p, z+dz+(p-c)@nei+.012*np.sin(p[:, 0]*5+p[:, 1]*3)])
        v = np.vstack(rows+[np.array([[*c, z]])]); f = []
        for r_ in range(4): j = np.arange(n); b = (j+1) % n; f += [np.stack([r_*n+j, r_*n+b, (r_+1)*n+b], 1), np.stack([r_*n+j, (r_+1)*n+b, (r_+1)*n+j], 1)]
        j = np.arange(n); f.append(np.stack([4*n+j, 4*n+(j+1) % n, 0*j+5*n], 1)); m.add(v, np.concatenate(f), hexc(('#4a4144', '#453c3a', '#50474a')[R.integers(3)])*R.uniform(.72, 1.08), 'root', (v[:, 0]*.5+v[:, 1]*.35))
        if R.random() < .35: a = R.uniform(0, 6.28); t = [V(*c, z+.02)-V(math.cos(a), math.sin(a), 0)*.45]; [t.append(t[-1]+V(math.cos(a+b), math.sin(a+b), 0)*.22) for b in R.normal(0, .7, 4)]; m.tube(t, .014, '#0a080c', 'root', seg=4, n=14)
    for _ in range(46):
        cx, cy = R.uniform(-15, 15), R.uniform(-12, 10)
        if abs(cy+.4) < 2.0 and R.random() < .8: continue
        s = R.uniform(.18, .62); w = np.linspace(0, 6.283, 36, endpoint=False); ph = R.uniform(0, 6, 3); r = s*(1+.20*np.sin(3*w+ph[0])+.12*np.sin(5*w+ph[1])+.08*np.sin(8*w+ph[2])); c = hexc(WX)*R.uniform(.42, .66); v = np.vstack([[cx, cy, .09]]+[np.stack([cx+r*q*np.cos(w), cy+r*q*np.sin(w)*.8, 0*w+h_], 1) for q, h_ in ((.75, .085), (1, .03))]); j = np.arange(36); b = (j+1) % 36
        m.add(v, np.concatenate([np.stack([0*j, 1+j, 1+b], 1), np.stack([1+j, 37+j, 37+b], 1), np.stack([1+j, 37+b, 1+b], 1)]), c, 'root', np.r_[0, np.ones(36)*.1, np.ones(36)*.2])
    return m
DINGE = {'saeule0': lambda: saeule(1), 'saeule1': lambda: saeule(5, 8.0, .72), 'sims0': lambda: sims(1), 'sims1': lambda: sims(3, 1.3, 1.75, 8), 'sims2': lambda: sims(8, 2.1, .7, 14), 'terrasse0': lambda: terrasse(1), 'terrasse1': lambda: terrasse(4), 'gewoelbe': lambda: gewoelbe(2), 'decke0': lambda: decke(1), 'decke1': lambda: decke(3, 5), 'stalagmit0': lambda: stalagmit(1), 'stalagmit1': lambda: stalagmit(6, 1.4),
         'kerzen0': lambda: kerzen(1), 'kerzen1': lambda: kerzen(2, 4), 'kerzen2': lambda: kerzen(5, 7, 1.25), 'kerzen3': lambda: kerzen(9, 3, .9), 'brocken0': lambda: brocken(1), 'brocken1': lambda: brocken(4), 'feuerstelle': SACHEN['feuerstelle'], 'karren': SACHEN['karren']}
