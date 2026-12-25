"""Drei Kerzenstummel auf Eisendornen für das Hauptmenü: python3 kerzen.py <ziel> [strahlen]. titel_kerzen.webp: je Kerze ein Feld 150×240, R von der eigenen Flamme durchleuchtet, G kaltes Licht, B warmes Licht von rechts (Nachbarn, Krone). Docht oben bei (75, 60)."""
import bpy, sys, math, numpy as np, cv2, OpenEXR
from mathutils import Vector, noise
ZIEL = sys.argv[1]; SPP = int(sys.argv[2]) if len(sys.argv) > 2 else 96
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = SPP; cy.use_denoising = True; cy.max_bounces = 8
sc.render.resolution_x, sc.render.resolution_y = 450, 240; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Raw'
def link(o): sc.collection.objects.link(o); return o
def stoff(n, f, rau, met=0, sss=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*f, 1); b.inputs['Roughness'].default_value = rau; b.inputs['Metallic'].default_value = met; b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.5, .22, .09); b.inputs['Subsurface Scale'].default_value = .5; return m
wachs = stoff('W', (.82, .72, .54), .38, 0, 1); eisen = stoff('E', (.10, .10, .11), .42, .9); docht = stoff('D', (.01, .01, .01), .9)
def netz(n, v, f, m): me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); me.materials.append(m); [setattr(p, 'use_smooth', True) for p in me.polygons]; return link(bpy.data.objects.new(n, me))
def dreh(n, prof, m, fn=None, k=96):
    v = []
    for j, (r, z) in enumerate(prof):
        for i in range(k):
            a = i/k*math.tau; q = Vector((r*math.cos(a), r*math.sin(a), z)); v.append(tuple(fn(q, a, r, z) if fn else q))
    return netz(n, v, [(j*k+i, j*k+(i+1) % k, (j+1)*k+(i+1) % k, (j+1)*k+i) for j in range(len(prof)-1) for i in range(k)], m)
LEUCHT = []
for c, (hoehe, r0, saat) in enumerate(((1.15, .30, 3), (.82, .34, 11), (1.42, .27, 23))):
    X = (c-1)*1.5; TOP = .60; bo = TOP-hoehe
    def wachsform(q, a, r, z, s=saat, bo=bo, X=X, r0=r0, h=hoehe):
        t = (z-bo)/h; k = 0
        for i in range(7): # Tropfen laufen verschieden weit herunter
            wo = noise.random_vector(seed_ofs=0) if False else math.fmod(abs(math.sin((i+1)*12.98*s))*437.5, 1)*math.tau; la = .25+.7*math.fmod(abs(math.sin((i+2)*7.3*s))*91.7, 1); d = (a-wo+math.pi) % math.tau-math.pi; br = .16*(1+.5*(abs(t-1+la) < .07)); k += .055*math.exp(-(d/br)**2)*(1/(1+math.exp((1-la-t)*40)))
        n = noise.noise(Vector((math.cos(a)*1.6+s, math.sin(a)*1.6, z*2.2)))*.035; f = 1+(k/r0+n/r0)*(r > r0*.55); kr = .05*noise.noise(Vector((math.cos(a)*1.2+s*3, math.sin(a)*1.2, 0)))*(t > .9)*(r > r0*.5)
        return Vector((X+q.x*f, q.y*f, z+kr))
    m_ = 40; prof = [(r0*(1+.10*math.exp(-j/3)), bo+hoehe*j/m_) for j in range(m_+1)]+[(r0*.93, TOP+.03), (r0*.84, TOP+.02), (r0*.72, TOP-.05), (r0*.4, TOP-.09), (.001, TOP-.10)]
    dreh('K', prof, wachs, wachsform)
    dreh('Dt', [(.022, TOP-.12), (.020, TOP+.06), (.012, TOP+.10), (.001, TOP+.105)], docht, lambda q, a, r, z, X=X: Vector((X+q.x+max(0, z-TOP)*.25, q.y, z)), 12)
    dreh('Te', [(.03, bo-.10), (r0*1.25, bo-.05), (r0*1.62, bo+.05), (r0*1.66, bo+.055), (r0*1.60, bo+.03), (r0*1.2, bo-.01), (.01, bo-.01)], eisen, lambda q, a, r, z, X=X, s=saat: Vector((X+q.x*(1+.05*math.sin(a*5+s)), q.y*(1+.05*math.sin(a*5+s)), z+.02*math.sin(a*3+s))))
    dreh('Do', [(.045, bo-.08), (.07, bo-.16), (.04, bo-.24), (.03, bo-.6), (.002, bo-.95)], eisen, lambda q, a, r, z, X=X: Vector((X+q.x, q.y, z)), 20)
    l = bpy.data.lights.new('F', 'POINT'); l.energy = 26; l.shadow_soft_size = .07; o = link(bpy.data.objects.new('F', l)); o.location = (X+.02, -.03, TOP+.24); LEUCHT.append(o)
def flaeche(ort, gr, w): l = bpy.data.lights.new('A', 'AREA'); l.size = gr; l.energy = w; o = link(bpy.data.objects.new('A', l)); o.location = ort; o.rotation_euler = (Vector((0, 0, .1))-Vector(ort)).to_track_quat('-Z', 'Y').to_euler(); return o
kalt = [flaeche((4, 3, 4), 2, 420)]; warm = [flaeche((5, -2.5, .3), 1, 200)]
ca = bpy.data.cameras.new('K'); ca.type = 'ORTHO'; ca.ortho_scale = 4.5; K = link(bpy.data.objects.new('K', ca)); K.location = (0, -6, .60+.6+.62-1.22+1.3); K.rotation_euler = (math.radians(78), 0, 0); sc.camera = K
bpy.context.view_layer.update(); from bpy_extras.object_utils import world_to_camera_view as wk
p = wk(sc, K, Vector((0, 0, .70))); K.location.z += (p.y-.75)*2.4/math.sin(math.radians(78))
im = sc.render.image_settings; im.file_format = 'OPEN_EXR'; im.color_mode = 'RGBA'; im.color_depth = '16'; aus = []
for an in (LEUCHT, kalt, warm):
    for o in LEUCHT+kalt+warm: o.hide_render = o not in an
    sc.render.filepath = '/tmp/kerze.exr'; bpy.ops.render.render(write_still=True); q = OpenEXR.File('/tmp/kerze.exr').channels(); a = (q['RGBA'].pixels if 'RGBA' in q else np.dstack([q[k].pixels for k in 'RGBA'])).astype(np.float32); al = a[..., 3]; x = a[..., :3].mean(-1)/np.maximum(al, .05); aus.append(np.clip(x/np.percentile(x[al > .5], 98), 0, 1)**(1/2.2))
R, G, B = aus; cv2.imwrite(f'{ZIEL}/titel_kerzen.webp', (np.dstack([B, G, R, al]).clip(0, 1)*255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
v = ((R[..., None]**2.2)*[.15, .5, 1.]+(G[..., None]**2.2)*[.4, .25, .18])*al[..., None]+.02; cv2.imwrite(f'{ZIEL}/kerzen_vorschau.png', cv2.resize((v.clip(0, 1)**(1/2.2)*255).astype(np.uint8), None, fx=2, fy=2))
