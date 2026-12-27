"""Bausteine der Anzeige aus demselben Eisen wie die Kartenrahmen, gerechnet in Blender.
WERK=<arbeitsordner> python3 tools/art/ui/eisen.py alle|ring,fassung,balken,glied,schild,kette,klinge
schreibt <arbeitsordner>/r/ui_<name>.png, danach packen.py. Maße in Bildpunkten stehen in TEILE, sie sind doppelt so groß wie im Spiel."""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'karten'))
from r import *
def stoff(f, rau=.36, hammer=.35, dunkel=.12, gross=9):
    m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; b.inputs['Metallic'].default_value = 1
    t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = gross; t.inputs['Detail'].default_value = 9
    ko = n.nodes.new('ShaderNodeTexCoord'); n.links.new(ko.outputs['Object'], t.inputs['Vector']) # Orte im Raum, sonst zieht sich das Muster auf langen Teilen in die Breite
    r = n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .38; r.color_ramp.elements[1].position = .64
    r.color_ramp.elements[0].color = (*[c * dunkel for c in f], 1); r.color_ramp.elements[1].color = (*f, 1); n.links.new(t.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], b.inputs['Base Color'])
    q = n.nodes.new('ShaderNodeMapRange'); q.inputs[3].default_value = rau + .3; q.inputs[4].default_value = rau - .1; n.links.new(t.outputs[0], q.inputs[0]); n.links.new(q.outputs[0], b.inputs['Roughness'])
    u = n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = hammer; u.inputs['Distance'].default_value = .03; t2 = n.nodes.new('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value = 26; t2.inputs['Detail'].default_value = 5; n.links.new(ko.outputs['Object'], t2.inputs['Vector'])
    n.links.new(t2.outputs[0], u.inputs['Height']); n.links.new(u.outputs[0], b.inputs['Normal']); return m
def stein(f, k=1.2):
    m = bpy.data.materials.new('g'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*f, 1); b.inputs['Roughness'].default_value = .08; b.inputs['Emission Color'].default_value = (*f, 1); b.inputs['Emission Strength'].default_value = k; b.inputs['Coat Weight'].default_value = 1; return m
def linie(P, d, m, zu=True, dick=None):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = d; c.bevel_resolution = 3; s = c.splines.new('POLY'); s.points.add(len(P) - 1)
    for i, (p, q) in enumerate(zip(s.points, P)): p.co = (*q, 1); p.radius = dick[i] if dick else 1
    s.use_cyclic_u = zu; o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); return o
def koerper(V, F, m, fase=0):
    me = bpy.data.meshes.new('k'); me.from_pydata(V, [], F); o = bpy.data.objects.new('k', me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
    if fase: x = o.modifiers.new('f', 'BEVEL'); x.width = fase; x.segments = 3
    return o
def raute(x, y, a, b, z, d, m): return koerper([(x + a, y, z), (x, y + b, z), (x - a, y, z), (x, y - b, z)] + [(x + a * .5, y, z + d), (x, y + b * .5, z + d), (x - a * .5, y, z + d), (x, y - b * .5, z + d)], [(4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)], m)
def dorn(x, y, w, l, b, z, m):
    """Dorn: Fuß bei x, y, Richtung w (Grad), Länge, halbe Breite."""
    c, s = math.cos(math.radians(w)), math.sin(math.radians(w)); q = lambda u, v, h: (x + c * u - s * v, y + s * u + c * v, z + h)
    return koerper([q(0, b, 0), q(0, -b, 0), q(l, 0, 0), q(l * .12, 0, b * .9)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], m)
def platte(P, z, d, m, fase=.02): n = len(P); return koerper([(x, y, z) for x, y in P] + [(x, y, z + d) for x, y in P], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m, fase)
kreis = lambda r, n=96, z=0: [(r * math.cos(i / n * math.tau), r * math.sin(i / n * math.tau), z) for i in range(n)]
EISEN, GLUT, GOLD = (.46, .46, .49), (1, .09, .008), (.80, .50, .18)
def ring():
    m = stoff(EISEN, gross=5); linie(kreis(.88), .062, m); linie(kreis(.79, z=.02), .018, stoff(GOLD, gross=6))
    for w in range(4): a = w * math.pi / 2; raute(.90 * math.cos(a), .90 * math.sin(a), .085, .085, .03, .06, m)
def fassung():
    """Für Gesichter: schwerer Reif mit Dornen und Glutstein."""
    m, g = stoff(EISEN, gross=5), stoff(GOLD, gross=6); R = .70; linie(kreis(R), .062, m); linie(kreis(R - .085, z=.02), .02, g); linie(kreis(R + .07, z=-.02), .024, m)
    for i in range(28):
        w = i / 28 * 360 + 6; k = [.15, .09, .20, .11][i % 4]
        if min(abs((w - 90 + 180) % 360 - 180), abs((w + 90 + 180) % 360 - 180)) > 14: dorn((R + .05) * math.cos(math.radians(w)), (R + .05) * math.sin(math.radians(w)), w + (24 if w < 90 or w > 270 else -24), k, .032, -.02, m)
    raute(0, R + .02, .15, .19, .02, .07, m); raute(0, R + .02, .09, .125, .07, .05, stein(GLUT, .55)); raute(0, -R - .01, .11, .09, .02, .06, m)
def sechseck(x, y, s): return [(x, 0), (x - s, y), (-x + s, y), (-x, 0), (-x + s, -y), (x - s, -y)]
def balken():
    """Fassung der Lebensleiste, in der Mitte offen. Bildverhältnis 10:1.2, x bis 1, y bis .12."""
    m, g = stoff(EISEN, gross=12), stoff(GOLD, gross=14); X, Y = .915, .062; linie([(*p, 0) for p in sechseck(X, Y, .055)], .0125, m); linie([(*p, .012) for p in sechseck(X - .022, Y - .016, .046)], .0036, g)
    for s in (1, -1):
        raute(s * X, 0, .034, .052, .0, .03, m); raute(s * X, 0, .018, .030, .03, .016, stein(GLUT, .5)); dorn(s * (X + .02), 0, 0 if s > 0 else 180, .06, .016, 0, m)
        for t in (1, -1): dorn(s * (X - .05), t * Y, 90 * t + (-38 * s * t), .06, .011, 0, m)
def oval(x, y, a, b, m, d, kante=False, quer=True):
    P = []
    for i in range(48):
        w = i / 48 * math.tau; u = (a - b) * (1 if math.cos(w) > 0 else -1) + b * math.cos(w); v = b * math.sin(w); P.append((x + u, y, v) if kante else (x + u, y + v, 0))
    if not quer: P = [(y + (p[1] - y), 0, 0) if False else (p[1], p[0], p[2]) for p in P]
    return linie(P, d, m)
def glied():
    """Drei Kettenglieder waagerecht. Bild 3:1, x bis 1, y bis .333."""
    m = stoff((.46, .44, .44), gross=5); oval(-.58, 0, .34, .19, m, .064); oval(.58, 0, .34, .19, m, .064); oval(0, 0, .38, .19, m, .064, True)
def kette():
    """Hängende Kette zum Aneinanderreihen, ein flaches und ein hochkantes Glied. Bild 1:4, y bis 1, x bis .25."""
    m = stoff((.46, .44, .44), gross=5)
    for y in (-2, -1, 0, 1, 2): oval(y, 0, .335, .155, m, .056, False, False); oval(y + .5, 0, .335, .155, m, .056, True, False)
def schild():
    """Tafel für Knöpfe: geschmiedete Platte mit Kante, Nieten und Spitzen. Bild 5:1, x bis 1, y bis .2."""
    X, Y, K = .90, .145, .045; P = [(X, .05), (X - K, .05 + K * .6), (X - K, Y), (-X + K, Y), (-X + K, .05 + K * .6), (-X, .05), (-X, -.05), (-X + K, -.05 - K * .6), (-X + K, -Y), (X - K, -Y), (X - K, -.05 - K * .6), (X, -.05)]
    platte(P, -.03, .03, stoff((.085, .082, .09), .42, .8, .35, 7), .006); m = stoff(EISEN, gross=10); linie([(*p, .004) for p in P], .0125, m); i = .026; linie([(x - i * (1 if x > 0 else -1), y - i * (1 if y > 0 else -1) * (1 if abs(y) > .1 else .5), .004) for x, y in P], .0034, stoff(GOLD, gross=12))
    for s in (1, -1):
        raute(s * X, 0, .040, .056, .0, .034, m); raute(s * X, 0, .020, .030, .034, .014, stoff(GOLD)); dorn(s * (X + .02), 0, 0 if s > 0 else 180, .07, .016, 0, m)
        for t in (1, -1): bpy.ops.mesh.primitive_uv_sphere_add(radius=.014, location=(s * (X - .10), t * (Y - .055), .0), segments=24); bpy.context.object.data.materials.append(m); bpy.ops.object.shade_smooth()
def klinge():
    """Trennlinie unter Überschriften: zwei Klingen und ein Stein. Bild 16:1, x bis 1, y bis .0625."""
    m = stoff(EISEN, gross=14)
    for s in (1, -1): koerper([(s * .05, .016, 0), (s * .05, -.016, 0), (s * .97, 0, 0), (s * .05, 0, .014), (s * .22, .011, 0), (s * .22, -.011, 0)], [(0, 4, 3), (4, 2, 3), (2, 5, 3), (5, 1, 3), (1, 0, 3)], m)
    raute(0, 0, .055, .046, 0, .03, m); raute(0, 0, .030, .026, .03, .014, stein(GLUT, .55))
    for s in (1, -1): raute(s * .085, 0, .016, .016, 0, .014, stoff(GOLD))
# Name: Breite, Höhe in Bildpunkten, Breite des Ausschnitts
TEILE = {'ring': (320, 320, 2), 'fassung': (440, 440, 2), 'balken': (1200, 144, 2), 'glied': (240, 80, 2), 'kette': (64, 256, .5), 'schild': (1000, 200, 2), 'klinge': (1280, 80, 2)}
if __name__ == '__main__':
    os.makedirs(Z + 'r', exist_ok=True)
    for n in (list(TEILE) if sys.argv[-1] == 'alle' else sys.argv[-1].split(',')):
        B, H, w = TEILE[n]; s = leer(); s.render.threads_mode = 'AUTO'; s.cycles.samples = 64; globals()[n](); k = max(1, w / 2)
        flaeche((-1.6 * k, 1.8 * k, 1.6 * k), (0, 0, 0), .7 * k, 30 * k * k, (1, .93, .85)); flaeche((1.8 * k, -.5 * k, .8 * k), (0, 0, 0), 1 * k, 7 * k * k, (.7, .8, 1)); flaeche((0, 2.2 * k, .5 * k), (0, 0, 0), 1.5 * k, 12 * k * k); flaeche((-.2 * k, -.2 * k, 3.2 * k), (0, 0, 0), 1.6 * k, 9 * k * k)
        cam((0, 0, 5), (0, 0, 0), max(w, w * H / B)); s.render.resolution_x, s.render.resolution_y = B, H; s.render.filepath = Z + f'r/ui_{n}.png'; bpy.ops.render.render(write_still=True); print(n)
