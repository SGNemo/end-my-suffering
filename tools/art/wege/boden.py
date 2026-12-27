"""Wegkarte: echter Boden je Ort, senkrecht von oben. python3 boden.py <ort> <werk> <ziel> [breite] [strahlen]
Schreibt weg_<ort>_m (im stehenden Licht des Orts), _c (Farbe ohne Licht) und _n (Neigung x, y, Höhe). Das bewegte Licht rechnet das Spiel (src/game/wegboden.ts).
Eine Einheit = 120 Bildpunkte, das Feld ist 16 x 9. Rand voll, Mitte ruhig: dort liegen die Felder."""
import bpy, sys, os, math, random, numpy as np, cv2, OpenEXR
from mathutils import Vector
ORT, WERK, ZIEL = sys.argv[1:4]; W = int(sys.argv[4]) if len(sys.argv) > 4 else 1920; SPP = int(sys.argv[5]) if len(sys.argv) > 5 else 96; H = W*9//16; PH = WERK+'/ph/'
random.seed(7); rng = np.random.default_rng(7)
sst = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def fbm(seed, gross, o=5):
    r = np.random.default_rng(seed); v = np.zeros((1080, 1920), np.float32)
    for k in range(o):
        n = max(2, int(gross*2**k)); v += cv2.resize(r.random((n, int(n*1.8)+1)).astype(np.float32), (1920, 1080), interpolation=cv2.INTER_CUBIC)/2**k
    return (v-v.min())/(v.max()-v.min())
yy, xx = np.mgrid[0:1080, 0:1920].astype(np.float32); X, Y = xx/120-8, 4.5-yy/120
def tex(n, gr, dreh=0, farbe=(1, 1, 1), hoch=.12, sat=1.):
    """Textur über das Feld gelegt. gr: Größe einer Kachel in Einheiten."""
    a = math.radians(dreh); u, v = (X*math.cos(a)+Y*math.sin(a))/gr, (-X*math.sin(a)+Y*math.cos(a))/gr
    def l(k):
        im = cv2.imread(f'{PH}{n}/{k}.jpg').astype(np.float32)/255; s = im.shape[0]
        if s*1./(gr*120) > 1.6: im = cv2.GaussianBlur(im, (0, 0), s/(gr*120)*.4)
        return cv2.remap(im, ((u % 1)*s).astype(np.float32), (((-v) % 1)*s).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
    c = l('c')[..., ::-1]; g = c.mean(2, keepdims=True); c = np.clip(g+(c-g)*sat, 0, 1)*np.array(farbe, np.float32); h = l('h')[..., 0]; return c, l('r')[..., 0], (h-np.median(h))*hoch
def misch(a, b, m, kante=.14):
    """b liegt auf a, wo m groß ist; der Rand folgt der Höhe."""
    k = sst(.5-kante, .5+kante, m+(b[2]-a[2])*1.2)[..., None]; return a[0]*(1-k)+b[0]*k, a[1]*(1-k[..., 0])+b[1]*k[..., 0], a[2]*(1-k[..., 0])+b[2]*k[..., 0]
hx = lambda s: tuple((int(s[i:i+2], 16)/255)**2.2 for i in (1, 3, 5))

# --- je Ort: Boden, Dinge (Modell, Größe, Anzahl, Lage), stehendes Licht
rand = lambda: None
def ort_wald():
    a = tex('forrest_ground_01', 5.2, 12, (.9, .95, .9), .16); b = tex('brown_mud_leaves_01', 4.6, -20, (.8, .8, .82), .10); g = misch(a, b, fbm(3, 3)*1.15-.08)
    d = [('pine_roots', 5.5, 2, 'rand'), ('root_cluster_01', 3.4, 3, 'rand'), ('root_cluster_02', 3.2, 2, 'rand'), ('dead_tree_trunk_02', 5.2, 1, 'rand'), ('tree_stump_01', 2.2, 2, 'rand'), ('fern_02', 1.8, 16, 'rand'), ('rock_moss_set_01', 3.2, 3, 'rand'), ('boulder_01', 2.0, 3, 'rand'), ('stone_01', .5, 8, 'frei'), ('dry_branches_medium_01', 2.0, 5, 'frei'), ('bark_debris_01', 1.0, 6, 'frei'), ('grass_medium_01', 1.1, 26, 'rand')]
    return g, d, dict(sonne=('#a8c4ff', 3.2, 34, 128), himmel=('#1c2a4a', .25), aeste=9)
def ort_schloss():
    a = tex('checkered_pavement_tiles', 5.2, 0, (.62, .58, .78), .05, .5); b = tex('rubble', 4.4, 30, (.42, .40, .52), .22, .3); g = misch(a, b, fbm(5, 3)*.95-.10+.16*sst(5.5, 8, np.abs(X)))
    d = [('Chandelier_03', 3.4, 1, 'rand'), ('brass_candleholders', 1.3, 4, 'rand'), ('ornate_mirror_01', 2.6, 2, 'rand'), ('gothic_statue', 2.6, 1, 'rand'), ('ornate_medieval_dagger', 1.1, 1, 'rand'), ('marble_bust_01', 1.4, 1, 'rand')]
    return g, d, dict(sonne=('#c89cff', 1.6, 30, 118), himmel=('#241a3a', .28), scherben=150, fenster=[('#ff3f8e', -3, 1.4), ('#6c6cff', 1.6, -1.2), ('#ff5a4a', 4.6, 2.2)])
def ort_dach():
    a = tex('roof_slates_03', 9.4, 0, (.62, .70, .92), .10, .5); b = tex('snow_02', 5, 40, (.35, .42, .62), .05, .3); g = misch(a, b, fbm(9, 3)*.95-.10)
    d = [('modular_metal_gutter', 3, 1, 'rand'), ('gothic_statue', 2.8, 2, 'rand'), ('ceramic_pot', 1.2, 2, 'rand'), ('dry_branches_medium_01', 1.8, 5, 'rand'), ('stone_01', .4, 6, 'frei'), ('street_lamp_01', 5, 1, 'rand')]
    return g, d, dict(sonne=('#ffe2ae', 2.6, 24, 60), himmel=('#16204a', .35), aeste=3)
def ort_schlaf():
    a = tex('monastery_stone_floor', 4.8, 4, (.74, .66, .70), .10, .7); b = tex('dry_decay_leaves', 4.0, 24, (.8, .62, .5), .10); g = misch(a, b, fbm(11, 3)*.9-.08)
    d = [('root_cluster_02', 3.8, 4, 'rand'), ('single_root', 4.2, 5, 'rand'), ('pine_roots', 5.5, 1, 'rand'), ('brass_goblets', 1.2, 3, 'rand'), ('brass_vase_02', 1.0, 2, 'rand'), ('carved_wooden_plate', .9, 4, 'rand'), ('brass_candleholders', 1.2, 2, 'rand'), ('GothicBed_01', 5.5, 1, 'rand'), ('flower_empodium', .6, 14, 'rand')]
    return g, d, dict(sonne=('#ff8a3a', 5.5, 26, 158), himmel=('#2a1420', .30), fensterkreuz=1)
def ort_lebkuchen():
    a = tex('brown_mud_03', 5.2, 0, (1.0, .66, .50), .12, 1.1); b = tex('snow_02', 4.4, 20, (.86, .80, .90), .10, .5); g = misch(a, b, fbm(13, 3)*1.0-.06)
    d = [('strawberry_chocolate_cake', 1.7, 3, 'rand'), ('carrot_cake', 1.6, 2, 'rand'), ('croissant', 1.0, 4, 'rand'), ('food_apple_01', .55, 7, 'rand'), ('root_cluster_01', 3.4, 2, 'rand'), ('fir_sapling_medium', 3.2, 3, 'rand'), ('wicker_basket_01', 1.5, 1, 'rand'), ('tree_stump_02', 2.2, 1, 'rand')]
    return g, d, dict(sonne=('#9a8cff', 2.4, 32, 120), himmel=('#2a1c40', .30), zucker=60, aeste=5, fenster=[('#ff5f9e', 5.2, -1.4)])
def ort_stadt():
    a = tex('cobblestone_floor_04', 4.2, 14, (.70, .78, .78), .20, .6); b = tex('cobblestone_floor_08', 4.4, -8, (.55, .62, .60), .18, .5); g = misch(a, b, fbm(15, 2)*1.0-.05)
    d = [('street_rat', 1.0, 9, 'rand'), ('wooden_crate_02', 1.6, 3, 'rand'), ('wine_barrel_01', 1.5, 3, 'rand'), ('wooden_lantern_01', 1.0, 3, 'rand'), ('wooden_bucket_01', .9, 3, 'rand'), ('wicker_basket_02', 1.1, 2, 'rand'), ('wooden_ladder', 4.6, 1, 'rand')]
    return g, d, dict(sonne=('#a4d8d0', 2.0, 28, 142), himmel=('#12282c', .30), fenster=[('#5dffb0', -4.4, 1.9), ('#5dffb0', 3.4, -1.9)])
def ort_winter():
    a = tex('snow_02', 5.6, 24, (.90, .94, 1.0), .16, .3); b = tex('cobblestone_floor_04', 4.4, 14, (.42, .52, .66), .16, .4); g = misch(a, b, fbm(21, 3)*1.0-.24)
    d = [('fir_sapling_medium', 3.2, 4, 'rand'), ('wooden_bucket_01', .9, 3, 'rand'), ('wine_barrel_01', 1.5, 2, 'rand'), ('dry_branches_medium_01', 2.0, 6, 'rand'), ('wooden_lantern_01', 1.0, 2, 'rand'), ('tree_stump_01', 2.2, 1, 'rand')]
    return g, d, dict(sonne=('#b8d6ff', 2.0, 26, 132), himmel=('#16305a', .32), aeste=6, fenster=[('#ff9c48', -5.0, 1.6)])
def ort_teich():
    a = tex('forrest_ground_01', 5.2, 12, (.62, .86, .74), .16, .7); b = tex('brown_mud_leaves_01', 4.6, -20, (.52, .68, .66), .10, .5); g = misch(a, b, fbm(31, 3)*1.1-.06)
    # Schwarzes Wasser drückt von den Rändern herein, darauf Seerosen; in der Mitte bleibt es trocken
    w = sst(.0, .10, np.maximum(np.abs(X)/8.4, np.abs(Y)/5.1)**2.2+.75*(fbm(33, 3)-.5)-.70); tief = np.full((1080, 1920, 3), (.012, .030, .034), np.float32); hoch = np.full((1080, 1920), -.30, np.float32); r = np.random.default_rng(8); n = 0
    for _ in range(9000):
        px, py = int(r.uniform(0, 1919)), int(r.uniform(0, 1079))
        if w[py, px] < .9 or fbm_[py, px] < .47: continue
        R_ = r.uniform(9, 27); wi = r.uniform(0, 360); f_ = np.array((.045, .16, .085))*r.uniform(.6, 1.25); cv2.ellipse(tief, (px, py), (int(R_), int(R_*.96)), wi, 18, 342, tuple(float(q) for q in f_), -1, cv2.LINE_AA); cv2.ellipse(hoch, (px, py), (int(R_), int(R_*.96)), wi, 18, 342, float(-.24+.02*r.random()), -1, cv2.LINE_AA); n += 1
        if r.random() < .07:
            for k in range(9): cv2.ellipse(tief, (int(px+R_*.42*math.cos(k*.698)), int(py+R_*.42*math.sin(k*.698))), (max(2, int(R_*.30)), max(1, int(R_*.13))), k*40, 0, 360, (.62, .72, .70), -1, cv2.LINE_AA)
        if n > 420: break
    k = w[..., None]; g = (g[0]*(1-k)+tief*k, g[1]*(1-w)+(.10+.35*(hoch > -.29))*w, g[2]*(1-w)+hoch*w)
    d = [('rock_moss_set_01', 3.0, 3, 'rand'), ('fern_02', 1.8, 12, 'rand'), ('wooden_bucket_01', .9, 2, 'rand'), ('wooden_lantern_01', 1.0, 2, 'rand'), ('dry_branches_medium_01', 2.0, 5, 'rand'), ('stone_01', .5, 8, 'frei'), ('single_root', 3.6, 2, 'rand')]
    return g, d, dict(sonne=('#a6e8e2', 2.6, 32, 124), himmel=('#12302f', .30), aeste=7, fenster=[('#ffa050', -4.6, 1.8)])
fbm_ = fbm(37, 4)
def ort_dorn():
    a = tex('forest_leaves_03', 5.0, 14, (.86, .68, .58), .16); b = tex('brown_mud_leaves_01', 4.6, -18, (.80, .74, .74), .10); g = misch(a, b, fbm(27, 3)*1.1-.10)
    d = [('pine_roots', 5.5, 2, 'rand'), ('single_root', 4.4, 7, 'rand'), ('root_cluster_01', 3.4, 4, 'rand'), ('root_cluster_02', 3.6, 4, 'rand'), ('dead_tree_trunk', 5.2, 1, 'rand'), ('dry_branches_medium_01', 2.4, 14, 'rand'), ('wooden_lantern_01', 1.0, 4, 'rand'), ('fern_02', 1.6, 6, 'rand'), ('rock_moss_set_01', 2.8, 2, 'rand'), ('bark_debris_01', 1.0, 6, 'frei')]
    return g, d, dict(sonne=('#a4b8ff', 2.8, 30, 130), himmel=('#201c3c', .26), aeste=12, fenster=[('#ff8a3a', -5.2, 1.6)])
def ort_hohlweg():
    a = tex('forest_leaves_03', 4.6, 8, (.95, .56, .36), .16, 1.15); b = tex('brown_mud_leaves_01', 4.8, -16, (.50, .47, .47), .14, .7); c, r, h = misch(a, b, fbm(27, 3)*1.1-.10)
    # Zwei Fahrrinnen einer Kutsche ziehen am oberen Rand vorbei, dazwischen eine einzelne
    for v, w, t in ((3.35, .16, .20), (4.05, .16, .20), (-3.75, .10, .15)): d_ = np.abs(Y-v-.28*np.sin(X*.55+v)-.5*(fbm(31, 3)-.5)); k = 1-sst(w*.4, w*1.6, d_); h = h-t*k+.08*np.exp(-((d_-w*2)/(w*.8))**2); c = c*(1-.45*k)[..., None]; r = r*(1-.35*k)
    q = [('pine_roots', 5.5, 2, 'rand'), ('rock_moss_set_01', 2.8, 2, 'rand'), ('fern_02', 1.7, 20, 'rand'), ('wooden_lantern_01', 1.1, 1, 'rand'), ('treasure_chest', 1.9, 1, 'rand'), ('wicker_basket_01', 1.3, 1, 'rand'), ('stone_01', .5, 7, 'frei'), ('dry_branches_medium_01', 2.0, 6, 'frei')]
    return (c, r, h), q, dict(sonne=('#a8bcff', 1.5, 32, 124), himmel=('#241a2c', .28), aeste=10)
def ort_hoehle():
    a = tex('rocks_ground_02', 5.0, 8, (.62, .60, .66), .26, .5); b = tex('rock_ground', 4.6, -14, (.56, .54, .60), .22, .5); g = misch(a, b, fbm(17, 3))
    d = [('rock_moss_set_02', 3.4, 3, 'rand'), ('namaqualand_boulder_04', 2.4, 3, 'rand'), ('stone_01', .5, 9, 'frei'), ('wooden_candlestick', 1.2, 4, 'rand'), ('brass_candleholders', 1.2, 3, 'rand')]
    return g, d, dict(sonne=('#cfd6ff', .5, 40, 120), himmel=('#16161e', .30), kerzen=120)
def ort_theater():
    a = tex('dark_wood', 5.2, 0, (.86, .80, .74), .05, .6); r = np.random.default_rng(3); br = .62; k = np.floor((Y+20)/br); fu = np.abs(((Y+20)/br) % 1-.5)*2  # Dielen quer, jede mit eigener Helligkeit, Fugen und Stößen
    to = r.random(200)[k.astype(int)]; ver = r.random(200)[k.astype(int)]*5; st = ((X+20+ver) % 4.6); stoss = np.minimum(st, 4.6-st); fug = np.maximum(sst(.90, 1, fu), sst(.03, .0, stoss)); to = to*.6+.4*r.random((200, 20))[k.astype(int), ((X+20+ver)//4.6).astype(int)]
    a = (a[0]*(.55+.75*to)[..., None]*(1-.85*fug)[..., None], a[1], a[2]*.6+(to-.5)*.05-.16*fug)
    v = tex('velour_velvet', 2.6, 28, (.12, .42, .37), .03, .5); u = X*np.sign(X); fa = np.sin((Y*1.1+X*.9*np.sign(X))*5.2+3*fbm(23, 3))*.5+.5; v = (v[0]*(.45+.8*fa)[..., None], v[1], v[2]+.10+.34*fa)  # Herabgefallener Vorhang in Falten, nur am Rand
    m = sst(.0, .14, u-6.5-.9*np.sin(Y*1.3+np.sign(X))-.8*(fbm(29, 4)-.5)); g = tuple(p*(1-(m if p.ndim == 2 else m[..., None]))+q_*(m if p.ndim == 2 else m[..., None]) for p, q_ in zip(a, v))
    d = [('Chandelier_03', 3.2, 1, 'rand'), ('brass_candleholders', 1.3, 3, 'rand'), ('WoodenChair_01', 1.9, 3, 'rand'), ('treasure_chest', 1.9, 1, 'rand'), ('ornate_mirror_01', 2.4, 1, 'rand'), ('marble_bust_01', 1.3, 2, 'rand'), ('kite_shield', 1.6, 1, 'rand'), ('wooden_ladder', 4.4, 1, 'rand'), ('ornate_medieval_mace', 1.4, 1, 'rand')]
    return g, d, dict(sonne=('#8fe0d4', 2.4, 28, 128), himmel=('#14302e', .30), kerzen=40, fenster=[('#6fe6c8', 4.0, 1.6)])
def ort_thronsaal():
    # Riesenplatten im Saal des Zauberers, am Rand Moos und Schutt, Kerzen in den Fugen
    a = tex('rock_pitted_mossy', 5.0, 14, (.72, .66, .56), .20, .5); b = tex('monastery_stone_floor', 4.6, -9, (.50, .46, .40), .18, .4); g = misch(a, b, fbm(57, 3)*1.0-.10+.25*sst(5.2, 8.2, X-Y*.5))
    d = [('stone_01', .5, 10, 'frei'), ('brass_goblets', 1.7, 2, 'rand'), ('brass_candleholders', 1.3, 3, 'rand'), ('kite_shield', 1.5, 2, 'rand'), ('antique_estoc', 1.6, 2, 'rand'), ('book_encyclopedia_set_01', 1.5, 2, 'rand'), ('wooden_bowl_01', 1.4, 2, 'rand')]
    return g, d, dict(sonne=('#ffd49a', 1.6, 32, 128), himmel=('#20201c', .32), kerzen=30)
def ort_speicher():
    # Alte Dielen längs, ausgetreten, am Rand vergessenes Spielzeug und Bücher, durch das Rundfenster fällt der Mond
    a = tex('dark_wood', 5.0, 90, (.80, .72, .66), .06, .6); r = np.random.default_rng(8); br = .74; kx = X+.10*np.sin(Y*.35); k = np.floor((kx+20)/br).astype(int); fu = np.abs(((kx+20)/br) % 1-.5)*2
    to = r.random(200)[k]; ver = r.random(200)[k]*5; st = ((Y+20+ver) % 5.2); stoss = np.minimum(st, 5.2-st); fug = np.maximum(sst(.92, 1, fu), sst(.03, .0, stoss)); to = to*.6+.4*r.random((200, 20))[k, ((Y+20+ver)//5.2).astype(int) % 20]
    c = a[0]*(.50+.75*to)[..., None]*(1-.85*fug)[..., None]; staub = sst(.45, .85, fbm(33, 4)+.35*sst(5.0, 8.0, np.abs(X)))[..., None]*.45; c = c*(1-staub)+np.array((.16, .15, .15), np.float32)*staub
    g = (c.astype(np.float32), a[1], a[2]*.6+(to-.5)*.06-.16*fug)
    d = [('wooden_crate_01', 1.7, 2, 'rand'), ('wooden_crate_02', 1.5, 2, 'rand'), ('treasure_chest', 1.9, 1, 'rand'), ('decorative_book_set_01', 1.8, 2, 'rand'), ('cannon_01', .7, 1, 'rand'), ('wicker_basket_01', 1.6, 2, 'rand'), ('spinning_wheel_01', 1.1, 1, 'rand')]
    return g, d, dict(sonne=('#a9c8f0', 2.4, 28, 128), himmel=('#16202e', .30), kerzen=8, fenster=[('#9cc4ff', 4.2, 1.6)])
def ort_ballsaal():
    # Parkett im Fischgrät, darin die Kreise der Tänzerin, am Rand umgestürzte Stühle und der Leuchter
    a = tex('dark_wood', 4.2, 45, (.92, .74, .58), .05, .7); b = tex('dark_wood', 4.2, -45, (.86, .70, .56), .05, .7); r = np.random.default_rng(4); w, l = .30, 5; an = math.radians(22)
    U, V = (X*math.cos(an)+Y*math.sin(an))/w+400, (-X*math.sin(an)+Y*math.cos(an))/w+400; i, j = np.floor(U), np.floor(V); k = (i-j) % (2*l); quer = k < l  # Fischgrät: abwechselnd liegende und stehende Stäbe
    ia, ja = np.where(quer, i-k, i), np.where(quer, j, j-(2*l-1-k)); to = r.random((997,))[((ia*131+ja*317) % 997).astype(int)]; pu, pv = np.where(quer, U-ia, V-ja), np.where(quer, V-j, U-i); d = np.minimum(np.minimum(pu, l-pu), np.minimum(pv, 1-pv)); fug = 1-sst(.02, .09, d)
    q_ = quer[..., None]; c = np.where(q_, a[0], b[0])*(.45+.85*to)[..., None]*(1-.8*fug)[..., None]; h = np.where(quer, a[2], b[2])*.5+(to-.5)*.04-.10*fug; ri = np.zeros_like(X)
    for x0, y0, g_ in ((-3.6, 1.5, 1.5), (2.9, -1.3, 1.9), (6.0, 2.6, 1.1), (-6.1, -2.4, 1.2)):
        rr, w_ = np.hypot(X-x0, Y-y0), np.arctan2(Y-y0, X-x0)
        for _ in range(26): r1 = g_*r.choice((.42, .66, .83, 1.))+r.normal(0, .03); a0, br = r.uniform(-3.14, 3.14), r.uniform(.5, 3.2); ri = np.maximum(ri, (1-sst(.004, .017, np.abs(rr-r1)))*(1-sst(br*.8, br, np.abs((w_-a0+np.pi) % (2*np.pi)-np.pi)))*r.uniform(.4, 1))
    c = c*(1-.80*ri)[..., None]; h = h-.05*ri; staub = sst(.5, .9, fbm(33, 4)+.35*sst(5.0, 8.0, np.abs(X)))[..., None]*.35; c = c*(1-staub)+np.array((.14, .14, .16), np.float32)*staub
    d = [('Chandelier_03', 3.2, 1, 'rand'), ('WoodenChair_01', 1.9, 4, 'rand'), ('brass_candleholders', 1.3, 3, 'rand'), ('fancy_picture_frame_01', 1.8, 1, 'rand'), ('brass_goblets', 1.1, 3, 'rand')]
    return (c.astype(np.float32), a[1], h), d, dict(sonne=('#a9c0ff', 2.4, 28, 128), himmel=('#181c2e', .30), kerzen=26, fenster=[('#a0bcff', 4.2, 1.6), ('#a0bcff', -4.6, -.4)])
def ort_gruft():
    # Feuchte Kellerplatten, in der Ecke bricht Erde durch, darüber die Wurzeln der Eiche
    a = tex('monastery_stone_floor', 5.2, 4, (.60, .58, .72), .16, .4); b = tex('brown_mud_leaves_01', 4.4, -18, (.46, .42, .50), .22, .45); g = misch(a, b, fbm(41, 3)*.85-.12+.30*sst(5.0, 8.2, X+Y*.5)+.18*sst(6.2, 8, -X))
    d = [('pine_roots', 5.4, 2, 'rand'), ('root_cluster_01', 3.0, 2, 'rand'), ('root_cluster_02', 2.8, 2, 'rand'), ('wine_barrel_01', 1.9, 2, 'rand'), ('wooden_crate_01', 1.5, 2, 'rand'), ('wicker_basket_01', 1.4, 2, 'rand'), ('brass_candleholders', 1.2, 2, 'rand'), ('stone_01', .45, 9, 'frei'), ('fern_02', 1.4, 5, 'rand')]
    return g, d, dict(sonne=('#a99cff', 1.9, 30, 122), himmel=('#1c1838', .32), aeste=4, flaschen=64)
def ort_hoelle():
    a = tex('volcanic_rock_tiles', 4.6, 6, (.62, .55, .58), .20, .6); b = tex('rock_ground', 4.4, -12, (.44, .36, .37), .24, .5); c, r, h = misch(a, b, fbm(19, 3)*1.0-.04)
    # Glutrisse: laufen am Rand entlang, die Mitte bleibt für die Felder frei. Der Boden sackt an ihnen ab
    wege = []
    for x, y, w, n in ((-8.3, 2.7, .10, 70), (-3.4, 4.7, -.9, 24), (2.2, 4.7, -.35, 62), (8.3, -1.2, 3.9, 40), (-8.3, -3.0, -.25, 50), (1.6, -4.7, .55, 46)):
        p = [(x, y)]
        for i in range(n): w += random.gauss(0, .16)-(.05*(p[-1][1]-math.copysign(3.4, p[-1][1])) if abs(p[-1][1]) < 3.2 and abs(p[-1][0]) < 6.6 else 0)*math.cos(w); p.append((p[-1][0]+.13*math.cos(w), p[-1][1]+.13*math.sin(w)))
        wege.append(p)
    m = np.zeros((1080, 1920), np.float32)
    for p in wege: cv2.polylines(m, [np.int32([((x+8)*120, (4.5-y)*120) for x, y in p])], False, 1, 9)
    d = cv2.distanceTransform((m < .5).astype(np.uint8), cv2.DIST_L2, 5)/120+(fbm(23, 26, 3)-.5)*.16; h = h-.34*(1-sst(0, .20, d)); c = c*(.35+.65*sst(.02, .55, d))[..., None]
    q = [('stone_01', .5, 12, 'frei'), ('namaqualand_boulder_04', 2.2, 3, 'rand'), ('rock_moss_set_02', 3.0, 2, 'rand'), ('brass_candleholders', 1.2, 2, 'rand'), ('brass_goblets', 1.1, 2, 'rand')]
    return (c, r, h), q, dict(sonne=('#b8a8d8', .9, 34, 118), himmel=('#1c1218', .30), kerzen=36, risse=wege)
G, DINGE, LICHT = globals()['ort_'+ORT]()

# --- Szene
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.use_denoising = True; cy.max_bounces = 5; cy.use_adaptive_sampling = True
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; sc.view_settings.view_transform = 'Raw'
cam = bpy.data.objects.new('K', bpy.data.cameras.new('K')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 16; cam.location = (0, 0, 12); sc.collection.objects.link(cam); sc.camera = cam
def bildtex(arr, name, farbe=True):
    im = bpy.data.images.new(name, arr.shape[1], arr.shape[0], float_buffer=True, is_data=not farbe); p = np.ones((*arr.shape[:2], 4), np.float32); p[..., :3] = arr if arr.ndim == 3 else arr[..., None]; im.pixels.foreach_set(p[::-1].ravel()); im.update(); return im
def boden(g):
    c, r, h = g; h = cv2.GaussianBlur(h, (0, 0), .8)+(fbm(21, 2, 3)-.5)*.35; ST = 1 if W >= 1900 else 2; hh = h[::ST, ::ST]; n, m = hh.shape
    vx = np.stack([X[::ST, ::ST]*1.03, Y[::ST, ::ST]*1.03, hh], -1).reshape(-1, 3); i = np.arange(n*m).reshape(n, m); f = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new('Boden'); me.vertices.add(len(vx)); me.vertices.foreach_set('co', vx.astype(np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, dtype=np.int32)); me.update(calc_edges=True)
    uv = me.uv_layers.new(); q = np.stack([xx[::ST, ::ST]/1919, 1-yy[::ST, ::ST]/1079], -1).reshape(-1, 2)[f.ravel()]; uv.data.foreach_set('uv', q.astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    o = bpy.data.objects.new('Boden', me); sc.collection.objects.link(o); mt = bpy.data.materials.new('B'); mt.use_nodes = True; nt = mt.node_tree; bs = nt.nodes['Principled BSDF']
    for a, k, fa in ((c**2.2, 'Base Color', True), (np.clip(r, .2, 1), 'Roughness', False)): t = nt.nodes.new('ShaderNodeTexImage'); t.image = bildtex(a, k, False); nt.links.new(t.outputs[0], bs.inputs[k])
    me.materials.append(mt); return h
HB = boden(G)
hoehe = lambda x, y: float(HB[int(np.clip((4.5-y)*120, 0, 1079)), int(np.clip((x+8)*120, 0, 1919))])
vor = {}
def modell(n):
    if n in vor: return vor[n]
    da = set(bpy.data.objects); p = PH+n+'/m.gltf'
    if not os.path.exists(p): vor[n] = None; return None
    bpy.ops.import_scene.gltf(filepath=p); neu = [o for o in bpy.data.objects if o not in da]; me = [o for o in neu if o.type == 'MESH']; bpy.context.view_layer.update()
    v = np.array([o.matrix_world @ Vector(b) for o in me for b in o.bound_box]); lo, hi = v.min(0), v.max(0); leer = bpy.data.collections.new(n)
    for o in me:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
        for c in list(o.users_collection): c.objects.unlink(o)
        leer.objects.link(o)
    for o in neu:
        if o.type != 'MESH': bpy.data.objects.remove(o)
    vor[n] = (leer, lo, hi); return vor[n]
belegt = []
def lage(art, r):
    for _ in range(400):
        x, y = random.uniform(-8, 8), random.uniform(-4.5, 4.5); rahmen = max(abs(x+1.0)/7.0 if x < -1 else abs(x+1)/8.2, (y/4.3 if y > 0 else -y/3.9))
        if art == 'rand' and rahmen < .80+r*.10: continue
        if art == 'frei' and r > .8 and rahmen < .7: continue
        if all((x-a)**2+(y-b)**2 > ((r+c)*.62)**2 for a, b, c in belegt): belegt.append((x, y, r)); return x, y
    return None
LIEGT = {'Chandelier_03', 'gothic_statue', 'ornate_mirror_01', 'fancy_picture_frame_01', 'marble_bust_01', 'street_lamp_01', 'wooden_ladder', 'wine_barrel_01', 'brass_goblets', 'fir_sapling_medium', 'rusted_wheel_rim_01', 'brass_vase_02', 'ceramic_pot'}
for n, gr, zahl, art in DINGE:
    m = modell(n) if zahl else None
    if not m: print('fehlt', n) if zahl else None; continue
    leer, lo, hi = m; mitte = (lo+hi)/2; aus = (hi-lo).max()
    for _ in range(zahl):
        p = lage(art, gr/2)
        if not p: continue
        s = gr/aus*random.uniform(.8, 1.15); e = bpy.data.objects.new(n, None); e.instance_type = 'COLLECTION'; e.instance_collection = leer; leg = n in LIEGT and (n in ('street_lamp_01', 'wooden_ladder', 'fir_sapling_medium', 'gothic_statue', 'Chandelier_03', 'ornate_mirror_01', 'fancy_picture_frame_01') or random.random() < .7)
        # Hohes liegt, damit man von oben erkennt, was es ist
        e.rotation_mode = 'XYZ'; e.rotation_euler = (math.radians(-90+random.uniform(-9, 9)) if leg else random.uniform(-.06, .06), 0, random.uniform(0, 6.28)); e.scale = (s,)*3; bpy.context.view_layer.update(); R = e.rotation_euler.to_matrix(); q = [R @ (Vector((a, b, c))*s) for a in (lo[0], hi[0]) for b in (lo[1], hi[1]) for c in (lo[2], hi[2])]; mi = sum(q, Vector())/8; zu = min(v.z for v in q)
        e.location = (p[0]-mi.x, p[1]-mi.y, hoehe(*p)-zu-(.10*gr if n in ('boulder_01', 'rock_moss_set_01', 'rock_moss_set_02', 'pine_roots') else .03)); sc.collection.objects.link(e)
def stoff(n, farbe, rau=.5, metall=0, **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*farbe, 1); b.inputs['Roughness'].default_value = rau; b.inputs['Metallic'].default_value = metall
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
def netz(n, v, f, m, ort=(0, 0, 0), rot=(0, 0, 0)):
    me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); me.materials.append(m); o = bpy.data.objects.new(n, me); o.location = ort; o.rotation_euler = rot; sc.collection.objects.link(o); return o
def licht(art, farbe, kraft, ort, **k):
    l = bpy.data.lights.new('L', art); l.color = hx(farbe) if isinstance(farbe, str) else farbe; l.energy = kraft
    for a, v in k.items(): setattr(l, a, v)
    o = bpy.data.objects.new('L', l); o.location = ort; sc.collection.objects.link(o); return o
if LICHT.get('scherben'):
    sp = stoff('Spiegel', (.86, .88, .96), .03, 1)
    for i in range(LICHT['scherben']):
        gr = random.uniform(.05, .20) if random.random() < .8 else random.uniform(.25, .55); p = lage('rand', gr) if gr > .25 else (random.uniform(-8, 8), random.uniform(-4.5, 4.5))
        if not p: continue
        k = random.randint(3, 5); w = sorted(random.uniform(0, 6.28) for _ in range(k)); v = [(math.cos(a)*gr*random.uniform(.6, 1.2), math.sin(a)*gr*random.uniform(.6, 1.2), 0) for a in w]; v += [(a, b, .025) for a, b, _ in v]
        netz('S', v, [tuple(range(k)), tuple(range(k, 2*k))]+[(j, (j+1) % k, (j+1) % k+k, j+k) for j in range(k)], sp, (*p, hoehe(*p)+.05), (random.uniform(-.25, .25), random.uniform(-.25, .25), 0))
for i in range(LICHT.get('flaschen', 0)):  # leere Flaschen, sie liegen herum, am Rand dichter
    p = lage('rand' if i % 5 else 'frei', .3)
    if not p: continue
    gl = (bpy.data.materials.get('FG') or stoff('FG', (.03, .12, .07), .08, 0, Alpha=.72, Coat_Weight=.6), bpy.data.materials.get('FB') or stoff('FB', (.10, .045, .02), .1, 0, Alpha=.8, Coat_Weight=.6))[i % 3 == 0]; s_ = random.uniform(.30, .62)
    pr = ((0, .02), (0, .24), (.5, .25), (.66, .20), (.76, .09), (1, .075), (1, .10), (1.05, .10), (1.05, .03)); v = [(r_*s_*math.cos(a*.3142), r_*s_*math.sin(a*.3142), z*s_) for z, r_ in pr for a in range(20)]; o = netz('Fl', v, [(j*20+a, j*20+(a+1) % 20, (j+1)*20+(a+1) % 20, (j+1)*20+a) for j in range(len(pr)-1) for a in range(20)], gl, (*p, hoehe(*p)+.23*s_), (1.5708, 0, random.uniform(0, 6.28))); o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons))
if LICHT.get('zucker'):
    fa = [stoff('Z%d' % i, hx(c), .25, 0, Coat_Weight=1.) for i, c in enumerate(('#e02a4a', '#f4f0ec', '#3ac08a', '#f0a830', '#b04ad0'))]
    for i in range(LICHT['zucker']):
        p = lage('rand' if i % 3 else 'frei', .16)
        if not p: continue
        if i % 5: bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(.07, .16), location=(*p, hoehe(*p)+.08), segments=24, ring_count=14)
        else:  # Zuckerstange
            cu = bpy.data.curves.new('C', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .085; cu.bevel_resolution = 5; s_ = cu.splines.new('POLY'); pts = [(0, t*.12, 0) for t in range(12)]+[(.28-.28*math.cos(a), 1.32+.28*math.sin(a), 0) for a in np.linspace(0, 3.3, 14)]; s_.points.add(len(pts)-1); [setattr(q, 'co', (*v, 1)) for q, v in zip(s_.points, pts)]
            o = bpy.data.objects.new('C', cu); sc.collection.objects.link(o); o.location = (*p, hoehe(*p)+.12); o.rotation_euler = (0, 0, random.uniform(0, 6.28)); m = bpy.data.materials.new('St'); m.use_nodes = True; nt = m.node_tree; w = nt.nodes.new('ShaderNodeTexWave'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, .7); w.bands_direction = 'Y'; w.inputs['Scale'].default_value = 1.5; ra = nt.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.interpolation = 'CONSTANT'; ra.color_ramp.elements[0].color = (*hx('#d01830'), 1); ra.color_ramp.elements[1].position = .45; ra.color_ramp.elements[1].color = (.85, .82, .8, 1)
            nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], w.inputs[0]); nt.links.new(w.outputs[1], ra.inputs[0]); b = nt.nodes['Principled BSDF']; nt.links.new(ra.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .2; b.inputs['Coat Weight'].default_value = 1; cu.materials.append(m); continue
        bpy.context.object.data.materials.append(random.choice(fa)); bpy.ops.object.shade_smooth()
FLAMMEN = []
if LICHT.get('kerzen'):
    wa = stoff('Wachs', (.80, .72, .58), .45, 0, Subsurface_Weight=.4); docht = stoff('Docht', (.02, .02, .02))
    for i in range(LICHT['kerzen']):
        if i % 6 == 0: herd = lage('rand', .5)
        if not herd: continue
        x, y = herd[0]+random.gauss(0, .30), herd[1]+random.gauss(0, .30); r = random.uniform(.07, .17); ho = random.uniform(.15, .8); z = hoehe(x, y); n = 26; v = []; f = []
        prof = [(1.5, -.05), (1.25, .03), (1.03, .10), (1, ho*.7), (1.0, ho-.03), (.90, ho), (.74, ho-.05), (0.12, ho-.07)]
        for a, b in prof: v += [(math.cos(t)*r*a*(1+.06*math.sin(t*3+i)), math.sin(t)*r*a*(1+.06*math.cos(t*4+i)), b) for t in np.linspace(0, 6.283, n, endpoint=False)]
        for j in range(len(prof)-1): f += [(j*n+k, j*n+(k+1) % n, (j+1)*n+(k+1) % n, (j+1)*n+k) for k in range(n)]
        o = netz('K', v, f, wa, (x, y, z)); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; bpy.ops.mesh.primitive_cylinder_add(radius=.012, depth=.1, location=(x, y, z+ho)); bpy.context.object.data.materials.append(docht)
        if i % 6 < 3: FLAMMEN.append((round((x+8)*120), round((4.5-y)*120), round(r*120))); licht('POINT', (1, .52, .18), 9, (x, y, z+ho+.22), shadow_soft_size=.05)
for w in LICHT.get('risse', ()):
    glut = bpy.data.materials.new('Glut'); glut.use_nodes = True; nt = glut.node_tree; bs = nt.nodes['Principled BSDF']; no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 5; ra = nt.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position = .42; ra.color_ramp.elements[0].color = (.05, .004, .001, 1); ra.color_ramp.elements[1].position = .66; ra.color_ramp.elements[1].color = (1, .16, .02, 1)
    ge = nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(ge.outputs['Position'], no.inputs['Vector']); nt.links.new(no.outputs[0], ra.inputs[0]); nt.links.new(ra.outputs[0], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 2.6; bs.inputs['Base Color'].default_value = (.02, .01, .01, 1); v = []; f = []
    for i, (x, y) in enumerate(w):
        u, z = w[min(i+1, len(w)-1)], w[max(i-1, 0)]; n = math.hypot(u[0]-z[0], u[1]-z[1]) or 1; nx, ny = -(u[1]-z[1])/n, (u[0]-z[0])/n; b_ = .16*min(1, .15+min(i, len(w)-1-i)/9); g = hoehe(x, y)+.035; v += [(x+nx*b_, y+ny*b_, g), (x-nx*b_, y-ny*b_, g)]
        if i: f.append((2*i-2, 2*i, 2*i+1, 2*i-1))
        if i % 5 == 2: licht('POINT', (1, .16, .03), 7, (x, y, g+.30), shadow_soft_size=.12)
    netz('Glut', v, f, glut)
s = LICHT['sonne']; o = licht('SUN', s[0], s[1], (0, 0, 9), angle=math.radians(1.2)); a, b = math.radians(s[2]), math.radians(s[3]); o.rotation_euler = Vector((math.cos(b)*math.cos(a), math.sin(b)*math.cos(a), math.sin(a))).to_track_quat('Z', 'Y').to_euler()
RICHT = Vector((math.cos(b)*math.cos(a), math.sin(b)*math.cos(a), math.sin(a)))
schwarz = stoff('Schwarz', (0, 0, 0), 1)
def verdeckt(o): o.visible_camera = False; o.visible_diffuse = False; o.visible_glossy = False
if LICHT.get('aeste'):  # Schatten von Ästen, die über dem Weg hängen
    for i in range(LICHT['aeste']):
        cu = bpy.data.curves.new('A', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; z = 5+random.uniform(-.8, .8); of = RICHT*(z/RICHT.z)
        def ast(x, y, w, l, d, t):
            n = 9; pts = [];
            for k in range(n): pts.append((x, y, z, 1)); w += random.uniform(-.22, .22); x += math.cos(w)*l/n; y += math.sin(w)*l/n; (t > 0 and k > 1 and random.random() < .5) and ast(x, y, w+random.choice((-1, 1))*random.uniform(.4, 1.0), l*random.uniform(.35, .6), d*(1-k/n)*.7, t-1)
            s_ = cu.splines.new('POLY'); s_.points.add(n-1)
            for k, q in enumerate(pts): s_.points[k].co = q; s_.points[k].radius = d*(1-k/n*.85)
        w = random.uniform(0, 6.28); ast(math.cos(w)*9+of.x, math.sin(w)*5.5+of.y, w+3.14+random.uniform(-.5, .5), random.uniform(5, 9), random.uniform(.07, .16), 3); o = bpy.data.objects.new('A', cu); cu.materials.append(schwarz); sc.collection.objects.link(o); verdeckt(o)
def gobo(fenster):
    """Fenster als Loch in einer Wand: der Rest des Lichts wird abgehalten."""
    ko = []
    for (x0, y0, x1, y1) in fenster: ko.append((x0, y0, x1, y1))
    return ko
if LICHT.get('fensterkreuz'):  # Abendlicht durch hohe Fenster mit Sprossen
    z = 5; of = RICHT*(z/RICHT.z); b_ = []
    for k in range(-3, 5): x = k*3.2; b_ += [(x-.85, -9, x+.85, 9)]+[(x+.85+j*.49-.035, -9, x+.85+j*.49+.035, 9) for j in range(1, 3)]
    b_ += [(-14, y-.05, 14, y+.05) for y in np.arange(-8, 9, .95)]+[(-14, -9.5, 14, -2.6), (-14, 3.0, 14, 9.5)]
    for x0, y0, x1, y1 in b_: verdeckt(netz('G', [(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], [(0, 1, 2, 3)], schwarz, (of.x, of.y, z)))
for f_, x, y in LICHT.get('fenster', []):  # farbiges Fensterlicht: Strahler mit Gitter davor
    q = Vector((x-2.4, y+3.4, 6)); l = licht('SPOT', f_, 900, q, spot_size=math.radians(26), spot_blend=.25, shadow_soft_size=.03); ri = (Vector((x, y, 0))-q).normalized(); l.rotation_euler = ri.to_track_quat('-Z', 'Y').to_euler(); mi = q+ri*1.6; r3 = ri.to_track_quat('-Z', 'Y').to_euler(); D = 0
    for j in range(-3, 4): verdeckt(netz('G', [(j*.13-.012, -.6, 0), (j*.13+.012, -.6, 0), (j*.13+.012, .6, 0), (j*.13-.012, .6, 0)], [(0, 1, 2, 3)], schwarz, mi, r3)); verdeckt(netz('G', [(-.6, j*.13-.012, 0), (.6, j*.13-.012, 0), (.6, j*.13+.012, 0), (-.6, j*.13+.012, 0)], [(0, 1, 2, 3)], schwarz, mi, r3))
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (*hx(LICHT['himmel'][0]), 1); bg.inputs[1].default_value = LICHT['himmel'][1]*4
vl = sc.view_layers[0]; vl.use_pass_diffuse_color = vl.use_pass_glossy_color = vl.use_pass_normal = vl.use_pass_z = vl.use_pass_ambient_occlusion = True; w.light_settings.distance = 1.0
sc.render.compositor_device = 'CPU'; ng = bpy.data.node_groups.new('C', 'CompositorNodeTree'); sc.compositing_node_group = ng; rl = ng.nodes.new('CompositorNodeRLayers'); rl.scene = sc; fo = ng.nodes.new('CompositorNodeOutputFile'); fo.format.media_type = 'MULTI_LAYER_IMAGE'; fo.format.color_depth = '32'; fo.directory = WERK; fo.file_name = ORT
for n in ('Image', 'Diffuse Color', 'Glossy Color', 'Normal', 'Depth', 'Ambient Occlusion'): fo.file_output_items.new('RGBA', n)
for i, n in enumerate(('Image', 'Diffuse Color', 'Glossy Color', 'Normal', 'Depth', 'Ambient Occlusion')): ng.links.new(rl.outputs[n], fo.inputs[i])
bpy.ops.render.render()

# --- Ausgabe
K = {k: v.pixels for t in OpenEXR.File(f'{WERK}/{ORT}.exr', separate_channels=True).parts for k, v in t.channels.items()}; print(sorted(K)); hol = lambda n: np.stack([K[f'{n}.{c}'] for c in 'RGB'], -1).astype(np.float32)
m = hol('Image'); al = hol('Diffuse Color')+hol('Glossy Color')*.35; no = hol('Normal'); z = 12-hol('Depth')[..., 0]; ao = hol('Ambient Occlusion')[..., 0]; print('Licht', m.mean(), np.percentile(m, 99), 'Höhe', z.min(), np.percentile(z, 99), 'AO', ao.mean())
f = lambda c: np.clip(c, 0, 1)**(1/2.2); aus = lambda n, a, q: cv2.imwrite(f'{ZIEL}/weg_{ORT}_{n}.webp', (np.clip(a, 0, 1)*255+.5).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q])
m = m/np.percentile(m, 99.3); aus('m', f(m/(1+m*.25)*1.25), 82); al = al*(ao[..., None]**1.2); aus('c', f(al/np.percentile(al, 99.5)), 80); aus('n', np.stack([no[..., 0]*.5+.5, no[..., 1]*.5+.5, np.clip((z+.5)/2.5, 0, 1)], -1), 90)
if FLAMMEN: import json; json.dump([k for k in FLAMMEN if 0 < k[0] < 1920 and 0 < k[1] < 1080], open(f'{ZIEL}/weg_{ORT}.json', 'w'))
