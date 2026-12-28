"""Baut aus Kampf-, Dreh- und Reaktionsblatt eines Bosses die gezeichneten Posen für den Kampf (`src/game/bossblatt.ts`). Nur ausschneiden, nichts nachzeichnen.
python3 boss.py <tod|hexe|zahnfee|gloeckner|koenigin|altwolf> <ordner der bilder>     PROBE=<ordner> schreibt dazu je Pose ein Raster zum Ablesen der Orte in B. DAZU=ablauf oder DAZU=ruhe hängt nur die Posen dieses Blatts an ein fertiges an.
Schreibt assets/p_blatt_<boss>.webp (Farbe), p_blatt_<boss>_f.webp (R, G: Richtung der Flächen für das Licht, B: wie stark ein Punkt weht) und src/game/blatt/<boss>.json."""
import cv2, json, os, sys, numpy as np
from scipy import ndimage as nd
from schneiden import freistellen, teilen
os.environ['FREI'] = 'hart'  # kein Leuchtsaum: Er frisst silbernes Haar und Stahl an, Schein nehmen 'rot' und 'weiss'
R = os.path.dirname(os.path.abspath(__file__)) + '/../../../'; LUFT = 10
st = lambda a, b, x: (lambda q: q * q * (3 - 2 * q))(np.clip((x - a) / (b - a), 0, 1))
# hoch: Höhe der Ruhepose ohne Stab in Kampfpunkten. trenn: Linien, an denen sich zwei Figuren berühren (Kampfblatt, x0,y0,x1,y1).
# breit: zwei Posen oben, zwei unten. tier: Graues Fell bleibt ganz, nur `weich` ([von, bis, breite], die Rute) biegt sich.
# je Pose (Orte in Bildpunkten des Ausschnitts): fuss, kopf (oben), auge [links, rechts], stab [von, bis] (bleibt steif), ort: weitere benannte Stellen, glied: lose Glieder, die das Spiel einzeln dreht (Gelenk x, y, Ende x, y, halbe Breite), nur wo ringsum frei ist
B = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/boss.json'))
for n_, v_ in [x for z in ('ablauf', 'ruhe') for x in json.load(open(os.path.dirname(os.path.abspath(__file__)) + f'/{z}.json')).items()]:  # Gehen und Ausschwingen (Blatt `ablauf`), zweite Ruhe und Drohen (`ruhe`) stehen für sich, gleicher Aufbau
    for s_, w_ in v_.items(): B[n_][s_] = {**B[n_].get(s_, {}), **w_} if isinstance(w_, dict) else B[n_].get(s_, []) + w_

def taschen(p, bg, wo):
    """Graue Reste, die von der Figur umschlossen sind (Ring am Stab, Risse im Umhang). wo: Kästen oder 'alle'. Silbernes Haar ist fast so grau wie der Grund, deshalb nie blind überall."""
    c = p[..., :3].astype('f'); d = np.abs(cv2.GaussianBlur(c, (0, 0), .8) - bg).max(2); m = (d < 15) & (c.max(2) - c.min(2) < 12) & (p[..., 3] > 0)
    if wo != 'alle':
        k = np.zeros_like(m)
        for x0, y0, x1, y1 in wo: k[y0:y1, x0:x1] = True
        m &= k
    L, n = nd.label(m); g = np.bincount(L.ravel()); weg = g > 14 * (p.shape[0] / 640) ** 2; weg[0] = False; w = cv2.dilate(weg[L].astype('u1'), np.ones((3, 3), 'u1')); w = cv2.GaussianBlur(w.astype('f'), (0, 0), .7); p = p.copy(); p[..., 3] = (p[..., 3] * (1 - np.clip(w * 1.15, 0, 1))).astype('u1'); return p

def dicht(p, wo):
    """Graues Fell oder Metall, das fast wie der Grund aussieht und beim Freistellen ein Loch bekam: In diesen Kästen bleibt es unverändert aus dem Blatt stehen."""
    p = p.copy()
    for x0, y0, x1, y1 in wo: p[y0:y1, x0:x1, 3] = 255
    return p

def glanz(p, bg, wo):
    """Schein einer Flamme oder leuchtender Splitter: So deckend, wie er sich vom grauen Grund abhebt."""
    p = p.copy()
    for x0, y0, x1, y1 in wo: q = p[y0:y1, x0:x1]; c = q[..., :3].astype('f'); d = c - bg; h = c.max(2) > 100; a = st(6, 95, np.abs(d).max(2)); f = np.clip(bg + d / np.maximum(a, .2)[..., None], 0, 255); q[..., :3] = np.where(h[..., None], f, c); q[..., 3] = np.where(h, np.minimum(q[..., 3], a * 255), q[..., 3])
    return p

def dunst(p, bg, wo, art, saat=()):
    """Glatte, umrisslose Flächen am Rand der Figur. art 'schatten': gemalter Bodenschatten fällt weg (das Spiel wirft einen echten). 'rot' oder 'weiss': Schein, so deckend, wie er sich vom Grau abhebt. saat: Kästen in eingeschlossenen Zwickeln, die auch dazugehören."""
    p = p.copy(); c = p[..., :3].astype('f'); w = cv2.GaussianBlur(c, (0, 0), 1.2); gl = cv2.GaussianBlur(np.abs(c - w).max(2), (0, 0), 1.5) < (5 if art == 'schatten' else 9); b, g, r = w[..., 0], w[..., 1], w[..., 2]; k = np.zeros(gl.shape, bool)
    for x0, y0, x1, y1 in wo: k[y0:y1, x0:x1] = True
    if art == 'schatten': m = (w.max(2) - w.min(2) < 9) & (g > 66) & (g < 126)
    elif art == 'rot': m = (np.abs(b - g) < 26) & (g > 70) & (g < 150) & (r > g - 4)
    else: m = (w.max(2) - w.min(2) < 34) & (g > 112) & (g < 215)
    m &= gl & k & (p[..., 3] > 0); m = nd.binary_opening(m, iterations=1); aussen = nd.binary_dilation(p[..., 3] < 60, iterations=7); L, n = nd.label(nd.binary_dilation(m, iterations=1)); am = np.zeros(n + 1, bool); am[np.unique(L[aussen & m])] = True; S = nd.find_objects(L); am[1:] |= np.array([art == 'rot' and q[1].stop - q[1].start > 70 for q in S], bool)
    for x0, y0, x1, y1 in saat: am[np.unique(L[y0:y1, x0:x1])] = True
    am[0] = False; m = nd.binary_dilation(am[L], iterations=2) & k & (g > 58)
    if art == 'schatten': u = cv2.GaussianBlur(m.astype('f'), (0, 0), .7); p[..., 3] = (p[..., 3] * (1 - np.clip(u * 1.3, 0, 1))).astype('u1'); return p
    a = np.clip((r - (g + b) / 2 - 4) / 118, 0, 1) if art == 'rot' else np.clip((g - 130) / 125, 0, 1); f = np.array([70, 52, 255] if art == 'rot' else [255, 250, 246], 'f'); hart = m & (a < .98); p[..., :3] = np.where(hart[..., None], f, c); p[..., 3] = np.where(hart, np.minimum(p[..., 3], a * 255), p[..., 3]); return p

def ohnehof(p, bg, wo):
    """Schwacher gemalter Schein auf dem Grau (Laterne, Krone) fällt ganz weg, das Spiel leuchtet selbst. Er ist glatt und hängt außen an der Figur; an der Tuschelinie hört er auf."""
    p = p.copy(); c = p[..., :3].astype('f'); w = cv2.GaussianBlur(c, (0, 0), 1); kante = np.abs(cv2.GaussianBlur(c, (0, 0), 2.2) - w).max(2); d = w - bg
    m = (kante < 7) & (np.abs(d).max(2) < 62) & (d.min(2) > -14); k = np.zeros(m.shape, bool)
    for x0, y0, x1, y1 in wo: k[y0:y1, x0:x1] = True
    m &= k; frei = p[..., 3] < 60; L, n = nd.label(m | frei); gross = np.bincount(L.ravel(), frei.ravel()) > 30; gross[0] = False; weg = gross[L] & k
    u = cv2.GaussianBlur(cv2.dilate(weg.astype('u1'), np.ones((5, 5), 'u1')).astype('f'), (0, 0), .8); p[..., 3] = np.where(k, p[..., 3] * (1 - np.clip(u * 1.1, 0, 1)), p[..., 3]).astype('u1'); return p

def nurgross(p):
    """Lose Ränder und Splitter um die Figur weglassen: Effekte zeichnet das Spiel echt."""
    L, n = nd.label(p[..., 3] > 40); g = np.bincount(L.ravel()); g[0] = 0; gut = np.isin(L, np.flatnonzero(g > .004 * p.shape[0] * p.shape[1])); p = p.copy(); p[..., 3] = np.where(cv2.dilate(gut.astype('u1'), np.ones((5, 5), 'u1')) > 0, p[..., 3], 0); return p

def ohneflamme(p, *rand):
    """Gemalte Flamme herausnehmen, im Spiel brennt dort eine echte. rand: Oberkante der Hand als Linienzug. Darüber wird es frei, darunter bekommt der helle Kern die dunkle Farbe der Hand."""
    p = p.copy(); y, x = np.mgrid[:p.shape[0], :p.shape[1]]; X = [q[0] for q in rand]; k = (x >= X[0]) & (x <= X[-1]) & (np.abs(y - rand[0][1]) < 110); oben = k & (y < np.interp(x, X, [q[1] for q in rand])); c = p[..., :3].astype('f')
    w = cv2.dilate((k & ~oben & (c[..., 2] > 165) & (c[..., 1] > 118)).astype('f'), np.ones((9, 9))); u = cv2.GaussianBlur(w, (0, 0), 2.5) * ~oben; p[..., :3] = (c * (1 - u[..., None]) + np.array([32, 38, 52]) * u[..., None]).astype('u1'); f = cv2.GaussianBlur(oben.astype('f'), (0, 0), .8) * k; p[..., 3] = (p[..., 3] * (1 - f)).astype('u1'); return p

def mitschein(q, b, bg, k, fest):
    """Gemalten Schein (Goldfaden, Sand, Sterne) durchsichtig machen, ohne die Figur anzufressen: nur wo die Farbe wirklich zwischen Grund und Gold liegt (Grün wächst mindestens k-mal so stark wie Rot, Haut tut das nicht) und außerhalb der Kästen `fest`."""
    os.environ['FREI'] = ''; s = freistellen(b); os.environ['FREI'] = 'hart'; d = cv2.GaussianBlur(b.astype('f'), (0, 0), 1) - bg; m = (s[..., 3] < q[..., 3]) & (d[..., 1] >= k * d[..., 2] - 4)
    for x0, y0, x1, y1 in fest: m[y0:y1, x0:x1] = False
    m = nd.binary_opening(m, iterations=1); return np.where(m[..., None], s, q)

def leuchtet(b, bg, ab):
    """Figur aus Licht mit gemaltem Schein auf Grau: Alles mit eigener Kontur wird deckend, der Schein fällt weg (das Spiel leuchtet selbst). Ab der Spalte `ab` verlischt sie: Dort ist jeder Punkt so deckend, wie er sich vom Grund abhebt, und das Grau darin wird herausgerechnet."""
    f = b.astype('f'); d = np.abs(cv2.GaussianBlur(f, (0, 0), .7) - bg).max(2); a = st(38, 66, d); L, n = nd.label(a < .5); g = np.bincount(L.ravel()); a[(g < 260)[L] & (L > 0)] = 1
    v = np.clip((d - 5) / 105, 0, 1); a = np.where(np.arange(b.shape[1])[None] >= ab, v, a); return np.dstack([np.clip(bg + (f - bg) / np.maximum(a, .16)[..., None], 0, 255), a * 255]).astype('u1')

def dunkelhaar(p, wo):
    """Überzählige goldene Strähnen in die Farbe des übrigen Haars bringen. wo: je Strähne ein Linienzug. Haut daneben bleibt, sie ist viel blasser als Gold."""
    p = p.copy(); m = np.zeros(p.shape[:2], 'u1')
    for v in wo: cv2.polylines(m, [np.array(v)], False, 255, 13)
    c = p[..., :3].astype('f'); b, g, r = c[..., 0], c[..., 1], c[..., 2]; k = cv2.dilate(st(.24, .36, (np.minimum(r, g * 1.25) - b) / np.maximum(r, 40)), np.ones((2, 2))) * cv2.GaussianBlur(m, (0, 0), 1) / 255
    p[..., :3] = (c * (1 - k[..., None]) + (c.mean(2) * .12 + 18)[..., None] * k[..., None]).clip(0, 255).astype('u1'); return p

def goldhaar(p, orte, dick=3):
    """Die verbliebenen goldenen Strähnen etwas breiter, sonst sind sie im Kampf nur einen halben Bildpunkt stark. orte: ein Punkt auf jeder Strähne."""
    p = p.copy(); c = p[..., :3].astype('f'); r = c[..., 2]; m = (np.minimum(r, c[..., 1] * 1.25) - c[..., 0] > .30 * r) & (r > 110) & (p[..., 3] > 200); L, n = nd.label(nd.binary_dilation(m, iterations=1)); g = np.bincount(L.ravel(), m.ravel().astype(float)); k = np.zeros_like(m)
    for x, y in orte:
        v = L[y - 14:y + 15, x - 14:x + 15].ravel(); v = v[v > 0]
        if len(v): k |= m & (L == max(set(v), key=lambda i: g[i]))
    k = nd.binary_closing(k, iterations=2); d = nd.distance_transform_edt(~k); w = cv2.GaussianBlur((k & m).astype('f'), (0, 0), 4)[..., None]; gold = cv2.GaussianBlur(c * (k & m)[..., None], (0, 0), 4) / np.maximum(w, 1e-4) * (1.16 - .15 * d[..., None]); u = np.clip(dick + .5 - d, 0, 1)[..., None]; p[..., :3] = (c * (1 - u) + np.where(k[..., None], np.maximum(c, gold), gold) * u).clip(0, 255).astype('u1'); p[..., 3] = np.maximum(p[..., 3], (u[..., 0] * 255)).astype('u1'); return p

def zwei(q):
    """Blatt mit zwei Figuren: Lose Teile gehören zur näheren."""
    m = q[..., 3] > 60; L, k = nd.label(nd.binary_dilation(m, iterations=3)); g = np.bincount(L.ravel(), m.ravel().astype(float)); g[0] = 0; a, b = sorted(np.argsort(-g)[:2], key=lambda i: nd.center_of_mass(L == i)[1]); naeher = nd.distance_transform_edt(L != a) <= nd.distance_transform_edt(L != b); klein = g[L] < 12
    return [np.dstack([q[..., :3], np.where(w & ~klein, q[..., 3], 0)]) for w in (naeher, ~naeher)]

def ausschnitt(p):
    y, x = np.where(p[..., 3] > 40); o, l = max(0, y.min() - 3), max(0, x.min() - 3); return p[o:y.max() + 4, l:x.max() + 4]

def kerzenschein(p, wo):
    """Der gemalte warme Schein um kleine Flammen fällt weg, die Flammen bleiben (das Spiel leuchtet selbst). wo: Kästen um die Krone."""
    if not wo: return p
    c = cv2.GaussianBlur(p[..., :3], (0, 0), 1).astype('f'); b, g, r = c[..., 0], c[..., 1], c[..., 2]; k = np.zeros(p.shape[:2], bool)
    for x0, y0, x1, y1 in wo: k[y0:y1, x0:x1] = True
    ruhig = cv2.GaussianBlur(np.abs(p[..., :3].astype('f') - cv2.GaussianBlur(p[..., :3].astype('f'), (0, 0), 1.6)).max(2), (0, 0), 1.2) < 7; m = k & (g > 100) & (g < 172) & (r > g - 5) & (r - b < 110) & (b > 70) & ruhig
    m = nd.binary_opening(m, iterations=1); L, n = nd.label(m); gr = np.bincount(L.ravel()); gr[0] = 0; m = nd.binary_dilation((gr > 60)[L], iterations=3) & (g > 95) & (g < 185) & (r - b < 125)
    u = cv2.GaussianBlur(m.astype('f'), (0, 0), .8); p = p.copy(); p[..., 3] = (p[..., 3] * (1 - np.clip(u * 1.2, 0, 1))).astype('u1'); return p

def blind(p, orte, r):
    """Gemalte Glut in den Augen der kleinen Schädel löschen: Das Spiel lässt sie selbst leuchten, je nachdem, wer gerade wach ist."""
    p = p.copy(); c = p[..., :3].astype('f'); y, x = np.mgrid[:p.shape[0], :p.shape[1]].astype('f'); satt = (c.max(2) - c.min(2)) / np.maximum(c.max(2), 1)
    for u, v in orte: d = np.hypot(x - u, y - v); m = np.maximum(st(r * .5, r * .3, d), st(r, r * .8, d) * st(.24, .36, satt)); m = np.clip(cv2.GaussianBlur(m.astype('f'), (0, 0), 1) * 1.3, 0, 1)[..., None]; c = c * (1 - m) + np.array([24, 28, 30], 'f') * m
    p[..., :3] = c.clip(0, 255); return p

def reihe(q, n):
    """n Figuren nebeneinander, von links nach rechts. Lose Teile gehen an die nächste Figur."""
    L, z = nd.label(nd.binary_dilation(q[..., 3] > 60, iterations=2)); g = np.bincount(L.ravel()); g[0] = 0; gross = np.argsort(-g)[:n]; S = nd.find_objects(L); gross = sorted(gross, key=lambda i: S[i - 1][1].start + S[i - 1][1].stop)
    if g[gross].min() < .3 * g.max(): raise SystemExit(f'Nicht {n} getrennte Figuren gefunden')
    nah = np.argmin(np.stack([nd.distance_transform_edt(L != i) for i in gross]), 0); zu = np.zeros(z + 1, int)
    for i in range(1, z + 1): zu[i] = gross.index(i) if i in gross else np.bincount(nah[S[i - 1]][L[S[i - 1]] == i]).argmax()
    return [np.dstack([q[..., :3], np.where((zu[L] == k) & (L > 0), q[..., 3], 0)]).astype('u1') for k in range(n)]

def neue(n):
    """DAZU=<blatt,…>: Nur die Posen dieser Blätter bauen und unten an das fertige Bild hängen. Alles andere bleibt stehen, wo es ist, samt allem, was spätere Skripte (`ton.py`, `kronen.py`, …) daran geändert haben."""
    w = os.environ.get('DAZU', '').split(','); N = {**B[n].get('paare', {}), **B[n].get('mehr', {})}; return w[0] and [k for b in w for k in N[b]]

def blaetter(n, ordner):
    P = {}; nur = neue(n)
    for blatt, namen in B[n]['paare'].items() if 'paare' in B[n] else (('kampf', ['k1', 'k2', 'k3', 'k4']),  # paare: Blätter mit nur zwei Posen, Name und Reihenfolge stehen in boss.json
         ('drehblatt', ['d1', 'd2', 'd3', 'd4']), ('reaktion', ['r1', 'r2', 'r3', 'r4']), ('paar', ['k1', 'k2']), ('hiebe', ['h1', 'h2', 'h3']), ('bewegung', ['b1', 'b2', 'b3']), ('moment', ['m1', 'm2', 'm3']), ('seite', ['s1', 's2']), ('angriff', ['a1', 'a2', 'a3', 'a4'][:B[n].get('zahl', 3)]), *B[n].get('mehr', {}).items()):  # mehr: weitere Blätter mit zwei Figuren, Namen von links nach rechts (Helden: l1 Rennen, l2 Bremsen, o1 Ausholen, o2 Ausschwingen, w1 Abwehren, w2 Ausweichen, t1 Ruhe, t2 Sieg; Bosse: Blatt `ablauf`, l1 Gehen oder Anlauf, l2 Ausschwingen nach dem Schlag). seite, angriff: große Posen im Dreiviertelprofil, liegen in SEITEN=<ordner>
        if B[n].get('zweier'): namen = namen[:2]  # neue Figuren: auf jedem Blatt genau zwei Posen
        if 'je' in B[n]: namen = namen[:B[n]['je']]  # Blätter mit nur zwei Figuren
        if blatt in B[n].get('anzahl', {}): namen = namen[:B[n]['anzahl'][blatt]]  # einzelne Blätter mit weniger Figuren als die übrigen dieser Figur
        datei = f"{os.environ.get('SEITEN', ordner) if blatt in ('seite', 'angriff') else ordner}/{n}_{B[n].get('datei', {}).get(blatt, blatt)}." + ('png' if blatt == 'paar' else 'jpg')
        if not os.path.exists(datei) or nur and namen[0] not in nur: continue
        if B[n].get('zuzweit'): namen = namen[:2]  # nur zwei Figuren je Blatt (Väterchen Frost)
        if 'je' in B[n]: namen = namen[:B[n]['je']]  # neuere Blätter zeigen nur zwei Figuren
        b = cv2.imread(datei); bg = np.median(b[:20].reshape(-1, 3), 0); q = leuchtet(b, bg, B[n]['licht'][blatt]) if 'licht' in B[n] else freistellen(b)
        for x0, y0, x1, y1 in B[n].get('echt', {}).get(blatt, []): q[y0:y1, x0:x1] = np.dstack([b[y0:y1, x0:x1], np.full((y1 - y0, x1 - x0), 255, 'u1')])  # graue Schatten auf der Haut, die wie der Grund aussehen: unverändert aus dem Blatt
        if 'schein' in B[n]: q = mitschein(q, b, bg, B[n]['schein'], B[n].get('fest', {}).get(blatt, []))
        for x0, y0, x1, y1 in B[n].get('trenn', []) if blatt == 'kampf' else []: cv2.line(z := q[..., 3].copy(), (x0, y0), (x1, y1), 0, 3); q[..., 3] = z
        for k, p in zip(namen, zwei(q) if len(namen) == 2 and blatt != 'paar' else teilen(q, B[n].get('breit', False)) if len(namen) == 4 else reihe(q, len(namen))):
            p = ausschnitt(p); H = B[n].get('loecher', {}); p = taschen(p, bg, H if H == 'alle' else H.get(k, [])); p = dicht(p, B[n].get('dicht', {}).get(k, [])); p = glanz(p, bg, B[n].get('glanz', {}).get(k, []))
            for x0, y0, x1, y1 in B[n].get('weg', {}).get(k, []): p[y0:y1, x0:x1, 3] = 0
            p = kerzenschein(p, B[n].get('kerzen', {}).get(k, []))
            for art in ('schatten', 'rot', 'weiss'): p = dunst(p, bg, W, art, B[n].get('innen', {}).get(k, []) if art == 'rot' else ()) if (W := B[n].get(art, {}).get(k)) else p
            if k in B[n].get('hof', {}): p = ohnehof(p, bg, B[n]['hof'][k])
            for x0, y0, x1, y1 in B[n].get('voll', {}).get(k, []): p[y0:y1, x0:x1, 3] = 255
            for v in B[n].get('flaeche', {}).get(k, []): p[..., 3] = np.maximum(p[..., 3], cv2.fillPoly(np.zeros(p.shape[:2], 'u1'), [np.array(v)], 255, cv2.LINE_AA))
            if B[n].get('lose'): p = nurgross(p)
            if k in B[n].get('flamme', {}): p = ohneflamme(p, *B[n]['flamme'][k])
            if k in B[n].get('schwarz', {}): p = dunkelhaar(p, B[n]['schwarz'][k]); p = goldhaar(p, [v for o, v in B[n]['posen'][k]['ort'].items() if o[:4] == 'haar'])
            if k in B[n].get('blind', {}): p = blind(p, [v for o, v in B[n]['posen'][k]['ort'].items() if o[0] == 's' and o[1].isdigit()], B[n]['blind'][k])
            if f := B[n].get('fell'): v = p[..., :3].astype('f') / 255; c = v.max(-1); g = np.clip((.20 - (c - v.min(-1))) / .10, 0, 1) * np.clip((c - .25) / .15, 0, 1); p[..., :3] = (v * (1 - (1 - f) * g)[..., None] * 255).astype('u1')  # graues Fell dunkler: Der Zeichner hebt Grau an, sonst wird es im Kampf weiß
            P[k] = p
    for k in B[n].get('posen', {}):  # schon freigestellt mitgeliefert (<boss>_<pose>.png)
        if os.path.exists(f'{ordner}/{n}_{k}.png') and (not nur or k in nur): P[k] = cv2.imread(f'{ordner}/{n}_{k}.png', cv2.IMREAD_UNCHANGED)
    return P

def richtung(p, h):
    """Wölbung aus dem Umriss, dazu die feine Zeichnung: Licht legt sich auf die runde Seite."""
    a = p[..., 3] / 255.; d = nd.distance_transform_edt(a > .5); r = h * .075; H = np.sqrt(np.clip(1 - (1 - np.clip(d / r, 0, 1)) ** 2, 0, 1)) * r
    g = cv2.cvtColor(p[..., :3], cv2.COLOR_BGR2GRAY).astype('f') * a.astype('f'); H = cv2.GaussianBlur(H.astype('f'), (0, 0), h * .006) + .10 * cv2.GaussianBlur(g, (0, 0), h * .004)
    gx, gy = cv2.Sobel(H, cv2.CV_32F, 1, 0) / 8, cv2.Sobel(H, cv2.CV_32F, 0, 1) / 8; l = np.sqrt(gx * gx + gy * gy + 1); return -gx / l, gy / l

def bauen(n, ordner):
    D = B[n]; os.environ['FREI'] = D.get('frei', 'hart,ganz' if D.get('tier') else 'hart'); FEIN = D.get('fein', 2.2); P = blaetter(n, ordner); probe = os.environ.get('PROBE'); nur = neue(n)
    if probe:
        for k, p in P.items():
            f = 1000 / p.shape[0]; w = cv2.resize(p, None, fx=f, fy=f); a = w[..., 3:] / 255.; z = (w[..., :3] * a + np.array([90, 60, 40]) * (1 - a)).astype('u1').copy(); s = 100 if p.shape[0] > 900 else 50
            for i in range(0, max(p.shape[:2]), s): cv2.line(z, (int(i * f), 0), (int(i * f), 999), (0, 200, 200), 1); cv2.line(z, (0, int(i * f)), (z.shape[1], int(i * f)), (0, 200, 200), 1); cv2.putText(z, str(i), (int(i * f) + 2, 12), 0, .4, (0, 255, 0), 1); cv2.putText(z, str(i), (2, int(i * f) - 2), 0, .4, (0, 255, 0), 1)
            cv2.imwrite(f'{probe}/{n}_{k}.png', z)
        if 'posen' not in D: return
    for ziel, quelle, kasten, an in [v for v in D.get('kopie', []) if v[0] in P and v[1] in P]:
        # Ein Teil, das im Blatt fehlt, unverändert aus einer anderen Pose derselben Figur übernehmen
        x0, y0, x1, y1 = kasten; t = P[quelle][y0:y1, x0:x1].astype('f'); z = P[ziel].astype('f'); X, Y = an; a = t[..., 3:] / 255; u = z[Y:Y + t.shape[0], X:X + t.shape[1]]; A = a + u[..., 3:] / 255 * (1 - a); u[..., :3] = (t[..., :3] * a + u[..., :3] * u[..., 3:] / 255 * (1 - a)) / np.maximum(A, .01); u[..., 3:] = A * 255; P[ziel] = z.clip(0, 255).astype('u1')
    if 'portraet' in D and not nur:  # Brustbild für Karte und Anzeige, unten weich auslaufend, mit einem Saum in seiner Farbe
        (x0, y0, x1, y1), f = D['portraet']; q = P['k1'][y0:y1, x0:x1].astype('f'); a = q[..., 3] / 255; saum = np.clip(cv2.GaussianBlur(a, (0, 0), 5) * 1.5, 0, 1) * .8; u = np.clip((len(q) - np.arange(len(q))) / 90, 0, 1)[:, None]
        r = np.dstack([q[..., :3] * a[..., None] + np.array(f[::-1], 'f') * (1 - a[..., None]), np.maximum(a, saum) * u * 255]).clip(0, 255).astype('u1'); k = 360 / len(r); cv2.imwrite(R + f'assets/p_{n}.webp', cv2.resize(r, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 90])
    q0 = D['posen'].get('k1') or D['posen']['k0']; m0 = D['hoch'] / (q0['fuss'][1] - q0['kopf'][1]); teile = []; aus = {}
    for k, q in D['posen'].items():
        if nur and k not in nur: continue
        ref = 's1' if k[0] == 's' else D.get('aref', 'a1'); ms = D['hoch'] * D.get(k[0] + 'mass', 1) / (D['posen'][ref]['fuss'][1] - D['posen'][ref]['kopf'][1]) if k[0] in 'sa' else 0
        m = ms if ms else (D['hochdreh'] if k[0] == 'd' and 'hochdreh' in D else D['hoch']) / (q['fuss'][1] - q['kopf'][1]) if k[0] == 'd' else m0 * (D.get('rmass', 1) if k[0] == 'r' else D.get('mass', {}).get(k, D.get('mass', {}).get(k[0], 1)))
        if 'hoch' in q: m = q['hoch'] / (q['fuss'][1] - q['kopf'][1])
        f = m * FEIN; p = P[k].astype('f'); a = p[..., 3:] / 255; h0, w0 = p.shape[:2]; W, H = round(w0 * f), round(h0 * f); in_ = cv2.INTER_AREA if f < 1 else cv2.INTER_CUBIC
        z = cv2.resize(np.dstack([p[..., :3] * a, a * 255]), (W, H), interpolation=in_).clip(0, 255); z[..., :3] /= np.maximum(z[..., 3:] / 255, .03); z = z.clip(0, 255).astype('u1')
        nx, ny = richtung(z, D['hoch'] * FEIN); y, x = np.mgrid[:H, :W].astype('f'); fx, fy = q['fuss'][0] * f, q['fuss'][1] * f; hh = D['hoch'] * FEIN; kx = q['kopf'][0] * f
        u = np.clip((fy - y) / hh, 0, 1.3); mitte = fx + (kx - fx) * np.clip(u, 0, 1); weit = np.abs(x - mitte) / hh; loc = st(.10, .42, weit) * (.35 + .65 * st(.0, .10, u)); saum = st(.42, .10, u) * .7 * st(.0, .10, u); weh = np.maximum(loc, saum)
        for (x0, y0), (x1, y1), breite in q.get('steif', []):  # Stab und Hand daran bleiben gerade
            ax, ay, bx, by = x0 * f, y0 * f, x1 * f, y1 * f; l = (bx - ax) ** 2 + (by - ay) ** 2; t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l, 0, 1); weh *= st(breite * f * .7, breite * f * 2.2, np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
        if D.get('tier'): weh = np.zeros_like(weh)  # Tiere: Nur was in weich steht (Rute), biegt sich, von der Wurzel zur Spitze immer mehr
        if 'kreis' in q: cx, cy, r = [v * f for v in q['kreis']]; weh = st(r, r * 2.6, np.hypot(x - cx, y - cy))  # Flamme: Das Gesicht steht still, je weiter weg, desto mehr weht sie
        for (x0, y0), (x1, y1), breite in q.get('weich', []):
            ax, ay, bx, by = x0 * f, y0 * f, x1 * f, y1 * f; t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1); weh = np.maximum(weh, st(0, 1, t) * st(breite * f * 1.3, breite * f * .7, np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))))
        weh = cv2.GaussianBlur(weh.astype('f'), (0, 0), hh * .02); teile.append((k, z, np.dstack([weh * 255, (ny * .5 + .5) * 255, (nx * .5 + .5) * 255]).clip(0, 255).astype('u1')))
        o = lambda v: [round((v[0] * f - fx) / FEIN, 1), round((v[1] * f - fy) / FEIN, 1)]
        aus[k] = dict(fuss=[round(fx, 1), round(fy, 1)], auge=[o(v) for v in q.get('auge', [])], ort={s: o(v) for s, v in q.get('ort', {}).items()}, **({'glied': {s: [*o(v[:2]), *o(v[2:4]), round(v[4] * m, 1)] for s, v in q['glied'].items()}} if 'glied' in q else {}))
    # Reihen packen
    breit = 2048; x = y = LUFT; hoch = 0; orte = []; alt = None
    if nur:  # unter die unterste Pose, die bleibt
        alt = json.load(open(R + f'src/game/blatt/{n}.json')); alt['posen'] = {k: v for k, v in alt['posen'].items() if k not in nur}; y = max(v['r'][1] + v['r'][3] for v in alt['posen'].values()) + LUFT
    for k, z, f in sorted(teile, key=lambda t: -t[1].shape[0]):
        h, w = z.shape[:2]
        if x + w + LUFT > breit: x = LUFT; y += hoch + LUFT; hoch = 0
        orte.append((k, z, f, x, y)); x += w + LUFT; hoch = max(hoch, h)
    H = (y + hoch + LUFT + 7) // 8 * 8; C = np.zeros((H, breit, 4), 'u1'); F = np.full((H, breit, 3), (0, 128, 128), 'u1')
    if nur:
        bis = min(H, alt['h']); C[:bis] = cv2.imread(R + f'assets/p_blatt_{n}.webp', -1)[:bis]; y0 = min(o[4] for o in orte) - LUFT // 2; C[y0:] = 0; F2 = cv2.imread(R + f'assets/p_blatt_{n}_f.webp')[:y0 // 2]
    for k, z, f, x, y in orte:
        h, w = z.shape[:2]; C[y:y + h, x:x + w] = z; F[y:y + h, x:x + w] = f; aus[k]['r'] = [x, y, w, h]
    ort = nd.distance_transform_edt(C[..., 3] < 8, return_distances=False, return_indices=True); C[..., :3] = C[ort[0], ort[1]][..., :3]
    cv2.imwrite(R + f'assets/p_blatt_{n}.webp', C, [cv2.IMWRITE_WEBP_QUALITY, 90]); F = cv2.resize(F, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)
    if nur: F[:len(F2)] = F2
    cv2.imwrite(R + f'assets/p_blatt_{n}_f.webp', F, [cv2.IMWRITE_WEBP_QUALITY, 88])
    os.makedirs(R + 'src/game/blatt', exist_ok=True); json.dump(dict(w=breit, h=H, fein=FEIN, posen={**(alt['posen'] if nur else {}), **aus}), open(R + f'src/game/blatt/{n}.json', 'w'), separators=(',', ':')); print(n, breit, H, {k: v['r'][2:] for k, v in aus.items()})

if __name__ == '__main__': bauen(sys.argv[1], sys.argv[2])
