"""Die goldene Kugel des Froschkönigs, echt gerendert: python3 -I goldkugel.py <ziel.webp> [proben] [größe]
   24 Stellungen einer ganzen Umdrehung nach links (6 x 4 Felder), das Licht bleibt stehen. Die Rollachse ist leicht gekippt, damit man das Band der Gravur kommen und gehen sieht. Kugelradius = .45 der Feldbreite.
   Altes, glattes Gold wie auf seinen Bildern, nur ein fein geritztes Band aus Ranken und Seerosen (daran sieht man sie rollen), dazu Dellen und Kratzer von jedem, den sie getroffen hat. In den Rillen sitzt schwarzer Schlamm aus dem Brunnen."""
import sys, math, bpy, os, numpy as np
from mathutils import Matrix, noise, Vector
ziel = sys.argv[1]; SPP = int(sys.argv[2]) if len(sys.argv) > 2 else 24; Q = int(sys.argv[3]) if len(sys.argv) > 3 else 176; N = 24
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; rng = np.random.default_rng(4)
nu, nv = 520, 260; u, v = np.meshgrid(np.arange(nu)/nu*2*np.pi, (np.arange(nv)+.5)/nv*np.pi-np.pi/2); st = lambda a, b, x: (lambda q: q*q*(3-2*q))(np.clip((x-a)/(b-a), 0, 1))
P = np.stack([np.cos(v)*np.cos(u), np.cos(v)*np.sin(u), np.sin(v)], -1); h = np.zeros(u.shape); W = np.degrees(v)
def linie(d, b): return st(b, b*.35, np.abs(d))
band = st(20, 18.5, np.abs(W))
for w0 in (-21, 21): h -= .020*linie(W-w0, 1.5)
for w0 in (-25, 25): h -= .012*linie(W-w0, .9)
r = 6; ph = u*r; h -= .020*linie(W-9*np.sin(ph), 1.9)*band                              # geritzte Ranke
for i in range(r*2):
    uc = (i+.5)*np.pi/r; s = 1 if i % 2 == 0 else -1; du = (u-uc+np.pi) % (2*np.pi)-np.pi; x, y = np.degrees(du), W+s*7; e = np.hypot(x, y); a = np.arctan2(y, x); rr = 8.2*(.70+.30*np.abs(np.cos(a*2.5)))
    h -= .018*(linie(e-rr, 1.4)+linie(e-2.2, 1.0))*band  # Seerose
for i in range(26): # Dellen, zwei tiefe
    d = rng.normal(size=3); d /= np.linalg.norm(d); w = np.degrees(np.arccos(np.clip(P@d, -1, 1))); g = rng.uniform(3, 8) if i > 2 else rng.uniform(13, 18); h -= g*.0040*st(g, g*.2, w); h += g*.0009*np.exp(-((w-g*1.05)/(g*.18))**2)
for i in range(46): # Kratzer
    d = rng.normal(size=3); d /= np.linalg.norm(d); q = np.cross(d, rng.normal(size=3)); q /= np.linalg.norm(q); m = np.abs(np.degrees(np.arcsin(np.clip(P@q, -1, 1)))); h -= .009*st(.9, .2, m)*st(24*rng.random()+5, 2, np.degrees(np.arccos(np.clip(P@d, -1, 1))))
import cv2
tief = np.clip((cv2.GaussianBlur(np.tile(h, 3), (0, 0), 7)[:, nu:2*nu]-h)*38+.12, 0, 1)
V = (P*(1+h[..., None])).reshape(-1, 3); F = [(j*nu+i, j*nu+(i+1) % nu, (j+1)*nu+(i+1) % nu, (j+1)*nu+i) for j in range(nv-1) for i in range(nu)]+[tuple(range(nu))[::-1], tuple((nv-1)*nu+i for i in range(nu))]
e = bpy.data.meshes.new('k'); e.from_pydata(V.tolist(), [], F); e.polygons.foreach_set('use_smooth', [True]*len(F)); at = e.attributes.new('tief', 'FLOAT', 'POINT'); at.data.foreach_set('value', tief.ravel().astype('f')); o = bpy.data.objects.new('k', e); S.collection.objects.link(o)
m = bpy.data.materials.new('gold'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; b.inputs['Metallic'].default_value = 1
A = n.new('ShaderNodeAttribute'); A.attribute_name = 'tief'; T = n.new('ShaderNodeTexCoord'); X = n.new('ShaderNodeTexNoise'); X.inputs['Scale'].default_value = 3.2; X.inputs['Detail'].default_value = 10; l.new(T.outputs['Object'], X.inputs['Vector'])
def ramp(f, *q):
    r = n.new('ShaderNodeValToRGB'); z = r.color_ramp.elements
    while len(z) < len(q): z.new(.5)
    for x, (p, c) in zip(z, q): x.position = p; x.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
    l.new(f, r.inputs[0]); return r.outputs[0]
M = n.new('ShaderNodeMix'); M.data_type = 'RGBA'; M.blend_type = 'MULTIPLY'; M.inputs[0].default_value = 1; l.new(ramp(X.outputs[0], (.32, (.62, .33, .075)), (.55, (.98, .62, .19)), (.75, (1, .74, .32))), M.inputs[6]); l.new(ramp(A.outputs['Fac'], (.15, 1.), (.62, .16), (.95, .03)), M.inputs[7]); l.new(M.outputs[2], b.inputs['Base Color']); l.new(ramp(X.outputs[0], (.3, .44), (.7, .24)), b.inputs['Roughness'])
bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .16; bu.inputs['Distance'].default_value = .03; Y = n.new('ShaderNodeTexNoise'); Y.inputs['Scale'].default_value = 16; Y.inputs['Detail'].default_value = 9; l.new(T.outputs['Object'], Y.inputs['Vector']); l.new(Y.outputs[0], bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal']); e.materials.append(m)
def licht(ort, farbe, watt, gr):
    q = bpy.data.lights.new('l', 'AREA'); q.energy = watt; q.color = farbe; q.size = gr; z = bpy.data.objects.new('l', q); S.collection.objects.link(z); z.location = ort; z.rotation_euler = (-Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
licht((-3.4, -3.2, 4.2), (1, .93, .80), 340, 2.2); licht((3.6, 1.2, 1.8), (.62, .92, .70), 210, 1.6); licht((-.5, -4.5, -2.6), (1, .60, .26), 60, 2.6); licht((0, 2.5, 4), (.85, .95, 1), 130, 2.5)
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (.10, .11, .10, 1); S.world.node_tree.nodes['Background'].inputs[1].default_value = .55
k = bpy.data.cameras.new('c'); k.type = 'ORTHO'; k.ortho_scale = 2/.9; c = bpy.data.objects.new('c', k); S.collection.objects.link(c); c.location = (0, -6, 1.6); c.rotation_euler = (-Vector(c.location)).to_track_quat('-Z', 'Y').to_euler(); S.camera = c
r = S.render; r.engine = 'CYCLES'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 3; r.resolution_x = r.resolution_y = Q; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'Standard'; r.use_persistent_data = True
B = np.zeros((Q*4, Q*6, 4), 'u1'); lage = Matrix.Rotation(math.radians(68), 4, 'X')@Matrix.Rotation(.3, 4, 'Y')
for i in range(N):
    o.matrix_world = Matrix.Rotation(-i/N*2*math.pi, 4, 'Y')@lage; r.filepath = f'/tmp/kugel_{i}.png'; bpy.ops.render.render(write_still=True); B[i//6*Q:i//6*Q+Q, i % 6*Q:i % 6*Q+Q] = cv2.imread(r.filepath, -1)
cv2.imwrite(ziel, B, [cv2.IMWRITE_WEBP_QUALITY, 86]); print(os.path.getsize(ziel)//1000, 'KB')
