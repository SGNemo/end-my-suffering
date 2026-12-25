"""Zahnfee als Händlerin aus ihren drei Gesichtern (freundlich, tückisch, kippt): python3 haendlerin.py <ordner mit zahnfee_nah_*.jpg>
Stellt sie ohne Halle und Flügel frei (die verrät sie erst im Kampf) und schreibt assets/p_gross_zahnfee.webp, _2 und _3. Nichts wird nachgezeichnet."""
import cv2, os, sys, numpy as np
from scipy import ndimage as nd
R = os.path.dirname(os.path.abspath(__file__)) + '/../../../'
# Grober Umriss in 768 × 1280, innen sicher, außen sicher nicht
INNEN = [(384, 205), (450, 230), (490, 330), (505, 480), (520, 640), (625, 700), (640, 800), (640, 960), (640, 1279), (130, 1279), (130, 900), (145, 720), (260, 640), (262, 480), (270, 340), (310, 230)]
AUSSEN = [(384, 165), (480, 195), (540, 300), (560, 470), (590, 620), (672, 650), (690, 800), (700, 1000), (740, 1279), (20, 1279), (70, 980), (85, 780), (110, 660), (190, 610), (205, 470), (220, 300), (290, 190)]
for datei, teil in (('freundlich', ''), ('tueckisch', '_2'), ('kippt', '_3')):
    b = cv2.imread(f'{sys.argv[1]}/zahnfee_nah_{datei}.jpg'); H, W = b.shape[:2]; h = round(W * 1280 / 768); o = int((H - h) * .3); b = cv2.resize(b[o:o + h], (768, 1280), interpolation=cv2.INTER_CUBIC)
    m = np.full(b.shape[:2], cv2.GC_BGD, 'u1'); cv2.fillPoly(m, [np.array(AUSSEN)], cv2.GC_PR_BGD); cv2.fillPoly(m, [np.array(INNEN)], cv2.GC_PR_FGD); y, x = np.mgrid[:1280, :768]
    kern = np.zeros_like(m); cv2.fillPoly(kern, [((np.array(INNEN) - (384, 760)) * (.86, .95) + (384, 760)).astype(int)], 1); m[kern > 0] = cv2.GC_FGD
    cv2.grabCut(b, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK); a = np.isin(m, (1, 3)).astype('u1'); a = cv2.morphologyEx(cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), 'u1')), cv2.MORPH_CLOSE, np.ones((7, 7), 'u1'))
    L, n = nd.label(a); a = np.ascontiguousarray((L == 1 + np.bincount(L.ravel())[1:].argmax()).astype('f4')); a = cv2.GaussianBlur(cv2.erode(a, np.ones((2, 2), 'u1')), (0, 0), 1.3)
    cv2.imwrite(R + f'assets/p_gross_zahnfee{teil}.webp', np.dstack([b, a * 255]).clip(0, 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 88])
