"""Theke des Nachtkiosks und was auf ihr steht: python3 theke.py <werk> <ziel> theke|sirup|naschwerk|umtausch|politur [strahlen]
theke: Brett unter der Neonröhre, laden_theke.webp. Die Dinge einzeln mit Schatten und durchsichtigem Grund, laden_<ding>.webp. Vorlagen Poly Haven (CC0), Flasche selbst gedreht."""
import bpy, sys, os, math, numpy as np, cv2, OpenEXR
from mathutils import Vector
WERK, ZIEL, ART = sys.argv[1:4]; SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 96; PH = WERK+'/ph/'; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/')
W, H = (1920, 640) if ART == 'theke' else (560, 480); hx = lambda s: tuple((int(s[i:i+2], 16)/255)**2.2 for i in (1, 3, 5))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.use_denoising = True; cy.max_bounces = 10; cy.transmission_bounces = 10; cy.sample_clamp_indirect = 4
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; sc.view_settings.view_transform = 'Raw'; sc.render.film_transparent = ART != 'theke'
def link(o): sc.collection.objects.link(o); return o
def knoten(n): m = bpy.data.materials.new(n); m.use_nodes = True; return m, m.node_tree, m.node_tree.nodes['Principled BSDF']
def bild(nt, p, farbe=False): t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(p); t.image.colorspace_settings.name = 'sRGB' if farbe else 'Non-Color'; return t
def stoff(n, farbe, rau=.5, metall=0, **k):
    m, nt, b = knoten(n); b.inputs['Base Color'].default_value = (*farbe, 1); b.inputs['Roughness'].default_value = rau; b.inputs['Metallic'].default_value = metall
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
def netz(n, v, f, m, glatt=True):
    me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); me.materials.append(m); [setattr(p, 'use_smooth', glatt) for p in me.polygons]; return link(bpy.data.objects.new(n, me))
def dreh(n, profil, m, k=64):
    """Drehkörper aus (Radius, Höhe)."""
    v = [(r*math.cos(i/k*math.tau), r*math.sin(i/k*math.tau), z) for r, z in profil for i in range(k)]; f = [(j*k+i, j*k+(i+1) % k, (j+1)*k+(i+1) % k, (j+1)*k+i) for j in range(len(profil)-1) for i in range(k)]; return netz(n, v, f, m)
def stell(n, gr, x, y, z=0, dreh=0, kipp=(0, 0)):
    da = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PH}{n}/m.gltf'); neu = [o for o in bpy.data.objects if o not in da]; bpy.context.view_layer.update(); e = link(bpy.data.objects.new(n, None)); v = np.array([o.matrix_world @ Vector(b) for o in neu if o.type == 'MESH' for b in o.bound_box]); lo, hi = v.min(0), v.max(0); s = gr/(hi-lo).max()
    for o in neu:
        if o.parent is None: o.parent = e
    e.scale = (s,)*3; e.rotation_euler = (*map(math.radians, kipp), math.radians(dreh)); bpy.context.view_layer.update(); q = np.array([e.matrix_world @ Vector((a, b, c)) for a in (lo[0], hi[0]) for b in (lo[1], hi[1]) for c in (lo[2], hi[2])]); mi = (q.min(0)+q.max(0))/2; e.location = (x-mi[0], y-mi[1], z-q[:, 2].min()); return e
def licht(art, farbe, kraft, ort, ziel=(0, 0, .3), **k):
    l = bpy.data.lights.new('L', art); l.color = hx(farbe); l.energy = kraft; o = link(bpy.data.objects.new('L', l)); o.location = ort; o.rotation_euler = (Vector(ziel)-Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
    for a, v in k.items(): setattr(l, a, v)
    return o
kam = lambda ort, ziel, f: (lambda c: (setattr(c, 'location', ort), setattr(c, 'rotation_euler', (Vector(ziel)-Vector(ort)).to_track_quat('-Z', 'Y').to_euler()), setattr(c.data, 'lens', f), setattr(sc, 'camera', c)))(link(bpy.data.objects.new('K', bpy.data.cameras.new('K'))))
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (*hx('#5a4a8a'), 1); bg.inputs[1].default_value = .10
if ART == 'theke':
    n = 'dark_wooden_planks'; m, nt, b = knoten('Holz'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.42, .42, .42); mp.inputs['Rotation'].default_value = (0, 0, math.pi/2); nt.links.new(tc.outputs['Object'], mp.inputs[0]); c, r, h = [bild(nt, f'{PH}{n}/{k}.jpg', k == 'c') for k in 'crh']; bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Distance'].default_value = .05; bu.inputs['Strength'].default_value = .8
    for t in (c, r, h): t.projection = 'BOX'; t.projection_blend = .1; nt.links.new(mp.outputs[0], t.inputs[0])
    nt.links.new(c.outputs[0], b.inputs['Base Color']); nt.links.new(h.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal']); ro = nt.nodes.new('ShaderNodeMath'); ro.operation = 'MULTIPLY'; ro.inputs[1].default_value = .62; nt.links.new(r.outputs[0], ro.inputs[0]); nt.links.new(ro.outputs[0], b.inputs['Roughness'])
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, .75, -.09)); o = bpy.context.object; o.scale = (14, 3.5, .18); bpy.ops.object.transform_apply(location=False, scale=True); o.data.materials.append(m); o.modifiers.new('b', 'BEVEL').width = .03
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, .85, -1.2)); o = bpy.context.object; o.scale = (14, 3.3, 2.1); bpy.ops.object.transform_apply(location=False, scale=True); o.data.materials.append(m)
    kam((0, -6.2, 5.0), (0, .35, -.05), 40); licht('AREA', '#ff4fb0', 95, (1.4, 3.6, 2.6), (.8, .4, 0), shape='RECTANGLE', size=6, size_y=.12); licht('POINT', '#ff9a4a', 190, (-4.6, -.4, 1.9), shadow_soft_size=.1); licht('POINT', '#8fa8ff', 150, (4.5, -2.5, 3), shadow_soft_size=.4)
else:
    bpy.ops.mesh.primitive_plane_add(size=8); bpy.context.object.is_shadow_catcher = True; kam((0, -4.4, 2.9), (0, 0, .40), 80)
    licht('AREA', '#ff3fae', 150, (.8, 2.2, 1.9), shape='RECTANGLE', size=3, size_y=.15); licht('AREA', '#ffd2a0', 95, (-2.2, -2.0, 2.6), size=.7); licht('POINT', '#a8b8ff', 16, (2.4, -1.4, 1.6), shadow_soft_size=.3)
    if ART == 'sirup':
        glas = stoff('Glas', (1, .97, .98), .03, Transmission_Weight=1, IOR=1.45); saft = stoff('Saft', hx('#ff2f86'), .08, Transmission_Weight=.75, IOR=1.35, Emission_Color=(*hx('#ff2a80'), 1), Emission_Strength=.35)
        P = [(0, 0), (.27, 0), (.31, .03), (.32, .10), (.32, .50), (.29, .60), (.18, .70), (.115, .76), (.105, .93), (.135, .94), (.135, .99), (.09, .99)]; dreh('F', P+[(.075, .98), (.08, .78), (.16, .67), (.262, .58), (.29, .49), (.29, .08), (.25, .04), (0, .035)], glas)
        dreh('S', [(0, .04), (.245, .045), (.284, .085), (.284, .46), (0, .462)], saft); m, nt, b = knoten('Kork'); no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 34; ra = nt.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].color = (*hx('#5a3a22'), 1); ra.color_ramp.elements[1].color = (*hx('#c08a58'), 1); nt.links.new(no.outputs[0], ra.inputs[0]); nt.links.new(ra.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .9
        dreh('K', [(0, .90), (.074, .90), (.084, 1.08), (.076, 1.10), (0, 1.10)], m); fad = stoff('Faden', hx('#a07a4a'), .9)
        for z in (.80, .825, .85): bpy.ops.mesh.primitive_torus_add(location=(0, 0, z), major_radius=.120, minor_radius=.013); bpy.context.object.data.materials.append(fad); bpy.ops.object.shade_smooth()
        zahn = stoff('Zahn', hx('#f4ead8'), .25, Coat_Weight=.6)
        for x, y, r in ((.52, -.22, 20), (.66, -.02, 110), (-.50, -.26, 70)):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=.1, location=(x, y, .075)); o = bpy.context.object; o.scale = (1, .85, .8); o.rotation_euler[2] = math.radians(r); o.data.materials.append(zahn); bpy.ops.object.shade_smooth()
            for v in o.data.vertices: a = math.atan2(v.co.y, v.co.x); v.co *= 1+.10*math.cos(a*4)*max(0, 1-abs(v.co.z)*9)+.06*(v.co.z > .05)*math.cos(a*4)
    elif ART == 'naschwerk': stell('carved_wooden_plate', 1.5, 0, 0, 0, 20); stell('strawberry_chocolate_cake', .86, -.06, .10, .07, 200); stell('food_lychee_01', .26, .46, -.26, .08, 40); stell('food_lychee_01', .24, .22, -.42, .08, 160)
    elif ART == 'politur': stell('cross_pein_hammer', 1.45, -.10, -.16, 0, 64, (90, 0)); stell('small_oil_can_01', .95, .42, .34, 0, 200)
    else:
        for i, (k, dx, y, ro) in enumerate((('blitz', -.34, .16, 14), ('henker', .30, -.02, -12))):
            ra = cv2.imread(A+'rahmen_'+('epic' if i else 'common')+'.webp', -1).astype(np.float32)/255; k = k if os.path.exists(A+f'karte_{k}.webp') else ('funke' if i == 0 else 'klinge'); im = cv2.imread(A+f'karte_{k}.webp')[..., :3]; bi = np.ones_like(ra); q = cv2.resize(im, (820, 1160)).astype(np.float32)/255; bi[..., :3] = 0; bi[30:1190, 30:850, :3] = q; al = ra[..., 3:]; bi[..., :3] = bi[..., :3]*(1-al)+ra[..., :3]*al; p = f'{WERK}/t_{i}.png'; cv2.imwrite(p, bi*255)
            m, nt, b = knoten('K'); t = bild(nt, p, True); nt.links.new(t.outputs[0], b.inputs['Base Color']); nt.links.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .12; b.inputs['Roughness'].default_value = .3; b.inputs['Coat Weight'].default_value = .5; g = .80; hh = g*1220/880; o = netz('K', [(-g/2, 0, 0), (g/2, 0, 0), (g/2, 0, hh), (-g/2, 0, hh)], [(0, 1, 2, 3)], m, False); l = o.data.uv_layers.new()
            for li, u in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): l.data[li].uv = u
            o.modifiers.new('d', 'SOLIDIFY').thickness = .014; o.rotation_euler = (math.radians(-26), math.radians(ro), math.radians(-ro*.6)); o.location = (dx, y, .0)
im = sc.render.image_settings; im.file_format = 'OPEN_EXR'; im.color_mode = 'RGB' if ART == 'theke' else 'RGBA'; im.color_depth = '16'; sc.render.filepath = f'{WERK}/t_{ART}.exr'; 'nur' in sys.argv or bpy.ops.render.render(write_still=True) # nur: allein die Nachbearbeitung
a = list(OpenEXR.File(sc.render.filepath).channels().values())[0].pixels.astype(np.float32); f, al = a[..., :3], a[..., 3:]
if ART != 'theke': f = f/np.maximum(al, 1e-3)
if ART != 'theke': yy, xx = np.mgrid[0:H, 0:W]; al = al*np.clip(np.minimum.reduce([xx, W-1-xx, yy, H-1-yy])/70, 0, 1)[..., None]**(1-np.clip(f.max(-1, keepdims=True)*40, 0, 1)) # der Schatten läuft vor dem Rand aus
print(ART, 'weiß', q := np.percentile(f[al[..., 0] > .6] if ART != 'theke' else f, 98.5)); f = f/q*1.1; f = np.clip(f*(1+f*.12)/(1+f*.5), 0, 1)**(1/2.2)
if ART == 'theke': l = f.mean(-1, keepdims=True); yy, xx = np.mgrid[0:H, 0:W]; f = (f*.42+l*.58*np.array([1.0, .80, .90]))*(.30+.42*np.exp(-((xx-1120)/760)**2)*np.exp(-((yy-150)/330)**2)+.16*np.exp(-((xx-80)/420)**2))[..., None]*1.25; f = f[36:]
g = (f*255+.5).astype(np.uint8)[..., ::-1]
if ART != 'theke': g = np.dstack([g, (np.clip(al, 0, 1)*255).astype(np.uint8)])
cv2.imwrite(f'{ZIEL}/laden_{ART}.webp', g, [cv2.IMWRITE_WEBP_QUALITY, 86])
