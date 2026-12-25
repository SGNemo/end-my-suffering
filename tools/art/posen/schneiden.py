"""Schneidet ein Posenblatt (vier Posen auf Grau) in freigestellte Einzelbilder. Nichts wird nachgezeichnet.
python3 schneiden.py <bild> <name> <ausgabe> [breit] [spiegeln]   schreibt <ausgabe>/<name>_1.png … _4.png und <name>_uebersicht.jpg
breit: zwei Posen oben, zwei unten (Tiere). Ohne Angabe entscheidet die Lage der Figuren. spiegeln: Figur schaut im Blatt falsch herum.
Braucht numpy, scipy, opencv."""
import cv2, os, sys, numpy as np
from scipy import ndimage as nd

def freistellen(b):
    """Deckkraft und Farbe ohne grauen Saum. Der Hintergrund darf leicht verlaufen oder rauschen: Er wird aus dem Rand geschätzt."""
    f = b.astype('f'); h, w = f.shape[:2]; r = max(6, w // 120)
    # Hintergrund als Fläche zweiten Grades durch die Punkte am Rand, Ausreißer (Figur am Rand, Wasserzeichen) fliegen raus
    y, x = np.mgrid[:h, :w]; u, v = x / w - .5, y / h - .5; M = np.dstack([np.ones_like(u), u, v, u * u, v * v, u * v]); rand = np.zeros((h, w), bool); rand[:r] = rand[-r:] = True; rand[:, :r] = rand[:, -r:] = True
    P, Q = M[rand], f[rand]; gut = np.abs(Q - np.median(Q, 0)).max(1) < 30
    for _ in range(3): K = np.linalg.lstsq(P[gut], Q[gut], rcond=None)[0]; gut = np.abs(Q - P @ K).max(1) < 14
    bg = (M @ K).astype('f'); d = np.sqrt(((cv2.GaussianBlur(f, (0, 0), .7) - bg) ** 2).sum(2)); rausch = max(4., float(np.percentile(d[rand], 80)))
    frei = d < rausch * 1.5 + 8; L, n = nd.label(frei); g = np.bincount(L.ravel()); am = np.zeros(n + 1, bool); am[np.unique(np.concatenate([L[0], L[-1], L[:, 0], L[:, -1]]))] = True
    streng = nd.mean(d, L, np.arange(n + 1)); innen = (g > w * h * 6e-5) & (streng < rausch * .7 + 3)  # Löcher: zwischen Arm und Körper, in der Laterne
    am |= innen; am[0] = False; hinten = am[L]; vorn = nd.binary_opening(~hinten, iterations=1) | (~hinten & (d > 60))
    nah = nd.distance_transform_edt(vorn); a = np.where(nah > 2.2, 1, np.clip((d - rausch) / 60, 0, 1) * vorn).astype('f')
    rein = nah > 2.8; ort = nd.distance_transform_edt(~rein, return_distances=False, return_indices=True); innenfarbe = f[ort[0], ort[1]]
    c = np.where((a > .98)[..., None], f, np.clip((f - bg * (1 - a[..., None])) / np.maximum(a, .25)[..., None], 0, 255)); weich = np.clip(a, 0, 1)[..., None]; c = np.where((nah <= 2.2)[..., None], c * weich + innenfarbe * (1 - weich), c)
    return np.dstack([c, a * 255]).clip(0, 255).astype('u1')

def naht(a, x0, x1):
    """Der Weg von oben nach unten zwischen x0 und x1, der am wenigsten Figur zerschneidet."""
    k = a[:, x0:x1].astype('f') / 255 + 1e-3; k += np.abs(np.linspace(-1, 1, k.shape[1])) * 1e-3; s = k.copy(); h, w = k.shape
    for y in range(1, h): s[y] += np.minimum(s[y - 1], np.minimum(np.r_[9e9, s[y - 1, :-1]], np.r_[s[y - 1, 1:], 9e9]))
    x = int(s[-1].argmin()); weg = np.zeros(h, int); schnitt = 0
    for y in range(h - 1, -1, -1):
        weg[y] = x + x0; schnitt += a[y, x + x0] > 60
        if y: l = max(0, x - 1); x = l + int(s[y - 1, l:x + 2].argmin())
    return weg, schnitt

def notschnitt(q, breit):
    """Figuren berühren sich: entlang der schmalsten Stellen trennen."""
    h, w = q.shape[:2]; a = q[..., 3]; X = np.arange(w)[None]; Y = np.arange(h)[:, None]; aus = []
    if breit:
        o, s = naht(a.T, int(.4 * h), int(.6 * h)); reihen = [Y < o[None], Y >= o[None]]; print('Trennlinie waagerecht, zerschnitten:', s, 'Punkte')
        for r in reihen: v, s = naht(np.where(r, a, 0), int(.36 * w), int(.64 * w)); print('Trennlinie, zerschnitten:', s, 'Punkte'); aus += [r & (X < v[:, None]), r & (X >= v[:, None])]
    else:
        g = [np.zeros(h, int)]
        for i in (1, 2, 3): v, s = naht(a, int((i / 4 - .09) * w), int((i / 4 + .09) * w)); print('Trennlinie, zerschnitten:', s, 'Punkte'); g.append(v)
        g.append(np.full(h, w)); aus = [(X >= g[i][:, None]) & (X < g[i + 1][:, None]) for i in range(4)]
    T = []
    for r in aus:  # Reste der Nachbarn, die über die Linie ragen, fallen weg
        z = np.where(r, a, 0); L, n = nd.label(z > 60); g = np.bincount(L.ravel()); g[0] = 0; weg = (g > 0) & (g < .012 * g.max()); T.append(np.dstack([q[..., :3], np.where(weg[L], 0, z)]))
    return T

def teilen(q, breit=None):
    """Sortiert alles Sichtbare den vier Figuren zu. Lose Teile (Münze, Kettenglied, Flamme) gehen an die nächste Figur."""
    h, w = q.shape[:2]; m = q[..., 3] > 60; L, n = nd.label(nd.binary_dilation(m, iterations=max(1, w // 700)))
    if not n: raise SystemExit('Keine Figur gefunden, ist der Hintergrund einfarbig?')
    g = np.bincount(L.ravel(), m.ravel().astype(float)); g[0] = 0; S = nd.find_objects(L); O = np.argsort(-g)[:4]; gross = [int(i) for i in O if g[i] > .16 * g[O[0]]]
    if len(gross) < 4: print(f'ACHTUNG: nur {len(gross)} getrennte Figuren, trenne an den schmalsten Stellen. Übersicht prüfen, notfalls TEILE="x1,x2,x3" (0 bis 1)'); return notschnitt(q, bool(breit))
    fuenf = np.sort(g)[-5] if n >= 5 else 0
    if fuenf > .3 * g[gross[3]]: print('ACHTUNG: mehr als vier große Teile, Ergebnis prüfen')
    mitte = {i: ((S[i - 1][1].start + S[i - 1][1].stop) / 2 / w, (S[i - 1][0].start + S[i - 1][0].stop) / 2 / h) for i in gross}
    if breit is None: ys = sorted(v[1] for v in mitte.values()); breit = ys[2] - ys[1] > .25
    folge = sorted(gross, key=lambda i: (mitte[i][1] > .5, mitte[i][0]) if breit else mitte[i][0])
    zu = np.zeros(n + 1, int)
    for k, i in enumerate(folge): zu[i] = k + 1
    D = np.stack([nd.distance_transform_edt(L != i) for i in folge]) if n > 4 else None
    for i in range(1, n + 1):
        if zu[i] or g[i] < 12: continue
        y, x = S[i - 1]; 
        if x.start > .9 * w and y.start > .86 * h and g[i] < .03 * g[gross[0]]: print('Wasserzeichen unten rechts entfernt'); continue
        e = np.array([d[L == i].min() for d in D]); k = int(e.argmin())
        if e[k] < .12 * w: zu[i] = k + 1
    Z = zu[L]; return [np.dstack([q[..., :3], np.where(Z == k + 1, q[..., 3], 0)]) for k in range(4)]

def schneide(b, breit=None, spiegeln=False):
    q = freistellen(b); t = os.environ.get('TEILE'); h, w = q.shape[:2]
    if t: x = [0, *[int(float(v) * w) for v in t.split(',')], w]; T = [np.dstack([q[..., :3], np.where((np.arange(w) >= x[i]) & (np.arange(w) < x[i + 1]), q[..., 3], 0)]) for i in range(len(x) - 1)]
    else: T = teilen(q, breit)
    aus = []
    for p in T:
        y, x = np.where(p[..., 3] > 40); p = p[max(0, y.min() - 3):y.max() + 4, max(0, x.min() - 3):x.max() + 4]; aus.append(p[:, ::-1].copy() if spiegeln else p)
    return aus

def uebersicht(T, pfad):
    H = 520; r = []
    for p in T:
        k = min(H / p.shape[0], 620 / p.shape[1]); p = cv2.resize(p, None, fx=k, fy=k, interpolation=cv2.INTER_AREA).astype('f'); z = np.zeros((H + 20, p.shape[1] + 30, 3), 'f'); m = z.shape[1] // 2; z[:, :m] = (60, 40, 150); z[:, m:] = (22, 16, 12); y = H + 10 - p.shape[0]; a = p[..., 3:] / 255; z[y:y + p.shape[0], 15:15 + p.shape[1]] = z[y:y + p.shape[0], 15:15 + p.shape[1]] * (1 - a) + p[..., :3] * a; r.append(z)
    cv2.imwrite(pfad, np.hstack(r).astype('u1'), [cv2.IMWRITE_JPEG_QUALITY, 90])

if __name__ == '__main__':
    bild, name, aus = sys.argv[1:4]; os.makedirs(aus, exist_ok=True); T = schneide(cv2.imread(bild), True if 'breit' in sys.argv else None, 'spiegeln' in sys.argv)
    for i, p in enumerate(T): cv2.imwrite(f'{aus}/{name}_{i + 1}.png', p)
    uebersicht(T, f'{aus}/{name}_uebersicht.jpg'); print(name, [p.shape[1::-1] for p in T])
