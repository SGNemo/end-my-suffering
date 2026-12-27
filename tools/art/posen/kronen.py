"""Nimmt der Frau des Fischers die Kronen einzeln ab: Im Blatt trägt sie immer drei, im Spiel so viele, wie ihr Wünsche erfüllt wurden. Wo eine Krone fehlt, liegt darunter der Rest der Zeichnung frei, nur der Haarknoten bekommt oben seinen Rand zurück.
python3 kronen.py <ordner mit ilsebill_*.jpg> [probe.png]     nach jedem `boss.py ilsebill`. Schreibt assets/p_ilse_kronen.webp und src/game/blatt/ilsebill_kronen.json:
je Pose zwei Flicken (eine Krone, zwei Kronen), die das Spiel über das Blatt legt (`bemale`), dazu die drei liegenden Kronen aus dem Reaktionsblatt einzeln, damit sie fallen und zurückkehren können."""
import cv2, json, os, sys, numpy as np
import boss
R = boss.R; os.environ['FREI'] = 'hart'; P = boss.blaetter('ilsebill', sys.argv[1]); J = json.load(open(R + 'src/game/blatt/ilsebill.json')); A = cv2.imread(R + 'assets/p_blatt_ilsebill.webp', -1)
# Je Pose in Bildpunkten des Ausschnitts: Umriss der obersten und der mittleren Krone, Zacken der untersten davor, Rand des Haarknotens (links, oben, rechts)
K = {'k1': dict(d=[(415, 0), (545, 0), (545, 62), (518, 92), (507, 91), (502, 82), (496, 91), (455, 93), (447, 88), (441, 77), (434, 80), (420, 66)], m=[(385, 88), (441, 74), (502, 80), (546, 98), (532, 158), (521, 170), (505, 170), (485, 169), (468, 171), (447, 175), (426, 174), (408, 168), (398, 158), (393, 140)], z=[(419, 139), (487, 141)], h=[(447, 178), (463, 163), (490, 157), (515, 164), (524, 176)]),
     'k2': dict(d=[(568, 0), (684, 0), (684, 60), (670, 80), (665, 78), (660, 76), (654, 83), (606, 83), (600, 77), (594, 80), (570, 60)], m=[(550, 88), (599, 75), (660, 75), (708, 80), (696, 150), (690, 159), (672, 158), (650, 160), (632, 163), (618, 168), (595, 168), (578, 166), (571, 158), (563, 130)], z=[(584, 148), (652, 141)], h=[(622, 170), (636, 157), (662, 150), (684, 156), (694, 166)]),
     'a1': dict(d=[(715, 0), (832, 0), (832, 58), (812, 88), (804, 86), (799, 78), (792, 87), (750, 88), (745, 84), (739, 76), (733, 80), (720, 60)], m=[(686, 88), (739, 74), (799, 78), (844, 94), (830, 150), (820, 161), (800, 162), (775, 162), (757, 165), (742, 168), (715, 166), (702, 158), (694, 135)], z=[(720, 134), (787, 136)], h=[(748, 168), (764, 156), (790, 151), (812, 158), (822, 168)]),
     'a2': dict(d=[(594, 0), (707, 0), (707, 28), (696, 54), (690, 66), (686, 79), (678, 81), (670, 85), (625, 84), (618, 76), (611, 80), (596, 60)], m=[(562, 84), (617, 74), (676, 80), (720, 98), (702, 158), (692, 169), (676, 166), (655, 165), (636, 167), (622, 172), (602, 170), (584, 162), (573, 146)], z=[(595, 140), (661, 143)], h=[(622, 174), (638, 161), (662, 155), (682, 161), (692, 172)], stiel=[(540, 171), (780, 37), 15]),
     'r1': dict(d=[(528, 0), (666, 0), (666, 114), (560, 116), (528, 80)], m=[(670, 52), (742, 52), (802, 76), (834, 106), (808, 165), (796, 174), (778, 173), (757, 166), (735, 162), (715, 159), (700, 154), (684, 142), (674, 128)], z=[(700, 115), (766, 137)], h=[(712, 164), (728, 154), (752, 153), (776, 162), (792, 178)])}
def flaeche(s, v): m = np.zeros((s[0] * 4, s[1] * 4), 'u1'); cv2.fillPoly(m, [np.int32(np.float32(v) * 4)], 255); return cv2.resize(m, (s[1], s[0]), interpolation=cv2.INTER_AREA) / 255.
def zacke(x, y, w=9): return [(x, y - 1), (x + w, y + 18), (x + w * .62, y + 27), (x + w * .8, y + 46), (x - w * .8, y + 46), (x - w * .62, y + 27), (x - w, y + 18)]
def knoten(q, v):
    """Der Haarknoten rundet sich wieder ab: Haarfarbe bis zu seinem Rand, darauf seine Tuschelinie."""
    x = np.linspace(0, 1, 40); p = np.float32(v); u = np.linspace(0, 1, len(p)); c = np.stack([np.interp(x, u, p[:, 0]), np.interp(x, u, p[:, 1])], 1); c = np.stack([np.convolve(np.pad(c[:, i], 4, 'edge'), np.ones(9) / 9, 'valid') for i in (0, 1)], 1)
    f = flaeche(q.shape, [*c, (p[-1][0], p[-1][1] + 7), (p[0][0], p[0][1] + 7)]) * (q[..., 3] < 128); y, X = np.mgrid[:q.shape[0], :q.shape[1]]; o = np.interp(X, c[:, 0], c[:, 1]); rand = np.clip(3.2 - (y - o), 0, 1); glanz = np.clip(1 - np.abs(y - o - 7) / 2.5, 0, 1) * .5; farbe = np.array([40, 35, 36]) * (1 + glanz[..., None]) * (1 - rand[..., None]) + 8 * rand[..., None]
    q[..., :3] = q[..., :3] * (1 - f[..., None]) + farbe * f[..., None]; q[..., 3] = np.maximum(q[..., 3], f * 255); return q
teile, aus = [], []; probe = []
for k, d in K.items():
    p = P[k].astype('f'); s = p.shape; j = J['posen'][k]; f = j['r'][2] / s[1]; davor = np.clip(sum(flaeche(s, zacke(*z)) for z in d['z']), 0, 1); zwei = p.copy(); zwei[..., 3] *= 1 - flaeche(s, d['d'])
    eins = zwei.copy(); eins[..., 3] *= 1 - flaeche(s, d['m']) * (1 - davor); eins = knoten(eins, d['h'])
    if 'stiel' in d:  # Hinter der mittleren Krone läuft der Riemen weiter
        (x0, y0), (x1, y1), b = d['stiel']; y, x = np.mgrid[:s[0], :s[1]].astype('f'); st = (y1 - y0) / (x1 - x0); ab = np.abs(y - y0 - st * (x - x0)); luecke = (ab < b + 3) & (eins[..., 3] < 200) & (x > 560) & (x < 712); q = 716 + np.mod(x - 560, 76); v = cv2.remap(p, q.astype('f4'), (y + (q - x) * st).astype('f4'), cv2.INTER_CUBIC); w = (luecke * v[..., 3] / 255 * (davor < .5))[..., None]; eins[..., :3] = eins[..., :3] * (1 - w) + v[..., :3] * w; eins[..., 3] = np.maximum(eins[..., 3], w[..., 0] * 255)
    m = np.concatenate([np.float32(d['d']), np.float32(d['m'])]); x0, y0 = np.maximum(m.min(0) - 4, 0).astype(int); x1, y1 = (m.max(0) + 4).astype(int); X0, Y0, X1, Y1 = int(x0 * f), int(y0 * f), int(np.ceil(x1 * f)), int(np.ceil(y1 * f))
    klein = []
    for q in (eins, zwei):
        q = q.clip(0, 255); a = q[..., 3:] / 255; z = cv2.resize(np.dstack([q[..., :3] * a, a * 255]), tuple(j['r'][2:]), interpolation=cv2.INTER_AREA); z[..., :3] /= np.maximum(z[..., 3:] / 255, .03); klein.append(z.clip(0, 255).astype('u1')[Y0:Y1, X0:X1])
    aus.append(dict(pose=k, an=[j['r'][0] + X0, j['r'][1] + Y0], w=X1 - X0, h=Y1 - Y0)); teile.append(np.hstack(klein)); probe += [A[aus[-1]['an'][1]:aus[-1]['an'][1] + 130, j['r'][0] + X0 - 20:j['r'][0] + X0 + 110].copy() for _ in range(3)]
    for i, q in enumerate(klein): u = probe[-2 + i]; u[:q.shape[0], 20:20 + q.shape[1]] = q[:130, :110]
kr = []
for x0, y0, x1, y1 in ((130, 495, 335, 640), (915, 750, 1110, 905), (735, 845, 880, 945)):  # unterste, mittlere, oberste
    q = P['r2'][y0:y1, x0:x1].copy(); n, L, S, _ = cv2.connectedComponentsWithStats((q[..., 3] > 60).astype('u1')); g = 1 + np.argmax(S[1:, 4]); q[..., 3] = np.where(cv2.dilate((L == g).astype('u1'), np.ones((3, 3), 'u1')) > 0, q[..., 3], 0); x, y, w, h = S[g][:4]; q = q[max(0, y - 2):y + h + 2, max(0, x - 2):x + w + 2]; hell = q[..., :3].min(-1) > 150; q[..., 3] = np.where(cv2.morphologyEx(hell.astype('u1'), cv2.MORPH_OPEN, np.ones((9, 9), 'u1')) > 0, 0, q[..., 3]); kr.append(cv2.resize(q, None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA))
W = max(max(t.shape[1] for t in teile), sum(q.shape[1] + 4 for q in kr)); H = sum(t.shape[0] + 2 for t in teile) + max(q.shape[0] for q in kr); B = np.zeros((H, W, 4), 'u1'); y = 0
for a, t in zip(aus, teile): a['y'] = y; B[y:y + t.shape[0], :t.shape[1]] = t; y += t.shape[0] + 2
x = 0; lose = []
for q in kr: B[y:y + q.shape[0], x:x + q.shape[1]] = q; lose.append([x, y, q.shape[1], q.shape[0]]); x += q.shape[1] + 4
cv2.imwrite(R + 'assets/p_ilse_kronen.webp', B, [cv2.IMWRITE_WEBP_QUALITY, 95]); json.dump(dict(flicken=aus, lose=lose), open(R + 'src/game/blatt/ilsebill_kronen.json', 'w'), separators=(',', ':')); print(B.shape, lose)
if len(sys.argv) > 2:
    v = lambda q: np.clip((q[..., :3] * (q[..., 3:] / 255.) + np.array([120, 70, 30]) * (1 - q[..., 3:] / 255.)) * 1.5, 0, 255).astype('u1'); cv2.imwrite(sys.argv[2], cv2.resize(np.vstack([np.hstack([v(q) for q in probe[i::3]]) for i in range(3)]), None, fx=2.6, fy=2.6, interpolation=cv2.INTER_CUBIC)); cv2.imwrite(sys.argv[2] + '.b.png', v(B))
