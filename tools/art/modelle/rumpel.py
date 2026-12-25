"""Stoffe für das 3D-Modell von Rumpelstilzchen aus den Blättern des Auftraggebers.  python3 rumpel.py <rumpel_kampf.jpg> <rumpel_reaktion.jpg> <assets-ordner>"""
import sys, cv2, numpy as np
from schnitt import *
k = cv2.imread(sys.argv[1]); r = cv2.imread(sys.argv[2]); S = {}
def hell(p, ab=105): return p.astype('f').max(2) > ab
# Hemd von vorn (jubelnd, Arme oben), Haarsträhnen und Hals weg
p = r[470:760, 2190:2450].copy(); h = hell(p); p = flicken(p, h, 7, 11); S['hemd'] = gerade(p, 14, 258, [(14, 36, 226), (90, 26, 222), (170, 20, 214), (258, 12, 198)], 200)
S['hemdh'] = gerade(flicken(k[540:636, 1062:1200], hell(k[540:636, 1062:1200], 115), 7, 9), 0, 96, [(0, 4, 130), (96, 4, 134)], 140)
# Schoß mit gerissenem Saum: Darunter liegt die grüne Hose, sie fällt über die Farbe weg
p = k[738:890, 940:1285].copy(); q = cv2.GaussianBlur(p.astype('f'), (0, 0), 1.6); a = (q[..., 2] - q[..., 1] > 3.2) & (q.max(2) < 118); a = cv2.morphologyEx(a.astype('u1'), cv2.MORPH_CLOSE, np.ones((9, 9), 'u1')); a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((5, 5), 'u1'))
n, L, st, _ = cv2.connectedComponentsWithStats(a); a = L == 1 + st[1:, 4].argmax(); y = np.arange(p.shape[0]); o = np.zeros((190, 320, 4), 'u1')
for x in range(320): # jede Spalte vom Gurt bis zum Riss, oben auf gleiche Höhe
    X = 78 + int(x * 240 / 320); s = np.where(a[:, X])[0]
    if len(s) < 8: continue
    l = max(70, s.max() - 4); o[:l, x, :3] = cv2.resize(p[s.min() + 4:s.max() + 1, X:X + 1], (1, l), interpolation=cv2.INTER_AREA)[:, 0]; o[:l, x, 3] = 255
S['schoss'] = o
S['gurt'] = voll(cv2.resize(k[716:738, 1120:1190], (96, 24)))
S['hose'] = gerade(k, 865, 1050, [(865, 412, 500), (950, 400, 486), (1000, 400, 478), (1050, 414, 498)], 96)
S['haar'] = voll(cv2.rotate(k[395:470, 1110:1230], cv2.ROTATE_90_CLOCKWISE))
packen('rumpel', S, sys.argv[3], 640)
