"""Legt die zwei Bilder des Auftraggebers fürs Intro ab: Nahaufnahme und die Szene am Kamin.
Die Szene hat fünf goldene Strähnen, er hat aber genau drei Haare: WEG (Linienzüge in Punkten eines 1920 breiten Bilds) werden schwarz.
python3 bilder.py <teufel_nah.jpg> <teufel_auftritt.jpg> ../../../assets"""
import sys
import cv2
import numpy as np
from PIL import Image

WEG = [([(1140, 287), (1141, 274), (1145, 264), (1152, 262)], 8), ([(1214, 246), (1224, 248), (1236, 258), (1248, 262), (1258, 261)], 6)]
nah, szene, aus = sys.argv[1:4]
Image.open(nah).convert('RGB').resize((1152, 2048), Image.LANCZOS).save(f'{aus}/p_intro_teufel_nah.webp', quality=90, method=6)
a = np.array(Image.open(szene).convert('RGB')); f = a.shape[1] / 1920
m = np.zeros(a.shape[:2], np.uint8)
for zug, dick in WEG:
    cv2.polylines(m, [np.int32(np.array(zug) * f)], False, 255, int(dick * f))
g = a.astype(int); gold = (np.minimum(g[..., 0], g[..., 1]) - g[..., 2] > 14) & (m > 0)
gold = cv2.dilate(gold.astype(np.uint8) * 255, np.ones((5, 5), np.uint8)) & m
grau = cv2.GaussianBlur((gold > 0).astype(np.float32), (0, 0), 1.0)[..., None]
dunkel = np.array([19, 17, 21]) + (g.mean(2, keepdims=True) * .05)
a = np.uint8(np.clip(g * (1 - grau) + dunkel * grau, 0, 255))
Image.fromarray(a).resize((2304, 1296), Image.LANCZOS).save(f'{aus}/p_intro_teufel_szene.webp', quality=88, method=6)
