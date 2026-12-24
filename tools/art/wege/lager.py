"""Lagerplatz als echte Szene: python3 lager.py <werk> <ziel> feuer|wahl [breite] [strahlen] [m,f,s]
feuer: fünf Dinge um das Feuer (Ausruhen, Rufen, Tauschen, Verbessern, Stärken). wahl: derselbe Platz tief und nah, das Feuer weit hinten unscharf, vorn Platz für Karten.
Je Bild drei Lichter einzeln, das Spiel mischt sie (src/game/lager.ts): lager_<bild>_m Mond, _f Feuer, _s Licht von vorn (auf das Gezeigte)."""
import bpy, sys, os, math, random, numpy as np, cv2
from mathutils import Vector, Matrix
WERK, ZIEL, ART = sys.argv[1:4]; W = int(sys.argv[4]) if len(sys.argv) > 4 else 1920; SPP = int(sys.argv[5]) if len(sys.argv) > 5 else 128; LI = (sys.argv[6] if len(sys.argv) > 6 else 'm,f,s').split(','); H = W*9//16; PH = WERK+'/ph/'; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/')
random.seed(3); hx = lambda s: tuple((int(s[i:i+2], 16)/255)**2.2 for i in (1, 3, 5)); U = random.uniform
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.use_denoising = True; cy.max_bounces = 5; cy.use_adaptive_sampling = True; cy.sample_clamp_indirect = 4
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; sc.view_settings.view_transform = 'Raw'
def link(o): sc.collection.objects.link(o); return o
def knoten(n): m = bpy.data.materials.new(n); m.use_nodes = True; return m, m.node_tree, m.node_tree.nodes['Principled BSDF']
def bild(nt, p, farbe=False): t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(p); t.image.colorspace_settings.name = 'sRGB' if farbe else 'Non-Color'; return t
def foto(n, gr, ton=(1, 1, 1), hoch=.02, stark=.6):
    """Stoff aus Poly-Haven-Bildern, über die Lage im Raum gelegt."""
    m, nt, b = knoten(n); tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1/gr,)*3; nt.links.new(tc.outputs['UV'], mp.inputs[0]); c, r, h = [bild(nt, f'{PH}{n}/{k}.jpg', k == 'c') for k in 'crh']
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[7].default_value = (*ton, 1); bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Distance'].default_value = hoch; bu.inputs['Strength'].default_value = stark
    for t in (c, r, h): nt.links.new(mp.outputs[0], t.inputs[0])
    nt.links.new(c.outputs[0], mx.inputs[6]); nt.links.new(mx.outputs[2], b.inputs['Base Color']); nt.links.new(r.outputs[0], b.inputs['Roughness']); nt.links.new(h.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal']); return m
def stoff(n, farbe, rau=.5, metall=0, **k):
    m, nt, b = knoten(n); b.inputs['Base Color'].default_value = (*farbe, 1); b.inputs['Roughness'].default_value = rau; b.inputs['Metallic'].default_value = metall
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
rs = np.random.default_rng(5); NZ = [rs.random((n, n)) for n in (7, 13, 29)]
def hoehe(x, y):
    v = 0
    for q, (n, a) in enumerate(((7, .30), (13, .12), (29, .05))): u, w = (x/22+.5)*(n-1.01), (y/22+.35)*(n-1.01); i, j = int(np.clip(u, 0, n-2)), int(np.clip(w, 0, n-2)); fu, fw = np.clip(u-i, 0, 1), np.clip(w-j, 0, 1); z = NZ[q]; v += a*((z[j, i]*(1-fu)+z[j, i+1]*fu)*(1-fw)+(z[j+1, i]*(1-fu)+z[j+1, i+1]*fu)*fw-.5)
    platz = min(1, max(0, (math.hypot(x, (y-.8)*1.1)-3.4)/4)); return v*(.12+platz)+platz**2*.9
# Boden
n = 420; vs = [((i/(n-1)-.5)*26, (j/(n-1)-.32)*26) for j in range(n) for i in range(n)]; me = bpy.data.meshes.new('B'); me.from_pydata([(x, y, hoehe(x, y)) for x, y in vs], [], [(j*n+i, j*n+i+1, (j+1)*n+i+1, (j+1)*n+i) for j in range(n-1) for i in range(n-1)]); uv = me.uv_layers.new(); idx = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', idx); uv.data.foreach_set('uv', (np.array(vs, np.float32)[idx]).ravel()); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); link(bpy.data.objects.new('B', me)); me.materials.append(foto('forrest_ground_01', 2.6, (.62, .56, .50), .10, 1.0))
vor = {}
def modell(n):
    if n in vor: return vor[n]
    da = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PH}{n}/m.gltf'); neu = [o for o in bpy.data.objects if o not in da]; me = [o for o in neu if o.type == 'MESH']; bpy.context.view_layer.update(); v = np.array([o.matrix_world @ Vector(b) for o in me for b in o.bound_box]); c = bpy.data.collections.new(n)
    for o in me:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw; [k.objects.unlink(o) for k in list(o.users_collection)]; c.objects.link(o)
    for o in neu:
        if o.type != 'MESH': bpy.data.objects.remove(o)
    vor[n] = (c, v.min(0), v.max(0)); return vor[n]
def stell(n, gr, x, y, z=None, dreh=0, kipp=(0, 0)):
    """gr: längste Seite. z: Höhe der Unterkante, ohne Angabe steht es auf dem Boden."""
    c, lo, hi = modell(n); s = gr/(hi-lo).max(); e = bpy.data.objects.new(n, None); e.instance_type = 'COLLECTION'; e.instance_collection = c; e.rotation_euler = (*kipp, math.radians(dreh)); e.scale = (s,)*3; R = e.rotation_euler.to_matrix(); q = [R @ (Vector((a, b, d))*s) for a in (lo[0], hi[0]) for b in (lo[1], hi[1]) for d in (lo[2], hi[2])]; mi = sum(q, Vector())/8
    zu = min(v.z for v in q); z0 = hoehe(x, y) if z is None else z; e.location = (x-mi.x, y-mi.y, z0-zu-.01); link(e); return z0+max(v.z for v in q)-zu
def netz(n, v, f, m, glatt=True):
    me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); me.materials.append(m); [setattr(p, 'use_smooth', glatt) for p in me.polygons]; return link(bpy.data.objects.new(n, me))
RINDE = foto('bark_brown_02', 1.2, (.55, .52, .5), .06, 1.0)
def stamm(x, y, r, h):
    n, k = 26, 16; v = []; uvs = []; dx, dy = U(-.5, .5), U(-.4, .4)
    for j in range(k):
        t = j/(k-1); rr = r*(1+.9*math.exp(-t*16)-.35*t)
        for i in range(n): a = i/n*math.tau; q = rr*(1+.10*math.sin(a*3+x)+.06*math.sin(a*7+y)+.25*math.exp(-t*14)*max(0, math.sin(a*5+x))); v.append((x+math.cos(a)*q+dx*t*t, y+math.sin(a)*q+dy*t*t, hoehe(x, y)-.1+t*h))
    f = [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(k-1) for i in range(n)]; o = netz('Stamm', v, f, RINDE); l = o.data.uv_layers.new()
    for p in o.data.polygons:
        for q, li in enumerate(p.loop_indices): j, i = divmod(p.index, n); l.data[li].uv = ((i+(q in (1, 2)))/n*math.tau*r, (j+(q in (2, 3)))/(k-1)*h)
for x, y, r in [(-6.4, 5.2, .42), (-4.3, 8.0, .36), (-2.2, 9.6, .40), (.6, 11, .34), (2.9, 9.2, .45), (5.0, 7.2, .38), (6.9, 5.0, .46), (-8.2, 3.0, .5), (8.8, 2.6, .5), (-5.6, 11, .5), (4.4, 12.5, .5), (-.6, 14, .5), (7.4, 10, .5), (-8.8, 8, .5), (1.8, 14.5, .4), (-3.4, 13.5, .4)]: stamm(x, y, r, 9)
for _ in range(34):
    x, y = U(-9, 9), U(3.6, 12)
    if math.hypot(x, y-1.5) > 4.0: stell('fir_sapling_medium', U(1.6, 3.6), x, y, dreh=U(0, 360))
for _ in range(60):
    a = U(-.25, math.pi+.25); d = U(3.6, 6.5); stell(random.choice(('fern_02', 'fern_02', 'grass_medium_01', 'nettle_plant')), U(.5, 1.0), math.cos(a)*d, .6+math.sin(a)*d*.9, dreh=U(0, 360))
for x, y, g in [(-4.6, 2.9, 1.5), (4.7, 3.0, 1.7), (-3.3, 4.6, 1.1), (3.5, 5.0, 1.3)]: stell('rock_moss_set_01', g*1.5, x, y, hoehe(x, y)-.15, U(0, 360))
for _ in range(26):
    x, y = U(-4.5, 4.5), U(-2, 3.8); stell(random.choice(('bark_debris_01', 'dry_branches_medium_01')), U(.25, .8), x, y, dreh=U(0, 360))
# Feuerstelle
FX, FY = 0, 2.35; stein = foto('scuba_suede', 1, (.3, .3, .3)) if 0 else stoff('Stein', (.10, .095, .09), .85)
for i in range(13): a = i/13*math.tau; stell('boulder_01', U(.30, .42), FX+math.cos(a)*.72, FY+math.sin(a)*.66, hoehe(FX, FY)-.05, U(0, 360))
for i in range(9):  # Scheite, lehnen gegeneinander
    a = i/9*math.tau+.2; c = bpy.data.curves.new('S', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = U(.045, .075); c.bevel_resolution = 4; s = c.splines.new('POLY'); s.points.add(1); s.points[0].co = (FX+math.cos(a)*.50, FY+math.sin(a)*.46, hoehe(FX, FY)+.03, 1); s.points[1].co = (FX-math.cos(a+.4)*.07, FY-math.sin(a+.4)*.07, hoehe(FX, FY)+U(.42, .60), 1); c.use_fill_caps = True; o = link(bpy.data.objects.new('S', c)); c.materials.append(stoff('Kohle', (.035, .022, .016), .9))
FZ = hoehe(FX, FY)
if ART == 'feuer':
    # 1 Ausruhen: gerollte Decke mit Riemen, daneben ein Kissen
    x0, y0 = -2.42, .62; w = foto('wool_boucle', .5, (.50, .16, .12), .01, 1); v = []; f = []; n = 150; breit = 1.05; R0 = hoehe(x0, y0)
    for i in range(n): t = i/(n-1); a = t*math.tau*4.6; r = .045+.215*t; [v.append((math.cos(a)*r, b*breit*(1+.012*math.sin(a*1.7)), math.sin(a)*r)) for b in np.linspace(-.5, .5, 14)]
    f = [(i*14+j, i*14+j+1, (i+1)*14+j+1, (i+1)*14+j) for i in range(n-1) for j in range(13)]; o = netz('Decke', v, f, w); so = o.modifiers.new('d', 'SOLIDIFY'); so.thickness = .026; l = o.data.uv_layers.new()
    for p in o.data.polygons:
        i, j = divmod(p.index, 13)
        for q, li in enumerate(p.loop_indices): l.data[li].uv = ((i+(q > 1))/n*4.6, (j+(q in (1, 2)))/13*breit)
    o.location = (x0, y0, R0+.27); o.rotation_euler = (0, 0, math.radians(62)); leder = stoff('Leder', (.10, .045, .02), .45)
    for b in (-.27, .27): bpy.ops.mesh.primitive_torus_add(major_radius=.282, minor_radius=.018, rotation=(math.pi/2, 0, 0)); t = bpy.context.object; t.data.materials.append(leder); t.scale = (1, 1, 2.2); t.matrix_world = o.matrix_basis @ Matrix.Translation((0, b, 0)) @ t.matrix_basis; bpy.ops.object.shade_smooth()
    stell('brass_goblets', .40, -1.98, .10, dreh=20)
    # 2 Rufen: Laterne auf einem Stumpf
    z = stell('tree_stump_01', .85, -1.12, .55, hoehe(-1.12, .55)-.08, 40); stell('Lantern_01', .74, -1.12, .52, z-.12, 25); LAT = (-1.12, .52, z+.16)
    # 3 Tauschen: drei Karten, an einen Stein gelehnt
    stell('boulder_01', .55, 0, .55, hoehe(0, .55)-.14, 80); gr = .44
    for i, (k, st, dx, ro) in enumerate((('adern', 'epic', -.24, 13), ('himmel', 'rare', .24, -13), ('klinge', 'legendary', 0, 0))):
        im = cv2.imread(f'{A}karte_{k}.webp', cv2.IMREAD_UNCHANGED); ra = cv2.imread(f'{A}rahmen_{st}.webp', cv2.IMREAD_UNCHANGED).astype(np.float32)/255; bi = np.zeros_like(ra); bi[..., 3] = 1; q = cv2.resize(im[..., :3], (820, 1160)).astype(np.float32)/255; bi[30:1190, 30:850, :3] = q; bi[30:1190, 30:850, 3] = 1; al = ra[..., 3:]; bi[..., :3] = bi[..., :3]*(1-al)+ra[..., :3]*al; p = f'{WERK}/k_{k}.png'; cv2.imwrite(p, (bi[..., :3]*255).astype(np.uint8))
        m, nt, b = knoten('K'+k); t = bild(nt, p, True); nt.links.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .32; b.inputs['Coat Weight'].default_value = .5; hh = gr*1220/880; o = netz('K', [(-gr/2, 0, 0), (gr/2, 0, 0), (gr/2, 0, hh), (-gr/2, 0, hh)], [(0, 1, 2, 3)], m, False); l = o.data.uv_layers.new()
        for li, u in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): l.data[li].uv = u
        o.modifiers.new('d', 'SOLIDIFY').thickness = .012; o.rotation_euler = (math.radians(-24), math.radians(ro), math.radians(-ro*.4)); o.location = (dx, .20+.05*(i < 2)-.03*i, hoehe(dx, .2)+.02+(.06 if i < 2 else 0))
    # 4 Verbessern: Hammer auf dem Hackklotz
    z = stell('tree_stump_02', .80, 1.15, .55, hoehe(1.15, .55)-.02, 120); stell('cross_pein_hammer', .66, 1.13, .47, z-.05, 152, kipp=(math.radians(8), math.radians(14)))
    # 5 Stärken: Schale und Topf mit Essen
    stell('brass_pot_01', .66, 2.62, .90, dreh=30); z = hoehe(2.2, .3); stell('wooden_bowl_01', .56, 2.20, .30, dreh=0)
    for x, y, g in ((2.12, .28, .17), (2.27, .37, .16), (2.24, .22, .17)): stell('food_apple_01', g, x, y, z+.06, U(0, 360))
    stell('croissant', .30, 2.62, .20, dreh=60)
    ka = ((0, -4.6, 2.35), (0, 1.35, .62), 33, None)
else:
    stell('rock_moss_set_02', 1.6, -3.0, .4, hoehe(-3, .4)-.15, 30); stell('rock_moss_set_02', 1.7, 3.2, .2, hoehe(3.2, .2)-.15, 200); stell('tree_stump_01', 1.0, 2.5, 2.2, hoehe(2.5, 2.2)-.15, 200); stell('Lantern_01', .6, 2.5, 2.2, hoehe(2.5, 2.2)+.42, 100); stell('dead_tree_trunk', 3.4, -3.0, 2.8, hoehe(-3, 2.8)-.05, 30)
    for x in np.linspace(-3.6, 3.6, 30): stell(random.choice(('grass_medium_01', 'grass_medium_02', 'fern_02', 'bark_debris_01')), U(.22, .5), x+U(-.1, .1), U(-2.1, -1.2), dreh=U(0, 360))
    ka = ((0, -4.6, .92), (0, 1.0, 1.02), 30, (2.35, 1.1))
cam = link(bpy.data.objects.new('K', bpy.data.cameras.new('K'))); cam.location = ka[0]; cam.rotation_euler = (Vector(ka[1])-Vector(ka[0])).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = ka[2]; sc.camera = cam
if ka[3]: cam.data.dof.use_dof = True; cam.data.dof.focus_distance = ka[3][0]; cam.data.dof.aperture_fstop = ka[3][1]*.35; cam.data.dof.aperture_blades = 7
def licht(art, farbe, kraft, ort, ziel=None, **k):
    l = bpy.data.lights.new('L', art); l.color = hx(farbe); l.energy = kraft; o = link(bpy.data.objects.new('L', l)); o.location = ort
    for a, v in k.items(): setattr(l, a, v)
    if ziel: o.rotation_euler = (Vector(ziel)-Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
    return o
G = dict(m=[licht('SUN', '#9fc0ff', 1.5, (0, 0, 0), angle=.02)], f=[], s=[]); G['m'][0].rotation_euler = Vector((-.55, .62, .62)).to_track_quat('Z', 'Y').to_euler()
for dx, dy, z, e in ((0, 0, .55, 230), (.16, -.12, .85, 130), (-.14, .08, 1.15, 70)): G['f'].append(licht('POINT', '#ff8a38', e, (FX+dx, FY+dy, FZ+z), shadow_soft_size=.16))
if ART == 'feuer': G['s'] = [licht('SPOT', '#fff0dc', 260, (x*1.02+.35, -2.6, 3.6), (x, .55, .3), spot_size=math.radians(20), spot_blend=.9, shadow_soft_size=.25) for x in (-2.3, -1.12, 0, 1.15, 2.35)]; G['f'].append(licht('POINT', '#ffb050', 14, LAT, shadow_soft_size=.04))
else: G['s'] = [licht('AREA', '#ffffff', 60, (0, -.9, 1.1), (0, 1.5, .0), shape='RECTANGLE', size=5.6, size_y=1.3)]; G['f'].append(licht('POINT', '#ffb050', 14, (2.5, 2.2, hoehe(2.5, 2.2)+.7), shadow_soft_size=.04))
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
# Dunst zwischen den Stämmen
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 8.6, 2)); d = bpy.context.object; d.scale = (30, 9, 8); m = bpy.data.materials.new('Dunst'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); aus = nt.nodes.new('ShaderNodeOutputMaterial'); vo = nt.nodes.new('ShaderNodeVolumeScatter'); vo.inputs['Density'].default_value = .045; vo.inputs['Anisotropy'].default_value = .5; nt.links.new(vo.outputs[0], aus.inputs['Volume']); d.data.materials.append(m)
im = sc.render.image_settings; im.file_format = 'OPEN_EXR'; im.color_depth = '16'
from bpy_extras.object_utils import world_to_camera_view as wk
bpy.context.view_layer.update(); p = wk(sc, cam, Vector((FX, FY, FZ+.12))); p2 = wk(sc, cam, Vector((FX, FY, FZ+1.12))); print('Feuer bei', round(p.x*1920), round((1-p.y)*1080), 'Höhe 1 =', round((p2.y-p.y)*1080))
for k in LI:
    for g, l in G.items(): [setattr(o, 'hide_render', g != k) for o in l]
    bg.inputs[0].default_value = (*hx('#26406e'), 1) if k == 'm' else (0, 0, 0, 1); bg.inputs[1].default_value = .55 if k == 'm' else 0; sc.render.filepath = f'{WERK}/l_{ART}_{k}.exr'; bpy.ops.render.render(write_still=True)
    import OpenEXR; a = OpenEXR.File(sc.render.filepath).channels(); a = (a['RGB'] if 'RGB' in a else a['RGBA']).pixels[..., :3].astype(np.float32); q = np.percentile(a, 99.4); a = a/q; a = a*(1+a*.12)/(1+a*.6); print(k, 'weiß bei', q); cv2.imwrite(f'{ZIEL}/lager_{ART}_{k}.webp', (np.clip(a, 0, 1)**(1/2.2)*255+.5).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 84])
