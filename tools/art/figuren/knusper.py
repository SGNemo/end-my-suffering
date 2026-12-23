"""Der Ofen der Knusperhexe. Gleicher Baukasten wie figuren.py. Vorne ist +x, die Tuer haengt links an ihren Angeln."""
from kit import *
ROT, TEIG, TEIG2, GUSS, STEIN, EISEN = '#ff3f86', '#523026', '#38201c', '#8d8398', '#464150', '#2c2a34'
Z0, HB, HT = .62, .40, .98  # Unterkante, halbe Breite und Hoehe der Oeffnung
def bogen(n=22, f=1., x=0.):
    """Umriss der Ofentuer: unten gerade, oben rund."""
    r = HB*f; s = Z0+HT-HB; a = np.linspace(0, math.pi, n); return [(x, r, Z0+(1-f)*.3)]+[(x, r*math.cos(t), s+r*math.sin(t)) for t in a]+[(x, -r, Z0+(1-f)*.3)]
def haut(y, z):
    """Vorderseite der Kuppel an dieser Stelle, damit Risse und Zucker aufliegen."""
    q = 1-(y/.98)**2-((z-1.02)/1.02)**2; return -.10+.86*math.sqrt(max(q, .02))
def riss(R, y, z, w, L, n=7):
    """Zackiger Verlauf: kurze gerade Stuecke mit doppelten Eckpunkten, damit nichts rund wird."""
    P = []
    for i in range(n):
        p = V(haut(y, z)+.012, y, z); P += [p, p+V(0, .004, .004)]; a = w+(.85 if i % 2 else -.85)*R.uniform(.5, 1.1); l = L/n*R.uniform(.7, 1.4); y += l*math.cos(a); z += l*math.sin(a)*1.1
    return P
def glueh(m): m.parts[-1]['m'][:] = 2
def ofen(k=0, auf=0., voll=1):
    """k 0 bis 3: so weit ist er aufgesprungen, 4: geborsten, die Tuer ist weg. auf 0 bis 1: Tuer offen."""
    m = Model(); m.bone('root', None, 0, 0, 0); m.bone('tuer', 'root', .74, HB+.05, 1.0); R = np.random.default_rng(11)
    # Sockel aus groben Steinen
    for i in range(9):
        a = math.radians(-112+28*i); m.quader((-.08+.86*math.cos(a), .98*math.sin(a), .15), (.17, .21, .17), STEIN, 'root', (0, 0, math.degrees(a)), rau=.05, seg=18)
        m.quader((-.10+.80*math.cos(a+.24), .92*math.sin(a+.24), .42), (.16, .22, .14), '#3b3744', 'root', (0, 0, math.degrees(a+.24)), rau=.05, seg=18)
    # Kuppel aus Lebkuchen, vorne eine Oeffnung
    cut = [E((.62, 0, Z0+.42), (.52, HB, .46), 'root', '#1a0a12', cut=1), E((.62, 0, Z0+.58), (.52, HB*.97, .42), 'root', '#1a0a12', cut=1)]
    loch = [E((haut(y, z), y, z), (.46, a, b), 'root', '#1a0a12', cut=1) for y, z, a, b in ((.34, 1.52, .26, .26), (.58, 1.20, .17, .24), (.10, 1.66, .20, .17), (.70, 1.45, .12, .13))] if k == 4 else []
    m.blob([E((-.10, 0, 1.02), (.86, .98, 1.02), 'root', TEIG), E((-.10, 0, .56), (.84, .98, .34), 'root', TEIG2)]+cut+loch, k=.10, res=.024, noise=(.010, 9.))
    if k == 4: m.blob([E((.02, .15, 1.35), (.16, .66, .56), 'root', ROT)], res=.03, m=2)
    # Glut im Bauch: weiter hinten, damit die Oeffnung Tiefe behaelt
    m.blob([E((.24, 0, Z0+.42), (.09, .52, .60), 'root', ROT if voll else '#8a1c46')], res=.03, m=2)
    for i in range(7): m.quader((.42+.06*(i % 2), -.30+.10*i, Z0+.03), (.10, .07, .05), ('#ff8fb4', '#5a1a30', '#ff5a94')[i % 3], 'root', (R.uniform(-30, 30),)*3, seg=10); i % 3 != 1 and glueh(m)
    # Zuckergussrand und Bonbons rund um die Oeffnung
    U = bogen(24, 1.16); U = U[13:] if k == 4 else U; m.tube([(haut(y, z)+.02, y, z) for _, y, z in U], .062, GUSS, 'root', n=90, seg=12, wob=.10)
    for i, j in enumerate(range(1, len(U)-1, 2)): _, y, z = U[j]; y, z = y*1.26, Z0+(z-Z0)*1.12; m.ball((haut(y, z)+.02, y, z), (.055, .072, .072), ('#94707f', '#7c3450', '#8f869a')[i % 3], 'root', seg=12)
    # Dicker Guss laeuft von der Kuppe herunter
    N = 13; g = [E((-.16, 0, 1.95), (.54, .64, .15), 'root', GUSS)]
    for i in range(N):
        a = i*2*math.pi/N; L = R.uniform(.10, .34); r = .60
        if k == 4 and .2 < a < 1.2: L = .02
        g += [C((-.10+r*.86*math.cos(a), r*.98*math.sin(a), 1.93), (-.10+(r+.14*L*2.4)*.93*math.cos(a), (r+.14*L*2.4)*1.04*math.sin(a), 1.86-L*(.45 if abs(a) < .8 or a > 5.5 else 1)), .085, .055, 'root', GUSS)]
    m.blob(g, k=.09, res=.022)
    # Krummer Schornstein mit Zuckerstangenstreifen
    m.tube([(-.34, -.10, 1.85), (-.36, -.12, 2.20), (-.42, -.02, 2.46), (-.36, .10, 2.72)], [.17, .155, .15, .17], '#7f7486', 'root', n=30, seg=18)
    for i in range(5): z = 2.10+.13*i; c = V(-.355-.03*math.sin(i), -.115+.045*i-(.05 if i < 2 else 0), z); m.tube([c+V(.165*math.cos(a), .165*math.sin(a), .055*math.sin(a+.6)) for a in np.linspace(0, 6.283, 13)], .034, '#7c1c40', 'root', n=30, seg=7)
    m.tube([V(-.36, .10, 2.74)+V(.17*math.cos(a), .17*math.sin(a), 0) for a in np.linspace(0, 6.283, 13)], .05, GUSS, 'root', n=36, seg=9)
    # Eiserne Tuer: Rahmen, Gitterschlitze, durch die es glueht, Riegel
    if k < 4:
        x = .74; P = bogen(22); m.plate([(y, z) for _, y, z in P], .07, EISEN, 'tuer', (x, 0, 0)); m.tube([(x+.04, y*.93, Z0+(z-Z0)*.95+.02) for _, y, z in P+P[:1]], .034, '#565260', 'tuer', n=90, seg=8, m=1)
        for i, y in enumerate((-.20, -.07, .07, .20)): h = .20-.05*(i in (0, 3)); m.quader((x+.036, y, 1.20), (.018, .032, h), ROT, 'tuer', p=5, seg=12, rau=0); glueh(m)
        for z in (.80, 1.42): m.tube([(x+.05, HB+.04, z), (x+.065, -.12, z)], .030, '#5c5866', 'tuer', n=12, m=1); m.ball((x+.07, -.14, z), .05, '#5c5866', 'tuer', m=1, seg=10); m.ball((x, HB+.06, z), (.06, .05, .085), '#4a4652', 'root', m=1, seg=12)
        m.tube([(x+.06, -.34, 1.02), (x+.15, -.31, 1.0), (x+.16, -.22, .92), (x+.10, -.20, .86)], [.026, .026, .024, .034], '#8f7a5a', 'tuer', n=18, m=1)
    # Risse, durch die es leuchtet
    ST = [(.50, 1.62, 1.2, .55), (-.55, 1.45, 2.3, .60), (-.62, .92, -2.2, .50), (.64, 1.10, -.6, .55), (.20, 1.72, 2.0, .40), (-.30, 1.74, .8, .45), (.62, .80, -2.4, .40), (-.75, 1.20, .6, .5), (.72, 1.35, .9, .4)]
    for i in range((0, 3, 6, 9, 9)[k]):
        if k == 4 and i in (0, 3, 4, 8): continue
        y, z, w, L = ST[i]; P = riss(R, y, z, w, L); d = .008+.005*min(k, 3)-.002*(i % 3); m.tube(P, [d]*(len(P)-1)+[.004], '#ff9cc0', 'root', seg=5, m=2); q = P[len(P)//2]; m.tube(riss(R, q[1], q[2], w+1.3, L*.45, 4), [d*.6]*7+[.003], '#ff7fae', 'root', seg=4, m=2)
    if k == 4:
        for i in range(12): a = R.uniform(-1.1, 1.1); r = R.uniform(1.05, 1.6); m.quader((r*math.cos(a), r*math.sin(a), .06), (R.uniform(.05, .13), R.uniform(.05, .12), .05), (TEIG, TEIG2, GUSS)[i % 3], 'root', (R.uniform(-20, 20), R.uniform(-20, 20), R.uniform(0, 90)), rau=.09, seg=10)
        p = [(y, z-1.1) for _, y, z in bogen(22)]; m.plate(p, .07, EISEN, 'root', (1.15, .62, .16), (0, 82, 28)); m.tube([V(1.15, .62, .20)+rotm(0, 82, 28)@V(.0, y*.93, z*.95) for y, z in p], .032, '#565260', 'root', n=70, seg=7, m=1)
    return m, {'tuer': (0, 0, 118*auf)}
BILDER = {'0': (0, 0), '1': (1, 0), '2': (2, 0), '3': (3, 0), 'a1': (0, .35), 'a2': (0, 1.), '4': (4, 0)}
