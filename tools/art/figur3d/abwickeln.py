"""Wickelt die Zeichnung einer Figur auf ihren 3D-Körper: python3 -I abwickeln.py <figur> <ordner mit vorlagen> <assets> <src/game/haut>
Die Bilder des Auftraggebers werden nur zugeschnitten, entzerrt und dort ergänzt, wo Haar oder Hand den Stoff verdeckt, nie nachgezeichnet.
Eine Leiter ist eine Reihe von Sprossen quer über ein Glied: [x links, y links, x rechts, y rechts]. Dieselbe Leiter gibt es je Ansicht, Sprosse für Sprosse passend.
Heraus kommen haut_<figur>.webp (alle Teile auf einem Bild) und haut/<figur>.json (Lage der Teile, Breite und Tiefe je Sprosse in Bildpunkten der Vorlage)."""
import json, os, sys
import numpy as np, cv2
from scipy import ndimage as nd

def lade(p):
    return cv2.cvtColor(cv2.imread(p), cv2.COLOR_BGR2RGB).astype(np.float32)

def grund(b, tol=16):
    """Graue Fläche hinter der Figur, vom Rand aus und in Lücken."""
    h, w = b.shape[:2]; g = np.median(np.concatenate([b[:8].reshape(-1, 3), b[-8:].reshape(-1, 3)]), 0)
    d = np.abs(b - g).max(2); m = d < tol; n, k = nd.label(m)[1], nd.label(m)[0]
    gross = np.bincount(k.ravel()); gross[0] = 0; return np.isin(k, np.where(gross > 250)[0])

def lila(b):
    """Haar: deutlich violett."""
    r, g, bl = b[..., 0], b[..., 1], b[..., 2]; return (bl - g > 16) & (bl > 58) & (r - g > 2)

def flicke(b, m, r=5):
    """Verdecktes aus der Umgebung ergänzen."""
    m = cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=2); return cv2.inpaint(np.clip(b, 0, 255).astype(np.uint8), m, r, cv2.INPAINT_TELEA).astype(np.float32)

def vieleck(form, P):
    m = np.zeros(form[:2], np.uint8)
    for q in P: cv2.fillPoly(m, [np.array(q, np.int32)], 1)
    return m > 0

def nimm(b, x, y):
    return cv2.remap(b, x.astype(np.float32), y.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

def leiter(L, v):
    """Sprossen zwischen den gegebenen, v = 0..1 über die mittlere Länge. Doppelte Sprossen sind Kanten."""
    L = np.array(L, float); m = (L[:, :2] + L[:, 2:]) / 2; s = np.r_[0, np.cumsum(np.hypot(*np.diff(m, axis=0).T))]; s /= s[-1]
    s = s + np.arange(len(s)) * 1e-6; return np.stack([np.interp(v, s, L[:, k]) for k in range(4)], 1), s

def rohr(U, V, ansichten):
    """Rundum abgewickelt, u 0..1 = 0..360 Grad (0 vorn, 90 außen). ansichten: (bild, leiter, winkel der blickrichtung, halbe breite in grad, gespiegelt, rand)."""
    th = (np.arange(U) + .5) / U * 360; v = (np.arange(V) + .5) / V; aus = np.zeros((V, U, 3)); ges = np.zeros((V, U, 1))
    for b, L, w0, halb, dreh, rand in ansichten:
        R, _ = leiter(L, v); d = (th - w0 + 180) % 360 - 180; g = np.clip((halb + 7 - np.abs(d)) / 14, 0, 1); s = np.sin(np.radians(np.clip(d, -89, 89))) * (-1 if dreh else 1)
        q = rand + (1 - 2 * rand) * (s * .5 + .5); x = R[:, :1] + (R[:, 2:3] - R[:, :1]) * q; y = R[:, 1:2] + (R[:, 3:] - R[:, 1:2]) * q
        c = nimm(b[..., :3], x, y); a = nimm(b[..., 3], x, y)[..., None] if b.shape[2] == 4 else 1.; g = g[None, :, None] * np.clip(a, 0, 1); aus += c * g; ges += g
    return aus / np.maximum(ges, 1e-4)

def spalten(b, S, W, U, V):
    """Fläche aus Spalten: Winkel nach Ort, dazwischen gerade gemischt."""
    a = [s[0] for s in S]; o = [np.interp(W, a, [s[1][k] for s in S]) for k in (0, 1)]; u = [np.interp(W, a, [s[2][k] for s in S]) for k in (0, 1)]; v = ((np.arange(V) + .5) / V)[:, None]
    return nimm(b, o[0][None] * (1 - v) + u[0][None] * v, o[1][None] * (1 - v) + u[1][None] * v)

def flach(b, L, U, V):
    R, _ = leiter(L, (np.arange(V) + .5) / V); q = (np.arange(U) + .5) / U; return nimm(b, R[:, :1] + (R[:, 2:3] - R[:, :1]) * q, R[:, 1:2] + (R[:, 3:] - R[:, 1:2]) * q)

def pack(teile, W):
    """Teile zeilenweise auf ein Bild, dazu ein Rand gegen Übersprechen."""
    P, x, y, h = {}, 0, 0, 0; R = 4
    for n, t in sorted(teile.items(), key=lambda q: -q[1].shape[0]):
        H, B = t.shape[0] + 2 * R, t.shape[1] + 2 * R
        if x + B > W: x, y, h = 0, y + h, 0
        P[n] = (x, y); x += B; h = max(h, H)
    A = np.zeros((int(np.ceil((y + h) / 4) * 4), W, 4), np.float32)
    for n, t in teile.items():
        if t.shape[2] == 3: t = np.concatenate([t, np.full(t.shape[:2] + (1,), 255.)], 2)
        t = np.pad(t, ((R, R), (R, R), (0, 0)), 'edge'); A[P[n][1]:P[n][1] + t.shape[0], P[n][0]:P[n][0] + t.shape[1]] = t
    ort = {n: [(P[n][0] + R) / W, (P[n][1] + R) / A.shape[0], teile[n].shape[1] / W, teile[n].shape[0] / A.shape[0]] for n in teile}
    return A, {n: [round(q, 6) for q in o] for n, o in ort.items()}

def voll(rgb, a):
    """Farbe unter durchsichtigen Rändern auffüllen, damit kein Grau durchschimmert."""
    fest = a > .9; i = nd.distance_transform_edt(~fest, return_distances=False, return_indices=True); c = rgb[i[0], i[1]]; return np.concatenate([np.where((a > .97)[..., None], rgb, c), a[..., None] * 255], 2)

def schreibe(name, teile, daten, assets, haut, W=1024, guete=88):
    A, ort = pack(teile, W); p = os.path.join(assets, f'p_haut_{name}.webp'); cv2.imwrite(p, cv2.cvtColor(np.clip(A, 0, 255).astype(np.uint8), cv2.COLOR_RGBA2BGRA), [cv2.IMWRITE_WEBP_QUALITY, guete])
    daten['ort'] = ort; os.makedirs(haut, exist_ok=True); json.dump(daten, open(os.path.join(haut, name + '.json'), 'w'), separators=(',', ':')); print(name, A.shape, os.path.getsize(p) // 1024, 'KB')

if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import importlib
    importlib.import_module('f_' + sys.argv[1]).baue(*sys.argv[2:5])
