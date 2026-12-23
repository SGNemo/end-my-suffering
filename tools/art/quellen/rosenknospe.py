"""Der Angriff der Dreizehnten Fee und die Dornen über schlafenden Karten, fotorealistisch mit Blender (pip install bpy).
Aufruf: python3 rosenknospe.py <renderordner> [knospe,blatt,dornen] [proben] [von-bis]. Danach: rosenknospe.py packen <renderordner> <ausgabe.webp>.
knospe: vierzehn Stufen vom ersten Trieb bis zur geschlossenen Knospe, je hinter (h) und vor (v) dem Opfer. blatt: vier Blütenblätter. dornen: Ranke um eine Karte. Jedes Bild 640 x 580, Drehpunkt (320, 460) wie HB in gl.ts."""
import sys, math, os
if sys.argv[1] == 'packen':
    from PIL import Image
    L = [f'knospe{i}{s}' for i in range(14) for s in 'hv']+[f'blatt{i}' for i in range(4)]+['dornen']; o = Image.new('RGBA', (3200, 4060))
    for k, n in enumerate(L): o.paste(Image.open(f'{sys.argv[2]}/{n}.png').convert('RGBA'), (k % 5*640, k//5*580))
    o.save(sys.argv[3], quality=84, method=6); print(os.path.getsize(sys.argv[3])//1000, 'kB'); sys.exit()
arg = sys.argv; WAS = (arg[2] if len(arg) > 2 else 'knospe,blatt,dornen').split(','); VB = [int(x) for x in arg[4].split('-')] if len(arg) > 4 else [0, 13]
sys.argv = [arg[0], arg[1], 'nichts', arg[3] if len(arg) > 3 else '64']; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import zange as Z, bpy, numpy as np
from zange import Mat, netz, schuss; from mathutils import Vector
TAU, N = math.tau, 14; sst = lambda a, b, x: (lambda t: t*t*(3-2*t))(min(1, max(0, (x-a)/(b-a))))
def neu(b):
    Z.neu(b)
    for o in Z.S.collection.objects:
        if o.type == 'LIGHT' and o.data.color[1] < .5: o.data.color = (1, .40, .10); o.data.energy *= 1.5
def samt():
    m = Mat('samt'); f = m.no(4, 10, .7, .4); a = m.no(30, 4, .6, 0, (1, 1, .10)); m.bump((a, .30, .02), (f, .30, .03)); return m.ein(farbe=m.ramp(f, (.32, (.006, .001, .002)), (.58, (.040, .003, .005)), (.80, (.105, .010, .008))), rau=.42, sss=.08).m
def rinde(hell=1.):
    m = Mat('rinde'); f = m.no(9, 10, .7, .5); a = m.no(46, 6, .7, 0, (1, 1, .25)); m.bump((a, .7, .02), (f, .4, .03)); return m.ein(farbe=m.ramp(f, (.3, (.018*hell, .014*hell, .008*hell)), (.55, (.060*hell, .050*hell, .022*hell)), (.8, (.15*hell, .105*hell, .045*hell))), rau=.62).m
def dorn():
    m = Mat('dorn'); return m.ein(farbe=m.ramp(m.no(6), (.3, (.10, .035, .012)), (.8, (.42, .20, .07))), rau=.35, lack=.4).m
def kelch():
    m = Mat('kelch'); f = m.no(14, 8, .65); m.bump((f, .5, .02)); return m.ein(farbe=m.ramp(f, (.3, (.016, .022, .010)), (.75, (.060, .075, .028))), rau=.55, sss=.05).m
def ranke(P, dick, m, md, seed, stachel=.13, spitz=.22):
    """Rohr durch die Punkte P mit Dornen."""
    n = len(P); P = [Vector(p) for p in P]; V, F = [], []; k = 12; R = np.random.default_rng(seed); u0 = Vector((.3, .5, .8)); rad = lambda q: dick*(1-(1-spitz)*q)*min(1, .10+q*11)*(1+.10*math.sin(q*n*1.1+seed))
    for i, p in enumerate(P):
        t = (P[min(n-1, i+1)]-P[max(0, i-1)]).normalized(); a = t.cross(u0).normalized(); b = t.cross(a); r = rad(i/n) if i < n-1 else dick*.05
        V += [p+(a*math.cos(j/k*TAU)+b*math.sin(j/k*TAU))*r*(1+.12*math.sin(j*2+i*.7)) for j in range(k)]
    F = [(i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j) for i in range(n-1) for j in range(k)]; netz(V, F, m, 1); L = 0
    DV, DF = [], []
    for i in range(1, n-2):
        L += (P[i]-P[i-1]).length
        if L < stachel*(.7+.6*R.random()): continue
        L = 0; t = (P[i+1]-P[i]).normalized(); a = t.cross(u0).normalized(); a.rotate(__import__('mathutils').Quaternion(t, R.uniform(0, TAU))); r = rad(i/n); l = dick*R.uniform(1.8, 3.0); s = t*l*.45; b = t.cross(a); v0 = len(DV)
        for q, w in ((0, .62), (.35, .36), (.7, .15)): c = P[i]+a*(r*.7+l*q)-s*q*q; DV += [c+(t*math.cos(j/8*TAU)*1.5+b*math.sin(j/8*TAU))*dick*w for j in range(8)]
        DV.append(P[i]+a*(r*.7+l)-s); DF += [(v0+q*8+j, v0+q*8+(j+1) % 8, v0+q*8+8+(j+1) % 8, v0+q*8+8+j) for q in range(2) for j in range(8)]+[(v0+16+j, v0+16+(j+1) % 8, v0+24) for j in range(8)]
    if DV: netz(DV, DF, md)
HOCH = 2.62; phi = lambda t: .62-1.62*t
def linie(offen, lang, r0=.42, n=30):
    """Mittellinie eines Blatts: Halbmesser und Höhe entlang der Länge."""
    r, z, o = r0+.30*offen, .02, []
    for i in range(n+1): t = i/n; o.append((max(.012, r), z)); f = phi(t)+offen*(1.05+.5*t); r += math.sin(f)*HOCH*lang/n; z = max(.01, z+math.cos(f)*HOCH*lang/n)
    return o
def blaetter(offen, lang, th0, anz, breit, m, seed, r0=.42, dick=.02):
    R = np.random.default_rng(seed); zu = linie(0, 1, r0)
    for b in range(anz):
        th, L, n, k = th0+b/anz*TAU, linie(offen*(1+.15*R.uniform(-1, 1)), lang*(1+.05*R.uniform(-1, 1)), r0), 30, 18; V = []; ph = R.uniform(0, 6)
        for i, (r, z) in enumerate(L):
            t = i/n; w = breit*TAU*max(.16, zu[i][0])/anz*max(.02, 1-sst(.70, 1.03, t))*(.55+.45*sst(0, .12, t))
            for j in range(k+1): s = j/k*2-1; a = th+s*w/2/max(.16, r); rr = r+.020*math.sin(s*5+t*9+ph)*(1-abs(s)*.3)+.05*s*s*sst(.4, .9, t)*(1 if offen > .05 else .35)+.018*s; V.append((rr*math.cos(a), rr*math.sin(a), z+.03*math.cos(s*7+ph)*sst(.5, 1, t)))
        o = netz(V, [(i*(k+1)+j, i*(k+1)+j+1, (i+1)*(k+1)+j+1, (i+1)*(k+1)+j) for i in range(n) for j in range(k)], m, 1); x = o.modifiers.new('d', 'SOLIDIFY'); x.thickness = dick
def knospe(i):
    u = (i+1)/N; neu(4.); S, M, RI, DO, KE = Z.S, samt(), rinde(1.5), dorn(), kelch(); offen = 1-sst(.18, .97, u); lang = sst(.0, .62, u)
    if lang > .1: blaetter(offen, lang, .35, 4, 1.75, M, 1, .36); blaetter(offen*1.12, lang*.98, 1.10, 5, 1.6, M, 2, .43); blaetter(offen*1.3+.13, lang*.60, .7, 6, .62, KE, 3, .53, .014)
    # Ranken kriechen von außen heran und winden sich hinauf
    zu = linie(offen*.85, max(.12, lang), .56, 30)
    for c in range(9):
        R = np.random.default_rng(20+c); th = c/9*TAU+.2*R.uniform(-1, 1); g = sst(.0, .86, u*1.05-.06*R.random()); wd = R.uniform(.8, 1.5)*(1 if c % 3 else -1); P = []; r1 = 1.75
        for q in np.linspace(0, 1, 70):
            if q > max(.12, g): break
            if q < .3: a = q/.3; r = r1+(zu[0][0]+.05-r1)*sst(0, 1, a); z = -.10*(1-sst(0, .22, a))+.05+.13*math.sin(a*math.pi)*(.6+.4*math.sin(c*2.1)); an = th+.35*math.sin(a*2.6+c)-.35*math.sin(2.6+c)
            else: a = (q-.3)/.7*.93; j = a*30; k = min(29, int(j)); f = j-k; r = zu[k][0]*(1-f)+zu[k+1][0]*f+.05; z = zu[k][1]*(1-f)+zu[k+1][1]*f; an = th+wd*a*(1.0+.5*u)
            P.append((r*math.cos(an), r*math.sin(an), z))
        if len(P) > 4: ranke(P, .062-.012*(c % 3), RI, DO, 30+c, .17)
    c = S.camera.data; dist = 20*4.
    for s in 'hv': c.clip_start, c.clip_end = (dist, 400) if s == 'h' else (.1, dist); schuss(f'knospe{i}{s}')
def blatt(i):
    neu(1.); M = samt(); V, n, k = [], 26, 22; R = np.random.default_rng(i); b = [.9, .3, -.5, 1.4][i]
    for a in range(n+1):
        t = a/n; w = .27*math.sin(math.pi*min(1, .05+.93*t))**.55
        for j in range(k+1): s = j/k*2-1; x, y, z = s*w, .07*s*s*(.4+t)-.20*(t-.5)**2*(1+i*.4)+.018*math.sin(s*6+t*8+i), (t-.5)*.66; c, q = math.cos(b), math.sin(b); V.append((x, y*c-z*q*.45, z*(.75+.25*c)+y*q))
    o = netz(V, [(a*(k+1)+j, a*(k+1)+j+1, (a+1)*(k+1)+j+1, (a+1)*(k+1)+j) for a in range(n) for j in range(k)], M, 1); o.location.z = 0; o.scale = (.5,)*3; x = o.modifiers.new('d', 'SOLIDIFY'); x.thickness = .012; schuss(f'blatt{i}')
def dornenkranz():
    """Ranken um eine Karte von .82 x 1.13, Mitte im Bild."""
    neu(2.2); RI, DO, KE, M = rinde(2.2), dorn(), kelch(), samt(); mz = 170/640*2.2
    def weg(seed, um, von, tief, b=.43, h=.59):
        R = np.random.default_rng(seed); P = []
        for q in np.linspace(0, um, int(90*um)):
            a = von+q*TAU; c, s = math.cos(a), math.sin(a); e = (abs(c)**5+abs(s)**5)**-.2; P.append((b*c*e+.035*math.sin(q*31+seed), -.05-tief*(.5+.5*math.sin(q*TAU*4+seed)), mz+h*s*e+.035*math.cos(q*27+seed*2)))
        return P
    ranke(weg(1, 1.08, 3.8, .10), .030, RI, DO, 1, .10); ranke(weg(2, .92, 1.2, .13), .022, RI, DO, 2, .09); ranke([(-.50+1.0*q, -.13-.05*math.sin(q*9), mz-.40+.86*q+.13*math.sin(q*8)) for q in np.linspace(0, 1, 60)], .027, RI, DO, 3, .09); ranke([(.50-1.02*q, -.12-.05*math.cos(q*8), mz-.30+.66*q+.12*math.sin(q*7+2)) for q in np.linspace(0, 1, 60)], .021, RI, DO, 4, .08); schuss('dornen')
if 'knospe' in WAS: [knospe(i) for i in range(VB[0], VB[1]+1)]
if 'blatt' in WAS: [blatt(i) for i in range(4)]
if 'dornen' in WAS: dornenkranz()
