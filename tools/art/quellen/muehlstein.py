"""Der Mühlstein des Machandelvogels, echt gerendert: python3 -I muehlstein.py <ziel.webp> [proben] [größe]
   Acht Lagen (4 x 2 Felder), je 22,5 Grad weiter um die Querachse gekippt: 0 liegt flach auf dem Hof, 4 steht aufrecht und zeigt die Mahlfläche. Kamera wie im Spiel (33 Grad), das Licht bleibt beim Überschlagen stehen.
   Mahlfurchen, Risse und ausgebrochene Kanten sind geformt, nicht gemalt."""
import sys, math, bpy, os, random, numpy as np
from mathutils import Vector, noise
ziel = sys.argv[1]; SPP = int(sys.argv[2]) if len(sys.argv) > 2 else 48; Q = int(sys.argv[3]) if len(sys.argv) > 3 else 320
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; R = random.Random(5)
RA, RI, D, N = 1.0, .235, .19, 420
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(max(0, min(1, (x-a)/(b-a)))); n3 = lambda x, y, z, k=0: noise.noise(Vector((x+k, y, z)))
RISSE = [(.55, .30), (2.45, .62), (4.35, .48)] # Winkel, wie weit nach innen (1 ganz)
def furche(r, a, seite):
    if r < RI+.06 or r > RA-.03: return 0
    t = (a*seite+.32*(r-RI)/(RA-RI))/(math.tau/9); f = t % 1; d = 0
    for i in range(3):
        if r < RI+.10+.20*i: continue
        b = .030-.004*i; w = ((f-.10-.29*i+.5) % 1-.5)*math.tau/9*r; d = max(d, ss(b, 0, abs(w+.3*b)))
    return d
def riss(r, a):
    k = 0
    for i, (w, tief) in enumerate(RISSE):
        q = ((a-w-.10*n3(r*4, i*7, 0)-.05*n3(r*13, i*7, 3)+math.pi) % math.tau-math.pi)*r; k = max(k, ss(.020*(.5+r), .002, abs(q))*ss(RA-tief*(RA-RI)-.04, RA-tief*(RA-RI)+.08, r))
    return k
# Querschnitt rundum: oben von innen nach außen, Mantel, unten zurück, Loch
P = [(RI+(RA-RI)*i/46, D, 1) for i in range(47)]+[(RA, D-2*D*i/14, 0) for i in range(1, 14)]+[(RA-(RA-RI)*i/46, -D, -1) for i in range(47)]+[(RI, -D+2*D*i/10, 2) for i in range(1, 10)]
V = []; K = len(P)
for j in range(N):
    a = j*math.tau/N; c, s = math.cos(a), math.sin(a)
    for r, z, w in P:
        x, y = r*c, r*s; g = n3(x*1.6, y*1.6, z*2, 9)*.030+n3(x*5, y*5, z*5, 3)*.016+n3(x*17, y*17, z*17)*.007
        kant = ss(.10, 0, (RA-r))*ss(.13, 0, D-abs(z)); ab = ss(.05, .42, n3(a*2.2*1.0, z*1.5, 1.3, 20)+.35*n3(x*7, y*7, z*4, 5))
        r2 = r*(1+(.012*n3(c*2, s*2, 0, 40)))-(kant*(.045+.13*ab) if w in (0, 1, -1) else 0)+(g if w in (0, 2) else 0); z2 = z*(1-kant*(.10+.45*ab))
        if abs(w) == 1: z2 += w*(g*.8-.040*furche(r, a, w)-.10*riss(r, a)-.018*ss(.10, 0, r-RI)-.012*(1-r))
        if w == 0: r2 -= .09*riss(RA, a)
        V.append((r2*c, r2*s, z2))
F = [(j*K+i, j*K+(i+1) % K, (j+1) % N*K+(i+1) % K, (j+1) % N*K+i) for j in range(N) for i in range(K)]
e = bpy.data.meshes.new('stein'); e.from_pydata(V, [], F); e.update(); e.polygons.foreach_set('use_smooth', [True]*len(e.polygons)); o = bpy.data.objects.new('stein', e); S.collection.objects.link(o)
m = bpy.data.materials.new('granit'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; t = n.new('ShaderNodeTexCoord').outputs['Object']; geo = n.new('ShaderNodeNewGeometry')
def rausch(s, d=9, r=.65):
    x = n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = s; x.inputs['Detail'].default_value = d; x.inputs['Roughness'].default_value = r; l.new(t, x.inputs['Vector']); return x.outputs[0]
def ramp(f, *st):
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(st): e.new(.5)
    for x, (p, c) in zip(e, st): x.position = p; x.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
    l.new(f, r.inputs[0]); return r.outputs[0]
def mal(a, b_, art='MULTIPLY', k=1):
    x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = art
    if isinstance(k, (int, float)): x.inputs[0].default_value = k
    else: l.new(k, x.inputs[0])
    l.new(a, x.inputs[6]); l.new(b_, x.inputs[7]); return x.outputs[2]
grau = ramp(rausch(2.6), (.32, (.17, .160, .150)), (.52, (.30, .285, .265)), (.72, (.44, .415, .385))); korn = ramp(rausch(46, 4, .8), (.34, .52), (.5, 1.0), (.68, 1.35)); tief = ramp(geo.outputs['Pointiness'], (.44, .18), (.5, .92), (.56, 1.35))
moos = n.new('ShaderNodeRGB'); moos.outputs[0].default_value = (.055, .075, .030, 1); wo = n.new('ShaderNodeMath'); wo.operation = 'MULTIPLY'; l.new(ramp(rausch(3.4, 8), (.52, 0.), (.66, .85)), wo.inputs[0]); l.new(ramp(geo.outputs['Pointiness'], (.47, 1.), (.52, .12)), wo.inputs[1])
l.new(mal(mal(mal(grau, korn), tief), moos.outputs[0], 'MIX', wo.outputs[0]), b.inputs['Base Color']); b.inputs['Roughness'].default_value = .86
bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .8; bu.inputs['Distance'].default_value = .022; l.new(rausch(30, 9, .72), bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal']); e.materials.append(m)
def licht(ort, watt, farbe, g):
    L = bpy.data.lights.new('l', 'AREA'); L.size = g; L.energy = watt; L.color = farbe; q = bpy.data.objects.new('l', L); S.collection.objects.link(q); q.location = ort; q.rotation_euler = (-Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
licht((-3.4, -2.2, 4.2), 420, (1, .95, .90), .9); licht((3.6, 2.2, 3.0), 330, (.55, .70, 1), 1.0); licht((.5, -4, .3), 26, (1, .55, .30), 2)
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.035, .037, .045, 1)
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 3; S.render.film_transparent = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'Standard'; S.render.use_persistent_data = True
S.render.resolution_x = S.render.resolution_y = Q; c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 2.16; k = bpy.data.objects.new('c', c); S.collection.objects.link(k); S.camera = k; h = math.radians(33); k.rotation_euler = (math.pi/2-h, 0, 0); k.location = (0, -12*math.cos(h), 12*math.sin(h))
from PIL import Image
A = Image.new('RGBA', (4*Q, 2*Q))
for i in range(8):
    o.rotation_euler = (math.radians(22.5*i), .10*math.sin(i*2.2), .5*i); S.render.filepath = ziel+'_t.png'; bpy.ops.render.render(write_still=True); A.paste(Image.open(ziel+'_t.png'), (i % 4*Q, i//4*Q))
os.remove(ziel+'_t.png'); A.save(ziel, quality=86, method=6); print(A.size, os.path.getsize(ziel))
