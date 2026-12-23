"""Kulissen im Gang des Scherbenschlosses (Kampf gegen Blaubart): Mauer, drei hohe Türen mit Riegeln, Wandleuchter. Der Boden kommt vom Schloss, Spiegel gibt es hier keine."""
from schlossraum import *
ST, HO, EI = '#4a4e66', '#3b2a2c', '#7f8798'
W, Z1, BR = 1.12, 3.05, 2.62  # halbe Türbreite, Kämpfer, halbe Breite eines Wandstücks
oben = lambda x, r=0: Z1+math.sqrt(max(0, (2*W+r)**2-(abs(x)+W)**2)) if abs(x) < W+r else 0
def mauer(m, offen, z2=7.0):
    """Quader im Verband, wo offen(x, z) wahr ist, bleibt frei."""
    R = m.rng; h = .60
    for j in range(int(z2/h)+1):
        x = -BR-(.45 if j % 2 else 0)
        while x < BR:
            w = R.uniform(.72, 1.05); a, b = max(-BR, x), min(BR, x+w); x += w
            if b-a < .12: continue
            z = (j+.5)*h; ec = [offen(q, z+d) for q in (a, (a+b)/2, b) for d in (-.2, .2)]
            if all(ec): continue
            if any(ec): # Stein bis an den Bogen kürzen
                s = [q for q in np.linspace(a, b, 21) if not offen(q, z)]
                if len(s) < 3: continue
                a, b = min(s), max(s)
            m.quader(((a+b)/2, .30+R.uniform(-.02, .02), z), ((b-a)/2-.012, .20, h/2-.012), hexc(ST)*R.uniform(.72, 1.08), 'root', p=9, seg=18, rau=.012)
    m.quader((0, .10, .16), (BR, .20, .17), hexc(ST)*.85, 'root', rau=.008) if not offen(0, .3) else [m.quader((s*(BR+W+.32)/2, .10, .16), ((BR-W-.32)/2, .20, .17), hexc(ST)*.85, 'root', rau=.008) for s in (-1, 1)]
def pfeiler(m, x):
    m.quader((x, .02, .30), (.34, .30, .30), ST, 'root', rau=.01); [m.tube([(x+d, -.06, .55), (x+d, -.06, 7.2)], .11, hexc(ST)*(1.12-.2*abs(d)), 'root', n=30, seg=12) for d in (-.17, 0, .17)]; m.quader((x, -.02, .66), (.30, .22, .07), ST, 'root', rau=.01)
def wand(seed=1):
    """Blinde Nische mit Behang, zwischen Halbsäulen."""
    m = M0(seed); m.rng = np.random.default_rng(seed); mauer(m, lambda x, z: False); pfeiler(m, -BR); B = [(x*.86, z) for x, z in bogenform(W, .9, Z1-.2)]; m.tube([(x, .06, z) for x, z in B[1:]]+[(-W*.86, .06, .9)], .09, hexc(ST)*1.15, 'root', n=80, seg=8)
    f = lambda u, v: ((u-.5)*1.5, -.02+.05*np.sin(u*26)+.03*np.sin(u*60), 4.0-2.9*v); m.cloth(f, '#1d2450', lambda u, v: {'root': 1+0*u}, nu=90, nv=34, hem=lambda u: .84+.10*np.sin(u*19+seed)+.06*np.sin(u*47), cols=lambda u, v: np.where(((np.abs(u-.5) > .43) | (v < .05))[..., None], hexc('#8a7038'), hexc('#1d2450'))); m.tube([(-.9, -.05, 4.02), (.9, -.05, 4.02)], .035, GO, 'root', m=1); return m
def tuerwand(seed=2):
    """Mauer mit Portal. Die Öffnung ist schwarz, davor liegt der Türflügel als eigenes Bild."""
    m = M0(seed); m.rng = np.random.default_rng(seed); mauer(m, lambda x, z: abs(x) < W+.12 and z < oben(x, .12)); pfeiler(m, -BR)
    m.plate(bogenform(W+.05, 0, Z1), .04, '#020206', 'root', (0, .42, 0), (0, 0, -90), m=2)
    for r, y, d, k in ((.10, .10, .11, 1.0), (.27, .0, .10, 1.25), (.42, -.06, .075, .9)): m.tube([(x*(W+r)/W, y, .1+(z)*(Z1+r*.9)/Z1) for x, z in bogenform(W, 0, Z1)[1:]]+[(-(W+r), y, .1)], d, hexc(ST)*k, 'root', n=110, seg=10)
    m.quader((0, -.08, .05), (W+.5, .36, .07), hexc(ST)*1.1, 'root', rau=.008); m.quader((0, -.16, oben(0, .30)+.10), (.17, .16, .26), hexc(ST)*1.3, 'root', rau=.01)
    return m
def tuer(grad):
    """Eichenflügel mit Bändern, Nägeln und Schloss. Angel links, öffnet nach vorn."""
    m = M0(7); m.rng = np.random.default_rng(7); m.bone('blatt', 'root', -W, .22, 0); R = m.rng; n = 7; b = 2*W/n
    for i in range(n):
        x = -W+(i+.5)*b; P = [(x-b/2+.012, .14)]+[(x+b/2-.012, .14)]+[(q, oben(q)-.02) for q in np.linspace(x+b/2-.012, x-b/2+.012, 5)]; m.plate(P, .13+.02*R.random(), hexc(HO)*R.uniform(.75, 1.25), 'blatt', (0, .22, 0), (0, 0, -90))
    for z in (.75, 2.55): # Bänder, die sich zur Mitte hin aufrollen
        m.tube([(-W, .12, z), (.55, .12, z)], .055, EI, 'blatt', m=1, n=30); [m.tube([(.45, .12, z), (.74, .11, z+s*.10), (.80, .11, z+s*.30), (.64, .11, z+s*.32)], .032, EI, 'blatt', m=1) for s in (-1, 1)]
        for x in (-.9, -.5, -.1, .3): m.ball((x, .08, z), .055, EI, 'blatt', m=1, seg=8)
    m.plate([(.66+.17*math.cos(a), 1.65+.30*math.sin(a)) for a in np.linspace(0, 6.283, 24, endpoint=False)], .05, EI, 'blatt', (0, .12, 0), (0, 0, -90), m=1); m.ball((.66, .07, 1.71), (.055, .03, .06), '#04040a', 'blatt', seg=10); m.plate([(.645, 1.70), (.675, 1.70), (.70, 1.50), (.62, 1.50)], .03, '#04040a', 'blatt', (0, .075, 0), (0, 0, -90))
    m.tube([(.66+.13*math.cos(a), .02, 2.12+.13*math.sin(a)) for a in np.linspace(0, 6.283, 13)], .03, EI, 'blatt', m=1, n=26); return m, {'blatt': (0, 0, -grad)}
def klammer():
    """Halterungen eines Riegels: eine am Türblatt, eine am Rahmen. Ursprung in der Mitte des Riegels."""
    m = M0(3); m.quader((-.20, .02, 0), (.09, .05, .17), hexc(EI)*.7, 'root', p=5, seg=16, rau=.01); m.quader((.40, .02, 0), (.10, .07, .19), hexc(EI)*.7, 'root', p=5, seg=16, rau=.01)
    for x in (-.20, .40): m.tube([(x, -.02, -.15), (x, -.17, -.10), (x, -.19, 0), (x, -.17, .10), (x, -.02, .15)], .038, EI, 'root', m=1)
    return m
def riegel():
    """Kurzer schwerer Schubriegel mit Griff."""
    m = M0(4); m.tube([(-.60, -.10, 0), (.60, -.10, 0)], .078, '#9aa4bc', 'root', m=1, n=24, seg=14); m.ball((-.62, -.10, 0), (.10, .11, .12), EI, 'root', m=1, seg=12); m.tube([(.10, -.12, 0), (.10, -.24, -.06), (.10, -.27, -.18)], .036, EI, 'root', m=1); m.ball((.10, -.27, -.21), .055, EI, 'root', m=1, seg=10); return m
def spalt():
    """Licht unter der Tür, leuchtet von selbst."""
    m = M0(1); m.add(np.array([(-W, .0, .10), (W, .0, .10), (W, .0, .19), (-W, .0, .19)], float), [(0, 1, 2), (0, 2, 3)], '#2a4cff', 'root', np.zeros(4), 2); return m
def leuchte():
    m = M0(6); m.lathe([(0, -.45), (.06, -.40), (.03, -.3), (.10, -.1), (.05, .02)], GO, 'root', (0, 0, 0), m=1, seg=16)
    for x in (-.30, 0, .30): x and m.tube([(0, -.02, -.3), (x*.7, -.1, -.34), (x, -.12, -.12), (x, -.12, 0)], .024, GO, 'root', m=1); kerzchen(m, (x, -.12 if x else 0, .02), .20+.06*(x == 0))
    return m
WINKEL = (0, 14, 34, 58, 84, 106)
DINGE = {'wand0': lambda: wand(1), 'wand1': lambda: wand(5), 'tuerwand0': lambda: tuerwand(2), 'tuerwand1': lambda: tuerwand(8), **{f'tuer{i}': (lambda g=g: tuer(g)) for i, g in enumerate(WINKEL)}, 'klammer': klammer, 'riegel': riegel, 'spalt': spalt, 'leuchte': leuchte, 'saeule0': lambda: saeule(1), 'saeule1': lambda: saeule(2, bruch=True), 'kandelaber': kandelaber, 'feuerstelle': SACHEN['feuerstelle']}
