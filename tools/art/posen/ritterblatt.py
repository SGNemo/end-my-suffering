"""Knochenritter: Auf seinem Blatt liegt das Schwert der dritten Figur über der vierten. Dieses Werkzeug schneidet es entlang der Klinge heraus
und setzt für den großen Moment die vierte Figur des zweiten Blatts daneben. python3 ritterblatt.py <kampf.jpg> <kampf_alt.jpg> <ziel.png>"""
import cv2, sys, numpy as np
a, b = cv2.imread(sys.argv[1]), cv2.imread(sys.argv[2]); h, w = a.shape[:2]; y, x = np.mgrid[:h, :w]
m = np.where(y < 850, x < 1955, x < 2070).astype('u1') * 255
cv2.fillPoly(m, [np.array([(2040, 960), (2062, 996), (2082, 1023), (2110, 1044), (2170, 1083), (2250, 1138), (2330, 1192), (2372, 1222), (2402, 1258), (2427, 1296), (2385, 1288), (2338, 1270), (2280, 1240), (2200, 1194), (2140, 1148), (2098, 1112), (2060, 1086), (2040, 1080)])], 255)
grau = np.median(a[:60].reshape(-1, 3), 0); m = cv2.GaussianBlur(m, (0, 0), 1)[..., None] / 255.; links = a * m + grau * (1 - m)
b = b.copy(); b[(y > 980) & (x < 2088)] = np.median(b[:60].reshape(-1, 3), 0); rechts = b[:, 1900:].astype('f');
aus = np.full((h, 2480 + rechts.shape[1], 3), grau, 'f'); aus[:, :2480] = links[:, :2480]; aus[:, 2480:] = np.clip(rechts - np.median(b[:60].reshape(-1, 3), 0) + grau, 0, 255); cv2.imwrite(sys.argv[3], aus.astype('u1'))
