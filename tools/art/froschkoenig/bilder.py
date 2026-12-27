"""Legt die drei Bilder des Auftraggebers fürs Intro ab: Nahaufnahme und Ganzbild unverändert (nur kleiner gepackt), die Szene am Brunnen in zwei Lagen, damit die goldene Kugel hereinrollen kann. Unter ihr ist nur weitergemalt, was ringsum liegt.
python3 bilder.py <ordner mit froschkoenig_*.jpg> ../../../assets"""
import sys, cv2, numpy as np
from PIL import Image
D, aus = sys.argv[1]+'/froschkoenig_', sys.argv[2]+'/p_intro_froschkoenig_'; WEB = cv2.IMWRITE_WEBP_QUALITY
Image.open(D+'nah.jpg').convert('RGB').resize((1152, 2048), Image.LANCZOS).save(aus+'nah.webp', quality=88, method=6)
Image.open(D+'ganz.jpg').convert('RGB').resize((1080, 1920), Image.LANCZOS).save(aus+'ganz.webp', quality=82, method=6)
b = cv2.resize(cv2.imread(D+'auftritt.jpg'), (2208, 1242), interpolation=cv2.INTER_AREA); f = 2208/1920  # 1.15fach
CX, CY, R = 783, 865, 112  # Kugel in Bildpunkten einer 1920 breiten Szene, gleich in intro_froschkoenig.ts
y, x = np.mgrid[:b.shape[0], :b.shape[1]]; d = np.hypot(x-CX*f, y-CY*f)/f
hsv = cv2.cvtColor(b, cv2.COLOR_BGR2HSV); m = ((d < R+4) & (hsv[..., 1] > 118) & (hsv[..., 0] < 32) & (hsv[..., 2] > 26)).astype('u1'); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((25, 25), 'u1')); L, n = cv2.connectedComponents(m)[1], 0; g = np.bincount(L.ravel()); g[0] = 0; m = (L == g.argmax()).astype('u1')
(ex, ey), r = cv2.minEnclosingCircle(cv2.findContours(m, 0, 2)[0][0]); print('Kugel', ex/f, ey/f, r/f)
if abs(r/f-R) > 12: ex, ey, r = CX*f, CY*f, R*f
a = np.clip((r-1-np.hypot(x-ex, y-ey))/2+.5, 0, 1); K = round((R+8)*f); X, Y = round(CX*f), round(CY*f)
cv2.imwrite(aus+'kugel.webp', np.dstack([b, a*255])[Y-K:Y+K, X-K:X+K].astype('u1'), [WEB, 88])
loch = (np.hypot(x-ex, (y-ey)) < r+5) | (np.hypot((x-ex)/1.15, (y-ey-r*.92)/.34) < r);
fl = np.roll(b, (-6, -292), (0, 1)).astype('f')*.72  # der nasse Stein gleich rechts daneben, dunkler
u = cv2.GaussianBlur(loch.astype('f'), (0, 0), 9)[..., None]; cv2.imwrite(aus+'auftritt.webp', np.clip(b*(1-u)+fl*u, 0, 255).astype('u1'), [WEB, 80])
