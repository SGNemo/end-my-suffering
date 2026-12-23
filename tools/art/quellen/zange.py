"""Echte Gegenstände der Zahnfee für die Kampfeffekte, fotorealistisch mit Blender (pip install bpy): Zange in fünf Stufen, Glied des Scherenarms, Zahn in vier Lagen, Motte in vier Flügelschlägen.
Aufruf: python3 zange.py <renderordner> [zange,glied,zahn,motte] [proben]. Zusammensetzen: zangenbau.py. Jedes Bild ist 640 x 580, Drehpunkt bei (320, 460) wie HB in gl.ts. Magenta kommt nur als Licht vor."""
import sys, math, os, bpy
from mathutils import Matrix, Vector, noise
out = sys.argv[1]; WAS = (sys.argv[2] if len(sys.argv) > 2 else 'zange,glied,zahn,motte').split(','); SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 96
os.makedirs(out, exist_ok=True); TAU = math.tau
def neu(breite, rosa=1.):
    """Leere Szene. breite: so viele Einheiten sind 640 Bildpunkte."""
    global S; bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
    S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 6; S.render.film_transparent = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - High Contrast'; S.render.resolution_x, S.render.resolution_y = 640, 580
    W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; b = W.node_tree.nodes['Background']; b.inputs[0].default_value = (.05, .06, .09, 1); b.inputs[1].default_value = 1.1
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = breite; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; co.location = (0, -20*breite, 170/640*breite); co.rotation_euler = (math.pi/2, 0, 0); cam.clip_end = 100*breite
    k = breite
    for ort, gr, watt, farbe in [((-1.1, -1.5, 1.7), 1.1, 60, (.86, .92, 1)), ((.9, -.7, -1.1), .7, 26*rosa, (1, .10, .62)), ((1.6, .9, .9), .7, 44*rosa, (1, .16, .70)), ((-1.7, .4, -.5), .4, 22, (.7, .8, 1)), ((.1, -2.2, .2), .35, 5, (1, .96, .9)), ((.4, -1.1, 1.9), 1.5, 70, (.80, .87, 1))]:
        L = bpy.data.lights.new('l', 'AREA'); L.size = gr*k; L.energy = watt*k*k; L.color = farbe; o = bpy.data.objects.new('l', L); S.collection.objects.link(o); o.location = Vector(ort)*k; o.rotation_euler = (-Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
def schuss(n): S.render.filepath = os.path.join(out, n); bpy.ops.render.render(write_still=True)
class Mat:
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.n, s.l = s.m.node_tree.nodes, s.m.node_tree.links; s.b = s.n['Principled BSDF']; s.geo = s.n.new('ShaderNodeTexCoord').outputs['Object']
    def no(s, scale, det=8, rough=.6, dist=0, st=None):
        x = s.n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = det; x.inputs['Roughness'].default_value = rough; x.inputs['Distortion'].default_value = dist; v = s.geo
        if st: mp = s.n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = st; s.l.new(s.geo, mp.inputs[0]); v = mp.outputs[0]
        s.l.new(v, x.inputs['Vector']); return x.outputs[0]
    def ramp(s, f, *st):
        r = s.n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
        while len(e) < len(st): e.new(.5)
        for x, (p, c) in zip(e, st): x.position = p; x.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        s.l.new(f, r.inputs[0]); return r.outputs[0]
    def mix(s, f, a, c, mode='MIX'):
        x = s.n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = mode; s.l.new(f, x.inputs[0]); s.l.new(a, x.inputs[6]); s.l.new(c, x.inputs[7]); return x.outputs[2]
    def bump(s, *H):
        v = None
        for h, st, d in H:
            b = s.n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = st; b.inputs['Distance'].default_value = d; s.l.new(h, b.inputs['Height'])
            if v: s.l.new(v, b.inputs['Normal'])
            v = b.outputs[0]
        s.l.new(v, s.b.inputs['Normal'])
    def ein(s, **k):
        for n, v in k.items():
            i = s.b.inputs[{'farbe': 'Base Color', 'metall': 'Metallic', 'rau': 'Roughness', 'sss': 'Subsurface Weight', 'lack': 'Coat Weight', 'fell': 'Sheen Weight'}[n]]
            if hasattr(v, 'node'): s.l.new(v, i)
            else: i.default_value = v
        return s
def netz(V, F, m, sub=0):
    me = bpy.data.meshes.new('n'); me.from_pydata([tuple(v) for v in V], [], F); me.update(); o = bpy.data.objects.new('n', me); S.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    if sub: x = o.modifiers.new('s', 'SUBSURF'); x.levels = x.render_levels = sub
    return o
def drehkoerper(P, m, seg=96):
    """Um die Querachse x gedreht: P sind Paare (Halbmesser, x)."""
    V = [(x, r*math.cos(i/seg*TAU), r*math.sin(i/seg*TAU)) for r, x in P for i in range(seg)]
    return netz(V, [(j*seg+i, j*seg+(i+1) % seg, (j+1)*seg+(i+1) % seg, (j+1)*seg+i) for j in range(len(P)-1) for i in range(seg)], m)
def rund(P, n):
    """Punkte auf einer Catmull-Rom-Kurve."""
    P = [Vector(p) for p in P]; o = []
    for i in range(n+1):
        t = i/n*(len(P)-1); k = min(int(t), len(P)-2); u = t-k; a, b, c, d = P[max(0, k-1)], P[k], P[k+1], P[min(len(P)-1, k+2)]
        o.append(.5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    return o
def stahl(name, gravur=0., blut=False):
    M = Mat(name); fl = M.no(5, 9, .7); kr = M.no(38, 4, .6, .3, (1, 1, 7)); w = M.n.new('ShaderNodeTexWave'); w.wave_type = 'RINGS'; w.inputs['Scale'].default_value = 5.5; w.inputs['Distortion'].default_value = 9; w.inputs['Detail'].default_value = 1.5; w.inputs['Detail Scale'].default_value = 2.4; M.l.new(M.geo, w.inputs['Vector'])
    ril = M.ramp(w.outputs[1], (.10, 0.), (.24, 1.)); ao = M.n.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .03; ecke = M.ramp(ao.outputs['AO'], (.45, 0.), (.9, 1.))
    f = M.ramp(fl, (.32, (.36, .37, .40)), (.62, (.74, .75, .79))); f = M.mix(ecke, M.ramp(fl, (0., (.035, .03, .035)), (1., (.10, .08, .08))), f)
    if gravur: f = M.mix(ril, M.ramp(fl, (0., (.03, .027, .035)), (1., (.09, .08, .09))), f)
    r = M.ramp(M.no(9, 10, .72), (.35, .13), (.7, .36))
    if blut: q = M.ramp(M.no(16, 8, .7, .6), (.54, 0.), (.60, 1.)); f = M.mix(q, f, M.ramp(fl, (0., (.05, .002, .004)), (1., (.17, .006, .012)))); M.ein(metall=M.ramp(q, (0., 1.), (1., .1)))
    else: M.ein(metall=1.)
    M.ein(farbe=f, rau=r); M.bump((kr, .10, .002), *([(ril, gravur, .010)] if gravur else []), (M.no(4, 3), .16, .03)); return M.m

if 'zange' in WAS:
    neu(1.35); GR, BL, BK = stahl('g', .8), stahl('b'), stahl('k', .75, True); Y = lambda y: .43-y   # Backen zeigen nach links, ihre Mitte ist der Drehpunkt
    drehkoerper([(.0001, Y(-.235)), (.030, Y(-.23)), (.038, Y(-.215)), (.038, Y(-.18)), (.027, Y(-.16)), (.025, Y(-.10)), (.024, Y(-.06)), (.0245, Y(.05)), (.028, Y(.14))], GR)
    drehkoerper([(.026, Y(.12)), (.038, Y(.16)), (.056, Y(.20)), (.047, Y(.235)), (.022, Y(.255)), (.0001, Y(.26))], GR)
    for y, r in [(-.155, .033), (-.13, .029), (-.09, .032), (-.055, .028), (-.035, .031), (.02, .029), (.045, .033), (.07, .029), (.125, .036), (.155, .041)]: drehkoerper([(r-.010, Y(y-.011)), (r-.002, Y(y-.008)), (r, Y(y)), (r-.002, Y(y+.008)), (r-.010, Y(y+.011))], BL)
    for s in (1, -1):   # Dornen am Kragen
        d = rund([(Y(.20), 0, s*.045), (Y(.185), 0, s*.085), (Y(.150), 0, s*.118)], 14); V = [(p.x+math.cos(a)*r, p.y+math.sin(a)*r, p.z) for i, p in enumerate(d) for r in [.017*(1-i/14)+.0006] for a in [k/16*TAU for k in range(16)]]; netz(V, [(j*16+i, j*16+(i+1) % 16, (j+1)*16+(i+1) % 16, (j+1)*16+i) for j in range(14) for i in range(16)], BL)
    # Gelenk mit Schraube
    def scheibe(x, z, r, d, m, y=0):
        seg = 64; P = [(.0001, -d), (r*.84, -d), (r*.95, -d*.9), (r, -d*.6), (r, d), (.0001, d)]; return netz([(x+q*math.cos(i/seg*TAU), y+h, z+q*math.sin(i/seg*TAU)) for q, h in P for i in range(seg)], [(j*seg+i, j*seg+(i+1) % seg, (j+1)*seg+(i+1) % seg, (j+1)*seg+i) for j in range(len(P)-1) for i in range(seg)], m)
    scheibe(Y(.262), 0, .050, .050, GR); scheibe(Y(.262), 0, .026, .060, BL)
    DU = Mat('d'); DU.ein(farbe=(.01, .01, .012, 1), rau=.7, metall=.6); schl = netz([(Y(.262)+a*.022*math.cos(.6)-b*.0035*math.sin(.6), -.0612, a*.022*math.sin(.6)+b*.0035*math.cos(.6)) for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]], [(0, 1, 2, 3)], DU.m)
    backen = []
    for s in (1, -1):
        e = bpy.data.objects.new('e', None); S.collection.objects.link(e); e.location = (Y(.258), 0, s*.012); K = rund([(-.0, 0, s*.004), (-.028, 0, s*.070), (-.085, 0, s*.128), (-.165, 0, s*.146), (-.238, 0, s*.118), (-.270, 0, s*.070), (-.262, 0, s*.030)], 90); V = []
        for i, p in enumerate(K):
            w = i/90; t = (K[min(90, i+1)]-K[max(0, i-1)]).normalized(); q = Vector((t.z, 0, -t.x)); r = (.017+.015*math.sin(math.pi*min(1, w*.9+.06)))*(1 if w < .97 else 1-.75*((w-.97)/.03)**2)
            for k in range(40):
                a = k/40*TAU; wulst = 1+.07*max(0, math.sin(w*62+a*1.0))**3*(1 if .05 < w < .8 else 0); zahnung = -.10*(math.sin(w*330) > 0)*(w > .80)*max(0, -s*math.cos(a)) ; V.append(p+q*math.cos(a)*r*(wulst+zahnung)+Vector((0, math.sin(a)*r*.78*wulst, 0)))
        o = netz(V, [(j*40+i, j*40+(i+1) % 40, (j+1)*40+(i+1) % 40, (j+1)*40+i) for j in range(90) for i in range(40)], BK); o.parent = e
        # Backenspitze: gekerbtes Greifmaul
        m = scheibe(-.250, s*.034, .034, .026, BL, 0); m.parent = e
        for k in range(12):
            a = k/12*TAU; c = scheibe(-.250+.0325*math.cos(a), s*.034+.0325*math.sin(a), .0062, .028, GR); c.parent = e
        backen.append((e, s))
    for i in range(5):
        for e, s in backen: e.rotation_euler = (0, s*(.30-.66*i/4), 0)
        schuss(f'zange{i}.png')
if 'glied' in WAS:
    # Flachstahl mit drei Nieten, 560 Bildpunkte von Niet zu Niet
    neu(640/560); ST = stahl('s'); NI = stahl('n', .5); L, B, D = .5, .052, .016; seg = 40; U = [(L+B*math.cos(a), B*math.sin(a)) for a in [-math.pi/2+math.pi*i/seg for i in range(seg+1)]]+[(-L+B*math.cos(a), B*math.sin(a)) for a in [math.pi/2+math.pi*i/seg for i in range(seg+1)]]; n = len(U); V = []
    for f, y in [(.90, -D), (1, -D*.6), (1, D)]: V += [(math.copysign(abs(x)-(1-f)*B*max(0, (abs(x)-L)/B), x), y, z*f*(1-.16*(1-(x/L)**2)*(abs(x) < L)) ) for x, z in U]
    F = [tuple(range(n))[::-1], tuple(range(2*n, 3*n))]+[(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(2) for i in range(n)]; o = netz(V, F, ST)
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    for x in (-L, 0, L):
        P = [(.034, D), (.034, -D), (.030, -D-.012), (.020, -D-.020), (.0001, -D-.023)]; netz([(x+r*math.cos(i/48*TAU), y, r*math.sin(i/48*TAU)) for r, y in P for i in range(48)], [(j*48+i, j*48+(i+1) % 48, (j+1)*48+(i+1) % 48, (j+1)*48+i) for j in range(4) for i in range(48)], NI)
    schuss('glied.png')
if 'zahn' in WAS:
    # Backenzahn: Krone mit Höckern, darunter zwei Wurzeln. Schmelz glatt und weiß, Wurzel gelblich matt mit etwas Blut.
    neu(640/128, .45); M = Mat('z'); sep = M.n.new('ShaderNodeSeparateXYZ'); M.l.new(M.geo, sep.inputs[0]); ma = M.n.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; M.l.new(M.no(4, 5), ma.inputs[0]); ma.inputs[1].default_value = .22; M.l.new(sep.outputs[2], ma.inputs[2]); hoch = ma.outputs[0]
    ma2 = M.n.new('ShaderNodeMath'); ma2.operation = 'MULTIPLY_ADD'; M.l.new(hoch, ma2.inputs[0]); ma2.inputs[1].default_value = .5; ma2.inputs[2].default_value = .5; h = ma2.outputs[0]; fleck = M.no(6, 9, .7)
    schmelz = M.mix(M.ramp(fleck, (.35, 0.), (.75, 1.)), M.ramp(h, (.5, (.86, .78, .62)), (.8, (.93, .90, .83))), M.ramp(h, (.5, (.62, .46, .26)), (.85, (.86, .80, .68)))); wurzel = M.ramp(fleck, (.3, (.42, .27, .13)), (.7, (.72, .56, .34))); f = M.mix(M.ramp(h, (.545, 0.), (.57, 1.)), wurzel, schmelz); blut = M.ramp(M.no(3.2, 8, .68, .5), (.50, 0.), (.56, 1.)); unten = M.ramp(h, (.42, 1.), (.60, 0.)); mm = M.mix(blut, M.ramp(h, (0., 0.), (1., 0.)), unten); f = M.mix(mm, f, M.ramp(fleck, (0., (.10, .003, .005)), (1., (.30, .010, .014))))
    M.ein(farbe=f, rau=M.ramp(h, (.54, .55), (.58, .16)), sss=.12, lack=.3); M.b.inputs['Subsurface Radius'].default_value = (.12, .07, .04); M.bump((M.no(22, 8, .7), .22, .02)); E = bpy.data.objects.new('e', None); S.collection.objects.link(E)
    V, F, N, Q = [], [], 72, 60
    for j in range(Q+1):
        t = j/Q; z = .06+.62*math.sin(min(1, t*1.25)*math.pi/2) if t < .8 else .68; g = .31+.19*math.sin(min(1, t/.62)*math.pi*.62) if t < .62 else .49*math.sqrt(max(0, 1-((t-.62)/.38)**2))**.75
        for i in range(N):
            a = i/N*TAU; k = 1+.055*math.cos(4*a+.6); x, y = g*k*math.cos(a)*1.08, g*k*math.sin(a)*.94; hk = .13*(math.cos(5.6*x)*math.cos(5.6*y)*-1+.25)*(1 if t > .5 else 0)*min(1, max(0, (t-.5)/.25)); V.append((x, y, z+hk))
    F = [(j*N+i, j*N+(i+1) % N, (j+1)*N+(i+1) % N, (j+1)*N+i) for j in range(Q) for i in range(N)]; netz(V, F, M.m, 1).parent = E
    for s in (1, -1):
        K = rund([(s*.14, 0, .16), (s*.22, 0, -.08), (s*.27, .02, -.36), (s*.22, .03, -.62), (s*.12, .02, -.80)], 40); V = [(p.x+r*math.cos(a), p.y+1.45*r*math.sin(a), p.z) for i, p in enumerate(K) for r in [.225*(1-(i/40)**1.7)**.8+.004] for a in [k/40*TAU for k in range(40)]]; netz(V, [(j*40+i, j*40+(i+1) % 40, (j+1)*40+(i+1) % 40, (j+1)*40+i) for j in range(40) for i in range(40)], M.m, 1).parent = E
    for i, (x, z) in enumerate([(.15, .3), (.95, .9), (-.5, 1.5), (.5, 2.4)]): E.rotation_euler = (x, 0, z); schuss(f'zahn{i}.png')
if 'motte' in WAS:
    # Totenkopfschwärmer: pelziger Leib, Flügel mit Bändern und Augenflecken
    neu(640/170, .3); FL = Mat('f'); c = FL.n.new('ShaderNodeTexCoord').outputs['UV']; sp = FL.n.new('ShaderNodeSeparateXYZ'); FL.l.new(c, sp.inputs[0]); w = FL.n.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 2.6; w.inputs['Distortion'].default_value = 11; w.inputs['Detail'].default_value = 7; w.inputs['Detail Scale'].default_value = 1.6; FL.l.new(c, w.inputs['Vector']); f = FL.ramp(w.outputs[1], (.15, (.030, .022, .022)), (.55, (.11, .078, .062)), (.92, (.36, .28, .21))); f = FL.mix(FL.ramp(FL.no(14, 10, .75), (.4, 0.), (.75, .7)), f, FL.ramp(sp.outputs[0], (0., (.32, .25, .19)), (1., (.05, .035, .035))))
    vd = FL.n.new('ShaderNodeVectorMath'); vd.operation = 'DISTANCE'; FL.l.new(c, vd.inputs[0]); vd.inputs[1].default_value = (.60, .55, 0); auge = FL.ramp(vd.outputs['Value'], (0., (.9, .85, .8)), (.035, (.01, .008, .01)), (.085, (.01, .008, .01)), (.10, (.62, .50, .36)), (.125, (.03, .02, .02))); f = FL.mix(FL.ramp(vd.outputs['Value'], (.12, 1.), (.14, 0.)), f, auge); FL.ein(farbe=f, rau=.75, fell=.5); FL.bump((FL.no(40, 6, .7), .35, .02))
    PE = Mat('p'); PE.ein(farbe=PE.ramp(PE.no(5, 6, .7, 0, (1, 1, 3)), (.4, (.06, .045, .04)), (.6, (.40, .31, .22))), rau=.9, fell=.8); PE.bump((PE.no(30, 8, .8), .9, .05)); E = bpy.data.objects.new('e', None); S.collection.objects.link(E); E.rotation_euler = (.35, .25, .25)
    P = [(.0001, -.62), (.06, -.55), (.12, -.38), (.15, -.12), (.13, .06), (.19, .16), (.20, .30), (.14, .42), (.12, .48), (.09, .55), (.0001, .59)]; netz([((r*(1+.10*noise.noise((math.cos(a)*3, z*9, math.sin(a)*3))))*math.cos(a), r*.9*math.sin(a), z) for r, z in P for a in [k/40*TAU for k in range(40)]], [(j*40+i, j*40+(i+1) % 40, (j+1)*40+(i+1) % 40, (j+1)*40+i) for j in range(len(P)-1) for i in range(40)], PE.m, 2).parent = E
    fl = []
    for s in (1, -1):
        for R, y in [([(0, .30), (.35, .58), (.85, .80), (1.02, .72), (.90, .40), (.72, .10), (.40, .00), (0, .10)], 0), ([(0, .12), (.35, .12), (.66, -.02), (.70, -.28), (.50, -.52), (.26, -.50), (.08, -.30), (0, -.08)], .03)]:
            K = rund([(a, 0, b) for a, b in R], 48); m = sum(K, Vector())/len(K); V, UV, F = [], [], []; hx = max(p.x for p in K); z0, z1 = min(p.z for p in K), max(p.z for p in K)
            for q in range(13):
                for p in K: v = m+(p-m)*(q/12); V.append((s*v.x, y-.10*(v.x/hx)**2+.02*math.sin(v.z*14+v.x*5), v.z)); UV.append((v.x/hx, (v.z-z0)/(z1-z0)))
            n = len(K); F = [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(12) for i in range(n)]; o = netz(V, F, FL.m); u = o.data.uv_layers.new()
            for l in o.data.loops: u.data[l.index].uv = UV[l.vertex_index]
            o.parent = E; fl.append((o, s))
    for i, w in enumerate((.05, -.65, -1.2, .75)):
        for o, s in fl: o.rotation_euler = (0, 0, s*w)
        schuss(f'motte{i}.png')
