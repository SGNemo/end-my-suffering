"""Der Dreizack des Teufels, der beim Hieb aus dem Boden stößt: python -I dreizack.py <ziel.webp> [proben]
   Geschmiedetes schwarzes Eisen mit Narben, die Spitzen glühen weißgelb und kühlen nach unten aus. Licht von unten (Glut im Spalt), dazu kaltes Mondlicht rechts oben."""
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
b.inputs['Metallic'].default_value = .85; l.new(ramp(rausch(5), (.3, (.020, .017, .016)), (.7, (.24, .21, .20))), b.inputs['Base Color']); l.new(ramp(rausch(11), (.3, .34), (.7, .75)), b.inputs['Roughness'])
bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .8; bu.inputs['Distance'].default_value = .05; l.new(rausch(7, 11, .7), bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal'])
# Hitze: mit der Höhe, vom Rauschen angefressen (Zunder deckt die Glut stellenweise zu)
sep = n.new('ShaderNodeSeparateXYZ'); l.new(geo, sep.inputs[0]); ad = n.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; l.new(rausch(4, 8, .7), ad.inputs[0]); ad.inputs[1].default_value = 1.5; l.new(sep.outputs[2], ad.inputs[2]); mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 2.5; mr.inputs[2].default_value = 5.6; l.new(ad.outputs[0], mr.inputs[0])
l.new(ramp(mr.outputs[0], (.12, (0, 0, 0)), (.46, (.10, .004, .0)), (.70, (.62, .05, .002)), (.96, (1, .33, .035))), b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.15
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
def spitze(x, z, h, w):
    """Blattspitze mit Widerhaken, zur Mitte hin dick."""
    E = [(0, h), (.34*w, h*.52), (w, .02), (.42*w, h*.20), (.24*w, 0), (-.24*w, 0), (-.42*w, h*.20), (-w, .02), (-.34*w, h*.52)]; V = [(x+u, 0, z+v) for u, v in E]+[(x, -.13, z+h*.36), (x, .13, z+h*.36)]; N = len(E); F = [(i, (i+1) % N, N) for i in range(N)]+[((i+1) % N, i, N+1) for i in range(N)]
    me = bpy.data.meshes.new('b'); me.from_pydata(V, [], F); me.materials.append(m); o = bpy.data.objects.new('b', me); S.collection.objects.link(o); e = o.modifiers.new('e', 'BEVEL'); e.width = .016; e.segments = 2
u = [i/40 for i in range(41)]
stab([(.02*math.sin(a*5), -.6+4.2*a) for a in u], [.155-.05*a for a in u]); spitze(0, 3.4, 1.28, .30)
for s in (-1, 1):
    P = [(s*(.05+1.02*math.sin(min(1, a*1.55)*math.pi/2)+.05*math.sin(a*6)), .98-.16*math.sin(a*math.pi)*(a < .5)+(2.2*max(0, a-.28)/.72)) for a in u]; stab(P, [.145-.055*a for a in u]); spitze(P[-1][0], P[-1][1]-.16, 1.05, .25)
    stab([(s*(.18+.16*math.sin(a*3.1)), .80-.44*a) for a in u], [.07*(1-a)+.012 for a in u]) # Zierhaken unter dem Kreuz
for z, r in ((.62, .23), (.98, .27), (1.36, .21)): stab([(0, z-.07), (0, z-.03), (0, z+.03), (0, z+.07)], [r*.8, r, r, r*.8])
def licht(ort, watt, farbe, g):
    L = bpy.data.lights.new('l', 'AREA'); L.size = g; L.energy = watt; L.color = farbe; o = bpy.data.objects.new('l', L); S.collection.objects.link(o); o.location = ort; o.rotation_euler = (Vector((0, 0, 1.8))-Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
licht((-2, -3, -2.5), 330, (1, .30, .07), 1.6); licht((4, -2.5, 6), 420, (.55, .70, 1), 1.2); licht((-4, 1.5, 4), 150, (1, .45, .16), 1)
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.02, .018, .022, 1)
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.render.film_transparent = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'Standard'; S.view_settings.exposure = 0
S.render.resolution_x, S.render.resolution_y = 420, 660; c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 4.8; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); S.camera = o; o.rotation_euler = (math.pi/2, 0, 0); o.location = (0, -12, 2.36)
S.render.filepath = ziel+'.png'; bpy.ops.render.render(write_still=True)
from PIL import Image; Image.open(ziel+'.png').save(ziel, quality=88, method=6); import os; os.remove(ziel+'.png')
