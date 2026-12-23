"""Kleine echte Gegenstände der Bosse, fotorealistisch: python dinge.py <ordner> noten|scherben|muenze|zahn|herz [proben] [nur,…]
   noten: schwarz angelaufenes Silber, grün glühende Risse (Rattenfänger). scherben: Spiegelglas mit dicker Bruchkante (Spiegelkönigin). muenze: Gold mit eingeprägtem Zahn, zahn: Backenzahn (Rumpelstilzchen). herz: Lebkuchenherz mit Zuckerguss (Knusperhexe).
   Je Form mehrere Winkel, damit das Licht beim Drehen stehen bleibt: warm von links, kaltes Mondlicht rechts oben. Zusammensetzen: dingebau.py"""
import sys, math, os, random, bpy, bmesh
from mathutils import Matrix, Vector
out, was = sys.argv[1:3]; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 80; NUR = [int(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else None
os.makedirs(out, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
P = bpy.data.objects.new('p', None); S.collection.objects.link(P)
class M:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.n, s.l = s.m.node_tree.nodes, s.m.node_tree.links; s.b = s.n['Principled BSDF']; s.geo = s.n.new('ShaderNodeTexCoord').outputs['Object']
    def no(s, scale, det=8, rough=.62, dist=0):
        x = s.n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = det; x.inputs['Roughness'].default_value = rough; x.inputs['Distortion'].default_value = dist; s.l.new(s.geo, x.inputs['Vector']); return x.outputs[0]
    def zellen(s, scale):
        d = s.n.new('ShaderNodeTexNoise'); d.inputs['Scale'].default_value = scale*1.4; s.l.new(s.geo, d.inputs['Vector']); a = s.n.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; s.l.new(d.outputs[1], a.inputs[0]); a.inputs[1].default_value = (.32,)*3; s.l.new(s.geo, a.inputs[2])
        x = s.n.new('ShaderNodeTexVoronoi'); x.feature = 'DISTANCE_TO_EDGE'; x.inputs['Scale'].default_value = scale; s.l.new(a.outputs[0], x.inputs['Vector']); return x.outputs[0]
    def ramp(s, f, *st):
        r = s.n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
        while len(e) < len(st): e.new(.5)
        for x, (p, c) in zip(e, st): x.position = p; x.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        s.l.new(f, r.inputs[0]); return r.outputs[0]
    def mal(s, a, b):
        x = s.n.new('ShaderNodeMath'); x.operation = 'MULTIPLY'; s.l.new(a, x.inputs[0]); s.l.new(b, x.inputs[1]) if hasattr(b, 'node') else setattr(x.inputs[1], 'default_value', b); return x.outputs[0]
    def ein(s, name, v): s.l.new(v, s.b.inputs[name]) if hasattr(v, 'node') else setattr(s.b.inputs[name], 'default_value', v)
    def beule(s, h, staerke, tief):
        x = s.n.new('ShaderNodeBump'); x.inputs['Strength'].default_value = staerke; x.inputs['Distance'].default_value = tief; s.l.new(h, x.inputs['Height']); s.l.new(x.outputs[0], s.b.inputs['Normal'])
def ding(me, m, glatt=True, sub=0, bevel=0):
    o = bpy.data.objects.new('d', me); S.collection.objects.link(o); o.parent = P
    for x in m if isinstance(m, list) else [m]: me.materials.append(x.m)
    for p in me.polygons: p.use_smooth = glatt
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    if sub: b = o.modifiers.new('s', 'SUBSURF'); b.levels = b.render_levels = sub
    return o
def rohr(punkte, dicke, m, breit=1.):
    c = bpy.data.curves.new('r', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = 6; s = c.splines.new('BEZIER'); s.bezier_points.add(len(punkte)-1); c.materials.append(m.m)
    for b, p, d in zip(s.bezier_points, punkte, dicke): b.co = p; b.radius = d; b.handle_left_type = b.handle_right_type = 'AUTO'
    c.resolution_u = 24; c.use_fill_caps = True; o = bpy.data.objects.new('r', c); S.collection.objects.link(o); o.parent = P; o.scale = (1, breit, 1); return o
def platte(ecken, dicke, mats, rund=.02):
    """Fläche in der Bildebene (x, z), nach hinten ausgezogen. mats[0] vorn und hinten, mats[1] an der Kante."""
    bm = bmesh.new(); v = [bm.verts.new((x, -dicke/2, z)) for x, z in ecken]; f = bm.faces.new(v); r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)], vec=(0, dicke, 0)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for q in bm.faces: q.material_index = 0 if abs(q.normal.y) > .7 else len(mats)-1
    me = bpy.data.meshes.new('p'); bm.to_mesh(me); return ding(me, mats, False, 0, rund)
def zack(E, saat):
    """Bruchkante: Zwischenpunkte, leicht verschoben."""
    R = random.Random(saat); o = []
    for a, b in zip(E, E[1:]+E[:1]):
        dx, dz = b[0]-a[0], b[1]-a[1]; n = max(2, int(math.hypot(dx, dz)/.16)); o += [(a[0]+dx*i/n-dz*q, a[1]+dz*i/n+dx*q) for i in range(n) for q in [R.uniform(-.022, .022) if i else 0]]
    return o
def kopf(x, z, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, location=(x, 0, z), rotation=(0, -.42, 0)); o = bpy.context.object; o.scale = (.47, .33, .34); o.data.materials.append(m.m); o.parent = P
    for p in o.data.polygons: p.use_smooth = True
WINKEL = [0]; FORMEN = 1; MASS = 3.0; KIPP = 0
if was == 'noten':
    m = M('silber'); z = m.zellen(1.15); riss = m.ramp(z, (0., 1.), (.010, .5), (.022, 0.)); fein = m.no(9, 10, .7); m.ein('Base Color', m.ramp(m.no(3.2), (.30, (.20, .25, .23)), (.48, (.62, .70, .66)), (.74, (.92, .97, .94)))); m.ein('Metallic', 1.); m.ein('Roughness', m.ramp(fein, (.3, .16), (.72, .46)))
    m.ein('Emission Color', m.ramp(m.no(4), (.35, (.0, .50, .12)), (.7, (.01, .9, .24)))); m.ein('Emission Strength', m.mal(riss, 3.)); m.beule(m.ramp(z, (0., 0.), (.09, 1.)), .7, .05)
    WINKEL = [-54, -36, -18, 0, 18, 36, 54]; FORMEN = 2
    def bau(f):
        if f == 0:
            kopf(-.24, -.78, m); rohr([(.13, 0, -.70), (.135, 0, .1), (.14, 0, 1.12)], [.095, .09, .10], m); rohr([(.12, 0, 1.08), (.34, .02, .72), (.66, .10, .42), (.70, .16, .02), (.52, .20, -.26)], [.15, .19, .15, .085, .015], m)
        else:
            for x, y in ((-.62, -.86), (.46, -.70)): kopf(x-.02, y, m)
            for x, a, b in ((-.25, -.78, .86), (.83, -.62, 1.02)): rohr([(x, 0, a), (x, 0, (a+b)/2), (x, 0, b)], [.09, .086, .09], m)
            platte([(-.31, .62), (.89, .78), (.89, 1.10), (-.31, .94)], .15, [m], .035); platte([(-.29, .30), (.87, .46), (.87, .60), (-.29, .44)], .11, [m], .03)
elif was == 'scherben':
    s = M('spiegel'); s.ein('Base Color', s.ramp(s.no(1.8, 10, .7, .6), (.28, (.34, .42, .56)), (.42, (.78, .86, .96)), (.7, (.92, .97, 1.)))); s.ein('Metallic', 1.); s.ein('Roughness', s.ramp(s.no(6, 10, .75), (.55, .01), (.80, .16))); s.beule(s.no(.55, 0, .3), .34, .42)
    k = M('kante'); k.ein('Base Color', (.30, .62, .86, 1)); k.ein('Transmission Weight', .75); k.ein('Roughness', .06); k.ein('IOR', 1.5); k.ein('Emission Color', (.18, .52, 1., 1)); k.ein('Emission Strength', .5); k.beule(k.no(7, 6, .6), .8, .08)
    WINKEL = [-58, -28, 0, 30, 60]; FORMEN = 3; KIPP = .24
    def bau(f): platte(zack([[(-.30, -1.30), (.16, -.62), (.52, .30), (.30, 1.22), (-.12, .72), (-.46, .10)], [(-.92, -.42), (-.20, -.86), (.62, -.70), (1.04, .12), (.18, .82), (-.42, .52)], [(-.74, -.96), (.20, -.52), (1.02, .92), (.30, .66), (-.52, .30)]][f], f), .17, [s, k], .03)
elif was == 'zahn':
    z = M('schmelz'); z.ein('Base Color', z.ramp(z.no(2.4, 8, .6), (.32, (.60, .42, .20)), (.5, (.86, .76, .56)), (.7, (.95, .91, .80)))); z.ein('Roughness', z.ramp(z.no(6), (.35, .16), (.75, .42))); z.ein('Subsurface Weight', .35); z.ein('Subsurface Radius', (.4, .25, .12)); z.ein('Coat Weight', .5); z.beule(z.no(5, 8, .65), .35, .05)
    WINKEL = [-58, -28, 0, 30, 60]; MASS = 2.9; KIPP = .16
    def bau(f):
        bpy.ops.object.metaball_add(type='BALL'); o = bpy.context.object; o.data.resolution = o.data.render_resolution = .05; o.data.threshold = .55; o.data.elements.clear()
        for x, y, h, q in [(-.30, -.18, .62, .52), (.30, -.18, .62, .52), (-.28, .22, .60, .50), (.28, .22, .60, .50), (0, 0, .34, .72), (0, 0, .05, .62)] + [(d*(.30+.10*i/6-.10*(i/6)**3), .04, -.16-.18*i, .40-.036*i) for d in (-1, 1) for i in range(7)]:
            e = o.data.elements.new(); e.co = (x, y, h); e.radius = q
        o.data.materials.append(z.m); o.parent = P
elif was == 'herz':
    te = M('teig'); te.ein('Base Color', te.ramp(te.no(5, 12, .72), (.32, (.085, .026, .009)), (.55, (.24, .085, .028)), (.75, (.40, .17, .06)))); te.ein('Roughness', .82); te.beule(te.no(8, 12, .75), .9, .07)
    u = M('guss'); u.ein('Base Color', (1., .72, .82, 1)); u.ein('Roughness', .28); u.ein('Subsurface Weight', .4); u.ein('Coat Weight', .6)
    WINKEL = [-58, -28, 0, 30, 60]; KIPP = .16
    def bau(f):
        H = [(.068*16*math.sin(a)**3, .068*(13*math.cos(a)-5*math.cos(2*a)-2*math.cos(3*a)-math.cos(4*a))+.12) for a in [i*2*math.pi/72 for i in range(72)]]; platte(H, .34, [te], .10)
        def spur(E, y, d): c = rohr([(x, y+.012*math.sin(i*2.1), z) for i, (x, z) in enumerate(E)], [d*(1+.25*math.sin(i*2.6)) for i in range(len(E))], u); c.data.splines[0].use_cyclic_u = True
        spur([(x*.84, z*.84+.01) for x, z in H[::2]], -.19, .042); spur([(x*.38, z*.38+.04) for x, z in H[::4]], -.19, .034)
        for i in range(9): a = i*2*math.pi/9; bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=.052, location=(.63*.95*math.sin(a), -.19, .60*math.cos(a)*.8+.10)); q = bpy.context.object; q.data.materials.append(u.m); q.parent = P
else:
    g = M('gold'); g.ein('Base Color', g.ramp(g.no(4, 10, .7), (.28, (.60, .28, .05)), (.45, (1., .62, .16)), (.8, (1., .78, .32)))); g.ein('Metallic', 1.); g.ein('Roughness', g.ramp(g.no(10, 10, .72), (.40, .10), (.80, .34))); g.beule(g.no(12, 8, .6), .16, .03)
    WINKEL = [0, 24, 46, 66, 84]; MASS = 2.7; KIPP = .10
    def bau(f):
        bm = bmesh.new(); R = [(0, -.07), (.80, -.07), (.84, -.13), (.98, -.13), (1.02, -.09), (1.02, .09), (.98, .13), (.84, .13), (.80, .07), (0, .07)]; n = 160; ring = [[bm.verts.new(((r+(.012*math.cos(i*math.pi) if r > 1 else 0))*math.cos(i*2*math.pi/n), y, r*math.sin(i*2*math.pi/n))) for i in range(n)] for r, y in R if r]
        for a, b in zip(ring, ring[1:]): [bm.faces.new((a[i], a[(i+1) % n], b[(i+1) % n], b[i])) for i in range(n)]
        bm.faces.new(ring[0]); bm.faces.new(ring[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('m'); bm.to_mesh(me); ding(me, g, True, 0, .012)
        # Zahn, erhaben auf beiden Seiten: Krone mit Höckern, zwei Wurzeln
        zahn = [(-.40, .34), (-.30, .50), (-.12, .47), (0, .40), (.12, .47), (.30, .50), (.40, .34), (.38, .10), (.30, -.14), (.26, -.50), (.17, -.56), (.09, -.26), (0, -.12), (-.09, -.26), (-.17, -.56), (-.26, -.50), (-.30, -.14), (-.38, .10)]; o = platte(zahn, .27, [g], .05); b = o.modifiers['b']; b.segments = 5
        for i in range(32): a = i*2*math.pi/32; bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=.028, location=(.71*math.cos(a), -.075, .71*math.sin(a))); q = bpy.context.object; q.data.materials.append(g.m); q.parent = P
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 6; S.render.film_transparent = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - High Contrast'; S.view_settings.exposure = .4; S.render.resolution_x, S.render.resolution_y = 320, 290
# Umgebung mit hellen und dunklen Flecken: Ohne etwas zum Spiegeln sieht Metall wie Plastik aus
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; n, l = W.node_tree.nodes, W.node_tree.links; t = n.new('ShaderNodeTexCoord'); x = n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = 2.1; x.inputs['Detail'].default_value = 3; l.new(t.outputs['Generated'], x.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .44; r.color_ramp.elements[0].color = (.006, .008, .014, 1); r.color_ramp.elements[1].position = .70; r.color_ramp.elements[1].color = (.55, .70, 1., 1) if was != 'muenze' else (1., .82, .55, 1); l.new(x.outputs[0], r.inputs[0]); l.new(r.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = 1.9 if was == 'muenze' else .9 if was != 'noten' else 1.7
if was == 'scherben':  # Fenster und Kronleuchter: scharfe helle Streifen im Dunkeln
    wv = n.new('ShaderNodeTexWave'); wv.bands_direction = 'DIAGONAL'; wv.inputs['Scale'].default_value = 3.4; wv.inputs['Distortion'].default_value = 4.5; wv.inputs['Detail'].default_value = 1.2; l.new(t.outputs['Generated'], wv.inputs['Vector']); l.new(wv.outputs[1], r.inputs[0]); r.color_ramp.elements[0].position = .34; r.color_ramp.elements[1].position = 1.; r.color_ramp.elements[1].color = (.62, .80, 1., 1); r.color_ramp.elements[0].color = (.012, .022, .05, 1); n['Background'].inputs[1].default_value = 1.05
def licht(ort, groesse, watt, farbe):
    L = bpy.data.lights.new('l', 'AREA'); L.size = groesse; L.energy = watt; L.color = farbe; o = bpy.data.objects.new('l', L); S.collection.objects.link(o); o.location = ort; o.rotation_euler = (-Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
licht((-4.2, -3.0, .2), 1.4, 330, (1, .58, .26)); licht((3.4, .8, 3.8), 1.2, 520, (.55, .74, 1)); licht((.6, -5, 4), 2.6, 90, (.75, .86, 1)); licht((-2.8, 2.8, 2.4), .8, 160, (.4, 1, .6) if was == 'noten' else (.8, .85, 1))
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = MASS; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; co.rotation_euler = (math.pi/2, 0, 0); co.location = (0, -12, 0)
for f in range(FORMEN):
    alt = set(bpy.data.objects); bau(f); neu = [o for o in bpy.data.objects if o not in alt]
    for i, w in enumerate(WINKEL):
        nr = f*len(WINKEL)+i
        if NUR and nr not in NUR: continue
        P.rotation_euler = (KIPP, 0, math.radians(w)); S.render.filepath = os.path.join(out, f'{was}_{nr:02d}.png'); bpy.ops.render.render(write_still=True)
    for o in neu: bpy.data.objects.remove(o)
