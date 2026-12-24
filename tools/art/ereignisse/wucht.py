"""Ereignisse mit eigenem Charakter: der Uhrmacher selbst, der Fuchs, das Riesenkind, der Brunnenschacht, die gerührte Suppe. Nach dichte.py eingelesen, gleiche Bausteine.
PHASE=<i> rechnet ein Bild einer Bewegung (z. B. das Uhrwerk: PHASE 0 bis 7 ist ein Zahn), NUR=<teil> nur einen freigestellten Teil."""
PHASE = float(os.environ.get('PHASE', 0)); NUR = os.environ.get('NUR', '')
import mathutils
def rohr(P, d, m, spitz=True): # Kurve, die zu den Enden dünner wird
    o = kurve(P, d, m); sp = o.data.splines[0]; k = len(P) - 1
    if spitz:
        for i, q in enumerate(sp.points): q.radius = .25 + .75 * math.sin(min(1, (i / k) * 2.2 if i < k / 2 else 1) * 1.571) * (1 if i < k * .7 else 1 - .6 * ((i / k - .7) / .3) ** 2)
    return o
def fell(V, F, farbe, laenge, anz, kamm, pos, sc=1, dick=.0035, N_=7): # eigene Haarkurven: gekämmt, in Büscheln, Farbe von der Wurzel
    C = np.array([farbe(v) for v in V], 'f'); L_ = np.array([laenge(v) for v in V], 'f'); o = netz([tuple(v) for v in V], [tuple(int(i) for i in f) for f in F], bpy.data.materials.new('haut')); hm_ = o.data.materials[0]; o.location = pos; o.scale = (sc,) * 3
    ca = o.data.color_attributes.new('farbe', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.concatenate([C * .35, np.ones((len(C), 1), 'f')], 1).ravel()); hm_.use_nodes = True; t = hm_.node_tree; b = t.nodes['Principled BSDF']; at = t.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'farbe'; t.links.new(at.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .55; b.inputs['Specular IOR Level'].default_value = .3
    g = np.random.default_rng(4); A, B, D = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; nn = np.cross(B - A, D - A); fl = np.linalg.norm(nn, axis=1); nn /= fl[:, None] + 1e-9; NV = np.zeros_like(V); [np.add.at(NV, F[:, k], nn) for k in range(3)]; NV /= np.linalg.norm(NV, axis=1)[:, None] + 1e-9
    w = fl * (L_[F].min(1) > .01); q = g.choice(len(F), anz, p=w / w.sum()); u, v = g.random(anz), g.random(anz); m_ = u + v > 1; u[m_], v[m_] = 1 - u[m_], 1 - v[m_]; bz = np.stack([1 - u - v, u, v], 1)[..., None]; W = (V[F[q]] * bz).sum(1); N0 = (NV[F[q]] * bz).sum(1); N0 /= np.linalg.norm(N0, axis=1)[:, None]; L0 = (L_[F[q]][..., None] * bz).sum(1) * g.uniform(.65, 1.2, (anz, 1)); C0 = (C[F[q]] * bz).sum(1) * g.uniform(.55, 1.25, (anz, 1))
    K_ = np.array([kamm(p) for p in W]); K_ -= (K_ * N0).sum(1)[:, None] * N0; K_ /= np.linalg.norm(K_, axis=1)[:, None] + 1e-6
    from scipy.spatial import cKDTree; bu = W[g.choice(anz, anz // 28, replace=False)]; idx = cKDTree(bu).query(W)[1]; zi = bu[idx]; rich = N0 * .42 + K_ * .95 + g.normal(0, .10, (anz, 3)) + g.normal(0, .13, (len(bu), 3))[idx]; rich /= np.linalg.norm(rich, axis=1)[:, None]
    P = []
    for k in range(N_): x = k / (N_ - 1); p = W + rich * L0 * x + (K_ * .30 + np.array((0, 0, -.12))) * L0 * x * x; P.append(p + (zi + rich * L0 * x - p) * .42 * x ** 1.5)
    P = np.stack(P, 1).astype('f'); hc = bpy.data.hair_curves.new('fell'); hc.add_curves([N_] * anz); hc.points.foreach_set('position', P.ravel()); hc.points.foreach_set('radius', np.tile(dick * (1 - np.linspace(0, 1, N_) ** 2 * .92), anz).astype('f')); a_ = hc.attributes.new('farbe', 'FLOAT_COLOR', 'POINT'); x = np.linspace(.42, 1.25, N_)[None, :, None]; a_.data.foreach_set('color', np.concatenate([C0[:, None] * x, np.ones((anz, N_, 1))], 2).astype('f').ravel())
    ho = bpy.data.objects.new('fell', hc); bpy.context.scene.collection.objects.link(ho); hc.materials.append(hm_); ho.location = pos; ho.scale = (sc,) * 3; return o
def huelle(P, m, falt=8, tief=.06, sy=.7, saat=0): # Stoff als Drehkörper mit Falten: P = [(Radius, x, y, z)]
    A_ = 144; V = []; P = [tuple(np.interp(t_, range(len(P)), [p[k] for p in P]) for k in range(4)) for t_ in np.linspace(0, len(P) - 1, 90)]
    for q, x, y, z in P:
        for i in range(A_): a = 2 * math.pi * i / A_; f_ = 1 + tief * math.sin(a * falt + 1.4 * NO.noise(Vector((z * .8, saat, 0))) * 3) * min(1, q) + .10 * NO.noise(Vector((math.cos(a) * 1.5 + saat, math.sin(a) * 1.5, z * 1.3))); V.append((x + q * f_ * math.cos(a), y + q * f_ * sy * math.sin(a), z))
    return netz(V, [(j * A_ + i, j * A_ + (i + 1) % A_, (j + 1) * A_ + (i + 1) % A_, (j + 1) * A_ + i) for j in range(89) for i in range(A_)], m)
def aermel(P, R_, m, saat=0): # Ärmel entlang eines Wegs, an der Beuge in Falten
    from mathutils.geometry import interpolate_bezier; P = [Vector(p) for p in P]; W = []; n_ = 40
    for t_ in np.linspace(0, 1, n_ * 2): W.append(P[0] * (1 - t_) ** 2 + P[1] * 2 * t_ * (1 - t_) + P[2] * t_ ** 2)
    V = []; up = Vector((.2, -1, .1)).normalized()
    for j, p in enumerate(W):
        d = (W[min(j + 1, len(W) - 1)] - W[max(j - 1, 0)]).normalized(); u = d.cross(up).normalized(); v = d.cross(u); t_ = j / (len(W) - 1); q = np.interp(t_, np.linspace(0, 1, len(R_)), R_)
        for i in range(64): b = math.pi * i / 32; f_ = 1 + .05 * math.sin(t_ * 46 + 2 * math.sin(b + saat)) * math.exp(-((t_ - .5) / .28) ** 2) * 1.4 + .13 * NO.noise(Vector((math.cos(b) + saat, math.sin(b), t_ * 5))); V.append(p + (u * math.cos(b) + v * math.sin(b)) * q * f_)
    netz([tuple(v) for v in V], [(j * 64 + i, j * 64 + (i + 1) % 64, (j + 1) * 64 + (i + 1) % 64, (j + 1) * 64 + i) for j in range(len(W) - 1) for i in range(64)], m)
def armhand(P, R_, stoff, haut, gr=1.4, roll=0, krumm=.5, spreiz=.06, links=False, saat=0, knick=(0, 0, 0)): # Ärmel mit Hand, die in Richtung des Unterarms weiterläuft; knick beugt das Handgelenk
    global HAND_KURZ; HAND_KURZ = .6; aermel(P, R_, stoff, saat); D = (Vector(P[2]) - Vector(P[1])).normalized(); K_ = Vector(knick) + D; q = D.to_track_quat('Z', 'Y') @ mathutils.Quaternion((0, 0, 1), math.radians(roll)); e = q.to_euler(); return hand(tuple(Vector(P[2]) - D * .12), gr, tuple(math.degrees(v) for v in e), krumm, False, haut, spreiz, links)
if n == 'meister':
    WAND = ((-6.6, 8.6, .95), (-8.9, 9.9, .62), (-4.6, 10.4, .55), (-6.9, 11.2, .5), (6.7, 8.8, .85), (8.9, 9.7, .72), (4.7, 10.5, .50), (6.9, 11.0, .58), (-7.2, 6.6, .55), (7.3, 6.7, .5)); WANDUHR = []
    r = random.Random(3); CAM = (0, -17, 5.6)
    ms = rauh(mat((.42, .25, .08), Metallic=1, Roughness=.30), 9, .35, .02); ku = rauh(mat((.30, .12, .055), Metallic=1, Roughness=.32), 9, .35, .02); st = rauh(mat((.20, .19, .20), Metallic=1, Roughness=.34), 9, .4, .02); go = rauh(mat((.62, .40, .13), Metallic=1, Roughness=.22), 9, .25, .01); dk = rauh(mat((.05, .035, .025), Metallic=1, Roughness=.45), 4, .5, .05)
    kn = rauh(mat((.46, .40, .30), Roughness=.42, Subsurface_Weight=.2), 7, .5, .04)
    HX, HZ = 0, 4.75 # Mitte der Brust
    # --- Uhrwerk: Räder greifen wirklich ineinander, PHASE schiebt alle um einen Zahn weiter
    MO = .062; tw = 6.28318; R_ = {}; RAD = []; marke = lambda: set(bpy.data.objects) # NUR=ohne: alles ohne Räder, vorn: was vor den Rädern liegt, rad: jedes Rad einzeln im Raster 5 × 3. Das Spiel dreht sie wirklich
    def rad_(name, z, d, m, an=None, winkel=0, y=.6, sp=6, pos=None):
        rr = MO * z
        if an is None: P = pos; a = PHASE / 8 * tw / z
        else:
            Q, zz, a0, sinn = R_[an]; w = math.radians(winkel); P = (Q[0] + (rr + MO * zz) * .985 * math.cos(w), Q[1] + (rr + MO * zz) * .985 * math.sin(w)); p = ((w - a0) * zz / tw) % 1; a = w + math.pi - (.5 - p) * tw / z
        R_[name] = (P, z, a, 0); RAD.append((name, z, an, winkel, HX + P[0], y, HZ + P[1], rr))
        if NUR in ('ohne', 'vorn'): return P
        if NUR == 'rad': i = len(RAD) - 1; k_ = 1.62 / rr; e_ = zahnrad(rr, z, d, m, sp); e_.scale = (k_,) * 3; e_.location = (-7.68 + 3.84 * (i % 5), 0, 3.6 - 3.6 * (i // 5)); bpy.ops.mesh.primitive_uv_sphere_add(radius=.16, location=e_.location + Vector((0, -.2, 0))); bpy.context.object.data.materials.append(bpy.data.materials.get('rubin') or rub); bpy.ops.object.shade_smooth(); bpy.ops.mesh.primitive_torus_add(major_radius=.22, minor_radius=.05, location=e_.location + Vector((0, -.18, 0)), rotation=(math.radians(90), 0, 0)); bpy.context.object.data.materials.append(go); return P
        zahnrad(rr, z, d, m, sp, pos=(HX + P[0], y, HZ + P[1]), dreh=a)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.10, location=(HX + P[0], y - d, HZ + P[1])); o = bpy.context.object; o.scale.y = .6; o.data.materials.append(bpy.data.materials.get('rubin') or rub); bpy.ops.object.shade_smooth(); bpy.ops.mesh.primitive_torus_add(major_radius=.13, minor_radius=.035, location=(HX + P[0], y - d * .8, HZ + P[1]), rotation=(math.radians(90), 0, 0)); bpy.context.object.data.materials.append(go); return P
    rub = mat((.30, .004, .012), Roughness=.06, Coat_Weight=1); rub.name = 'rubin'
    rad_('gross', 26, .16, ms, pos=(-.95, -.95), y=.75); rad_('zwei', 12, .16, go, 'gross', 62, .72, 5); rad_('drei', 20, .14, ku, 'zwei', 118, .70, 6); rad_('vier', 14, .14, st, 'gross', -18, .66, 5); rad_('hemm', 18, .12, go, 'vier', -8, .62, 5); rad_('klein', 9, .14, st, 'drei', 200, .66, 4); rad_('oben', 14, .12, go, 'drei', 40, .60, 5); rad_('rechts', 10, .12, ku, 'hemm', 78, .60, 5); rad_('rechts2', 16, .12, ms, 'rechts', 84, .56, 6); rad_('unten', 10, .12, ku, 'gross', -96, .62, 5)
    rad_('h1', 40, .10, dk, pos=(.9, .4), y=1.05, sp=8); rad_('h2', 18, .10, dk, 'h1', 168, 1.05, 5); rad_('h3', 16, .10, dk, 'h1', 250, 1.05, 5)
    if NUR == 'rad': # Anker in die vorletzte Zelle, dann gleichmäßiges Licht und fertig
        T = [kurve([(-.52, 0, -.42), (-.40, 0, -.05), (0, 0, .10), (.40, 0, -.05), (.52, 0, -.42)], .055, st), kurve([(0, 0, .1), (0, 0, .75)], .045, st)]; zusammen(T, (3.84, 0, -3.6), (0, 0, 0), 1.6); s.render.film_transparent = True
        flaeche((-13, -7, 11), (0, 0, 0), 5, 4200, (1, .84, .62)); flaeche((13, -7, -9), (0, 0, 0), 5, 1500, (1, .55, .32)); flaeche((0, -16, 0), (0, 0, 0), 12, 160, (1, .8, .6)); cam((0, -20, 0), (0, 0, 0), None, 31); s.camera.data.type = 'ORTHO'; s.camera.data.ortho_scale = 19.2; f_ = 1920 * 31 / 36; json.dump([[q[0], q[1], q[2], q[3], round(960 + q[4] * f_ / (17 + q[5]), 1), round(540 - (q[6] - 5.6 + .05 * (17 + q[5]) / 17) * f_ / (17 + q[5]), 1), round(q[7] * f_ / (17 + q[5]), 1), q[5]] for q in RAD], open(Z + 'r/raeder.json', 'w'))
    elif NUR not in ('ohne', 'vorn'): # Anker schlägt im Takt von einer Seite auf die andere
        an_ = 7 * math.cos(PHASE / 8 * tw); P = R_['hemm'][0]; T = [kurve([(-.52, 0, -.42), (-.40, 0, -.05), (0, 0, .10), (.40, 0, -.05), (.52, 0, -.42)], .055, st), kurve([(0, 0, .1), (0, 0, .75)], .045, st)]; zusammen(T, (HX + P[0], .30, HZ + P[1] + MO * 18 + .32), (0, an_, 0))
    if NUR != 'rad':
        # Brücken und Platine
        hinten = set(); s.render.use_border = False
        pl = rauh(mat((.10, .06, .03), Metallic=1, Roughness=.42), 26, .5, .015); bpy.ops.mesh.primitive_cylinder_add(radius=3.1, depth=.2, location=(HX, 1.35, HZ), rotation=(math.radians(90), 0, 0), vertices=96); bpy.context.object.data.materials.append(pl)
        for i in range(9): bpy.ops.mesh.primitive_torus_add(major_radius=.35 + i * .31, minor_radius=.018, location=(HX, 1.23, HZ), rotation=(math.radians(90), 0, 0), major_segments=96); bpy.context.object.data.materials.append(go)
        hinten = marke()
        for A_, B_ in (((-2.4, 0), (-1.5, .7)), ((.5, -2.3), (1.9, -1.9))): kurve([(HX + A_[0], .42, HZ + A_[1]), (HX + (A_[0] + B_[0]) / 2 + .2, .40, HZ + (A_[1] + B_[1]) / 2 + .25), (HX + B_[0], .42, HZ + B_[1])], .14, ms); [bpy.ops.mesh.primitive_uv_sphere_add(radius=.16, location=(HX + q[0], .34, HZ + q[1])) or bpy.context.object.data.materials.append(st) for q in (A_, B_)]
        # Das Herz: Glas mit Glut, von Draht gehalten
        hg = bpy.data.materials.new('hg'); hg.use_nodes = True; b_ = hg.node_tree.nodes['Principled BSDF']; b_.inputs['Base Color'].default_value = (.8, .05, .01, 1); b_.inputs['Roughness'].default_value = .06; b_.inputs['Transmission Weight'].default_value = .85; b_.inputs['Emission Color'].default_value = (1, .03, .003, 1); b_.inputs['Emission Strength'].default_value = .4
        hx, hz = HX + .55, HZ + .62; V, F = [], []; N_, M_ = 48, 32
        for j in range(M_ + 1):
            for i in range(N_):
                a, t_ = i / N_ * tw, j / M_ * math.pi; x_ = math.sin(t_) * math.cos(a); y_ = math.sin(t_) * math.sin(a); z_ = math.cos(t_); z2 = z_ + .42 * abs(x_) * (z_ > -.5) - .10; k_ = 1 - .32 * max(0, -z_) ** 1.5; V.append((x_ * k_ * .92, y_ * .62 * k_, z2 * 1.02))
        F = [(j * N_ + i, j * N_ + (i + 1) % N_, (j + 1) * N_ + (i + 1) % N_, (j + 1) * N_ + i) for j in range(M_) for i in range(N_)]; o = netz(V, F, hg, True, (hx, -.25, hz)); o.scale = (.66,) * 3
        for w in range(5): a = w * tw / 5; kurve([(hx + .70 * math.cos(a + u * .5) * math.sin(u), -.25 + .50 * math.sin(a + u * .5) * math.sin(u), hz + .08 + .74 * math.cos(u)) for u in np.linspace(.12, 3.0, 14)], .022, go)
        for sx, l in ((-.30, .9), (.32, 1.1)): kurve([(hx + sx, -.2, hz + .62), (hx + sx * 1.3, 0, hz + .62 + l * .4), (hx + sx * 2.4, .5, hz + .7 + l)], .11, ku) # Adern aus Kupfer
        punkt((hx, -1.3, hz), 170, (1, .30, .06), .3); punkt((hx - .2, .45, hz - 1.1), 120, (1, .40, .10), .2); flaeche((-1.5, -4.5, HZ + 2.6), (0, .6, HZ - .5), 1.6, 260, (1, .74, .46))
        # --- Rippen, aufgebrochen wie zwei Flügeltüren
        for i in range(6):
            z = HZ + 2.45 - i * .86; g_ = 1 - .05 * abs(i - 2)
            for s_ in (-1, 1): hr = marke(); rohr([(s_ * .5, 2.3, z + .35), (s_ * 1.9 * g_, 2.1, z + .30), (s_ * 2.95 * g_, 1.0, z + .1), (s_ * 3.05 * g_, -.4, z - .12)], .13, kn); hinten |= marke() - hr; rohr([(s_ * 2.95 * g_, 1.0, z + .1), (s_ * 3.05 * g_, -.4, z - .12), (s_ * 2.75 * g_, -1.35, z - .28 - .03 * i), (s_ * (2.15 + .10 * i) * g_, -1.95 - .04 * i, z - .34), (s_ * (1.45 + .16 * i) * g_, -2.15 - .04 * i, z - .30)], .13, kn)
        hr = marke()
        for i in range(9): bpy.ops.mesh.primitive_torus_add(major_radius=.24, minor_radius=.11, location=(0, 2.0, HZ + 3.0 - i * .72)); bpy.context.object.data.materials.append(kn); hinten |= marke() - hr
        # --- Mantel: Samt, die Kanten von zwei Händen aufgerissen
        sa = rauh(mat((.018, .010, .014), Roughness=.8, Sheen_Weight=.16, Sheen_Roughness=.4), 60, .3, .01); sa.node_tree.nodes['Principled BSDF'].inputs['Sheen Tint'].default_value = (.55, .30, .22, 1); fu = rauh(mat((.10, .012, .016), Roughness=.5, Sheen_Weight=.6), 30, .3, .01)
        def kante(z): t_ = (z - HZ) / 3.3; return 3.15 * math.sqrt(max(.04, 1 - .80 * t_ * t_)) * 1.04 if abs(t_) < 1.05 else .6
        for s_ in (-1, 1):
            V, F = [], []; NZ, NU = 130, 90
            for j in range(NZ + 1):
                z = -1.2 + 10.0 * j / NZ; k0 = kante(z); schul = 6.9 - 4.7 * max(0, (z - 6.3) / 2.5) ** 1.5
                for i in range(NU + 1):
                    u = i / NU; x = k0 + (schul - k0) * u; fal = .22 * NO.noise(Vector((x * 1.1 + z * .35, z * .22, s_ * 5))) + .10 * NO.noise(Vector((x * 2.6 + z * .8, z * .5, s_ * 9))); y = -1.55 - .55 * math.exp(-((u - .10) / .12) ** 2) + 2.6 * u ** 2.2 + 1.2 * max(0, (z - 6.6) / 2) ** 2 + fal
                    if u < .06: y += .5 * (1 - u / .06) ** 2
                    V.append((s_ * x, y, z))
            F = [(j * (NU + 1) + i, j * (NU + 1) + i + 1, (j + 1) * (NU + 1) + i + 1, (j + 1) * (NU + 1) + i) for j in range(NZ) for i in range(NU)]; netz(V, F, sa)
            zz = np.linspace(HZ - 3.2, HZ + 3.2, 60); kurve([(s_ * (kante(z) + .10), -1.98, z) for z in zz], .06, go); kurve([(s_ * (kante(z) + .42), -2.10, z) for z in zz], .030, go)
            for z in np.linspace(HZ - 2.4, HZ + 2.4, 13): # Goldstickerei: Ranken am Saum
                x0 = kante(z) + .72; kurve([(s_ * (x0 + .26 * math.sin(a) * (1 - a / 9)), -2.06 + .05 * a / 6, z + .26 * math.cos(a) * (1 - a / 9)) for a in np.linspace(0, 7.5, 26)], .024, go)
            # Kragen
            V, F = [], []
            for j in range(25):
                for i in range(31): u, v = i / 30, j / 24; a = -.35 + 2.0 * u; rr = 1.45 + .75 * v ** 1.5 + .3 * u; V.append((s_ * (rr * math.sin(a) + .15), 1.4 - rr * math.cos(a) * 1.05 - .2, 7.25 + 1.55 * v * (.35 + .65 * min(1, u * 1.6))  + .05 * math.sin(u * 20) * v))
            o = netz(V, [(j * 31 + i, j * 31 + i + 1, (j + 1) * 31 + i + 1, (j + 1) * 31 + i) for j in range(24) for i in range(30)], sa); q = o.modifiers.new('d', 'SOLIDIFY'); q.thickness = .09
        # Hände reißen den Mantel auf
        lh = rauh(mat((.20, .115, .06), Metallic=.95, Roughness=.34), 12, .55, .02)
        hand((-4.55, -2.55, 4.0), 2.7, (0, 62, 0), [.75, .85, .9, 1.0], False, lh, .06); hand((4.55, -2.55, 4.0), 2.7, (0, -62, 0), [.75, .85, .9, 1.0], False, lh, .06, True)
        for s_ in (-1, 1): # Ärmel mit Falten bis aus dem Bild
            A_, B_ = Vector((s_ * 4.75, -2.5, 3.9)), Vector((s_ * 10.6, -1.6, .2)); V = []; ax = (B_ - A_).normalized(); q1 = ax.cross(Vector((0, 1, 0))).normalized(); q2 = ax.cross(q1)
            for j in range(91):
                t_ = j / 90; c_ = A_.lerp(B_, t_) + Vector((0, 0, -.7 * math.sin(t_ * 3.14)))
                for i in range(64): a = i / 64 * tw; rr = .62 + .85 * t_ + .10 * math.sin(t_ * 34 + 1.4 * math.sin(a)) * math.exp(-t_ * 1.5) + .16 * NO.noise(Vector((math.cos(a) * 1.4, math.sin(a) * 1.4, t_ * 6 + s_))); V.append(tuple(c_ + q1 * rr * math.cos(a) + q2 * rr * math.sin(a)))
            netz(V, [(j * 64 + i, j * 64 + (i + 1) % 64, (j + 1) * 64 + (i + 1) % 64, (j + 1) * 64 + i) for j in range(90) for i in range(64)], sa)
            for k, d_ in ((0, .085), (.30, .035)): P = [tuple(A_ + ax * k + (q1 * math.cos(a) + q2 * math.sin(a)) * (.70 + .04 * k)) for a in np.linspace(0, tw, 40)[:-1]]; kurve(P, d_, go, True)
            for q in range(3): bpy.ops.mesh.primitive_uv_sphere_add(radius=.11, location=tuple(A_ + ax * (.75 + .42 * q) - Vector((0, .72 + .05 * q, 0)))); bpy.context.object.data.materials.append(go); bpy.ops.object.shade_smooth()
        # --- Kopf: rissige Bronzemaske, vor den Augen zwei Zifferblätter
        br = rauh(mat((.13, .085, .055), Metallic=.9, Roughness=.36), 5, .5, .03); b1 = ding('marble_bust_01', 4.3, (0, .35, 5.75), (0, 0, 0), stoff=br)
        for s_ in (-1, 1):
            px_, pz_ = s_ * .44, 8.72; bpy.ops.mesh.primitive_torus_add(major_radius=.40, minor_radius=.075, location=(px_, -1.22, pz_), rotation=(math.radians(90), 0, 0), major_segments=64); bpy.context.object.data.materials.append(go)
            bpy.ops.mesh.primitive_cylinder_add(radius=.38, depth=.06, location=(px_, -1.20, pz_), rotation=(math.radians(90), 0, 0), vertices=64); bpy.context.object.data.materials.append(leucht((1, .48, .14), 1.5))
            for k in range(12): a = k * tw / 12; o = kasten(.022, .03, .09, dk, (px_ + .30 * math.sin(a), -1.25, pz_ + .30 * math.cos(a)), 0, .004); o.rotation_euler = (0, a, 0)
            punkt((px_, -1.9, pz_), 7, (1, .55, .2), .1)
        kurve([(-.10, -1.25, 8.74), (0, -1.32, 8.80), (.10, -1.25, 8.74)], .04, go)
        # Zylinder mit Rädern am Band
        V, F = [], []; prof = [(0, 0), (1.95, -.02), (2.05, .05), (1.95, .11), (1.18, .16), (1.12, .35), (1.10, 1.2), (1.22, 2.4)]
        for (rr, h_) in prof: V += [(rr * math.cos(a), rr * math.sin(a) * .95, h_ + (.22 * math.cos(a) ** 2 if rr > 1.5 else 0)) for a in np.linspace(0, tw, 73)[:-1]]
        netz(V, [(j * 72 + i, j * 72 + (i + 1) % 72, (j + 1) * 72 + (i + 1) % 72, (j + 1) * 72 + i) for j in range(len(prof) - 1) for i in range(72)], sa, True, (0, -.1, 9.35)).rotation_euler = (math.radians(-5), 0, 0)
        for x, q, z in ((-.55, .34, 20), (.1, .24, 14), (.55, .30, 18)): zahnrad(q, z, .06, go, 5, pos=(x, -1.30, 9.85), dreh=x)
        # --- Hinter ihm: Wand voller Uhren, fast im Dunkeln
        hr = marke(); wd = bildmat('dark_wooden_planks', .16, .5, (1, .8, .7), 1.6); netz([(-14, 6, -2), (14, 6, -2), (14, 6, 14), (-14, 6, 14)], [(0, 1, 2, 3)], wd, False)
        for x, w in ((-9.6, 14), (9.7, -14)): ding('vintage_grandfather_clock_01', 6.4, (x, 4.9, 1.6), (0, 0, w))
        em = mat((.085, .075, .058), Roughness=.35)
        for x, z, g_ in WAND:
            bpy.ops.mesh.primitive_torus_add(major_radius=g_, minor_radius=g_ * .13, location=(x, 5.7, z), rotation=(math.radians(90), 0, 0), major_segments=64); bpy.context.object.data.materials.append(ms); bpy.ops.object.shade_smooth()
            bpy.ops.mesh.primitive_cylinder_add(radius=g_, depth=.08, location=(x, 5.75, z), rotation=(math.radians(90), 0, 0), vertices=64); bpy.context.object.data.materials.append(em)
            for k in range(12): a = k * tw / 12; o = kasten(g_ * (.07 if k % 3 else .12), .03, g_ * .20, dk, (x + g_ * .78 * math.sin(a), 5.69, z + g_ * .78 * math.cos(a)), 0, .004); o.rotation_euler = (0, a, 0)
        for x, z, g_ in WAND: q = world_to_camera_view; WANDUHR.append((x, 5.65, z, g_))
        hinten |= marke() - hr
        if NUR == 'vorn':
            s.render.film_transparent = True
            for o in hinten:
                if o.type in ('MESH', 'CURVE'): o.visible_camera = False
        flaeche((-7.5, -7, 13), (-1.5, 0, 6.5), 2.2, 1500, (1, .66, .36)); flaeche((9, -3, 9), (3, 0, 5), 1.6, 900, (.42, .62, 1)); flaeche((-9.5, 3, 8), (-4, 0, 6), 1.5, 900, (.42, .62, 1)); flaeche((0, -9, 1), (0, 0, 5), 3, 90, (1, .6, .35)); flaeche((-8, 1, 12), (-8, 6, 7), 2, 260, (1, .6, .3)); flaeche((8, 1, 12), (8, 6, 7), 2, 260, (1, .6, .3))
        cam(CAM, (0, 0, 5.55), None, 31); bpy.context.view_layer.update(); print('WAND', [[round(world_to_camera_view(s, s.camera, Vector(q[:3])).x * 1920), round((1 - world_to_camera_view(s, s.camera, Vector(q[:3])).y) * 1080), round(q[3] * 1920 * 31 / 36 / (17 + 5.65))] for q in WANDUHR])
elif n == 'riese': # Das Kind liegt schlafend in der Landschaft, die Hügel sind seine Decke
    s.render.film_transparent = True; r = random.Random(5); HELD = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/held.glb')
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=HELD); neu = [o for o in bpy.data.objects if o not in vor]; ge = next(o for o in neu if o.name.startswith('Face')); ha = next(o for o in neu if o.name.startswith('Hair0')); koe = next(o for o in neu if o.name.startswith('Body'))
    # Porzellan: Haut hell glasiert, Sprünge, unter denen es glüht
    def porzellan(b_, tex=None, riss=1.0):
        m = mat(b_, Roughness=.15, Coat_Weight=.8, Coat_Roughness=.04, Subsurface_Weight=.12, Subsurface_Scale=.2); t = m.node_tree; b = t.nodes['Principled BSDF']; c = t.nodes.new('ShaderNodeNewGeometry'); no = t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 1.1; no.inputs['Detail'].default_value = 7; mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'VECTOR'; mx.inputs['Factor'].default_value = .42; t.links.new(c.outputs['Position'], no.inputs[0]); t.links.new(c.outputs['Position'], mx.inputs[4]); t.links.new(no.outputs['Color'], mx.inputs[5])
        vo = t.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = .78; t.links.new(mx.outputs[1], vo.inputs[0]); wo = t.nodes.new('ShaderNodeTexNoise'); wo.inputs['Scale'].default_value = .30; t.links.new(c.outputs['Position'], wo.inputs[0])
        def rampe(ein, a, b_, x0=0., x1=1.): q = t.nodes.new('ShaderNodeMapRange'); q.inputs[1].default_value = a; q.inputs[2].default_value = b_; q.inputs[3].default_value = x0; q.inputs[4].default_value = x1; t.links.new(ein, q.inputs[0]); return q.outputs[0]
        def mal(a, b_): q = t.nodes.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; t.links.new(a, q.inputs[0]); t.links.new(b_, q.inputs[1]); return q.outputs[0]
        gebiet = rampe(wo.outputs[0], .47, .56); ri = mal(rampe(vo.outputs[0], .010, .003), gebiet); glo = mal(rampe(vo.outputs[0], .05, .0), gebiet)
        b.inputs['Emission Color'].default_value = (1, .22, .03, 1); st_ = t.nodes.new('ShaderNodeMath'); st_.operation = 'MULTIPLY_ADD'; t.links.new(ri, st_.inputs[0]); st_.inputs[1].default_value = 5 * riss; q = t.nodes.new('ShaderNodeMath'); q.operation = 'POWER'; t.links.new(glo, q.inputs[0]); q.inputs[1].default_value = 3; q2 = t.nodes.new('ShaderNodeMath'); q2.operation = 'MULTIPLY'; t.links.new(q.outputs[0], q2.inputs[0]); q2.inputs[1].default_value = .22 * riss; t.links.new(q2.outputs[0], st_.inputs[2]); t.links.new(st_.outputs[0], b.inputs['Emission Strength'])
        u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = 1; u.inputs['Distance'].default_value = .06; t.links.new(rampe(ri, 0, 1, 1, 0), u.inputs['Height']); t.links.new(u.outputs[0], b.inputs['Normal'])
        if tex:
            i_ = t.nodes.new('ShaderNodeTexImage'); i_.image = tex; h_ = t.nodes.new('ShaderNodeMix'); h_.data_type = 'RGBA'; h_.inputs[0].default_value = .45; h_.inputs[6].default_value = (*b_, 1); t.links.new(i_.outputs[0], h_.inputs[7]); t.links.new(h_.outputs[2], b.inputs['Base Color'])
        return m
    k_ = ge.data.shape_keys.key_blocks; me_ = ge.data; am = [i for i, q in enumerate(me_.materials) if 'yelash' in q.name][0]; vi = [v for p in me_.polygons if p.material_index == am for v in p.vertices]
    best = max(k_[1:], key=lambda q: sum((k_[0].data[v].co - q.data[v].co).length for v in vi)); best.value = 0 if NUR == 'wach' else 1; print('LID', best.name)
    te = lambda q: next((x.image for x in q.node_tree.nodes if x.type == 'TEX_IMAGE' and x.image), None)
    for o in (ge, koe):
        for i, q in enumerate(o.data.materials):
            if 'SKIN' in q.name: o.data.materials[i] = porzellan((.62, .60, .58), te(q))
            elif 'EyeIris' in q.name: # wach glüht es dahinter
                t = q.node_tree; em = t.nodes.new('ShaderNodeEmission'); i_ = t.nodes.new('ShaderNodeTexImage'); i_.image = te(q); em.inputs['Strength'].default_value = 5; t.links.new(i_.outputs[0], em.inputs[0]); tr = t.nodes.new('ShaderNodeBsdfTransparent'); mi_ = t.nodes.new('ShaderNodeMixShader'); t.links.new(i_.outputs[1], mi_.inputs[0]); t.links.new(tr.outputs[0], mi_.inputs[1]); t.links.new(em.outputs[0], mi_.inputs[2]); t.links.new(mi_.outputs[0], next(x for x in t.nodes if x.type == 'OUTPUT_MATERIAL').inputs[0])
            elif 'Highlight' in q.name or 'EyeWhite' in q.name or 'EyeExtra' in q.name: pass
    hm = rauh(mat((.055, .030, .022), Roughness=.22, Coat_Weight=.7), 5, .35, .03); ha.data.materials.clear(); ha.data.materials.append(hm)
    # Nur Kopf und Hals vom Körper behalten, Hand kommt eigens
    import bmesh; bm = bmesh.new(); bm.from_mesh(koe.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if (koe.matrix_world @ v.co).z < 1.40 or abs((koe.matrix_world @ v.co).x) > .09], context='VERTS'); bmesh.ops.delete(bm, geom=[f for f in bm.faces if 'SKIN' not in koe.data.materials[f.material_index].name], context='FACES'); bm.to_mesh(koe.data); bm.free()
    top = [o for o in neu if o.parent is None]; e = leer_((0, 0, 0)); 
    for o in top: o.parent = e
    e.location = (0, 0, -1.62); K = 27; f1 = leer_((0, 0, 0), (0, 0, 0), K, [e]); f2 = leer_((0, 0, 0), (0, 0, 164), 1, [f1]); f3 = leer_((0, 0, 0), (0, -74, 0), 1, [f2]); f4 = leer_((-1.9, 6.0, 3.0), (-12, 0, 0), 1, [f3])
    # Decke: Flicken aus Feldern, Nähte, Wald auf der Hüfte
    def hoehe(x, y): return 4.6 * math.exp(-((x - 7.4) / 3.6) ** 2 - ((y - 9.5) / 3.2) ** 2) + 3.4 * math.exp(-((x - 13) / 4) ** 2 - ((y - 9) / 3.2) ** 2) + 1.7 * math.exp(-((x + 9) / 5) ** 2 - ((y - 14) / 4) ** 2) + .5 * NO.noise(Vector((x * .28, y * .28, 1))) + .16 * NO.noise(Vector((x * .9, y * .9, 4))) - .10 * max(0, 3 - y) * .3
    dm = bpy.data.materials.new('decke'); dm.use_nodes = True; t = dm.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .85; b.inputs['Sheen Weight'].default_value = .4; at = t.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'farbe'; t.links.new(at.outputs[0], b.inputs['Base Color']); no = t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 9; no.inputs['Detail'].default_value = 8; u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .5; u.inputs['Distance'].default_value = .08; ge_ = t.nodes.new('ShaderNodeNewGeometry'); t.links.new(ge_.outputs['Position'], no.inputs[0]); t.links.new(no.outputs[0], u.inputs['Height']); t.links.new(u.outputs[0], b.inputs['Normal'])
    NX, NY = 520, 330; V, C = [], []; FB = [(.040, .055, .030), (.060, .045, .022), (.022, .034, .040), (.050, .018, .020), (.030, .046, .026), (.070, .060, .040), (.020, .024, .034)]
    for j in range(NY + 1):
        for i in range(NX + 1):
            x, y = -20 + 44 * i / NX, -5 + 30 * j / NY; u_ = x / 2.1 + .25 * NO.noise(Vector((x * .2, y * .2, 8))); v_ = y / 1.7 + .25 * NO.noise(Vector((x * .2, y * .2, 3))); du = min(u_ % 1, 1 - u_ % 1); dv = min(v_ % 1, 1 - v_ % 1); d_ = min(du * 2.1, dv * 1.7); z = hoehe(x, y) + .22 * (1 - math.exp(-d_ * 6)); V.append((x, y, z)); f = FB[int(abs(math.sin(math.floor(u_) * 12.9 + math.floor(v_) * 78.2) * 43758.5)) % 7]; k = .25 + .75 * min(1, d_ * 9); C.append((f[0] * k, f[1] * k, f[2] * k, 1))
    o = netz(V, [(j * (NX + 1) + i, j * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i) for j in range(NY) for i in range(NX)], dm); ca = o.data.color_attributes.new('farbe', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.array(C, 'f').ravel())
    # Wald: Tannen, winzig neben dem Kopf
    tg = mat((.010, .018, .013), Roughness=.8)
    def tanne(x, y, h):
        V, F = [], []; z = hoehe(x, y) + .1
        for q in range(7):
            u_ = q / 7; w0 = h * (.27 * (1 - u_) + .03); k = len(V); N_ = 11
            for i in range(N_): a = i / N_ * 6.283 + q; rr = w0 * (1 if i % 2 else .62) * r.uniform(.8, 1.1); V.append((x + rr * math.cos(a), y + rr * math.sin(a), z + h * (u_ * .86 + .06) - h * .05 * (i % 2)))
            V.append((x, y, z + h * (u_ * .86 + .27))); F += [(k + i, k + (i + 1) % N_, k + N_) for i in range(N_)]
        netz(V, F, tg, False)
    for i in range(330):
        x, y = r.uniform(-19, 22), r.uniform(3, 22)
        if -7.5 < x < 4.6 and y < 10 or r.random() > .55 + .5 * NO.noise(Vector((x * .3, y * .3, 0))): continue
        tanne(x, y, r.uniform(.5, 1.15))
    for i in range(46): x = r.choice((-1, 1)) * r.uniform(5.5, 11); tanne(x + (1.5 if x > 0 else 0), r.uniform(1.6, 3.0), r.uniform(1.2, 2.4))
    hs = mat((.045, .036, .030), Roughness=.8); dg = mat((.030, .016, .014), Roughness=.7); fe = leucht((1, .52, .16), 9)
    def haus(x, y, b, w):
        z = hoehe(x, y) - .05; h = b * .8; T = [kasten(b, b * .8, h, hs, (0, 0, h / 2), 0, .01)]; V = [(-b * .6, -b * .5, h * .95), (b * .6, -b * .5, h * .95), (b * .6, b * .5, h * .95), (-b * .6, b * .5, h * .95), (-b * .6, 0, h * 1.9), (b * .6, 0, h * 1.9)]; T.append(netz(V, [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)], dg, False)); T.append(kasten(b * .14, b * .14, h * .6, hs, (b * .3, .05, h * 1.8), 0, .005))
        for u in (-.26, .22): T.append(kasten(b * .17, .02, b * .22, fe, (u * b, -b * .405, h * .52), 0, .002))
        zusammen(T, (x, y, z), (0, 0, w))
    for x, y, b, w in ((6.3, 7.4, .52, 8), (7.1, 7.0, .60, -10), (8.0, 7.3, .50, 14), (7.4, 8.0, .46, 0), (8.8, 7.9, .55, -16), (6.6, 8.3, .42, 20), (9.6, 7.5, .44, 6), (-8.6, 9.5, .5, 10), (-9.6, 10.2, .46, -8)): haus(x, y, b, w)
    kasten(.42, .42, 1.3, hs, (7.7, 8.1, hoehe(7.7, 8.1) + .6), 0, .01); bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=.42, depth=1.2, location=(7.7, 8.1, hoehe(7.7, 8.1) + 1.8), rotation=(0, 0, .785)); bpy.context.object.data.materials.append(dg); punkt((7.6, 6.4, hoehe(7.6, 6.6) + .6), 26, (1, .5, .16), .2)
    # Hand vor dem Gesicht, darunter glimmt der Zahn
    hp = porzellan((.62, .60, .58), None, .8); hand((3.0, 3.1, hoehe(3.0, 3.1) + .55), 4.4, (0, -84, -10), [.55, .62, .70, .85], False, hp, .06)
    z0 = hoehe(-.2, 2.9); bpy.ops.mesh.primitive_uv_sphere_add(radius=.34, location=(-.1, 3.0, z0 + .45)); o = bpy.context.object; o.scale = (.8, .7, 1.1); o.data.materials.append(leucht((1, .42, .10), 7)); punkt((-.1, 2.5, z0 + .55), 240, (1, .38, .08), .3); punkt((-.6, 1.9, z0 + .9), 120, (1, .42, .12), .3)
    # Der Held, daumengroß, mit Laterne
    hx_, hy_ = -3.2, 2.2; hz_ = hoehe(hx_, hy_) + .1; ma_ = mat((.012, .010, .016), Roughness=.7); V = []
    for q, (rr, h_) in enumerate(((.26, 0), (.20, .25), (.13, .5), (.11, .60), (.05, .66), (.085, .74), (.08, .84), (.0, .90))): V += [(hx_ + rr * math.cos(a), hy_ + rr * .7 * math.sin(a), hz_ + h_) for a in np.linspace(0, 6.283, 17)[:-1]]
    netz(V, [(j * 16 + i, j * 16 + (i + 1) % 16, (j + 1) * 16 + (i + 1) % 16, (j + 1) * 16 + i) for j in range(7) for i in range(16)], ma_); bpy.ops.mesh.primitive_uv_sphere_add(radius=.055, location=(hx_ + .24, hy_ - .05, hz_ + .42)); bpy.context.object.data.materials.append(leucht((1, .6, .2), 14)); punkt((hx_ + .28, hy_ - .25, hz_ + .45), 9, (1, .55, .2), .05); FL.append(((hx_ + .24, hy_ - .05, hz_ + .42), .05))
    flaeche((9, 16, 17), (-1, 6, 3), 5, 5200, (.56, .70, 1)); flaeche((-12, -4, 12), (-2, 5, 3), 5, 900, (.50, .62, 1)); flaeche((2, -6, 1.5), (0, 5, 3), 4, 90, (.8, .6, .6))
    cam((0, -11.5, 3.6), (0, 6, 3.5), None, 32)
elif n == 'fuchs2': # Der Falschspieler: echtes Fell, die Karten hält er dir hin
    from skimage import measure; r = random.Random(2); NAH = NUR != 'pfote'
    def sm(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
    def el(P, c, q): d = (P - np.array(c)) / np.array(q); l = np.sqrt((d ** 2).sum(-1)); return (l - 1) * min(q)
    def kap(P, a, b, ra, rb): a, b = np.array(a, float), np.array(b, float); ab = b - a; t_ = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); return np.sqrt(((P - a - t_[..., None] * ab) ** 2).sum(-1)) - (ra + (rb - ra) * t_)
    def flaeche_aus(f, lo, hi, st_): X = [np.arange(lo[i], hi[i], st_) for i in range(3)]; P = np.stack(np.meshgrid(*X, indexing='ij'), -1); V, F, _, _ = measure.marching_cubes(f(P), 0, spacing=(st_,) * 3); return V + np.array(lo), F
    def spie(P): Q = P.copy(); Q[..., 0] = np.abs(Q[..., 0]); return Q
    def kopf(P):
        Q = spie(P); d = el(Q, (0, .05, .0), (1.12, 1.15, .98)); d = sm(d, el(Q, (.72, -.05, -.42), (.66, .72, .56)), .35); d = sm(d, kap(Q, (0, -.75, -.30), (0, -2.15, -.52), .50, .235), .40); d = sm(d, kap(Q, (0, -.7, -.72), (0, -1.85, -.80), .30, .15), .10)
        d = sm(d, kap(Q, (.30, -.95, .28), (.78, -.62, .36), .16, .16), .22); d = np.maximum(d, -el(Q, (.50, -1.12, .10), (.25, .22, .15)))
        ohr = kap(Q, (.66, .10, .62), (1.02, .05, 2.05), .46, .05); ohr = np.maximum(ohr, -kap(Q, (.70, -.26, .75), (1.02, -.10, 1.85), .30, .03)); d = sm(d, ohr, .18); return sm(d, el(Q, (0, .55, -1.55), (1.25, 1.0, 1.25)), .5)
    K0 = Vector((0, .8, 6.9)); SC = 1.42
    if NAH:
        V, F = flaeche_aus(kopf, (-2.2, -2.6, -3.0), (2.2, 1.8, 2.4), .045)
        def fa(v):
            x, y, z = abs(v[0]), v[1], v[2]; ora, wei, sch = np.array((.30, .072, .012)), np.array((.52, .46, .38)), np.array((.012, .009, .009)); w = glatt_(-.38, -.62, z) * (1 if y < .6 else .4); w = max(w, glatt_(.55, .95, x) * glatt_(.12, -.25, z) * glatt_(.5, -.3, y)); k = glatt_(1.15, 1.65, z); c = ora * (1 - w) + wei * w; c = c * (.62 + .5 * glatt_(.9, -.2, z)); st__ = glatt_(.16, .02, abs(x - .36 - .25 * (-y - .9))) * glatt_(-.75, -1.1, y) * glatt_(.15, -.1, z) * .8; c = c * (1 - max(k, st__)) + sch * max(k, st__); return tuple(c)
        def la(v): x, y, z = abs(v[0]), v[1], v[2]; l = .20 + .26 * glatt_(.5, 1.1, x) * glatt_(.4, -.4, z) + .40 * glatt_(-.9, -1.6, z) * glatt_(-1.2, -.2, y); l *= 1 - .80 * glatt_(-.65, -1.3, y); l *= 1 - .45 * glatt_(.9, 1.4, z); nah = math.hypot(x - .50, (z - .10) * 1.4, max(0, -y - 1.2)); return 0 if (nah < .24 and y < -.7) or (y < -2.12 and z > -.66) else l * (.35 + .65 * glatt_(.24, .5, nah))
        glatt_ = lambda a, b, x: (lambda q: q * q * (3 - 2 * q))(min(1, max(0, (x - a) / (b - a))))
        fell(V, F, fa, la, 170000, lambda p: np.array((p[0] * .5, 1.0, -.25 - .5 * (p[1] > -.2) + (1.6 if p[2] > .95 else 0))), K0, SC)
        nm = mat((.008, .006, .007), Roughness=.18, Coat_Weight=.6); bpy.ops.mesh.primitive_uv_sphere_add(radius=.20, location=tuple(K0 + Vector((0, -2.32, -.44)) * SC), segments=48, ring_count=32); o = bpy.context.object; o.scale = (1.45, 1.1, 1.05); o.data.materials.append(rauh(nm, 14, .5, .01)); bpy.ops.object.shade_smooth()
        for s_ in (-1, 1):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.235 * SC, location=tuple(K0 + Vector((s_ * .50, -.90, .10)) * SC), segments=48, ring_count=32); bpy.context.object.data.materials.append(mat((.02, .008, .002), Roughness=.05)); bpy.ops.object.shade_smooth(); p = K0 + Vector((s_ * .50, -1.14, .10)) * SC; FL.append((tuple(p), .235 * SC))
            for i in range(9): a = -.5 + i * .12; A_ = K0 + Vector((s_ * .22, -1.75 + .03 * i, -.52 + .02 * (i % 3))) * SC; kurve([tuple(A_), tuple(A_ + Vector((s_ * .9, .05, .12 + a * .5))), tuple(A_ + Vector((s_ * (1.9 + .2 * (i % 3)), .5, -.05 + a * 1.4)))], .008, mat((.5, .45, .4), Roughness=.4))
        # Kleidung: Samtrock, Spitze am Hals, Weste
        sa = rauh(mat((.050, .003, .010), Roughness=.8, Sheen_Weight=.12), 50, .3, .01); go = rauh(mat((.62, .40, .13), Metallic=1, Roughness=.24), 9, .25, .01); sp__ = mat((.34, .31, .27), Roughness=.7, Subsurface_Weight=.2)
        V, F = [], []; 
        for j in range(101):
            z = -1 + 5.9 * j / 100
            for i in range(161): a = -1.75 + 3.5 * i / 160; rr = (4.6 - 2.6 * max(0, (z - 2.4) / 2.5) ** 1.6); V.append((rr * math.sin(a), 1.6 - rr * .52 * math.cos(a) + .14 * NO.noise(Vector((a * 4, z * .5, 2))) + .06 * NO.noise(Vector((a * 11, z * .8, 5))), z))
        netz(V, [(j * 161 + i, j * 161 + i + 1, (j + 1) * 161 + i + 1, (j + 1) * 161 + i) for j in range(100) for i in range(160)], sa)
        for s_ in (-1, 1): kurve([(s_ * x, y, z) for x, y, z in ((1.9, -.55, 5.1), (1.35, -1.0, 4.2), (.9, -1.15, 3.0), (.7, -1.15, 1.0))], .055, go); [kurve([(s_ * (1.75 + q * .02 + .30 * math.sin(a) * (1 - a / 9)), -.95, 4.1 - q * .62 + .30 * math.cos(a) * (1 - a / 9)) for a in np.linspace(0, 7.5, 24)], .024, go) for q in range(6)]
        for q in range(4): # Spitzenjabot
            V = []; 
            for j in range(9):
                for i in range(73): u = i / 72 * 2 - 1; v = j / 8; V.append((u * (1.15 - .14 * q) * (1 + .25 * v), -1.25 - .16 * (4 - q) - .22 * math.sin(u * 22 + q) * v - .2 * (1 - u * u), 4.95 - .42 * q - .62 * v - .10 * math.cos(u * 22 + q) * v + .25 * u * u))
            netz(V, [(j * 73 + i, j * 73 + i + 1, (j + 1) * 73 + i + 1, (j + 1) * 73 + i) for j in range(8) for i in range(72)], sp__)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.20, location=(0, -2.15, 4.85)); o = bpy.context.object; o.scale = (1, .5, 1.2); o.data.materials.append(mat((.10, .30, .02), Roughness=.05, Coat_Weight=1, Emission_Color=(.2, .8, .05, 1), Emission_Strength=.12)); bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_torus_add(major_radius=.24, minor_radius=.035, location=tuple(K0 + Vector((1.10, -.12, 1.02)) * SC), rotation=(1.4, .2, .3)); bpy.context.object.data.materials.append(go)
        rh = bildmat('dark_wooden_planks', .3, .5, (.8, .55, .45), 1.5)
        for z in (2.0, 5.3, 8.6): kasten(17, 1.9, .16, rh, (0, 4.0, z), 0, .03); kurve([(-8, 3.02, z), (8, 3.02, z)], .035, go)
        for nm, g_, x, z, w in (('brass_vase_01', 2.2, -5.2, 5.4, 0), ('wine_bottles_01', 2.4, -3.6, 5.4, 20), ('brass_goblets', 1.7, 3.3, 5.4, 0), ('brass_vase_04', 2.3, 5.0, 5.4, 0), ('treasure_chest', 2.9, -4.5, 2.1, 12), ('book_encyclopedia_set_01', 2.5, 4.4, 2.1, -8), ('chess_set', 2.2, -2.7, 8.7, 0), ('brass_vase_02', 1.7, 2.7, 8.7, 0), ('horse_statue_01', 2.2, 4.7, 8.7, -30), ('gothic_statue', 2.5, -5.0, 8.7, 20)): ding(nm, g_, (x, 3.7, z), (0, 0, w))
        for x, z, g_, w in ((-2.55, 5.95, 1.0, 14), (2.35, 5.95, .9, -20), (3.5, 2.7, 1.0, -24)): schaedel((x, 3.4, z), g_, (0, 0, w))
        for x, z in ((-4.45, 5.4), (4.15, 5.4), (-3.9, 8.7), (3.7, 8.7), (-5.9, 5.4), (5.8, 5.4)): kerze((x, 3.3, z), .75, .17, False, True, 26)
        # Sein Wagen: schwere Vorhänge, Glücksbringer an Fäden, zwei Lampen
        vo_ = rauh(mat((.030, .002, .006), Roughness=.85, Sheen_Weight=.06), 40, .3, .01)
        for s_ in (-1, 1):
            V = []
            for j in range(71):
                z = 12.5 - 14 * j / 70; raff = 1 - .42 * math.exp(-((z - 4.4) / 1.5) ** 2)
                for i in range(181): u = i / 180; V.append((s_ * (11.5 - 5.4 * u * raff - 1.2 * (1 - raff)), .4 - .42 * math.sin(u * 46 + .5 * math.sin(z * .6)) * (.5 + .5 * raff) - .2 * math.sin(u * 17), z))
            netz(V, [(j * 181 + i, j * 181 + i + 1, (j + 1) * 181 + i + 1, (j + 1) * 181 + i) for j in range(70) for i in range(180)], vo_)
            kurve([(s_ * (11.5 - 5.4 * u * .58 - .5), -.75 - .2 * math.sin(u * 3), 4.4 + .25 * math.sin(u * 3)) for u in np.linspace(0, 1.05, 14)], .10, go)
        netz([(-14, 5, -2), (14, 5, -2), (14, 5, 14), (-14, 5, 14)], [(0, 1, 2, 3)], bildmat('dark_wooden_planks', .16, .35, (1, .7, .6), 1.6), False)
        fa_ = mat((.10, .07, .04), Roughness=.6); zm = mat((.60, .53, .40), Roughness=.3, Subsurface_Weight=.2)
        for x, z in ((-4.9, 7.6), (-4.1, 8.6), (-3.3, 9.3), (3.4, 9.2), (4.2, 8.3), (5.0, 7.4), (-5.6, 8.9), (5.7, 9.0)):
            kurve([(x, 1.2, 13), (x, 1.2, z)], .014, fa_)
            for q in range(3): bpy.ops.mesh.primitive_uv_sphere_add(radius=.11, location=(x, 1.2, z + .35 * q), segments=20, ring_count=12); o = bpy.context.object; o.scale = (.8, .6, 1.3); o.data.materials.append(zm if (q + int(x * 3)) % 3 else go); bpy.ops.object.shade_smooth()
        for s_ in (-1, 1): ding('wooden_lantern_01', 2.0, (s_ * 6.4, .2, 7.2), (0, 0, 20 * s_)); kurve([(s_ * 6.4, .2, 13), (s_ * 6.4, .2, 9.1)], .03, fa_); punkt((s_ * 6.4, .1, 8.1), 60, (1, .50, .16), .1); punkt((s_ * 5.6, -1.4, 8.1), 130, (1, .50, .18), .3); FL.append(((s_ * 6.4, .1, 8.0), .10))
        flaeche((-6.5, -5, 11), (-.5, 0, 7), 1.6, 1150, (1, .62, .34)); flaeche((7, 3.4, 10), (0, .5, 7), 1.4, 1100, (.50, .66, 1)); flaeche((-6, 3.6, 9), (0, .8, 7), 1.2, 700, (1, .5, .25)); flaeche((0, -6, 1.2), (0, 0, 6), 2, 150, (1, .42, .16))
    else: # Pfoten einzeln: greifen von unten um die Karten
        s.render.film_transparent = True; glatt_ = lambda a, b, x: (lambda q: q * q * (3 - 2 * q))(min(1, max(0, (x - a) / (b - a))))
        def pf(P):
            d = kap(P, (0, .4, -2.2), (0, .15, -.6), .62, .55)
            for i, (x, l) in enumerate(((-.52, .85), (-.17, 1.05), (.19, 1.02), (.53, .80))): d = sm(d, kap(P, (x * .8, .1, -.5), (x * 1.15, -.32, -.1 + l * .5), .24, .21), .10); d = sm(d, kap(P, (x * 1.15, -.32, -.1 + l * .5), (x * 1.2, -.42, .05 + l), .21, .15), .05)
            return d
        V, F = flaeche_aus(pf, (-1.4, -1.2, -2.9), (1.4, 1.3, 1.6), .035); dz = lambda v: (lambda k: tuple(np.array((.018, .012, .011)) * k + np.array((.26, .062, .012)) * (1 - k)))(glatt_(-1.7, -.9, v[2])); fell(V, F, dz, lambda v: .24 - .15 * glatt_(-.5, .4, v[2]), 90000, lambda p: np.array((0, .1, -1.)), (0, 0, 5.4), 1.9, .003)
        kl = mat((.16, .13, .10), Roughness=.2, Coat_Weight=.5)
        for x, l in ((-.52, .85), (-.17, 1.05), (.19, 1.02), (.53, .80)): rohr([tuple(Vector((0, 0, 5.4)) + 1.9 * Vector(q)) for q in ((x * 1.2, -.44, .10 + l), (x * 1.22, -.60, .24 + l), (x * 1.22, -.66, .20 + l + .22))], .10, kl)
        go = rauh(mat((.62, .40, .13), Metallic=1, Roughness=.24), 9, .25, .01); bpy.ops.mesh.primitive_torus_add(major_radius=.50, minor_radius=.09, location=(-.38, -.70, 6.1), rotation=(math.radians(28), 0, 0)); bpy.context.object.data.materials.append(go)
        flaeche((-5, -5, 9), (0, 0, 5), 1.5, 700, (1, .62, .34)); flaeche((5, 2, 8), (0, 0, 5), 1.5, 700, (.50, .66, 1)); flaeche((0, -6, 1), (0, 0, 5), 2, 120, (1, .42, .16))
    cam((0, -15, 5.9), (0, 0, 5.5), None, 29)
elif n in ('schacht', 'schacht_tief'): # Blick senkrecht in den Brunnen, unten im Wasser liegt jemand
    r = random.Random(8); T_ = -17.
    if n == 'schacht':
        st_ = [bildmat('castle_wall_slates', .25 + .05 * i, .5, f, 1.4) for i, f in enumerate(((.30, .34, .36), (.22, .27, .28), (.34, .35, .33), (.17, .22, .20)))]; mo_ = rauh(mat((.020, .040, .012), Roughness=.95), 20, .8, .04)
        for j in range(25):
            z = 1.2 - j * .78; N_ = 22
            for i in range(N_):
                a0 = (i + .5 * (j % 2) + r.uniform(-.06, .06)) / N_ * 6.2832; ra = 5 + r.uniform(-.13, .16) + (.3 if r.random() < .04 else 0); br = 6.2832 * 5 / N_ * r.uniform(.90, .97); o = kasten(br, 1.1, .78 * r.uniform(.88, .96), r.choice(st_), ((ra + .5) * math.cos(a0), (ra + .5) * math.sin(a0), z), 0, .07); o.rotation_euler = (r.uniform(-.03, .03), r.uniform(-.03, .03), a0 + 1.5708 + r.uniform(-.03, .03))
        bpy.ops.mesh.primitive_cylinder_add(radius=5.75, depth=24, location=(0, 0, -9), vertices=64, end_fill_type='NOTHING'); bpy.context.object.data.materials.append(mat((.006, .007, .007), Roughness=1))
        # Ranken, Wurzeln, Blätter an der Wand
        bl = [mat(f, Roughness=.45) for f in ((.020, .050, .018), (.012, .034, .014), (.040, .052, .020))]; wu = rauh(mat((.035, .026, .018), Roughness=.9), 14, .7, .03); V = [[], [], []]; F = [[], [], []]
        for q in range(46):
            a = r.uniform(0, 6.2832); z = 1.5; P = []; d = r.uniform(.03, .10); l = r.uniform(4, 15)
            while z > 1.5 - l: P.append(((4.82 - .1 * r.random()) * math.cos(a), (4.82 - .1 * r.random()) * math.sin(a), z)); z -= .5; a += r.uniform(-.06, .06)
            kurve(P, d, wu)
            for p in P:
                for _ in range(9):
                    k = r.randrange(3); g_ = r.uniform(.07, .17); c_ = Vector(p) * 1 + Vector((r.uniform(-.35, .35), r.uniform(-.35, .35), r.uniform(-.3, .3))); c_.x *= .97; c_.y *= .97; u_, v_ = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized(), Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, .5))).normalized(); m0 = len(V[k]); V[k] += [tuple(c_ + g_ * w) for w in (-u_, v_ * .55 - u_ * .2, u_ * 1.2, -v_ * .55 - u_ * .2)]; F[k].append((m0, m0 + 1, m0 + 2, m0 + 3))
        for k in range(3): netz(V[k], F[k], bl[k], False)
        # Seil mit Eimer, Eisenringe als Leiter
        ei = rauh(mat((.09, .06, .045), Metallic=.8, Roughness=.6), 20, .6, .03)
        for j in range(12): z = -1 - j * 1.35; kurve([(4.9 * math.cos(a), 4.9 * math.sin(a) , z) if k in (0, 3) else (4.25 * math.cos(a), 4.25 * math.sin(a), z) for k, a in enumerate((1.36, 1.38, 1.76, 1.78))], .075, ei)
        for z in np.linspace(-15.4, 1.6, 90): bpy.ops.mesh.primitive_torus_add(major_radius=.055, minor_radius=.05, location=(-2.5 + .02 * math.sin(z * 2), 1.9, z), rotation=(.5, .3, 0), major_segments=10, minor_segments=6); bpy.context.object.data.materials.append(gemein if 'gemein' in globals() else globals().setdefault('gemein', mat((.16, .11, .06), Roughness=.9)))
        bpy.ops.mesh.primitive_cylinder_add(radius=4.95, depth=.02, location=(0, 0, T_), vertices=96); bpy.context.object.data.materials.append(mat((.004, .010, .014), Roughness=.04))
        flaeche((3.0, 4.0, 9), (-.6, -1.5, -10), 1.4, 15000, (.52, .70, 1)); punkt((0, 0, T_ + 1.0), 2600, (.10, .75, .66), 1.2); punkt((0, 0, T_ + 5), 900, (.12, .65, .70), 1.2); punkt((-1, -1, 3.2), 900, (1, .50, .20), .3)
        for o in bpy.data.objects:
            if o.type == 'LIGHT': o.visible_glossy = False
    else:
        s.render.film_transparent = True; HELD = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/held.glb'); vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=HELD); neu = [o for o in bpy.data.objects if o not in vor]
        haut = rauh(mat((.34, .44, .44), Roughness=.28, Subsurface_Weight=.25, Subsurface_Scale=.3), 6, .25, .02); go = rauh(mat((.80, .50, .14), Metallic=1, Roughness=.22), 14, .3, .01)
        import bmesh
        for o in neu:
            if o.type == 'MESH' and o.name.startswith('Hair'): o.data.materials.clear(); o.data.materials.append(mat((.010, .014, .016), Roughness=.3)); continue
            if o.type != 'MESH': continue
            if o.name.startswith('Body'):
                bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if (o.matrix_world @ v.co).z < 1.40 or abs((o.matrix_world @ v.co).x) > .13], context='VERTS'); bmesh.ops.delete(bm, geom=[f for f in bm.faces if 'SKIN' not in o.data.materials[f.material_index].name], context='FACES'); bm.to_mesh(o.data); bm.free()
            for i, q in enumerate(o.data.materials):
                te = next((x.image for x in q.node_tree.nodes if x.type == 'TEX_IMAGE' and x.image), None)
                if 'SKIN' in q.name:
                    m_ = haut.copy(); t = m_.node_tree; b = t.nodes['Principled BSDF']; i_ = t.nodes.new('ShaderNodeTexImage'); i_.image = te; mu = t.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; mu.inputs[7].default_value = (.36, .52, .54, 1); t.links.new(i_.outputs[0], mu.inputs[6]); t.links.new(mu.outputs[2], b.inputs['Base Color']); o.data.materials[i] = m_
        e = leer_((0, 0, -1.55), (0, 0, 0)); e.rotation_euler = (0, 0, math.pi); top = [o for o in bpy.data.objects if o not in vor and o.parent is None and o is not e]
        for o in top: o.parent = e
        f1 = leer_((0, -.2, T_ - 1.6), (-96, 0, 0), 21, [e])
        ha = mat((.010, .014, .016), Roughness=.35); haare = []
        for q in range(1500):
            a = r.gauss(1.57, .85); d0 = r.uniform(1.2, 1.9); P = []; n_ = r.randint(9, 17); x, y = d0 * math.cos(a) * .9, .9 + d0 * .6 * math.sin(a) ; w = a
            for j in range(n_): P.append((x, y, T_ - 2.6 + .16 * j + r.uniform(-.1, .1))); w += .45 * NO.noise(Vector((x * .5, y * .5, 3))) + r.uniform(-.08, .08); x += .42 * math.cos(w); y += .42 * math.sin(w)
            kurve(P, r.uniform(.006, .020), ha)
        for s_ in (-1, 1): # Münzen auf den Augen
            if NUR == 'augen': hand((s_ * 1.9, -1.6, T_ + 2.2), 5.2, (-44, 0, s_ * -20), [.55, .75, .7, .85], False, haut, .20, s_ < 0); continue
            bpy.ops.mesh.primitive_cylinder_add(radius=.52, depth=.10, location=(s_ * .80, 1.16, T_ + .52), rotation=(.06, s_ * .10, 0), vertices=64); bpy.context.object.data.materials.append(go); bpy.ops.mesh.primitive_torus_add(major_radius=.47, minor_radius=.05, location=(s_ * .80, 1.16, T_ + .58), rotation=(.06, s_ * .10, 0)); bpy.context.object.data.materials.append(go)
            for k in range(8): a = k * .785; bpy.ops.mesh.primitive_uv_sphere_add(radius=.05, location=(s_ * .80 + .32 * math.cos(a), 1.16 + .32 * math.sin(a), T_ + .58), segments=12, ring_count=8); bpy.context.object.data.materials.append(go)
            hand((s_ * 2.5, -2.2, T_ + .3), 4.2, (-52, 0, s_ * -16), [.35, .5, .42, .6], False, haut, .16, s_ < 0)
        flaeche((2, 3, T_ + 9), (0, 0, T_), 2.2, 420, (.52, .80, 1)); punkt((-2, -2, T_ + 3), 90, (.10, .8, .75), 1); punkt((2.2, -3, T_ + 2), 40, (1, .55, .2), .5)
    cam((0, -.01, 1.6), (0, 0, T_), None, 27)
elif n == 'ruehrer': # Alte Hand mit Löffel, von oben. Die Kelle liegt bei (0, -4.5), der Ärmel läuft oben aus dem Bild
    s.render.film_transparent = True; r = random.Random(3); hz = bildmat('wood_table_worn', .22, .45, (1.3, .95, .65), 1.8); w = math.radians(196); U = Vector((math.cos(w), math.sin(w), -.20)).normalized(); K_ = Vector((0, -4.5, -.1)); G = K_ - U * 6.0
    rohr([tuple(K_ - U * t_ + Vector((0, 0, .05 * math.sin(t_)))) for t_ in np.linspace(.7, 8.4, 14)], .20, hz); V = []
    for j in range(13):
        for i in range(48): a = i / 48 * 6.2832; q = j / 12; V.append((q * 1.35 * math.cos(a), q * .95 * math.sin(a), .55 * q * q - .35))
    o = netz(V, [(j * 48 + i, j * 48 + (i + 1) % 48, (j + 1) * 48 + (i + 1) % 48, (j + 1) * 48 + i) for j in range(12) for i in range(48)], hz); o.location = K_; o.rotation_euler = (0, 0, w); mo = o.modifiers.new('d', 'SOLIDIFY'); mo.thickness = .16
    ha = rauh(mat((.30, .25, .17), Roughness=.45, Subsurface_Weight=.15), 5, .9, .06); e = hand((0, 0, 0), 4.4, (0, 0, 0), [1.25, 1.35, 1.35, 1.3], False, ha, .04)
    f = leer_((0, 0, 0), (-90, 0, 196), 1, [e]) if e else None; ac = Vector((math.sin(w), -math.cos(w), 0)); f.location = G - Vector((-ac.x, -ac.y, 0)) * 0 + Vector((0, 0, .55)) + Vector((-math.sin(w), math.cos(w), 0)) * -2.4
    A_ = f.location + Vector((math.sin(w), -math.cos(w), 0)) * .9; ax = Vector((math.sin(w) * 1, -math.cos(w), .10)).normalized(); q1 = ax.cross(Vector((0, 0, 1))).normalized(); q2 = ax.cross(q1); sa = rauh(mat((.030, .022, .016), Roughness=.95, Sheen_Weight=.2), 30, .7, .03); V = []
    for j in range(121):
        t_ = j / 120 * 15; c_ = A_ + ax * t_
        for i in range(90): a = i / 90 * 6.2832; rr = .95 + .13 * t_ + .16 * math.sin(a * 7 + .5 * math.sin(t_)) * (.4 + .08 * t_) + .20 * NO.noise(Vector((math.cos(a) * 2, math.sin(a) * 2, t_ * .8))); p = c_ + q1 * rr * math.cos(a) + q2 * rr * .7 * math.sin(a) - (ax * (.9 * abs(NO.noise(Vector((a * 4, 2, 1)))) + .3 * r.random()) if j == 0 else Vector()); V.append(tuple(p))
    netz(V, [(j * 90 + i, j * 90 + (i + 1) % 90, (j + 1) * 90 + (i + 1) % 90, (j + 1) * 90 + i) for j in range(120) for i in range(90)], sa)
    flaeche((-7, 6.5, 6), (0, -1, 0), 2.4, 700, (.72, 1, .45)); flaeche((8, 5, 5), (3, 0, 0), 2, 900, (1, .55, .2)); flaeche((0, -9, 3), (0, -3, 0), 3, 260, (.4, .9, .25)); oben()
elif n == 'zutat': # Einzelne Zutaten von oben in einem Raster 5 × 3, sie treiben im Spiel für sich
    s.render.film_transparent = True; r = random.Random(4); P = [(-7.6 + 3.8 * (i % 5), 3.5 - 3.5 * (i // 5)) for i in range(15)]; km = rauh(mat((.42, .38, .24), Roughness=.35), 9, .5, .02)
    schaedel((*P[0], 0), 2.4, (-62, 0, 24), False, rauh(mat((.36, .33, .19), Roughness=.35), 7, .5, .03)); schaedel((*P[1], 0), 2.2, (-80, 20, -40), False, rauh(mat((.32, .30, .18), Roughness=.35), 7, .5, .03), False)
    knochen((P[2][0] - 1.2, P[2][1] - .4, 0), (P[2][0] + 1.2, P[2][1] + .4, .1), .17, km); knochen((P[3][0] - 1.0, P[3][1] + .5, 0), (P[3][0] + 1.0, P[3][1] - .5, .1), .15, km); hand((P[4][0], P[4][1] - .3, -.4), 1.7, (-80, 10, 12), [.25, .5, .7, .9], False, rauh(mat((.20, .24, .12), Roughness=.3), 40, .4, .01), .25)
    ding('yellow_onion', 1.9, (*P[5], -.8), (20, 0, 40)); ding('food_ginger_01', 2.6, (*P[6], -.4), (0, 0, 60)); ding('food_apple_01', 1.7, (*P[7], -.8), (30, 10, 0)); ding('food_pomegranate_01', 1.9, (*P[8], -.8), (40, 10, 0)); ding('street_rat', 3.0, (*P[9], -.5), (0, 0, 70))
    pi_ = mat((.30, .04, .015), Roughness=.25); ps = mat((.46, .40, .26), Roughness=.5)
    for k, g_ in ((10, 1.0), (11, .8)): # Pilze
        o = dreh([(.01, .55), (.5, .45), (.9, .15), (1, -.05), (.85, -.1), (.2, -.02), (.16, -.9), (.01, -.9)], pi_, (0, 0, 0)); o.rotation_euler = (.5 - (k == 11), .4, 0); o.scale = (g_,) * 3; o.location = (*P[k], 0)
        for _ in range(14): u, v = r.uniform(0, 6.28), r.uniform(.1, .78); q = Vector((v * math.cos(u), v * math.sin(u), .56 - .5 * v * v)); bpy.ops.mesh.primitive_uv_sphere_add(radius=g_ * r.uniform(.05, .11), location=o.location + o.rotation_euler.to_matrix() @ (q * g_), segments=12, ring_count=8); bpy.context.object.data.materials.append(ps)
    kr = [mat(f, Roughness=.45) for f in ((.07, .20, .025), (.12, .17, .03))]
    for k in (12, 13): # Kräuterzweige
        for q in range(3):
            w = q * 1.0 + k; D = Vector((math.cos(w), math.sin(w), 0)); N_ = Vector((-D.y, D.x, 0)); A_ = Vector((*P[k], .05 * q)) - D * 1.2; kurve([tuple(A_ + D * t_ + N_ * .15 * math.sin(t_ * 2)) for t_ in np.linspace(0, 2.4, 8)], .03, kr[0]); V, F = [], []
            for j in range(9):
                for z in (-1, 1): c_ = A_ + D * (.3 + .24 * j) + N_ * .15 * math.sin((.3 + .24 * j) * 2); L_ = (N_ * z * .8 + D * .6).normalized() * (.55 - .03 * j); B_ = L_.cross(Vector((0, 0, 1))) * .28; m0 = len(V); V += [tuple(c_), tuple(c_ + L_ * .5 + B_ + Vector((0, 0, .10))), tuple(c_ + L_), tuple(c_ + L_ * .5 - B_ + Vector((0, 0, .10)))]; F.append((m0, m0 + 1, m0 + 2, m0 + 3))
            netz(V, F, kr[k - 12], False)
    for q in range(5): a = q * 1.2566; ding('food_ginger_01', 1.0, (P[14][0] + .5 * math.cos(a), P[14][1] + .5 * math.sin(a), -.2), (0, 0, a * 57), False, mat((.50, .42, .30), Roughness=.4))
    flaeche((-7, 6.5, 8), (-1, -1, 0), 3, 1300, (.80, 1, .55)); flaeche((8, 5, 6), (3, 0, 0), 3, 800, (1, .6, .25)); flaeche((0, -9, 5), (0, -3, 0), 3, 420, (.5, .9, .3)); oben()
elif n == 'dunkler': # Was hinter der letzten Kerze sitzt: Schädel mit Geweih, nur vom Kerzenlicht getroffen
    s.render.film_transparent = True; r = random.Random(7); kn = rauh(mat((.30, .24, .17), Roughness=.5, Subsurface_Weight=.05), .9, .8, .25); ding('bull_head', 13.5, (0, 13, -7.4), (0, 0, 0), False, rauh(mat((.115, .080, .060), Roughness=.38), 1.6, .5, .12))
    ho = rauh(mat((.060, .042, .030), Roughness=.6), 2.0, .8, .14)
    def ast(p, d, l, w, t_, s_):
        P = [Vector(p)]; 
        for i in range(9): d = (d + Vector((s_ * .10 * math.sin(i * .8 + t_), .02, .07 * math.cos(i * .7 + t_)))).normalized(); P.append(P[-1] + d * l / 9)
        rohr([tuple(q) for q in P], w, ho)
        if t_ < 3:
            for i in (3, 6): ast(tuple(P[i]), (d + Vector((s_ * r.uniform(-.8, .5), r.uniform(-.5, 0), r.uniform(.3, 1.1)))).normalized(), l * .50, w * .58, t_ + 1, s_)
    sa = rauh(mat((.014, .011, .016), Roughness=.9, Sheen_Weight=.15), 3, .6, .2); V = [] # Kapuze und Schultern
    for j in range(101):
        z = -9 + 24 * j / 100
        for i in range(161): a = -2.2 + 4.4 * i / 160; rr = 14 - 8.0 * max(0, (z + 5) / 20) ** .7; V.append((rr * math.sin(a), 19 - rr * .42 * math.cos(a) * (0 if abs(a) < .75 and z > -4 else 1) + .8 * NO.noise(Vector((a * 5, z * .16, 2))), z))
    netz(V, [(j * 161 + i, j * 161 + i + 1, (j + 1) * 161 + i + 1, (j + 1) * 161 + i) for j in range(100) for i in range(160)], sa)
    hk = rauh(mat((.050, .036, .030), Roughness=.42), 2.2, 1.0, .16)
    for s_ in (-1, 1): hand((s_ * 9.6, 5.0, .6), 6.4, (52, s_ * -50, s_ * -24), [.55, .65, .7, .8], False, hk, .22, s_ < 0)
    punkt((.12, -1.0, 9.6), 6500, (1, .50, .18), .5); flaeche((-14, 20, 26), (0, 13, 14), 5, 2600, (.42, .32, .85)); flaeche((15, 20, 24), (0, 13, 14), 5, 1800, (.55, .34, .8))
    cam((0, -34, 14.0), (0, 0, 3.75), W)
elif n == 'rabe': # Der höfliche Galgenvogel, freigestellt: Seitenansicht mit Zylinder und Halsbinde
    from skimage import measure; s.render.film_transparent = True; r = random.Random(6); gl_ = lambda a, b, x: (lambda q: q * q * (3 - 2 * q))(min(1, max(0, (x - a) / (b - a))))
    def sm(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
    def el(P, c, q): d = (P - np.array(c)) / np.array(q); return (np.sqrt((d ** 2).sum(-1)) - 1) * min(q)
    def kap(P, a, b, ra, rb): a, b = np.array(a, float), np.array(b, float); ab = b - a; t_ = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); return np.sqrt(((P - a - t_[..., None] * ab) ** 2).sum(-1)) - (ra + (rb - ra) * t_)
    def rumpf(P): d = sm(el(P, (0, 0, 6.6), (1.15, .92, 1.0)), kap(P, (.35, 0, 5.6), (1.5, 0, 2.6), 1.05, 1.75), .7); d = sm(d, kap(P, (1.6, 0, 2.6), (3.6, 0, -1.2), 1.7, 1.0), .8); d = sm(d, el(P, (-.55, 0, 5.4), (.6, .5, .8)), .5); return np.minimum(d, kap(P, (3.2, 0, -.6), (5.0, 0, -4.4), .75, .5))
    def netz_aus(f, lo, hi, st_): X = [np.arange(lo[i], hi[i], st_) for i in range(3)]; P = np.stack(np.meshgrid(*X, indexing='ij'), -1); V, F, _, _ = measure.marching_cubes(f(P), 0, spacing=(st_,) * 3); return V + np.array(lo), F
    V, F = netz_aus(rumpf, (-2, -2.6, -5), (6.4, 2.6, 8.2), .09)
    fell(V, F, lambda v: tuple(np.array((.0075, .0085, .016)) * (1 + .9 * abs(math.sin(v[2] * 3.1 + v[0] * 2)))), lambda v: .20 + .34 * gl_(5.0, 4.2, v[2]) + .12 * gl_(6.2, 5.6, v[2]), 60000, lambda p: np.array((.55 if p[2] < 6 else 1.0, 0, -1.0 if p[2] < 6 else -.3)), (0, 0, 0), 1, .020)
    # Schwungfedern: Kiel und Fahne, dachziegelartig
    fm = bpy.data.materials.new('feder'); fm.use_nodes = True; b = fm.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.008, .009, .017, 1); b.inputs['Roughness'].default_value = .30; b.inputs['Sheen Weight'].default_value = .3; b.inputs['Coat Weight'].default_value = .35; b.inputs['Coat Roughness'].default_value = .25; b.inputs['Coat Tint'].default_value = (.35, .5, 1, 1)
    def feder(A_, D, L_, B_, aus): # A_ Wurzel, D Richtung, aus: nach außen gewandte Seite
        D = Vector(D).normalized(); N_ = Vector(aus).normalized(); Q_ = D.cross(N_).normalized(); V, F = [], []; M_ = 26
        for j in range(M_ + 1):
            t_ = j / M_; br = B_ * min(1, t_ * 7) * (1 - max(0, (t_ - .72) / .28) ** 2.2) ** .5; c_ = Vector(A_) + D * L_ * t_ - N_ * .10 * L_ * t_ * t_
            for i in range(7): u = i / 3 - 1; kerb = .16 * B_ * math.sin(j * 5.1 + i) * (abs(u) == 1); V.append(tuple(c_ + Q_ * (u * br * (.62 if u < 0 else 1) + kerb) + D * abs(u) * -.22 * B_ + N_ * (.10 * B_ * (1 - u * u)) + N_ * .012 * math.sin(j * 2.4 + abs(i - 3) * 1.2)))
        F = [(j * 7 + i, j * 7 + i + 1, (j + 1) * 7 + i + 1, (j + 1) * 7 + i) for j in range(M_) for i in range(6)]; netz(V, F, fm)
    for reihe, (n_, L_, B_, h0) in enumerate(((13, 4.6, .34, 0), (12, 3.0, .32, .25), (12, 1.9, .30, .45), (11, 1.2, .26, .6))):
        for i in range(n_): u = i / (n_ - 1); feder((.9 + 1.7 * u + .1 * reihe, -1.95 - .10 * reihe - .22 * math.sin(u * 3), 4.4 - 2.9 * u + h0 * .8), (.62 + .10 * u, .06, -1.0 + .15 * u), L_ * r.uniform(.92, 1.06) * (1 - .15 * u), B_, (-.10, -1, .15))
    for i in range(9): feder((3.6 + .06 * i, -.55 + .12 * i, -1.2), (.45 + .02 * i, .02 * (i - 4), -1.0), 4.6, .36, (-.5, -.8, .1))
    # Schnabel mit Glanz und Borsten
    sch = rauh(mat((.012, .012, .015), Roughness=.24, Coat_Weight=.5), 5, .5, .03); fo = lambda oben: (lambda P: kap(P * np.array((1, 1.5, 1)), (-.75, 0, 6.72 if oben else 6.42), (-2.1, 0, 6.52 if oben else 6.26), .40 if oben else .25, .27 if oben else .13))
    def ob(P): d = sm(fo(True)(P), kap(P * np.array((1, 1.5, 1)), (-2.1, 0, 6.50), (-2.95, 0, 6.02), .26, .035), .15); return np.maximum(d, -(P[..., 2] - (6.42 - .10 * np.clip(-P[..., 0] - 1.6, 0, 9) ** 1.5 * 1.2)))
    for f_ in (ob, lambda P: np.maximum(sm(fo(False)(P), kap(P * np.array((1, 1.5, 1)), (-2.0, 0, 6.24), (-2.6, 0, 6.10), .13, .02), .1), P[..., 2] - 6.38)): V, F = netz_aus(f_, (-3.4, -.8, 5.4), (-.2, .8, 7.6), .035); netz([tuple(v) for v in V], [tuple(int(i) for i in f) for f in F], sch)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.27, location=(-.42, -.80, 6.92), segments=48, ring_count=32); bpy.context.object.data.materials.append(mat((.02, .008, .002), Roughness=.05)); bpy.ops.object.shade_smooth(); FL.append(((-.42, -1.04, 6.92), .27))
    N_ = os.environ.get('NUR', '')
    if N_ != 'braut':
        # Zylinder, Halsbinde mit Nadel, Strick in den Krallen
        hu_ = rauh(mat((.016, .013, .018), Roughness=.55, Sheen_Weight=.25), 40, .25, .01); go = rauh(mat((.62, .40, .13), Metallic=1, Roughness=.24), 9, .25, .01); T = [dreh([(.01, 1.75), (.86, 1.75), (.93, 1.70), (.90, 1.2), (.80, .5), (.78, .06), (1.36, .02), (1.42, .10), (1.36, -.04), (.70, -.04)], hu_, (0, 0, 0)), dreh([(.795, .44), (.83, .42), (.82, .12), (.79, .10)], rauh(mat((.20, .012, .016), Roughness=.6), 30, .3, .01), (0, 0, 0))]; zusammen(T, (.25, 0, 7.42), (0, 17, 0), .95)
        V = []
        for j in range(9):
            for i in range(61): a = i / 60 * 6.2832; q = j / 8; V.append((.35 + (1.34 + .30 * q + .07 * math.sin(a * 13) * q) * math.cos(a), (1.26 + .30 * q + .07 * math.sin(a * 13) * q) * math.sin(a), 5.42 - .62 * q + .40 * math.cos(a)))
        netz(V, [(j * 61 + i, j * 61 + i + 1, (j + 1) * 61 + i + 1, (j + 1) * 61 + i) for j in range(8) for i in range(60)], mat((.40, .37, .32), Roughness=.7, Subsurface_Weight=.2)); bpy.ops.mesh.primitive_uv_sphere_add(radius=.19, location=(-.85, -1.05, 4.95)); bpy.context.object.data.materials.append(mat((.35, .01, .02), Roughness=.05, Coat_Weight=1))
    else: # NUR=braut: Schleier aus Tüll mit Spitze, Kranz aus weißen Rosen
        tl = mat((.80, .82, .88), Roughness=.6, Alpha=.30, Sheen_Weight=.6); sp_ = mat((.85, .86, .90), Roughness=.6, Alpha=.75); V = []
        for j in range(91):
            q = j / 90
            for i in range(121): a = -1.9 + 3.8 * i / 120; b = min(1, q * 3); rr = 1.32 * math.sin(b * 1.57) + 1.9 * max(0, q - .33) ** 1.1; fa_ = 1 + .10 * math.sin(a * 11 + q * 3) * max(0, q - .2) * 1.6; V.append((.12 + rr * math.cos(a) * fa_ + 2.6 * max(0, q - .30) ** 1.25, rr * math.sin(a) * fa_ * .95, 7.72 + .55 * math.cos(b * 1.57) - .55 - 7.0 * max(0, q - .26) ** 1.12 + .10 * math.sin(a * 11 + 1) * q))
        netz(V, [(j * 121 + i, j * 121 + i + 1, (j + 1) * 121 + i + 1, (j + 1) * 121 + i) for j in range(86) for i in range(120)], tl); netz(V, [(j * 121 + i, j * 121 + i + 1, (j + 1) * 121 + i + 1, (j + 1) * 121 + i) for j in range(83, 90) for i in range(120) if j < 86 or (i // 2 + j) % 3], sp_); [kurve([V[j * 121 + i] for j in range(20, 90, 2)], .018, sp_) for i in (0, 120)]
        ro = mat((.72, .68, .64), Roughness=.55, Subsurface_Weight=.2); gr_ = rauh(mat((.02, .05, .02), Roughness=.5), 9, .5, .02)
        for i in range(15):
            a = -2.5 + 5.0 * i / 14; c_ = Vector((.10 + 1.02 * math.cos(a), 1.0 * math.sin(a), 7.62 - .25 * math.cos(a))); gg = r.uniform(.17, .27)
            for k in range(11): w = k * 2.4; t_ = (k + 1) / 11; bpy.ops.mesh.primitive_uv_sphere_add(radius=gg * (.42 + .35 * t_), segments=20, ring_count=12, location=c_ + Vector((math.cos(a) * .5, math.sin(a) * .5, .5)).normalized() * gg * (.8 - .7 * t_) + Vector((math.cos(w), math.sin(w), .4 * math.sin(w * 1.7))) * gg * .62 * t_); o = bpy.context.object; o.scale = (1, 1, .55); o.rotation_euler = (math.sin(w) * .9, math.cos(w) * .9, w); o.data.materials.append(ro); bpy.ops.object.shade_smooth()
            for k in range(2): kurve([c_, c_ + Vector((r.uniform(-.2, .2), r.uniform(-.25, .1), -.22)), c_ + Vector((r.uniform(-.4, .4), r.uniform(-.4, .1), r.uniform(-.5, -.3)))], .05, gr_)
        for i in range(9): bpy.ops.mesh.primitive_uv_sphere_add(radius=.10, location=(-1.05 + .03 * i, -.75 - .02 * i + .10 * i, 5.0 - .10 * math.sin(i / 8 * 3.14)))
    flaeche((-7, -6, 11), (0, 0, 5), 2.0, 1500, (.60, .74, 1)); flaeche((7, 4, 10), (1, 0, 4), 1.6, 2400, (.55, .70, 1)); flaeche((-6, -4, -2), (0, 0, 3), 2, 700, (1, .52, .20)); flaeche((-3, 5, 8), (0, 0, 7), 1.4, 900, (.6, .75, 1)); cam((0, -27, 5.0), (0, 0, 5.0), None, 52)
elif n == 'reiter': # Der Ritter ohne Kopf auf der Brücke, beide Fäuste am Schwert. Aus dem Halsberge schlägt blaues Feuer, das malt das Spiel
    s.render.film_transparent = True; r = random.Random(9); st = rauh(mat((.23, .24, .26), Metallic=1, Roughness=.30), 5, .55, .03); ds = rauh(mat((.075, .078, .088), Metallic=1, Roughness=.36), 5, .6, .03); go = rauh(mat((.55, .36, .13), Metallic=1, Roughness=.28), 9, .3, .01); le = rauh(mat((.030, .018, .012), Roughness=.6), 20, .5, .02); X0 = 4.2
    def schale(P, m, sx=1, sy=.72, pos=(0, 0, 0), rot=(0, 0, 0), sc=1): o = dreh(P, m, (0, 0, 0)); o.scale = (sx, sy, 1); return zusammen([o], pos, rot, sc)
    schale([(.55, 9.35), (.78, 9.5), (.95, 9.3), (1.0, 8.95), (1.75, 8.65), (2.15, 8.0), (2.18, 7.3), (1.80, 6.4), (1.36, 5.6), (1.42, 5.35)], st, 1, .74, (X0, 0, 0)); schale([(.86, 9.42), (.93, 9.55), (1.0, 9.42), (.95, 9.3)], go, 1, .74, (X0, 0, 0))
    for i in range(4): z = 5.45 - i * .40; q = 1.42 + .17 * i; schale([(q - .06, z + .16), (q, z + .13), (q + .16, z - .34), (q + .20, z - .40), (q + .15, z - .42), (q + .06, z - .1)], st if i % 2 else ds, 1, .76, (X0, 0, 0))
    for s_ in (-1, 1): schale([(.80, 0), (.84, -.1), (1.0, -1.3), (.7, -1.9), (.62, -1.86)], st, 1, .55, (X0 + s_ * 1.05, -.75, 3.95), (-10, s_ * -9, 0))
    kurve([(X0, -1.72 + .02 * z, z) for z in (8.6, 7.6, 6.6, 5.6)], .05, go); [kurve([(X0 + s_ * (.35 + .26 * math.cos(a) * (1 - a / 9)), -1.58 + .10 * abs(z - 7.2) * .3, z + .26 * math.sin(a) * (1 - a / 9)) for a in np.linspace(0, 7.4, 22)], .025, go) for s_ in (-1, 1) for z in (8.1, 7.4, 6.7)]
    for s_ in (-1, 1): # Schultern: eine große Platte mit Kante, darunter schmale Geschiebe
        for i in range(4): bpy.ops.mesh.primitive_uv_sphere_add(radius=1.34 - .20 * i, location=(X0 + s_ * (2.05 + .30 * i), -.05, 8.25 - .46 * i), segments=64, ring_count=32); o = bpy.context.object; o.scale = (.86, .92, .74); o.rotation_euler = (0, s_ * .5, 0); o.data.materials.append(st if i % 2 == 0 else ds); bpy.ops.object.shade_smooth()
        kurve([(X0 + s_ * (1.55 + .1 * i), -.95 + .42 * (i / 9 - .4) ** 2 * 3, 9.10 + .34 * math.sin(i / 9 * 3.1)) for i in range(10)], .09, st)
    def arm(P, w0, w1):
        rohr([tuple(p) for p in P], w0, ds); A_, B_ = Vector(P[-2]), Vector(P[-1]); D = (B_ - A_).normalized()
        o = dreh([(.70, 0), (.66, .10), (.46, .9), (.52, 1.7), (.58, 1.8)], st, (0, 0, 0)); o.rotation_euler = (-D).to_track_quat('Z', 'Y').to_euler(); o.location = B_ - D * .1 ; bpy.ops.mesh.primitive_uv_sphere_add(radius=.56, location=tuple(P[1])); o = bpy.context.object; o.scale = (1, 1.1, .9); o.data.materials.append(st); bpy.ops.object.shade_smooth()
    def faust(z, sei): # Panzerhandschuh um das Heft: vier Finger aus Ringen, Handrücken, Stulpe
        cx, cy = X0, -3.0; T = []
        for f_ in range(4):
            zz = z + .40 - .27 * f_
            for g_ in range(3): a0 = (-2.9 + g_ * .95) if sei < 0 else (-.25 - g_ * .95); T.append(kurve([(cx + .42 * math.cos(a), cy + .42 * math.sin(a), zz) for a in np.linspace(a0, a0 + (.86 if sei < 0 else -.86), 7)], .155 - .012 * g_, st if g_ % 2 else ds))
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.17, location=(cx + sei * .46, cy - .06, zz)); o = bpy.context.object; o.data.materials.append(go); bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.60, location=(cx + sei * .86, cy + .12, z)); o = bpy.context.object; o.scale = (1.0, .55, .95); o.data.materials.append(st); bpy.ops.object.shade_smooth()
    faust(5.70, -1); faust(4.58, 1); arm([(X0 - 2.55, 0, 7.6), (X0 - 2.85, -1.0, 5.75), (X0 - .95, -2.9, 5.66)], .60, .5); arm([(X0 + 2.55, 0, 7.6), (X0 + 2.85, -1.0, 5.45), (X0 + .95, -2.9, 4.56)], .60, .5)
    # Schwert steht vor ihm, die Spitze auf dem Stein
    T = []; V = [(-.36, 0, 4.0), (0, -.09, 4.0), (.36, 0, 4.0), (0, .09, 4.0), (-.24, 0, -2.4), (0, -.07, -2.4), (.24, 0, -2.4), (0, .07, -2.4), (0, 0, -3.1)]; T.append(netz(V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8), (0, 3, 2, 1)], rauh(mat((.40, .42, .46), Metallic=1, Roughness=.20), 3, .35, .015), False)); T.append(kurve([(-1.7, 0, 3.75), (-1.0, 0, 4.12), (0, 0, 4.2), (1.0, 0, 4.12), (1.7, 0, 3.75)], .13, go)); T.append(kurve([(0, 0, 4.2), (0, 0, 6.2)], .16, le)); o = dreh([(.01, .3), (.26, .2), (.34, 0), (.26, -.2), (.01, -.3)], go, (0, 0, 6.35)); T.append(o); zusammen(T, (X0, -3.0, -.12), (0, 0, 0), 1.12)
    # Zerfetzter Umhang und Waffenrock
    ti = rauh(mat((.012, .020, .055), Roughness=.85, Sheen_Weight=.2), 26, .5, .02); 
    def saum(w): return .74 + .20 * NO.noise(Vector((w * 1.3, 3, 1))) + .16 * NO.noise(Vector((w * 5, 9, 1))) + .07 * NO.noise(Vector((w * 17, 4, 1))) # unterer Rand zerrissen
    V = []
    for j in range(121):
        for i in range(361): a = -1.9 + 3.8 * i / 360; t_ = j / 120; z = 9.0 - 11.5 * t_ * saum(a * 2); q = (9 - z) / 11; rr = 2.1 + 1.7 * q ** .8 + .26 * math.sin(a * 13 + z * .3) * q ** .5; V.append((X0 + rr * math.sin(a) * 1.1 + .7 * q ** 2, .9 + rr * .5 * math.cos(a) + .3 * NO.noise(Vector((a * 3, z * .4, 0))), z))
    netz(V, [(j * 361 + i, j * 361 + i + 1, (j + 1) * 361 + i + 1, (j + 1) * 361 + i) for j in range(120) for i in range(360) if NO.noise(Vector((i * .05, j * .11, 7))) < .52 - .25 * (j / 120) ** 3], ti)
    V = []
    for j in range(61):
        for i in range(121): u = i / 60 - 1; q = j / 60 * saum(u * 3 + 9); V.append((X0 + u * (.85 + .40 * q), -1.42 - .30 * q + .10 * math.sin(u * 9 + q * 2) * q, 4.1 - 5.4 * q))
    netz(V, [(j * 121 + i, j * 121 + i + 1, (j + 1) * 121 + i + 1, (j + 1) * 121 + i) for j in range(60) for i in range(120)], ti)
    # Brücke: Pflaster, Brüstung mit Laternen, Torbogen dahinter
    pf = bildmat('cobblestone_floor_08', .22, .7, (.55, .62, .75), 1.6); gitter(60, 60, 120, 120, lambda x, y: .06 * NO.noise(Vector((x, y, 0))), pf, -2.6); q_ = bildmat('castle_wall_slates', .22, .6, (.6, .68, .82), 1.8)
    for s_ in (-1, 1):
        for i in range(9): kasten(1.4, 3.6, 2.4, q_, (s_ * 9.5, -4 + 3.7 * i, -1.4), 0, .08); kasten(1.8, 3.7, .35, q_, (s_ * 9.5, -4 + 3.7 * i, -.05), 0, .08)
        for y in (3.4, 14.5): kasten(1.5, 1.5, 5.4, q_, (s_ * 9.5, y, .1), 0, .08); ding('Lantern_01', 1.9, (s_ * 9.5, y, 2.85)); punkt((s_ * 9.0, y - .9, 3.9), 260, (1, .50, .16), .25); FL.append(((s_ * 9.5, y, 3.7), .16))
    for s_ in (-1, 1): kasten(5.5, 4, 24, q_, (s_ * 9.4, 30, 8), 0, .12)
    for i in range(13): a = math.pi * i / 12; o = kasten(3.2, 4, 2.4, q_, (7.6 * math.cos(a), 30, 12 + 7.6 * math.sin(a)), 0, .1); o.rotation_euler = (0, -a + 1.5708, 0)
    flaeche((X0 - 7, -8, 13), (X0, 0, 6), 1.8, 1500, (.55, .70, 1)); flaeche((X0 + 5, 7, 12), (X0, 0, 7), 1.6, 3600, (.40, .60, 1)); flaeche((X0 - 6, 6, 9), (X0, 0, 7), 1.6, 1700, (.45, .64, 1)); punkt((X0, -.2, 10.4), 420, (.20, .48, 1), .4); flaeche((-9, -5, 5), (X0, 0, 5), 1.6, 460, (1, .55, .22)); flaeche((0, 40, 14), (0, 24, 4), 6, 5200, (.35, .50, .85))
    flaeche((X0 - 3.5, -9, 1), (X0, -3, 2), 1.2, 420, (.5, .72, 1)); flaeche((X0 + 4, -10, 7), (X0, -1, 6), 1.5, 420, (.5, .66, 1))
    cam((0, -19, 4.6), (0, 0, 5.6), None, 31)
elif n == 'kutscher': # Der Totenkarren kommt durch den Nebel, der Kutscher lüpft den Hut über nichts. NUR=hut: Arm mit Hut allein
    r = random.Random(5); X0 = -4.6; N_ = os.environ.get('NUR', ''); hz = bildmat('dark_wooden_planks', .30, .7, (.42, .36, .28), 1.8); ei = rauh(mat((.05, .048, .046), Metallic=.9, Roughness=.5), 14, .6, .03); tu = rauh(mat((.014, .013, .017), Roughness=.8, Sheen_Weight=.12), 22, .5, .02); le = rauh(mat((.030, .018, .012), Roughness=.5), 20, .5, .02); fi = rauh(mat((.014, .013, .016), Roughness=.6, Sheen_Weight=.3), 40, .3, .01); go = rauh(mat((.60, .40, .14), Metallic=1, Roughness=.3), 9, .3, .01)
    def lampe(): flaeche((X0 - 5, -7, 13), (X0, 0, 7), 1.8, 1500, (.62, .74, 1)); flaeche((X0 + 7, 7, 13), (X0, 0, 7), 2, 3800, (.62, .80, .70)); flaeche((X0 - 7, 7, 10), (X0, 0, 7), 2, 2600, (.55, .75, .72)); punkt((X0 + 3.5, -1.4, 5.0), 340, (1, .50, .16), .3); punkt((X0 - 3.5, -1.4, 5.0), 260, (1, .50, .16), .3); flaeche((6, -6, 2), (X0, 0, 5), 2, 420, (1, .55, .25))
    SCH = (X0 + 1.1, -.2, 8.35); ELL = (X0 + 4.6, -1.0, 7.5); HAN = (X0 + 2.75, -1.4, 10.45)
    if N_ == 'hut':
        s.render.film_transparent = True; aermel([SCH, ELL, HAN], [.95, .82, .70, .60, .66], tu, 3); huelle([(.42, HAN[0], HAN[1], HAN[2] - .25), (.38, HAN[0] - .03, HAN[1], HAN[2] + .12)], mat((.42, .39, .33), Roughness=.8), 12, .08, 1, 5); hand((HAN[0] - .05, HAN[1], HAN[2] + .1), 1.5, (0, -14, 150), .55, False, le, .10, True)
        hu = [dreh([(.01, 2.3), (1.0, 2.3), (1.08, 2.24), (1.02, 1.5), (.93, .6), (.92, .06), (1.62, .10), (1.72, .24), (1.64, .0), (.84, -.06), (.84, 1.9), (.01, 1.9)], fi, (0, 0, 0)), dreh([(.945, .56), (.985, .54), (.975, .12), (.93, .10)], rauh(mat((.05, .09, .035), Roughness=.6), 30, .3, .01), (0, 0, 0))]; zusammen(hu, (X0 + 1.2, -1.1, 11.35), (10, -20, 0), .92)
    else:
        s.render.film_transparent = True # Mantel mit Schulterkragen, hoher leerer Kragen
        huelle([(2.9, X0, .3, 2.6), (2.5, X0, .2, 4.0), (1.75, X0, .1, 5.6), (1.55, X0, .1, 6.6), (1.85, X0, 0, 7.8), (1.75, X0, 0, 8.6), (1.0, X0, 0, 9.15), (.72, X0, 0, 9.3)], tu, 13, .05, .72, 1); [huelle([(b_, X0, -.05, 7.9 - 1.5 * k_), (b_ - .05, X0, -.05, 8.0 - 1.4 * k_), (1.98, X0, 0, 8.35), (1.25, X0, 0, 8.95), (.80, X0, 0, 9.25)], tu, 9 + 2 * k_, .035, .80, 2 + k_) for k_, b_ in ((0, 2.35), (1, 2.45))]
        V = []; [V.append((X0 + (.80 + .50 * j / 12) * math.sin(a), -.10 - (.72 + .40 * j / 12) * math.cos(a) , 9.0 + (1.55 - .55 * math.exp(-(a / .8) ** 2)) * j / 12)) for j in range(13) for a in np.linspace(.28, 6.0, 61)]; netz(V, [(j * 61 + i, j * 61 + i + 1, (j + 1) * 61 + i + 1, (j + 1) * 61 + i) for j in range(12) for i in range(60)], tu); bpy.context.view_layer.update()
        huelle([(.62, X0, -.1, 9.0), (.60, X0, -.1, 9.5)], mat((.40, .37, .31), Roughness=.8), 9, .10, .9, 7)
        for i in range(5): bpy.ops.mesh.primitive_uv_sphere_add(radius=.13, location=(X0 + .1, -1.20 - .02 * i, 6.35 - .62 * i)); bpy.context.object.scale = (1, .5, 1); bpy.context.object.data.materials.append(go)
        # Linker Arm mit den Zügeln
        a0, a1, a2 = Vector((X0 - 1.6, -.1, 8.4)), Vector((X0 - 2.5, -.9, 6.6)), Vector((X0 - .9, -2.5, 5.7)); aermel([a0, a1 + Vector((-.9, 0, -.4)), a2], [.90, .80, .70, .60, .68], tu, 8); hand(tuple(a2), 1.35, (70, 0, -30), 1.0, False, le, .04)
        for q in (-.12, .12): kurve([tuple(a2), (X0 - .2 + q, -4.2, 4.3), (X0 + .8 + q * 3, -7.5, 3.0), (X0 + 1.4 + q * 6, -13, 1.0)], .035, le)
        # Bock, Bordwand, Räder, Laternen
        for i in range(5): kasten(8.6, .22, .62, hz, (X0 + .3, -1.3 - .02 * i, 1.0 + .66 * i), r.uniform(-1, 1), .03)
        for x in (-4.1, -1.4, 1.6, 4.5): kasten(.34, .34, 4.6, hz, (X0 + x, -1.52, 2.4), 0, .05); [kasten(.12, .08, .12, ei, (X0 + x, -1.72, z), 0, .03) for z in (1.0, 1.7, 2.4, 3.1, 3.7)]
        kasten(8.4, .1, 3.2, mat((.004, .004, .004)), (X0 + .3, -.9, 2.3))
        kasten(9.2, 1.4, .24, hz, (X0 + .3, -1.7, 4.2), 0, .05)
        for s_ in (-1, 1):
            x = X0 + .3 + s_ * 5.0; T = []; bpy.ops.mesh.primitive_torus_add(major_radius=3.0, minor_radius=.24, major_segments=96); o = bpy.context.object; o.data.materials.append(hz); T.append(o); bpy.ops.mesh.primitive_torus_add(major_radius=3.2, minor_radius=.10, major_segments=96); o = bpy.context.object; o.data.materials.append(ei); T.append(o); T += [kurve([(0, 0, 0), (3.0 * math.cos(a), 3.0 * math.sin(a), 0)], .15, hz) for a in np.arange(12) * math.pi / 6]; T.append(dreh([(.01, .5), (.36, .5), (.5, .2), (.5, -.2), (.36, -.5)], ei, (0, 0, 0))); zusammen(T, (x, -.6, .4), (90, 0, 90 - s_ * 26)); ding('Lantern_01', 2.3, (X0 + .3 + s_ * 3.6, -2.2, 4.25)); FL.append(((X0 + .3 + s_ * 3.6, -2.2, 5.15), .2))
        # Ladung unter Tüchern, dazwischen Füße, ganz hinten winkt eine Hand
        lei = rauh(mat((.12, .115, .10), Roughness=.9), 24, .6, .02); hau = rauh(mat((.24, .25, .22), Roughness=.55, Subsurface_Weight=.15), 12, .3, .01)
        def huegel(x, y): return 4.2 + 2.6 * math.exp(-((x - X0 - 1.6) / 3.4) ** 2 - ((y - 3.2) / 2.2) ** 2) + 1.4 * math.exp(-((x - X0 + 3.4) / 1.4) ** 2 - ((y - 2.6) / 2) ** 2) + .9 * math.exp(-((x - X0 - 4.1) / 1.0) ** 2) + .30 * abs(NO.noise(Vector((x * 1.4, y * .8, 2)))) * 2 + .16 * NO.noise(Vector((x * 4, y * 3, 5)))
        V = [(X0 - 5 + 10.6 * i / 200, .2 + 6 * j / 90, huegel(X0 - 5 + 10.6 * i / 200, .2 + 6 * j / 90)) for j in range(91) for i in range(201)]; netz(V, [(j * 201 + i, j * 201 + i + 1, (j + 1) * 201 + i + 1, (j + 1) * 201 + i) for j in range(90) for i in range(200)], lei); hand((X0 + 5.0, .4, 7.0), 1.5, (0, 14, 10), .18, False, hau, .20)
        # Weg, Grabreihen, kahle Bäume
        gitter(80, 80, 160, 160, lambda x, y: -2.8 + .25 * NO.noise(Vector((x * .5, y * .5, 0))) - .3 * math.exp(-((x - X0 - 5.3) / .7) ** 2) - .3 * math.exp(-((x - X0 + 4.7) / .7) ** 2), bildmat('brown_mud_leaves_01', .2, 1, (.42, .48, .42), 2), 0); rin = bildmat('dark_wood', .3, .8, (.10, .12, .11), 2)
        for x, y, h, sa in ((9.5, 9, 13, 4), (15, 16, 17, 7), (3.5, 24, 16, 11), (-15, 15, 17, 9), (-2, 32, 17, 3)): baum((x, y, -3), h, rin, sa, 6)
        for i in range(16): x = r.uniform(2, 17); y = r.uniform(4, 22); o = kasten(1.2, .3, r.uniform(1.4, 2.4), bildmat('castle_wall_slates', .3, .5, (.35, .42, .40), 1) if i == 0 else o.data.materials[0], (x, y, -2.0), r.uniform(-9, 9), .1)
        flaeche((3, 30, 9), (3, 0, 4), 7, 3400, (.50, .66, .52))
    lampe(); cam((0, -21, 3.4), (0, 0, 6.6), None, 28)
elif n == 'amme': # Die Amme ohne Gesicht, freigestellt. NUR=maul: das Gesicht reißt auf, NUR=wiege: die Wiege allein
    s.render.film_transparent = True; r = random.Random(3); N_ = os.environ.get('NUR', ''); kl = rauh(mat((.020, .024, .036), Roughness=.8, Sheen_Weight=.25), 26, .5, .02); we = rauh(mat((.42, .43, .46), Roughness=.85, Sheen_Weight=.3, Subsurface_Weight=.08), 40, .3, .012); ha = rauh(mat((.36, .29, .26), Roughness=.42, Subsurface_Weight=.3, Subsurface_Scale=.15), 9, .22, .015); hz = bildmat('dark_wooden_planks', .35, .9, (.62, .48, .40), 1.4)
    if N_ == 'wiege':
        def brett(P, d): kurve(P, d, hz)
        for y in (-1.5, 1.5): brett([(-3.1, y, .55), (-1.8, y, .10), (0, y, -.06), (1.8, y, .10), (3.1, y, .55)], .17); [kurve([(x, y, .1), (x * .92, y * .96, 1.1)], .13, hz) for x in (-1.7, 1.7)]
        for i in range(17): x = -2.2 + 4.4 * i / 16; [kurve([(x, s_ * 1.42, 1.0), (x * 1.12, s_ * 1.62, 2.9)], .075, hz) for s_ in (-1, 1)]
        for z, b in ((1.0, 1.0), (2.9, 1.12)): [kurve([(-2.3 * b, s_ * 1.42 * (1 + (b - 1) * 1.2), z), (2.3 * b, s_ * 1.42 * (1 + (b - 1) * 1.2), z)], .13, hz) for s_ in (-1, 1)]
        for s_, h in ((-1, 4.7), (1, 3.5)): # Kopf- und Fußteil geschnitzt, vorn hängt ein Betthimmel
            V = [(s_ * (2.35 + .10 * z), 1.55 * math.sin(a) * (1 + .06 * z), z) for z, a in ((1.0, a) for a in (-1.57, 1.57))]; m_ = 24; P = [(s_ * 2.42, -1.55, 1.0), *[(s_ * (2.5 + .12 * math.sin(k / m_ * 3.14)), -1.62 * math.cos(k / m_ * 3.14159), 2.7 + (h - 2.7) * math.sin(k / m_ * 3.14159) ** .7) for k in range(m_ + 1)], (s_ * 2.42, 1.55, 1.0)]; o = netz(P, [tuple(range(len(P)))], hz, False); q = o.modifiers.new('d', 'SOLIDIFY'); q.thickness = .2; kurve(P[1:-1], .12, hz)
        V = []
        for j in range(41):
            for i in range(61): x = -2.15 + 4.3 * i / 60; y = -1.45 + 2.9 * j / 40; V.append((x, y, 2.35 + .45 * math.exp(-((x + 1.5) / .6) ** 2 - (y / .9) ** 2) - .35 * math.exp(-((x + .3) / .9) ** 2 - (y / .8) ** 2) + .10 * NO.noise(Vector((x * 2, y * 2, 1)))))
        netz(V, [(j * 61 + i, j * 61 + i + 1, (j + 1) * 61 + i + 1, (j + 1) * 61 + i) for j in range(40) for i in range(60)], we); V = []
        for j in range(41):
            q = j / 40
            for i in range(81): u = i / 80; V.append((-.6 + 3.1 * u, -1.72 - .10 * math.sin(u * 22) * q - .06, 3.0 - 1.9 * q * (1 + .10 * math.sin(u * 13)) + .04))
        netz(V, [(j * 81 + i, j * 81 + i + 1, (j + 1) * 81 + i + 1, (j + 1) * 81 + i) for j in range(40) for i in range(80)], we)
        V = []
        for j in range(61):
            q = j / 60
            for i in range(97): a = 2 * math.pi * i / 96; rr = .12 + 1.9 * q ** 1.4; V.append((-2.2 + rr * math.cos(a) * (1 + .08 * math.sin(a * 9)) + .3 * q, rr * .95 * math.sin(a) * (1 + .08 * math.sin(a * 9)), 7.6 - 4.6 * q))
        netz(V, [(j * 97 + i, j * 97 + i + 1, (j + 1) * 97 + i + 1, (j + 1) * 97 + i) for j in range(60) for i in range(96) if not 60 < i < 84], mat((.55, .58, .66), Roughness=.7, Alpha=.40, Sheen_Weight=.5)); kurve([(-2.6, 1.7, 1.0), (-2.7, 1.7, 5.5), (-2.5, .8, 7.6), (-2.2, 0, 7.7)], .09, hz)
        flaeche((-6, 6, 10), (0, 0, 2), 3, 2300, (.62, .76, 1)); flaeche((-6, -8, 8), (0, 0, 2), 2, 900, (.60, .72, 1)); flaeche((7, -5, 3), (0, 0, 2), 1.6, 420, (1, .58, .28)); cam((0, -19, 4.6), (0, 0, 3.6), None, 38)
    else:
        X0 = 3.7; K = (X0, -.55, 8.35)
        huelle([(3.6, X0 + .3, .5, -2), (2.7, X0 + .2, .3, 1.5), (1.55, X0 + .1, .1, 4.4), (1.40, X0, .05, 5.0), (1.72, X0, 0, 6.2), (1.62, X0, -.05, 6.8), (.9, X0, -.2, 7.25), (.55, X0, -.35, 7.5)], kl, 15, .06, .70, 1)
        V = [] # Schürze mit Latz
        for j in range(91):
            q = j / 90; z = 6.7 - 8.6 * q; b_ = .85 if q < .20 else .85 + 1.7 * (q - .20) ** .8
            for i in range(61): u = i / 30 - 1; rr = np.interp(z, (-2, 1.5, 4.4, 5.0, 6.2, 6.8), (3.6, 2.7, 1.55, 1.40, 1.72, 1.62)); V.append((X0 + .3 * q + u * b_ * 1.05, .4 * q - rr * .74 * math.sqrt(max(.05, 1 - (u * b_ / rr) ** 2)) - .12 - .06 * math.sin(u * 16 + q) * q, z))
        netz(V, [(j * 61 + i, j * 61 + i + 1, (j + 1) * 61 + i + 1, (j + 1) * 61 + i) for j in range(90) for i in range(60)], we); huelle([(1.52, X0 + .05, .02, 4.72), (1.50, X0 + .05, .02, 5.02)], we, 12, .02, .76, 4)
        huelle([(1.05, X0, -.25, 7.05), (.98, X0, -.28, 7.25), (.60, X0, -.38, 7.55)], we, 19, .07, .85, 5) # Kragen
        huelle([(.42, X0, -.35, 7.2), (.44, X0, -.42, 7.9)], ha, 3, .01, .95, 6)
        # Kopf: glatt wie ein Ei, nur Andeutung von Augenhöhlen und Nase
        V = []; F = []
        for j in range(97):
            t_ = math.pi * j / 96
            for i in range(128):
                a = 2 * math.pi * i / 128; x = math.sin(t_) * math.cos(a); y = math.sin(t_) * math.sin(a); z = math.cos(t_); k_ = 1 - .22 * max(0, -z) ** 1.3; p = np.array((x * .84 * k_, y * 1.0 * k_ - .10 * max(0, -z), z * 1.26))
                if y < 0: vorn = -y; p[1] += .07 * vorn * (math.exp(-((x - .36) / .26) ** 2 - ((z - .12) / .20) ** 2) + math.exp(-((x + .36) / .26) ** 2 - ((z - .12) / .20) ** 2)) - .05 * vorn * math.exp(-(x / .16) ** 2 - ((z + .10) / .30) ** 2) + (.0 if N_ != 'maul' else 1.3 * vorn * math.exp(-((x / .33) ** 2 + ((z + .30) / .40) ** 2) ** 2))
                V.append(tuple(np.array(K) + p))
        netz(V, [(j * 128 + i, j * 128 + (i + 1) % 128, (j + 1) * 128 + (i + 1) % 128, (j + 1) * 128 + i) for j in range(96) for i in range(128)], ha)
        if N_ == 'maul':
            za = mat((.60, .52, .38), Roughness=.25, Subsurface_Weight=.2); dk = mat((.09, .004, .004), Roughness=.3)
            bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(K[0], K[1] - .42, K[2] - .42)); o = bpy.context.object; o.scale = (.32, .25, .44); o.data.materials.append(dk)
            for ring_, (rx, rz, y_, l_, n__) in enumerate(((.30, .42, -.98, .26, 26), (.25, .36, -.84, .24, 20), (.19, .28, -.70, .2, 15))):
                for i in range(n__): a = 2 * math.pi * i / n__; A_ = Vector((K[0] + rx * math.cos(a), K[1] + y_ + .14 * abs(math.cos(a)), K[2] - .43 + rz * math.sin(a))); M_ = Vector((K[0], K[1] + y_ - .02, K[2] - .43)); D = (M_ - A_).normalized(); rohr([tuple(A_), tuple(A_ + D * l_ * .5 + Vector((0, -.05, 0))), tuple(A_ + D * l_ * r.uniform(.8, 1.15))], .042, za)
        # Haube mit Rüsche, darunter straffes Haar
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(K[0], K[1] + .14, K[2] + .10), segments=64, ring_count=32); o = bpy.context.object; o.scale = (.97, .98, 1.27); o.data.materials.append(rauh(mat((.012, .010, .012), Roughness=.4), 60, .6, .01)); V = []
        for j in range(41):
            q = j / 40
            for i in range(161): a = -.35 + 3.84 * i / 160; rr = 1.02 + .34 * math.sin(q * 1.57) + (.055 * math.sin(a * 34) * (1 - q * 3) if q < .33 else 0) + .02 * math.sin(a * 13) ; V.append((K[0] + rr * math.cos(a) * (1 - .55 * q ** 2.5) * (1.02 if a > 0 else 1), K[1] - .42 + 1.75 * q - .05 * math.cos(a * 34) * max(0, 1 - q * 3), K[2] + .02 + rr * 1.22 * math.sin(a) * (1 - .55 * q ** 2.5)))
        netz(V, [(j * 161 + i, j * 161 + i + 1, (j + 1) * 161 + i + 1, (j + 1) * 161 + i) for j in range(40) for i in range(160)], we)
        # Arme: ein Finger liegt, wo der Mund wäre, der andere Arm reicht zur Wiege
        R_ = [.40, .74, .72, .60, .50, .42, .37]
        if N_ != 'maul': armhand([(X0 + .95, -.1, 6.75), (X0 + 3.3, -1.3, 4.7), (X0 + .72, -1.95, 6.85)], R_, kl, ha, 1.35, float(os.environ.get('RO', 180)), [.05, 1.5, 1.6, 1.6], .02, True, 2)
        else: armhand([(X0 + .95, -.1, 6.75), (X0 + 3.4, -1.0, 5.6), (X0 + 2.5, -3.6, 7.6)], R_, kl, ha, 1.7, 0, [.35, .3, .4, .5], .22, True, 2)
        armhand([(X0 - .95, -.1, 6.75), (X0 - 2.5, -.5, 4.4), (X0 - 3.3, -1.9, 4.5)], R_, kl, ha, 1.45, 90, [.35, .3, .35, .5], .10, False, 9)
        flaeche((-7, 5, 13), (X0, 0, 7), 2.4, 3600, (.60, .76, 1)); flaeche((-5, -9, 10), (X0, 0, 7), 1.6, 1300, (.60, .72, 1)); flaeche((X0 + 6, 3, 9), (X0, 0, 7), 1.6, 1300, (.45, .60, 1)); flaeche((X0 + 4, -7, 1.5), (X0, 0, 7), 1.4, 520, (1, .55, .24)); cam((0, -21, 6.6), (0, 0, 6.6), None, 58)
elif n == 'naeher': # Der Schuster: Gesicht aus Lederflicken, ein Knopf als Auge. NUR=arm: Arm mit Nadel allein
    s.render.film_transparent = True; r = random.Random(8); N_ = os.environ.get('NUR', ''); X0 = 4.0; ld = bildmat('brown_leather', .55, .8, (.95, .72, .58), 1.6); l2 = bildmat('brown_leather', .8, .5, (.70, .50, .42), 2); l3 = bildmat('brown_leather', .7, 1.0, (1.25, 1.0, .80), 1.6); he_ = rauh(mat((.16, .15, .13), Roughness=.9), 30, .5, .015); go = rauh(mat((.52, .35, .13), Metallic=1, Roughness=.3), 9, .3, .01); ga = mat((.42, .015, .012), Roughness=.6, Sheen_Weight=.4); sta = mat((.6, .6, .62), Metallic=1, Roughness=.15)
    def lampe(): flaeche((X0 - 6, -7, 11), (X0, 0, 6), 1.4, 1700, (1, .60, .28)); flaeche((X0 + 5, 5, 11), (X0, 0, 7), 1.6, 2400, (1, .42, .16)); flaeche((X0 - 5, 6, 10), (X0, 0, 7), 1.6, 1500, (.50, .62, 1)); flaeche((X0 - 7, -5, 0), (X0, 0, 5), 2, 260, (1, .5, .25)); cam((0, -21, 6.3), (0, 0, 6.3), None, 56)
    if N_ == 'arm':
        A_, B_, C_ = (X0 - 1.7, -.6, 5.9), (X0 - 2.6, -2.6, 2.6), (X0 - 4.0, -3.0, 5.2); armhand([A_, B_, C_], [.50, .92, .88, .76, .66, .58, .54], he_, ld, 1.7, float(os.environ.get('RO', 0)), [.9, 1.0, 1.15, 1.25], .03, False, 4); rohr([(C_[0] + .6, C_[1] - .45, C_[2] + 1.05), (C_[0] - .7, C_[1] - .5, C_[2] + .70), (C_[0] - 2.2, C_[1] - .5, C_[2] + .30)], .07, sta); lampe()
    else:
        ko = ding('marble_bust_01', 6.3, (X0, 0, 3.6), (0, 0, -14), stoff=ld); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        def tr(x, z): ok, p, nn, *_ = bpy.context.scene.ray_cast(dg, Vector((x, -14, z)), Vector((0, 1, 0))); return (p, nn) if ok else (None, None)
        def naht(P, l=.13, d=.022): # Kreuzstiche auf dem Gesicht entlang eines Wegs
            W = [Vector((*np.array(P[i]) * (1 - f_) + np.array(P[i + 1]) * f_, 0)) for i in range(len(P) - 1) for f_ in np.arange(0, 1, .11 / max(.01, math.dist(P[i], P[i + 1])))]; ri = []
            for k in range(len(W) - 1):
                D = (W[k + 1] - W[k]).normalized(); q = Vector((-D.y, D.x, 0)); p, nn = tr(W[k].x, W[k].y)
                if p is None: continue
                ri.append(tuple(p + nn * .004)); a, na = tr(W[k].x + q.x * l, W[k].y + q.y * l); b, nb = tr(W[k].x - q.x * l + D.x * .04, W[k].y - q.y * l + D.y * .04)
                if a and b and k % 1 == 0: kurve([tuple(a - na * .02), tuple((a + b) / 2 + nn * .05), tuple(b - nb * .02)], d, ga)
            if len(ri) > 2: kurve(ri, .016, mat((.01, .005, .004)))
        # Lage des Gesichts: Umriss abtasten
        Zs = np.arange(4, 10.2, .1); br_ = [(z, [x for x in np.arange(X0 - 3, X0 + 3, .08) if tr(x, z)[0] is not None]) for z in Zs]; print('UMRISS', [(round(float(z), 1), round(min(b), 2), round(max(b), 2)) for z, b in br_ if b][::3])
        KX, KZ = X0 + float(os.environ.get('KX', -.72)), float(os.environ.get('KZ', 8.35)); naht([(KX - .05, KZ + 1.3), (KX + .05, KZ + .5), (KX + .55, KZ + .12), (KX + .75, KZ - .6)]); naht([(KX - .85, KZ - .15), (KX - .45, KZ - .35), (KX - .30, KZ - .85), (KX - .55, KZ - 1.4)]); naht([(KX - .38, KZ - .82), (KX - .1, KZ - .88), (KX + .15, KZ - .88), (KX + .42, KZ - .80)], .10); naht([(KX - .85, KZ + .75), (KX - .3, KZ + .62), (KX + .05, KZ + .5)])
        kn = dreh([(.01, .05), (.20, .05), (.25, .09), (.29, .05), (.27, -.04), (.01, -.04)], go, (0, 0, 0)); p, nn = tr(KX + .42, KZ + .10); kn.rotation_euler = Vector((nn.x * .4, -1, .1)).to_track_quat('Z', 'Y').to_euler(); kn.location = p + Vector((0, -.05, 0)); [kurve([tuple(p + Vector((-.08 * s_, -.13, -.08))), tuple(p + Vector((.08 * s_, -.13, .08)))], .024, ga) for s_ in (-1, 1)]
        p, nn = tr(KX - .38, KZ + .10); bpy.ops.mesh.primitive_uv_sphere_add(radius=.21, location=p + Vector((0, .04, 0)), segments=48, ring_count=32); bpy.context.object.data.materials.append(mat((.02, .012, .008), Roughness=.05)); FL.append((tuple(p + Vector((0, -.15, 0))), .2))
        # Weste, Hemd, Schürze über der Büste
        huelle([(3.0, X0, .3, -2.4), (2.9, X0, .3, 1.0), (3.0, X0, .3, 4.2), (2.75, X0, .25, 5.5), (1.7, X0, .15, 6.35), (1.05, X0, 0, 6.65)], he_, 11, .05, .62, 3); huelle([(1.12, X0 - .05, -.05, 6.35), (.98, X0 - .05, -.12, 6.85)], he_, 9, .05, .95, 6); V = []
        for j in range(61):
            q = j / 60; z = 5.9 - 8 * q; b_ = 1.15 + 1.3 * min(1, q * 2.2)
            for i in range(61): u = i / 30 - 1; V.append((X0 + u * b_, .3 - 1.95 * math.sqrt(max(.1, 1 - (u * b_ / 3.05) ** 2)) - .34 + .03 * math.sin(u * 9 + z), z))
        netz(V, [(j * 61 + i, j * 61 + i + 1, (j + 1) * 61 + i + 1, (j + 1) * 61 + i) for j in range(60) for i in range(60)], l2); [kurve([(X0 + s_ * 1.05, -1.62, 5.85), (X0 + s_ * 1.2, -1.0, 6.5), (X0 + s_ * 1.1, .2, 6.75)], .10, l2) for s_ in (-1, 1)]
        for i in range(6): x = X0 - 1.2 + .48 * i; ding(('screwdrivers_02', 'wooden_hammer_01', 'ornate_medieval_dagger')[i % 3], 1.3, (x, -1.95, 3.0), (0, 90 if i % 3 != 1 else 0, 0)) if i in (1, 3, 5) else None
        armhand([(X0 + 2.0, 0, 5.8), (X0 + 3.6, -1.6, 3.2), (X0 + .9, -3.0, 4.1)], [.50, .92, .88, .76, .66, .58, .54], he_, l3, 1.7, 90, [.9, .9, 1, 1], .06, True, 7); lampe()
elif n == 'kutte': # Gestalt in der Kapuze, freigestellt: der Beichtiger und die Trauergäste am Grab
    s.render.film_transparent = True; kutte((0, 0, 6.6), 1.9, (.016, .014, .017)); flaeche((-6, 5, 13), (0, 0, 6), 2, 2600, (.72, .78, 1)); flaeche((6, 5, 11), (0, 0, 6), 2, 2200, (1, .45, .22)); flaeche((-5, -9, 12), (0, 0, 5), 2, 520, (.7, .75, 1)); flaeche((5, -8, 0), (0, 0, 5), 2, 420, (1, .5, .25)); cam((0, -22, 4.6), (0, 0, 4.6), None, 42)
