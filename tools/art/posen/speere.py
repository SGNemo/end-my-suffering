"""Schwarzes Einhorn: nimmt die drei Jagdspeere aus den Posen, damit das Spiel sie einzeln zeichnen und tiefer treiben kann (`src/game/chef/einhorn.ts`).
python3 speere.py <ordner mit einhorn_*.jpg> <arbeitsordner>     danach: python3 boss.py einhorn <arbeitsordner>, dann tiefe.py
Schreibt die Posen ohne Speere als einhorn_<pose>.png und den Schaft selbst (aus der Ruhepose, unverändert, gerade gedreht, Einstich links) nach assets/p_einhorn_speer.webp."""
import cv2, os, sys, shutil, numpy as np
import boss
q_, z_ = sys.argv[1:3]; os.makedirs(z_, exist_ok=True); D = boss.B['einhorn']; os.environ['FREI'] = 'hart,ganz'; P = boss.blaetter('einhorn', q_)
VIERT = {'k2': [(920, 365, 1085, 333)], 'l2': [(745, 592, 915, 565)], 't2': [(845, 437, 1025, 415)]}  # auf dem Kampfblatt steckt im Galopp ein Speer zu viel
def abstand(h, w, a):
    y, x = np.mgrid[:h, :w].astype('f'); x0, y0, x1, y1 = a; l = np.hypot(x1 - x0, y1 - y0); u, v = (x1 - x0) / l, (y1 - y0) / l; return (x - x0) * u + (y - y0) * v, (y - y0) * u - (x - x0) * v, l
for k, p in P.items():
    o = D['posen'][k]['ort']; h, b = p.shape[:2]; c = p[..., :3].astype('f'); weg = np.zeros((h, b), bool); braun = (c[..., 2] - c[..., 0] > 9) & (c.max(2) > 40)
    for a in [(*o[f'sp{j}'], *o[f'se{j}']) for j in range(3)] + VIERT.get(k, []):
        t, v, l = abstand(h, b, a); weg |= (t > -10) & (t < l + 26) & (abs(v) < 17); weg |= (t > l * .45) & (t < l + 30) & (v > -30) & (v < 95) & cv2.dilate((braun & (abs(v) < 95)).astype('u1'), np.ones((9, 9), 'u1')).astype(bool)
    if k == 'k1': schaft = p.copy()
    # Körper unter dem Schaft: Umriss ohne den Speer schließen, dann die Farbe aus der Umgebung holen
    A = p[..., 3] > 60; rest = (A & ~weg).astype('u1'); zu = cv2.morphologyEx(rest, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))).astype(bool) & A
    n, L, st, _ = cv2.connectedComponentsWithStats((zu).astype('u1')); zu &= np.isin(L, [i for i in range(1, n) if st[i, 4] > 4000]); innen = zu & weg
    f = cv2.inpaint(np.where(A[..., None], p[..., :3], 30).astype('u1'), (weg | ~zu).astype('u1') * 255 & (cv2.dilate(innen.astype('u1'), np.ones((3, 3), 'u1')) * 255), 5, cv2.INPAINT_TELEA)
    e = p.copy(); e[innen, :3] = f[innen]; al = np.where(zu, p[..., 3], 0).astype('u1'); al = np.where(weg | ~zu, cv2.GaussianBlur(zu.astype('f'), (0, 0), 1) * 255, al).astype('u1'); al[~zu & ~weg] = 0; e[..., 3] = al; cv2.imwrite(f'{z_}/einhorn_{k}.png', e)
if 'k1' not in P: sys.exit()  # DAZU: nur neue Posen
s = D['posen']['k1']['ort']; a = (*s['sp1'], *s['se1']); p = P['k1']; l = np.hypot(a[2] - a[0], a[3] - a[1]); w = np.degrees(np.arctan2(a[3] - a[1], a[2] - a[0])); M = cv2.getRotationMatrix2D(a[:2], w, 1); M[:, 2] += np.array([10, 60]) - a[:2]
# Schaft: der mittlere Speer der Ruhepose; über dem Fell nur, was braun ist oder daran grenzt
o = D['posen']['k1']['ort']; a = (*o['sp1'], *o['se1']); h, b = schaft.shape[:2]; t, v, l = abstand(h, b, a); c = cv2.GaussianBlur(schaft[..., :3], (0, 0), .8).astype('f'); m = ((c[..., 2] - c[..., 0] > 9) & (abs(v) < 70) & (t > -4) & (t < l + 30)).astype('u1'); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), 'u1')); n, L, st, _ = cv2.connectedComponentsWithStats(m); m = (L == 1 + np.argmax(st[1:, 4])).astype('u1'); m = cv2.dilate(m, np.ones((7, 7), 'u1')) * (schaft[..., 3] > 100)
g = schaft.copy(); g[..., 3] = cv2.GaussianBlur(m.astype('f') * 255, (0, 0), 1); r = cv2.warpAffine(g, M, (int(l) + 50, 160), flags=cv2.INTER_CUBIC); cv2.imwrite(boss.R + 'assets/p_einhorn_speer.webp', r, [cv2.IMWRITE_WEBP_QUALITY, 90]); print('Schaft', r.shape, 'Einstich', (10, 60), 'lang', round(l))
for n in ('kampf', 'reaktion', 'angriff', 'moment'): shutil.copy(f'{q_}/einhorn_{n}.jpg', z_)
