"""Dritte Etappe, das schlafende Schloss: Kuechenjunge, Wachhund, Koch. Alle schlafen seit hundert Jahren, Dornen sind durch sie hindurchgewachsen.
Die Augen sind zu, nur unter den Lidern glimmt der Abend. Gleicher Baukasten wie figuren.py."""
from kit import *
from figuren import keys, S
GL, RA, DO, KN = '#ff7a24', '#4a4522', '#c09250', '#6e2018'

def dornen(m, P, r=.030, bones=None, seed=1, knospen=(), bone='root', dichte=1.):
    """Ranke durch die Punkte P mit Dornen rundum. bones: je Punkt ein Knochen, knospen: Stellen 0..1 mit geschlossener Knospe."""
    R = np.random.default_rng(seed); P = [V(*p) for p in P]; n = len(P); L = sum(np.linalg.norm(b-a) for a, b in zip(P, P[1:])); rad = [r*(1-.55*i/(n-1)) for i in range(n)]; rad[-1] = r*.12
    m.tube(P, rad, RA, bone, seg=7, n=max(20, int(L*26)), bones=bones, wob=.25)
    def ort(t): x = min(t*(n-1), n-1.001); i = int(x); u = x-i; a, b, c, d = P[max(0, i-1)], P[i], P[i+1], P[min(n-1, i+2)]; f = lambda u: .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3); q = f(u); T = f(min(1, u+.05))-f(max(0, u-.05)); return q, T/(np.linalg.norm(T)+1e-9), (bones[i if u < .5 else i+1] if bones else bone), rad[i]
    for k in range(int(L*7*dichte)):
        t = (k+.5+R.uniform(-.3, .3))/max(1, int(L*7*dichte)); q, T, b, ra = ort(t); a = R.normal(size=3); a -= T*(a@T); a /= np.linalg.norm(a); l = (.055+ra*1.6)*R.uniform(.8, 1.35); m.tube([q+a*ra*.6, q+a*(ra+l*.5)+T*l*.05, q+a*(ra+l)+T*l*.35], [ra*.62, ra*.34, .002], DO, b, seg=5, n=5)
    for t in knospen:
        q, T, b, ra = ort(t); a = V(.25, -.8, .75); a /= np.linalg.norm(a); knospe(m, q+a*.05, a, b, .075)
def knospe(m, c, d, bone, r=.08):
    """Geschlossene Rosenknospe, zeigt in Richtung d."""
    d = V(*d)/np.linalg.norm(d); rx = math.degrees(math.atan2(math.hypot(d[0], d[1]), d[2])); rz = math.degrees(math.atan2(d[1], d[0])); ro = (0, rx, 0)
    A = rotm(0, 0, rz)@rotm(*ro); i0 = len(m.parts); m.lathe([(.25*r, 0), (.95*r, .55*r), (1.0*r, 1.0*r), (.62*r, 1.9*r), (.10*r, 2.5*r), (0, 2.5*r)], KN, bone, seg=18, rf=lambda a, z: 1-.13*np.abs(np.sin(a*1.5+z/r*1.1))**3)
    for k in range(4): w = k*1.57; m.tube([(0, 0, 0), (1.0*r*math.cos(w), 1.0*r*math.sin(w), .65*r), (1.35*r*math.cos(w), 1.35*r*math.sin(w), 1.5*r)], [.32*r, .30*r, .01], '#4d5222', bone, seg=5, n=6)
    for p in m.parts[i0:]: p['v'] = (p['v']@A.T+c).astype(p['v'].dtype); p['n0'] = p['n0']@A.T if p['n0'] is not None else None
def lid(m, c, w, bone, s=1, r=.013):
    """Zugefallenes Auge: Wimpernbogen, darunter ein schmaler Strich Glut."""
    c = V(*c); f = lambda t, dz=0, dx=0: c+V(-.05*abs(t)**2*w/.05*.6+dx, t*w, -.018*(1-t*t)+dz); m.tube([f(t) for t in (-1, -.5, 0, .5, 1)], [r*.6, r, r*1.15, r, r*.6], '#17100e', bone, seg=6); m.tube([f(t, -.014, .004) for t in (-.8, 0, .8)], [r*.3, r*.62, r*.3], GL, bone, seg=5, m=2)
def hand(m, c, d, up, bone, haut, g=1., offen=True):
    """Hand mit Fingern in Richtung d, Handruecken nach up. offen: gespreizt, sonst zur Faust gekruemmt."""
    c, d, up = V(*c), V(*d), V(*up); d = d/np.linalg.norm(d); q = np.cross(d, up); q /= np.linalg.norm(q); up = np.cross(q, d); P = [C(c, c+d*.085*g, .052*g, .066*g, bone, haut), C(c+q*.03*g+d*.05*g, c-q*.03*g+d*.05*g, .05*g, .05*g, bone, haut)]
    for i, (o, l) in enumerate(((-.055, .115), (-.018, .14), (.02, .132), (.055, .10))):
        a = c+d*.10*g+q*o*g; sp = q*o*(.45 if offen else .2)*g; k = a+d*l*.55*g+sp*.5+up*(.0 if offen else -.03)*g; e = a+(d*l*g+sp if offen else d*l*.55*g-up*.10*g); P += [C(a, k, .026*g, .023*g, bone, haut), C(k, e, .023*g, .017*g, bone, haut)]
    a = c+d*.02*g-q*.05*g; P += [C(a, a-q*.07*g+d*.07*g-up*.01*g, .03*g, .024*g, bone, haut), C(a-q*.07*g+d*.07*g-up*.01*g, a-q*.085*g+d*.13*g-up*.02*g, .024*g, .017*g, bone, haut)]; m.blob(P, k=.022, res=.0105)

# ---------------------------------------------------------------- Kuechenjunge
def kuechenjunge():
    """Hagerer Bursche, im Stehen eingeschlafen, die schwere Kupferpfanne schleift am Boden."""
    m = Model(); B = m.bone; B('root', None, 0, 0, 0); B('hips', 'root', -.02, 0, .92); B('chest', 'hips', .02, 0, 1.16); B('head', 'chest', .20, 0, 1.64); B('haar', 'head', .30, 0, 1.78); B('saum', 'hips', .16, 0, .90)
    for s, n in ((1, 'L'), (-1, 'R')): B('bein'+n, 'hips', 0, s*.12, .88); B('knie'+n, 'bein'+n, .06, s*.13, .48); B('arm'+n, 'chest', .10, s*.23, 1.50); B('fore'+n, 'arm'+n, .13, s*.30, 1.16)
    B('pfanne', 'foreR', .28, -.33, .84)
    ha, he, ho, sc, ha2, cu = '#96847b', '#57534c', '#34333a', '#857c6b', '#4c3a2c', '#b8683a'
    # Magerer Oberkoerper, krumm nach vorn, zu weites Leinenhemd
    m.blob([C((-.02, 0, .94), (.0, 0, 1.12), .165, .15, 'hips', ho), C((.0, 0, 1.12), (.05, 0, 1.36), .155, .185, 'chest', he), C((.08, .15, 1.48), (.08, -.15, 1.48), .11, .11, 'chest', he), C((.08, 0, 1.44), (.03, 0, 1.52), .14, .12, 'chest', he)], k=.08, res=.018)
    m.cloth(lambda u, v: (lambda a, r: (.02+r*np.cos(a)*(.95), r*np.sin(a)*1.05, 1.24-.42*v))(2*np.pi*u, .18+.075*v+.016*np.sin(2*np.pi*u*8)*v), he, lambda u, v: {'chest': np.clip(1-v*1.5, 0, 1), 'hips': np.clip(v*1.5, 0, 1)}, nu=110, nv=18, hem=lambda u: .86+.12*np.sin(u*31)*np.sin(u*13))
    m.cloth(lambda u, v: (.215+.02*np.cos((u-.5)*3)*0-.22*np.abs(u-.5)**2*1.6+.05*v+.012*np.sin(u*24)*v, (u-.5)*(.34+.12*v), 1.36-.82*v), sc, lambda u, v: {'chest': np.clip(1-v*2, 0, 1), 'saum': np.clip(v*2, 0, 1)}, nu=70, nv=34, hem=lambda u: .88+.07*np.sin(u*17)+.05*np.sin(u*41), cols=lambda u, v: np.where((np.sin(u*9+v*13)*np.sin(u*17-v*7) > .62)[..., None], hexc('#6d5a46'), hexc(sc)))
    m.tube([(.03+.205*math.cos(a), .215*math.sin(a), 1.10) for a in np.linspace(0, 6.283, 15)], .017, '#7c7263', 'hips', n=50); [m.tube([(.10, s*.12, 1.55), (.19, s*.12, 1.44), (.21, s*.14, 1.34)], .018, '#7c7263', 'chest', seg=6) for s in (1, -1)]
    # Kopf haengt, Haar faellt vors Gesicht
    m.blob([C((.10, 0, 1.52), (.21, 0, 1.62), .068, .062, 'chest', ha), E((.30, 0, 1.74), (.135, .125, .150), 'head', ha), C((.37, 0, 1.67), (.415, 0, 1.605), .070, .040, 'head', ha), C((.425, 0, 1.735), (.458, 0, 1.675), .017, .021, 'head', '#a58d84'), E((.28, .125, 1.71), (.025, .02, .042), 'head', ha), E((.28, -.125, 1.71), (.025, .02, .042), 'head', ha), E((.405, .055, 1.70), (.02, .032, .035), 'head', ha, cut=1), E((.405, -.055, 1.70), (.02, .032, .035), 'head', ha, cut=1)], k=.03, res=.0115)
    [lid(m, (.420, s*.055, 1.722), .034, 'head') for s in (1, -1)]; m.tube([(.440, -.032, 1.628), (.452, 0, 1.624), (.440, .032, 1.628)], [.004, .008, .004], '#3a2220', 'head', seg=5)
    m.blob([E((.275, 0, 1.775), (.150, .142, .150), 'head', ha2), E((.36, 0, 1.70), (.13, .11, .115), 'head', ha2, cut=1)], k=.03, res=.013)
    R = m.rng
    for i in range(64):  # glatte Straehnen vom Wirbel, vorn fallen sie ueber die Lider
        a = (i+.5)/64*2*math.pi-math.pi+R.normal(0, .05); v_ = abs(a) < 1.15; lang = R.uniform(.20, .30) if v_ else R.uniform(.15, .22); n = V(math.cos(a), math.sin(a)*.95, 0); o = V(.265, 0, 1.915); p1 = V(.275, 0, 1.775)+n*.138+V(0, 0, .075); p2 = V(.275, 0, 1.775)+n*.162+V(0, 0, -.02)
        m.tube([o+n*.02, p1, p2, p2+V(.035 if v_ else -.012, R.normal(0, .012), -lang*.5), p2+V(.045 if v_ else -.02, R.normal(0, .022), -lang)], [.020, .026, .024, .016, .002], hexc(ha2)*R.uniform(.75, 1.2), 'haar' if v_ else 'head', seg=5, n=12, bones=None)
    # Beine: zu kurze Hose, blosse Fuesse in Holzschuhen
    for s, n in ((1, 'L'), (-1, 'R')): f = .03*s; m.blob([C((0, s*.11, .90), (.07, s*.135, .50), .105, .080, 'bein'+n, ho), C((.07, s*.135, .50), (.0+f, s*.14, .24), .078, .070, 'knie'+n, ho)], k=.05, res=.017); m.blob([C((.0+f, s*.14, .26), (-.02+f, s*.14, .08), .036, .036, 'knie'+n, ha)], res=.014); m.blob([C((-.03+f, s*.14, .06), (.15+f, s*.16, .055), .066, .062, 'knie'+n, '#6b4c34'), C((.15+f, s*.16, .055), (.23+f, s*.165, .10), .055, .012, 'knie'+n, '#6b4c34')], k=.03, res=.014)
    # Arme haengen, die rechte Hand haelt die Pfanne noch immer
    for s, n, h in ((1, 'L', (.24, .33, .88)), (-1, 'R', (.27, -.33, .86))):
        e = (.13, s*.30, 1.17); m.blob([C((.09, s*.20, 1.49), e, .082, .070, 'arm'+n, he), C(e, V(*e)*.55+V(*h)*.45, .070, .080, 'fore'+n, he)], k=.04, res=.017); m.blob([C(V(*e)*.6+V(*h)*.4, h, .036, .030, 'fore'+n, ha)], res=.013); hand(m, h, (.10, -.05*s, -1), (.3*s, s, 0), 'fore'+n, ha, .82, s > 0)
    g = V(.28, -.33, .80); T = V(.32, -.06, -.60); T /= np.linalg.norm(T); m.tube([g-T*.10, g+T*.12, g+T*.50], [.020, .022, .026], '#2b2622', 'pfanne', m=1, seg=8); c = g+T*.76; m.lathe([(0, .0), (.235, .0), (.275, .075), (.262, .078), (.222, .018), (0, .016)], cu, 'pfanne', c-V(-.02, .05, .02), (62, 0, 0), seg=44, m=1, wob=.03); m.lathe([(.272, .07), (.284, .078), (.272, .086)], '#7a4528', 'pfanne', c-V(-.02, .05, .02), (62, 0, 0), seg=44, m=1)
    # Dornen: vom Boden ums Bein, um den Leib, ueber die Schulter ins Haar
    dornen(m, [(-.34, -.30, .02), (-.05, -.30, .16), (.13, -.13, .34), (-.02, -.0, .50), (-.13, -.16, .64), (.05, -.27, .80), (.25, -.10, .96), (.20, .15, 1.08), (-.10, .20, 1.16), (-.21, -.02, 1.27), (-.10, -.24, 1.38), (.13, -.27, 1.50), (.10, -.16, 1.64), (.14, -.14, 1.82), (.34, -.08, 1.93), (.52, -.12, 1.94)], .034, ['root', 'root', 'kneR' if 0 else 'knieR', 'knieR', 'beinR', 'hips', 'hips', 'hips', 'chest', 'chest', 'chest', 'chest', 'chest', 'head', 'head', 'head'], 3, (.72,))
    dornen(m, [(.45, .42, .02), (.24, .28, .10), (.02, .24, .20), (-.08, .10, .32), (.12, .02, .42), (.18, .20, .54), (.02, .28, .68)], .026, ['root', 'root', 'knieL', 'knieL', 'knieL', 'beinL', 'beinL'], 5)
    return m
def kuechenjunge_b():
    r = lambda t: {'chest': (0, 3+3*S(t), 2*S(t, .1), 0, 0, .010*S(t)), 'hips': (1.5*S(t, .1), 0, 0), 'head': (4*S(t, .1), 6+7*S(t, -.05), 3*S(t)), 'haar': (0, 5*S(t, -.12), 0), 'saum': (0, 3*S(t, .1), 0), 'armL': (0, 4*S(t, .05), 0), 'foreL': (0, 5*S(t), 0), 'pfanne': (0, 1.5*S(t), 0)}
    # Er schlaegt im Schlaf zu: Die Pfanne kommt in einem Bogen, der Kopf baumelt hinterher
    aus = {'root': (0, 0, 0, -.12), 'hips': (0, -6, -22), 'chest': (0, -12, -34), 'head': (0, 20, 26), 'armR': (0, 62, -30), 'foreR': (0, 14, 0), 'pfanne': (0, 40, 0), 'armL': (0, -34, 0), 'foreL': (0, -26, 0), 'beinL': (0, -18, 0), 'knieL': (0, 16, 0), 'haar': (0, 14, 0)}
    zu = {'root': (0, 5, 0, .30), 'hips': (0, 8, 18), 'chest': (0, 16, 34), 'head': (10, 14, -20), 'armR': (0, -96, 24), 'foreR': (0, -14, 0), 'pfanne': (0, -34, 0), 'armL': (0, 36, 0), 'beinL': (0, -30, 0), 'knieL': (0, 14, 0), 'beinR': (0, 26, 0), 'knieR': (0, 16, 0), 'saum': (0, 12, 0), 'haar': (0, -36, 0)}
    an = lambda t: keys([(0, r(0)), (.42, aus), (.58, zu), (.74, zu), (1, r(0))], t); w = {'root': (0, -7, 0, -.10), 'hips': (0, -6, 0), 'chest': (0, -20, -14), 'head': (12, -26, 16), 'haar': (0, -34, 0), 'armL': (0, -38, 0), 'foreL': (0, -20, 0), 'armR': (0, 22, 0), 'saum': (0, -14, 0), 'beinR': (0, 14, 0)}
    return r, an, lambda t: keys([(0, w), (1, r(0))], t), lambda t: keys([(0, w), (.45, {'root': (0, 0, 0, .02, 0, -.30), 'hips': (0, 10, 0), 'beinL': (0, -72, 0), 'knieL': (0, 96, 0), 'beinR': (0, -60, 0), 'knieR': (0, 100, 0), 'chest': (0, 14, 0), 'head': (0, 24, 0), 'haar': (0, 10, 0), 'armR': (0, -8, 0), 'armL': (0, 10, 0)}), (1, {'root': (0, 74, 0, .10, 0, .10), 'hips': (0, 4, 0), 'beinL': (0, -26, 0), 'knieL': (0, 44, 0), 'beinR': (0, -10, 0), 'knieR': (0, 30, 0), 'chest': (0, 6, 0), 'head': (0, -14, 24), 'armR': (0, -60, 0), 'foreR': (0, -20, 0), 'pfanne': (0, 20, 0), 'armL': (0, 40, 0)})], t)

# ---------------------------------------------------------------- Wachhund
def wachhund():
    """Grosse, hagere Dogge. Steht noch, der Kopf haengt an der gespannten Kette, aus dem Ruecken wachsen Ranken."""
    m = Model(); B = m.bone; B('root', None, 0, 0, 0); B('hips', 'root', -.60, 0, .98); B('chest', 'root', .30, 0, 1.06); B('neck', 'chest', .52, 0, 1.16); B('head', 'neck', .88, 0, 1.06); B('jaw', 'head', .96, 0, .98); B('kette', 'neck', .70, 0, .90); B('ruecken', 'chest', -.05, 0, 1.30)
    for s, n in ((1, 'L'), (-1, 'R')): B('ear'+n, 'head', .86, s*.14, 1.18); B('hb'+n, 'hips', -.62, s*.18, .92); B('kb'+n, 'hb'+n, -.50, s*.2, .56); B('fb'+n, 'kb'+n, -.76, s*.2, .30); B('hv'+n, 'chest', .38, s*.18, .86); B('kv'+n, 'hv'+n, .36, s*.19, .46)
    for i, p in enumerate(((-.80, 0, 1.06), (-.98, 0, .90), (-1.08, 0, .68))): B(f't{i}', f't{i-1}' if i else 'hips', *p)
    g, l, d = '#4c4641', '#6d6459', '#2c2826'
    P = [C((-.60, 0, .98), (-.22, 0, 1.02), .200, .150, 'hips', g), C((-.22, 0, 1.03), (.28, 0, 1.02), .155, .270, 'chest', g), E((.36, 0, .92), (.24, .20, .27), 'chest', g), C((-.62, 0, 1.12), (.26, 0, 1.24), .075, .085, 'chest', d), C((.34, 0, 1.14), (.78, 0, 1.12), .205, .135, 'neck', g), E((.60, 0, .96), (.13, .075, .11), 'neck', g),
         E((.90, 0, 1.08), (.170, .165, .145), 'head', g), C((.98, 0, 1.03), (1.24, 0, .865), .115, .095, 'head', l), E((1.10, .075, .90), (.12, .045, .095), 'head', l), E((1.10, -.075, .90), (.12, .045, .095), 'head', l), C((.98, 0, .92), (1.17, 0, .80), .062, .040, 'jaw', l)]
    P += [E((-.42+.115*i, s*(.155+.02*i), .97), (.026, .035, .13), 'chest', g, rot=(0, 14, 0)) for i in range(5) for s in (1, -1)]
    for s, n in ((1, 'L'), (-1, 'R')): P += [E((-.60, s*.16, .84), (.20, .11, .26), 'hb'+n, g), C((-.52, s*.19, .62), (-.76, s*.2, .32), .095, .052, 'kb'+n, g), C((-.76, s*.2, .32), (-.70, s*.2, .07), .050, .046, 'fb'+n, g), C((-.70, s*.2, .055), (-.57, s*.2, .05), .056, .052, 'fb'+n, l), E((.36, s*.16, .88), (.13, .09, .20), 'hv'+n, g), C((.38, s*.18, .76), (.35, s*.19, .46), .088, .060, 'hv'+n, g), C((.35, s*.19, .46), (.38, s*.19, .07), .058, .046, 'kv'+n, g), C((.38, s*.19, .055), (.52, s*.19, .05), .058, .054, 'kv'+n, l), C((.86, s*.13, 1.18), (.82, s*.215, 1.02), .050, .040, 'ear'+n, d), C((.82, s*.215, 1.02), (.88, s*.225, .92), .040, .010, 'ear'+n, d)]
    for i, (a, b, r1, r2) in enumerate((((-.78, 0, 1.08), (-.96, 0, .92), .058, .045), ((-.96, 0, .92), (-1.07, 0, .70), .045, .032), ((-1.07, 0, .70), (-1.06, 0, .46), .032, .010))): P.append(C(a, b, r1, r2, f't{i}', g))
    m.blob(P, k=.065, res=.0175, noise=(.003, 26)); m.ball((1.300, 0, .905), (.040, .055, .042), '#141010', 'head', m=4)
    for s in (1, -1): lid(m, (1.030, s*.098, 1.085), .040, 'head', r=.015); m.tube([(.99, s*.05, 1.17), (1.05, s*.10, 1.145), (1.03, s*.145, 1.09)], [.012, .024, .010], g, 'head', seg=6); [m.lathe([(.013, 0), (.0, -.052)], '#d8ccb0', 'head', (x, s*.066, z), seg=6) for x, z in ((1.12, .83), (1.19, .81), (1.25, .80))]
    m.tube([(1.02, 0, 1.13), (1.12, 0, 1.055), (1.22, 0, .975)], [.02, .028, .02], l, 'head', seg=6)
    # Halseisen mit Kette, sie haengt bis zum Boden und ist dort festgewachsen
    m.tube([(.60+.04*math.sin(a), .205*math.cos(a), 1.11+.215*math.sin(a)) for a in np.linspace(0, 6.283, 15)], .036, '#5e5a60', 'neck', n=50, m=1); [m.lathe([(.024, 0), (0, .085)], '#8b8790', 'neck', (.60+.04*math.sin(a), .23*math.cos(a), 1.11+.24*math.sin(a)), (-math.degrees(math.pi/2-a)*-1 if 0 else (math.degrees(a)-90), 0, 0), seg=7, m=1) for a in np.linspace(-.3, 3.44, 7)]
    z = .87; x = .68; i = 0
    while z > .05: q = np.linspace(0, 6.283, 13); m.tube([(x+(.034*math.cos(a) if i % 2 else 0), (0 if i % 2 else .034*math.cos(a)), z+.052*math.sin(a)) for a in q], .013, '#77737c', 'kette', n=22, seg=6, m=1); z -= .076; x += .006; i += 1
    for k in range(7): q = np.linspace(0, 6.283, 13); m.tube([(x+.05+.075*k+.045*math.cos(a), -.05-.04*k+(.030*math.sin(a) if k % 2 else .012*math.sin(a)), .035+(.008 if k % 2 else .028)*math.sin(a)) for a in q], .013, '#77737c', 'root', n=22, seg=6, m=1)
    # Ranken: aus dem Ruecken, um Brust und Hinterbein
    dornen(m, [(-.95, .34, .02), (-.80, .30, .20), (-.62, .30, .46), (-.72, .14, .74), (-.60, -.20, .90), (-.40, -.24, 1.10), (-.20, 0, 1.24), (.0, .24, 1.12), (.12, .30, .86), (.18, .05, .66), (.14, -.24, .78), (.10, -.31, 1.02), (.24, -.17, 1.27), (.44, .06, 1.36), (.62, .20, 1.33), (.74, .16, 1.42)], .040, ['root', 'fbL', 'kbL', 'hbL', 'hips', 'hips', 'chest', 'chest', 'chest', 'chest', 'chest', 'chest', 'chest', 'neck', 'neck', 'neck'], 3, ())
    for j, (x, y, dx, dy, h) in enumerate(((-.42, .02, -.20, .06, .34), (-.12, -.04, -.10, -.12, .50), (.16, .03, .06, .10, .40))): dornen(m, [(x, y, 1.14), (x+dx*.3, y+dy*.5, 1.24+h*.3), (x+dx*.6+.05, y+dy, 1.22+h*.7), (x+dx, y+dy*1.4, 1.20+h)], .032, None, 11+j, (.98,) if j != 1 else (), 'ruecken')
    dornen(m, [(.72, -.42, .02), (.54, -.32, .10), (.36, -.27, .20), (.29, -.14, .30), (.42, -.10, .40), (.46, -.25, .50), (.34, -.30, .64)], .026, ['root', 'root', 'kvR', 'kvR', 'kvR', 'hvR', 'hvR'], 6)
    return m
def wachhund_b():
    r = lambda t: {'chest': (0, 1*S(t), 0, 0, 0, .014*S(t)), 'hips': (0, -1*S(t), 0, 0, 0, .008*S(t, -.1)), 'neck': (0, 4+4*S(t), 2*S(t, .2)), 'head': (0, 4+4*S(t, -.05), 4*S(t, .1)), 'jaw': (0, 5+5*S(t), 0), 'kette': (0, 4*S(t, .1), 0), 'ruecken': (0, 1.5*S(t, .1), 0), 'hbL': (0, 14*max(0, S(t, .15))**7, 0), 'earL': (12*max(0, S(2*t, .3))**6, 0, 0), **{f't{i}': (0, 2*S(t, -.05*i), 4*S(t, -.1*i)) for i in range(3)}}
    aus = {'hips': (0, 6, 0, -.06, 0, -.16), 'chest': (0, -4, 0, -.14, 0, -.10), 'neck': (0, 8, 0), 'head': (0, -10, 0), 'jaw': (0, 12, 0), 'hbL': (0, -28, 0), 'hbR': (0, -28, 0), 'kbL': (0, 48, 0), 'kbR': (0, 48, 0), 'fbL': (0, -26, 0), 'fbR': (0, -26, 0), 'hvL': (0, 24, 0), 'kvL': (0, -36, 0), 'hvR': (0, 16, 0), 'kette': (0, -10, 0)}
    fl = {'root': (0, -10, 0, .04, 0, .10), 'hips': (0, 8, 0, -.05), 'chest': (0, -6, 0, .08), 'neck': (0, -22, 0), 'head': (0, -12, 0), 'jaw': (0, 44, 0), 'hbL': (0, 54, 0), 'hbR': (0, 46, 0), 'kbL': (0, -10, 0), 'kbR': (0, -10, 0), 'fbL': (0, 36, 0), 'fbR': (0, 36, 0), 'hvL': (0, -66, 0), 'kvL': (0, -14, 0), 'hvR': (0, -54, 0), 't0': (0, -40, 0), 't1': (0, -20, 0), 'earL': (0, 60, 0), 'earR': (0, 60, 0), 'kette': (0, 70, 0), 'ruecken': (0, -16, 0)}
    bi = {**fl, 'root': (0, 12, 0, .10, 0, .0), 'neck': (0, 4, 0), 'head': (0, 4, 10), 'jaw': (0, 2, 0), 'hvL': (0, -44, 0), 'hvR': (0, -34, 0), 'hbL': (0, 40, 0), 'hbR': (0, 28, 0), 'kette': (0, 30, 0)}
    an = lambda t: keys([(0, r(0)), (.32, aus), (.48, fl), (.62, bi), (.74, {**bi, 'head': (14, 0, -16)}), (1, r(0))], t); w = {'root': (0, -6, 0, -.08), 'chest': (0, -8, 0, -.05, 0, .02), 'neck': (0, -16, -18), 'head': (16, -12, -18), 'jaw': (0, 24, 0), 'hvR': (0, -24, 0), 'hvL': (0, 14, 0), 'earL': (0, 40, 0), 'earR': (0, 40, 0), 'kette': (0, 30, 0), 't0': (0, -30, 0)}
    return r, an, lambda t: keys([(0, w), (1, r(0))], t), lambda t: keys([(0, w), (.4, {'root': (16, -2, 0, -.06, 0, -.16), 'hvL': (0, 40, 0), 'kvL': (0, -50, 0), 'hvR': (0, 40, 0), 'kvR': (0, -50, 0), 'neck': (0, 16, 0), 'head': (0, 10, 0), 'hbL': (0, -30, 0), 'kbL': (0, 40, 0), 'hbR': (0, -30, 0), 'kbR': (0, 40, 0)}), (1, {'root': (80, 0, 0, 0, .1, .18), 'hvL': (0, -20, 0), 'hvR': (0, 10, 0), 'neck': (0, 14, 0), 'head': (0, 6, 0), 'jaw': (0, 14, 0), 'hbL': (0, 24, 0), 'hbR': (0, -8, 0)})], t)

# ---------------------------------------------------------------- Koch
def koch():
    """Schwerer, hoher Mann. Die Ohrfeige haengt seit hundert Jahren in der Luft, die Ranken halten den Arm oben."""
    m = Model(); B = m.bone; B('root', None, 0, 0, 0); B('hips', 'root', 0, 0, 1.02); B('chest', 'hips', .02, 0, 1.38); B('head', 'chest', .17, 0, 2.02); B('muetze', 'head', .12, 0, 2.38); B('muetze2', 'muetze', .0, 0, 2.70); B('saum', 'hips', .30, 0, .98)
    for s, n in ((1, 'L'), (-1, 'R')): B('bein'+n, 'hips', 0, s*.20, .84); B('arm'+n, 'chest', .02, s*.40, 1.84)
    B('foreR', 'armR', .10, -.58, 1.46); B('foreL', 'armL', -.30, .84, 2.02); B('handL', 'foreL', -.42, .94, 2.46)
    ha, wa, w2, sc, ho = '#9a857a', '#6a6460', '#4a4643', '#8d8473', '#2b292f'
    m.blob([E((.08, 0, 1.18), (.40, .42, .40), 'hips', wa), C((.04, 0, 1.36), (.04, 0, 1.74), .36, .30, 'chest', wa), C((.02, .26, 1.80), (.02, -.26, 1.80), .175, .175, 'chest', wa), C((.06, 0, 1.86), (.12, 0, 1.96), .15, .12, 'chest', ha)], k=.10, res=.022)
    # Doppelreihige Jacke, Halstuch, lange fleckige Schuerze
    [m.ball((.385-.11*abs(z-1.45)**1.4, y, z), (.018, .026, .026), '#3a332e', 'chest', seg=10) for y in (.10, -.10) for z in (1.72, 1.56, 1.42)]
    m.cloth(lambda u, v: ((.17+.13*v)*np.cos(2*np.pi*u)*.95+.08, (.16+.13*v)*np.sin(2*np.pi*u), 1.97-.10*v+.012*np.sin(u*44)*v-.05*np.cos(2*np.pi*u)*v), '#6f3a24', lambda u, v: {'chest': 1+0*u}, nu=90, nv=12)
    def sz(u, v): a = np.radians(-84+168*u); r = .44+.05*v+.022*np.sin(u*34)*v; return .07+r*np.cos(a), r*np.sin(a)*1.02, 1.30-1.06*v
    def fl(u, v): k = np.sin(u*8+1.3)*np.sin(v*9+u*5)+.6*np.sin(u*23+v*17); return np.where((k > .78)[..., None], hexc('#59301f'), np.where((v > .9)[..., None], hexc('#83796a'), hexc(sc)))
    m.cloth(sz, sc, lambda u, v: {'hips': np.clip(1.15-v*2, 0, 1), 'saum': np.clip(v*2-.15, 0, 1)}, nu=120, nv=44, hem=lambda u: .92+.05*np.sin(u*19)+.03*np.sin(u*53), cols=fl); m.tube([(.05+.445*math.cos(a), .45*math.sin(a), 1.30) for a in np.linspace(0, 6.283, 19)], .024, '#8a7f6c', 'hips', n=70)
    # Messer und Schoepfkelle am Schuerzenband
    m.tube([(.30, -.40, 1.26), (.32, -.42, 1.10)], .022, '#3a2c22', 'hips', seg=7); m.plate([(-.035, 1.10), (.035, 1.10), (.030, .82), (-.005, .74), (-.035, .84)], .014, '#9aa0a8', 'hips', (.32, -.42, 0), (0, 0, 60), m=1)
    # Kopf auf der Brust: schwere Lider, haengender Schnurrbart, Doppelkinn
    m.blob([E((.22, 0, 2.14), (.200, .185, .215), 'head', ha), E((.27, 0, 2.02), (.165, .165, .11), 'head', ha), E((.24, 0, 1.96), (.16, .17, .08), 'head', '#94806f'), C((.40, 0, 2.17), (.445, 0, 2.085), .030, .048, 'head', '#ab8a7a'), E((.36, .105, 2.085), (.07, .065, .07), 'head', ha), E((.36, -.105, 2.085), (.07, .065, .07), 'head', ha), E((.20, .185, 2.12), (.035, .03, .06), 'head', ha), E((.20, -.185, 2.12), (.035, .03, .06), 'head', ha), E((.385, .075, 2.155), (.022, .042, .030), 'head', ha, cut=1), E((.385, -.075, 2.155), (.022, .042, .030), 'head', ha, cut=1)], k=.045, res=.0135)
    for s in (1, -1): lid(m, (.398, s*.078, 2.158), .044, 'head', r=.016); m.tube([(.40, s*.035, 2.215), (.41, s*.085, 2.222), (.35, s*.15, 2.19)], [.012, .026, .008], '#3a2c26', 'head', seg=7); m.blob([C((.43, s*.02, 2.035), (.40, s*.12, 1.985), .036, .032, 'head', '#4a3a32', fur=.05, flow=(0, s*.4, -1)), C((.40, s*.12, 1.985), (.36, s*.155, 1.87), .030, .008, 'head', '#4a3a32', fur=.05, flow=(0, 0, -1))], k=.02, res=.011, dens=700)
    # Hohe Muetze, zusammengesunken und verstaubt
    m.lathe([(.196, 0), (.206, .02), (.206, .14), (.196, .16)], '#8a8374', 'head', (.17, 0, 2.27), (0, -10, 0), seg=44)
    def mu(u, v): a = 2*np.pi*u; r = np.interp(v, [0, .12, .45, .75, .93, 1], [.19, .215, .25, .275, .19, .0])*(1+.075*np.sin(a*9)*np.interp(v, [0, .3, .9, 1], [.6, 1, .8, 0])); return .13-.02*v-.34*np.clip(v-.45, 0, 1)**1.5+r*np.cos(a), r*np.sin(a), 2.40+.60*v-.42*np.clip(v-.62, 0, 1)**1.2
    m.cloth(mu, '#87806f', lambda u, v: {'muetze': np.clip(1.4-v*1.7, 0, 1), 'muetze2': np.clip(v*1.7-.4, 0, 1)}, nu=130, nv=34)
    # Linker Arm haengt, der rechte ist weit ausgeholt
    m.blob([C((.03, -.36, 1.80), (.10, -.56, 1.46), .145, .115, 'armR', wa), C((.10, -.56, 1.46), (.24, -.54, 1.24), .115, .115, 'foreR', wa)], k=.05, res=.019); m.blob([C((.24, -.54, 1.24), (.31, -.53, 1.12), .062, .052, 'foreR', ha)], res=.016); hand(m, (.31, -.53, 1.10), (.25, .05, -1), (.2, -1, 0), 'foreR', ha, 1.15, False)
    m.blob([C((.0, .36, 1.82), (-.30, .82, 2.00), .150, .120, 'armL', wa), C((-.30, .82, 2.00), (-.36, .89, 2.24), .120, .118, 'foreL', wa)], k=.05, res=.019); m.blob([C((-.36, .89, 2.22), (-.42, .94, 2.44), .068, .054, 'foreL', ha)], res=.015); hand(m, (-.42, .94, 2.44), (-.16, .10, 1), (-.9, -.45, 0), 'handL', ha, 1.55, True)
    for s, n in ((1, 'L'), (-1, 'R')): m.blob([C((0, s*.18, .86), (.0, s*.21, .16), .165, .105, 'bein'+n, ho), C((-.05, s*.21, .075), (.24, s*.24, .065), .098, .088, 'bein'+n, '#1e1a1a')], k=.05, res=.021)
    # Ranken: um den Leib hinauf und am erhobenen Arm entlang bis zur Hand
    dornen(m, [(-.55, .72, .02), (-.30, .56, .22), (.02, .50, .46), (.34, .38, .66), (.55, .02, .86), (.42, -.40, 1.04), (.0, -.52, 1.20), (-.36, -.24, 1.36), (-.36, .22, 1.50), (-.06, .48, 1.62), (.10, .56, 1.82), (-.16, .70, 2.12), (-.40, .72, 1.98), (-.46, .94, 2.04), (-.24, .96, 2.16), (-.26, .80, 2.28), (-.48, .84, 2.34), (-.46, 1.02, 2.42), (-.30, .96, 2.52), (-.38, .84, 2.66), (-.56, .92, 2.80)], .046, ['root', 'root', 'hips', 'hips', 'hips', 'hips', 'hips', 'chest', 'chest', 'chest', 'armL', 'armL', 'armL', 'foreL', 'foreL', 'foreL', 'foreL', 'foreL', 'handL', 'handL', 'handL'], 3, (.21, .995))
    dornen(m, [(.42, -.66, .02), (.26, -.50, .16), (-.04, -.44, .30), (-.20, -.22, .46), (.12, -.08, .52), (.22, -.36, .66), (.02, -.48, .82)], .034, ['root', 'root', 'beinR', 'beinR', 'beinR', 'beinR', 'hips'], 8)
    dornen(m, [(-.02, .22, 1.98), (.06, .24, 2.16), (.02, .23, 2.36), (.20, .16, 2.46), (.32, -.05, 2.44), (.24, -.24, 2.52), (.05, -.26, 2.64)], .026, ['chest', 'head', 'head', 'muetze', 'muetze', 'muetze', 'muetze'], 9)
    return m
def koch_b():
    r = lambda t: {'chest': (0, 2+3*S(t), 0, 0, 0, .014*S(t)), 'hips': (1*S(t, .1), .5*S(t), 0), 'head': (3*S(t, .1), 8+7*S(t, -.05), 0), 'muetze': (0, 3*S(t, -.1), 0), 'muetze2': (2*S(t, .2), 8*S(t, -.15), 0), 'saum': (0, 2*S(t, .1), 0), 'armR': (0, 3*S(t), 0), 'armL': (-1.5*S(t, .1), 1.5*S(t), 0), 'handL': (0, 4*S(t, .1), 0)}
    # Die Ohrfeige kommt doch noch
    aus = {'root': (0, -4, 0, -.12), 'hips': (0, -6, 14), 'chest': (0, -12, 26), 'head': (0, 22, -18), 'armL': (0, -22, 12), 'foreL': (0, -16, 0), 'handL': (0, -20, 0), 'armR': (0, -30, 0), 'beinL': (0, -18, 0), 'muetze2': (0, 20, 0)}
    zu = {'root': (0, 6, 0, .30), 'hips': (0, 8, -20), 'chest': (0, 18, -46), 'head': (0, 6, 18), 'armL': (-34, 62, -34), 'foreL': (0, 30, 0), 'handL': (0, 22, 0), 'armR': (0, 40, 0), 'beinL': (0, -30, 0), 'beinR': (0, 24, 0), 'saum': (0, 12, 0), 'muetze': (0, -14, 0), 'muetze2': (0, -40, 0)}
    an = lambda t: keys([(0, r(0)), (.44, aus), (.58, zu), (.74, zu), (1, r(0))], t); w = {'root': (0, -7, 0, -.10), 'chest': (0, -14, -12), 'head': (10, -20, 14), 'armR': (0, -34, 0), 'armL': (0, -10, 0), 'handL': (0, -20, 0), 'muetze': (0, -14, 0), 'muetze2': (0, -34, 0), 'beinR': (0, 14, 0)}
    return r, an, lambda t: keys([(0, w), (1, r(0))], t), lambda t: keys([(0, w), (.45, {'root': (0, -38, 0, -.15, 0, .10), 'chest': (0, -8, 0), 'head': (0, 4, 0), 'armL': (0, -20, 0), 'armR': (0, -50, 0), 'muetze2': (0, -30, 0)}), (1, {'root': (0, -86, 0, -.45, 0, .42), 'chest': (0, 4, 0), 'head': (0, -10, 10), 'armL': (0, 10, 0), 'armR': (0, 26, 0), 'beinL': (0, 6, 0), 'beinR': (0, -8, 0), 'muetze2': (0, 20, 0)})], t)
