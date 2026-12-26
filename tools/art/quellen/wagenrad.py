"""Das gebrochene Wagenrad des Eisernen Heinrich, echt gerendert: python3 -I wagenrad.py <ziel ohne endung> [proben] [größe]
   24 Stellungen einer ganzen Umdrehung (6 x 4 Felder), das Licht bleibt dabei stehen. Schreibt <ziel>.webp (Rad) und <ziel>_g.webp (nur die Glut im Eisenreif, wird darübergelegt).
   Gebaut wie ein echtes Rad: gedrehte Nabe mit Eisenringen, zwölf Speichen, sechs Felgen, Eisenreif. Wie auf der Zeichnung fehlt ein Stück Felge, zwei Speichen sind gesplittert."""
import sys, math, bpy, os, random
from mathutils import Vector
ziel = sys.argv[1]; SPP = int(sys.argv[2]) if len(sys.argv) > 2 else 40; Q = int(sys.argv[3]) if len(sys.argv) > 3 else 288; N = 24
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; R = random.Random(7)
def stoff(name, metall):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; geo = n.new('ShaderNodeAttribute'); geo.attribute_name = 'faser'; geo = geo.outputs['Vector']
    def rausch(s, d=9, r=.65):
        x = n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = s; x.inputs['Detail'].default_value = d; x.inputs['Roughness'].default_value = r; l.new(geo, x.inputs['Vector']); return x.outputs[0]
    def ramp(f, *st):
        r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
        while len(e) < len(st): e.new(.5)
        for x, (p, c) in zip(e, st): x.position = p; x.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        l.new(f, r.inputs[0]); return r.outputs[0]
    if metall: l.new(ramp(rausch(6), (.3, (.05, .035, .028)), (.55, (.20, .17, .15)), (.75, (.36, .34, .33))), b.inputs['Base Color']); b.inputs['Metallic'].default_value = .8; l.new(ramp(rausch(12), (.3, .32), (.7, .72)), b.inputs['Roughness'])
    else: l.new(ramp(rausch(5), (.28, (.045, .022, .010)), (.5, (.17, .088, .038)), (.72, (.34, .19, .085))), b.inputs['Base Color']); l.new(ramp(rausch(9), (.3, .5), (.7, .85)), b.inputs['Roughness'])
    bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .7; bu.inputs['Distance'].default_value = .03; l.new(rausch(8, 11, .7), bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal']); return m
holz, eisen = stoff('holz', 0), stoff('eisen', 1); TEILE = []
bruchholz = bpy.data.materials.new('bruch'); bruchholz.use_nodes = True; bruchholz.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.46, .29, .14, 1)
def netz(V, F, m, fase=.012, faser=None):
    """faser: Punkt -> Ort der Maserung, längs gestreckt."""
    e = bpy.data.meshes.new('t'); e.from_pydata([tuple(v) for v in V], [], F); e.materials.append(m); a = e.attributes.new('faser', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', [c for v in V for c in (faser(v) if faser else v)]); o = bpy.data.objects.new('t', e); S.collection.objects.link(o)
    if fase: f = o.modifiers.new('f', 'BEVEL'); f.width = fase; f.segments = 2; f.limit_method = 'ANGLE'
    TEILE.append(o); return o
def bogen(a0, a1, r0, r1, t, m, zack=(0, 0), n=None):
    """Stück Ring von a0 bis a1, Querschnitt r0..r1 mal Dicke t; zack: wie weit die Enden splittern."""
    n = n or max(3, int((a1-a0)*14)); V, F = [], []; K = [(r0, -t), (r1, -t), (r1, t), (r0, t)]
    for i in range(n+1):
        for j, (r, y) in enumerate(K):
            a = a0+(a1-a0)*i/n
            if i == 0: a -= zack[0]*(.5+[.9, -.5, .4, -.2][j])
            if i == n: a += zack[1]*(.5+[-.3, .8, -.5, .6][j])
            V.append(Vector((r*math.cos(a), y, r*math.sin(a))))
    for i in range(n):
        for j in range(4): F.append((i*4+j, i*4+(j+1) % 4, i*4+4+(j+1) % 4, i*4+4+j))
    F += [(3, 2, 1, 0), (n*4, n*4+1, n*4+2, n*4+3)]; k = R.random()*20; return netz(V, F, m, .014, lambda v: (math.atan2(v.z, v.x)*.55+k, v.y*3, math.hypot(v.x, v.z)*3))
def splitter(a, r, weite, zahl, laenge, richt):
    for _ in range(zahl): # lange helle Späne an der Bruchstelle
        rr, y = r+R.uniform(-weite, weite), R.uniform(-.06, .06); p = Vector((rr*math.cos(a), y, rr*math.sin(a))); d = (richt+Vector((R.gauss(0, .16), R.gauss(0, .16), R.gauss(0, .16)))).normalized(); q = d.cross(Vector((0, 1, 0))).normalized(); w = R.uniform(.012, .03); L = laenge*R.uniform(.35, 1); y_ = Vector((0, w, 0)); netz([p-q*w-y_-d*.05, p+q*w-y_-d*.05, p+q*w*.7+y_-d*.05, p-q*w*.6+y_-d*.05, p+d*L], [(0, 1, 2, 3), (0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], bruchholz if R.random() < .6 else holz, 0)
RI, RA, D = .93, 1.13, .085; A0, A1 = math.radians(112), math.radians(150) # die Lücke
G = 6; lu = 2*math.pi/G
u = A1
grenzen = [A1] + [x for x in (math.radians(30+60*i) for i in range(2, 9)) if A1+.12 < x < A0+2*math.pi-.12] + [A0+2*math.pi]
for i, (a, b) in enumerate(zip(grenzen, grenzen[1:])): bogen(a+(.006 if i else 0), b-(.006 if i < len(grenzen)-2 else 0), RI, RA, D, holz, (.07 if i == 0 else 0, .07 if i == len(grenzen)-2 else 0))
splitter(A1-.02, 1.03, .08, 13, .20, Vector((math.sin(A1), 0, -math.cos(A1)))); splitter(A0+.02, 1.03, .08, 13, .20, Vector((-math.sin(A0), 0, math.cos(A0))))
reif = bogen(A1-.10, A0+2*math.pi+.05, RA+.002, RA+.05, D*1.12, eisen, (.02, .03), 90)
for i in range(16): # Nägel im Reif
    a = A1+.1+(2*math.pi-(A1-A0)-.2)*i/15; V = []; F = []
    for s in (0, 1):
        for k in range(8): w = k*.7854; c = Vector((math.cos(a), 0, math.sin(a)))*(RA+.045+.022*s); q = Vector((-math.sin(a), 0, math.cos(a))); V.append(c+q*math.cos(w)*.032*(1-.4*s)+Vector((0, math.sin(w)*.032*(1-.4*s), 0)))
    F = [(k, (k+1) % 8, 8+(k+1) % 8, 8+k) for k in range(8)]+[tuple(range(8, 16))]; netz(V, F, eisen, 0)
def speiche(a, r0, r1, bruch=False):
    V, F = [], []; n = 8; K = 10; c = Vector((math.cos(a), 0, math.sin(a))); q = Vector((-math.sin(a), 0, math.cos(a))); k = R.random()*20
    for i in range(n+1):
        t = i/n; r = r0+(r1-r0)*t; w = .062-.020*math.sin(t*math.pi)-.006*t; d = .070-.02*t
        for j in range(K): x = j*2*math.pi/K; e = (.09*math.sin(j*2.7+a)+.05*math.cos(j*5)) if bruch and i == n else 0; V.append(c*(r+e)+q*math.cos(x)*w+Vector((0, math.sin(x)*d, 0)))
    for i in range(n): F += [(i*K+j, i*K+(j+1) % K, (i+1)*K+(j+1) % K, (i+1)*K+j) for j in range(K)]
    F += [tuple(range(K)), tuple(range(n*K, n*K+K))]; netz(V, F, holz, 0, lambda v: (v.dot(c)*.7+k, v.y*5, v.dot(q)*5))
    if bruch: splitter(a, r1, .02, 9, .20, c)
for i in range(12):
    a = math.radians(15+30*i); g = math.degrees(a)
    if abs(g-135) < 2: speiche(a, .16, .46, True)
    elif abs(g-105) < 2: speiche(a, .16, .58, True)
    else: speiche(a, .16, RI+.03)
def drehteil(P, m):
    K = 40; V = [Vector((r*math.cos(j*2*math.pi/K), y, r*math.sin(j*2*math.pi/K))) for r, y in P for j in range(K)]; F = [(i*K+j, i*K+(j+1) % K, (i+1)*K+(j+1) % K, (i+1)*K+j) for i in range(len(P)-1) for j in range(K)]; netz(V, F, m, 0, lambda v: (v.y*.8, v.x*3, v.z*3))
drehteil([(.075, -.24), (.15, -.25), (.165, -.22), (.17, -.12), (.225, -.09), (.235, .09), (.17, .12), (.165, .24), (.0, .24)], holz)
for y, r in ((-.235, .172), (-.135, .188), (.125, .188)): drehteil([(r-.02, y-.028), (r+.012, y-.024), (r+.012, y+.024), (r-.02, y+.028)], eisen)
drehteil([(.078, -.27), (.058, -.27), (.058, .1), (.0, .1)], eisen)
V = bpy.data.objects.new('achse', None); S.collection.objects.link(V); HALT = bpy.data.objects.new('halt', None); S.collection.objects.link(HALT); V.parent = HALT; HALT.rotation_euler = (0, 0, math.radians(-30))
for o in TEILE: o.parent = V
def licht(ort, watt, farbe, g):
    L = bpy.data.lights.new('l', 'AREA'); L.size = g; L.energy = watt; L.color = farbe; o = bpy.data.objects.new('l', L); S.collection.objects.link(o); o.location = ort; o.rotation_euler = (-Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
licht((-3, -3.5, 3.5), 330, (1, .93, .86), 1.0); licht((3.4, 1.5, 3.2), 300, (.55, .68, 1), 1.2); licht((-.5, -3, -3.5), 50, (1, .45, .25), 2)
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; bg = W.node_tree.nodes['Background']; bg.inputs[0].default_value = (.03, .03, .035, 1)
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 3; S.render.film_transparent = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'Standard'; S.render.use_persistent_data = True
S.render.resolution_x = S.render.resolution_y = Q; c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 2.56; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); S.camera = o; o.rotation_euler = (math.pi/2, 0, 0); o.location = (0, -12, 0)
from PIL import Image
def alle(name, guete):
    A = Image.new('RGBA', (6*Q, 4*Q))
    for i in range(N): V.rotation_euler = (0, -2*math.pi*i/N, 0); S.render.filepath = f'{ziel}_t.png'; bpy.ops.render.render(write_still=True); A.paste(Image.open(f'{ziel}_t.png'), (i % 6*Q, i//6*Q)); print('RAD', name, i, flush=True)
    os.remove(f'{ziel}_t.png'); return A
alle('rad', 88).save(f'{ziel}.webp', quality=86, method=6)
# Glut: nur der Reif und die Nabenringe leuchten, Holz glimmt an den Kanten zum Eisen mit
for l in [x for x in bpy.data.objects if x.type == 'LIGHT']: l.hide_render = True
bg.inputs[0].default_value = (0, 0, 0, 1)
b = eisen.node_tree.nodes['Principled BSDF']; r = [x for x in eisen.node_tree.nodes if x.type == 'TEX_NOISE'][0]; q = eisen.node_tree.nodes.new('ShaderNodeValToRGB'); e = q.color_ramp.elements; e[0].position = .30; e[0].color = (.45, .06, .006, 1); e[1].position = .68; e[1].color = (1, .46, .12, 1); eisen.node_tree.links.new(r.outputs[0], q.inputs[0]); eisen.node_tree.links.new(q.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.5
S.cycles.samples = max(16, SPP//2); alle('glut', 80).convert('RGB').save(f'{ziel}_g.webp', quality=78, method=6)
