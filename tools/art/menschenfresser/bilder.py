"""Legt die drei Bilder des Auftraggebers fürs Intro ab, unverändert, nur kleiner gepackt. Dazu eine kleine Lage `dunkel`: dieselbe Hauswand, nachdem jemand im Fenster das Licht gelöscht hat (das warme Licht ist herausgerechnet, nichts gemalt).
python3 bilder.py <ordner mit menschenfresser_*.jpg> ../../../assets"""
import sys, cv2, numpy as np
from PIL import Image
D, aus = sys.argv[1]+'/menschenfresser_', sys.argv[2]+'/p_intro_menschenfresser_'; WEB = cv2.IMWRITE_WEBP_QUALITY
Image.open(D+'nah.jpg').convert('RGB').resize((1080, 1920), Image.LANCZOS).save(aus+'nah.webp', quality=82, method=6)
Image.open(D+'ganz.jpg').convert('RGB').resize((1080, 1920), Image.LANCZOS).save(aus+'ganz.webp', quality=82, method=6)
b = cv2.resize(cv2.imread(D+'auftritt.jpg'), (2208, 1242), interpolation=cv2.INTER_AREA); f = 2208/1920; cv2.imwrite(aus+'auftritt.webp', b, [WEB, 82])
X0, Y0, X1, Y1 = 420, 560, 1180, 1080  # Ausschnitt in Bildpunkten einer 1920 breiten Szene, gleich in intro_menschenfresser.ts
k = b[round(Y0*f):round(Y1*f), round(X0*f):round(X1*f)].astype('f'); h, w = k.shape[:2]; B, G, R = k[..., 0], k[..., 1], k[..., 2]
warm = np.clip((R-B-6)/34, 0, 1); hell = np.clip((k.max(2)-150)/70, 0, 1); a = cv2.GaussianBlur(np.maximum(warm, hell*(R > B)), (0, 0), 3)
y, x = np.mgrid[:h, :w].astype('f'); r = lambda v, b_: np.clip(v/b_, 0, 1); a *= r(x, 90)*r(w-x, 90)*r(y, 50)  # weiche Ränder, unten endet das Bild
grund = (np.minimum(B, R)*.62)[..., None]*np.array([1.20, 1.02, .88], 'f'); fenster = np.clip((k.max(2)-190)/50, 0, 1)[..., None]; dunkel = grund*(1-fenster)+np.array([26, 21, 17], 'f')*fenster
cv2.imwrite(aus+'dunkel.webp', np.dstack([dunkel, a*255]).clip(0, 255).astype('u1'), [WEB, 80])
# Brustbild für Karte und Anzeige aus der eigenen Gesichtszeichnung: python3 bilder.py <ordner> <assets> <menschenfresser_g1.png>
if len(sys.argv) > 3:
    q = cv2.imread(sys.argv[3], -1)[:960].astype('f'); q = cv2.copyMakeBorder(q, 14, 0, 14, 14, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0)); a = q[..., 3]/255; saum = np.clip(cv2.GaussianBlur(a, (0, 0), 9)*1.5, 0, 1)*.8; u = np.clip((len(q)-np.arange(len(q)))/180, 0, 1)[:, None]
    p = np.dstack([q[..., :3]*a[..., None]+np.array([42, 92, 170], 'f')*(1-a[..., None]), np.maximum(a, saum)*u*255]).clip(0, 255).astype('u1'); s = 360/len(p); cv2.imwrite(sys.argv[2]+'/p_menschenfresser.webp', cv2.resize(p, None, fx=s, fy=s, interpolation=cv2.INTER_AREA), [WEB, 90])
