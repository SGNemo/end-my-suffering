"""Stoffe für das 3D-Modell des Rattenfängers aus den Blättern des Auftraggebers.  python3 faenger.py <faenger_kampf.jpg> <faenger_reaktion.jpg> <assets-ordner>"""
import sys, cv2, numpy as np
from schnitt import *
k = cv2.imread(sys.argv[1]); r = cv2.imread(sys.argv[2]); S = {}
def hell(p, ab): return p.astype('f').max(2) > ab
# Rock, Weste und Halstuch: beide Hälften einzeln geradegezogen, das Haar auf der linken Schulter weicht der gespiegelten rechten
C = [(350, 2410), (470, 2428), (600, 2436), (720, 2446)]; Y = [y for y, _ in C]
p = r.copy(); h = hell(p[340:470, 2440:2530], 95); p[340:470, 2440:2530] = flicken(p[340:470, 2440:2530], h, 5, 9)
L = gerade(p, 362, 712, [(y, a, c + 5) for (y, c), a in zip(C, (2290, 2304, 2345, 2322))], 120); R = gerade(p, 362, 712, [(y, c - 5, b) for (y, c), b in zip(C, (2478, 2508, 2530, 2538))], 120)
w = np.clip((np.arange(350) - 82) / 16, 0, 1)[:, None, None]; L = (L * w + R[:, ::-1] * (1 - w)).astype('u1'); S['rock'] = voll(np.hstack([L, R])[..., :3])
S['ruecken'] = gerade(k, 445, 640, [(445, 935, 1040), (560, 930, 1050), (640, 910, 1032)], 160)
S['aermel'] = voll(cv2.resize(k[545:572, 890:960], (128, 64)))
S['schal'] = voll(k[426:478, 345:450])
S['stoff'] = voll(k[560:630, 945:1005])
packen('faenger', S, sys.argv[3], 560)
