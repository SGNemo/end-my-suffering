"""Zweite Etappe, der Lebkuchenwald: Lebkuchenmann, Gummibaer, Nussknacker. Gleicher Baukasten wie figuren.py. Alles hier wurde einmal gebacken, gekocht oder geschnitzt und nimmt das uebel."""
from kit import *
from figuren import eye, keys, S
GUSS, TEIG, ROSA = '#efe4ea', '#8a5530', '#ff6a9c'

# ---------------------------------------------------------------- Lebkuchenmann
def lebmann():
    """Flach, angebissen, mit verrutschtem Zuckerguss. Ihm fehlt ein Stueck Kopf, das nimmt er persoenlich."""
    m = Model(); B = m.bone; B('root', None, 0, 0, 0); B('body', 'root', 0, 0, .42); B('head', 'body', 0, 0, .92)
    for s, n in ((1, 'L'), (-1, 'R')): B('bein'+n, 'root', 0, s*.14, .42); B('arm'+n, 'body', 0, s*.22, .80)
    B('spiess', 'armR', .02, -.58, .92)
    d = '#6b3f22'; P = [E((0, 0, .60), (.10, .26, .32), 'body', TEIG), E((0, 0, 1.16), (.10, .31, .29), 'head', TEIG), E((.02, .30, 1.38), (.24, .15, .14), 'head', d, cut=1), E((.02, .17, 1.47), (.24, .11, .10), 'head', d, cut=1)]
    for s, n in ((1, 'L'), (-1, 'R')): P += [C((0, s*.12, .44), (.02, s*.20, .13), .105, .115, 'bein'+n, TEIG), C((0, s*.20, .78), (.02, s*.52, .90), .095, .105, 'arm'+n, TEIG)]
    m.blob(P, k=.05, res=.016, noise=(.006, 22))
    # Zuckerguss: Zickzack an Armen und Beinen, Gesicht, Knoepfe
    f = .108
    for s, n in ((1, 'L'), (-1, 'R')):
        m.tube([(f, s*(.42+.03*(i % 2)), .80+.045*i) for i in range(5)], .016, GUSS, 'arm'+n, seg=6, n=18); m.tube([(f+.012, s*(.10+.055*i), .27-.025*(i % 2)) for i in range(4)], .016, GUSS, 'bein'+n, seg=6, n=18)
        eye(m, (.093, s*.115, 1.20), .050, 'head', '#ff9ec0'); m.tube([(.10, s*.05, 1.275), (.115, s*.12, 1.315), (.095, s*.19, 1.29)][::1] if s < 0 else [(.10, .05, 1.255), (.115, .12, 1.285), (.095, .19, 1.30)], .017, GUSS, 'head', seg=6)
    m.tube([(.095, -.17, 1.075), (.112, -.09, 1.02), (.114, 0, 1.055), (.112, .08, 1.01), (.095, .16, 1.06)], .018, GUSS, 'head', seg=6, n=26); [m.tube([(.112, y, 1.03), (.114, y+.01, .985)], .012, GUSS, 'head', seg=5) for y in (-.10, -.03, .05, .10)]
    for z, c in ((.76, '#c8324e'), (.62, '#e8d9b0'), (.48, '#c8324e')): m.ball((.10, 0, z), (.035, .052, .048), c, 'body', m=1, seg=12)
    m.tube([(.085, -.19, .72), (.112, -.10, .85), (.112, .10, .85), (.085, .19, .72)], .018, '#c8324e', 'body', seg=6)
    # Kruemel an der Bissstelle
    R = m.rng; [m.ball((R.uniform(-.06, .08), .16+R.uniform(0, .10), 1.30+R.uniform(-.04, .06)), R.uniform(.012, .024), d, 'head', seg=6) for _ in range(12)]
    # Spitz gelutschte Zuckerstange
    p = V(.06, -.58, .30); m.tube([p, p+V(0, 0, .5), p+V(0, 0, 1.05)], [.034, .034, .034], GUSS, 'spiess', n=30, seg=9); m.lathe([(.034, 0), (0, .30)], GUSS, 'spiess', p+V(0, 0, 1.04), seg=10)
    m.tube([p+V(.030*math.cos(a), .030*math.sin(a), .02+a*.031) for a in np.linspace(0, 32, 90)], .014, '#c8324e', 'spiess', n=180, seg=5)
    return m
def lebmann_b():
    r = lambda t: {'root': (3*S(t), 0, 0, 0, 0, .05*abs(S(t))), 'head': (6*S(t, .15), 3*S(t), 0), 'armL': (12*S(t, .2), 0, 0), 'armR': (-5*S(t), 0, 0), 'beinL': (0, 13*S(t), 0), 'beinR': (0, -13*S(t), 0)}
    aus = {'root': (0, -16, 26, -.14, 0, .05), 'head': (-8, -8, -12), 'armR': (0, -30, 10, -.14, 0, .1), 'spiess': (0, 66, 0), 'armL': (30, -40, 0), 'beinL': (0, -26, 0), 'beinR': (0, 18, 0)}
    zu = {'root': (0, 16, -30, .30, 0, .04), 'head': (6, -6, 18), 'armR': (0, -10, 0, .26, .10, 0), 'spiess': (0, 80, 0), 'armL': (-20, 40, 0), 'beinL': (0, -40, 0), 'beinR': (0, 42, 0)}
    w = {'root': (0, -20, 0, -.12, 0, .04), 'head': (14, -20, 0, -.03, .02, .03), 'armL': (46, 0, 0), 'armR': (-40, 0, 0), 'beinL': (0, -26, 0), 'beinR': (0, -8, 0)}
    return r, lambda t: keys([(0, r(0)), (.38, aus), (.56, zu), (.74, zu), (1, r(0))], t), lambda t: keys([(0, w), (1, {'head': (-5, 4, 0)})], t), lambda t: keys([(0, w), (.4, {'root': (0, -40, 0, -.2, 0, .10), 'head': (30, -30, 0, -.1, .14, .16), 'armL': (60, 0, 0, 0, .12, .05), 'armR': (-60, 0, 0, 0, -.10, .05)}), (1, {'root': (0, -84, 0, -.30, 0, .10), 'head': (50, 10, 0, .10, .34, .30), 'armL': (70, 0, 0, -.05, .30, -.1), 'armR': (-80, 0, 0, .05, -.26, 0), 'beinL': (24, 0, 0, 0, .12, 0), 'beinR': (-30, 0, 0, 0, -.14, .05)})], t)

# ---------------------------------------------------------------- Gummibaer
def gummi():
    """Rund, durchscheinend, klebrig. Im Bauch steckt noch, was ihm zuletzt zu nahe kam."""
    m = Model(); B = m.bone; B('root', None, 0, 0, 0); B('hips', 'root', 0, 0, .50); B('chest', 'hips', 0, 0, .95); B('head', 'chest', .05, 0, 1.45); B('kiefer', 'head', .22, 0, 1.50)
    for s, n in ((1, 'L'), (-1, 'R')): B('bein'+n, 'hips', .06, s*.24, .40); B('arm'+n, 'chest', .08, s*.36, 1.24); B('ohr'+n, 'head', 0, s*.24, 1.95)
    g, h, d = '#c22a56', '#f2577f', '#7c1436'
    P = [E((-.02, 0, .72), (.44, .47, .46), 'hips', g), E((0, 0, 1.10), (.38, .42, .36), 'chest', g), E((.24, 0, .82), (.26, .32, .34), 'hips', h), E((.06, 0, 1.70), (.32, .35, .31), 'head', g), E((.31, 0, 1.60), (.17, .19, .13), 'head', h), E((.27, 0, 1.485), (.13, .15, .06), 'kiefer', h), E((.42, 0, 1.545), (.10, .13, .035), 'head', d, cut=1)]
    for s, n in ((1, 'L'), (-1, 'R')): P += [E((.0, s*.25, 1.96), (.09, .125, .125), 'ohr'+n, g), E((.075, s*.25, 1.96), (.05, .07, .07), 'ohr'+n, h), C((.10, s*.25, .42), (.36, s*.29, .19), .20, .175, 'bein'+n, g), E((.50, s*.30, .22), (.06, .11, .12), 'bein'+n, h), C((.10, s*.36, 1.22), (.40, s*.44, 1.02), .155, .15, 'arm'+n, g), E((.49, s*.44, .99), (.06, .09, .09), 'arm'+n, h)]
    m.blob(P, k=.09, res=.022, kc=.03, m=1, hs=.7)
    [eye(m, (.315, s*.125, 1.775), .050, 'head', '#ffd0dc') for s in (1, -1)]; m.ball((.475, 0, 1.665), (.045, .065, .045), d, 'head', m=1, seg=12); [m.tube([(.33, s*.05, 1.86), (.345, s*.13, 1.87), (.29, s*.20, 1.845)], .026, d, 'head', seg=7) for s in (1, -1)]
    [m.lathe([(.022, 0), (0, -.07)][::-1], '#ffe0ea', 'head', (.405, y, 1.555), seg=7) for y in (-.08, .08)]
    # Verschluckt: Kompass und Knoepfe, von innen angeleuchtet, dazu Luftblasen als Glanzpunkte
    m.lathe([(0, 0), (.085, 0), (.095, .02), (.085, .04), (0, .04)], '#e8c070', 'hips', (.475, .09, .84), (0, 80, 14), m=1, seg=20); m.ball((.475, -.13, .72), (.03, .045, .045), '#e8c070', 'hips', m=1, seg=10); m.ball((.44, -.05, 1.01), (.03, .035, .035), '#d9d2c4', 'hips', seg=10)
    R = m.rng
    for _ in range(20): a, z = R.uniform(-1.2, 1.2), R.uniform(.45, 1.15); m.ball((.41*math.cos(a)+.05, .46*math.sin(a), z), R.uniform(.010, .024), '#ffc4d4', 'hips', m=2, seg=8)
    # Zieht Faeden, wo er steht
    for k in range(9): a = k*.7; m.tube([(.42*math.cos(a), .46*math.sin(a), .22+.04*math.sin(k*3)), (.50*math.cos(a), .54*math.sin(a), .06), (.62*math.cos(a), .66*math.sin(a), .0)], [.035, .018, .03], g, 'root', m=1, seg=7)
    return m
def gummi_b():
    # Wabbeln: Rumpf wird abwechselnd breit und hoch
    r = lambda t: {'hips': (2*S(t), 0, 4*S(t, .1), 0, 0, -.02+.03*S(2*t), 1+.025*S(2*t)), 'chest': (-3*S(t, .1), 3*S(2*t, .2), 0, 0, 0, .02*S(2*t, .15), 1-.02*S(2*t, .15)), 'head': (4*S(t, .25), 4*S(2*t, .3), 6*S(t, .4), 0, 0, .02*S(2*t, .3)), 'ohrL': (6*S(2*t, .4), 0, 0), 'ohrR': (-6*S(2*t, .4), 0, 0), 'armL': (5*S(t), 5*S(2*t), 0), 'armR': (5*S(t), 5*S(2*t, .2), 0), 'kiefer': (0, 5+5*S(t), 0)}
    aus = {'hips': (0, -10, 0, -.18, 0, -.10, .96), 'chest': (0, -20, 0, -.05, 0, .06, 1.04), 'head': (0, -14, 0, -.04, 0, .10, 1.04), 'kiefer': (0, 24, 0), 'armL': (30, -120, 0), 'armR': (-30, -120, 0), 'beinL': (0, -12, 0), 'beinR': (0, 10, 0)}
    zu = {'root': (0, 0, 0, .30, 0, 0), 'hips': (0, 22, 0, .10, 0, -.06, 1.06), 'chest': (0, 30, 0, .06, 0, -.10, 1.04), 'head': (0, -18, 0, .08, 0, -.06, .98), 'kiefer': (0, 6, 0), 'armL': (-14, 10, -30), 'armR': (14, 10, 30), 'beinL': (0, 24, 0), 'beinR': (0, 28, 0)}
    w = {'hips': (0, -8, 0, -.14, 0, -.05, 1.08), 'chest': (0, -14, 12, 0, 0, -.06, 1.02), 'head': (12, -26, -14, -.08, 0, -.04, .97), 'kiefer': (0, 20, 0), 'armL': (24, -40, 0), 'armR': (-24, -30, 0)}
    return r, lambda t: keys([(0, r(0)), (.40, aus), (.57, zu), (.76, zu), (1, r(0))], t), lambda t: keys([(0, w), (1, {'hips': (0, 0, 0, 0, 0, .03, .98), 'chest': (0, 4, 0, 0, 0, .03), 'head': (0, 6, 0, 0, 0, .04)})], t), lambda t: keys([(0, w), (.45, {'hips': (0, -10, 0, -.1, 0, -.10, 1.10), 'chest': (0, -10, 0, 0, 0, -.18, 1.06), 'head': (10, 10, 0, 0, 0, -.14), 'armL': (20, 30, 0, 0, .1, -.2), 'armR': (-20, 30, 0, 0, -.1, -.2)}), (1, {'hips': (0, 0, 0, 0, 0, -.10, 1.16), 'chest': (0, 4, 0, .05, 0, -.42, 1.06), 'head': (22, 16, 10, .10, .06, -.34, .96), 'kiefer': (0, 10, 0), 'armL': (20, 40, 0, .05, .14, -.06), 'armR': (-20, 40, 0, .05, -.14, -.06), 'beinL': (16, 0, 14, .06, .12, 0), 'beinR': (-16, 0, -14, .06, -.12, 0)})], t)

# ---------------------------------------------------------------- Nussknacker
def nussknacker():
    """Lebensgross, Lack abgeplatzt. Knackt laengst keine Nuesse mehr."""
    m = Model(); B = m.bone; B('root', None, 0, 0, 0); B('hips', 'root', 0, 0, 1.05); B('chest', 'hips', 0, 0, 1.25); B('head', 'chest', .02, 0, 1.96); B('kiefer', 'head', .02, 0, 2.06); B('hebel', 'head', -.24, 0, 2.02)
    for s, n in ((1, 'L'), (-1, 'R')): B('bein'+n, 'hips', 0, s*.17, 1.02); B('arm'+n, 'chest', 0, s*.40, 1.80); B('fore'+n, 'arm'+n, .04, s*.50, 1.40)
    B('saebel', 'foreR', .20, -.54, 1.10); ro, bl, we, go, ha, sw = '#8e2438', '#2c2d52', '#e6dccb', '#d0a24a', '#c99a76', '#1a161c'
    m.lathe([(0, 1.02), (.27, 1.02), (.29, 1.10), (.30, 1.24), (.33, 1.5), (.37, 1.72), (.33, 1.86), (.16, 1.92), (0, 1.92)], ro, 'chest', seg=34, hs=.8, wob=.01); m.lathe([(.305, 1.13), (.325, 1.14), (.325, 1.25), (.31, 1.26)], sw, 'chest', seg=34); m.quader((.325, 0, 1.195), (.02, .085, .07), go, 'chest', p=9, seg=14)
    for i, z in enumerate((1.36, 1.50, 1.64)): m.tube([(.30, -.17-.02*i, z+.02), (.345+.012*i, 0, z-.02), (.30, .17+.02*i, z+.02)], .022, go, 'chest', m=1, seg=7); [m.ball((.30, s*(.18+.02*i), z+.02), .035, go, 'chest', m=1, seg=10) for s in (1, -1)]
    m.lathe([(.18, 1.88), (.24, 1.90), (.235, 1.97), (.17, 1.98)], go, 'chest', m=1, seg=28)
    for s, n in ((1, 'L'), (-1, 'R')):
        m.lathe([(.0, 0), (.13, .0), (.125, .42), (.145, .46), (.13, .49), (.135, .98), (0, 1.02)], bl, 'bein'+n, (0, s*.17, .08), seg=22); m.lathe([(0, .0), (.150, 0), (.150, .44), (.165, .46), (.155, .50), (0, .50)], sw, 'bein'+n, (0, s*.17, .05), m=1, seg=22); m.blob([C((.02, s*.17, .10), (.20, s*.19, .08), .11, .10, 'bein'+n, sw)], m=1); m.tube([(.0, s*.302, .60), (.0, s*.305, 1.0)], .016, go, 'bein'+n, m=1, seg=5)
        m.lathe([(0, .10), (.12, .09), (.20, .05), (.21, 0), (.19, -.02), (0, -.02)], go, 'arm'+n, (0, s*.41, 1.84), (s*-14, 0, 0), m=1, seg=24); [m.tube([(.20*math.cos(a), s*.42+.17*math.sin(a), 1.83), (.205*math.cos(a), s*.43+.18*math.sin(a), 1.70)], .016, go, 'arm'+n, seg=5, n=4) for a in np.linspace(0, 6.283, 15)[:-1]]
        m.tube([(0, s*.41, 1.80), (.02, s*.47, 1.60), (.04, s*.50, 1.40)], [.105, .10, .09], ro, 'arm'+n, seg=14); m.ball((.04, s*.50, 1.40), .10, ro, 'fore'+n, seg=14); m.tube([(.04, s*.50, 1.40), (.12, s*.53, 1.20)], [.088, .095], ro, 'fore'+n, seg=14); m.lathe([(.095, 0), (.118, .01), (.118, .07), (.095, .08)], go, 'fore'+n, (.115, s*.527, 1.17), (0, 22, 0), m=1, seg=18); m.blob([E((.18, s*.54, 1.09), (.085, .075, .085), 'fore'+n, ha)], res=.016)
    # Kopf: Block mit riesigem Hebelkiefer, zwei Reihen Zaehne, weisser Backenbart
    m.blob([E((.02, 0, 2.30), (.25, .265, .28), 'head', ha), E((.02, 0, 2.12), (.225, .25, .16), 'head', ha), E((.28, 0, 2.26), (.075, .055, .085), 'head', '#b5715a'), E((.22, 0, 2.05), (.20, .165, .085), 'head', ha, cut=1)], k=.04, res=.016)
    m.quader((.155, 0, 1.985), (.125, .155, .085), ha, 'kiefer', rau=.01, p=6); m.quader((.255, 0, 2.105), (.03, .145, .040), '#efe6cf', 'head', rau=.0, p=8, seg=14); m.quader((.262, 0, 2.040), (.022, .135, .035), '#efe6cf', 'kiefer', rau=.0, p=8, seg=14); [m.tube([(.29, y, 2.07), (.29, y, 2.14)], .007, '#3a2418', 'head', seg=4, n=3) for y in np.linspace(-.11, .11, 6)]; [m.tube([(.288, y, 2.01), (.288, y, 2.07)], .007, '#3a2418', 'kiefer', seg=4, n=3) for y in np.linspace(-.10, .10, 5)]
    for s in (1, -1):
        eye(m, (.235, s*.105, 2.345), .048, 'head', '#ff9ec0'); m.tube([(.25, s*.03, 2.40), (.285, s*.11, 2.445), (.20, s*.20, 2.41)], [.022, .034, .016], sw, 'head', seg=7); m.blob([C((.275, s*.02, 2.185), (.255, s*.14, 2.165), .042, .036, 'head', sw), C((.255, s*.14, 2.165), (.20, s*.27, 2.27), .034, .010, 'head', sw)], k=.02, res=.013)
        m.blob([E((.0, s*.235, 2.14), (.12, .06, .19), 'head', we, fur=.10, flow=(0, s*.3, -1))], res=.018, dens=420); m.ball((.225, s*.185, 2.205), (.03, .05, .05), '#c8545a', 'head', seg=10)
    m.blob([C((.24, 0, 1.92), (.27, 0, 1.74), .10, .03, 'kiefer', we, fur=.13, flow=(.2, 0, -1))], res=.018, dens=460); m.tube([(-.20, 0, 2.06), (-.36, 0, 1.86), (-.40, 0, 1.50)], [.05, .045, .055], '#5c3a24', 'hebel', seg=8)
    # Baerenfellmuetze mit Zuckerstangenkordel
    m.lathe([(.265, 0), (.29, .02), (.30, .22), (.31, .42), (.25, .56), (0, .60)], sw, 'head', (0, 0, 2.46), (0, -5, 0), seg=34, wob=.02); m.lathe([(.272, 0), (.305, .01), (.31, .07), (.28, .08)], go, 'head', (0, 0, 2.45), (0, -5, 0), m=1, seg=34); m.lathe([(0, 0), (.09, .02), (.10, .09), (.0, .16)], ro, 'head', (.27, 0, 2.62), (0, 80, 0), m=1, seg=18); m.tube([(.29, .13, 2.50), (.33, 0, 2.47), (.29, -.13, 2.50)], .02, go, 'head', m=1, seg=6)
    # Abgeplatzter Lack
    R = m.rng; [m.ball((.335*math.cos(a), .335*math.sin(a), z), (.03, .03, R.uniform(.015, .04)), '#5c3a24', 'chest', seg=8) for a, z in zip(R.uniform(-1.4, 1.4, 9), R.uniform(1.30, 1.72, 9))]
    # Zuckerstange als Saebel, vorn zur Klinge gelutscht
    q = V(.20, -.54, 1.09); m.tube([q+V(0, 0, -.30), q+V(0, 0, 0), q+V(0, 0, .75), q+V(.03, 0, 1.20), q+V(.13, 0, 1.55)], [.05, .05, .052, .042, .004], '#eee6e4', 'saebel', n=60, seg=12); m.tube([q+V(.045*math.cos(a), .045*math.sin(a), -.28+a*.040) for a in np.linspace(0, 34, 110)], .019, '#c8324e', 'saebel', n=220, seg=5); m.tube([q+V(0, 0, -.28), q+V(-.02, 0, -.40), q+V(-.14, 0, -.42), q+V(-.18, 0, -.30)], .05, '#eee6e4', 'saebel', seg=10); m.lathe([(.05, 0), (.14, .01), (.14, .04), (.05, .05)], go, 'saebel', q+V(0, 0, .10), m=1, seg=20)
    return m
def nussknacker_b():
    r = lambda t: {'chest': (0, 1.5*S(t), 3*S(t, .1), 0, 0, .006*S(t)), 'head': (0, 0, 10*round(S(t, .2)), 0, 0, 0), 'kiefer': (0, 7+7*S(2*t), 0, 0, 0, -.03-.03*S(2*t)), 'hebel': (0, -8-8*S(2*t), 0), 'armR': (0, 2*S(t), 0), 'armL': (0, -5*S(t), 0)}
    aus = {'hips': (0, -5, 0, -.06), 'chest': (0, -10, 32), 'head': (0, 6, -24), 'kiefer': (0, 20, 0, 0, 0, -.10), 'hebel': (0, -26, 0), 'armR': (0, -150, -10), 'foreR': (0, -20, 0), 'saebel': (0, -20, 0), 'armL': (0, 24, 0), 'beinR': (0, 14, 0), 'beinL': (0, -16, 0)}
    zu = {'root': (0, 0, 0, .26), 'hips': (0, 10, 0, .04, 0, -.05), 'chest': (0, 24, -26), 'head': (0, -10, 20), 'kiefer': (0, 0, 0), 'armR': (0, -34, 6), 'foreR': (0, 6, 0), 'saebel': (0, 74, 0), 'armL': (0, 40, 0), 'beinL': (0, -34, 0), 'beinR': (0, 26, 0)}
    w = {'hips': (0, -8, 0, -.10), 'chest': (0, -12, -14), 'head': (8, -20, 34), 'kiefer': (0, 26, 0, 0, 0, -.12), 'hebel': (0, -34, 0), 'armL': (34, -20, 0), 'armR': (-20, 14, 0), 'beinR': (0, 12, 0)}
    return r, lambda t: keys([(0, r(0)), (.42, aus), (.58, zu), (.76, zu), (1, r(0))], t), lambda t: keys([(0, w), (1, {'chest': (0, 3, 0), 'head': (0, 0, -10)})], t), lambda t: keys([(0, w), (.4, {'root': (0, -30, 0, -.2, 0, .04), 'head': (0, -10, 60), 'kiefer': (0, 34, 0, .04, 0, -.16), 'armL': (50, -30, 0), 'armR': (-40, -30, 0)}), (1, {'root': (0, -86, 0, -.45, 0, .20), 'head': (0, 0, 80, .10, .10, .20), 'kiefer': (0, 50, 0, .20, .1, 0), 'armL': (70, 0, 0, 0, .15, 0), 'armR': (-60, -20, 0, 0, -.2, 0), 'saebel': (0, 30, 40), 'beinL': (10, -14, 0), 'beinR': (-14, -34, 0, 0, -.05, 0)})], t)
