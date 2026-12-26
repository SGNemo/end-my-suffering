"""Legt die zwei Bilder des Auftraggebers fürs Intro ab: die Nahaufnahme und seine Szene im Hohlweg. Beide bleiben unverändert (nur kleiner gepackt).
Aus der Szene kommt zusätzlich er selbst mit seinem Rad als eigener Ausschnitt mit weichem Rand (`_vorn`), damit er im Spiel vor dem Weg näher kommt.
Der Boden zwischen Beinen, Mantel und Speichen darf mit: Er liegt immer über derselben Stelle der Szene. Alle Orte in Bildpunkten einer 1920 breiten Szene.
python3 bilder.py <nahaufnahme.jpg> <auftritt.jpg> ../../../assets"""
import sys

import cv2
import numpy as np
from PIL import Image

nah, szene, aus = sys.argv[1:4]
Image.open(nah).convert('RGB').resize((1152, 2048), Image.LANCZOS).save(f'{aus}/p_intro_heinrich_nah.webp', quality=90, method=6)

W, H, FEIN = 1920, 1080, 1.2
bild = Image.open(szene).convert('RGB')
klein = np.asarray(bild.resize((W, H), Image.LANCZOS))
# Grober Umriss, innerhalb davon sucht GrabCut die Kante
GROB = [[1290, 55], [1365, 80], [1360, 170], [1400, 205], [1430, 235], [1470, 390], [1515, 500], [1540, 560], [1600, 585], [1625, 650], [1690, 760], [1680, 900], [1620, 975], [1500, 900], [1440, 885], [1395, 860], [1370, 985], [1300, 985], [1300, 1050], [1220, 1050], [1225, 870], [1080, 875], [1025, 745], [1120, 620], [1185, 500], [1115, 415], [1160, 240], [1205, 190], [1245, 170], [1235, 80]]
# Der untere Reifen des Rads liegt braun auf braunem Boden, ihn findet GrabCut nicht
RAD = [[1640, 665], [1670, 710], [1684, 770], [1686, 830], [1675, 890], [1655, 935], [1625, 960], [1590, 962], [1550, 935], [1510, 890], [1480, 830], [1540, 700]]


def ellipse(n):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


grob = np.zeros((H, W), np.uint8)
cv2.fillPoly(grob, [np.array(GROB)], 1)
m = np.full((H, W), cv2.GC_BGD, np.uint8)
m[cv2.dilate(grob, ellipse(17)) > 0] = cv2.GC_PR_BGD
m[grob > 0] = cv2.GC_PR_FGD
m[cv2.erode(grob, ellipse(61)) > 0] = cv2.GC_FGD
hell = (np.sqrt(klein / 255.) * 255).astype(np.uint8)
cv2.grabCut(hell, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
f = np.isin(m, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
_, l, st, _ = cv2.connectedComponentsWithStats(f)
f = cv2.morphologyEx((l == 1 + np.argmax(st[1:, 4])).astype(np.uint8), cv2.MORPH_CLOSE, ellipse(17))
cv2.fillPoly(f, [np.array(RAD)], 1)
rand = cv2.GaussianBlur(f * 255, (0, 0), 1.6)

gross = bild.resize((round(W * FEIN), round(H * FEIN)), Image.LANCZOS)
gross.save(f'{aus}/p_intro_heinrich_auftritt.webp', quality=84, method=6)
X0, Y0, X1, Y1 = 1010, 40, 1710, 1060  # steht genauso in intro_heinrich.ts (VORN)
kasten = tuple(round(v * FEIN) for v in (X0, Y0, X1, Y1))
vorn = gross.crop(kasten).convert('RGBA')
vorn.putalpha(Image.fromarray(rand).resize(gross.size, Image.BILINEAR).crop(kasten))
vorn.save(f'{aus}/p_intro_heinrich_vorn.webp', quality=86, method=6)
