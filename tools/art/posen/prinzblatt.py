"""Kampfblatt des Kerzenprinzen: Dort liegen die Figuren übereinander. Holt die ersten beiden heraus und stellt sie getrennt nebeneinander.
   python3 prinzblatt.py <prinz_kampf.jpg> <ordner>/prinz_paar.png"""
import cv2, sys, numpy as np
b = cv2.imread(sys.argv[1]); bg = np.median(b[:20].reshape(-1, 3), 0); H, W = b.shape[:2]
flaeche = lambda *p: cv2.fillPoly(np.zeros((H, W), 'u1'), [np.array(p)], 255) > 0
KLINGE = flaeche((92, 1206), (178, 1144), (300, 1091), (500, 1003), (655, 941), (680, 928), (745, 905), (745, 965), (717, 979), (700, 1002), (640, 1016), (500, 1073), (300, 1150), (200, 1194))
EINS = flaeche((0, 80), (880, 80), (880, 440), (690, 600), (690, 1085), (645, 1120), (600, 1260), (590, 1520), (0, 1520))
ZWEI = flaeche((900, 240), (1130, 240), (1140, 400), (1200, 520), (1200, 700), (1165, 868), (1200, 893), (1250, 923), (1300, 948), (1342, 988), (1367, 1028), (1380, 1050), (1381, 1098), (1345, 1070), (1338, 1050), (1300, 978), (1270, 952), (1215, 928), (1203, 940), (1250, 982), (1300, 1042), (1327, 1085), (1355, 1125),
  (1354, 1145), (1356, 1167), (1336, 1152), (1335, 1180), (1347, 1195), (1337, 1207), (1331, 1227), (1304, 1274), (1290, 1200), (1275, 1180), (1266, 1215), (1259, 1250), (1264, 1270), (1273, 1300), (1287, 1345), (1291, 1370), (1320, 1410), (1340, 1450), (1340, 1475), (1290, 1482), (1254, 1457), (1249, 1434), (1235, 1412), (1234, 1366), (1230, 1352), (1198, 1280), (1165, 1255), (1060, 1300), (800, 1500), (620, 1500), (620, 1400), (640, 1270), (645, 1130), (690, 1090), (705, 1040), (700, 1000), (715, 976), (705, 850), (690, 780), (690, 620), (860, 440))
GENAU = flaeche((106, 1202), (180, 1151), (300, 1100), (500, 1012), (650, 954), (679, 937), (700, 939), (745, 916), (745, 964), (717, 980), (700, 1001), (640, 1012), (500, 1067), (300, 1144), (200, 1191), (106, 1205))
# Die fremde Klinge liegt quer über seinem Mantel. Was dahinter ist, ergänzen die Ränder: jede Falte läuft von der Ober- zur Unterkante weiter (im Spiel etwa zehn Bildpunkte)
q = b.astype('f'); q[870:1000, 688:] = bg; q0 = q.copy()
for x in range(690):
    y = np.where(KLINGE[:, x])[0]
    if not len(y): continue
    o, u = y.min() - 2, y.max() + 2; m = np.interp(x, [180, 390, 600], [-.17, .0, .32])
    for v in range(o, u + 1):
        t = (v - o) / (u - o); k = t * t * (3 - 2 * t); q[v, x] = q0[o, int(np.clip(x - m * (v - o), 0, 689))] * (1 - k) + q0[u, int(np.clip(x + m * (u - v), 0, 689))] * k
q = q.clip(0, 255).astype('u1')
aus = np.full((H, 900, 3), bg, 'u1'); a = aus[:, :900]; a[EINS[:, :900]] = q[:, :900][EINS[:, :900]]
Z = (ZWEI | GENAU); w = np.full((H, 1500, 3), bg, 'u1'); w[Z[:, :1500]] = b[:, :1500][Z[:, :1500]]
aus = np.concatenate([aus[:, :900], w], 1); cv2.imwrite(sys.argv[2], aus)
