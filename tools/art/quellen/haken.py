"""Der Haken an der Kette der Nixe: python -I haken.py <ziel.webp> [proben]
   Rostiges, nasses Eisen mit Widerhaken. Das Öhr für die Kette sitzt rechts (Bildpunkt 288, 112 von 320 x 290), der Bogen links, die Spitze zeigt zurück. Licht: kalter Mond von links oben, türkiser Schein von rechts unten."""
import sys, math, bpy, numpy as np
from mathutils import Vector
ziel = sys.argv[1]; SPP = int(sys.argv[2]) if len(sys.argv) > 2 else 64
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
m = bpy.data.materials.new('eisen'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; geo = n.new('ShaderNodeTexCoord').outputs['Object']
def rausch(s, d=9, r=.65):
    x = n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = s; x.inputs['Detail'].default_value = d; x.inputs['Roughness'].default_value = r; l.new(geo, x.inputs['Vector']); return x.outputs[0]
def ramp(f, *st):
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(st): e.new(.5)
    for x, (p, c) in zip(e, st): x.position = p; x.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
    l.new(f, r.inputs[0]); return r.outputs[0]
b.inputs['Metallic'].default_value = .55; l.new(ramp(rausch(3.2, 10, .7), (.36, (.045, .050, .052)), (.52, (.13, .060, .028)), (.70, (.30, .115, .040))), b.inputs['Base Color']); l.new(ramp(rausch(5), (.35, .22), (.65, .72)), b.inputs['Roughness'])
bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .9; bu.inputs['Distance'].default_value = .045; l.new(rausch(8, 12, .72), bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal'])
def stab(P, R, flach=1.):
    """Achtkantig geschmiedet: Punkte (x, z), Radien; leicht unrund."""
    V, F = [], []; K = 14
    for i, ((x, z), r) in enumerate(zip(P, R)):
        a, c = P[max(0, i-1)], P[min(len(P)-1, i+1)]; t = Vector((c[0]-a[0], 0, c[1]-a[1])).normalized(); q = Vector((t.z, 0, -t.x))
        for k in range(K): w = 2*math.pi*k/K + .3; d = r*(1+.09*math.sin(i*.75+k*2.6)); V.append(Vector((x, 0, z)) + q*math.cos(w)*d + Vector((0, 1, 0))*math.sin(w)*d*flach)
    for i in range(len(P)-1):
        for k in range(K): F.append((i*K+k, i*K+(k+1) % K, (i+1)*K+(k+1) % K, (i+1)*K+k))
    F += [tuple(range(K)), tuple(range(len(V)-K, len(V)))]; me = bpy.data.meshes.new('s'); me.from_pydata([tuple(v) for v in V], [], F); me.materials.append(m); o = bpy.data.objects.new('s', me); S.collection.objects.link(o)
    e = o.modifiers.new('e', 'BEVEL'); e.width = .012; e.segments = 2
B = [(1.02-1.20*i/12, .02*math.sin(i*.5)) for i in range(13)]+[(-.18+.74*math.cos(math.radians(a)), -.74+.74*math.sin(math.radians(a))) for a in range(100, 341, 10)]
R_ = [.115+.030*min(1, i/14)-(.115*max(0, i-26)/11)**1. for i in range(len(B))]; stab(B, R_, .92)
e = B[-1]; d = [(e[0]-.02, e[1]-.02), (e[0]+.02, e[1]+.16), (e[0]+.055, e[1]+.46)]; stab(d, [R_[-1]*1.05, R_[-1]*.8, .008]); stab([(e[0]+.02, e[1]+.14), (e[0]-.09, e[1]+.05), (e[0]-.21, e[1]-.03)], [.055, .036, .005]) # Spitze und Widerhaken
stab([(1.22+.20*math.cos(math.radians(a)), .02+.20*math.sin(math.radians(a))) for a in range(0, 361, 20)], [.075]*19)
for x in (.70, .82): stab([(x-.035, .01), (x, .01), (x+.035, .01)], [.13, .155, .13]) # umwickelter Draht
def licht(ort, watt, farbe, g):
    L = bpy.data.lights.new('l', 'AREA'); L.size = g; L.energy = watt; L.color = farbe; o = bpy.data.objects.new('l', L); S.collection.objects.link(o); o.location = ort; o.rotation_euler = (Vector((0, 0, -.5))-Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
licht((-3, -3, 4), 330, (.66, .90, 1), 1.0); licht((3.5, -1.5, -3), 210, (.12, .85, .78), 1.4); licht((1, 3, 3), 160, (.8, .95, 1), .8)
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.03, .05, .055, 1)
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.render.film_transparent = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'Standard'; S.view_settings.exposure = 0
S.render.resolution_x, S.render.resolution_y = 320, 290; c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 3.05; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); S.camera = o; o.rotation_euler = (math.pi/2, 0, 0); o.location = (0, -12, -.31)
S.render.filepath = ziel+'.png'; bpy.ops.render.render(write_still=True)
from PIL import Image; Image.open(ziel+'.png').save(ziel, quality=90, method=6); import os; os.remove(ziel+'.png')
