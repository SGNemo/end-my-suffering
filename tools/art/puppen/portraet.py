"""Porträts von Glöckner und Königin für Karte und Anzeige, aus den Bildern des Auftraggebers geschnitten.
python3 portraet.py <vorlagen> <assets>"""
import sys, os
import cv2, numpy as np
HIER = os.path.dirname(os.path.abspath(__file__))
for n, (x0, y0, x1, y1) in {'gloeckner': (120, 10, 650, 560), 'koenigin': (205, 150, 565, 595)}.items():
    b = cv2.imread(f'{sys.argv[1]}/{n}-ganz-2.png'); m = cv2.resize(cv2.imread(f'{HIER}/maske_{n}.png', 0), b.shape[1::-1]).astype('f4')/255
    m = np.clip((m-.35)/.4, 0, 1)
    if n == 'koenigin': h = np.zeros_like(m); h[284:402, 246:322] = np.clip((b[284:402, 246:322].min(2).astype('f4')-120)/50, 0, 1); m = np.maximum(m, h)  # die helle Hand fehlt in der Maske
    f = np.clip((y1-np.arange(b.shape[0]))/90, 0, 1)[:, None]; hell = np.clip((b.astype('f4')/255)**.8*1.18, 0, 1)  # auf der Karte ist es dunkel
    saum = np.clip(cv2.GaussianBlur(m, (0, 0), 5)*1.5, 0, 1)*.8; a = np.maximum(m, saum)*f; farbe = np.array([(40, 170, 130), (50, 30, 200)][n == 'koenigin'], 'f4')/255
    c = (hell*m[..., None]+farbe*(1-m[..., None])); r = (np.dstack([c, a])*255).astype('u1')[y0:y1, x0:x1]; k = 360/(y1-y0)
    cv2.imwrite(f'{sys.argv[2]}/p_{n}.webp', cv2.resize(r, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 90])
