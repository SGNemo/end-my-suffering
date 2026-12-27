"""Der echte Wolfsrachen der Rotkappe: python3 rachen.py <rachen_2.png aus heldenkarten.py> <assets>
   Trennt den offenen Rachen in zwei Hälften (oben p_rachen_a, unten p_rachen_b), beide gleich groß, damit das Spiel sie um dasselbe Kiefergelenk drehen kann (KIEFER in src/game/rachen.ts).
   Schwarzes Fell vor schwarzem Grund findet kein Modell: Die Umrisse stehen deshalb hier von Hand, in Bildpunkten der Vorlage. Neues Bild heißt neue Umrisse."""
import cv2, sys, numpy as np
bild, ziel = sys.argv[1:3]; b = cv2.imread(bild).astype('f'); H, W = b.shape[:2]; rng = np.random.default_rng(4); yy, xx = np.mgrid[0:H, 0:W].astype('f'); glatt = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
def flaeche(p, weich):
    m = np.zeros((H, W), 'u1'); cv2.fillPoly(m, [np.array(p, 'i4')], 255, cv2.LINE_AA); return cv2.GaussianBlur(m, (0, 0), weich).astype('f') / 255
KOPF = [(0, 225), (30, 200), (64, 190), (56, 130), (62, 100), (90, 92), (130, 105), (180, 150), (230, 148), (300, 164), (350, 166), (388, 140), (412, 111), (428, 114), (428, 160), (420, 212), (456, 252), (482, 312), (498, 340), (560, 358), (589, 378), (591, 402), (582, 424), (583, 450), (576, 478)]
FANG = [(566, 474), (565, 526), (553, 527), (540, 488), (490, 474), (474, 530), (463, 530), (457, 468)]
LIPPE = [(440, 468), (400, 463), (352, 474), (326, 490), (318, 510)]; HALS = [(330, 580), (290, 700), (180, 911), (0, 911)]
# Fell franst am Rand aus: Der Umriss wird mit feinem, schrägem Rauschen verschoben. Zähne und Lippe bleiben scharf
r = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype('f'), (0, 0), 1.3); M = cv2.getRotationMatrix2D((W / 2, H / 2), 28, 1); r = cv2.warpAffine(cv2.blur(r, (15, 1)), M, (W, H), borderMode=cv2.BORDER_REFLECT); r /= r.std()
weichrand = flaeche(KOPF + FANG + LIPPE + HALS, 5); fell = glatt((weichrand - .5 + r * .13) / .34 + .25); scharf = flaeche(KOPF + FANG + LIPPE + HALS, .9); wo = glatt((xx - 440) / 60) * glatt((yy - 300) / 60); wo = np.maximum(wo, flaeche([(300, 440), (470, 440), (470, 560), (300, 560)], 6))
hals = glatt(xx / 230) * glatt((800 - yy) / 330 + np.clip((xx - 300) / 60, 0, 1) * 2) * glatt((yy - 60) / 40); oben = (fell * (1 - wo) + scharf * wo) * hals
UNTEN = [(312, 470), (330, 390), (452, 385), (441, 455), (441, 480), (428, 530), (446, 590), (468, 636), (480, 640), (512, 600), (517, 606), (505, 650), (503, 682), (484, 700), (478, 722), (440, 737), (395, 728), (360, 706), (330, 760), (240, 840), (180, 760), (240, 600)]
unten = flaeche(UNTEN, 1) * glatt((xx - 200) / 110 + np.clip((560 - yy) / 60, 0, 1)) * glatt((790 - yy - np.clip((400 - xx) / 90, 0, 1) * 70) / 130)
U = b.copy(); f = flaeche([(296, 370), (470, 370), (446, 440), (438, 482), (352, 486), (322, 520), (296, 520)], 3)[..., None]; U = U * (1 - f) + np.array([12, 9, 15]) * f  # Mundhöhle, auch wo sie unter der oberen Hälfte liegt
for n, c, m in (('a', b, oben), ('b', U, unten)):
    c = 255 * (np.clip(c, 0, 255) / 255) ** .78; q = np.dstack([c, m * 255]).clip(0, 255).astype('u1')[60:800]; cv2.imwrite(f'{ziel}/p_rachen_{n}.webp', q, [cv2.IMWRITE_WEBP_QUALITY, 88])
print('Gelenk ab Bildmitte', 318 - W // 2, 500 - 60 - 370, 'weit', 590 - 318)
# Der Wolf von vorn (wolfsstunde_1.png im selben Ordner): Er steht beim ersten Biss riesig im Dunkel hinter ihr. Nur Gesicht und Ohren, nach außen verliert er sich im Rauch
import os
v = cv2.imread(os.path.join(os.path.dirname(bild), 'wolfsstunde_1.png')).astype('f')[170:760, 70:570]; h, w = v.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype('f')
OHR = [(28, 20), (120, 45), (165, 90), (250, 70), (330, 92), (385, 40), (450, 10), (462, 110), (440, 190), (470, 330), (400, 470), (250, 560), (110, 470), (50, 330), (50, 190), (25, 110)]
m = np.zeros((h, w), 'u1'); cv2.fillPoly(m, [np.array(OHR, 'i4')], 255); m = cv2.GaussianBlur(m, (0, 0), 16).astype('f') / 255; m = np.clip((m - .5) / .5, 0, 1) ** .8 * np.clip((560 - y) / 230, 0, 1)
cv2.imwrite(f'{ziel}/p_rachen_c.webp', np.dstack([255 * (v / 255) ** .9, m * 255]).clip(0, 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 86])
