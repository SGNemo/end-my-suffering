"""Kulissen und Boden fuer die Daecher des Scherbenschlosses (Kampf gegen den Sandmann): Spitztuerme, Giebel, Zinnen, Schornsteine, Wasserspeier, Mond. Fast alles schlaeft, nur wenige Fenster sind noch hell."""
from umgebung import *
SF, SF2, MA, HO, WA = '#4a5468', '#38414f', '#5a5f70', '#2c2624', '#ffb45a'
def schiefer(m, f, n, k, R, col=SF, dick=.03):
    """Schieferdeckung auf einer Flaeche f(u, v): v 0 unten, 1 oben, n Platten je Reihe, k Reihen."""
    for j in range(k):
        for i in range(n):
            if R.random() < .025: continue
            u0, u1 = (i+.5*(j % 2))/n, (i+1+.5*(j % 2))/n
            if u1 > 1.001: u1 = 1.
            v0, v1 = j/k, min(1, (j+1.35)/k); h = dick*R.uniform(.8, 1.7); a, b, c, d = f(u0+.004, v0, h), f(u1-.004, v0, h), f(u1-.004, v1, .004), f(u0+.004, v1, .004); t = f((u0+u1)/2, v0-.16/k, h)
            m.add(np.array([a, t, b, c, d]), [(0, 1, 2), (0, 2, 3), (0, 3, 4)], hexc(col)*R.uniform(.62, 1.12), 'root', np.array([0, 0, 0, .05, .05]))
def kegel(m, r, z0, h, R, n=26, k=16, aus=.12):
    m.lathe([(r+aus-.05, z0-.02), (r*.86, z0+h*.1), (r*.46, z0+h*.45), (.01, z0+h*.97)], SF2, 'root', seg=40)
    q = lambda v: np.interp(v, [0, .1, .45, 1], [r+aus, r*.92, r*.52, .02])
    schiefer(m, lambda u, v, d: V((q(v)+d)*math.cos(math.pi+u*math.pi), (q(v)+d)*math.sin(math.pi+u*math.pi), z0+h*max(v, -.03)+d*.4), n, k, R)
def licht(m, x, y, z, w, h, col=WA, R=None):
    """Spitzbogenfensterchen, col None: dunkel."""
    P = [(-w, 0), (w, 0), (w, h), (w*.55, h+w*.9), (0, h+w*1.35), (-w*.55, h+w*.9), (-w, h)]; m.plate(P, .05, col or '#0a0c14', 'root', (x, y, z), (0, 0, -90), m=2 if col else 0); m.tube([(x+a*1.1, y-.03, z+b*1.03) for a, b in P+[P[0]]], .035, MA, 'root', n=40, seg=5); m.tube([(x, y-.05, z), (x, y-.05, z+h+w)], .018, HO, 'root', n=4, seg=4); m.tube([(x-w, y-.05, z+h*.55), (x+w, y-.05, z+h*.55)], .018, HO, 'root', n=4, seg=4)
def turm(seed, r=.95, h=3.4, d=4.2, hell=(), rand=True):
    """Runder Turm, steht hinter der Dachkante, der Fuss verliert sich im Dunst."""
    m = M0(seed); R = m.rng; m.lathe([(r, -.6), (r, h), (r*1.18, h+.28), (r*1.18, h+.5), (r*1.05, h+.5)], hexc(MA)*.86, 'root', seg=48, wob=.01)
    for j in range(int((h+.6)/.34)):
        for i in range(11): a = math.pi+(i+.5*(j % 2))/11*math.pi; m.ball((r*math.cos(a)*.985, r*math.sin(a)*.985, -.5+j*.34), (.15, .10, .13), hexc(MA)*R.uniform(.62, 1.02), 'root', seg=8, rot=(0, 0, math.degrees(a)+90)) if R.random() < .55 else None
    if rand: [m.quader((r*1.13*math.cos(a), r*1.13*math.sin(a), h+.16), (.07, .10, .14), MA, 'root', (0, 0, math.degrees(a)+90), rau=.01, seg=10) for a in np.linspace(math.pi*1.02, math.pi*1.98, 11)]
    for i, (a, z) in enumerate(((-.32, h*.62), (.36, h*.30), (-.05, h*.05), (.5, h*.74))): x = r*math.sin(a)*1.0; licht(m, x, -r*math.cos(a)-.02, z, .13, .34, WA if i in hell else None)
    kegel(m, r*1.12, h+.48, d, R); m.tube([(0, 0, h+d+.3), (0, 0, h+d+1.1)], .022, '#8b98ac', 'root', m=1, seg=5); m.ball((0, 0, h+d+.62), .07, '#8b98ac', 'root', m=1, seg=10); return m
def giebel(seed, hell=True):
    """Dachgaube mit Fenster."""
    m = M0(seed); R = m.rng; m.quader((0, .5, .65), (.82, .6, .70), MA, 'root', rau=.01, p=12); licht(m, 0, -.13, .30, .30, .55, WA if hell else None); m.plate([(-1.0, 1.28), (1.0, 1.28), (0, 2.45)], .12, hexc(MA)*.8, 'root', (0, -.06, 0), (0, 0, -90)); licht(m, 0, -.15, 1.55, .10, .18)
    for s in (-1, 1): schiefer(m, lambda u, v, d, s=s: V(s*(1.18*(1-v))+s*d*.7, -.28+1.7*u, 1.12+1.45*v+d), 7, 7, R)
    for s in (-1, 1): m.tube([(s*1.2, -.30, 1.08), (s*.6, -.32, 1.82), (0, -.32, 2.62)], .055, HO, 'root', n=20, seg=6)
    m.lathe([(.05, 2.5), (.03, 2.8), (.07, 2.9), (0, 3.15)], '#8b98ac', 'root', (0, -.28, 0), m=1, seg=10); return m
def zinne(seed, n=4, bruch=False):
    """Stueck der Bruestung mit Zinnen."""
    m = M0(seed); R = m.rng; w = .78
    for j in range(3):
        for i in range(n*2+1): x = (-n+i+.5*(j % 2)-.25)*w*.5*1.0; m.quader((x, 0, .16+.29*j), (w*.24, .24, .135), hexc(MA)*R.uniform(.66, 1.05), 'root', (0, R.normal(0, 1), 0), rau=.02, p=16, seg=18)
    m.quader((0, 0, .96), (n*w*.5+.14, .32, .06), hexc(MA)*1.05, 'root', rau=.01)
    for i in range(n):
        if bruch and i in (1, 2): [m.quader((-n*w*.5+w*(i+.5)+R.normal(0, .2), -.5-R.uniform(0, .3), .1), (.12, .10, .09), MA, 'root', (R.uniform(0, 40), 20, R.uniform(0, 90)), rau=.05, seg=12) for _ in range(3)]; continue
        x = -n*w*.5+w*(i+.5); m.quader((x, 0, 1.30), (w*.31, .24, .28), hexc(MA)*R.uniform(.8, 1.02), 'root', (0, R.normal(0, 1.5), 0), rau=.03, seg=18); m.quader((x, 0, 1.61), (w*.36, .30, .05), hexc(MA)*1.08, 'root', rau=.01, seg=14)
    return m
def schornstein(seed, h=2.3, rohre=2):
    m = M0(seed); R = m.rng
    for j in range(int(h/.2)):
        for i in range(4): m.quader((-.42+.28*i+(.14 if j % 2 else 0)-.07, 0, .1+j*.2), (.135, .36, .092), hexc('#5e4a4c')*R.uniform(.6, 1.05), 'root', rau=.02, p=16, seg=16)
    m.quader((0, 0, h+.05), (.62, .46, .07), MA, 'root', rau=.01); [m.lathe([(.13, h+.1), (.11, h+.45), (.15, h+.5), (.13, h+.55), (.09, h+.52)], '#6a4a40', 'root', ((i-(rohre-1)/2)*.42, 0, 0), seg=20) for i in range(rohre)]; return m
def speier(seed, s=1):
    """Wasserspeier: geducktes Tier mit Fluegeln, auf einem Sockel."""
    m = M0(seed); G = '#666c7c'; m.quader((0, .1, .35), (.42, .42, .36), MA, 'root', rau=.02); m.quader((0, .1, .74), (.50, .50, .06), MA, 'root', rau=.01)
    m.ball((.10*s, .05, 1.12), (.30, .26, .30), G, 'root'); m.ball((-.18*s, -.10, 1.38), (.21, .20, .24), G, 'root'); m.ball((-.40*s, -.16, 1.62), (.19, .16, .17), G, 'root'); m.tube([(-.44*s, -.18, 1.60), (-.60*s, -.20, 1.54), (-.72*s, -.20, 1.50)], [.12, .09, .05], G, 'root')
    for d in (-.08, .08): m.tube([(-.36*s, -.14+d, 1.74), (-.30*s, -.12+d*2, 1.94), (-.14*s, -.10+d*2.6, 2.02)], [.05, .035, .008], G, 'root')
    for x in (-.30, .24): m.tube([(x*s, -.10, 1.15), (x*s-.12*s, -.28, .98), (x*s-.10*s, -.34, .80)], [.10, .08, .07], G, 'root'); [m.ball((x*s-.16*s+.06*q, -.42, .81), (.035, .06, .03), G, 'root', seg=8) for q in (0, 1, 2)]
    for q in (0, 1): B = V(.12*s, .10+.16*q, 1.36); T_ = [B+V(.30*s, .1, .70), B+V(.80*s, .1, .62), B+V(.74*s, .1, .18), B+V(.50*s, .1, .16), B+V(.34*s, .1, -.12)]; m.add(np.array([B, *T_]), [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 5)], hexc(G)*(.9-.25*q), 'root', np.zeros(6)); [m.tube([B, e], [.035, .012], G, 'root', seg=5) for e in T_[:3]]
    m.tube([(.36*s, .1, .98), (.62*s, .05, .86), (.66*s, -.05, .60), (.54*s, -.1, .42)], [.07, .05, .04, .015], G, 'root'); return m
def haken():
    """Eiserner Arm fuer die Laterne im Lager, gleiche Masse wie der Pfahl im Wald."""
    m = M0(2); e = '#565b68'; m.quader((0, 0, .10), (.17, .17, .10), MA, 'root', rau=.02); m.tube([(0, 0, .1), (0, 0, 2.1), (.10, 0, 2.42), (.36, 0, 2.52), (.62, 0, 2.48), (.68, 0, 2.36)], [.05, .045, .04, .035, .03, .02], e, 'root', m=1, seg=7); m.tube([(0, 0, 1.75), (.22, 0, 2.05), (.36, 0, 2.50)], .022, e, 'root', m=1, seg=5); return m
def fahne():
    """Wetterfahne: ein schlafender Halbmond."""
    m = M0(5); e = '#8b98ac'; m.lathe([(.16, 0), (.10, .12), (.03, .3), (.025, 2.2)], e, 'root', m=1, seg=12); [m.tube([(-.4, 0, 1.45), (.4, 0, 1.45)] if q else [(0, -.4, 1.45), (0, .4, 1.45)], .018, e, 'root', m=1, seg=5) for q in (0, 1)]; sichel(m, .36, '#a9b6c8', 2.5, 1); return m
def first(seed, w=2.6, h=1.5):
    """Steiles Nachbardach mit First."""
    m = M0(seed); R = m.rng; m.plate([(-w, 0), (w, 0), (w*.92, h), (-w*.92, h)], .1, SF2, 'root', (0, .3, 0), (0, 0, -90)); schiefer(m, lambda u, v, d: V((u-.5)*2*w*(1-.08*v), -.35+.6*v-d, h*max(0, v)), 20, 9, R); [m.quader((-w*.9+i*w*.2, .28, h+.06), (w*.095, .10, .07), SF, 'root', (0, R.normal(0, 2), 0), rau=.02, seg=10) for i in range(10)]; return m
def bruch(seed, n=7):
    m = M0(seed); R = m.rng; [m.quader((R.normal(0, .42), R.normal(0, .18), .05), (R.uniform(.12, .22), R.uniform(.10, .16), .018), hexc(SF)*R.uniform(.7, 1.15), 'root', (R.uniform(-22, 22), R.uniform(-22, 22), R.uniform(0, 180)), rau=.03, p=9, seg=12) for _ in range(n)]; return m
def sichel(m, r, col, z=0, art=2):
    a = np.linspace(math.radians(50), math.radians(310), 44); A = np.stack([r*np.cos(a), r*np.sin(a)], 1); b = np.linspace(math.radians(62), math.radians(298), 44); B_ = np.stack([.36*r+.90*r*np.cos(b)*.93, .88*r*np.sin(b)], 1); B_[0], B_[-1] = A[0], A[-1]
    v = np.array([(x, 0, z+y) for x, y in np.concatenate([A, B_])]); m.add(v, [f for k in range(43) for f in ((k, k+1, 45+k), (k, 45+k, 44+k))], col, 'root', np.zeros(88), art)
def mond():
    """Sichel, leuchtet selbst. Ursprung in der Mitte."""
    m = M0(1); sichel(m, 1., '#dfeef4'); R = m.rng
    for _ in range(9): t = R.uniform(2.3, 4.); m.ball((.88*math.cos(t), -.03, .88*math.sin(t)), (R.uniform(.02, .05), .004, R.uniform(.02, .06)), '#b9ccd6', 'root', seg=9, m=2)
    return m
def boden_dach(seed):
    """Flaches Schieferdach, die Farbe kommt aus dem Foto. Gezeichnet sind nur lose Platten."""
    m = M0(seed); R = m.rng; m.quader((0, 2, -.16), (17, 17, .10), SF2, 'root', rau=0, p=20)
    for _ in range(26): x, y = R.uniform(-14, 14), R.uniform(-7, 9); m.quader((x, y, .07), (.24, .17, .02), hexc(SF)*R.uniform(.7, 1.1), 'root', (R.uniform(-9, 9), R.uniform(-9, 9), R.uniform(0, 180)), rau=.02, p=10, seg=12)
    return m
DINGE = {'turm0': lambda: turm(1, .95, 3.2, 4.6, (0,)), 'turm1': lambda: turm(4, .70, 4.0, 3.6, (1, 3)), 'turm2': lambda: turm(7, 1.25, 2.4, 5.0, (2,)), 'giebel0': lambda: giebel(1), 'giebel1': lambda: giebel(3, False), 'zinne0': lambda: zinne(1), 'zinne1': lambda: zinne(4, 4, True), 'schornstein0': lambda: schornstein(1), 'schornstein1': lambda: schornstein(5, 1.6, 1), 'speier0': lambda: speier(1), 'speier1': lambda: speier(2, -1), 'fahne': fahne, 'haken': haken, 'first0': lambda: first(1), 'first1': lambda: first(6, 2.0, 1.15), 'bruch0': lambda: bruch(1), 'bruch1': lambda: bruch(5, 4), 'mond': mond,
         **{k: SACHEN[k] for k in ('laterne', 'feuerstelle', *(f'kraehe{i}' for i in range(6)))}}
