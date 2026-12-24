"""Was die Schauplätze der Ereignisse voll macht: Gegenstände, Hintergrund und Vordergrund. Wird von szenen.py und vorlagen.py vor dem Rendern eingelesen (`n` ist der Name der Szene).
Jede Flamme steht als Lichtpunkt in FL, ihre Orte im Bild landen in <WERK>/r/flammen_<name>.json und von dort in src/game/szenenorte.json."""
import json, random, numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import noise as NO
FL = []; RD = random.Random(7)
def mat(f, **k):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*f, 1)
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
def rauh(m, sc, st, di=.05):
    t = m.node_tree; b = t.nodes['Principled BSDF']; c = t.nodes.new('ShaderNodeTexCoord'); q = t.nodes.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = sc; q.inputs['Detail'].default_value = 8; t.links.new(c.outputs['Object'], q.inputs[0]); u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = st; u.inputs['Distance'].default_value = di; t.links.new(q.outputs[0], u.inputs['Height']); t.links.new(u.outputs[0], b.inputs['Normal']); return m
def leucht(f, k):
    m = bpy.data.materials.new('l'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*f, 1); e.inputs[1].default_value = k; o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], o.inputs[0]); return m
def netz(V, F, m, glatt=True, pos=(0, 0, 0)):
    me = bpy.data.meshes.new('n'); me.from_pydata(V, [], F); o = bpy.data.objects.new('n', me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); o.location = pos
    if glatt: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o
def leer_(pos, rot=(0, 0, 0), sc=1, kinder=()):
    e = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(e); e.location = pos; e.rotation_euler = [math.radians(a) for a in rot]; e.scale = (sc,) * 3
    for k in kinder: k.parent = e
    return e
STEHT = (-90, 0, 0)  # Szenen von oben (Kamera auf -z): dreht Dinge so, dass sie im Bild aufrecht stehen
def ding(name, gr, pos, rot=(0, 0, 0), steht=False, stoff=None, nur=None):
    """Ein Modell: gr = größte Ausdehnung, Fuß in der Mitte bei pos, rot in Grad vor dem Aufstellen."""
    e = lade(name, nur); passe(e, gr); a = leer_((0, 0, 0), rot, 1, [e]); b = leer_(pos, STEHT if steht else (0, 0, 0), 1, [a])
    if stoff:
        for o in e.children_recursive:
            if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(stoff)
    return b
def zusammen(teile, pos, rot=(0, 0, 0), sc=1, steht=False): return leer_(pos, STEHT if steht else (0, 0, 0), 1, [leer_((0, 0, 0), rot, sc, teile)])
WACHS = None
def kerze(pos, h=.5, r=.12, steht=False, an=True, licht=6, farbe=(1, .55, .2), wachs=(.55, .43, .30), saat=0):
    """Wachskerze mit Tropfen und zerlaufenem Fuß. an: brennt, dann mit Licht und Eintrag für die bewegte Flamme."""
    m = mat(wachs, Roughness=.4, Subsurface_Weight=.5, Subsurface_Scale=.25 * r / .12); m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (1, .45, .2); N, M = 64, 50; V = []; sa = saat or RD.random() * 90
    for j in range(M + 1):
        z = j / M
        for i in range(N):
            a = i / N * 6.2832; q = Vector((math.cos(a) * 2.2, math.sin(a) * 2.2, sa)); tr = max(0, NO.noise(q)) * (z > .35 + .5 * NO.noise(q * .7 + Vector((3, 0, 0)))) * .5; k = 1 + tr + .5 * math.exp(-z * h / r * 1.6) * (1 + .7 * NO.noise(q * .9)) + .03 * NO.noise(Vector((a, z * 9, sa)))
            V.append((r * k * math.cos(a), r * k * math.sin(a), z * h + (.25 * r * NO.noise(q * .6) if j > M - 3 else 0)))
    V.append((0, 0, h - .25 * r)); F = [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for j in range(M) for i in range(N)] + [(M * N + i, M * N + (i + 1) % N, len(V) - 1) for i in range(N)]
    o = netz(V, F, m); d = netz([(.02 * math.cos(a) * r / .12, .02 * math.sin(a) * r / .12, z) for z in (h - .3 * r, h + .45 * r) for a in (0, 2, 4)], [(0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5), (3, 4, 5)], mat((.02, .015, .012)))
    e = zusammen([o, d], pos, steht=steht)
    if an:
        p = Vector(pos) + (Vector((0, h + .9 * r, 0)) if steht else Vector((0, 0, h + .9 * r))); punkt(tuple(p + (Vector((0, .5 * r, .3 * r)) if steht else Vector((0, 0, .5 * r)))), licht, farbe, r * .5); FL.append((tuple(Vector(pos) + (Vector((0, h + .35 * r, 0)) if steht else Vector((0, 0, h + .35 * r)))), r))
    return e
def flaechennetz(f, B, N, m):
    """Körper aus einem Abstandsfeld f(x, y, z) auf dem Gitter B = ((x0, x1), …)."""
    from skimage.measure import marching_cubes
    A = [np.linspace(a, b, k) for (a, b), k in zip(B, N)]; X, Y, Z_ = np.meshgrid(*A, indexing='ij'); v, t, _, _ = marching_cubes(f(X, Y, Z_), 0, spacing=[a[1] - a[0] for a in A]); v += [a[0] for a in A]; return netz([tuple(p) for p in v.tolist()], [tuple(p) for p in t.tolist()], m)
def weich(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
BEIN = lambda: rauh(mat((.34, .29, .20), Roughness=.6), 9, .5, .02)
def schaedel(pos, gr=1, rot=(0, 0, 0), steht=False, m=None, kiefer=True):
    """Schädel, Blick nach -y, etwa 1.2 hoch, Mitte im Ursprung."""
    el = lambda X, Y, Z_, c, r: (np.sqrt(((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2 + ((Z_ - c[2]) / r[2]) ** 2) - 1) * min(r)
    def f(X, Y, Z_):
        A = abs(X); d = el(X, Y, Z_, (0, .12, .18), (.43, .56, .44)); d = weich(d, el(X, Y, Z_, (0, -.22, -.08), (.31, .26, .34)), .10); d = weich(d, el(A, Y, Z_, (.27, -.28, -.08), (.13, .16, .085)), .06); d = weich(d, el(A, Y, Z_, (.17, -.42, .13), (.17, .07, .045)), .06); d = weich(d, el(X, Y, Z_, (0, -.33, -.32), (.19, .15, .12)), .05)
        zahn = .012 * np.cos(np.arctan2(X, -(Y + .12)) * 46); d = np.where(Z_ < -.34, np.maximum(d, el(X, Y, Z_, (0, -.30, -.36), (.185, .15, .3)) + zahn), d)
        d = np.maximum(d, -el(A, Y, Z_, (.165, -.47, .0), (.115, .22, .105))); d = np.maximum(d, -np.maximum(el(X, Y, Z_, (0, -.50, -.17), (.075, .16, .10)), -(A - .012))); d = np.maximum(d, -el(A, Y, Z_, (.40, -.10, .02), (.06, .2, .13)))
        if kiefer: j = np.maximum(el(X, Y, Z_, (0, -.10, -.50), (.27, .36, .17)), -el(X, Y, Z_, (0, .02, -.46), (.20, .36, .3))); j = np.where(Z_ > -.47, j + .012 * np.cos(np.arctan2(X, -(Y + .12)) * 46) + .012, j); j = np.maximum(j, Z_ + .415); d = np.minimum(d, j)
        return d
    o = flaechennetz(f, ((-.5, .5), (-.75, .75), (-.72, .68)), (110, 150, 140), m or BEIN()); return zusammen([o], pos, rot, gr, steht)
def knochen(A, B, r, m):
    A, B = Vector(A), Vector(B); L = (B - A).length; q = lambda X, Y, Z_, c, s: np.sqrt((X - c[0]) ** 2 + (Y - c[1]) ** 2 + (Z_ - c[2]) ** 2) - s
    def f(X, Y, Z_):
        d = np.sqrt(X ** 2 + Y ** 2) - (.55 + .25 * (2 * Z_ / L - 1) ** 2); d = np.maximum(d, abs(Z_ - L / 2) - L / 2 + .3)
        for z in (.4, L - .4): d = weich(d, np.minimum(q(X, Y, Z_, (.55, 0, z), .75), q(X, Y, Z_, (-.55, 0, z), .75)), .35)
        return d
    L = L / r; o = flaechennetz(f, ((-1.6, 1.6), (-1.1, 1.1), (-.6, L + .6)), (40, 30, max(40, int(L * 7))), m); o.scale = (r,) * 3; o.location = A; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (B - A).to_track_quat('Z', 'Y'); return o
def baum(pos, h, m, saat=1, tiefe=6, steht=False, neig=0):
    """Kahler Baum aus sich gabelnden Ästen."""
    r = random.Random(saat); c = bpy.data.curves.new('b', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = 2; c.materials.append(m)
    def ast(p, d, l, ra, t):
        sp = c.splines.new('POLY'); K = 7; sp.points.add(K - 1); q = p.copy(); w = d.copy()
        for i in range(K): sp.points[i].co = (*q, 1); sp.points[i].radius = ra * (1 - .45 * i / (K - 1)); w = (w + Vector((r.gauss(0, .16), r.gauss(0, .10), r.gauss(.02, .10)))).normalized(); q = q + w * l / K; (t and i in (3, 5) and r.random() < .55) and ast(q.copy(), (w + Vector((r.gauss(0, .9), r.gauss(0, .4), r.gauss(.1, .4)))).normalized(), l * .55, ra * .4, t - 2 if t > 2 else 0)
        if t > 0:
            for _ in range(2): ast(q.copy(), (w + Vector((r.gauss(0, .55), r.gauss(0, .3), r.gauss(.12, .3)))).normalized(), l * r.uniform(.66, .85), ra * .55, t - 1)
    ast(Vector((0, 0, 0)), Vector((neig, 0, 1)).normalized(), h * .30, h * .035, tiefe); o = bpy.data.objects.new('b', c); bpy.context.scene.collection.objects.link(o); return zusammen([o], pos, steht=steht)
def gras(n, ort, gr, m, steht=False):
    """n Halme an den Orten ort() -> (x, y, z), leicht gebogen."""
    V, F = [], []
    for _ in range(n):
        x, y, z = ort(); h = gr * RD.uniform(.4, 1.2); a = RD.uniform(0, 6.28); b = h * RD.uniform(.1, .7); w = gr * .022; k = len(V)
        for j in range(5): t = j / 4; px = b * t * t * math.cos(a); py = b * t * t * math.sin(a) * .5; pz = h * t; wj = w * (1 - t * .95); V += [(x + px - wj, y + (pz if steht else py), z + (-py if steht else pz)), (x + px + wj, y + (pz if steht else py), z + (-py if steht else pz))]
        F += [(k + 2 * j, k + 2 * j + 1, k + 2 * j + 3, k + 2 * j + 2) for j in range(4)]
    return netz(V, F, m)
def zahnrad(r, z, d, m, speichen=5, loch=.16, pos=(0, 0, 0), dreh=0):
    """Rad in der xz-Ebene, Vorderseite nach -y."""
    import shapely.geometry as g, shapely.affinity as af
    from shapely.ops import unary_union, triangulate
    P = []
    for i in range(z):
        for w, q in ((-.30, .90), (-.17, 1), (.17, 1), (.30, .90)): a = (i + w) / z * 6.28318; P.append((r * q * math.cos(a), r * q * math.sin(a)))
    k = g.Polygon(P).buffer(0); innen = g.Point(0, 0).buffer(r * .74).difference(g.Point(0, 0).buffer(r * .27))
    st = unary_union([af.rotate(g.box(0, -r * .065, r, r * .065), 360 / speichen * i, origin=(0, 0)) for i in range(speichen)]); k = k.difference(innen.difference(st.buffer(r * .04).buffer(-r * .0))).difference(g.Point(0, 0).buffer(r * loch))
    c = bpy.data.curves.new('z', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = d / 2; c.bevel_depth = r * .012; c.bevel_resolution = 2; c.materials.append(m)
    for ring in [k.exterior, *k.interiors]:
        q = list(ring.coords)[:-1]; sp = c.splines.new('POLY'); sp.points.add(len(q) - 1); sp.use_cyclic_u = True
        for a, b in zip(sp.points, q): a.co = (*b, 0, 1)
    o = bpy.data.objects.new('z', c); bpy.context.scene.collection.objects.link(o); o.rotation_euler = (math.radians(90), dreh, 0); o.location = pos; return o
def hand(pos, gr=1, rot=(0, 0, 0), krumm=.5, steht=False, m=None, spreiz=.12, links=False):
    """Menschenhand aus dem Heldenmodell, Handgelenk im Ursprung, Finger nach +z, Handrücken nach -y. gr = Länge der Hand."""
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/held.glb')); neu = [o for o in bpy.data.objects if o not in vor]; ar = next(o for o in neu if o.type == 'ARMATURE'); k = next(o for o in neu if o.type == 'MESH' and o.name.startswith('Body')); S = 'L' if links else 'R'
    FI = ['Index', 'Middle', 'Ring', 'Little']; hand_ = ar.data.bones[f'J_Bip_{S}_Hand']; H0 = ar.matrix_world @ hand_.head_local; mi = ar.matrix_world @ ar.data.bones[f'J_Bip_{S}_Middle1'].head_local; achse = (mi - H0).normalized(); quer = ((ar.matrix_world @ ar.data.bones[f'J_Bip_{S}_Index1'].head_local) - (ar.matrix_world @ ar.data.bones[f'J_Bip_{S}_Little1'].head_local)).normalized(); normal = achse.cross(quer).normalized()
    def dreh_(b, ax, w): p = ar.pose.bones[b]; R_ = ar.matrix_world.to_3x3().inverted(); a = (p.bone.matrix_local.to_3x3().inverted() @ (R_ @ ax)).normalized(); p.rotation_mode = 'QUATERNION'; from mathutils import Quaternion; p.rotation_quaternion = Quaternion(a, w) @ p.rotation_quaternion
    vz = 1 if links else -1
    for i, f in enumerate(FI):
        kk = krumm[i] if isinstance(krumm, (list, tuple)) else krumm * (1 + .18 * math.sin(i * 2.3 + 1))
        for g_ in (1, 2, 3): dreh_(f'J_Bip_{S}_{f}{g_}', quer, vz * kk * (.7 if g_ == 1 else 1))
        dreh_(f'J_Bip_{S}_{f}1', normal, vz * (i - 1.3) * -spreiz)
    bpy.context.view_layer.update(); ev = k.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = ev.to_mesh(); gn = {g_.index: g_.name for g_ in k.vertex_groups}; gut = set()
    for v in k.data.vertices:
        w = sum(g_.weight for g_ in v.groups if S + '_' in gn[g_.group] and any(q in gn[g_.group] for q in ('Hand', 'Index', 'Middle', 'Ring', 'Little', 'Thumb', 'LowerArm'))); 
        if w > .12: gut.add(v.index)
    haut = [i for i, q in enumerate(k.data.materials) if 'SKIN' in q.name]; M4 = Matrix((quer, -normal if links else normal, achse)); idx = {}; V, F = [], []
    for p in me.polygons:
        if p.material_index not in haut or not all(v in gut for v in p.vertices): continue
        fl = []
        for v in p.vertices:
            if v not in idx: idx[v] = len(V); V.append(tuple(M4 @ ((k.matrix_world @ me.vertices[v].co) - H0)))
            fl.append(idx[v])
        F.append(tuple(fl))
    for o in neu: bpy.data.objects.remove(o)
    L = max(v[2] for v in V); L = L if L > .02 else .17; F = [q for q in F if min(V[v][2] for v in q) > -HAND_KURZ * L]; o = netz(V, F, m or rauh(mat((.20, .22, .20), Roughness=.5, Subsurface_Weight=.15), 60, .4, .004)); import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.holes_fill(bm, edges=[e_ for e_ in bm.edges if e_.is_boundary], sides=20); [setattr(q, 'smooth', True) for q in bm.faces]; bm.to_mesh(o.data); bm.free(); o.scale = (1 / .17,) * 3; su = o.modifiers.new('s', 'SUBSURF'); su.levels = su.render_levels = 2; return zusammen([o], pos, rot, gr, steht)
HOCH = 0; HAND_KURZ = 99  # wie viel Unterarm hinter dem Handgelenk bleibt, in Handlängen
if 'kasten' not in globals(): # vorlagen.py leiht sich die Formen aus szenen.py
    from mathutils import noise
    _q = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'szenen.py')).read(); exec(_q[_q.index('def gitter('):_q.index('def dreh(')] + _q[_q.index('def kasten('):_q.index('def stumm(')])
def kutte(pos, sc=1, f=(.012, .011, .014), saat=0, dreh_=0): # Gestalt in Kapuze, darin nur Schwärze: die Augen malt das Spiel. Gesicht bei pos, nach -y
    st = rauh(mat(f, Roughness=.85, Sheen_Weight=.35), 26, .5, .02); T = []; M_ = 161
    def flaeche_(V, m): T.append(netz(V, [(j * M_ + i, j * M_ + i + 1, (j + 1) * M_ + i + 1, (j + 1) * M_ + i) for j in range(len(V) // M_ - 1) for i in range(M_ - 1)], m))
    V = []
    for j in range(61): # Kapuze: spitzer Bogen vorn, nach hinten zu
        q = j / 60; wulst = .10 * math.sin(min(1, q * 7) * math.pi); eng = 1 - .75 * q ** 3
        for i in range(M_): a = -1.05 + 5.24 * i / (M_ - 1); rx = .92 + wulst + .24 * math.sin(q * 1.6); rz = 1.22 + wulst + .28 * math.sin(q * 1.6); sp = 1 + .16 * math.exp(-((a - 1.571) / .30) ** 2) * (1 - q * .4); fl = 1 + .035 * math.sin(a * 7 + saat + q * 4) + .06 * NO.noise(Vector((a * 1.6 + saat, q * 3, 2))); V.append((rx * math.cos(a) * eng * fl, -.55 + 2.2 * q - .10 * math.cos(a * 2) * (1 - q), rz * math.sin(a) * eng * sp * fl))
    flaeche_(V, st); V = []
    for j in range(91): # Schultern und Umhang
        q = j / 90; z_ = -.75 - 6 * q; b_ = np.interp(q, (0, .06, .16, .30, 1), (.85, 1.35, 2.15, 2.5, 3.1))
        for i in range(M_): a = 2 * math.pi * i / (M_ - 1); fl = 1 + (.05 * math.sin(a * 15 + saat + 2 * NO.noise(Vector((q * 3, saat, 1)))) + .02 * math.sin(a * 31)) * min(1, q * 5) + .08 * NO.noise(Vector((math.cos(a) * 2 + saat, math.sin(a) * 2, q * 4))); V.append((b_ * fl * math.cos(a), .25 + b_ * .62 * fl * math.sin(a), z_ + .10 * math.sin(a * 3 + saat)))
    flaeche_(V, st); bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, .55, -.05)); o = bpy.context.object; o.scale = (.95, .75, 1.25); sw = mat((0, 0, 0), Roughness=1, Specular_IOR_Level=0); o.data.materials.append(sw); T.append(o); return zusammen(T, pos, (0, 0, dreh_), sc)
def sichern():
    c = bpy.context.scene.camera; bpy.context.view_layer.update(); L = []
    for p, r in FL:
        q = world_to_camera_view(bpy.context.scene, c, Vector(p)); u = world_to_camera_view(bpy.context.scene, c, Vector(p) + c.matrix_world.to_3x3() @ Vector((r, 0, 0)))
        if -.05 < q.x < 1.05 and -.05 < q.y < 1.05: L.append([round(q.x * 1920), round((1 - q.y) * 1080), round(abs(u.x - q.x) * 1920, 1)])
    json.dump(L, open(Z + f'r/flammen_{n}.json', 'w')); print('FLAMMEN', n, L)

# ---------- Szenen ----------
if n == 'grab':
    himmel = bpy.data.materials.new('h'); himmel.use_nodes = True; t = himmel.node_tree; t.nodes.clear(); em = t.nodes.new('ShaderNodeEmission'); c = t.nodes.new('ShaderNodeTexCoord'); q = t.nodes.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = .34; q.inputs['Detail'].default_value = 9; q.inputs['Distortion'].default_value = .6; cr = t.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .38; cr.color_ramp.elements[0].color = (.004, .007, .014, 1); cr.color_ramp.elements[1].position = .72; cr.color_ramp.elements[1].color = (.05, .085, .14, 1); t.links.new(c.outputs['Object'], q.inputs[0]); t.links.new(q.outputs[0], cr.inputs[0]); t.links.new(cr.outputs[0], em.inputs[0]); em.inputs[1].default_value = .9; ou = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(em.outputs[0], ou.inputs[0])
    netz([(-12, -8, -14), (12, -8, -14), (12, 9, -14), (-12, 9, -14)], [(0, 1, 2, 3)], himmel)
    st_ = bildmat('worn_mossy_plasterwall', .8, .30, (.8, .95, 1.1), 1.6); holz = rauh(mat((.012, .012, .014), Roughness=.8), 14, .8, .04)
    ma2 = bildmat('brown_mud_leaves_01', .5, .20, (.7, .8, 1), 2); bo = gitter if 'gitter' in dir() else None
    e.location.y += .46; r0.location.y += .10; HB = .46
    netz([(-9, -2.05, 1.2), (9, -2.05, 1.2), (9, -1.55, -13), (-9, -1.55, -13)], [(0, 1, 2, 3)], ma2, False)
    def stein(x, z, b, h, art, nei): 
        P = [(-b, 0), (-b, h)] + ([(-b * math.cos(a), h + b * math.sin(a)) for a in np.linspace(0, math.pi, 14)[1:-1]] if art == 0 else [(-b * .3, h * 1.35), (b * .3, h * 1.35)] if art == 1 else []) + [(b, h), (b, 0)]
        if art == 2: w = b * .32; P = [(-w, 0), (-w, h * .62), (-b, h * .62), (-b, h * .62 + 2 * w), (-w, h * .62 + 2 * w), (-w, h * 1.2), (w, h * 1.2), (w, h * .62 + 2 * w), (b, h * .62 + 2 * w), (b, h * .62), (w, h * .62), (w, 0)]
        k = len(P); o = netz([(x_, y_, d) for d in (-.07, .07) for x_, y_ in P], [tuple(range(k, 2 * k)), tuple(range(k))[::-1]] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], st_, False); v = o.modifiers.new('b', 'BEVEL'); v.width = .018; v.segments = 2; o.location = (x, -1.75 - z * .035, z); o.rotation_euler = (math.radians(RD.uniform(-9, 4)), math.radians(RD.uniform(-14, 14)), math.radians(nei))
    for x, z, b, h, art, nei in ((-2.05, -1.1, .30, .95, 0, 9), (-2.75, -2.6, .34, 1.0, 2, -6), (-1.95, -3.4, .3, 1.1, 1, 4), (2.9, -2.9, .36, 1.0, 0, 7), (2.2, -4.2, .34, 1.3, 1, -5), (-3.3, -5.2, .4, 1.4, 0, 6), (3.6, -5.6, .4, 1.6, 2, 5), (-2.5, -6.6, .4, 1.5, 2, -4), (-1.2, -7, .4, 2.0, 0, 0)): stein(x, z, b, h, art, nei)
    ding('gothic_statue', 2.1, (2.62, -1.65, -2.0), (0, 0, -28), True); ding('large_iron_gate', 5.2, (-4.2, -1.45, -8.5), (0, 0, 8), True)
    for x, z, h, sa in ((-3.3, -4.2, 5.2, 3), (3.5, -6.0, 6.8, 8), (-4.8, -9, 8, 12), (1.9, -9.5, 7.6, 21)): baum((x, -1.6, z), h, holz, sa, 6, True, .12 * (1 if x < 0 else -1))
    gm = mat((.028, .034, .030), Roughness=.6); gras(2600, lambda: (lambda x, z: (x, -1.95 - z * .035, z))(RD.uniform(-3.6, 3.6) * 1.0, RD.uniform(-4.5, .2)), .24, gm, True); gras(420, lambda: (RD.choice((-1, 1)) * RD.uniform(1.15, 2.2), -1.72 + HB, RD.uniform(.75, 1.15)), .32, gm, True)
    ding('rusted_spade_01', 2.1, (1.62, -1.55, .62), (0, -9, 25), True)
    schaedel((1.14, -1.42 + .40, 1.08), .27, (12, 6, -28), True); km = BEIN(); knochen((.76, -1.10, 1.12), (1.0, -1.16, 1.25), .028, km); knochen((1.30, -1.12, 1.2), (1.46, -.98, 1.0), .024, km)
    for x, y, z, h, r in ((-1.06, -1.66, 1.10, .30, .055), (-.92, -1.68, 1.18, .19, .05), (-1.20, -1.66, 1.02, .16, .045)): kerze((x, y + .44, z), h, r, True, True, .9)
    kerze((-.76, -1.20, 1.16), .10, .045, True, False)
    for i in range(16): ding('dry_branches_medium_01', .5, (-1.5 + RD.gauss(0, .3), -1.2, .9 + RD.uniform(0, .2)), (RD.uniform(-30, 30), RD.uniform(0, 360), 0), True) if i < 3 else None
    # Efeu: kahle Ranken klettern am Rand hoch
    ra = rauh(mat((.05, .045, .035), Roughness=.7), 20, .6, .01); bl = mat((.030, .050, .030), Roughness=.45); LV, LF = [], []
    for sa in range(9):
        se = -1 if sa % 2 else 1; r = random.Random(sa * 5 + 2); x = se * r.uniform(1.18, 1.42); y = -1.4; P = []
        for i in range(int(r.uniform(16, 44))):
            P.append((x, y, .27 + .012 * math.sin(i))); x += r.gauss(-se * .004, .035); y += r.uniform(.02, .055); x = se * min(1.44, max(.98 if y < -.9 else 1.16, abs(x)))
            for _ in range(2):
                if r.random() < .75:
                    a = r.uniform(0, 6.28); g_ = r.uniform(.028, .06); k = len(LV); bx, by = x + .03 * math.cos(a), y + .03 * math.sin(a); LV += [(bx + g_ * u * math.cos(a) - g_ * v * math.sin(a), by + g_ * u * math.sin(a) + g_ * v * math.cos(a), .285 + w * g_ + r.uniform(0, .02)) for u, v, w in ((0, 0, 0), (.35, .55, .25), (.7, .35, .3), (1.3, 0, .1), (.7, -.35, .3), (.35, -.55, .25))]; LF += [(k, k + 1, k + 2), (k, k + 2, k + 3), (k, k + 3, k + 4), (k, k + 4, k + 5)]
        c = bpy.data.curves.new('r', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .009; sp = c.splines.new('NURBS'); sp.points.add(len(P) - 1); sp.use_endpoint_u = True; c.materials.append(ra)
        for a, b in zip(sp.points, P): a.co = (*b, 1)
        o = bpy.data.objects.new('r', c); s.collection.objects.link(o)
    netz(LV, LF, bl, False)
    flaeche((3.5, 5, -9), (0, -1, -3), 3, 900, (.45, .66, 1)); flaeche((-6, 4, -4), (-2.4, -1, -3), 2, 300, (.5, .7, 1)); flaeche((5.5, 3, 1.5), (2.4, -.8, -2), 1.5, 130, (.5, .7, 1))
elif n == 'leder':
    ei = rauh(mat((.10, .095, .09), Metallic=1, Roughness=.42), 6, .5, .03); hz = bildmat('dark_wooden_planks', .3, .55, (1, .8, .6), 1.5); ga = [mat(f, Roughness=.75) for f in ((.30, .02, .02), (.42, .30, .16), (.03, .05, .09), (.02, .02, .02))]
    def rolle(x, y, r, h, m, w=0, liegt=False):
        T = []; 
        for z0, rr, hh in ((0, r, .12 * h), (h * .88, r, .12 * h)): bpy.ops.mesh.primitive_cylinder_add(radius=rr, depth=hh, location=(0, 0, z0 + hh / 2), vertices=64); o = bpy.context.object; o.data.materials.append(hz); v = o.modifiers.new('b', 'BEVEL'); v.width = .03; v.segments = 2; T.append(o)
        c = bpy.data.curves.new('f', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = h * .020; sp = c.splines.new('POLY'); K = 24 * 40; sp.points.add(K - 1); c.materials.append(m)
        for i, p in enumerate(sp.points): a = i / 40 * 6.283; p.co = (r * (.80 + .02 * math.sin(i * .37)) * math.cos(a), r * .8 * math.sin(a), h * (.13 + .74 * abs(((i / K * 3) % 2) - 1)), 1)
        o = bpy.data.objects.new('f', c); s.collection.objects.link(o); T.append(o); bpy.ops.mesh.primitive_cylinder_add(radius=r * .72, depth=h * .8, location=(0, 0, h / 2)); o = bpy.context.object; o.data.materials.append(m); T.append(o); return zusammen(T, (x, y, r + .1 if liegt else .15), (0, 90, w) if liegt else (0, 0, w))
    rolle(-8.6, 3.3, .62, 1.3, ga[0], 0); rolle(-7.35, 3.75, .5, 1.1, ga[1], 0); rolle(-8.75, 1.75, .5, 1.3, ga[3], 24, True); rolle(8.7, -3.2, .6, 1.4, ga[0], -35, True)
    ding('wooden_hammer_01', 4.3, (-7.6, -1.0, .35), (90, 0, 24)); ding('fish_knife', 2.4, (8.3, 1.2, .3), (0, 0, 62)); ding('screwdrivers_02', 3.4, (-6.3, -3.6, .2), (0, 0, 70)); ding('mousetrap', 2.2, (7.7, -1.4, .15), (0, 0, -14)); ding('vintage_oil_lamp', 3.0, (8.3, 3.7, .1), (0, 0, 40)); ding('round_spectacles', 1.7, (6.5, -4.0, .25), (0, 0, 30)); ding('small_oil_can_01', 1.9, (-8.9, -4.0, .1), (0, 0, 20))
    # Knöpfe, Nägel, Zähne
    kn = [mat(f, Roughness=.3) for f in ((.45, .38, .26), (.05, .03, .025), (.20, .03, .02))]; za = BEIN()
    for i in range(26):
        x, y = (RD.uniform(-9.2, -5.4), RD.uniform(-4.6, 4.4)) if i % 2 else (RD.uniform(5.7, 9.2), RD.uniform(-4.6, 4.4)); r = RD.uniform(.13, .24); T = []
        bpy.ops.mesh.primitive_torus_add(major_radius=r * .86, minor_radius=r * .15); T.append(bpy.context.object); bpy.ops.mesh.primitive_cylinder_add(radius=r * .86, depth=r * .14, vertices=40); T.append(bpy.context.object)
        for u, v in ((1, 1), (1, -1), (-1, 1), (-1, -1)): bpy.ops.mesh.primitive_cylinder_add(radius=r * .11, depth=r * .2, location=(u * r * .24, v * r * .24, 0)); T.append(bpy.context.object)
        m = RD.choice(kn)
        for j, o in enumerate(T): o.data.materials.append(m if j < 2 else mat((.005, .004, .004))); bpy.ops.object.select_all(action='DESELECT')
        zusammen(T, (x, y, .32), (RD.uniform(-8, 8), RD.uniform(-8, 8), RD.uniform(0, 90)))
    for i in range(46):
        x, y = RD.gauss(-6.2, .8), RD.gauss(1.6, .5); a = RD.uniform(0, 6.28); b = math.radians(90); bpy.ops.mesh.primitive_cone_add(radius1=.035, radius2=.004, depth=.55, location=(x, y, .30), rotation=(b, 0, a)); bpy.context.object.data.materials.append(ei); bpy.ops.mesh.primitive_cylinder_add(radius=.085, depth=.03, location=(x - .275 * math.sin(a), y + .275 * math.cos(a), .30), rotation=(b, 0, a)); bpy.context.object.data.materials.append(ei)
    # Lederstücke mit Naht
    for x, y, w, g_, f in ((-7.9, -2.9, .5, 1.5, (.9, .30, .20)), (7.0, 2.7, -.4, 1.35, (.55, .5, .5)), (8.6, -.4, 1.1, 1.1, (1.1, .75, .45))):
        lm = bildmat('brown_leather', .3, .5, f, 1.6); K = 60; P = [(g_ * (1 + .35 * NO.noise(Vector((math.cos(a) * 1.3, math.sin(a) * 1.3, x)))) * math.cos(a), g_ * .8 * (1 + .35 * NO.noise(Vector((math.cos(a) * 1.3, math.sin(a) * 1.3, x)))) * math.sin(a)) for a in np.linspace(0, 6.283, K + 1)[:-1]]
        o = netz([(u, v, .0) for u, v in P] + [(0, 0, .03)], [(i, (i + 1) % K, K) for i in range(K)], lm, False, (x, y, .30)); o.rotation_euler.z = w; v = o.modifiers.new('s', 'SOLIDIFY'); v.thickness = .07
        for i in range(0, K, 2): A = Vector((*P[i], .06)) * .88; B = Vector((*P[(i + 1) % K], .06)) * .88; A.z = B.z = .05; k = kurve([tuple(A), tuple((A + B) / 2 + Vector((0, 0, .05))), tuple(B)], .028, ga[1]); k.location = (x, y, .30); k.rotation_euler.z = w
    # Faden schlängelt sich über die Haut, Auge aus Glas
    r = random.Random(5); P = []; x, y, a = -8.4, 2.9, -1
    for i in range(70): P.append((x, y, .28)); a += r.gauss(0, .5); x += .25 * math.cos(a); y += .25 * math.sin(a); x = min(-5.3, max(-9.4, x)); y = max(-4.7, min(4.7, y))
    kurve(P, .03, ga[0])
    for x, y, f in ((-5.95, -.9, (.05, .20, .30)), (5.9, 4.1, (.35, .16, .02))): bpy.ops.mesh.primitive_uv_sphere_add(radius=.42, location=(x, y, .5), segments=64, ring_count=40); o = bpy.context.object; o.data.materials.append(mat((.62, .58, .50), Roughness=.05)); bpy.ops.object.shade_smooth(); e_ = Vector((RD.uniform(-.2, .3), RD.uniform(-.3, .2), 1)).normalized(); [(bpy.ops.mesh.primitive_uv_sphere_add(radius=.42 * k, location=Vector((x, y, .5)) + e_ * .42 * h, segments=48, ring_count=24), bpy.context.object.data.materials.append(mat(c_, Roughness=.05)), bpy.ops.object.shade_smooth()) for k, h, c_ in ((.48, .60, f), (.24, .84, (.003, .003, .003)))]
    punkt((8.3, 3.7, 2.2), 260, (1, .55, .2), .3); flaeche((-9, 0, 4), (-7, 0, 0), 1.6, 330, (1, .62, .34))
elif n == 'uhrwerk':
    bpy.context.scene.camera.data.ortho_scale = 1.78 / .82; me_ = [rauh(mat(f, Metallic=1, Roughness=r), 14, .35, .01) for f, r in (((.42, .26, .09), .30), ((.30, .13, .06), .34), ((.16, .15, .15), .38), ((.50, .36, .16), .24))]
    netz([(-2, 1.6, -1.2), (2, 1.6, -1.2), (2, 1.6, .9), (-2, 1.6, .9)], [(0, 1, 2, 3)], rauh(mat((.02, .013, .008), Metallic=1, Roughness=.5), 5, .6, .04))
    r = random.Random(11); L = []
    for y, k, gr in ((1.2, 16, (.22, .42)), (.8, 20, (.12, .30)), (.45, 26, (.06, .20))):
        for i in range(k):
            x = r.choice((-1, 1)) * r.uniform(.62, 1.12); z = r.uniform(-.9, .42); q = r.uniform(*gr); L.append((x, z, y)); zahnrad(q, max(12, int(q * 150)), .03, r.choice(me_), r.choice((4, 5, 6)), pos=(x, y + r.uniform(-.1, .1), z), dreh=r.uniform(0, 6)); bpy.ops.mesh.primitive_cylinder_add(radius=.018, depth=.10, location=(x, y - .05, z), rotation=(math.radians(90), 0, 0)); bpy.context.object.data.materials.append(me_[3])
    for x, l, sa in ((-1.0, .30, 1), (1.02, .22, 2), (-.70, .10, 3)): # Taschenuhren an Ketten
        for i in range(int(l / .022)): bpy.ops.mesh.primitive_torus_add(major_radius=.012, minor_radius=.0032, location=(x, -.35, .40 - i * .019), rotation=(math.radians(90) if i % 2 else 0, math.radians(0), math.radians(0 if i % 2 else 90))); bpy.context.object.scale.z = 1; bpy.context.object.rotation_euler = (math.radians(90), 0, math.radians(90 * (i % 2) + 12 * sa)); bpy.context.object.data.materials.append(me_[3])
        e = ding('vintage_pocket_watch' if sa % 2 else 'pocket_watch', .20, (x, -.35, .40 - l - .20), (0, 0, 10 * sa))
    for x, y, z, w, name, g_ in ((-.96, -.5, -.86, 18, 'mantel_clock_01', .34), (.98, -.5, -.86, -20, 'alarm_clock_01', .26), (.76, -.3, -.86, 10, 'brass_vase_03', .22)): ding(name, g_, (x, y, z), (0, 0, w))
    for x, h in ((-.72, .14), (-.655, .09), (1.05, .20), (.86, .08)): kerze((x, -.62, -.855), h, .024, False, True, .35)
    for i in range(5): # Federn
        x = r.choice((-1, 1)) * r.uniform(.75, 1.0); z = r.uniform(-.6, .2); kurve([(x + (.01 + .0035 * j ** .5 * 4) * math.cos(j * .5) * 1.3, -.1, z + (.01 + .0035 * j ** .5 * 4) * math.sin(j * .5) * 1.3) for j in range(70)], .0035, me_[2]) if 'kurve' in globals() else None
    flaeche((-2.2, -1.6, 1.4), (-.9, .5, -.2), .7, 60, (1, .72, .40)); flaeche((2.2, -1.6, 1.2), (.9, .5, -.2), .7, 55, (1, .62, .30)); flaeche((0, .3, -1.6), (0, 1.4, 0), .8, 18, (.35, .6, 1))
elif n == 'tafel':
    s.render.film_transparent = True; tu = rauh(mat((.05, .006, .012), Roughness=.75, Sheen_Weight=.7), 40, .3, .01); gitter(26, 7, 260, 90, lambda x, y: .03 * fr(x * .5, y * .8, 3) + (.10 * math.sin(x * 5 + 2 * fr(x * .3, 0, 2)) * min(1, max(0, -y - 2.6)) - 3.0 * max(0, -y - 2.6)), tu)
    sp_ = mat((.16, .12, .12), Roughness=.5); gitter(26, 1.9, 200, 40, lambda x, y: .045 + .02 * fr(x, y, 1) + .02 * abs(math.sin(x * 4.2)) * (abs(y) > .8), sp_).location.y = -.1
    for x, y, h, an in ((-4.7, .4, 1.5, 1), (-3.9, 1.0, 2.0, 1), (-3.35, .2, 1.0, 1), (4.15, 1.2, 1.9, 1), (4.95, .6, 1.3, 1), (3.1, 1.4, 1.2, 1), (-5.4, 1.4, 2.3, 1), (5.7, 1.5, 2.3, 1)): kerze((x, y, .05), h * .62, .13, False, bool(an), 9)
    ding('brass_goblets', 1.7, (-2.7, -.8, .06), (0, 0, 20)); ding('wine_bottles_01', 2.6, (-4.6, 1.9, .05), (0, 0, -15), stoff=mat((.012, .02, .012), Roughness=.08, Coat_Weight=.6)); ding('brass_pot_01', 1.3, (3.25, -.1, .06), (0, 0, 40)); ding('brass_candleholders', 1.9, (2.6, 1.6, .05)); ding('food_pomegranate_01', .62, (-3.7, -1.25, .06), (0, 0, 60)); ding('food_pomegranate_01', .55, (-4.35, -1.05, .06), (0, 40, 10)); ding('food_apple_01', .5, (5.55, -.9, .06)); ding('carved_wooden_plate', 1.9, (4.35, -1.0, .06)); ding('fish_knife', 1.3, (2.95, -1.35, .10), (0, 0, 100)); ding('carved_wooden_plate', 1.7, (-5.25, -.7, .06), (0, 0, 30))
    schaedel((4.35, -1.0, .72), .95, (6, 0, 14)); km = BEIN(); knochen((-5.7, -.9, .30), (-4.9, -.6, .34), .07, km); knochen((-5.5, -.45, .30), (-5.0, -1.0, .40), .06, km); schaedel((-5.35, .5, .42), .55, (0, 8, -30))
    ro = mat((.22, .004, .012), Roughness=.55, Sheen_Weight=.5); sf = mat((.004, .004, .007), Roughness=.35)
    for i in range(120): x, y = RD.choice((-1, 1)) * RD.uniform(1.9, 5.9), RD.uniform(-2.2, 1.2); g_ = RD.uniform(.07, .13); o = gitter(2, 2, 6, 6, lambda u, v: .35 * (u * u + .4 * v * v), ro); o.scale = (g_, g_ * .8, g_); o.location = (x, y, .08); o.rotation_euler = (RD.uniform(-.6, .6), RD.uniform(-.6, .6), RD.uniform(0, 6)); w = o.modifiers.new('s', 'SUBSURF'); w.levels = w.render_levels = 1
    def rose(x, y, z, gr):
        for i in range(22): a = i * 2.4; q = .1 + i * .035; o = gitter(2, 2, 6, 6, lambda u, v: .55 * (u * u + .3 * v * v) + .2 * v, ro); o.scale = (gr * (.35 + q * .5),) * 3; o.location = (x + gr * q * .7 * math.cos(a), y + gr * q * .7 * math.sin(a), z + gr * (.55 - q * .5)); o.rotation_euler = (math.radians(75 - i * 2.4), 0, a - math.pi / 2); w = o.modifiers.new('s', 'SUBSURF'); w.levels = w.render_levels = 1
    for x, y, z, g_ in ((2.35, -1.9, .1, .34), (2.75, -2.2, .1, .28), (-2.3, -2.0, .1, .33), (-2.75, -2.2, .08, .26), (-1.95, -2.35, .08, .24)): rose(x, y, z, g_)
    for i in range(16): # Federn
        x, y, w = RD.choice((-1, 1)) * RD.uniform(2.1, 5.8), RD.uniform(-2.3, .8), RD.uniform(0, 6.28); L_ = RD.uniform(.7, 1.3); V = []; F = []
        for j in range(13): t = j / 12; b_ = .11 * math.sin(math.pi * min(1, t * 1.1 + .05)) ** .7 * (t > .14) + .006; V += [(t * L_, -b_, .02 + .10 * math.sin(t * 3.1)), (t * L_, 0, .05 + .10 * math.sin(t * 3.1)), (t * L_, b_, .02 + .10 * math.sin(t * 3.1))]; F += [(3 * j + a_, 3 * j + a_ + 1, 3 * j + a_ + 4, 3 * j + a_ + 3) for a_ in (0, 1)] if j < 12 else []
        netz(V, F, sf, True, (x, y, .08)).rotation_euler.z = w
    cr_ = rauh(mat((.018, .012, .016), Roughness=.28, Coat_Weight=.5), 5, .3, .03); wz = mat((.55, .50, .46), Roughness=.4)
    for i, (r_, h_) in enumerate(((.95, .62), (.70, .55), (.46, .5))): # Hochzeitstorte
        z = sum(q[1] for q in ((.95, .62), (.70, .55), (.46, .5))[:i]) + .06; bpy.ops.mesh.primitive_cylinder_add(radius=r_, depth=h_, location=(5.2, .1, z + h_ / 2), vertices=96); o = bpy.context.object; o.data.materials.append(cr_); w = o.modifiers.new('b', 'BEVEL'); w.width = .06; w.segments = 4; bpy.ops.object.shade_smooth()
        for j in range(int(r_ * 26)): a = j / int(r_ * 26) * 6.283; bpy.ops.mesh.primitive_uv_sphere_add(radius=.055, location=(5.2 + r_ * math.cos(a), .1 + r_ * math.sin(a), z + .03), segments=16, ring_count=8); bpy.context.object.data.materials.append(wz); bpy.context.object.data.polygons.foreach_set('use_smooth', [True] * len(bpy.context.object.data.polygons))
    flaeche((-6, -4, 6), (-3, 0, .5), 2, 260, (1, .55, .40)); flaeche((6, -3, 5), (4, 0, .5), 2, 200, (1, .35, .28)); flaeche((0, 6, 4), (0, 0, .5), 4, 260, (.7, .12, .16)); ding('Chandelier_01', 3.0, (-5.0, 1.6, 4.1)); ding('Chandelier_01', 2.6, (5.4, 2.4, 4.5)); punkt((-5.0, 1.0, 4.2), 60, (1, .5, .2), .2); punkt((5.4, 1.8, 4.6), 60, (1, .5, .2), .2); cam((0, -11, 4.2), (0, 0, 1.75), None, 36)
elif n == 'wasser':
    go2 = rauh(mat((.62, .40, .15), Metallic=1, Roughness=.35), 5, .5, .04); si = rauh(mat((.35, .37, .38), Metallic=1, Roughness=.4), 5, .5, .04); r = random.Random(3)
    fe = bildmat('cobblestone_floor_08', .12, .55, (.55, .8, .95), 2); gitter(34, 22, 100, 60, lambda x, y: .5 * fr(x * .3, y * .3, 2), fe, -9.5)
    for i in range(260): # Münzen auf dem Grund und im Sinken
        x, y = r.uniform(-10, 10), r.uniform(-6, 6); t = i < 200; z = -8.8 + .5 * fr(x * .3, y * .3, 2) + r.uniform(0, .5) if t else r.uniform(-6, -2.2); g_ = r.uniform(.26, .42)
        if not t and abs(x - .1) < 3.4: x += math.copysign(3.6, x)
        bpy.ops.mesh.primitive_cylinder_add(radius=g_, depth=.07, location=(x, y, z), vertices=48, rotation=(r.uniform(-.5, .5) * (1 if t else 3), r.uniform(-.5, .5) * (1 if t else 3), 0)); o = bpy.context.object; o.data.materials.append(go2 if r.random() < .6 else si); v = o.modifiers.new('b', 'BEVEL'); v.width = .03; v.segments = 2
    ht = rauh(mat((.16, .24, .27), Roughness=.5), 30, .4, .01)
    for x, y, z, rx, ry, rz, g_, k in ((-5.6, -3.7, -3.0, -90, 0, -62, 3.0, .45), (5.2, -3.3, -2.6, -90, 0, 58, 3.0, .38), (-8.6, .3, -4.6, -90, 0, -84, 2.7, .6), (8.9, -1.0, -4.4, -90, 0, 80, 2.8, .55), (3.9, 5.4, -4.6, -90, 0, 160, 2.6, .5)): hand((x, y, z), g_, (rx, ry, rz), k, False, ht, .2, x < 0)
    ha = mat((.012, .02, .024), Roughness=.35)
    for i in range(130): # Haar treibt nach oben weg
        a = r.uniform(.35, 2.8); x, y = .1 + 2.6 * math.cos(a), .9 + 2.7 * math.sin(a); P = []; w = a + r.gauss(0, .3)
        for j in range(9): P.append((x, y, -2.8 + .2 * math.sin(j + i))); w += r.gauss(0, .30); x += .42 * math.cos(w); y += .42 * math.sin(w)
        kurve(P, r.uniform(.012, .03), ha)
    pf = mat((.02, .07, .05), Roughness=.4, Subsurface_Weight=.2)
    for sx in (-1, 1): # Schlingpflanzen vom Rand her
        for i in range(20):
            x, y = sx * r.uniform(8.6, 10), r.uniform(-6, 6); w = (math.pi if sx > 0 else 0) + r.gauss(0, .5); V, F = [], []; b_ = r.uniform(.06, .16)
            for j in range(14): q = b_ * math.sin(math.pi * (j + .5) / 14) + .008; c_, s_ = math.cos(w + 1.57), math.sin(w + 1.57); z = -2.2 + .3 * math.sin(j * .7 + i); V += [(x + q * c_, y + q * s_, z), (x - q * c_, y - q * s_, z + .08)]; w += r.gauss(0, .22); x += .24 * math.cos(w); y += .24 * math.sin(w)
            netz(V, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(13)], pf)
    st_ = bildmat('medieval_blocks_05', .25, .40, (.75, .9, 1), 2)
    for i in range(44): # Brunnenrand
        a = i / 44 * 6.283; c_, s_ = math.cos(a), math.sin(a); x = 10.1 * math.copysign(abs(c_) ** .62, c_); y = 5.95 * math.copysign(abs(s_) ** .62, s_); o = kasten(1.9, 1.35, 1.1, st_, (x, y, 1.0 + r.uniform(-.1, .1)), math.atan2(s_ * 1.4, c_) + 1.57 + r.gauss(0, .05), .16)
    mo = mat((.03, .055, .02), Roughness=.9); gras(1500, lambda: (lambda a: (9.7 * math.copysign(abs(math.cos(a)) ** .62, math.cos(a)) + r.gauss(0, .16), 5.55 * math.copysign(abs(math.sin(a)) ** .62, math.sin(a)) + r.gauss(0, .16), 1.5))(r.uniform(0, 6.28)), .34, mo)
    schaedel((-7.2, -4.0, -6.6), 1.7, (-70, 0, 30), False, rauh(mat((.30, .36, .34), Roughness=.6), 9, .5, .02)); flaeche((-6, -8, 3), (-3, -3, -4), 3, 900, (.3, .7, 1)); flaeche((7, 7, 3), (5, 2, -5), 3, 900, (.35, .7, 1)); punkt((0, -2.5, -7.4), 380, (.25, .8, 1), .6)
elif n == 'porzellan':
    vorher = set(bpy.data.objects)
    ma_ = mat((.62, .59, .56), Roughness=.14, Coat_Weight=.6, Coat_Roughness=.05); bla = mat((.03, .06, .17), Roughness=.16, Coat_Weight=.6); wi = mat((.03, .018, .016), Roughness=.35); rot_ = mat((.16, .015, .02), Roughness=.16, Coat_Weight=.6); go = mat((.7, .45, .15), Metallic=1, Roughness=.25)
    for sx in (-1, 1): # geschlossene Augen mit Wimpern und Brauen
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(sx * 3.55, 1.55, -.45), segments=128, ring_count=64); o = bpy.context.object; o.scale = (2.0, 1.12, .82); o.data.materials.append(ma_); bpy.ops.object.shade_smooth()
        kn_ = lambda u: Vector((sx * 3.55 + 1.62 * math.sin(u), 1.55 - .62 * math.cos(u) - .10, .10 + .22 * math.cos(u))); kurve([tuple(kn_(u)) for u in np.linspace(-1.35, 1.35, 24)], .055, wi)
        for u in np.linspace(-1.25, 1.25, 19): p = kn_(u); d = Vector((math.sin(u) * .8 + sx * .25, -1, .35)).normalized(); L_ = .62 + .28 * math.sin((u * sx + 1.4) * .9); kurve([tuple(p), tuple(p + d * L_ * .5 + Vector((0, 0, .06))), tuple(p + d * L_ + Vector((sx * .08, .12, .10)))], .022, wi)
        kurve([(sx * (1.9 + 3.2 * t), 3.05 + .75 * math.sin(t * 2.4), .10) for t in np.linspace(0, 1, 14)], .085, wi)
    kurve([(-1.0 + 2.0 * t, -3.95 + .16 * math.sin(t * 6.28 * 1.0 + 1.6) - .10 * math.sin(t * 3.14), .12) for t in np.linspace(0, 1, 16)], .13, rot_); kurve([(-.68 + 1.36 * t, -4.24 - .12 * math.sin(t * 3.14), .12) for t in np.linspace(0, 1, 12)], .15, rot_)
    def ranke(x, y, w, k, gr, sa): # Zwiebelmuster
        r = random.Random(sa); P = []
        for j in range(k):
            P.append((x, y, .06)); w += r.gauss(.12, .20); x += gr * .34 * math.cos(w); y += gr * .34 * math.sin(w)
            if j % 2: a = w + r.choice((-1, 1)) * 1.1; kurve([(x, y, .06), (x + gr * .28 * math.cos(a), y + gr * .28 * math.sin(a), .07), (x + gr * .5 * math.cos(a + .6), y + gr * .5 * math.sin(a + .6), .06)], gr * .045, bla)
            if j % 5 == 3:
                for q in range(6): a = q * 1.047 + r.random(); bpy.ops.mesh.primitive_uv_sphere_add(radius=gr * .15, location=(x + gr * .20 * math.cos(a), y + gr * .20 * math.sin(a), .05), segments=20, ring_count=10); o = bpy.context.object; o.scale.z = .3; o.data.materials.append(bla); bpy.ops.object.shade_smooth()
                bpy.ops.mesh.primitive_uv_sphere_add(radius=gr * .10, location=(x, y, .09), segments=20, ring_count=10); bpy.context.object.data.materials.append(go)
        kurve(P, gr * .035, bla)
    for a_ in ((-9.3, 5.0, -.4, 14, .8, 1), (9.3, 5.0, 3.5, 14, .8, 2), (-9.4, -2.9, -1.0, 15, .8, 3), (9.2, -4.8, 1.8, 14, .8, 4), (-5.6, -5.1, .3, 13, .62, 7), (3.0, -5.0, .4, 12, .62, 6)): ranke(*a_)
    hp = mat((.60, .57, .54), Roughness=.16, Coat_Weight=.6, Coat_Roughness=.05); hand((-6.4, -6.6, .7), 5.6, (-90, 0, -14), .32, False, hp, .10); hand((6.7, -6.9, .7), 5.2, (-90, 0, 16), .42, False, hp, .10, True)
    punkt((-6.0, -3.5, .3), 260, (1, .42, .10), .3); punkt((6.2, -4.0, .3), 120, (1, .42, .10), .3)
    for o in set(bpy.data.objects) - vorher: # alles auf die gewölbte Platte heben
        if o.type == 'CURVE':
            for sp_ in o.data.splines:
                for q in sp_.points: q.co.z += gesicht(q.co.x, q.co.y)
        elif o.type == 'MESH' and o.parent is None and abs(o.location.y) < 6: o.location.z += gesicht(o.location.x, o.location.y)
elif n == 'suppe':
    r = random.Random(9); W_ = -.33; VOLL = os.environ.get('NUR') != 'leer'; ob = lambda a, d: (d * 8.35 * math.cos(a), -1.9 + d * .86 * 8.35 * math.sin(a))
    ti = bildmat('dark_wooden_planks', .16, .55, (1, .85, .7), 2); gitter(24, 14, 4, 4, lambda x, y: 0, ti, -1.5)
    def glasauge(x, y, z, R_, f, blick):
        T = []
        for k, h, c_ in ((1, 0, (.62, .58, .48)), (.50, .60, f), (.25, .84, (.003, .003, .003))): bpy.ops.mesh.primitive_uv_sphere_add(radius=R_ * k, location=Vector((x, y, z)) + Vector(blick).normalized() * R_ * h, segments=64, ring_count=32); o = bpy.context.object; o.data.materials.append(mat(c_, Roughness=.06)); bpy.ops.object.shade_smooth()
    for a, d, R_, f, b_ in VOLL * ((2.55, .80, .52, (.30, .08, .01), (.4, -.3, 1)), (3.35, .86, .40, (.06, .16, .22), (.5, .2, 1)), (.35, .84, .46, (.25, .20, .02), (-.5, -.3, 1)), (5.05, .83, .42, (.25, .03, .02), (.1, .5, 1)), (-.35, .87, .36, (.05, .18, .06), (-.3, .3, 1)), (1.15, .86, .38, (.3, .1, .02), (-.2, -.5, 1))): glasauge(*ob(a, d), W_ + R_ * .25, R_, f, b_)
    if VOLL: schaedel((*ob(3.80, .62), W_ + .10), 2.0, (-62, 0, 24), False, rauh(mat((.32, .30, .16), Roughness=.35), 7, .5, .03))
    km = rauh(mat((.42, .40, .24), Roughness=.35), 9, .5, .02)
    for a, d, w, L_ in VOLL * ((5.55, .76, .5, 2.0), (2.95, .66, 1.9, 1.5), (.85, .78, 2.4, 1.6)): x, y = ob(a, d); knochen((x, y, W_), (x + L_ * math.cos(w), y + L_ * math.sin(w), W_ + .16), .15, km)
    if VOLL: hand((*ob(5.95, .72), W_ - .9), 2.5, (-24, 10, 30), [.25, .5, .7, .9], False, rauh(mat((.18, .24, .10), Roughness=.3), 40, .4, .01), .25)
    for name, a, d, g_ in VOLL * (('yellow_onion', 4.35, .84, 1.1), ('food_ginger_01', 2.1, .84, 1.5), ('yellow_onion', .08, .74, .9), ('food_apple_01', 3.05, .88, .8)): x, y = ob(a, d); ding(name, g_, (x, y, W_ - g_ * .30), (r.uniform(-40, 40), r.uniform(-40, 40), r.uniform(0, 360)))
    pi_ = mat((.30, .05, .02), Roughness=.25); ps = mat((.42, .36, .22), Roughness=.5)
    for a, d in VOLL * ((2.3, .70), (4.7, .90), (1.75, .90), (5.35, .92), (3.55, .93), (.6, .92)): # Pilze
        x, y = ob(a, d); g_ = r.uniform(.28, .5); o = dreh([(.01, .55), (.5, .45), (.9, .15), (1, -.05), (.85, -.1), (.2, -.02), (.16, -.9), (.01, -.9)], pi_, (0, 0, 0)); o.rotation_euler = (r.uniform(-.8, .8), r.uniform(-.8, .8), 0); o.scale = (g_,) * 3; o.location = (x, y, W_ + g_ * .2)
        for _ in range(9): u, v = r.uniform(0, 6.28), r.uniform(.1, .75); q = Vector((v * math.cos(u), v * math.sin(u), .56 - .5 * v * v)); bpy.ops.mesh.primitive_uv_sphere_add(radius=g_ * .09, location=o.location + o.rotation_euler.to_matrix() @ (q * g_), segments=12, ring_count=8); bpy.context.object.data.materials.append(ps)
    kr = mat((.06, .20, .02), Roughness=.5); V, F = [], []
    for _ in range(170 if VOLL else 40): # Kräuter
        a, d = r.uniform(0, 6.28), r.uniform(.62, .97) ; x, y = ob(a, d); w = r.uniform(0, 6.28); g_ = r.uniform(.10, .30); k = len(V); V += [(x + g_ * (u * math.cos(w) - v * math.sin(w)), y + g_ * (u * math.sin(w) + v * math.cos(w)), W_ + .03 + z * g_) for u, v, z in ((-1, 0, 0), (-.2, .42, .15), (1, 0, 0), (-.2, -.42, .15), (0, 0, .02))]; F += [(k, k + 1, k + 4), (k + 1, k + 2, k + 4), (k + 2, k + 3, k + 4), (k + 3, k, k + 4)]
    netz(V, F, kr, False)
    # Rund um den Topf
    for x, y, h, q in ((-9.1, 4.3, 1.4, .34), (-8.3, 4.75, .8, .3), (-9.2, -4.6, 1.2, .34)): kerze((x, y, -1.5), h, q, False, True, 40)
    ding('wooden_bowl_01', 2.4, (9.2, -4.6, -1.5)); ding('yellow_onion', 1.0, (8.3, 5.0, -1.4), (0, 0, 40)); ding('food_ginger_01', 1.6, (9.1, 4.2, -1.4), (0, 0, 80)); schaedel((9.15, -4.5, -.4), 1.3, (-60, 0, 20)); ding('machete', 4.2, (-8.9, -3.0, -1.3), (0, 0, 70)); flaeche((9, 6, 4), (6, 2, 0), 1.6, 300, (1, .6, .3)); flaeche((-9, -4, 4), (-6, -3, 0), 1.6, 260, (.7, 1, .4))
elif n == 'kerze':
    r = random.Random(12); bo_ = bildmat('slate_floor_03', .16, .5, (1, .85, .75), 2); gitter(60, 50, 2, 2, lambda x, y: 0, bo_, .01)
    for i in range(74): # hunderte Stummel, fast alle erloschen
        x = r.choice((-1, 1)) * r.uniform(1.9, 13.5) ; y = r.uniform(-7, 14); h = abs(r.gauss(0, 1)) * .8 + .25; an = r.random() < .16 and y > 2; kerze((x, y, 0), h, r.uniform(.22, .42), False, an, 22 if an else 0, saat=i * 3.1 + 1)
    for x, y, g_, w in ((-4.6, -5.4, 1.0, 24), (5.2, -4.6, .9, -30), (-7.4, -2.6, .85, 40), (8.1, -2.2, .95, -20), (3.4, -6.2, .6, 10)): schaedel((x, y, .62 * g_), g_, (4, r.uniform(-14, 14), w))
    km = BEIN()
    for _ in range(9): x, y, w = r.choice((-1, 1)) * r.uniform(2.4, 8.5), r.uniform(-7, 1), r.uniform(0, 3.1); knochen((x, y, .16), (x + 1.1 * math.cos(w), y + 1.1 * math.sin(w), .2), .10, km)
    wa = mat((.55, .43, .30), Roughness=.35, Subsurface_Weight=.4)
    for i in range(26): x, y = r.gauss(0, 2.4), r.gauss(-1.6, 1.4); bpy.ops.mesh.primitive_uv_sphere_add(radius=r.uniform(.12, .55), location=(x, y, 0), segments=32, ring_count=12); o = bpy.context.object; o.scale = (1, r.uniform(.7, 1.3), .12); o.data.materials.append(wa); bpy.ops.object.shade_smooth()
    sl = bildmat('castle_wall_slates', .18, .55, (1, .9, .8), 2)
    for x, y in ((-7.5, 13), (7.5, 13), (-13, 9), (13, 9), (-4.6, 24), (4.6, 24)): # Säulen
        bpy.ops.mesh.primitive_cylinder_add(radius=1.05, depth=26, location=(x, y, 13), vertices=48); o = bpy.context.object; o.data.materials.append(sl); bpy.ops.object.shade_smooth(); kasten(3.0, 3.0, 1.1, sl, (x, y, .5), 0, .14)
    kr = mat((.35, .33, .30), Roughness=.9)
    for q in (3.3, 3.55, 5.6): kurve([(q * math.cos(a), q * math.sin(a), .03) for a in np.linspace(0, 6.283, 60)[:-1]], .035, kr, True)
    for i in range(7): a, b = i * 6.283 / 7, (i + 3) * 6.283 / 7; kurve([(3.3 * math.cos(a), 3.3 * math.sin(a), .03), (3.3 * math.cos(b), 3.3 * math.sin(b), .03)], .03, kr)
    cam((0, -34, 14.0), (0, 0, 3.75), W); FL.append(((.12, 0, 7.75), .2)); flaeche((-7, 20, 9), (0, 6, 1), 4, 1500, (.40, .30, .75)); flaeche((9, 16, 10), (6, 4, 1), 4, 900, (.5, .32, .7)); flaeche((0, -6, 9), (0, -1, 0), 3, 160, (1, .55, .25))
elif n == 'galgenberg':
    s.render.film_transparent = True; r = random.Random(6); er = rauh(mat((.018, .021, .028), Roughness=.9), 3, .8, .2); hz = rauh(mat((.05, .045, .04), Roughness=.8), 9, .6, .03); stn = bildmat('worn_mossy_plasterwall', .5, .35, (.8, .95, 1.1), 1.6)
    hu = lambda x, y: 1.9 * math.exp(-((x + 1.6) / 3.6) ** 2 - ((y - 5) / 3) ** 2) + 1.5 * math.exp(-((x - 7.4) / 2.6) ** 2 - ((y - 3) / 3) ** 2) + .25 * fr(x * .4, y * .4, 2); gitter(60, 40, 240, 160, hu, er)
    def galgen(x, y, h, w, k):
        z = hu(x, y) - .1; T = [kasten(.22, .22, h, hz, (0, 0, h / 2), 0, .03), kasten(h * .62, .20, .20, hz, (h * .27, 0, h - .1), 0, .03)]; T.append(kasten(h * .36, .14, .14, hz, (h * .13, 0, h * .84), 0, .02)); T[-1].rotation_euler = (0, math.radians(-45), 0)
        se = bildmat('hessian_230', .5, .6, (1, .86, .62), 2); q = h * .50; T += [o for o in ()]
        c = kurve([(q, 0, h - .1), (q, 0, h - .5 - .1 * k)], .025, se); T.append(c); T.append(kurve([(q + .14 * math.sin(a), 0, h - .72 - .1 * k + .22 * math.cos(a)) for a in np.linspace(0, 6.283, 20)[:-1]], .025, se, True)); zusammen(T, (x, y, z), (0, 0, w))
    galgen(-2.3, 5.2, 3.6, -14, 1); galgen(.6, 7.5, 3.0, 12, 3); galgen(-4.8, 8.0, 2.6, 6, 2)
    ho = rauh(mat((.010, .011, .014), Roughness=.85), 12, .7, .04); baum((7.9, 3.2, hu(7.9, 3.2) - .2), 7.6, ho, 9, 6, False, -.22); baum((-8.6, 6, hu(-8.6, 6) - .2), 5.6, ho, 14, 6, False, .2); baum((3.6, 14, 0), 5, ho, 4, 5)
    for i in range(16): x = r.uniform(-9, 9); y = r.uniform(-1, 4.5); h = r.uniform(.45, .85); o = kasten(.5, .14, h * 2, stn, (x, y, hu(x, y)), 0, .12); o.rotation_euler = (r.uniform(-.2, .2), r.uniform(-.3, .3), r.uniform(-.5, .5))
    for i in range(12): # Zaun
        x = 1.6 + i * .62; y = -.4 + .1 * i; o = kasten(.10, .10, 1.3 + r.uniform(-.3, .3), hz, (x, y, hu(x, y) + .5), 0, .02); o.rotation_euler = (r.uniform(-.1, .1), r.uniform(-.16, .16), 0)
    for q in (.55, .95): kurve([(1.4 + i * .62, -.46 + .1 * i, hu(1.4 + i * .62, -.4 + .1 * i) + q + r.uniform(-.06, .06)) for i in range(13)], .035, hz)
    for i in range(9): # Dorf im Tal, ein paar Fenster brennen
        x, y = -7 + i * 1.7 + r.uniform(-.4, .4), 24 + r.uniform(-2, 2); h = r.uniform(.9, 1.7); kasten(1.2, 1.2, h * 2, ho, (x, y, 0), 0, .01); netz([(x - .75, y - .7, h), (x + .75, y - .7, h), (x, y - .7, h + .9), (x - .75, y + .7, h), (x + .75, y + .7, h), (x, y + .7, h + .9)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2)], ho, False)
        if i % 2: netz([(x - .1, y - .75, h * .5), (x + .1, y - .75, h * .5), (x + .1, y - .75, h * .5 + .3), (x - .1, y - .75, h * .5 + .3)], [(0, 1, 2, 3)], leucht((1, .5, .15), 9))
    gm = mat((.035, .04, .05), Roughness=.7); gras(9000, lambda: (lambda x, y: (x, y, hu(x, y) - .02))(r.uniform(-11, 11), -3 + 9 * r.random() ** 1.6), .42, gm)
    schaedel((-6.1, -2.0, hu(-6.1, -2.0) + .34), .62, (0, 10, 24)); schaedel((4.0, -1.9, hu(4.0, -1.9) + .3), .5, (0, -14, -30)); ding('Lantern_01' if os.path.exists(Z + 'ph/Lantern_01') else 'wooden_lantern_01', .95, (-3.7, -1.5, hu(-3.7, -1.5)), (0, 0, 20)); punkt((-3.7, -1.9, hu(-3.7, -1.5) + .6), 42, (1, .55, .2), .1)
    flaeche((6.5, 26, 11), (0, 4, 1), 5, 7000, (.62, .74, 1)); flaeche((9, -4, 9), (3, 2, 1), 3, 260, (.55, .7, 1)); flaeche((-10, 0, 8), (-3, 3, 1), 3, 200, (.45, .6, 1)); cam((0, -12, 2.7), (0, 0, 2.95), None, 38)
elif n == 'wand':
    r = random.Random(8); fl_ = bildmat('dark_wooden_planks', .22, .8, (1, .95, 1), 1.6); hz = rauh(mat((.13, .085, .055), Roughness=.5), 11, .5, .03)
    kasten(W + 2, .55, .5, fl_, (0, -4.55, .2), 0, .06); netz([(-11, -4.8, 0), (11, -4.8, 0), (11, -8.5, 9), (-11, -8.5, 9)], [(3, 2, 1, 0)], fl_, False)
    ding('Rockingchair_01', 4.3, (7.9, -4.9, 1.9), (0, 0, -38), True); ding('painted_wooden_nightstand', 2.7, (-8.3, -4.9, 1.3), (0, 0, 14), True); kerze((-8.55, -2.25, 1.35), .62, .15, True, True, 34); ding('book_encyclopedia_set_01', 1.1, (-7.75, -2.25, 1.3), (0, 0, 20), True)
    ding('fancy_picture_frame_01', 2.7, (-8.45, .35, .1), (0, 0, 0), True); ding('fancy_picture_frame_02', 2.3, (8.5, 1.15, .1), (0, 5, 0), True); ding('fancy_picture_frame_01', 1.4, (-8.4, 3.35, .1), (0, -6, 0), True)
    ding('horse_statue_01', 1.7, (4.4, -5.15, 3.3), (0, 0, 30), True); ding('carved_wooden_elephant', 1.2, (-5.8, -5.2, 3.4), (0, 0, -30), True); ding('chess_set', 1.5, (-3.9, -5.3, 3.9), (0, 0, 10), True); ding('throw_pillows_01', 1.6, (5.9, -5.2, 2.8), (0, 0, 20), True)
    for i in range(10): # Bauklötze
        g_ = r.uniform(.30, .44); o = kasten(g_, g_, g_, mat(r.choice(((.25, .04, .03), (.05, .10, .16), (.32, .22, .07), (.30, .27, .22))), Roughness=.6), (r.uniform(-2.6, 3.4), -5.1 + g_ / 2 + r.uniform(-.1, .05), r.uniform(2.6, 4.4)), r.uniform(-.2, .2), .04); o.rotation_euler.y = r.uniform(0, 1.5)
    # Mobile an der Decke
    kurve([(0, 5.6, 2), (0, 4.75, 2)], .02, hz); kurve([(-1.6, 4.72, 2), (0, 4.78, 2), (1.6, 4.72, 2)], .045, hz)
    for x, l, k in ((-1.55, .55, 0), (-.75, .95, 1), (0, .6, 2), (.8, 1.05, 0), (1.55, .5, 1)):
        kurve([(x, 4.74, 2), (x, 4.74 - l, 2)], .012, hz); g_ = .26
        P = [(g_ * math.cos(a) * (1 if i % 2 else .45), g_ * math.sin(a) * (1 if i % 2 else .45)) for i, a in enumerate(np.linspace(0, 6.283, 11)[:-1])] if k == 0 else [(g_ * math.cos(a), g_ * math.sin(a)) for a in np.linspace(.7, 5.58, 18)] + [(g_ * .75 * math.cos(a) + .12, g_ * .75 * math.sin(a)) for a in np.linspace(5.2, 1.08, 14)] if k == 1 else [(g_ * .8 * math.cos(a), g_ * .8 * math.sin(a)) for a in np.linspace(0, 6.283, 24)[:-1]]
        m_ = len(P); netz([(u, v, d) for d in (0, .06) for u, v in P], [tuple(range(m_, 2 * m_)), tuple(range(m_))[::-1]] + [(i, (i + 1) % m_, m_ + (i + 1) % m_, m_ + i) for i in range(m_)], mat((.45, .36, .18), Metallic=.6, Roughness=.4), False, (x, 4.6 - l - g_ * .6, 2))
    # Spinnweben in den Ecken, Risse von Fingernägeln
    ne = mat((.35, .38, .42), Roughness=.6)
    for sx in (-1, 1):
        for i in range(9): a = i / 8 * 1.57; kurve([(sx * 9.6, 5.4, .3), (sx * (9.6 - 2.6 * math.cos(a)), 5.4 - 2.2 * math.sin(a), .3)], .006, ne)
        for q in (.5, .9, 1.35, 1.8, 2.2): kurve([(sx * (9.6 - q * 1.15 * math.cos(a) * (1 - .06 * (i % 2))), 5.4 - q * math.sin(a) * (1 - .06 * (i % 2)), .3) for i, a in enumerate(np.linspace(0, 1.57, 17))], .005, ne)
    flaeche((-9, 5, 9), (-7, -2, 1), 3, 130, (.5, .65, 1)); flaeche((9, 5, 9), (7.5, -2, 1), 3, 200, (.5, .65, 1)); flaeche((0, -3, 12), (0, -5, 3), 5, 150, (.5, .62, 1))
elif n == 'klinge':
    r = random.Random(10); pf_ = bildmat('cobblestone_floor_08', .16, .32, (.75, .85, 1), 2.4); gitter(24, 14, 200, 120, lambda x, y: .22 * fr(x * .3, y * .3, 4), pf_, -1.6)
    wa = mat((.01, .013, .018), Roughness=.03); gitter(24, 14, 4, 4, lambda x, y: 0, wa, -1.66) # Pfützen
    ha = hand((-9.6, .3, 1.3), 4.6, (-90, 0, 90), 1.15, False, rauh(mat((.05, .05, .055), Metallic=1, Roughness=.35), 12, .6, .02), .0) if False else None
    bl = bildmat('brown_mud_leaves_01', .35, .5, (1, .7, .5), 2)
    for i in range(150): # nasses Laub
        x, y = r.uniform(-7, 9.6), r.choice((-1, 1)) * r.uniform(3.5, 5.4); g_ = r.uniform(.14, .32); w = r.uniform(0, 6.28); o = netz([(-g_ * 1.5, 0, 0), (-g_ * .4, g_ * .7, .05), (g_ * .7, g_ * .5, .02), (g_ * 1.6, 0, .08), (g_ * .7, -g_ * .5, .02), (-g_ * .4, -g_ * .7, .05), (0, 0, -.03)], [(0, 1, 6), (1, 2, 6), (2, 3, 6), (3, 4, 6), (4, 5, 6), (5, 0, 6)], mat(r.choice(((.10, .035, .012), (.16, .06, .015), (.05, .03, .02), (.12, .015, .01))), Roughness=.35), True, (x, y, -1.45 + r.uniform(0, .12))); o.rotation_euler = (r.uniform(-.3, .3), r.uniform(-.3, .3), w); q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 1
    ei = rauh(mat((.13, .125, .13), Metallic=1, Roughness=.38), 7, .6, .03); go = rauh(mat((.40, .24, .08), Metallic=1, Roughness=.35), 7, .5, .02)
    ding('kite_shield', 5.2, (7.0, 5.6, -1.4), (0, 0, 30)) if False else None
    ding('ornate_medieval_mace', 5.6, (5.2, -4.65, -1.3), (90, 0, 96)); ding('ornate_medieval_dagger', 3.0, (-3.6, 4.6, -1.3), (90, 0, 70)); ding('kite_shield', 4.6, (7.9, 5.3, -1.5), (90, 0, 150))
    schaedel((1.6, 4.75, -.95), 1.15, (-58, 0, 160)); schaedel((-5.2, -4.6, -.95), 1.1, (-58, 0, 24)); km = BEIN()
    for A_, B_ in (((3.0, 4.2, -1.3), (4.6, 4.9, -1.2)), ((-2.6, -4.3, -1.3), (-1.0, -4.9, -1.2)), ((.2, -4.5, -1.35), (1.9, -4.2, -1.25))): knochen(A_, B_, .15, km)
    # Kette über dem Stein, Gravur und Edelstein an der Klinge
    P = [(9.8 - i * .30, -4.1 + .5 * math.sin(i * .35) , -1.2) for i in range(20)]
    for i, p in enumerate(P): bpy.ops.mesh.primitive_torus_add(major_radius=.17, minor_radius=.045, location=p, rotation=(math.radians(90 if i % 2 else 12), 0, .1)); o = bpy.context.object; o.scale.x = 1.4; o.data.materials.append(ei); bpy.ops.object.shade_smooth()
    for y in np.linspace(-5.2, 5.2, 9): bpy.ops.mesh.primitive_uv_sphere_add(radius=.24, location=(-8.35, y, 1.15)) if abs(y) > 1.8 else bpy.ops.mesh.primitive_uv_sphere_add(radius=.12, location=(-8.35, y, 1.5)); o = bpy.context.object; o.scale.z = .6; o.data.materials.append(go); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.82, location=(-8.4, 0, 1.45), segments=64, ring_count=32); o = bpy.context.object; o.scale.z = .55; o.data.materials.append(mat((.10, .001, .003), Roughness=.05, Coat_Weight=1, Emission_Color=(1, .02, .01, 1), Emission_Strength=.03)); bpy.ops.object.shade_smooth(); kurve([(-8.4 + .9 * math.cos(a), .9 * math.sin(a), 1.5) for a in np.linspace(0, 6.283, 40)[:-1]], .12, go, True)
    for w0 in (0, 2.1, 4.2): # Ranken auf der Parierstange
        for sy in (-1, 1): kurve([(-8.35 + .34 * math.sin(j * .55 + w0), sy * (1.6 + j * .16), 1.14 + .03 * math.cos(j)) for j in range(24)], .045, go)
    bt = mat((.10, .002, .004), Roughness=.08); 
    for i in range(34): x, y = r.gauss(6.5, 1.8), r.gauss(-.2, 1.8); g_ = r.uniform(.03, .20); bpy.ops.mesh.primitive_uv_sphere_add(radius=g_, location=(x, max(-3.3, min(3.3, y)), .27), segments=24, ring_count=12); o = bpy.context.object; o.scale = (r.uniform(1, 2.6), 1, .22); o.data.materials.append(bt); bpy.ops.object.shade_smooth()
    for x, y in ((-6.6, 4.5), (9.0, -2.0)): pass
    flaeche((-4, 9, 3), (0, 4.6, -1.4), 2, 700, (.6, .75, 1)); flaeche((4, -9, 3), (1, -4.6, -1.4), 2, 800, (1, .52, .26)); flaeche((9, 8, 3), (7, 5, -1.4), 1.5, 260, (1, .5, .25))
elif n == 'jute':
    r = random.Random(13); hz = bildmat('dark_wooden_planks', .24, .8, (1, .95, .85), 2); ei = rauh(mat((.12, .11, .10), Metallic=1, Roughness=.5), 7, .6, .03); st_ = mat((.17, .115, .04), Roughness=.7); ht = rauh(mat((.22, .23, .17), Roughness=.55), 40, .4, .01)
    kasten(22, 1.25, .8, hz, (0, 5.15, 1.4), 0, .08); kasten(22, 1.0, .9, hz, (0, -5.35, 1.5), 0, .08)
    for x in (-8, -4.4, 0, 4.2, 8.2):
        for y in (5.2, -5.3): bpy.ops.mesh.primitive_uv_sphere_add(radius=.17, location=(x, y, 1.9)); o = bpy.context.object; o.scale.z = .6; o.data.materials.append(ei); bpy.ops.object.shade_smooth()
    V, F = [], []
    for _ in range(900): # Stroh
        x, y = (r.gauss(-8.6, 1.1), r.uniform(-5, 4.5)) if r.random() < .4 else (r.gauss(8.9, .9), r.uniform(-5, 4.5)) if r.random() < .6 else (r.uniform(-9, 9), r.choice((4.4, -4.6)) + r.gauss(0, .25)); w = r.uniform(0, 6.28); L_ = r.uniform(.5, 1.6); z = 1.2 + r.uniform(0, .7); k = len(V); a, b = L_ / 2 * math.cos(w), L_ / 2 * math.sin(w); c_, s_ = .022 * math.sin(w), -.022 * math.cos(w); dz = r.uniform(-.2, .2); V += [(x - a - c_, y - b - s_, z - dz), (x - a + c_, y - b + s_, z - dz), (x + a + c_, y + b + s_, z + dz), (x + a - c_, y + b - s_, z + dz)]; F.append((k, k + 1, k + 2, k + 3))
    netz(V, F, st_, False)
    hand((-9.0, -6.0, 1.7), 3.1, (-82, 0, -8), [.25, .3, .45, .6], False, ht, .16); hand((8.9, 5.7, 1.9), 2.9, (-90, 0, 168), .55, False, ht, .16, True)
    ding('rubber_boots', 2.6, (8.6, -3.6, 1.0), (70, 0, 200)); ding('fishermans_hat', 2.5, (-8.6, 3.2, 1.2), (0, 0, 30)); schaedel((8.75, 1.0, 1.7), 1.35, (-64, 0, -26)); ding('wicker_basket_01', 2.1, (-8.8, -.6, .9), (0, 0, 20)); ding('hatchet', 2.6, (6.4, -4.5, 2.0), (90, 0, 76))
    da = bildmat('brown_leather', .3, .5, (.8, .7, .6), 1.6)
    for x in (-5.2, 5.4): kasten(.42, 13, .10, da, (x, 0, 1.25), .06 * (1 if x < 0 else -1), .03)
    ro = mat((.10, .012, .015), Roughness=.6); gt = mat((.05, .07, .03), Roughness=.6)
    for i in range(7): x, y = -1.6 + i * .5 + r.uniform(-.1, .1), -4.55 + r.uniform(-.12, .12); kurve([(x, y, 2.1), (x + .5, y + .2, 2.15), (x + 1.3, y + r.uniform(-.2, .4), 2.1)], .025, gt); [setattr(o_, 'rotation_euler', (r.uniform(.9, 1.5), 0, k * 2.4)) for k in range(9) for o_ in [gitter(2, 2, 5, 5, lambda u, v: .5 * (u * u + .3 * v * v), ro)] if not (setattr(o_, 'scale', (.15,) * 3) or setattr(o_, 'location', (x - .10 * math.cos(k * 2.4) * .8, y + .10 * math.sin(k * 2.4), 2.15)))]
    punkt((-8.8, -.6, 3.6), 60, (1, .6, .28), .2); flaeche((9, 5, 6), (7, 0, 1), 2, 420, (.8, .95, .7)); flaeche((-9.6, -5, 6), (-7.5, -2, 1), 2, 300, (1, .7, .4))
elif n == 'markt':
    r = random.Random(17); hz = bildmat('wood_table_worn', .2, .30, (1, .85, .75), 1.6); ei = rauh(mat((.10, .09, .09), Metallic=1, Roughness=.45), 8, .5, .02); FA = {-7.1: (1, .30, .18), -2.4: (.45, .65, 1), 2.4: (1, .72, .35), 7.1: (.45, 1, .78)}
    for i, x in enumerate((-7.1, -2.4, 2.4, 7.1)): # Bude: Pfosten, Querholz, zerrissenes Tuch, Lampe
        for u in (-1.95, 1.95): kasten(.16, .16, 6.6, hz, (x + u, -.3, 3.3), 0, .02)
        kasten(4.2, .18, .18, hz, (x, -.3, 6.35), 0, .03); kasten(3.7, .8, .10, hz, (x, 1.0, 4.55), 0, .02)
        tk = mat([c * .14 for c in FA[x]], Roughness=.85, Sheen_Weight=.4); K = 60; V, F = [], []
        for j in range(K + 1):
            u = j / K; X_ = x - 2.15 + 4.3 * u; e_ = .55 + .35 * abs(NO.noise(Vector((u * 7, i * 3, 1)))) + .22 * abs(math.sin(u * 12.566)); w_ = .10 * math.sin(u * 40 + i)
            V += [(X_, .4, 6.95 - .05 * math.sin(u * 3.14)), (X_, -.75 + w_ * .3, 6.42 - .06 * math.sin(u * 3.14)), (X_, -.85 + w_, 6.40 - e_)]
        for j in range(K): F += [(3 * j + a, 3 * j + a + 1, 3 * j + a + 4, 3 * j + a + 3) for a in (0, 1)]
        netz(V, F, tk)
        lx = x + (1.35 if i % 2 else -1.35); kurve([(lx, -.6, 6.3), (lx, -.6, 5.35)], .018, ei); ding('caged_hanging_light' if i % 2 else 'wooden_lantern_01', .75, (lx, -.6, 4.65), (0, 0, 30 * i)); punkt((lx, -1.0, 4.95), 95, FA[x], .08); flaeche((x, -5, 7.5), (x, 0, 5), 2, 90, FA[x])
    for i, x in enumerate((-7.1, -2.4, 2.4, 7.1)): kutte((x + (.45, -.2, .1, -.3)[i], .35, 3.92), .78, [.010 + c * .010 for c in FA[x]], i * 2.3, (8, -6, 5, -9)[i]); flaeche((x + 1.2, 2.0, 5.6), (x, .2, 3.7), .8, 60, FA[x])
    # Ware
    ding('brass_vase_01', .95, (-8.45, -1.0, 2.1)); ding('brass_vase_04', .8, (-5.8, -1.1, 2.1)); ding('treasure_chest', 1.3, (-6.0, -2.9, 0), (0, 0, 24)); ding('wine_bottles_01', 1.15, (-3.6, -.7, 2.1), (0, 0, 30)); ding('ornate_mirror_01', 1.3, (-1.1, -.6, 2.1), (0, 0, -20)); ding('seadogs_compass', .5, (-3.2, -1.8, 2.12), (0, 0, 20)); ding('old_gas_mask', .85, (1.0, -.9, 2.1), (0, 0, 24)); ding('brass_goblets', .75, (3.75, -.9, 2.1)); ding('ceramic_vase_01', .8, (5.75, -.8, 2.1)); schaedel((8.35, -1.1, 2.45), .72, (0, 4, -18)); schaedel((5.9, -1.4, 2.32), .45, (0, -8, 20))
    for x, g_ in ((-7.9, .55), (-6.6, .5), (-2.9, .6), (-1.7, .5), (1.7, .55), (3.1, .6), (6.4, .55), (7.8, .5)): n_ = r.choice(('brass_vase_02', 'jug_01', 'brass_pot_01', 'lion_head', 'marble_bust_01', 'ceramic_vase_01', 'brass_vase_03')); ding(n_, g_ * 1.3, (x, 1.0, 4.6), (0, 0, r.uniform(-30, 30)))
    for x, y, g_, nm in ((-9.4, -2.6, 1.6, 'wooden_crate_01'), (-4.75, -2.3, 1.7, 'wooden_barrels_01'), (0, -2.2, 1.5, 'wooden_crate_01'), (4.8, -2.4, 1.5, 'wicker_basket_01'), (9.4, -2.7, 1.7, 'wooden_barrels_01'), (.55, -3.1, .8, 'wooden_bucket_01'), (4.4, -3.4, .7, 'jug_01')): ding(nm, g_, (x, y, 0), (0, 0, r.uniform(-30, 30)))
    for i in range(22): x = r.uniform(-9.5, 9.5); y = r.uniform(-4.4, -2.6); kerze((x, y, 0), r.uniform(.12, .5), r.uniform(.07, .12), False, i % 4 == 0, 5) if i % 2 else None
    for x, k in ((-4.75, 9), (0, 7), (4.75, 10)): # Ketten und Knochen zwischen den Buden
        for j in range(k * 3): bpy.ops.mesh.primitive_torus_add(major_radius=.07, minor_radius=.018, location=(x, -.3, 6.9 - j * .105), rotation=(math.radians(90), 0, math.radians(90 * (j % 2)))); o = bpy.context.object; o.scale.y = 1.35; o.data.materials.append(ei)
        ding(r.choice(('lion_head', 'horse_head', 'old_gas_mask')), .8, (x, -.3, 6.9 - k * .315 - .85), (0, 0, r.uniform(-25, 25)))
elif n == 'gitter':
    s.render.film_transparent = True; r = random.Random(4); go = rauh(mat((.38, .22, .07), Metallic=1, Roughness=.36), 40, .4, .004); hz = bildmat('dark_wooden_planks', .6, .5, (1, .62, .48), 1.8); ht = rauh(mat((.20, .13, .11), Roughness=.55), 60, .5, .004)
    for y in (1.47, -1.47): kasten(5.8, .16, .16, hz, (0, y, .16), 0, .03)
    for i in range(24):
        for y in (1.47, -1.47): bpy.ops.mesh.primitive_uv_sphere_add(radius=.028, location=(-2.64 + i * .23, y, .25)); o = bpy.context.object; o.data.materials.append(go); bpy.ops.object.shade_smooth()
    # Finger greifen von hinten durchs Gitter
    for x, y, w, sp_, l_ in ((-1.10, -.62, 20, .10, False), (2.32, .98, -28, .12, True), (-2.36, .92, 35, .08, False), (1.02, -.98, -12, .12, True)): HAND_KURZ = .35; hand((x, y - .28, -.16), .50, (-78, 0, w), [.55, .7, .8, .9], False, ht, sp_, l_); c_, s_ = math.cos(math.radians(w)), math.sin(math.radians(w)); q = kurve([(x + .10 * s_, y - .28 - .10 * c_, -.17), (x + .5 * s_, y - .28 - .45 * c_, -.40), (x + 1.4 * s_, y - .28 - 1.3 * c_, -1.0)], .11, rauh(mat((.030, .010, .008), Roughness=.85, Sheen_Weight=.4), 30, .5, .01))
    # Rosenkranz
    P = [(-.62 + .34 * math.sin(a), 1.42 - .62 * (1 - math.cos(a)) * .5 - .02, .34) for a in np.linspace(0, 6.283, 44)[:-1]]; pe = mat((.09, .006, .008), Roughness=.12)
    for i, p in enumerate(P): bpy.ops.mesh.primitive_uv_sphere_add(radius=.024 if i % 7 else .034, location=p, segments=20, ring_count=12); o = bpy.context.object; o.data.materials.append(pe if i % 7 else go); bpy.ops.object.shade_smooth()
    kasten(.045, .34, .035, go, (-.62, .56, .34), 0, .008); kasten(.20, .045, .035, go, (-.62, .63, .34), 0, .008)
    for x, h in ((-2.5, .26), (-2.33, .17), (-2.18, .22), (2.52, .25), (2.35, .16), (2.2, .21), (-2.02, .12), (2.05, .11), (-.95, .10), (1.42, .13)): kerze((x, -1.40, .34), h, .05, True, True, .55)
    WE = mat((.45, .40, .36), Roughness=.7)
    for x0, y0, sx, sy in ((-2.7, 1.4, 1, -1), (2.7, 1.4, -1, -1)): [kurve([(x0, y0, .2), (x0 + sx * .7 * math.cos(a), y0 + sy * .7 * math.sin(a), .2)], .0016, WE) for a in np.linspace(0, 1.57, 8)]; [kurve([(x0 + sx * q * math.cos(a) * (1 - .06 * (i % 2)), y0 + sy * q * math.sin(a) * (1 - .06 * (i % 2)), .2) for i, a in enumerate(np.linspace(0, 1.57, 15))], .0013, WE) for q in (.18, .32, .46, .6)]
elif n == 'greift': # Hand allein, für Grab und Karren
    s.render.film_transparent = True; hand((0, 0, -4.4), 5.6, (0, 0, 0), [.18, .30, .26, .5], False, rauh(mat((.17, .20, .18), Roughness=.55), 34, .5, .012), .09); flaeche((-4, -5, 5), (0, 0, 0), 1.5, 460, (1, .62, .32)); flaeche((5, -1, 5), (0, 0, 0), 1.5, 700, (.5, .7, 1)); cam((0, -20, 0), (0, 0, 0), 14)
elif n[:3] == 'rad': # einzelne Räder, die sich im Spiel drehen
    s.render.film_transparent = True; k = int(n[3]); f, z, sp_ = (((.42, .26, .09), 36, 6), ((.30, .13, .06), 24, 5), ((.50, .36, .16), 16, 4))[k]; m = rauh(mat(f, Metallic=1, Roughness=.34), 6, .35, .02); zahnrad(3.6, z, .5, m, sp_); bpy.ops.mesh.primitive_uv_sphere_add(radius=.55, location=(0, -.2, 0)); bpy.context.object.data.materials.append(m); bpy.ops.object.shade_smooth()
    for w in (0, 2.09, 4.19): flaeche((7 * math.cos(w), -6, 7 * math.sin(w)), (0, 0, 0), 4, 420, (1, .72, .42))
    cam((0, -20, 0), (0, 0, 0), 7.6 * 1920 / 1080)
