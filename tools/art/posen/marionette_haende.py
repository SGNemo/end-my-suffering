"""Die zwei Hände über der Marionette, aus der ganzen Figur des Auftraggebers geschnitten und nur aufgehellt (im Kampf gibt es dort kaum Licht). Die gemalten Fäden darüber fallen weg, im Spiel hängen echte daran.
python3 marionette_haende.py <marionette_ganz.jpg>   schreibt assets/p_blatt_marionette_haende.webp: links die linke, rechts die rechte Hand, je 540x420."""
import os, sys
import cv2, numpy as np
A = os.path.dirname(os.path.abspath(__file__)) + '/../../../assets/'
c = cv2.imread(sys.argv[1])[100:620, 120:1400]; h = (255 * (c / 255.) ** .45).clip(0, 255).astype('u1')
P = np.array([[40,235],[85,200],[90,165],[150,140],[165,112],[210,110],[250,112],[290,60],[320,48],[350,55],[375,80],[405,110],[430,155],[435,185],[410,197],[385,185],[360,155],[330,130],[322,180],[350,225],[385,245],[430,250],[490,272],[528,290],[525,315],[500,330],[430,328],[380,312],[320,325],[260,335],[215,335],[195,345],[220,395],[215,425],[190,425],[165,390],[150,355],[110,360],[95,340],[85,370],[115,385],[140,430],[120,443],[90,420],[65,390],[45,360],[25,325],[30,280]])
bahn = np.zeros(c.shape[:2], 'u1')
for x0, y0, x1, y1 in ((250, 0, 278, 520), (374, 0, 404, 520), (910, 0, 878, 520), (1043, 0, 1033, 520), (479, 0, 482, 450), (780, 0, 778, 520)): cv2.line(bahn, (x0, y0), (x1, y1), 255, 11)
h = cv2.inpaint(h, bahn, 6, cv2.INPAINT_TELEA); aus = []
for q, x in ((P, 0), (np.stack([1275 - P[:, 0], P[:, 1] - 10], 1), 735)):
    innen = cv2.fillPoly(np.zeros(c.shape[:2], 'u1'), [q.astype('i4')], 1); k = np.ones((3, 3), 'u1'); m = np.full(innen.shape, cv2.GC_BGD, 'u1'); m[cv2.dilate(innen, k, iterations=9) > 0] = cv2.GC_PR_BGD; m[innen > 0] = cv2.GC_PR_FGD; m[cv2.erode(innen, k, iterations=7) > 0] = cv2.GC_FGD
    cv2.grabCut(cv2.GaussianBlur(h, (0, 0), 1.2), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK); a = np.isin(m, (1, 3)).astype('u1'); a = cv2.morphologyEx(cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((5, 5), 'u1')), cv2.MORPH_CLOSE, np.ones((9, 9), 'u1'))
    n, L, S, _ = cv2.connectedComponentsWithStats(a); a = (L == 1 + S[1:, 4].argmax()).astype('f'); a = cv2.GaussianBlur(a, (0, 0), 1.3); f = h.astype('f'); f = f + (f - cv2.GaussianBlur(f, (0, 0), 14)) * .5
    # Am Handrücken laufen sie nach oben hin ins Dunkel aus
    aus.append(np.dstack([f, a * 255])[30:450, x:x + 540])
cv2.imwrite(A + 'p_blatt_marionette_haende.webp', np.hstack(aus).clip(0, 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 90])
