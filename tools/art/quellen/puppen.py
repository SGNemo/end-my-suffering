"""Vergessene Porzellanpuppen im Theater der Marionette, in sechs einzelnen Gliedern: Kopf, Rumpf, Oberarm, Unterarm mit Hand, Oberschenkel, Unterschenkel mit Schuh. Das Spiel hängt sie an ihren Gelenken zusammen (`chef/puppen.ts`), deshalb schwingt jedes Glied für sich.
python3 puppen.py <renderordner> [proben]   rechnet und schreibt assets/p_marionette_puppen.webp (3 x 2 Felder, je 320 x 290). In jedem Feld steht das Glied senkrecht: oberes Gelenk bei y 25, unteres bei y 265."""
import sys, os, math, runpy
import numpy as np
hier = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1]; proben = sys.argv[2] if len(sys.argv) > 2 else '48'
sys.argv = ['zange.py', out, 'nichts', proben]; g = runpy.run_path(hier + '/zange.py'); neu, netz, Mat, rund, bpy = g['neu'], g['netz'], g['Mat'], g['rund'], g['bpy']; TAU = math.tau
L = 240 / 290   # Abstand der Gelenke in Bildhöhen
def fertig(n):
    S = bpy.context.scene; S.render.resolution_x, S.render.resolution_y = 640, 580; S.camera.data.ortho_scale = 640 / 580; S.camera.location.z = 0
    for o in list(S.collection.objects):   # Magenta der Zahnfee raus, kaltes Mondlicht und etwas Kerze von unten
        if o.type == 'LIGHT':
            c = o.data.color
            if c[1] < .3: o.data.color = (1, .62, .34) if o.location.z < 0 else (.45, .85, .85); o.data.energy *= .5
    S.render.filepath = os.path.join(out, n + '.png'); bpy.ops.render.render(write_still=True)
def porzellan():
    M = Mat('p'); v = M.n.new('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = 7; M.l.new(M.geo, v.inputs['Vector']); riss = M.ramp(v.outputs[0], (0., 1.), (.022, 0.)); wo = M.ramp(M.no(2.6, 4), (.50, 0.), (.60, 1.)); fl = M.no(5, 8, .7)
    x = M.mix(riss, M.ramp(fl, (.30, (.34, .31, .26)), (.62, (.80, .77, .70))), M.ramp(fl, (0., (.05, .04, .035)), (1., (.10, .08, .06)))); y = M.mix(wo, M.ramp(fl, (.30, (.42, .39, .33)), (.62, (.83, .80, .74))), x); M.ein(farbe=y, rau=M.ramp(fl, (.3, .42), (.7, .16)), lack=.5, sss=.05); M.bump((riss, .25, .004)); return M.m
def stoff(a, b):
    M = Mat('s'); fl = M.no(6, 10, .75); f = M.no(90, 3, .6, .2, (1, 1, .25)); M.ein(farbe=M.ramp(fl, (.30, a), (.68, b)), rau=.88, fell=.5); M.bump((f, .35, .004), (M.no(7, 6), .4, .02)); return M.m
def glatt(c, r, metall=0.):
    M = Mat('g'); M.ein(farbe=(*c, 1), rau=r, metall=metall); return M.m
def rohr(P, m, falten=0, tief=0., flach=1., seg=72, n=60):
    """Drehkörper um z: P sind (Höhe, Halbmesser, Versatz in x). falten: Zahl der Stofffalten."""
    z, r, x = np.array(P, float).T; t = np.linspace(0, 1, len(z)); u = np.linspace(0, 1, n); g3 = lambda k: np.array([p[k] for p in rund([(a, b, c) for a, b, c in zip(z, r, x)], n - 1)]); Z, R, X = g3(0), np.maximum(g3(1), .0008), g3(2); V = []
    for i in range(n):
        for j in range(seg):
            a = j / seg * TAU; k = R[i] * (1 + tief * (math.cos(falten * a + 2.2 * math.sin(3 * a + 7 * u[i])) + .5 * math.cos((falten + 3) * a - 5 * u[i]))) if falten else R[i]; V.append((X[i] + k * math.cos(a), flach * k * math.sin(a), Z[i]))
    return netz(V, [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)], m)
def kugel(x, y, z, r, m, s=(1, 1, 1)): return [rohr([(z + r * s[2] * math.cos(a), r * math.sin(a), x) for a in np.linspace(0, math.pi, 14)], m, flach=s[1] / s[0])][0] if not y else _versetzt(x, y, z, r, m, s)
def _versetzt(x, y, z, r, m, s): o = rohr([(r * s[2] * math.cos(a), r * s[0] * math.sin(a), 0) for a in np.linspace(0, math.pi, 14)], m, flach=s[1] / s[0]); o.location = (x, y, z); return o
O, U = L / 2, -L / 2; WEIN, SAMT, LEIN = ((.030, .006, .010), (.16, .030, .040)), ((.012, .013, .018), (.060, .066, .085)), ((.20, .18, .14), (.62, .58, .48))
def oese(z): bpy.ops.mesh.primitive_torus_add(major_radius=.022, minor_radius=.005, location=(0, 0, z), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(glatt((.45, .38, .22), .35, 1.))

# Kopf: glattes Porzellangesicht mit gesenkten Lidern, dunkles Haar
neu(1.); P = porzellan(); V, F, sx, sy = [], [], 160, 120; dell = lambda x, z, x0, z0, a, b: math.exp(-((x - x0) / a) ** 2 - ((z - z0) / b) ** 2)
for i in range(sy + 1):
    for j in range(sx):
        th, ph = i / sy * math.pi, j / sx * TAU; x, y, z = math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th); w = 1 - .20 * max(0., -z) ** 1.3; x, y = x * .86 * w, y * .92; vorn = max(0., -y)
        d = .20 * dell(x, z, 0, -.18, .10, .17) + .07 * dell(x, z, 0, .05, .07, .22) + .05 * dell(x, z, 0, -.50, .20, .05) + .045 * dell(x, z, 0, -.60, .17, .05) + .07 * dell(x, z, 0, -.80, .20, .13) - .035 * dell(x, z, 0, -.55, .24, .025)
        for s in (-1, 1): d += -.13 * dell(x, z, s * .33, .06, .20, .13) + .075 * dell(x, z, s * .33, .03, .15, .075) + .05 * dell(x, z, s * .33, .24, .24, .06) + .04 * dell(x, z, s * .45, -.30, .22, .20)
        y -= d * min(1, vorn * 3); V.append((x * .30, y * .30, z * .335 + .03))
F = [(i * sx + j, i * sx + (j + 1) % sx, (i + 1) * sx + (j + 1) % sx, (i + 1) * sx + j) for i in range(sy) for j in range(sx)]; netz(V, F, P)
rohr([(-.20, .10, 0), (-.32, .085, 0), (U, .10, 0)], P); tint = glatt((.012, .010, .012), .4); rot = glatt((.20, .022, .025), .35)
def strich(p, r, m):
    k = bpy.data.curves.new('k', 'CURVE'); k.dimensions = '3D'; k.bevel_depth = 1; s = k.splines.new('POLY'); s.points.add(len(p) - 1)
    for i, (a, q) in enumerate(zip(s.points, p)): a.co = (*q, 1); a.radius = r * math.sin(math.pi * (i + .6) / (len(p) + .2)) ** .6
    o = bpy.data.objects.new('k', k); bpy.context.scene.collection.objects.link(o); k.materials.append(m)
from mathutils.bvhtree import BVHTree
from mathutils import Vector
B = BVHTree.FromPolygons([Vector(v) for v in V], F)
def auf(x, z, h=.002): t = B.ray_cast(Vector((x, -2, z)), Vector((0, 1, 0)))[0]; return (x, t.y - h, z)
for s in (-1, 1):
    strich([auf(s * (.055 + .09 * u), .030 - .030 * math.sin(math.pi * u) + .012 * u) for u in np.linspace(0, 1, 16)], .0065, tint); strich([auf(s * (.050 + .10 * u), .118 + .022 * math.sin(math.pi * u ** .8)) for u in np.linspace(0, 1, 14)], .0050, tint)
    strich([auf(s * .10, .02 - .16 * u) for u in np.linspace(.08, 1, 12)], .0028, tint)   # schwarze Träne
strich([auf(.056 * u, -.150 - .007 * math.cos(3 * u)) for u in np.linspace(-1, 1, 14)], .0105, rot)
haar = Mat('h'); f = haar.no(24, 6, .7, .4, (9, 9, .7)); haar.ein(farbe=haar.ramp(f, (.3, (.006, .005, .006)), (.75, (.06, .05, .055))), rau=.42, fell=.3); haar.bump((f, .9, .02)); r = np.random.default_rng(4)
for i in range(150):
    a = r.uniform(-.25, math.pi + .25) if i > 40 else r.choice([-.12, math.pi + .12]) + r.normal(0, .16); s = r.uniform(.94, 1.06); h = r.uniform(-.26, -.05) if i > 40 else r.uniform(-.20, .0)
    p = rund([(.02 * math.cos(a), -.04 + .05 * math.sin(a), .385), (.17 * math.cos(a) * s, .20 * math.sin(a) * s - .02, .335), (.30 * math.cos(a) * s, .30 * math.sin(a) * s, .14), (.30 * math.cos(a) * s, .30 * math.sin(a) * s, h * .4), (.27 * math.cos(a) * s + r.normal(0, .02), .27 * math.sin(a) * s, h)], 22); strich([tuple(q) for q in p], r.uniform(.014, .026), haar.m)
oese(O - .0); fertig('kopf')

# Rumpf: Wams mit Halskrause und Knöpfen, unten ausgestellt
neu(1.); W, LE = stoff(*WEIN), stoff(*LEIN); rohr([(O - .06, .07, 0), (.27, .15, 0), (.20, .205, 0), (.05, .185, 0), (-.10, .150, 0), (-.16, .150, 0), (-.27, .20, 0), (-.36, .235, 0), (-.365, .20, 0), (-.30, .10, 0)], W, 9, .035, .72)
for k, (z, rr) in enumerate(((.345, .20), (.315, .215), (.285, .20))):
    V, n = [], 220
    for i in range(7):
        for j in range(n): a = j / n * TAU; q = .07 + (rr - .07) * i / 6; V.append((q * math.cos(a), .82 * q * math.sin(a), z + .030 * (i / 6) * math.sin(a * 17 + k * 1.4) - .02 * i / 6))
    netz(V, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(6) for j in range(n)], LE)
gold = glatt((.60, .42, .16), .32, 1.); rohr([(-.115, .150, 0), (-.13, .162, 0), (-.155, .162, 0), (-.17, .152, 0)], stoff(*SAMT), 0, 0, .74)
for z in (.20, .12, .04, -.04): _versetzt(0, -.152, z, .016, gold, (1, 1, 1))
rohr([(-.30, .11, 0), (U, .09, 0)], stoff(*SAMT)); oese(O - .02); fertig('rumpf')

neu(1.); W, S, P = stoff(*WEIN), stoff(*SAMT), porzellan()   # Oberarm: gepuffter Ärmel
rohr([(O, .03, 0), (.36, .13, 0), (.24, .185, 0), (.06, .175, 0), (-.06, .10, 0)], W, 8, .06); rohr([(-.02, .088, 0), (-.20, .080, 0), (-.34, .072, 0)], S, 6, .03); kugel(0, 0, U + .025, .062, P); fertig('oberarm')
neu(1.); S, LE, P = stoff(*SAMT), stoff(*LEIN), porzellan()     # Unterarm mit Spitze, Hand und Fingern
rohr([(O, .05, 0), (.32, .075, 0), (.10, .085, 0), (-.02, .078, 0)], S, 6, .03); rohr([(.02, .070, 0), (-.03, .125, 0), (-.075, .150, 0), (-.07, .12, 0), (-.02, .05, 0)], LE, 13, .07); rohr([(-.03, .046, 0), (-.13, .042, 0), (-.19, .060, 0), (-.27, .062, 0), (-.30, .03, 0)], P, flach=.62)
for i, (x, l, k) in enumerate(((-.045, .125, -.02), (-.016, .15, -.006), (.014, .14, .006), (.042, .11, .02))): rohr([(-.27, .019, x), (-.27 - l * .5, .0175, x + k * .6), (-.27 - l, .008, x + k * .6)], P, seg=24, n=24)
rohr([(-.18, .022, .05), (-.24, .021, .092), (-.30, .010, .100)], P, seg=24, n=24); fertig('unterarm')
neu(1.); W, P = stoff(*WEIN), porzellan()     # Oberschenkel: Pluderhose
rohr([(O, .10, 0), (.33, .16, 0), (.12, .195, 0), (-.10, .17, 0), (-.24, .10, 0), (-.27, .085, 0)], W, 8, .055); rohr([(-.24, .098, 0), (-.27, .104, 0), (-.30, .096, 0)], stoff(*SAMT)); kugel(0, 0, U + .035, .070, P); fertig('oberschenkel')
neu(1.); LE, P, lack = stoff(*LEIN), porzellan(), glatt((.012, .012, .016), .22)     # Unterschenkel: Strumpf und Schnallenschuh
rohr([(O, .06, 0), (.33, .085, 0), (.16, .098, 0), (-.08, .066, 0), (-.27, .052, 0)], LE, 5, .015); rohr([(-.22, .060, 0), (-.27, .070, 0), (-.33, .080, -.012), (U + .03, .085, -.03), (U + .012, .06, -.03)], lack); o = _versetzt(-.085, -.05, U + .045, .095, lack, (1.25, 1.0, .55)); _versetzt(-.06, -.12, U + .085, .024, gold if False else glatt((.6, .42, .16), .3, 1.), (1, .5, 1)); fertig('unterschenkel')

import cv2
namen = ['kopf', 'rumpf', 'oberarm', 'unterarm', 'oberschenkel', 'unterschenkel']; B = np.zeros((580, 960, 4), 'u1')
for i, n in enumerate(namen): b = cv2.imread(f'{out}/{n}.png', -1).astype('f'); a = b[..., 3:] / 255; b[..., :3] *= a; b = cv2.resize(b, (320, 290), interpolation=cv2.INTER_AREA); b[..., :3] /= np.maximum(b[..., 3:] / 255, 1e-3); B[i // 3 * 290:][:290, i % 3 * 320:][:, :320] = b.clip(0, 255)
cv2.imwrite(hier + '/../../../assets/p_marionette_puppen.webp', B, [cv2.IMWRITE_WEBP_QUALITY, 90]); cv2.imwrite(out + '/bogen.jpg', (B[..., :3] * (B[..., 3:] / 255.) + 46 * (1 - B[..., 3:] / 255.)).astype('u1'))
