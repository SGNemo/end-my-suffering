"""Die große Glocke des Glöckners, fotorealistisch: python glocke.py <ordner> [bilder] [proben] [nur,…]
   Pendelt in der Bildebene, das Licht bleibt stehen: warm vom Lagerfeuer links unten, kaltes Mondlicht rechts oben. Dazu ein Stück Kette, das sich nahtlos stapeln lässt.
   Ausgabe: g_00.png … (Winkel -60° bis 60°, positiv schwingt nach rechts) und kette.png. Zusammensetzen: glockenbau.py"""
import sys, math, os, bpy
from mathutils import Matrix, Vector, noise
out = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 25; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 96; NUR = [int(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else None
os.makedirs(out, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def mat(name, bronze):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; geo = n.new('ShaderNodeTexCoord').outputs['Object']
    def no(scale, det=9, rough=.62, dist=0, st=None):
        x = n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = det; x.inputs['Roughness'].default_value = rough; x.inputs['Distortion'].default_value = dist; v = geo
        if st: mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = st; l.new(geo, mp.inputs[0]); v = mp.outputs[0]
        l.new(v, x.inputs['Vector']); return x.outputs[0]
    def ramp(f, *st):
        r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
        while len(e) < len(st): e.new(.5)
        for x, (p, c) in zip(e, st): x.position = p; x.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        l.new(f, r.inputs[0]); return r.outputs[0]
    def mix(f, a, c, mode='MIX'):
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = mode; l.new(f, x.inputs[0]) if hasattr(f, 'node') else setattr(x.inputs[0], 'default_value', f); l.new(a, x.inputs[6]); l.new(c, x.inputs[7]); return x.outputs[2]
    if bronze:
        ao = n.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .16; aof = ramp(ao.outputs['AO'], (.35, 1.), (.85, 0.))
        grund = ramp(no(2.6), (.30, (.085, .040, .014)), (.52, (.30, .150, .050)), (.75, (.50, .275, .095)))
        lauf = no(3.4, 10, .7, .4, (3.2, 3.2, .42)); gr = no(7.5, 10, .72); gruen = ramp(gr, (.3, (.030, .105, .082)), (.7, (.13, .30, .225)))
        ma = n.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; l.new(aof, ma.inputs[0]); ma.inputs[1].default_value = .22; l.new(lauf, ma.inputs[2]); pat = ramp(ma.outputs[0], (.49, 0.), (.63, .9))
        l.new(mix(pat, grund, gruen), b.inputs['Base Color']); inv = ramp(pat, (0., 1.), (1., .12)); l.new(inv, b.inputs['Metallic'])
        r = mix(pat, ramp(no(11), (.3, .20), (.7, .48)), ramp(gr, (0., .7), (1., .95))); l.new(r, b.inputs['Roughness'])
    else:
        ro = ramp(no(9), (.35, (.035, .030, .028)), (.62, (.16, .070, .030))); l.new(ro, b.inputs['Base Color']); b.inputs['Metallic'].default_value = .75; b.inputs['Roughness'].default_value = .55
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .55; bp.inputs['Distance'].default_value = .035; l.new(no(13, 12, .7), bp.inputs['Height']); b2 = n.new('ShaderNodeBump'); b2.inputs['Strength'].default_value = .35; b2.inputs['Distance'].default_value = .12; l.new(no(2.2, 3), b2.inputs['Height']); l.new(bp.outputs[0], b2.inputs['Normal']); l.new(b2.outputs[0], b.inputs['Normal'])
    return m
BR, EI = mat('bronze', True), mat('eisen', False)
gl = bpy.data.objects.new('glocke', None); S.collection.objects.link(gl)
def mesh(name, V, F, m, sub=0, papa=gl):
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); o = bpy.data.objects.new(name, me); S.collection.objects.link(o); me.materials.append(m); o.parent = papa
    for p in me.polygons: p.use_smooth = True
    if sub: x = o.modifiers.new('s', 'SUBSURF'); x.levels = x.render_levels = sub
    return o
# Rippe einer echten Kirchenglocke: Schlagring unten am dicksten, Flanke, Schulter, Haube. Außen hoch, innen zurück.
A = [(1.00, 0), (1.03, .03), (1.035, .07), (1.01, .13), (.965, .20), (.945, .235), (.955, .25), (.955, .275), (.935, .29), (.895, .36), (.825, .52), (.765, .70), (.72, .88), (.69, 1.04), (.695, 1.055), (.695, 1.085), (.675, 1.10), (.668, 1.17), (.676, 1.18), (.676, 1.205), (.655, 1.22), (.645, 1.27), (.61, 1.33), (.53, 1.385), (.40, 1.42), (.22, 1.445), (.0001, 1.45)]
I = [(.93, .005), (.90, .06), (.86, .16), (.80, .32), (.73, .52), (.67, .74), (.62, .98), (.585, 1.18), (.52, 1.29), (.35, 1.35), (.0001, 1.36)]
def fein(P, k=5):
    o = []
    for (a, b), (c, d) in zip(P, P[1:]): o += [(a+(c-a)*i/k, b+(d-b)*i/k) for i in range(k)]
    return o+[P[-1]]
def dreh(P, seg, beule):
    V, F = [], []
    for r, z in P:
        for i in range(seg):
            a = i/seg*math.tau; q = Vector((r*math.cos(a), r*math.sin(a), z)); k = 1+beule*noise.noise(q*2.1)+.35*beule*noise.noise(q*6)
            riss = 0.
            if beule and z < .62: d = abs(a-(4.05+.05*math.sin(z*23)+.03*math.sin(z*51))); riss = max(0, 1-d/(.020*(1-z/.62)+.004))*.10
            V.append((q.x*(k-riss), q.y*(k-riss), z+(.014*noise.noise(q*5) if z < .05 else 0)))
    m = len(P)
    for j in range(m-1):
        for i in range(seg): F.append((j*seg+i, j*seg+(i+1) % seg, (j+1)*seg+(i+1) % seg, (j+1)*seg+i))
    return V, F
mesh('mantel', *dreh(fein(A)+[], 288, .016), BR); mesh('innen', *[x if k == 0 else [f[::-1] for f in x] for k, x in enumerate(dreh([(1.0, 0)]+fein(I), 144, .008))], BR)
def rohr(P, r, m, papa=gl, zu=False):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = 6; c.resolution_u = 10; s = c.splines.new('NURBS'); s.points.add(len(P)-1); s.use_cyclic_u = zu; s.use_endpoint_u = not zu; s.order_u = 3
    for p, q in zip(s.points, P): p.co = (*q[:3], 1); p.radius = q[3] if len(q) > 3 else r
    o = bpy.data.objects.new('c', c); S.collection.objects.link(o); c.materials.append(m); o.parent = papa; return o
# Relief: Ranken und Totenköpfchen im Fries, dazu Zierband aus Zacken
def an(a, z, d=0.):
    for (r, u), (s, v) in zip(A[3:], A[4:]):
        if min(u, v) <= z <= max(u, v): q = r+(s-r)*(z-u)/(v-u+1e-9); return ((q+d)*math.cos(a), (q+d)*math.sin(a), z)
for i in range(18):
    a = i/18*math.tau
    rohr([(*an(a+.05*math.sin(t/7*6.28)+.30*t/7, .40+.055*math.sin(t/7*6.28*1.5), .002), .013*(1-.4*t/7)) for t in range(8)], .012, BR); rohr([(*an(a+.17, .72+.028*k, .0), .011) for k in range(-3, 4)], .01, BR); rohr([(*an(a+.17+.012*k*(1 if k % 2 else -1), .73, .0), .009) for k in range(-5, 6)], .01, BR)
for i in range(40):
    a = i/40*math.tau; rohr([(*an(a-.05, .955, .0), .010), (*an(a, .915, .003), .012), (*an(a+.05, .955, .0), .010)], .01, BR)
# Krone: sechs Henkel und der Mittelbogen
for i in range(6):
    a = i/6*math.tau+.26; f = lambda r, z: (r*math.cos(a), r*math.sin(a), z)
    rohr([(*f(.36, 1.40), .075), (*f(.40, 1.55), .06), (*f(.33, 1.70), .058), (*f(.17, 1.75), .06), (*f(.02, 1.76), .07)], .06, BR)
rohr([(-.13, 0, 1.44, .085), (-.15, 0, 1.72, .08), (0, 0, 1.92, .08), (.15, 0, 1.72, .08), (.13, 0, 1.44, .085)], .08, BR)
# Klöppel
kl = bpy.data.objects.new('kl', None); S.collection.objects.link(kl); kl.parent = gl; kl.location = (0, 0, 1.30)
rohr([(0, 0, 0, .045), (0, 0, -.5, .05), (0, 0, -.95, .07), (0, 0, -1.10, .15), (0, 0, -1.20, .185), (0, 0, -1.30, .15), (0, 0, -1.37, .06), (0, 0, -1.55, .05), (0, 0, -1.58, .03)], .05, EI, kl)
# Kette, ein Glied je .30, abwechselnd gedreht
def glied(z, quer, papa):
    f = (lambda x, h: (0, x, z+h)) if quer else (lambda x, h: (x, 0, z+h)); return rohr([f(math.cos(w)*.105, math.sin(w)*.13+(.075 if math.sin(w) > 0 else -.075)) for w in [k/10*math.tau+.31 for k in range(10)]], .046, EI, papa, True)
STUMPF = [glied(2.06+.30*i, i % 2, gl) for i in range(1)]
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 5; S.render.film_transparent = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - High Contrast'; S.view_settings.exposure = .35; S.render.resolution_x, S.render.resolution_y = 640, 580
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.035, .05, .085, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .55
def flaeche(ort, ziel, groesse, watt, farbe):
    L = bpy.data.lights.new('l', 'AREA'); L.size = groesse; L.energy = watt; L.color = farbe; o = bpy.data.objects.new('l', L); S.collection.objects.link(o); o.location = ort; o.rotation_euler = (Vector(ziel)-Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
flaeche((-4.2, -3.4, -1.0), (0, 0, .8), 1.6, 420, (1, .50, .17)); flaeche((3.8, 1.8, 3.6), (0, 0, .8), 1.2, 620, (.50, .70, 1)); flaeche((.5, -5, 4.5), (0, 0, .8), 3.2, 75, (.62, .74, 1)); flaeche((-3.6, 2.6, 2.6), (0, 0, 1), .8, 170, (1, .62, .3))
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co
# Bildmaß: 640 Punkte = 3.4 Einheiten, Glockenmitte (Höhe .85) in Bildmitte. Blick leicht von unten in die Öffnung.
cam.ortho_scale = 3.4; NEIG = math.radians(-11); M = Vector((0, 0, .85)); co.rotation_euler = (math.pi/2-NEIG, 0, 0); co.location = M+Vector((0, -12*math.cos(NEIG), 12*math.sin(NEIG)))
def schuss(name): S.render.filepath = os.path.join(out, name); bpy.ops.render.render(write_still=True)
for i in range(N):
    if NUR is not None and i not in NUR: continue
    w = math.radians(-60+120*i/max(1, N-1)); gl.matrix_world = Matrix.Translation(M) @ Matrix.Rotation(-w, 4, 'Y') @ Matrix.Rotation(.35, 4, 'Z') @ Matrix.Translation(-M); kl.rotation_euler = (0, -w*.33, 0); schuss(f'g_{i:02d}.png')
if NUR is None or -1 in NUR:
    for o in list(bpy.data.objects):
        if o.type in ('MESH', 'CURVE'): bpy.data.objects.remove(o)
    p = bpy.data.objects.new('p', None); S.collection.objects.link(p); [glied(-3+.30*i, i % 2, p) for i in range(28)]
    # Ausschnitt genau zehn Glieder hoch: lässt sich nahtlos stapeln
    co.rotation_euler = (math.pi/2, 0, 0); co.location = (0, -12, 1.0); S.render.resolution_x, S.render.resolution_y = 160, 960; cam.ortho_scale = 3.0; schuss('kette.png')
