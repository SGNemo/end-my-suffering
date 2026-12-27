"""Baut die Posenblätter eines Gefährten ins Spiel ein: Statt das eine alte Bild zu verbiegen, wechselt er dort zwischen gezeichneten Posen.
python3 einbauen.py <id> <kampfblatt> [<reaktionsblatt>] [spiegeln] [gross=1.0] [reaktion=1.0] [breit] [reihe=1243]
  gross: Größe im Spiel gegen bisher, reaktion: Größe des zweiten Blatts gegen das erste (Bildmodelle halten sie selten genau). PROBE=<ordner> schreibt Übersichten.
  zwei: Auf jedem Blatt stehen nur zwei Figuren: Ruhe und Schlag, Getroffen und Ohnmächtig.
  gleich=holt:treff,moment:los  nimmt für die erste Haltung dieselbe Zeichnung wie für die zweite, solange es keine eigene gibt.
  reihe: Stehen die vier Posen des zweiten Blatts anders als Getroffen, Taumelt, Ohnmächtig, Rast, hier ihre Plätze in dieser Folge nennen.
  <pose>=<bild>:<nr>[:größe] nimmt eine einzelne Pose aus einem anderen Blatt, z. B. liegt=anderes.jpg:3:1.05; Nummern 11 bis 13 meinen die drei Figuren eines Seitenblatts
  steht: zweite Haltung in der Ruhe, auftakt: vor dem Ausholen, nach: nach dem Schlag, los2: zweiter Schlag im Wechsel, sprung: in der Luft zum Ziel (aus <figur>_seite, <figur>_bewegung)
Schreibt assets/p_pose_<id>.webp (alle Posen), p_pose_<id>_l.webp (R: was leuchtet, G: wann es beim Aufladen angeht, B: was flackert) und den Eintrag in src/game/gefaehrten/posen.json.
Eintrag entfernen, dann gilt wieder das alte Bild."""
import cv2, fcntl, json, os, sys, numpy as np
from scipy import ndimage as nd
import schneiden
from schneiden import schneide, uebersicht
_frei = os.environ.get('FREI')
from boss import ausschnitt, reihe as reihe3
os.environ.pop('FREI', 0)  # boss.py stellt beim Laden sein eigenes Freistellen ein
if _frei is not None: os.environ['FREI'] = _frei
R = os.path.dirname(os.path.abspath(__file__)) + '/../../../'; FEIN = 2.5; LUFT = 14; NX, NY = 12, 12
NAMEN = [['ruhe', 'holt', 'los', 'moment'], ['treff', 'matt', 'liegt', 'rast']]
PAAR = [['ruhe', 'los'], ['treff', 'liegt']]  # `zwei`: Blätter mit nur zwei Figuren, die übrigen Haltungen springen ein oder kommen einzeln dazu
# hoch: Höhe der Ruhepose in Spielbildpunkten wie bisher, unter: Anteil unter dem Fußpunkt, licht: Farbton (0 bis 180) oder None für Weiß
F = dict(egel=dict(hoch=138, unter=.033, licht=0), priesterin=dict(hoch=241, unter=.02, licht=103), knecht=dict(hoch=248, unter=.033, licht=168), kroete=dict(hoch=143, unter=.05, licht=88), wolf=dict(hoch=134, unter=.026, licht=None), irrlicht=dict(hoch=192, unter=.086, licht=60),
         kraehe=dict(hoch=236, unter=.02, licht=137), knochen=dict(hoch=252, unter=.03, licht=14), ranke=dict(hoch=178, unter=.05, licht=54),
         schwan=dict(hoch=252, unter=.03, licht=24), reh=dict(hoch=236, unter=.03, licht=80), falada=dict(hoch=196, unter=.0, licht=None), zinn=dict(hoch=250, unter=.02, licht=98), maeher=dict(hoch=250, unter=.03, licht=13))
stufe = lambda a, b, x: (lambda q: q * q * (3 - 2 * q))(np.clip((x - a) / (b - a), 0, 1))

def leuchten(n, p):
    hsv = cv2.cvtColor(p[..., :3], cv2.COLOR_BGR2HSV).astype('f'); a = p[..., 3] / 255.; H, S, V = hsv[..., 0], hsv[..., 1] / 255, hsv[..., 2] / 255; ton = F[n]['licht']
    if ton is None: innen = nd.binary_erosion(a > .5, iterations=2); m = stufe(.72, .9, V) * (1 - stufe(.2, .4, S)) * (.35 + .65 * innen)
    else: d = np.abs((H - ton + 90) % 180 - 90); m = (1 - stufe(11, 22, d)) * stufe(.38, .6, S) * stufe(.45, .68, V); hof = cv2.GaussianBlur((m > .5).astype('f'), (0, 0), 5); m = np.maximum(m, stufe(.86, .97, V) * (1 - stufe(.25, .5, S)) * stufe(.15, .4, hof))  # weißer Kern zählt nur mitten im Farbigen
    if (m * a > .5).sum() < 40 and n == 'knecht':  # Beil ohne gemalten Schein: das blanke Metall selbst
        z = (V > .42) & (S < .16) & (a > .8); L, k = nd.label(nd.binary_opening(z, iterations=2)); g = np.bincount(L.ravel()); g[0] = 0; m = np.maximum(m, .55 * (g > .25 * max(1, g.max()))[L] * stufe(.4, .75, V))
    m = cv2.GaussianBlur((m * a).astype('f'), (0, 0), .8); h, w = m.shape; o = np.where(m > .02, .08 + .84 * (1 - np.mgrid[:h, :w][0] / h), 0).astype('f'); o = np.where(m > .03, o, cv2.dilate(o, np.ones((29, 29), 'u1')))
    return m, o, m * (n == 'irrlicht')

def stellen(m, h):
    """Die hellsten Stellen, höchstens drei: Ort und Größe."""
    g = cv2.GaussianBlur(m.astype('f'), (0, 0), h * .05); aus = []
    for _ in range(3):
        y, x = np.unravel_index(g.argmax(), g.shape)
        if g[y, x] < .02: break
        aus.append([int(x), int(y), int(np.clip(h * (.06 + .3 * g[y, x]), 16, 90))]); Y, X = np.ogrid[:g.shape[0], :g.shape[1]]; g[(Y - y) ** 2 + (X - x) ** 2 < (h * .2) ** 2] = 0
    if not aus and m.max() > .3: y, x = np.unravel_index(cv2.GaussianBlur(m.astype('f'), (0, 0), 6).argmax(), m.shape); return [[int(x), int(y), 32]]  # nur ein kleines Auge
    return aus or [[m.shape[1] // 2, m.shape[0] // 2, 40]]

def wehen(a, k):
    """Was dünn ist und weit vom Körper absteht (Haar, Schleier, Saum, Kette), geht im Wind mit. Der Boden hält."""
    h, w = a.shape; z = cv2.resize(a, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA) > .5; d = nd.distance_transform_edt(z); kern = d > .55 * d.max(); weg = nd.distance_transform_edt(~kern) / (k * .25); f = np.clip((weg - .12) / .4, 0, 1); f = cv2.GaussianBlur(f.astype('f'), (0, 0), 4)
    y = np.linspace(0, 1, f.shape[0])[:, None]; f = f * np.clip((1 - y) / .12, 0, 1); f = cv2.resize(f, (w, h)); return [int(round(99 * f[min(h - 1, int(j / NY * (h - 1))), min(w - 1, int(i / NX * (w - 1)))])) for j in range(NY + 1) for i in range(NX + 1)]

def baue(n, blaetter, spiegeln=False, gross=1., reaktion=1., breit=None, reihe='1234', einzeln=(), als=None, zwei=False, gleich=()):
    C = F[n]; T = []; als = als or n
    for i, b in enumerate(blaetter):
        if i: os.environ['LOCH'] = os.environ.get('LOCH2', '')
        T.append([ausschnitt(q) for q in reihe3(schneiden.freistellen(cv2.imread(b)), 2)] if zwei else schneide(cv2.imread(b), breit, spiegeln))
    os.environ.pop('LOCH', 0); k = C['hoch'] * gross * FEIN / T[0][0].shape[0]; P = {}
    if len(T) > 1 and not zwei: T[1] = [T[1][int(i) - 1] for i in reihe]
    if os.environ.get('PROBE'):
        for i, t in enumerate(T): uebersicht(t, f"{os.environ['PROBE']}/{als}_{i + 1}.jpg")
    for i, t in enumerate(T):
        s = k * (reaktion * cv2.imread(blaetter[0]).shape[1] / cv2.imread(blaetter[1]).shape[1] if i else 1)
        for name, p in zip(PAAR[i] if zwei else NAMEN[i], t): a = p[..., 3:] / 255.; q = cv2.resize(np.dstack([p[..., :3] * a, a * 255]).astype('f'), None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC); P[name] = np.dstack([np.clip(q[..., :3] / np.maximum(q[..., 3:] / 255, .02), 0, 255), np.clip(q[..., 3], 0, 255)]).astype('u1')
    for name, bild, nr, g in einzeln:
        os.environ['LOCH'] = os.environ.get('LOCH_' + name, ''); os.environ['DICHT'] = os.environ.get('DICHT2', '')  # LOCH_steht="x,y": Lücken in einem Einzelblatt
        if nr > 20:  # Blatt „moment“ mit zwei Figuren (Nummern 21 und 22), g ist hier der Maßstab selbst
            p = [ausschnitt(q) for q in reihe3(schneiden.freistellen(cv2.imread(bild)), 2)][nr - 21]; s = k * g if zwei else g  # bei `zwei` gegen das erste Blatt
        elif nr > 10:  # Seitenblatt mit drei Figuren (Nummern 11 bis 13): Die erste steht, nach ihr richtet sich die Größe
            D = [ausschnitt(q) for q in reihe3(schneiden.freistellen(cv2.imread(bild)), 3)]; p = D[nr - 11]; s = C['hoch'] * gross * FEIN / D[0].shape[0] * g
        else: p = schneide(cv2.imread(bild), None, spiegeln)[nr - 1]; s = k * g * cv2.imread(blaetter[0]).shape[1] / cv2.imread(bild).shape[1]
        a = p[..., 3:] / 255.; q = cv2.resize(np.dstack([p[..., :3] * a, a * 255]).astype('f'), None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC); P[name] = np.dstack([np.clip(q[..., :3] / np.maximum(q[..., 3:] / 255, .02), 0, 255), np.clip(q[..., 3], 0, 255)]).astype('u1')
    # Regalböden, die Hohen zuerst
    B = max((1400 if als != n else 1700) if zwei and len(P) > 3 else 1100, max(p.shape[1] for p in P.values()) + 2 * LUFT); x = y = zeile = 0; ort = {}
    for name in sorted(P, key=lambda q: -P[q].shape[0]):
        h, w = P[name].shape[:2]
        if x + w + 2 * LUFT > B: x = 0; y += zeile; zeile = 0
        ort[name] = (x + LUFT, y + LUFT); x += w + 2 * LUFT; zeile = max(zeile, h + 2 * LUFT)
    A = np.zeros((y + zeile, B, 4), 'u1'); L = np.zeros((y + zeile, B, 3), 'f'); E = {}
    for name, p in P.items():
        X, Y = ort[name]; h, w = p.shape[:2]; m, o, z = leuchten(n, p); a = p[..., 3] / 255.
        if n == 'falada' and name == 'moment' and als == n: m = m.copy(); m[int(h * .4):] = 0  # ohne Maske leuchten nur seine Augen, die Maske am Zügel nicht
        A[Y:Y + h, X:X + w] = p; L[Y:Y + h, X:X + w] = np.dstack([z, o, m]); s = a.sum(0); mitte = (s * np.arange(w)).sum() / s.sum(); u = a[int(h * .85):].sum(0); fuss = (u * np.arange(w)).sum() / max(u.sum(), 1)
        E[name] = dict(r=[X, Y, w, h], fuss=[round(mitte if name in ('liegt', 'rast') or n == 'irrlicht' else .5 * mitte + .5 * fuss), round(h * (1 - C['unter']))], licht=stellen(m, h), weh=wehen(a, P['ruhe'].shape[0]))
    cv2.imwrite(R + f'assets/p_pose_{als}.webp', A, [cv2.IMWRITE_WEBP_QUALITY, 90]); cv2.imwrite(R + f'assets/p_pose_{als}_l.webp', (L * 255).clip(0, 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 86])
    sperre = open('/tmp/posen.sperre', 'w'); fcntl.flock(sperre, fcntl.LOCK_EX)  # mehrere Figuren dürfen gleichzeitig bauen
    j = R + 'src/game/gefaehrten/posen.json'; J = json.load(open(j)); E.update({a: E[b] for a, b in gleich}); J[als] = dict(w=B, h=A.shape[0], fein=FEIN, posen=E); open(j, 'w').write(json.dumps(J, separators=(',', ':'))); print(als, A.shape[1::-1], {k: v['r'][2:] for k, v in E.items()})

if __name__ == '__main__':
    n, *W = sys.argv[1:]; Z = {k: float(v) for k, v in (w.split('=') for w in W if w.startswith(('gross=', 'reaktion=')))}
    baue(n, [w for w in W if '=' not in w and w not in ('spiegeln', 'breit', 'zwei')], 'spiegeln' in W, Z.get('gross', 1.), Z.get('reaktion', 1.), True if 'breit' in W else None, next((w[6:] for w in W if w.startswith('reihe=')), '1234'), [(w.split('=', 1)[0], q[0], int(q[1]), float(q[2]) if len(q) > 2 else 1.) for w in W if w.split('=')[0] in NAMEN[0] + NAMEN[1] + ['steht', 'auftakt', 'nach', 'los2', 'sprung', 'gross2', 'treff2'] or w.startswith('geste') for q in [w.split('=', 1)[1].split(':')]], next((w[4:] for w in W if w.startswith('als=')), None), 'zwei' in W, [tuple(q.split(':')) for w in W if w.startswith('gleich=') for q in w[7:].split(',')])
