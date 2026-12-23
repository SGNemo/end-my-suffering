"""Kulissen: Baeume, Straeucher, Graeser, Lager, Graeber, Ruine, Kraehen und der Boden. Gleicher Baukasten wie die Figuren."""
from kit import *
import zeichner as Z
def M0(seed): m = Model(); m.bone('root', None, 0, 0, 0); m.rng = np.random.default_rng(seed); return m
RI, RI2, NA, MO, ST = '#4e4350', '#6a5a5e', '#2f5e52', '#5e7d46', '#7c8296'
def ast(m, p, d, L, r, tief, krumm, col=RI):
    """Knorriger Ast, verzweigt sich selbst."""
    R = m.rng; P = [np.array(p, float)]; d = np.array(d, float); n = 5; D = []
    for i in range(n): d = d+R.normal(0, krumm, 3)+V(0, 0, .05 if tief > 0 else -.12); d /= np.linalg.norm(d); P.append(P[-1]+d*L/n); D.append(d.copy())
    m.tube(P, list(np.linspace(r, r*(.45 if tief else .08), n+1)), col, 'root', seg=9 if r > .06 else 6, n=16 if r > .05 else 9, wob=.16 if r > .06 else 0, laengs=r > .05, hs=1.1)
    if tief:
        for k in range(R.integers(2, 4)): i = R.integers(2, n+1) if k else n; q = R.normal(0, .55, 3); q[2] += .15; e = D[min(i, n-1)]+q; ast(m, P[i], e/np.linalg.norm(e), L*R.uniform(.5, .78), r*(.45+.25*(n-i)/n)*.95, tief-1, krumm*1.1, col)
def wurzeln(m, r, n, L, col=RI):
    for i in range(n): a = i*6.283/n+m.rng.uniform(-.3, .3); c, s = math.cos(a), math.sin(a); l = L*m.rng.uniform(.7, 1.3); m.tube([(0, 0, r*2.4), (c*r*.9, s*r*.9, r*1.0), (c*(r+l*.45), s*(r+l*.45), r*.25), (c*(r+l), s*(r+l), -.06)], [r*.62, r*.5, r*.28, .02], col, 'root', n=16, wob=.12, laengs=True)
def baum(seed, h=5.5, r=.34, neig=.1, loch=False):
    m = M0(seed); R = m.rng; x = neig; P = [(0, 0, -.1), (x*.3, 0, h*.16), (-x*.5, .1, h*.36), (x*.7, 0, h*.56)]; m.tube(P, [r*1.25, r*.92, r*.78, r*.62], RI, 'root', seg=26, n=44, wob=.13, laengs=True, hs=1.2); wurzeln(m, r*.9, 7, r*2.6)
    for i in range(5): z = R.uniform(.30, .56); s = 1 if i % 2 else -1; ast(m, (np.interp(z, [.16, .36, .56], [x*.3, -x*.5, x*.7]), 0, h*z), (s*R.uniform(.7, 1.2), R.uniform(-.5, .3), R.uniform(.35, .9)), h*R.uniform(.28, .40), r*R.uniform(.30, .44), 2, .22)
    ast(m, (x*.7, 0, h*.55), (x*.3, 0, 1), h*.36, r*.6, 3, .2)
    if loch:
        for y, z, a, b in ((-.14, .30, .10, .15), (.13, .305, .09, .13), (0, .215, .17, .10)): m.ball((x*0+y, -r*.80, h*z), (a, .05, b), '#050404', 'root', seg=14)
    for i in range(16): a = R.uniform(0, 6.28); z = R.uniform(.02, .25)*h; m.ball((r*.95*math.cos(a), r*.95*math.sin(a)-.02, z), (.10, .07, .05), MO, 'root', seg=8)
    return m
def tanne(seed, h=6.2, w=1.35):
    m = M0(seed); R = m.rng; m.tube([(0, 0, 0), (0, 0, h*.9)], [.17, .03], RI, 'root', wob=.1, laengs=True); n = 9
    for i in range(n):
        q = i/(n-1); z = h*(.10+.80*q**.92); rr = w*(1-q)**.82+.12; H = h*.20*(1-.45*q); s = 40; a = np.linspace(0, 6.283, s, endpoint=False); jj = 1+.16*np.sin(a*5+i*2)+.10*np.sin(a*9+i); f = []
        v = np.concatenate([np.c_[rr*k*jj*np.cos(a), rr*k*jj*np.sin(a), z+H*(1-k)**1.0-.16*k*k*(jj-.8)] for k in (1., .72, .42, .06)]); off = R.normal(0, .05, 2); v[:, :2] += off
        for k in range(3): j = np.arange(s); b = (j+1) % s; f += [np.stack([k*s+j, k*s+b, (k+1)*s+b], 1), np.stack([k*s+j, (k+1)*s+b, (k+1)*s+j], 1)]
        f = np.concatenate(f); N = vnormals(v, f); c = np.tile(hexc(NA)*(.45+.35*q), (len(v), 1)).astype(f32); W = np.ones((len(v), 1), f32); m.add(v, f, c, W, v[:, 2], 6)
        fl = np.c_[v[:, 0]-off[0], v[:, 1]-off[1], -.55*np.hypot(v[:, 0], v[:, 1])]; fl /= np.linalg.norm(fl, axis=1, keepdims=True)+1e-6; m.fur(v, f, N, np.tile(hexc(NA), (len(v), 1)).astype(f32), W, v[:, 2], np.full(len(v), .30-.10*q), fl, 105, lift=.30, width=.26, jit=.30)
    return m
def strauch(seed, s=1.):
    m = M0(seed); R = m.rng
    for i in range(9): a = R.uniform(0, 6.28); ast(m, (0, 0, 0), (math.cos(a)*.9, math.sin(a)*.5, R.uniform(.6, 1.3)), s*R.uniform(.7, 1.1), .035, 2, .28, RI2)
    return m
def halm(m, x, y, a, L, w, col, kn=.55):
    P = []; R = m.rng; b = R.uniform(-1, 1)
    for q in np.linspace(0, 1, 6): P.append((x+math.cos(a)*L*kn*q**1.8, y+math.sin(a)*L*kn*.5*q**1.8, L*(q-.22*q**3)))
    P = np.array(P); wd = w*np.array([.8, 1, .9, .7, .45, .04]); sd = V(-math.sin(a)*.4+.9, .1, .1); v = np.concatenate([P-sd*wd[:, None], P+V(0, -.4, 0)*wd[:, None], P+sd*wd[:, None]]); n = 6; f = []
    for k in range(5):
        for e in (0, n): f += [(e+k, e+n+k, e+n+k+1), (e+k, e+n+k+1, e+k+1)]
    m.add(v, f, hexc(col)*R.uniform(.7, 1.25), 'root', np.r_[np.ones(n), np.zeros(n), np.ones(n)]*.0+.5, 3)
def gras(seed, n=16, L=.62, col='#79b583', sp=.22):
    m = M0(seed); R = m.rng
    for i in range(n): a = R.uniform(0, 6.28); halm(m, R.normal(0, sp), R.normal(0, sp*.5), a, L*R.uniform(.5, 1.2), R.uniform(.016, .030), col, R.uniform(.25, .8))
    return m
def farn(seed):
    m = M0(seed); R = m.rng
    for i in range(8):
        a = i*.785+R.uniform(-.2, .2); L = R.uniform(.8, 1.15); P = [np.array([math.cos(a)*L*.8*q, math.sin(a)*L*.6*q, L*(.95*q-.75*q*q)]) for q in np.linspace(0, 1, 15)]; m.tube(P, [.014]*14+[.004], '#4d7a4a', 'root', seg=4, n=16)
        for k in range(1, 14):
            t = P[min(k+1, 14)]-P[k-1]; s_ = np.cross(t, (0, 0, 1)); s_ /= np.linalg.norm(s_); l = .24*math.sin(math.pi*(k/14)**.7)+.02
            for s in (1, -1): e = P[k]+s_*s*l+t*.6-V(0, 0, l*.25); c = (P[k]+e)/2+t*.35; m.add(np.array([P[k], c, e, P[k]+t*.4]), [(0, 1, 2), (0, 2, 3)], hexc('#4f8f58')*R.uniform(.8, 1.2), 'root', np.array([0, 1, .5, 1.]), 3)
    return m
def schilf(seed):
    m = M0(seed); R = m.rng
    for i in range(20): halm(m, R.normal(0, .3), R.normal(0, .14), R.uniform(0, 6.28), R.uniform(1.1, 2.1), .024, '#93ab74', R.uniform(.08, .35))
    for i in range(6): x, y, h, k = R.normal(0, .28), R.normal(0, .12), R.uniform(1.5, 2.3), R.normal(0, .18); m.tube([(x, y, 0), (x+k*.4, y, h*.6), (x+k, y, h)], .014, '#7a7a50', 'root', seg=5); m.tube([(x+k*.86, y, h*.88), (x+k, y, h), (x+k*1.12, y, h*1.13)], [.045, .055, .03], '#6a432c', 'root', seg=9, hs=3)
    return m
def pilze(seed, n=5, col='#b8485c'):
    m = M0(seed); R = m.rng
    for i in range(n):
        x, y, s = R.normal(0, .32), R.normal(0, .18), R.uniform(.45, 1.15); b = R.normal(0, .08); m.tube([(x, y, 0), (x+b*.5, y, .22*s), (x+b, y, .42*s)], [.075*s, .05*s, .06*s], '#d8cbb0', 'root', laengs=True); q = (x+b, y, .40*s); m.lathe([(.05*s, .02), (.27*s, -.03*s), (.31*s, .02*s), (.27*s, .13*s), (.15*s, .23*s), (0, .26*s)], col, 'root', q, (R.uniform(-9, 9), R.uniform(-9, 9), 0), seg=30, wob=.03)
        for k in range(7): a = k*2.4; r_ = (.10+.14*((k*3) % 7)/7)*s; m.ball((q[0]+r_*math.cos(a), q[1]+r_*math.sin(a), q[2]+.245*s-r_*r_*1.9/s), (.035*s, .035*s, .016*s), '#efe2c8', 'root', seg=8)
    return m
def stein(seed, s=1.):
    m = M0(seed); R = m.rng; [m.quader((R.normal(0, .3)*s, R.normal(0, .12)*s, .14*s), (R.uniform(.22, .42)*s, R.uniform(.2, .3)*s, R.uniform(.2, .36)*s), hexc(ST)*R.uniform(.8, 1), 'root', (R.uniform(-25, 25), R.uniform(-25, 25), R.uniform(0, 90)), p=3.2, rau=.06) for _ in range(4)]; return m
def grab(seed, art):
    m = M0(seed); R = m.rng; ne = (R.uniform(-7, 7), R.uniform(-6, 6), 90+R.uniform(-14, 14))
    if art == 0: pt = [(-.36, -.2), (.36, -.2), (.37, .75), (.30, .98), (.16, 1.12), (0, 1.17), (-.16, 1.12), (-.30, .98), (-.37, .75)]
    elif art == 1: pt = [(-.10, -.2), (.10, -.2), (.09, .62), (.36, .64), (.36, .84), (.09, .84), (.08, 1.24), (-.08, 1.24), (-.09, .84), (-.36, .84), (-.36, .64), (-.09, .62)]
    else: pt = [(-.34, -.2), (.34, -.2), (.35, .52), (.20, .70), (.12, .60), (-.02, .78), (-.16, .72), (-.35, .84)]
    m.plate(pt, .20, ST, 'root', rot=ne, hs=1.3); m.quader((0, 0, .04), (.50, .22, .09), hexc(ST)*.8, 'root')
    for i in range(3): m.tube([(-.18, -.115-.01*i, .74-.13*i), (.0, -.118-.01*i, .75-.13*i), (.16-.05*i, -.115-.01*i, .74-.13*i)], .010, '#16141c', 'root', seg=4)
    for i in range(26): z = R.uniform(0, .9); x = -.3+.18*math.sin(z*5)+R.normal(0, .07); m.ball((x, -.13, z), (.055, .02, .045), MO, 'root', seg=6)
    return m
def karren():
    m = M0(3); ho, pl, ei = '#8a5f3c', '#cfc0a0', '#6b6f78'
    for i in range(6): m.plate([(-1.35, -.045), (1.35, -.045), (1.35, .045), (-1.35, .045)], .06, hexc(ho)*(.85+.06*(i % 3)), 'root', (0, -.62, .68+.10*i), (0, 0, 90), hs=1.5)
    for i in range(8): m.plate([(-.62, -.03), (.62, -.03), (.62, .03), (-.62, .03)], .30, hexc(ho)*.8, 'root', (-1.2+.34*i, 0, .62), hs=.5)
    for x in (-1.35, 1.35):
        for i in range(6): m.plate([(-.62, -.045), (.62, -.045), (.62, .045), (-.62, .045)], .05, ho, 'root', (x, 0, .68+.10*i))
    for x in (-1.32, -.45, .45, 1.32): m.tube([(x, -.66, .60), (x, -.67, 1.30)], .045, ho, 'root', wob=.1)
    f = lambda u, v: ((v-.5)*2.9*(1+.03*np.sin(u*9)), -.66*np.cos(np.pi*u)*(1.03+.03*np.sin(v*25.1)), 1.18+(.98-.10*np.cos(v*4*2*np.pi)+.05*np.sin(v*9+u*4))*np.sin(np.pi*u)**.75)
    m.cloth(f, pl, lambda u, v: {'root': 1+0*u}, nu=70, nv=80, cols=lambda u, v: np.where(((np.abs(u-.30) < .09) & (np.abs(v-.62) < .07))[..., None], hexc('#a5574a'), hexc(pl)), along=True)
    for v in (.0, .25, .5, .75, 1): u = np.linspace(0, 1, 14); x, y, z = f(u, np.full(14, v)); m.tube(np.c_[x, y*1.01, z+.01], .026, '#6d5236', 'root', n=40)
    for x, s in ((-.85, 1), (.85, 1)):
        c = V(x, -.86, .52); a = np.linspace(0, 6.283, 17); m.tube([c+V(.50*math.cos(t), 0, .50*math.sin(t)) for t in a], .062, ho, 'root', n=60, seg=8, hs=2); m.tube([c+V(.55*math.cos(t), 0, .55*math.sin(t)) for t in a], .024, ei, 'root', n=60, seg=6, m=1)
        for t in range(8): t = t*.785+x; m.tube([c, c+V(.48*math.cos(t), 0, .48*math.sin(t))], [.045, .03], ho, 'root', seg=6)
        m.lathe([(.12, -.10), (.13, 0), (.09, .10), (0, .11)], ei, 'root', c, (90, 0, 0), m=1, seg=18)
        m.tube([c+V(.44*math.cos(t), .9, .44*math.sin(t)) for t in a], .06, hexc(ho)*.6, 'root', n=40, seg=6)
    m.tube([(1.35, -.3, .6), (2.0, -.3, .35), (2.5, -.32, .06)], .05, ho, 'root', wob=.1); m.lathe([(0, 0), (.24, 0), (.29, .18), (.27, .42), (.23, .44), (0, .42)], '#7a5638', 'root', (1.75, -.75, 0), seg=26, hs=1.4); m.lathe([(.285, .10), (.295, .13), (.285, .16)], ei, 'root', (1.75, -.75, 0), m=1); m.tube([(1.28, -.68, 1.25), (1.44, -.78, 1.36), (1.52, -.82, 1.30)], .02, ei, 'root', m=1)
    return m
def laterne():
    m = M0(1); mt = '#7a6a50'; m.tube([(0, 0, 0), (0, 0, -.12)], .010, mt, 'root', seg=5); L = V(0, 0, -.50); m.lathe([(.0, .40), (.03, .37), (.13, .29), (.145, .28)], mt, 'root', L, seg=6, m=1); m.lathe([(.14, 0), (.14, .04), (.10, .05)], mt, 'root', L, seg=6, m=1); m.lathe([(.0, .05), (.06, .07), (.07, .14), (.025, .23), (0, .26)], '#ffd98a', 'root', L, m=2)
    for i in range(6): a = i*math.pi/3; m.tube([L+V(.12*math.cos(a), .12*math.sin(a), .03), L+V(.12*math.cos(a), .12*math.sin(a), .29)], .012, mt, 'root', seg=4, n=2)
    return m
def pfahl(seed=2):
    m = M0(seed); m.tube([(0, 0, -.05), (.05, 0, 1.0), (-.03, 0, 2.05), (.06, 0, 2.7)], [.10, .08, .07, .05], RI2, 'root', wob=.14, laengs=True); m.tube([(-.02, 0, 2.45), (.3, 0, 2.62), (.62, 0, 2.52), (.70, 0, 2.36)], [.05, .04, .03, .014], RI2, 'root')
    for s, z, a in ((1, 1.65, -8), (-1, 1.35, 7)): m.plate([(-.05, -.11), (.72, -.10), (.92, .01), (.72, .11), (-.05, .10)], .05, '#8a6a48', 'root', (0, -.09, z), (0, 0, 90 if s < 0 else -90) if 0 else (a, 0, -90 if s > 0 else 90), hs=1.4)
    return m
def zaun(seed):
    m = M0(seed); R = m.rng
    for i in range(5): x = -1.1+.55*i; k = R.normal(0, .06); h = R.uniform(.7, 1.05); m.plate([(-.07, 0), (.07, 0), (.06, h), (0, h+.16), (-.07, h-.03)], .05, RI2, 'root', (x, 0, 0), (R.uniform(-9, 9), R.uniform(-8, 8), 90), hs=1.2)
    m.tube([(-1.25, -.04, .55), (.1, -.04, .60), (1.2, -.04, .42)], .035, RI2, 'root'); return m
def feuerstelle():
    m = M0(4); R = m.rng
    for i in range(11): a = i*.571; m.blob([E((.62*math.cos(a), .62*math.sin(a), .07), (R.uniform(.15, .21), R.uniform(.12, .18), R.uniform(.11, .16)), 'root', ST)], res=.025, noise=(.03, 9))
    for i in range(6): a = i*1.05+.3; m.tube([(.50*math.cos(a), .50*math.sin(a), .03), (.05*math.cos(a+.5), .05*math.sin(a+.5), .34)], [.085, .06], '#5a3a28', 'root', wob=.14, laengs=True)
    m.tube([(-1.5, -.75, .13), (-.7, -1.1, .13)], .15, '#6d5038', 'root', wob=.08, laengs=True, seg=14); return m
def bogen():
    """Verfallener Torbogen einer Kapelle."""
    m = M0(8); R = m.rng
    q = lambda x, z, w, h, d=.5, a=0: m.quader((x+R.normal(0, .02), R.normal(0, .02), z), (w/2, d/2, h/2), hexc(ST)*R.uniform(.72, 1.1), 'root', (R.uniform(-3, 3), a+R.uniform(-3, 3), R.uniform(-4, 4)))
    for s, n in ((-1, 7), (1, 5)):
        q(s*1.35, .10, .95, .28, .80)
        for i in range(n):
            if i % 2: q(s*1.35, .42+.36*i, .68, .35)
            else: q(s*1.35-.18, .42+.36*i, .33, .35); q(s*1.35+.17, .42+.36*i, .36, .35)
    q(-1.35, 2.98, .86, .20, .66)
    for i in range(6): a = math.radians(174-19*i); q(1.42*math.cos(a), 3.0+1.42*math.sin(a), .56, .44, .5, -math.degrees(a))
    for x, y, s in ((2.2, -.5, .4), (1.9, -1.0, .28), (-2.1, -.6, .3), (.5, -.8, .22)): m.quader((x, y, s*.45), (s*.8, s*.65, s*.5), ST, 'root', (12, 18, 30))
    for i in range(90): z = R.uniform(.1, 3.4); x = -1.45+.22*math.sin(z*3+i % 3*2)+R.normal(0, .06); m.ball((x, -.36+.03*R.random(), z), (.075, .03, .06), MO, 'root', seg=6)
    return m
def kraehe(k):
    """k: 0 sitzt, 1 sitzt mit gedrehtem Kopf, 2 bis 5 Fluegelschlag."""
    m = M0(1); B = m.bone; B('kopf', 'root', .12, 0, .30); B('fl', 'root', 0, .06, .24); B('fr', 'root', 0, -.06, .24); c = '#2a2b36'; f = k > 1; b = lambda *a: V(*a)
    m.blob([E((0, 0, .20), (.21, .10, .11), 'root', c, rot=(0, 24 if not f else 4, 0), fur=.07, flow=(-1, 0, -.4)), E((.17, 0, .33), (.085, .07, .075), 'kopf', c, fur=.03, flow=(-1, 0, 0)), C((-.14, 0, .13), (-.40, 0, .04), .055, .04, 'root', c, fur=.12, flow=(-1, 0, -.2))], k=.05, res=.016, dens=560); m.lathe([(.036, 0), (.026, .08), (0, .17)], '#8a6a3a', 'kopf', (.22, 0, .325), (0, 98, 0), seg=10)
    for s in (1, -1): m.ball((.21, s*.052, .355), .018, '#ffcf6a', 'kopf', m=2, seg=8); m.tube([(.02, s*.05, .12), (.05, s*.05, 0)], .012, '#5a4a3a', 'root', seg=4)
    for s, n in ((1, 'fl'), (-1, 'fr')):
        if not f: m.blob([E((-.06, s*.10, .21), (.23, .03, .09), n, c, rot=(0, 24, 0), fur=.12, flow=(-1, 0, -.4))], res=.016, dens=560)
        else:
            for i in range(9): q = i/8; r0 = V(.12-.16*q, s*(.06+.42*q), .25); t = V(-.34-.02*i, s*(.10+.52*q)+s*.0, .0); m.add(np.array([r0, r0+V(-.03, s*.05, .01), r0+t+V(.03, s*.06, 0), r0+t]), [(0, 1, 2), (0, 2, 3)], hexc(c)*(.8+.05*(i % 3)), n, np.array([1, 0, 0, 1.]), 3)
            m.tube([(.10, s*.06, .25), (.12, s*.26, .27), (.0, s*.50, .25)], [.05, .04, .015], c, n, seg=6)
    w = {2: -52, 3: -14, 4: 34, 5: 6}.get(k, 0); return m, {'fl': (-w, 0, 0), 'fr': (w, 0, 0), 'kopf': (0, 0, 70 if k == 1 else 0), 'root': (0, -14 if f else 0, 0)}
def boden(seed, moor=False):
    """Boden als eigenes Bild. Rueckgabe: Modell in Weltkoordinaten."""
    m = M0(seed); R = m.rng; nx, ny = 560, 420; xs, ys = np.linspace(-15, 15, nx), np.linspace(-13.5, 18, ny); X, Y = np.meshgrid(xs, ys, indexing='ij'); from scipy.ndimage import gaussian_filter as gf
    ns = lambda s, k: (lambda q: q/q.std())(gf(np.random.default_rng(k+seed).standard_normal((nx, ny)), s)); big, mid, fin = ns(26, 1), ns(8, 2), ns(2.0, 3)
    e = ((X)/11.6)**2+((Y+.5)/4.4)**2+.16*mid+.10*big; weg = sst(1.25, .75, e); weg = np.maximum(weg, sst(1.1, .5, np.abs(Y+.4+.5*np.sin(X*.35))/1.3)*sst(3, 9, np.abs(X))); furche = sum(np.exp(-((Y-y0-.30*np.sin(X*.5+y0)-.08*mid)/.16)**2) for y0 in (-1.35, .55))*weg
    Zh = .10*big*(1-weg*.7)+.05*mid*(1-.4*weg)+.022*fin-.10*weg-.07*furche+.35*sst(5, 11, Y); teich = np.zeros_like(X)
    if moor:
        for cx, cy, rx, ry in ((-1.5, 6.6, 3.6, 1.1), (6.5, -5.6, 3.4, 1.0), (-7.5, -5.4, 2.8, .9), (.8, 1.4, 1.5, .42), (2.2, -2.9, 1.7, .40), (10.8, 4.8, 2.4, .9)): teich = np.maximum(teich, sst(1.25, .85, ((X-cx)/rx)**2+((Y-cy)/ry)**2+.18*mid+.05*fin))
        Zh = Zh*(1-teich)-.14*teich
    er, gr, wa = hexc('#5f566c' if not moor else '#4c5464'), hexc('#2f5a50' if not moor else '#3f5c4e'), hexc('#2a4a5c'); c = gr*(1-weg[..., None])+er*weg[..., None]; c = c*(1+.10*mid+.05*fin)[..., None]; c = c*(1-teich[..., None])+wa*teich[..., None]
    i, j = np.meshgrid(np.arange(nx-1), np.arange(ny-1), indexing='ij'); a = (i*ny+j).ravel(); f = np.concatenate([np.stack([a, a+ny, a+ny+1], 1), np.stack([a, a+ny+1, a+1], 1)]); v = np.stack([X, Y, Zh], -1).reshape(-1, 3)
    m.add(v, f, np.clip(c, 0, 1).reshape(-1, 3).astype(f32), np.ones((len(v), 1), f32), (Y*.8+.35*big+Zh*3).ravel(), np.where(teich > .6, 2, 0).ravel(), pid=np.zeros(len(v), int)); H = lambda x, y: Zh[int(np.clip((x+15)/30*(nx-1), 0, nx-1)), int(np.clip((y+13.5)/31.5*(ny-1), 0, ny-1))]; Q = lambda A, x, y: A[int(np.clip((x+15)/30*(nx-1), 0, nx-1)), int(np.clip((y+13.5)/31.5*(ny-1), 0, ny-1))]
    # Pflastersteine, halb versunken, gegen die Mitte weniger
    n = 0
    for _ in range(3000):
        x, y = R.uniform(-15, 15), R.uniform(-6, 6); w = Q(weg, x, y)
        if w < .25 or Q(teich, x, y) > .2 or R.random() > (.24+.50*sst(.95, .35, w)+.30*(Q(mid, x, y) > .5)): continue
        s = R.uniform(.10, .30); k = R.integers(5, 8); rr = R.uniform(.8, 1.15, k); an = np.sort(R.uniform(0, 6.28, k)); a = np.linspace(0, 6.283, 18, endpoint=False); rad = s*np.interp(a, np.r_[an-6.283, an, an+6.283], np.tile(rr, 3)); z = H(x, y); vv = np.concatenate([np.c_[x+rad*q*np.cos(a), y+rad*q*.85*np.sin(a), np.full(18, z+h)] for q, h in ((1.05, -.05), (1, .035), (.80, .075), (.35, .085))]+[[[x, y, z+.086]]]); g = []
        for q in range(3): j = np.arange(18); b = (j+1) % 18; g += [np.stack([q*18+j, q*18+b, (q+1)*18+b], 1), np.stack([q*18+j, (q+1)*18+b, (q+1)*18+j], 1)]
        j = np.arange(18); g.append(np.stack([54+j, 54+(j+1) % 18, 0*j+72], 1)); m.add(vv, np.concatenate(g), hexc('#9a90a2' if not moor else '#7f8796')*R.uniform(.75, 1.12), 'root', vv[:, 0]*.7+vv[:, 1]*.7); n += 1
    for _ in range(900):
        x, y = R.uniform(-15, 15), R.uniform(-13, 14)
        if Q(teich, x, y) > .3: continue
        m.ball((x, y, H(x, y)+.01), np.array((.05, .04, .03))*R.uniform(.6, 2.0), hexc(ST)*R.uniform(.7, 1.1), 'root', seg=8)
    for _ in range(1100):   # Laub
        x, y, a, s = R.uniform(-15, 15), R.uniform(-13, 14), R.uniform(0, 6.28), R.uniform(.05, .11); z = H(x, y)+.03; c, q = math.cos(a)*s, math.sin(a)*s; vv = np.array([(x-c, y-q, z), (x-q*.5, y+c*.5, z+.02), (x+c, y+q, z+.01), (x+q*.5, y-c*.5, z+.03)]); m.add(vv, [(0, 1, 2), (0, 2, 3)], hexc(['#8a5a3a', '#7a4a50', '#8a7a44'][R.integers(3)])*R.uniform(.7, 1.2), 'root', np.array([0, .03, 0, .03]))
    for _ in range(26):     # Wurzeln am Rand
        x, y, a = R.uniform(-14, 14), R.choice([R.uniform(5, 9), R.uniform(-9, -5.5)]), R.uniform(-.5, .5)+R.choice([0, math.pi]); P = [(x, y)]
        for i in range(5): a += R.normal(0, .35); P.append((P[-1][0]+.5*math.cos(a), P[-1][1]+.5*math.sin(a)))
        m.tube([(p, q, H(p, q)+(.05 if 0 < k < 5 else -.05)) for k, (p, q) in enumerate(P)], [.09, .09, .075, .06, .04, .02], RI, 'root', n=22, wob=.12, laengs=True)
    print('Pflastersteine', n); return m
SACHEN = {'baum0': lambda: baum(3, 8.6, .50, .5), 'baum1': lambda: baum(11, 7.6, .40, -.45), 'baum2': lambda: baum(21, 8.8, .62, .3, True), 'baum3': lambda: baum(33, 6.0, .27, .35), 'tanne0': lambda: tanne(1, 7.6, 1.55), 'tanne1': lambda: tanne(2, 6.6, 1.25), 'tanne2': lambda: tanne(3, 8.4, 1.45),
          'strauch0': lambda: strauch(5, 1.1), 'strauch1': lambda: strauch(6, .9), 'gras0': lambda: gras(1), 'gras1': lambda: gras(2, 12, .5), 'gras2': lambda: gras(3, 22, .78, sp=.3), 'gras3': lambda: gras(4, 9, .4), 'farn0': lambda: farn(1), 'farn1': lambda: farn(7), 'schilf0': lambda: schilf(1), 'schilf1': lambda: schilf(2),
          'pilze0': lambda: pilze(1), 'pilze1': lambda: pilze(5, 3), 'stein0': lambda: stein(1, 1.3), 'stein1': lambda: stein(2, .8), 'grab0': lambda: grab(1, 0), 'grab1': lambda: grab(2, 1), 'grab2': lambda: grab(3, 2), 'karren': karren, 'laterne': laterne, 'pfahl': pfahl, 'zaun0': lambda: zaun(1), 'zaun1': lambda: zaun(5), 'feuerstelle': feuerstelle, 'bogen': bogen, **{f'kraehe{k}': (lambda k=k: kraehe(k)) for k in range(6)}}
