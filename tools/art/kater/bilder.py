"""Legt die zwei Bilder des Auftraggebers fürs Intro ab: die Nahaufnahme unverändert, die Szene am Thron (`kater_auftritt.jpg`, die Fassung ohne gemalte Schrift) in zwei Lagen, damit sein Schwanz sich bewegt. Hinter dem Schwanz ist nur weitergemalt, was ringsum liegt.
python3 bilder.py <nahaufnahme.jpg> <kater_auftritt.jpg> ../../../assets"""
import sys, cv2, numpy as np
from PIL import Image

nah, szene, aus = sys.argv[1:4]; WEB = cv2.IMWRITE_WEBP_QUALITY
Image.open(nah).convert('RGB').resize((1152, 2048), Image.LANCZOS).save(f'{aus}/p_intro_kater_nah.webp', quality=90, method=6)
b = cv2.resize(cv2.imread(szene), (1536, 2731), interpolation=cv2.INTER_AREA)
SCHWANZ = [(925, 1662), (945, 1725), (960, 1790), (980, 1850), (998, 1910), (1020, 1955), (1058, 2006), (1100, 2038), (1140, 2062), (1190, 2076), (1240, 2077), (1290, 2068), (1332, 2048), (1367, 2014), (1388, 1970), (1398, 1910), (1396, 1870), (1386, 1838), (1368, 1815), (1345, 1808), (1329, 1818), (1320, 1845), (1320, 1880), (1325, 1905), (1320, 1935), (1298, 1963), (1268, 1988), (1235, 2002), (1200, 2002), (1160, 1990), (1117, 1953), (1072, 1898), (1042, 1840), (1022, 1790), (1007, 1730), (997, 1665), (982, 1590), (962, 1535)]
m = np.zeros(b.shape[:2], 'u1'); cv2.fillPoly(m, [np.array(SCHWANZ, 'i4')], 255); weich = cv2.GaussianBlur(m, (0, 0), 1.3)
X0, Y0, X1, Y1 = 912, 1500, 1424, 2100  # Kasten der Lage, in 1536 breiten Bildpunkten, gleich in intro_kater.ts
cv2.imwrite(f'{aus}/p_intro_kater_schwanz.webp', np.dstack([b, weich])[Y0:Y1, X0:X1], [WEB, 88])
loch = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))); loch[:, :930] = 0; loch[:1580] = 0; k = .5
kl = cv2.resize(b, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); f = cv2.inpaint(kl, (cv2.resize(loch, (kl.shape[1], kl.shape[0])) > 0).astype('u1') * 255, 5, cv2.INPAINT_TELEA)
f = cv2.resize(f, (b.shape[1], b.shape[0]), interpolation=cv2.INTER_CUBIC).astype('f'); a = cv2.GaussianBlur(loch, (0, 0), 2)[..., None] / 255.
cv2.imwrite(f'{aus}/p_intro_kater_ganz.webp', np.clip(b * (1 - a) + f * a, 0, 255).astype('u1'), [WEB, 86])
