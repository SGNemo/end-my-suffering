"""Zerlegt die Szene „geist_auftritt“ des Auftraggebers in Gruft und Figur, damit er im Intro aus der Flasche steigt und schwebt. Gezeichnet wird nichts dazu, nur die Fläche hinter ihm gefüllt.
python3 auftritt.py <geist_auftritt.jpg> ../../../assets
Der Umriss P liegt mit etwas Luft um Figur und Rauch, in Punkten einer 2000 breiten Ansicht. KASTEN (Ausschnitt der Figur) steht gleich in `src/game/intro_geist.ts`."""
import sys, cv2, numpy as np
B, HO = 2400, 1350; b = cv2.resize(cv2.imread(sys.argv[1]), (B, HO), interpolation=cv2.INTER_AREA); f = B / 2000
P = [(1255, 40), (1330, 14), (1440, 6), (1492, 60), (1484, 112), (1446, 150), (1456, 200), (1510, 250), (1546, 300), (1528, 420), (1540, 540), (1566, 640), (1566, 700), (1552, 800), (1530, 836), (1480, 836), (1440, 856), (1412, 900), (1372, 926), (1328, 926), (1318, 884), (1258, 856), (1240, 802), (1130, 776), (1112, 834), (1066, 834), (1062, 768), (1090, 690), (1104, 620), (1136, 560), (1146, 520), (1186, 450), (1196, 390), (1146, 300), (1156, 250), (1156, 170), (1196, 90)]
m = np.zeros((HO, B), 'f'); cv2.fillPoly(m, [np.int32(np.array(P) * f)], 1.)
weit = lambda r, w: cv2.GaussianBlur(cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)), (0, 0), w)
flasche = np.clip((np.arange(HO) / f - 905) / 22, 0, 1)[:, None]; F = weit(15, 8) * (1 - flasche)   # unten bleibt der Flaschenhals im Bild stehen
x0, y0, x1, y1 = KASTEN = [int(v * f) for v in (1030, 0, 1600, 940)]
cv2.imwrite(f'{sys.argv[2]}/p_intro_geist_steigt.webp', np.dstack([b, (F * 255).astype('u1')])[y0:y1, x0:x1], [cv2.IMWRITE_WEBP_QUALITY, 90])
# Gruft ohne ihn: klein auffüllen, weich ansetzen, Korn darüber
w = weit(5, 4) * (1 - flasche); k = .2; kl = cv2.resize(b, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); lo = (cv2.resize(weit(9, 1), (kl.shape[1], kl.shape[0])) > .05).astype('u1')
g = cv2.resize(cv2.GaussianBlur(cv2.inpaint(kl, lo, 8, cv2.INPAINT_TELEA), (0, 0), 1), (B, HO), interpolation=cv2.INTER_CUBIC).astype('f') + np.random.default_rng(3).normal(0, 1.4, (HO, B, 1))
cv2.imwrite(f'{sys.argv[2]}/p_intro_geist_gruft.webp', (b * (1 - w[..., None]) + g * w[..., None]).clip(0, 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 86]); print(KASTEN)
