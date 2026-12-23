"""Zweite Etappe, das Scherbenschloss: Bissiger Apfel, Kerzendiener, Hohler Ritter, Spiegelkoenigin und ihr Spiegel. Gleicher Baukasten wie figuren.py."""
from kit import *
from figuren import eye, keys, S
SI, GL = '#b9c6d6', '#a9e4ff'
ring = lambda c, r, ax='z', n=17, ry=None, a0=0, a1=6.2832: [V(*c)+(V(r*math.cos(a), (ry or r)*math.sin(a), 0) if ax == 'z' else V(0, r*math.cos(a), (ry or r)*math.sin(a))) for a in np.linspace(a0, a1, n)]

# ---------------------------------------------------------------- Bissiger Apfel
def apfel():
    m = Model(); B = m.bone; B('root', None, 0, 0, 0); B('body', 'root', 0, 0, .30); B('deckel', 'body', -.34, 0, .56); B('wurm', 'deckel', .05, .02, 1.05); B('wkopf', 'wurm', .10, .02, 1.34); B('blatt', 'deckel', -.06, 0, 1.06)
    for s, n in ((1, 'L'), (-1, 'R')): B('bein'+n, 'root', 0, s*.16, .24)
    ro, r2, fl, br = '#c2203a', '#8f1430', '#f0e2b4', '#5a3a24'; k = lambda a, z: 1+.045*np.cos(a*5)
    un = [(0, .20), (.16, .185), (.30, .23), (.41, .34), (.455, .47), (.46, .555)]; ob = [(.46, .565), (.475, .66), (.45, .80), (.36, .92), (.22, .985), (.10, .965), (0, .90)]
    m.lathe(un, r2, 'body', seg=60, rf=k, m=0); m.lathe([(.455, .555), (.40, .55), (.30, .47), (0, .42)], fl, 'body', seg=40); m.lathe(ob, ro, 'deckel', seg=60, rf=k); m.lathe([(0, .74), (.30, .70), (.40, .60), (.462, .565)], '#d8a890', 'deckel', seg=40)
    for i in range(13):
        a = math.radians(-96+16*i); c, s = math.cos(a), math.sin(a); h = .11+.035*(i % 2); m.lathe([(.042, 0), (.034, h*.5), (0, h)], '#fbf3dc', 'body', (.415*c, .415*s, .545), seg=7); m.lathe([(.040, 0), (.032, -h*.5), (0, -h*1.05)][::-1], '#fbf3dc', 'deckel', (.425*c, .425*s, .585), seg=7)
    m.blob([E((.22, 0, .50), (.20, .13, .035), 'body', '#b8405a')], res=.02)
    for y, r in ((.17, .085), (-.16, .10)): eye(m, (.425, y, .80), r, 'deckel', '#ffe25e', d=(1, y*.5, -.12))
    for y, a in ((.17, .10), (-.16, -.10)): m.tube([(.47, y-.12, .90+a*.55), (.53, y, .90), (.47, y+.12, .90-a*.55)], .032, r2, 'deckel', seg=7)
    m.tube([(-.05, -.04, .90), (-.07, -.05, 1.06), (-.16, -.06, 1.19)], [.03, .026, .036], br, 'deckel', wob=.1); f = lambda u, v: (-.07-.40*u, -.04+(v-.5)*.24*np.sin(np.pi*np.clip(u, .02, 1))**.8, 1.08+.20*np.sin(u*2.6)+.05*np.abs(v-.5)*2); m.cloth(f, '#5f9a4e', lambda u, v: {'blatt': 1+0*u}, nu=22, nv=9)
    m.tube([(.07, .03, .92), (.03, .03, 1.08), (.12, .03, 1.20), (.10, .03, 1.34), (.20, .03, 1.42)], [.062, .062, .058, .054, .05], '#a9d27a', None, bones=['deckel', 'wurm', 'wurm', 'wkopf', 'wkopf'], n=30, seg=12, wob=.05); m.ball((.22, .03, 1.44), (.075, .068, .07), '#b8de8a', 'wkopf'); [eye(m, (.27, .03+s*.04, 1.475), .024, 'wkopf', '#fff6d0') for s in (1, -1)]; m.lathe([(.062, 0), (.055, .015), (.045, .015), (.043, .10), (0, .10)], '#2a2430', 'wkopf', (.20, .03, 1.50), (0, -8, 0), seg=16)
    for s, n in ((1, 'L'), (-1, 'R')): m.tube([(0, s*.16, .27), (.05, s*.19, .16), (.0, s*.19, .06)], .036, br, 'bein'+n); m.blob([C((-.02, s*.19, .05), (.17, s*.21, .045), .06, .065, 'bein'+n, '#3a2a3e')], res=.018)
    return m
def apfel_b():
    r = lambda t: {'body': (4*S(t), 0, 3*S(t, .2), 0, 0, .025*abs(S(t))), 'deckel': (0, -7-7*S(2*t), 0), 'wurm': (0, 10*S(t), 14*S(t, .2)), 'wkopf': (0, -14*S(t, .1), 20*S(t, .3)), 'blatt': (0, 8*S(t, .4), 0), 'beinL': (0, 14*S(t), 0), 'beinR': (0, -14*S(t), 0)}
    aus = {'root': (0, -14, 0, -.12, 0, 0), 'deckel': (0, -52, 0), 'wurm': (0, -20, 0), 'beinL': (0, 20, 0), 'beinR': (0, 20, 0), 'blatt': (0, 25, 0)}; zu = {'root': (0, 24, 0, .22, 0, .10), 'deckel': (0, 5, 0), 'wurm': (0, 42, 0), 'wkopf': (0, 25, 0), 'beinL': (0, 50, 0), 'beinR': (0, 40, 0), 'blatt': (0, -30, 0)}
    an = lambda t: keys([(0, {}), (.36, aus), (.5, {**aus, 'root': (0, 12, 0, .12, 0, .16), 'deckel': (0, -58, 0)}), (.6, zu), (.74, zu), (1, {})], t); w = {'root': (0, -22, 0, -.10, 0, .05), 'deckel': (0, -34, 0), 'wurm': (10, -46, 0), 'wkopf': (0, -30, 0), 'beinL': (0, -30, 0), 'beinR': (0, -10, 0)}
    return r, an, lambda t: keys([(0, w), (1, {'deckel': (0, -10, 0), 'wurm': (0, 14, 0)})], t), lambda t: keys([(0, w), (.45, {'root': (0, -80, 0, -.25, 0, .42), 'deckel': (0, -60, 0), 'wurm': (0, -40, 0)}), (1, {'root': (20, -172, 0, -.35, 0, .98), 'deckel': (0, -64, 0), 'wurm': (0, 60, 0, 0, 0, -.1), 'beinL': (0, 30, 0), 'beinR': (0, -20, 0)})], t)

# ---------------------------------------------------------------- Kerzendiener
def kerze():
    m = Model(); B = m.bone; B('root', None, 0, 0, 0); B('hips', 'root', 0, 0, .62); B('chest', 'hips', 0, 0, 1.05); B('head', 'chest', .02, 0, 1.52); B('flamme', 'head', .02, 0, 2.02)
    for s, n in ((1, 'L'), (-1, 'R')): B('bein'+n, 'hips', 0, s*.14, .60); B('arm'+n, 'chest', .02, s*.30, 1.40); B('fore'+n, 'arm'+n, .08, s*.46, 1.10)
    B('stab', 'foreR', .44, -.44, 1.10); wa, w2, fr, go, sw = '#e9dcc0', '#cdbb98', '#5a2f52', '#d0a24a', '#241d2c'
    m.blob([C((0, 0, .66), (0, 0, 1.0), .25, .25, 'hips', wa), C((0, 0, 1.0), (0, 0, 1.44), .255, .25, 'chest', wa), C((.01, 0, 1.48), (.02, 0, 1.92), .225, .20, 'head', wa), E((.02, 0, 1.97), (.16, .16, .08), 'head', '#fff0b8', cut=1)]+[C((.225*math.cos(a), .225*math.sin(a), 1.95), (.255*math.cos(a), .255*math.sin(a), 1.95-l), .045, .038, 'head', wa) for a, l in ((1.15, .16), (1.9, .34), (2.6, .42), (3.6, .26), (4.5, .40), (5.2, .14))], k=.045, res=.02, noise=(.006, 15))
    # Gesicht: Schlupflider, lange Wachsnase, beleidigter Mund
    m.blob([C((.20, 0, 1.76), (.40, 0, 1.64), .05, .05, 'head', w2), C((.39, 0, 1.64), (.42, 0, 1.55), .038, .018, 'head', w2)], k=.04, res=.015); [eye(m, (.195, s*.085, 1.80), .042, 'head', '#ffd98a') for s in (1, -1)]; [m.tube([(.20, s*.15, 1.835), (.245, s*.09, 1.85), (.23, s*.03, 1.825)], .024, w2, 'head', seg=7) for s in (1, -1)]; m.tube([(.20, -.08, 1.565), (.235, 0, 1.59), (.20, .08, 1.565)], .012, '#4a2030', 'head', seg=5)
    m.tube([(.02, 0, 1.94), (.03, 0, 2.02), (.05, 0, 2.07)], .014, sw, 'head', seg=5); m.lathe([(0, 0), (.075, .05), (.10, .13), (.075, .25), (.035, .37), (0, .47)], '#ffb648', 'flamme', (.03, 0, 1.99), m=2, seg=18, wob=.06); m.lathe([(0, 0), (.04, .04), (.05, .10), (.03, .19), (0, .26)], '#fff3c4', 'flamme', (.09, -.05, 2.0), m=2, seg=12)
    # Livree mit Frackschoessen
    def fr_(u, v): a = np.radians(17+326*u); r = .29+.13*v**1.6+.02*np.sin(a*7)*v; return r*np.cos(a)-.06*v, r*np.sin(a), 1.42-.98*v
    m.cloth(fr_, fr, lambda u, v: {'chest': np.clip(1.25-v*2, 0, 1), 'hips': np.clip(v*2-.25, 0, 1)}, nu=110, nv=34, hem=lambda u: np.where(np.abs(u-.5) < .36, .92-.05*np.cos((u-.5)*70), .52), cols=lambda u, v: np.where(((v < .05) | (u < .018) | (u > .982))[..., None], hexc(go), hexc(fr)))
    for z in (1.32, 1.18, 1.04): [m.ball((.262, s*.10, z), .022, go, 'chest', m=1, seg=8) for s in (1, -1)]
    m.blob([E((.25, s*.06, 1.425), (.03, .065, .042), 'chest', '#f4eee0', rot=(s*18, 0, 0)) for s in (1, -1)], res=.014, k=.02)
    for s, n, h in ((1, 'L', (.30, .40, 1.02)), (-1, 'R', (.42, -.44, 1.10))):
        e = (.08, s*.46, 1.10); m.blob([E((.02, s*.29, 1.40), (.11, .10, .10), 'arm'+n, fr), C((.02, s*.31, 1.38), e, .075, .062, 'arm'+n, fr), C(e, V(*h)*.8+V(*e)*.2, .062, .07, 'fore'+n, fr)], k=.04, res=.018); m.blob([E(h, (.055, .05, .05), 'fore'+n, '#f4eee0')]+[C(V(*h)+V(.02, -s*.02, k), V(*h)+V(.07, -s*.03, k*.9), .02, .015, 'fore'+n, '#f4eee0') for k in (-.035, 0, .035)], k=.02, res=.013)
        m.blob([C((0, s*.14, .62), (.02, s*.15, .30), .09, .07, 'bein'+n, w2), C((.02, s*.15, .32), (0, s*.15, .10), .062, .055, 'bein'+n, '#f4eee0'), C((-.02, s*.15, .06), (.20, s*.17, .05), .06, .05, 'bein'+n, sw)], k=.04, res=.018); m.ball((.13, s*.165, .11), (.03, .04, .02), go, 'bein'+n, m=1, seg=8)
    # Langer Kerzenloescher als Waffe
    q = V(.44, -.44, 1.10); m.tube([q+V(-.10, 0, -.78), q, q+V(.12, 0, .95), q+V(.24, 0, 1.18), q+V(.40, 0, 1.16)], [.022, .024, .022, .02, .02], go, 'stab', m=1, n=40); m.lathe([(.15, 0), (.155, .02), (.10, .16), (.045, .26), (0, .29)], SI, 'stab', q+V(.46, 0, .92), (0, -10, 0), m=1, seg=26); m.ball(q+V(-.11, 0, -.80), .045, go, 'stab', m=1)
    return m
def kerze_b():
    fl = lambda t: (9*S(3*t), 9*S(2*t, .2), 0, 0, 0, 0, 1+.10*S(4*t)); r = lambda t: {'hips': (0, 0, 0, 0, 0, .012*S(t)), 'chest': (0, 3*S(t), 4*S(t, .1)), 'head': (2*S(t, .2), -7+4*S(t, -.1), 9*S(t, .15)), 'flamme': fl(t), 'armL': (0, -10-4*S(t), 0), 'armR': (0, 3*S(t), 0), 'stab': (0, 8+3*S(t), 0)}
    aus = {'hips': (0, -8, 0, -.10), 'chest': (0, -16, 34), 'head': (0, 12, -26), 'armR': (0, -80, -30), 'foreR': (0, -40, 0), 'stab': (0, -10, 0), 'armL': (0, -40, 20), 'beinL': (0, -16, 0), 'beinR': (0, 18, 0), 'flamme': (0, 30, 0, 0, 0, 0, 1.2)}; zu = {'hips': (0, 16, 0, .24, 0, -.05), 'chest': (0, 20, -26), 'head': (0, -14, 18), 'armR': (0, -44, 20), 'foreR': (0, 6, 0), 'stab': (0, 76, 0), 'armL': (0, 50, 0), 'beinL': (0, -36, 0), 'beinR': (0, 34, 0), 'flamme': (0, -50, 0, 0, 0, 0, 1.5)}
    an = lambda t: keys([(0, r(0)), (.40, aus), (.58, zu), (.74, zu), (1, r(0))], t); w = {'hips': (0, -10, 0, -.08), 'chest': (0, -18, -14), 'head': (10, -22, 16), 'flamme': (0, 60, 0, 0, 0, 0, .7), 'armL': (30, -40, 0), 'armR': (-20, -20, 0), 'beinR': (0, 16, 0)}
    return r, an, lambda t: keys([(0, w), (1, {'chest': (0, 4, 0), 'head': (0, 6, 0)})], t), lambda t: keys([(0, w), (.45, {'root': (0, -34, 0, -.15, 0, .05), 'chest': (0, -14, 0), 'head': (0, -20, 0), 'flamme': (0, 40, 0, 0, 0, 0, .4), 'armL': (0, -100, 0), 'armR': (0, -90, 0)}), (1, {'root': (0, -87, 0, -.30, 0, .26), 'head': (0, -8, 20), 'flamme': (0, 0, 0, 0, 0, 0, .02), 'armL': (0, -130, 0), 'armR': (0, -60, 0), 'stab': (0, -40, 0), 'beinL': (0, -20, 0)})], t)

# ---------------------------------------------------------------- Hohler Ritter
def ritter():
    m = Model(); B = m.bone; B('root', None, 0, 0, 0); B('hips', 'root', 0, 0, 1.12); B('chest', 'hips', .02, 0, 1.42); B('head', 'chest', .08, 0, 2.18); B('visier', 'head', .08, 0, 2.40); B('cape', 'chest', -.2, 0, 1.9); B('busch', 'head', -.05, 0, 2.75)
    for s, n in ((1, 'L'), (-1, 'R')): B('bein'+n, 'hips', 0, s*.20, 1.06); B('knie'+n, 'bein'+n, .04, s*.22, .60); B('arm'+n, 'chest', .02, s*.50, 1.96); B('fore'+n, 'arm'+n, .06, s*.64, 1.52)
    B('axt', 'foreR', .44, -.56, 1.34); st, dk, go, tu = '#93a3b6', '#0b0a12', '#b98d44', '#6a2436'
    m.lathe([(.29, 0), (.33, .06), (.40, .26), (.43, .46), (.40, .62), (.26, .74), (.19, .76), (.17, .70), (0, .66)], st, 'chest', (.02, 0, 1.34), m=1, seg=48, rf=lambda a, z: 1+.10*np.maximum(np.cos(a), 0)**6); m.lathe([(0, 0), (.17, .0)], dk, 'chest', (.02, 0, 2.06), seg=20); m.tube(ring((.02, 0, 2.09), .20), .032, go, 'chest', m=1, n=40)
    for i, z in enumerate((1.34, 1.24, 1.14)): m.lathe([(.31+.03*i, .06), (.36+.035*i, -.02), (.35+.035*i, -.035)], st, 'hips', (.01, 0, z), m=1, seg=40)
    [m.blob([C((.05, s*.17, 1.12), (.09, s*.20, .86), .15, .11, 'hips', st)], res=.022, m=1) for s in (1, -1)]
    for s, n, h in ((1, 'L', (.30, .60, 1.26)), (-1, 'R', (.44, -.56, 1.34))):
        e = (.06, s*.64, 1.52); [m.lathe([(.0, .15), (.12, .12), (.20, .03), (.225, -.07), (.20, -.075)], st, 'arm'+n, (.02, s*(.47+.05*i), 2.00-.10*i), (s*-26, 0, 0), m=1, seg=30) for i in range(3)]
        m.blob([C((.02, s*.52, 1.86), e, .105, .09, 'arm'+n, st)], res=.02, m=1); m.ball(e, (.115, .10, .115), go, 'arm'+n, m=1); m.blob([C(V(*e)+V(.03, 0, -.03), V(*h)*.85+V(*e)*.15, .085, .12, 'fore'+n, st)], res=.02, m=1); m.blob([E(h, (.085, .075, .075), 'fore'+n, st)]+[C(V(*h)+V(.03, -s*.03, k), V(*h)+V(.10, -s*.05, k*.9), .028, .022, 'fore'+n, st) for k in (-.055, 0, .055)], k=.02, res=.015, m=1)
        m.blob([C((0, s*.20, 1.06), (.04, s*.22, .64), .15, .115, 'bein'+n, st)], res=.022, m=1); m.ball((.07, s*.22, .60), (.13, .125, .125), go, 'knie'+n, m=1); m.blob([C((.04, s*.22, .56), (.0, s*.22, .16), .115, .10, 'knie'+n, st), C((.0, s*.22, .09), (.34, s*.25, .06), .10, .05, 'knie'+n, st)], res=.022, m=1); m.plate([(-.03, .56), (.03, .56), (.02, .20), (-.02, .20)], .05, go, 'knie'+n, (.13, s*.22, 0), m=1)
    # Der Helm schwebt ueber dem leeren Kragen
    m.lathe([(.17, .0), (.215, .03), (.235, .20), (.235, .34), (.20, .46), (.11, .54), (0, .57)], st, 'head', (.07, 0, 2.22), m=1, seg=40); m.blob([E((.235, 0, 2.49), (.10, .175, .055), 'head', dk), E((.10, 0, 2.21), (.16, .16, .03), 'head', dk)], res=.018); m.tube([(.22, -.20, 2.435), (.325, 0, 2.425), (.22, .20, 2.435)], .03, go, 'visier', m=1); m.blob([C((.20, 0, 2.36), (.37, 0, 2.30), .15, .03, 'visier', st)], res=.02, m=1)
    [m.ball((.31, s*.075, 2.495), (.03, .034, .024), '#8fe6ff', 'head', m=2, seg=10) for s in (1, -1)]; [m.tube([(.30+.02*i, -.05, 2.335-.02*i), (.33+.02*i, .05, 2.335-.02*i)], .008, dk, 'visier', seg=4) for i in range(3)]; m.tube([(.20, 0, 2.72), (.05, 0, 2.80), (-.12, 0, 2.74)], .028, go, 'head', m=1)
    m.tube([(.02, 0, 2.79), (-.10, 0, 3.02), (-.34, 0, 2.98), (-.50, .02, 2.62)], [.06, .13, .12, .02], tu, None, bones=['head', 'busch', 'busch', 'busch'], n=36, seg=14, wob=.16, laengs=True)
    ho = lambda u: .82+.10*np.sin(u*29)+.08*np.sin(u*47+1); f = lambda u, v: (-.34-.10*np.sin(np.pi*u)-.24*v+.05*np.sin(u*19)*v, (u-.5)*(.82+.45*v), 2.04-1.86*v); m.cloth(f, tu, lambda u, v: {'chest': np.clip(1-v*2.2, 0, 1), 'cape': np.clip(v*2.2, 0, 1)}, nu=80, nv=40, hem=ho)
    q = V(.44, -.56, 1.34); m.tube([q+V(-.03, 0, -1.26), q, q+V(.05, 0, 1.70)], .032, '#6a4a34', 'axt', wob=.06); m.plate([(-.04, 1.18), (.12, 1.20), (.42, .98), (.50, 1.28), (.42, 1.62), (.12, 1.42), (-.04, 1.44)], .05, '#a9b8c8', 'axt', q+V(.03, 0, 0), (0, 0, -80), m=1); m.plate([(-.04, 1.24), (-.30, 1.33), (-.04, 1.40)], .05, '#a9b8c8', 'axt', q+V(.03, 0, 0), (0, 0, -80), m=1); m.lathe([(.05, 0), (.06, .06), (.03, .22), (0, .50)], '#c8d4e0', 'axt', q+V(.05, 0, 1.62), m=1, seg=10)
    return m
def ritter_b():
    r = lambda t: {'chest': (0, 2*S(t), 2*S(t, .1), 0, 0, .008*S(t)), 'head': (3*S(t, .1), 4*S(t, .2), 12*S(t, .3), 0, 0, .045+.035*S(t)), 'visier': (0, 3+4*S(2*t), 0), 'busch': (0, 7*S(t, .1), 0), 'cape': (0, 4*S(t, -.1), 0), 'armR': (0, 2*S(t), 0), 'armL': (0, -4*S(t), 0)}
    aus = {'hips': (0, -8, 0, -.08, 0, -.05), 'chest': (0, -18, 30), 'head': (0, 14, -22, -.05, 0, .08), 'armR': (0, -146, -16), 'foreR': (0, -34, 0), 'axt': (0, -26, 0), 'armL': (0, -110, -28), 'foreL': (0, -40, 0), 'cape': (0, 16, 0), 'beinR': (0, 18, 0), 'busch': (0, 20, 0)}
    zu = {'root': (0, 0, 0, .10), 'hips': (0, 22, 0, .12, 0, -.16), 'chest': (0, 36, -18), 'head': (0, -24, 14, .10, 0, .03), 'visier': (0, 30, 0), 'armR': (0, -38, 10), 'foreR': (0, 10, 0), 'axt': (0, 78, 0), 'armL': (0, -46, -10), 'foreL': (0, 0, 0), 'cape': (0, -40, 0), 'beinL': (0, -50, 0), 'knieL': (0, 36, 0), 'beinR': (0, 14, 0), 'knieR': (0, 20, 0), 'busch': (0, -46, 0)}
    an = lambda t: keys([(0, r(0)), (.42, aus), (.58, zu), (.76, zu), (1, r(0))], t); w = {'hips': (0, -8, 0, -.08), 'chest': (0, -20, -16), 'head': (20, -34, 26, -.16, .05, .16), 'visier': (0, -30, 0), 'armL': (30, -30, 0), 'armR': (-24, 10, 0), 'cape': (0, 18, 0), 'beinR': (0, 14, 0)}
    return r, an, lambda t: keys([(0, w), (1, {'chest': (0, 4, 0), 'head': (0, 6, -8, 0, 0, .06)})], t), lambda t: keys([(0, w), (.45, {'hips': (0, 0, 0, 0, 0, -.55), 'beinL': (0, -70, 0), 'knieL': (0, 130, 0), 'beinR': (0, -50, 0), 'knieR': (0, 130, 0), 'chest': (0, 14, 0), 'head': (60, -60, 40, -.4, .2, .25), 'armL': (0, 20, 0), 'armR': (0, 10, 0), 'axt': (0, 40, 0)}), (1, {'hips': (0, 70, 0, .1, 0, -.88), 'beinL': (20, -100, 0), 'knieL': (0, 40, 0), 'beinR': (-20, -60, 0), 'knieR': (0, 30, 0), 'chest': (0, 16, 20, .15), 'head': (100, 60, 40, .75, .5, -.35), 'armL': (40, -60, 0, .1, .2, 0), 'armR': (-30, -100, 0, .1, -.1, 0), 'axt': (0, 30, 40), 'cape': (0, 20, 0)})], t)

# ---------------------------------------------------------------- Spiegelkoenigin
def scherbe(m, p, d, L, w, bone, col=GL, mm=1, n=(0, 1, 0)):
    """Spitzer Splitter von p in Richtung d."""
    d = V(*d)/np.linalg.norm(d); s = np.cross(d, V(*n)); s /= np.linalg.norm(s)+1e-9; t = np.cross(s, d); p = V(*p); q = np.array([p-s*w*.6, p+d*L*.35-s*w, p+d*L, p+d*L*.45+s*w*.8, p+s*w*.5, p+d*L*.4+t*w*.35, p+d*L*.4-t*w*.35]); m.add(q, [(a, (a+1) % 5, 5) for a in range(5)]+[((a+1) % 5, a, 6) for a in range(5)], col, bone, np.linspace(0, .3, 7), mm)
def koenigin():
    m = Model(); B = m.bone; B('root', None, 0, 0, 0); B('hips', 'root', 0, 0, 1.45); B('saum', 'root', -.1, 0, .7); B('schlepp', 'saum', -.7, 0, .3); B('chest', 'hips', .0, 0, 1.75); B('head', 'chest', .05, 0, 2.42); B('haar', 'head', -.12, 0, 2.5); B('kragen', 'chest', -.06, 0, 2.28)
    for s, n in ((1, 'L'), (-1, 'R')): B('arm'+n, 'chest', .02, s*.22, 2.20); B('fore'+n, 'arm'+n, .10, s*.42, 1.82); B('hand'+n, 'fore'+n, .44, s*.40, 1.80); B('aerm'+n, 'fore'+n, .28, s*.42, 1.7)
    kl, k2, in_, sk, ha, ro = '#3b2a66', '#241a42', '#6d1f42', '#f0dfe0', '#191324', '#c81e3c'; W = lambda u, v: {'hips': np.clip(1.15-v*2.2, 0, 1), 'saum': np.clip(1-abs(v-.62)*2, .0, 1), 'schlepp': np.clip(v*2-1, 0, 1)*np.clip(-np.cos(2*np.pi*u)*1.4, 0, 1)}
    # Rock mit Schleppe, vorn offen, darunter ein heller Unterrock
    def rock(r1, z0, k, nf, sch, a0=0.): 
        def f(u, v): a = 2*np.pi*u+a0; r = np.interp(v, [0, .10, .45, 1], [.17, .27, .56*r1, .92*r1])*(1+k*np.sin(a*nf+v*1.5)*v**.6); b = np.clip(-np.cos(a), 0, 1); return r*np.cos(a)*(1+sch*b*v**2.2)-.05*v, r*np.sin(a), z0+(.012-z0)*v**(1+.25*b*sch)
        return f
    m.cloth(rock(.80, 1.56, .05, 14, .5), in_, W, nu=180, nv=46, cols=lambda u, v: np.where((np.abs((v*7+.25*np.sin(u*88)) % 1-.5) < .06)[..., None], hexc('#a88aa8'), hexc(in_)))
    g = rock(1.0, 1.62, .075, 11, .95); auf = lambda u, v: g(.085+.09*np.clip(v, 0, 1)**.8+u*(1-2*(.085+.09*np.clip(v, 0, 1)**.8)), v); m.cloth(auf, kl, lambda u, v: W(.1+.8*u, v), nu=220, nv=56, hem=lambda u: .955+.035*np.sin(u*61), cols=lambda u, v: np.where(((u < .016) | (u > .984) | (v > .92))[..., None], hexc(SI), np.where((np.sin(u*66)*np.sin(v*23) > .86)[..., None], hexc('#8fa6d0'), hexc(kl))))
    # Splitter am Saum
    for i in range(24):
        u = .04+.92*i/23; p = [float(q) for q in auf(np.array(u), np.array(.90))]; a = math.atan2(p[1], p[0]+.05); scherbe(m, p, (math.cos(a)*.8, math.sin(a)*.8, .55+.3*(i % 2)), .20+.09*(i % 3), .05, 'schlepp' if math.cos(a) < -.3 else 'saum', n=(-math.sin(a), math.cos(a), 0))
    m.blob([C((0, 0, 1.52), (0, 0, 1.66), .19, .155, 'hips', k2), C((0, 0, 1.66), (.02, 0, 2.02), .15, .20, 'chest', kl), E((.09, .085, 2.05), (.11, .10, .10), 'chest', kl), E((.09, -.085, 2.05), (.11, .10, .10), 'chest', kl), C((-.01, -.17, 2.22), (-.01, .17, 2.22), .085, .085, 'chest', kl), E((.05, 0, 2.17), (.12, .17, .09), 'chest', kl), C((.0, 0, 2.24), (.045, 0, 2.46), .065, .058, 'head', sk)], k=.05, res=.017)
    m.tube([(.215, 0, 1.52), (.19, 0, 1.74), (.225, 0, 1.94)], .016, SI, 'chest', m=1); [m.tube([(.17, s*.06, 1.66+.085*i), (.205, 0, 1.70+.085*i), (.17, -s*.06, 1.74+.085*i)], .008, SI, 'chest', m=1, seg=5) for i in range(3) for s in (1, -1)]; m.tube(ring((0, 0, 1.60), .185), .024, SI, 'hips', n=40, m=1); scherbe(m, (.20, 0, 1.63), (.25, 0, -1), .24, .06, 'hips', '#d8f4ff', 2); m.ball((.098, 0, 2.31), (.024, .034, .040), ro, 'chest', m=2, seg=10)
    # Kragen aus Spiegelscherben, faechert hinter dem Kopf auf
    for i in range(15):
        a = math.radians(-112+16*i); y, z = math.sin(a), math.cos(a); L = .50+.16*math.cos(a)+.08*(i % 2); scherbe(m, (-.10, .17*y, 2.27+.05*z), (-.30, y*.92, z*.95+.14), L, .085, 'kragen', ('#9fc4dc', '#c4dcec', '#7f9cc4')[i % 3], n=(1, 0, 0))
    # Kopf: schmales Gesicht, hohe Brauen, roter Mund
    m.blob([E((.05, 0, 2.62), (.140, .122, .165), 'head', sk), C((.09, 0, 2.55), (.115, 0, 2.475), .085, .045, 'head', sk), C((.165, 0, 2.625), (.222, 0, 2.575), .022, .016, 'head', sk), E((.168, .056, 2.635), (.030, .036, .020), 'head', '#2a1a34', cut=1), E((.168, -.056, 2.635), (.030, .036, .020), 'head', '#2a1a34', cut=1)], k=.032, res=.0095)
    for s in (1, -1): m.ball((.160, s*.056, 2.634), (.020, .030, .018), '#aef0ff', 'head', m=2, seg=10); m.tube([(.150, s*.110, 2.700), (.185, s*.062, 2.682), (.190, s*.025, 2.662)], [.005, .010, .006], ha, 'head', seg=5); m.tube([(.150, s*.100, 2.650), (.182, s*.056, 2.658), (.178, s*.022, 2.638)], [.004, .008, .004], ha, 'head', seg=5); m.tube([(.03, s*.125, 2.56), (.035, s*.135, 2.50), (.035, s*.133, 2.44)], [.012, .016, .004], '#d8f4ff', 'head', m=2, seg=6)
    m.tube([(.176, -.036, 2.527), (.196, 0, 2.533), (.176, .036, 2.527)], [.006, .017, .006], ro, 'head', seg=7)
    m.blob([E((-.02, 0, 2.68), (.175, .155, .175), 'head', ha), E((.12, 0, 2.60), (.125, .108, .17), 'head', ha, cut=1), C((-.10, 0, 2.70), (-.20, 0, 2.52), .14, .11, 'head', ha)], k=.05, res=.014)
    for i, (y, x1, z1) in enumerate(((.11, -.40, 1.42), (-.11, -.42, 1.36), (.04, -.50, 1.20), (-.04, -.48, 1.26), (.15, -.26, 1.60), (-.15, -.28, 1.55))): m.tube([(-.08, y*.8, 2.70), (-.24, y*1.3, 2.42), (-.30, y*1.6, 1.95), (x1, y*1.2, z1)], [.075, .085, .07, .012], ha, None, bones=['head', 'haar', 'haar', 'haar'], n=34, seg=10, wob=.14, laengs=True)
    [m.tube([(.10, s*.085, 2.80), (.075, s*.132, 2.66), (.06, s*.150, 2.44), (.09, s*.15, 2.26)], [.022, .026, .022, .005], ha, 'head', seg=8, laengs=True) for s in (1, -1)]
    # Krone aus Eis und Silber
    m.tube([(.03+.158*math.cos(a), .142*math.sin(a), 2.80+.02*math.cos(a)) for a in np.linspace(0, 6.283, 17)], .018, SI, 'head', n=40, m=1)
    for i in range(9): a = math.radians(-120+30*i); c, s = math.cos(a), math.sin(a); L = (.22, .34)[i % 2]+(.20 if i == 4 else 0); scherbe(m, (.03+.158*c, .142*s, 2.80), (c*.30, s*.30, 1), L, .036, 'head', '#d6eefa' if i % 2 else '#9fbcd8', n=(-s, c, 0))
    m.ball((.195, 0, 2.825), (.02, .028, .032), ro, 'head', m=2, seg=10)
    # Arme mit weiten Aermeln, lange Finger
    for s, n in ((1, 'L'), (-1, 'R')):
        e, h = V(.10, s*.42, 1.82), V(.44, s*.40, 1.80); m.blob([E((.0, s*.21, 2.20), (.10, .10, .11), 'arm'+n, kl), C((.02, s*.24, 2.18), e, .075, .06, 'arm'+n, kl), C(e, e*.3+h*.7, .058, .048, 'fore'+n, kl), C(e*.35+h*.65, h, .036, .03, 'fore'+n, sk)], k=.04, res=.015); [scherbe(m, (-.02, s*(.22+.05*i), 2.26-.03*i), (-.25, s*.55, 1), .26-.05*i, .045, 'arm'+n, SI) for i in range(3)]
        def ae(u, v, s=s): a = 2*np.pi*u; r = .06+.17*v**1.3; return .20+.20*v+r*np.cos(a)*.75-.10*v, s*.415+r*np.sin(a)*.5, 1.81-.62*v**1.2*(1-.45*np.cos(a))+r*.2
        m.cloth(ae, kl, lambda u, v, n=n: {'fore'+n: np.clip(1.1-v*1.3, 0, 1), 'aerm'+n: np.clip(v*1.3-.1, 0, 1)}, nu=60, nv=26, hem=lambda u: .93+.06*np.sin(u*38), cols=lambda u, v: np.where((v > .86)[..., None], hexc(SI), hexc(in_)))
        m.blob([E(h+V(.03, 0, 0), (.05, .034, .026), 'hand'+n, sk)]+[C(h+V(.05, s*k, .0), h+V(.165-abs(k)*.8, s*k*2.0, .02+abs(k)*.3), .014, .006, 'hand'+n, sk) for k in (-.028, -.010, .010, .028)]+[C(h+V(.03, -s*.03, .0), h+V(.09, -s*.065, .035), .013, .006, 'hand'+n, sk)], k=.014, res=.009)
    return m
def koenigin_b():
    r = lambda t: {'saum': (1.5*S(t, -.1), 1.5*S(t, .1), 2.5*S(t)), 'schlepp': (0, 0, 5*S(t, -.2)), 'chest': (0, -3+1.5*S(t), 3*S(t, .1), 0, 0, .012*S(t)), 'head': (3*S(t, .2), 3-2*S(t, .1), 8*S(t, .25)), 'haar': (0, 3*S(t, -.1), 2*S(t, .1)), 'kragen': (0, 0, 0, 0, 0, 0, 1+.02*S(t, .1)), 'armL': (0, 14+3*S(t), 16), 'foreL': (0, -36+4*S(t, .1), 0), 'handL': (0, 30+12*S(t, .2), 0), 'aermL': (0, 8*S(t, -.1), 0), 'armR': (0, 4+3*S(t, .3), -10), 'foreR': (0, -58+4*S(t, .4), 0), 'handR': (0, 40+10*S(t, .5), 0), 'aermR': (0, 30+8*S(t, .1), 0)}
    aus = {'hips': (0, -4, 0, -.05), 'chest': (0, -14, 22), 'head': (0, 14, -18), 'armR': (0, -60, -40), 'foreR': (0, -60, 0), 'handR': (0, 20, 0), 'aermR': (0, 80, 0), 'armL': (0, 20, 30), 'foreL': (0, -30, 0), 'haar': (0, 10, 0), 'schlepp': (0, 0, 8), 'kragen': (0, 0, 0, 0, 0, 0, 1.1)}; zu = {'hips': (0, 6, 0, .06), 'chest': (0, 12, -16), 'head': (0, -4, 12), 'armR': (0, -74, 8), 'foreR': (0, 4, 0), 'handR': (0, -20, 0), 'aermR': (0, 60, 0), 'armL': (0, -40, 40), 'foreL': (0, -30, 0), 'aermL': (0, 50, 0), 'haar': (0, -22, 0), 'schlepp': (0, 0, -8), 'kragen': (0, 0, 0, 0, 0, 0, 1.22), 'saum': (0, -4, 0)}
    an = lambda t: keys([(0, r(0)), (.40, aus), (.57, zu), (.80, zu), (1, r(0))], t); w = {'hips': (0, -8, 0, -.08), 'chest': (0, -22, -14), 'head': (12, -24, 16), 'haar': (0, 34, 0), 'armL': (0, -70, 50), 'foreL': (0, -40, 0), 'armR': (0, -50, -46), 'foreR': (0, -50, 0), 'aermR': (0, 50, 0), 'aermL': (0, 60, 0), 'schlepp': (0, 0, 10), 'kragen': (0, 0, 0, 0, 0, 0, .92)}
    return r, an, lambda t: keys([(0, w), (1, {**r(0), 'chest': (0, 2, 0), 'head': (0, 8, 0)})], t), lambda t: keys([(0, w), (.45, {'hips': (0, 0, 0, 0, 0, -.30), 'saum': (0, 0, 0, 0, 0, -.12, 1.08), 'chest': (0, -30, 10), 'head': (0, -34, 10), 'haar': (0, 40, 0), 'armL': (0, -120, 60), 'armR': (0, -120, -60)}), (1, {'hips': (0, 46, 0, .1, 0, -.86), 'saum': (0, 0, 0, 0, 0, -.42, 1.22), 'chest': (0, 34, 10), 'head': (0, 30, 20), 'haar': (0, -30, 0), 'armL': (0, -50, 30), 'armR': (0, -60, -20), 'kragen': (0, 0, 0, 0, 0, 0, .8)})], t)

# ---------------------------------------------------------------- Der Spiegel
def risse(n, seed=4):
    """Feste Sprungmuster: Stufe k zeigt die ersten k Sterne mit ihren Aesten."""
    R = np.random.default_rng(seed); Z = [(.18, 2.55), (-.26, 1.75), (.24, 1.40), (-.22, 2.80), (.02, 2.10), (.05, 1.05)]; out = []
    for cy, cz in Z[:n]:
        a0 = R.uniform(0, 6)
        for i in range(7):
            a = a0+i*.9+R.uniform(-.2, .2); L = R.uniform(.22, .62); P = [(cy, cz)]
            for j in range(4): a += R.normal(0, .22); P.append((P[-1][0]+math.cos(a)*L/4, P[-1][1]+math.sin(a)*L/4))
            out.append([p for p in P if (p[0]/.60)**2+((p[1]-1.95)/1.16)**2 < 1])
    return [p for p in out if len(p) > 1]
def spiegel(k):
    """k 0 bis 6: so viele Spruenge. k = 7: zerbrochen, nur Rahmen mit Zacken."""
    m = Model(); m.bone('root', None, 0, 0, 0); si, dk, R = '#a8b4c8', '#5a6482', m.rng; ov = lambda a, f=1., x=0.: (x, .66*f*math.cos(a), 1.95+1.24*f*math.sin(a))
    if k < 7:
        a = np.linspace(0, 2*np.pi, 60, endpoint=False); m.plate([(.62*math.cos(t), 1.95+1.19*math.sin(t)) for t in a], .03, '#22344e', 'root', m=0)
        for P in risse(k): m.tube([(.035, y, z) for y, z in P], [.013]*(len(P)-1)+[.004], '#e4f8ff', 'root', seg=4, m=2)
    else:
        for i in range(26): a = i*6.283/26+R.uniform(-.08, .08); p = V(*ov(a, .95)); scherbe(m, p, V(0, -math.cos(a), -1.5*math.sin(a))+V(0, *R.normal(0, .25, 2)), R.uniform(.12, .42), .09, 'root', '#7fa6c4', n=(1, 0, 0))
    m.tube([ov(t) for t in np.linspace(0, 6.283, 33)], .062, si, 'root', n=130, seg=12, m=1); m.tube([ov(t, .925, .03) for t in np.linspace(0, 6.283, 33)], .020, dk, 'root', n=110, seg=8, m=1); m.tube([ov(t, 1.085, -.01) for t in np.linspace(0, 6.283, 33)], .026, dk, 'root', n=110, seg=8, m=1)
    for i in range(20):  # Rankenwerk
        a = i*6.283/20; c, s = math.cos(a), math.sin(a); p = V(*ov(a, 1.07)); q = V(0, c, s*1.0); t = V(0, -s, c)*(1 if i % 2 else -1); L = .15+.05*(i % 2); m.tube([p, p+q*L*.7+t*L*.3, p+q*L+t*L*.9, p+q*L*.55+t*L*1.15, p+q*L*.45+t*L*.75], [.032, .028, .022, .016, .008], si, 'root', seg=7, m=1)
    for i in range(7): a = math.radians(54+12*i); p = V(*ov(a, 1.06)); scherbe(m, p, (0, math.cos(a)*.7, math.sin(a)+.3), .30+.10*(i % 2)+(.22 if i == 3 else 0), .06, 'root', '#d6eefa', n=(1, 0, 0))
    m.ball((.06, 0, 3.27), (.05, .075, .09), '#c81e3c', 'root', m=2, seg=12)
    # Der Spiegel hat Augenlider: ein hochmuetiges Gesicht im oberen Rahmen
    [m.ball((.075, s*.19, 3.17), (.03, .042, .020), '#aef0ff', 'root', m=2, seg=10) for s in (1, -1)]; [m.tube([(.08, s*.27, 3.20), (.10, s*.19, 3.235), (.10, s*.11, 3.185)], .015, dk, 'root', seg=6, m=1) for s in (1, -1)]
    for s in (1, -1): m.tube([(0, s*.70, 1.95), (-.02, s*.86, 1.3), (-.02, s*.70, .5), (-.02, s*.95, .06)], [.05, .06, .055, .05], si, 'root', n=36, m=1); m.ball((-.02, s*.98, .06), (.10, .08, .06), si, 'root', m=1); m.ball((-.0, s*.72, 1.95), .075, dk, 'root', m=1)
    m.tube([(-.02, -.72, .52), (-.02, 0, .62), (-.02, .72, .52)], .04, si, 'root', m=1); return m
