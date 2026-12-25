"""Schriftzug des Hauptmenüs aus geschmiedetem Eisen: python3 schriftzug.py <ziel> "End My|Suffering" <schrift.ttf> [strahlen] [breite]
Schreibt titel_schrift.webp: R kaltes Licht von rechts hinten (Wetterleuchten), G warmes Licht von unten links (Kerzen im Menü), B Glut in den Rissen, Deckkraft der Umriss. Neuer Name: nur den Text ändern, | trennt die beiden Zeilen. Schrift: Pirata One (OFL, fonts.google.com/specimen/Pirata+One)"""
import bpy, sys, numpy as np, cv2, OpenEXR
ZIEL, TEXT = sys.argv[1], sys.argv[2].split('|'); SCHRIFT = sys.argv[3]; SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 64; W = int(sys.argv[5]) if len(sys.argv) > 5 else 1040; H = int(W*.52)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.use_denoising = True; cy.max_bounces = 5
sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Raw'
def link(o): sc.collection.objects.link(o); return o
m = bpy.data.materials.new('Eisen'); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N['Principled BSDF']
def kn(t, **k):
    n = N.new(t)
    for a, v in k.items(): n.inputs[a].default_value = v
    return n
def rampe(q, *st):
    r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[0].color = st[0][0], (*(st[0][1],)*3, 1); e[1].position, e[1].color = st[-1][0], (*(st[-1][1],)*3, 1); L.new(q, r.inputs[0]); return r.outputs[0]
co = N.new('ShaderNodeTexCoord').outputs['Object']
def an(n): L.new(co, n.inputs['Vector']); return n
grob = an(kn('ShaderNodeTexNoise', Scale=2.6, Detail=8, Roughness=.62)); fein = an(kn('ShaderNodeTexNoise', Scale=22, Detail=6, Roughness=.7)); schlag = an(kn('ShaderNodeTexVoronoi', Scale=7.5)); schlag.feature = 'SMOOTH_F1'
warp = N.new('ShaderNodeVectorMath'); warp.operation = 'MULTIPLY_ADD'; L.new(grob.outputs['Color'], warp.inputs[0]); warp.inputs[1].default_value = (.35,)*3; L.new(co, warp.inputs[2]); riss = kn('ShaderNodeTexVoronoi', Scale=2.1); riss.feature = 'DISTANCE_TO_EDGE'; L.new(warp.outputs[0], riss.inputs['Vector'])
wo = rampe(an(kn('ShaderNodeTexNoise', Scale=.9, Detail=2)).outputs[0], (.47, 0), (.60, 1)); r0 = rampe(riss.outputs['Distance'], (.004, 1), (.030, 0)); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(r0, mu.inputs[0]); L.new(wo, mu.inputs[1]); RISS = mu.outputs[0]
geo = N.new('ShaderNodeNewGeometry'); kante = rampe(geo.outputs['Pointiness'], (.50, 0), (.56, 1))
farbe = N.new('ShaderNodeMix'); farbe.data_type = 'RGBA'; farbe.inputs[6].default_value = (.16, .15, .15, 1); farbe.inputs[7].default_value = (.72, .70, .68, 1); L.new(kante, farbe.inputs[0]); L.new(farbe.outputs[2], b.inputs['Base Color'])
b.inputs['Metallic'].default_value = .92; L.new(rampe(fein.outputs[0], (.3, .30), (.72, .62)), b.inputs['Roughness'])
def bump(q, s, d, v=None):
    k = kn('ShaderNodeBump', Strength=s, Distance=d); L.new(q, k.inputs['Height'])
    if v: L.new(v, k.inputs['Normal'])
    return k.outputs[0]
inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; L.new(RISS, inv.inputs[1])
L.new(bump(inv.outputs[0], .9, .05, bump(schlag.outputs['Distance'], .55, .07, bump(grob.outputs[0], .5, .08, bump(fein.outputs[0], .35, .012)))), b.inputs['Normal'])
# Buchstaben wie geschmiedete Klingen: Höhe = Abstand zum Rand, also ein Grat in der Mitte jedes Strichs
from PIL import Image, ImageDraw, ImageFont
from mathutils import Vector
S = 3; FW, FH = W*S, H*S; sch = lambda g: ImageFont.truetype(SCHRIFT, g); g2 = 100; g2 = int(100*FW*.93/sch(100).getlength(TEXT[-1])); im = Image.new('L', (FW, FH)); dr = ImageDraw.Draw(im); x0 = FW*.03
dr.text((x0+g2*.05, FH*.385), TEXT[0], font=sch(int(g2*.62)), fill=255, anchor='ls'); dr.text((x0, FH*.80), TEXT[-1], font=sch(g2), fill=255, anchor='ls')
yk = FH*.945; dr.polygon([(x0, yk), (x0+FW*.30, yk-FH*.0085), (x0+FW*.90, yk), (x0+FW*.30, yk+FH*.0085)], fill=255); dr.polygon([(x0+FW*.30, yk-FH*.034), (x0+FW*.312, yk), (x0+FW*.30, yk+FH*.034), (x0+FW*.288, yk)], fill=255) # Klinge darunter
mk = np.array(im); kl = (cv2.GaussianBlur(mk, (0, 0), 1.2) > 127).astype(np.uint8); di = cv2.distanceTransform(kl, cv2.DIST_L2, 5)
Q = 2; nx, ny = FW//Q, FH//Q; di = cv2.resize(di, (nx, ny), interpolation=cv2.INTER_AREA); hoch = np.minimum(di, di.max())*(1/FW*10)*.62; hoch = cv2.GaussianBlur(hoch, (0, 0), 1.1); hoch[di <= 0] = -.02
XX, YY = np.meshgrid(np.linspace(0, 10, nx), -np.linspace(0, 10*FH/FW, ny)); v = np.dstack([XX, YY, hoch]).reshape(-1, 3).astype(np.float32); ix = np.arange(nx*ny).reshape(ny, nx); fc = np.stack([ix[:-1, :-1], ix[1:, :-1], ix[1:, 1:], ix[:-1, 1:]], -1).reshape(-1, 4); drin = cv2.dilate((di > 0).astype(np.uint8), np.ones((3, 3))).reshape(-1) > 0; fc = fc[drin[fc].all(1)]
me = bpy.data.meshes.new('T'); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(fc.size); me.loops.foreach_set('vertex_index', fc.ravel().astype(np.int32)); me.polygons.add(len(fc)); me.polygons.foreach_set('loop_start', np.arange(0, fc.size, 4, dtype=np.int32)); me.polygons.foreach_set('loop_total', np.full(len(fc), 4, np.int32)); me.update(); me.materials.append(m); link(bpy.data.objects.new('T', me))
mi = (5, -5*FH/FW, 0); br = 10; ALPHA = cv2.resize(cv2.GaussianBlur(mk, (0, 0), .8), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)/255
ca = bpy.data.cameras.new('K'); ca.lens = 85; ca.sensor_width = 36; K = link(bpy.data.objects.new('K', ca)); d = br*85/36; K.location = (mi[0], mi[1], d); sc.camera = K
def licht(n, ort, gr, w):
    l = bpy.data.lights.new(n, 'AREA'); l.size = gr; l.energy = w; o = link(bpy.data.objects.new(n, l)); o.location = ort; o.rotation_euler = (Vector((mi[0], mi[1], 0))-Vector(ort)).to_track_quat('-Z', 'Y').to_euler(); return o
kalt = [licht('k1', (mi[0]+7, mi[1]+5, 2.4), 3, 1500), licht('k2', (mi[0]-1, mi[1]+7, 4), 6, 700)]; warm = [licht('w1', (mi[0]-4, mi[1]-5.5, 2.2), 1.6, 900), licht('w2', (mi[0]+2, mi[1]-6, 3), 2.5, 500)]
im = sc.render.image_settings; im.file_format = 'OPEN_EXR'; im.color_mode = 'RGBA'; im.color_depth = '16'
def rechne(n):
    p = f'/tmp/titel_{n}.exr'; sc.render.filepath = p; bpy.ops.render.render(write_still=True); q = OpenEXR.File(p).channels(); a = q['RGBA'].pixels if 'RGBA' in q else np.dstack([q[k].pixels for k in 'RGBA']); return a.astype(np.float32)
def an_(k, w):
    for o in kalt: o.hide_render = not k
    for o in warm: o.hide_render = not w
an_(1, 0); k = rechne('k'); an_(0, 1); w = rechne('w'); an_(0, 0)
L.new(RISS, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1; g = rechne('g')
al = ALPHA; ton = lambda x: np.clip(x/(np.percentile(x[al > .9], 97)+1e-6), 0, 1.25)/1.25; un = lambda q: q[..., :3].mean(-1)/np.maximum(q[..., 3], .05)
aus = np.dstack([un(g).clip(0, 1), ton(un(w)), ton(un(k))])**(1/2.2); cv2.imwrite(f'{ZIEL}/titel_schrift.webp', (np.dstack([aus, al]).clip(0, 1)*255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
v = ((aus[..., 2:]**2.2)*[1., .7, .5]*.7+(aus[..., 1:2]**2.2)*[.15, .5, 1.]*.8+(aus[..., :1]**2.2)*[.05, .35, 1.6])*al[..., None]+.03; cv2.imwrite(f'{ZIEL}/titel_vorschau.jpg', v.clip(0, 1)**(1/2.2)*255)
