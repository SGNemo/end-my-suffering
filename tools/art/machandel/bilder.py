"""Bilder des Auftraggebers fürs Intro des Machandelvogels: Nahaufnahme und Ganzbild nur kleiner gepackt, in der Szene im Wacholder wird der Mühlstein zur eigenen Ebene, damit er am Schnabel schwingen kann.
python3 bilder.py <ordner mit machandel_nah|ganz|auftritt.jpg> ../../../assets"""
import sys, cv2, numpy as np
ein, aus = sys.argv[1:3]
def lege(n, b, g=84): cv2.imwrite(f'{aus}/p_intro_machandel_{n}.webp', b, [cv2.IMWRITE_WEBP_QUALITY, g])
for n in ('nah', 'ganz'): lege(n, cv2.resize(cv2.imread(f'{ein}/machandel_{n}.jpg'), (1080, 1920), interpolation=cv2.INTER_AREA), 82)
b = cv2.resize(cv2.imread(f'{ein}/machandel_auftritt.jpg'), (2000, 1125), interpolation=cv2.INTER_AREA)
# Umrisse in dreifacher Größe ab (780, 360)
P = lambda q: (np.array(q, 'f') / 3 + (780, 360))
AUSSEN = P([(78, 960), (80, 1062), (104, 1112), (204, 1216), (298, 1253), (384, 1247), (470, 1198), (545, 1177), (694, 1040), (786, 920), (824, 772), (829, 680), (806, 622), (734, 550), (660, 514), (592, 518), (468, 557), (293, 668), (177, 770), (102, 905)])
LOCH = P([(326, 962), (360, 892), (400, 826), (480, 772), (553, 752), (500, 850), (395, 940)]); SCHNABEL = P([(394, 352), (400, 560), (403, 690), (419, 777), (442, 690), (470, 550), (500, 400)])
def maske(*p, voll=1):
    m = np.zeros((1125 * 4, 2000 * 4), 'u1'); [cv2.fillPoly(m, [np.round(q * 4).astype('i4')], w) for q, w in p]; return cv2.resize(m, (2000, 1125), interpolation=cv2.INTER_AREA)
stein = maske((AUSSEN, 255), (LOCH, 0)); schnabel = maske((SCHNABEL, 255))
# Der Hof hinter dem Stein: grob gefüllt, das meiste bleibt verdeckt
loch = cv2.dilate(stein, np.ones((9, 9), 'u1')); loch[cv2.dilate(schnabel, np.ones((3, 3), 'u1')) > 0] = 0
kl = cv2.resize(b, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); f = cv2.resize(cv2.inpaint(kl, (cv2.resize(np.maximum(loch, cv2.dilate(schnabel, np.ones((13, 13), 'u1'))), (kl.shape[1], kl.shape[0])) > 20).astype('u1'), 9, cv2.INPAINT_TELEA), (2000, 1125), interpolation=cv2.INTER_CUBIC).astype('f')
f = cv2.GaussianBlur(f, (0, 0), 3) + np.random.default_rng(2).normal(0, 1.6, (1125, 2000, 1)); a = cv2.GaussianBlur(loch, (0, 0), 1.6)[..., None] / 255.; lege('baum', np.clip(b * (1 - a) + f * a, 0, 255).astype('u1'), 80)
# Der Stein allein, unter dem Schnabel mit seinem eigenen Korn gefüllt
s = cv2.inpaint(b, cv2.dilate(schnabel, np.ones((5, 5), 'u1')), 5, cv2.INPAINT_TELEA); x, y, w, h = 792, 520, 276, 272; lege('stein', np.dstack([s, stein])[y:y + h, x:x + w], 88)
