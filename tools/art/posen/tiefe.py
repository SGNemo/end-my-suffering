"""Räumliche Tiefe zu jeder Pose: Aus den Zeichnungen des Auftraggebers werden plastische Körper (`bossblatt.ts` baut daraus das Netz).
python3 tiefe.py <boss,…|alle> <modell.onnx>     schreibt in halber Größe assets/p_blatt_<boss>_z.webp (hell = nah, oben die Zeichnung, darunter was hinter ihren vorderen Teilen liegt) und _h.webp (dessen Farbe), passend zu p_blatt_<boss>.webp.
Modell: Depth Anything V2 Small (Apache 2.0), https://github.com/fabio-sim/Depth-Anything-ONNX/releases/download/v2.0.0/depth_anything_v2_vits.onnx, `pip install onnxruntime opencv-python-headless scipy`."""
import sys, os, json, cv2, numpy as np, onnxruntime as ort
from scipy import ndimage as nd
R = os.path.dirname(os.path.abspath(__file__)) + '/../../../'; s = ort.InferenceSession(sys.argv[2]); M, S = np.array([.485, .456, .406]), np.array([.229, .224, .225])
ANG = json.load(open(R + 'tools/art/posen/boss.json'))
for n_, v_ in [x for z in ('ablauf', 'ruhe') for x in json.load(open(R + f'tools/art/posen/{z}.json')).items()]: ANG[n_]['still'] = {**ANG[n_].get('still', {}), **v_.get('still', {})}
def duenn(p, t, r):
    """Schnüre und Finger sind für die Schätzung zu dünn: Ihre Tiefe springt und das Netz zerreißt sie in Stücke. Sie bekommen die weich gemittelte Tiefe ihrer Umgebung (`duenn` in boss.json: Breite in Punkten des Blatts)."""
    a = (p[..., 3] > 60).astype('u1'); k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2); m = a & ~cv2.morphologyEx(a, cv2.MORPH_OPEN, k); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((2, 2), 'u1')); g = a.astype('f'); q = cv2.GaussianBlur(t * g, (0, 0), r * 1.6) / np.maximum(cv2.GaussianBlur(g, (0, 0), r * 1.6), 1e-4)
    w = np.clip(cv2.GaussianBlur(cv2.dilate(m, np.ones((7, 7), 'u1')).astype('f'), (0, 0), 3) * 1.5, 0, 1); return t * (1 - w) + q * w
def kopfglatt(p, t, q, f):
    """Strähnen vor dem Gesicht reißen beim Drehen Löcher: Rund um die Augen wird die Tiefe weich, der Kopf dreht sich dann als Ganzes."""
    if not q['auge']: return t # Hand oder Stiefel allein: kein Kopf
    cx, cy = np.mean([v[:2] for v in q['auge']], 0) * f + q['fuss']; Y, X = np.mgrid[:t.shape[0], :t.shape[1]]; w = np.clip((58 * f - np.hypot(X - cx, Y - cy)) / (16 * f), 0, 1).astype('f'); g = (p[..., 3] > 60).astype('f'); b = lambda u, r: cv2.GaussianBlur(u * g, (0, 0), r) / np.maximum(cv2.GaussianBlur(g, (0, 0), r), 1e-3); return t * (1 - w) + b(t, 9 * f) * w
def schaetze(p):
    q = cv2.resize(p, (518, 518), interpolation=cv2.INTER_AREA)[..., ::-1] / 255.; return cv2.resize(s.run(None, {s.get_inputs()[0].name: ((q - M) / S).transpose(2, 0, 1)[None].astype('f')})[0][0], p.shape[1::-1], interpolation=cv2.INTER_CUBIC)
def tiefe(p):
    """p: BGRA einer Pose. Zweimal geschätzt (auch gespiegelt), das hebt Fehler auf."""
    h, w = p.shape[:2]; n = int(max(h, w) * 1.12); y, x = (n - h) // 2, (n - w) // 2; g = np.full((n, n, 3), 128, 'f'); a = p[..., 3:] / 255.; g[y:y + h, x:x + w] = p[..., :3] * a + 128 * (1 - a)
    g = (np.clip(g / 255, 0, 1) ** .72 * 255).astype('u1'); t = (schaetze(g) + schaetze(g[:, ::-1])[:, ::-1])[y:y + h, x:x + w] / 2; innen = p[..., 3] > 160; kern = nd.binary_erosion(innen, iterations=3); u, o = np.percentile(t[kern], [1, 99]); t = np.clip((t - u) / (o - u), 0, 1)
    # Am Umriss mischt sich der Grund hinein: Werte aus dem Inneren nach außen ziehen
    i = nd.distance_transform_edt(~kern, return_distances=False, return_indices=True); t = t[i[0], i[1]]; r = nd.distance_transform_edt(innen); rund = np.sqrt(np.clip(1 - (1 - np.clip(r / (h * .035), 0, 1)) ** 2, 0, 1)); t = (t * .94 - .05 * (1 - rund) + .05).astype('f'); return schaerfe(schaerfe(schaerfe(t), 4), 3)
def schaerfe(t, r=5):
    """Sprünge in der Tiefe auf eine Kante zusammenziehen: Jeder Punkt gehört entweder zum Vorderen oder zum Hinteren."""
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2); u, o = cv2.erode(t, k), cv2.dilate(t, k); m = (u + o) / 2; hart = np.where(t > m, cv2.erode(o, k), cv2.dilate(u, k)); hart = np.clip(hart, u, o); w = np.clip((o - u - .04) / .025, 0, 1); return cv2.GaussianBlur(t, (0, 0), 1.2) * (1 - w) + np.where(t > m, np.maximum(t, hart * .5 + o * .5), np.minimum(t, hart * .5 + u * .5)) * w
def schaele(p, t, hoch):
    """Nimmt ab, was dicht vor etwas anderem steht (Arm, Stab, Strähnen, Rand des Körpers vor den Flügeln). Gibt zurück: Maske und Tiefe dieses Vorderen, dann Farbe und Tiefe des Rests mit gefüllter Lücke."""
    r = max(6, int(hoch * .055)); a = p[..., 3] > 120; k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)); lo, hi = cv2.erode(np.where(a, t, 9.).astype('f'), k), cv2.dilate(np.where(a, t, -9.).astype('f'), k); kante = a & (hi - lo > .10) & (t < (hi + lo) / 2) # untere Seite eines Sprungs
    q = cv2.resize(np.where(kante, t, 9.).astype('f'), None, fx=.5, fy=.5, interpolation=cv2.INTER_NEAREST); u = cv2.resize(cv2.erode(q, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r + 1, r + 1))), t.shape[::-1])
    vorn = a & (t - u > .09); vorn = cv2.morphologyEx(vorn.astype('u1'), cv2.MORPH_OPEN, np.ones((3, 3), 'u1')); n, L, st, _ = cv2.connectedComponentsWithStats(vorn); vorn = np.isin(L, [k for k in range(1, n) if st[k, 4] > 60]); rest = a & ~cv2.dilate(vorn.astype('u1'), np.ones((7, 7), 'u1')).astype(bool)
    if not vorn.any() or not rest.any(): return np.zeros(t.shape, 'f'), t, p, t
    # Reste, die nur noch lose dastehen (Stabstücke vor leerem Grund), gehören auch nach vorn
    n, L, st, _ = cv2.connectedComponentsWithStats(rest.astype('u1')); klein = np.isin(L, [k for k in range(1, n) if st[k, 4] < .06 * a.sum() and t[L == k].mean() > np.median(t[a]) + .12 or st[k, 4] < 40]); rest &= ~klein
    if not rest.any(): return np.zeros(t.shape, 'f'), t, p, t
    f = a & ~rest; f = cv2.dilate(f.astype('u1'), np.ones((5, 5), 'u1')) > 0; quelle = rest & ~cv2.dilate(f.astype('u1'), np.ones((5, 5), 'u1')).astype(bool); quelle = quelle if quelle.any() else rest
    # Lücke füllen: weiches Mittel der Umgebung über mehrere Weiten, grelle Stellen (Augen, Lichter) zählen nicht mit
    hsv = cv2.cvtColor(p[..., :3], cv2.COLOR_BGR2HSV); g = (quelle & ~((hsv[..., 1] > 120) & (hsv[..., 2] > 130))).astype('f'); g = g if g.any() else quelle.astype('f'); c = np.zeros(p.shape[:2] + (3,), 'f'); d = np.zeros(t.shape, 'f'); w = np.zeros(t.shape, 'f')
    for s_ in (4, 10, 24, 60):
        W = cv2.GaussianBlur(g, (0, 0), s_); k = np.clip(W * 6, 0, 1) * (1 - w); c += cv2.GaussianBlur(p[..., :3].astype('f') * g[..., None], (0, 0), s_) / np.maximum(W, 1e-5)[..., None] * k[..., None]; W2 = cv2.GaussianBlur(quelle.astype('f'), (0, 0), s_); d += cv2.GaussianBlur(np.where(quelle, t, 0).astype('f'), (0, 0), s_) / np.maximum(W2, 1e-5) * k; w += k
    j = nd.distance_transform_edt(g < .5, return_distances=False, return_indices=True); c += p[..., :3][j[0], j[1]] * (1 - w)[..., None]
    j = nd.distance_transform_edt(~quelle, return_distances=False, return_indices=True); d += t[j[0], j[1]] * (1 - w)
    # die Füllung liegt im Schatten: nie greller als die Figur im Mittel, sonst blutet ein leuchtendes Auge in die Lücke
    H = cv2.cvtColor(np.clip(c, 0, 255).astype('u1'), cv2.COLOR_BGR2HSV); H[..., 1] = np.minimum(H[..., 1], 90); H[..., 2] = np.minimum(H[..., 2], np.percentile(hsv[..., 2][a], 60)) * .6; c = cv2.cvtColor(H, cv2.COLOR_HSV2BGR).astype('f')
    m = cv2.GaussianBlur(f.astype('f'), (0, 0), 1.5); m[f] = 1; c = np.where(a[..., None] | f[..., None], c * m[..., None] + p[..., :3] * (1 - m[..., None]), p[..., :3]).clip(0, 255).astype('u1'); d = np.where(f, d, t)
    # Umriss dahinter: alles außer dünnen Teilen vor leerem Grund. Immer ein Stück hinter der Zeichnung, sonst deckt es sie zu
    A = (rest | cv2.morphologyEx(a.astype('u1'), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (max(9, int(hoch * .05)) | 1,) * 2)).astype(bool) & (nd.distance_transform_edt(~rest) < hoch * .045)).astype('u1') * 255; d = np.where(f & a, np.minimum(d, t - .05), d - .01).clip(0, 1)
    return None, None, np.dstack([c, cv2.GaussianBlur(cv2.medianBlur(A, 5), (0, 0), 1)]), d.astype('f')
def ruhig(t, a, q, f, k, kopf):
    """`flach` in boss.json, [Anteil, Kopfradius]: flachere Tiefe und ein geglätteter Kopf. Für Figuren, bei denen Haar, Gesicht oder dünne Ärmel sonst beim Drehen aufreißen."""
    m = a.astype('f'); w = cv2.GaussianBlur(m, (0, 0), 7 * f); g = cv2.GaussianBlur(t * m, (0, 0), 7 * f) / np.maximum(w, 1e-3); X, Y = q['ort'].get('haar2', q['auge'][0] if q['auge'] else [0, -240])[:2]; y, x = np.mgrid[:t.shape[0], :t.shape[1]]; d = np.hypot(x - q['fuss'][0] - (X + 5) * f, y - q['fuss'][1] - (Y + 12) * f) / f
    u = np.clip((kopf - d) / 6, 0, 1); t = t * (1 - u) + g * u; return (.5 + (t - .5) * k).astype('f')
def still(t, a, f, k):
    """`still` in boss.json, {Pose: Anteil}: eine einzelne Pose mit weich gemittelter, flacher Tiefe. Für Räder, Speichen und verschränkte Arme, in denen sich die Schätzung verirrt und das Netz Löcher reißt."""
    m = a.astype('f'); w = cv2.GaussianBlur(m, (0, 0), 14 * f); g = cv2.GaussianBlur(t * m, (0, 0), 14 * f) / np.maximum(w, 1e-3); c = float(np.median(g[a])); return (c + (np.where(w > 1e-3, g, c) - c) * k).astype('f')
FL = {n: v['flach'] for n, v in json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/boss.json')).items() if 'flach' in v}
for n in (sorted(f[:-5] for f in os.listdir(R + 'src/game/blatt')) if sys.argv[1] == 'alle' else sys.argv[1].split(',')):
    B = json.load(open(R + f'src/game/blatt/{n}.json')); C = cv2.imread(R + f'assets/p_blatt_{n}.webp', -1); F_ = [np.zeros(C.shape[:2], 'f') for _ in range(2)]; HC = np.zeros_like(C)
    for k, q in B['posen'].items():
        x, y, w, h = q['r']; f = B['fein']; T = tiefe(C[y:y + h, x:x + w]); D_ = ANG.get(n, {}).get('duenn'); T = kopfglatt(C[y:y + h, x:x + w], duenn(C[y:y + h, x:x + w], T, D_), q, f).astype('f') if D_ else T; T = ruhig(T, C[y:y + h, x:x + w, 3] > 160, q, f, *FL[n]) if n in FL else T; T = still(T, C[y:y + h, x:x + w, 3] > 160, f, ANG[n]['still'][k]) if k in ANG.get(n, {}).get('still', {}) else T; ry = lambda v: min(h - 1, max(0, int(q['fuss'][1] + v[1] * f))); rx = lambda v: min(w - 1, max(0, int(q['fuss'][0] + v[0] * f))); an = lambda v, r=2: round(float(np.median(T[max(0, ry(v) - r):ry(v) + r + 1, max(0, rx(v) - r):rx(v) + r + 1])), 3)  # ein Ort knapp neben dem Ausschnitt nimmt den Rand
        # Zwei Lagen: die Zeichnung selbst und was hinter ihren vorderen Teilen liegt. _z: oben Tiefe der Zeichnung, unten Tiefe dahinter. _h: Farbe dahinter.
        _, _, HC[y:y + h, x:x + w], t2 = schaele(C[y:y + h, x:x + w], T, B['posen'].get('k1', B['posen'].get('k0'))['r'][3]); F_[0][y:y + h, x:x + w] = T; F_[1][y:y + h, x:x + w] = t2
        # Drehachse: Tiefe und Mitte des Rumpfs. Orte und Augen bekommen ihre Tiefe als dritte Zahl.
        fy = int(q['fuss'][1]); a = C[y:y + h, x:x + w, 3] > 128; b = slice(max(0, int(fy * .25)), max(8, int(fy * .8))); X = np.arange(w)[None] - q['fuss'][0]; m = a[b] & (np.abs(X) < 60 * f); q['achse'] = [round(float(np.median(np.broadcast_to(X, m.shape)[m]) / f), 1), round(float(np.median(T[b][m])), 3)]
        q['auge'] = [[*v[:2], an(v)] for v in q['auge']]; q['ort'] = {o: [*v[:2], an(v)] for o, v in q['ort'].items()}
    json.dump(B, open(R + f'src/game/blatt/{n}.json', 'w'), separators=(',', ':')); halb = lambda q: cv2.resize(q, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); cv2.imwrite(R + f'assets/p_blatt_{n}_h.webp', halb(HC), [cv2.IMWRITE_WEBP_QUALITY, 80]); z = np.vstack([q[::2, ::2] for q in F_]); cv2.imwrite(R + f'assets/p_blatt_{n}_z.webp', (z.clip(0, 1) * 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 98]); print(n, z.shape, os.path.getsize(R + f'assets/p_blatt_{n}_z.webp') // 1024, 'KB')
