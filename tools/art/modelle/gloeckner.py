"""Stoffe für das 3D-Modell des Glöckners aus den Bildern des Auftraggebers.  python3 gloeckner.py <gloeckner_kampf.jpg> <gloeckner_nah_ganz.jpg> <assets-ordner>"""
import sys, cv2, numpy as np
from schnitt import *
b = cv2.imread(sys.argv[1]); nah = cv2.imread(sys.argv[2]); S = {}
S['stein'] = voll(cv2.resize(b[562:652, 534:584], None, fx=2.4, fy=2.4, interpolation=cv2.INTER_CUBIC))
# Gesicht aus der Nahaufnahme, Augenlöcher bei y 0, Kinn unten. Aufgehellt und das Grün herausgenommen, das Licht macht das Spiel
g = nah[640:1275, 320:1040].astype('f'); l = g @ np.array([.3, .5, .2], 'f'); l = 255 * np.clip(l / 118, 0, 1) ** .78; S['gesicht'] = voll(cv2.resize(np.dstack([l * .74, l * .71, l * .69]).clip(0, 255).astype('u1'), (300, 264), interpolation=cv2.INTER_AREA))
S['helm'] = gerade(b, 424, 494, [(424, 354, 380), (430, 332, 390), (440, 318, 398), (452, 309, 404), (470, 303, 408), (494, 299, 412)], 256, None, 4, 2.4)
S['tuch'] = voll(cv2.resize(b[628:742, 336:500], None, fx=1.5, fy=1.5, interpolation=cv2.INTER_CUBIC))
# Rock mit zerrissenem Saum
p = b[780:1160, 270:640].copy(); g = np.abs(p.astype('f') - 129).max(2) >= 16; n, L, st, _ = cv2.connectedComponentsWithStats(g.astype('u1')); a = (L == 1 + st[1:, 4].argmax()).astype('u1') * 255
K = [(800, 341, 540), (850, 329, 545), (900, 324, 541), (960, 322, 530), (1040, 322, 540), (1130, 316, 580)]; Y = np.arange(800, 1150); X = np.linspace(0, 1, 380)[None]; l_, r_ = [np.interp(Y, [k[0] for k in K], [k[i] for k in K])[:, None] for i in (1, 2)]; q = cv2.remap(np.dstack([p, a]), (l_ + (r_ - l_) * X - 270).astype('f'), np.repeat((Y - 780)[:, None], 380, 1).astype('f'), cv2.INTER_LINEAR); q[:200, :, 3] = 255
q[:, 318:] = q[:, 62:0:-1]; hell = cv2.dilate((q[..., :3].max(2) > 74).astype('u1'), np.ones((5, 5), 'u1')); q[272:, :, 3][hell[272:] > 0] = 0; S['rock'] = q
S['rockh'] = np.hstack([q[:, 14:112], q[:, 111:13:-1], q[:, 30:112], q[:, 111:29:-1]])
S['seil'] = voll(cv2.resize(b[826:960, 387:403], (48, 402), interpolation=cv2.INTER_CUBIC))
packen('gloeckner', S, sys.argv[3])
