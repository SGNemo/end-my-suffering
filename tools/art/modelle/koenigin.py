"""Stoffe für das 3D-Modell der Spiegelkönigin aus dem Reaktionsblatt des Auftraggebers (Kleid, Scherben, Krone, Handspiegel).  python3 koenigin.py <koenigin_reaktion.jpg> <assets-ordner>"""
import sys, cv2, numpy as np
from schnitt import *
b = cv2.imread(sys.argv[1]); p = b[120:1460, 60:800].copy(); O = 60; S = {} # Orte unten: 60 Zeilen Luft über der Krone
K = [(y + O, l, r) for y, l, r in [(498, 262, 384), (560, 238, 408), (650, 222, 428), (750, 211, 444), (850, 198, 466), (950, 176, 500), (1050, 168, 512), (1120, 158, 528), (1176, 150, 540)]]
S['rock'] = gerade(p, 498 + O, 1184 + O, K, 420, [(92, 1206), (150, 1212), (170, 1234), (230, 1224), (330, 1226), (360, 1244), (420, 1244), (500, 1236), (530, 1206), (636, 1200)], 6)
S['rock'][..., 3][:-46] = 255
S['stoff'] = voll(p[690 + O:760 + O, 285:365])
def scherbe(P, r=2):
    P = [(x, y + O) for x, y in P]; x0, y0 = min(q[0] for q in P) - r, min(q[1] for q in P) - r; x1, y1 = max(q[0] for q in P) + r, max(q[1] for q in P) + r
    a = cv2.dilate(poly(y1 - y0, x1 - x0, P, x0, y0), np.ones((3, 3), 'u1')); return np.dstack([p[y0:y1, x0:x1], a])
S['s0'] = scherbe([(234, 886), (229, 980), (199, 1040), (191, 1022), (195, 942)])
S['s1'] = scherbe([(253, 1018), (258, 1106), (234, 1164), (180, 1180), (173, 1170), (203, 1078)])
S['s2'] = scherbe([(400, 905), (432, 965), (434, 1038), (426, 1040), (395, 995), (388, 938)])
S['s3'] = scherbe([(361, 1016), (411, 1076), (419, 1196), (360, 1118)])
S['s4'] = scherbe([(496, 1052), (540, 1082), (570, 1146), (564, 1161), (530, 1140), (490, 1098)])
S['s5'] = scherbe([(355, 838), (366, 874), (356, 902), (346, 878)], 1)
S['k0'] = scherbe([(310, -8), (330, 48), (312, 96), (291, 46)]); S['k1'] = scherbe([(372, 11), (381, 50), (362, 94), (347, 56)], 1); S['k2'] = scherbe([(431, 11), (424, 55), (396, 102), (392, 62)], 1); S['k3'] = scherbe([(457, 57), (443, 86), (424, 109), (420, 88)], 1)
# Handspiegel: Wo Finger auf dem Rahmen liegen, steht derselbe Rahmen von der gegenüberliegenden Seite (halb gedreht), dazwischen die Zeilen darüber und darunter
c = p[100 + O:506 + O, 82:268].copy(); R = c[::-1, ::-1]; q = c.copy(); q[186:270, :46] = R[186:270, :46]; q[182:306, 132:] = R[182:306, 132:]
for x0, x1 in ((0, 46), (132, 186)):
    u, v = q[178, x0:x1].astype('f'), q[226, x0:x1].astype('f'); k = np.linspace(0, 1, 47)[:, None, None]; q[179:226, x0:x1] = u * (1 - k) + v * k
m = np.zeros(q.shape[:2], 'u1'); cv2.ellipse(m, (93, 203), (79, 150), -2, 0, 360, 255, -1); f = cv2.morphologyEx((q[..., 2].astype(int) - q[..., 0] > 22).astype('u1') * 255, cv2.MORPH_OPEN, np.ones((3, 3), 'u1'))
n, L, st, _ = cv2.connectedComponentsWithStats(np.maximum(m, f)); a = cv2.dilate((L == 1 + st[1:, 4].argmax()).astype('u1') * 255, np.ones((5, 5), 'u1')); S['spiegel'] = np.dstack([q, a])
packen('koenigin', S, sys.argv[2])
