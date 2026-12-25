"""Gemeinsame Handgriffe, um Stoffe für die 3D-Bosse aus den Bildern des Auftraggebers zu schneiden: freistellen, geradeziehen, flicken, zusammenlegen. Nichts wird nachgezeichnet."""
import os, json, cv2, numpy as np
def flicken(p, maske, r=7, dick=5): return cv2.inpaint(p, cv2.dilate(maske.astype('u1') * 255, np.ones((dick, dick), 'u1')), r, cv2.INPAINT_TELEA)
def voll(p): return np.dstack([p, np.full(p.shape[:2], 255, 'u1')])
def poly(h, w, P, x0=0, y0=0):
    m = np.zeros((h * 4, w * 4), 'u1'); cv2.fillPoly(m, [np.array([[(x - x0) * 4, (y - y0) * 4] for x, y in P], 'i4')], 255); return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)
def gerade(p, y0, y1, K, W, saum=None, ein=5, hoch=1.):
    """Zieht jede Zeile von Kante zu Kante gerade. K: [(y, links, rechts), …] im Bild p, ein: so viele Bildpunkte Tuschelinie am Rand weglassen. saum: [(x, y), …] unterer Rand, darunter durchsichtig."""
    Y = np.arange(y0, y1); L = np.interp(Y, [k[0] for k in K], [k[1] for k in K]) + ein; R = np.interp(Y, [k[0] for k in K], [k[2] for k in K]) - ein; X = (L[:, None] + (R - L)[:, None] * np.linspace(0, 1, W)[None]).astype('f'); YY = np.repeat(Y[:, None], W, 1).astype('f')
    o = cv2.remap(p, X, YY, cv2.INTER_LINEAR); a = np.full(o.shape[:2], 255, 'u1')
    if saum: a = np.clip((np.interp(X, [s[0] for s in saum], [s[1] for s in saum]) - YY + .5) * 255, 0, 255).astype('u1')
    f = o.astype('f'); g = (np.abs(f - 129).max(2) < 13); g[:int(len(g) * .35)] = False; a[cv2.dilate(cv2.morphologyEx(g.astype('u1'), cv2.MORPH_OPEN, np.ones((3, 3), 'u1')), np.ones((3, 3), 'u1')) > 0] = 0 # grauer Grund, der noch hereinragt
    o = np.dstack([o, a]); return o if hoch == 1. else cv2.resize(o, (W, int(o.shape[0] * hoch)), interpolation=cv2.INTER_AREA)
def frei(p, grund=129, spiel=16):
    """Alpha aus dem grauen Grund, nur größtes Stück."""
    q = np.abs(p.astype('f') - grund).max(2) >= spiel; n, L, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(q.astype('u1'), cv2.MORPH_OPEN, np.ones((3, 3), 'u1'))); k = L == 1 + st[1:, 4].argmax(); return np.dstack([p, cv2.GaussianBlur(k.astype('f'), (0, 0), .8) * 255]).astype('u1')
def packen(name, S, aus, W=1536, guete=92):
    """Legt die Stücke in ein Bild und schreibt assets/p_modell_<name>.webp und src/game/modell/<name>.json."""
    O = {}; x = y = z = 0
    for n, p in sorted(S.items(), key=lambda k: -k[1].shape[0]):
        h, w = p.shape[:2]
        if x + w > W: x = 0; y += z + 4; z = 0
        O[n] = [x, y, w, h]; x += w + 4; z = max(z, h)
    H = y + z; C = np.zeros((H, W, 4), 'u1')
    for n, p in S.items(): X, Y, w, h = O[n]; C[Y:Y + h, X:X + w] = p
    cv2.imwrite(f'{aus}/p_modell_{name}.webp', C, [cv2.IMWRITE_WEBP_QUALITY, guete]); ort = os.path.dirname(os.path.abspath(__file__)) + '/../../../src/game/modell'; os.makedirs(ort, exist_ok=True); json.dump(dict(w=W, h=H, teile=O), open(f'{ort}/{name}.json', 'w')); print(name, W, H, os.path.getsize(f'{aus}/p_modell_{name}.webp') // 1024, 'KB')
    a = C[..., 3:] / 255.; cv2.imwrite(f'/tmp/m_{name}.png', (C[..., :3] * a + np.array([180, 0, 180]) * (1 - a)).astype('u1'))
def tausche(p, q, x0, y0, x1, y1, weich=9):
    """Ersetzt ein Rechteck in p durch q, mit weichem Rand."""
    m = np.zeros(p.shape[:2], 'f'); m[max(0, y0):y1, max(0, x0):x1] = 1; m = cv2.GaussianBlur(m, (0, 0), weich)[..., None]; return (p * (1 - m) + q * m).astype('u1')
def spiegel(p, c): return np.roll(p[:, ::-1], 2 * c - p.shape[1] + 1, 1)
