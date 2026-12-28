"""Hände, Stiefel und Gesicht des Menschenfressers für `boss.py`: python3 menschenfresser.py <ordner mit menschenfresser_*.jpg> <ziel>
Er ist zu groß fürs Bild. In den Blättern enden Ärmel und Hose glatt abgeschnitten, im Spiel reichen sie über den Bildrand hinaus: Der Stoff wird entlang des Arms weitergezogen und läuft in die Nacht aus. Sonst nur ausschneiden, nichts nachzeichnen.
Danach: python3 boss.py menschenfresser <ziel>, python3 tiefe.py menschenfresser <modell>. Orte in boss.json gelten für die Bilder in <ziel> (Maß 1400 breit je Blatt, mal F)."""
import cv2, os, sys, numpy as np
os.environ['FREI'] = 'hart,ganz'
from schneiden import freistellen
VON, NACH = sys.argv[1:3]; F = 1360 / 1400 * 2; L = 430  # Bildpunkte je Maß, Länge des angesetzten Stoffs
# Blatt, linke oder rechte Hälfte, Enden des Schnitts A, B (Maß 1400), Länge
TEILE = {'k1': ('kampf', 0, (388, 57), (560, 100), L), 'k2': ('kampf', 1, (1168, 112), (1310, 268), L), 'r1': ('reaktion', 0, (450, 73), (623, 125), 300), 'r2': ('reaktion', 1, (1144, 76), (1302, 182), L),
         'a1': ('angriff', 0, (582, 114), (680, 284), L), 'a2': ('angriff', 1, (1166, 116), (1330, 234), L), 'm1': ('moment', 0, (585, 111), (678, 283), L), 'm2': ('moment', 1, (1212, 106), (1337, 281), L), 'g1': ('gesicht', 0, None, None, 0), 'g2': ('gesicht', 1, None, None, 0),
         'l1': ('ablauf', 0, (583, 112), (681, 281), L), 'l2': ('ablauf', 1, (1184, 75), (1300, 238), L),
         't1': ('ruhe', 0, (575, 114), (672, 280), L), 't2': ('ruhe', 1, (1319, 491), (1218, 672), L)}
DREH = {'t2': 60}  # Hier kommt der Arm von unten: Alles wird gedreht, bis er wie in den anderen Blättern von rechts oben kommt
if os.environ.get('DAZU'): TEILE = {k: v for k, v in TEILE.items() if v[0] in os.environ['DAZU'].split(',')}  # wie in boss.py: nur dieses Blatt
for k, (blatt, rechts, A, B, lang) in TEILE.items():
    b = cv2.imread(f'{VON}/menschenfresser_{blatt}.jpg'); q = freistellen(b); h, w = q.shape[:2]; m = int(w * .505); q[:, :m] *= 1 - rechts; q[:, m:] *= rechts
    n, Lb, st, _ = cv2.connectedComponentsWithStats((q[..., 3] > 40).astype('u1')); q[~np.isin(Lb, [i for i in range(1, n) if st[i, 4] > 3000])] = 0  # Wasserzeichen und Krümel
    if k in DREH:
        y, x = np.nonzero(q[..., 3] > 40); M = cv2.getRotationMatrix2D((float(x.mean()), float(y.mean())), DREH[k], 1); r = cv2.warpAffine(np.dstack([q[..., :3] * (q[..., 3:] / 255.), q[..., 3]]).astype('f'), M, (w, h), flags=cv2.INTER_CUBIC).clip(0, 255); r[..., :3] = (r[..., :3] / np.maximum(r[..., 3:] / 255, .02)).clip(0, 255); q = r.astype('u1'); A, B = (tuple((M @ [v[0] * F, v[1] * F, 1]) / F) for v in (A, B))
    if blatt in ('gesicht', 'moment'):  # Hintergrund zwischen den Haarsträhnen, im Ring der Finger
        gl = (np.abs(b.astype('i2') - np.median(b[:40].reshape(-1, 3), 0)).max(2) < 7).astype('u1'); n, Lb, st, _ = cv2.connectedComponentsWithStats(gl, connectivity=4); loch = np.isin(Lb, [i for i in range(1, n) if st[i, 4] > 700])
        q[..., 3] = np.minimum(q[..., 3], 255 - cv2.GaussianBlur(cv2.dilate(loch.astype('u1') * 255, np.ones((3, 3), 'u1')), (3, 3), 0))
    oben, seit = (int(lang * F),) * 2 if lang else (0, 0); Q = cv2.copyMakeBorder(q, oben, 0, 0, seit, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0)).astype('f')
    if lang:
        a, e = (np.array(v, 'f') * F + (0, oben) for v in (A, B)); s = e - a; l = np.hypot(*s); s /= l; d = np.array([s[1], -s[0]], 'f'); al = Q[..., 3]
        U = np.linspace(0, l, 200); rand = np.zeros(200, 'f')  # wie weit der Schnitt über die Sehne hinausreicht
        for i, u in enumerate(U):
            for v in np.arange(90 * F / 2, -60, -1.):
                x, y = a + s * u + d * v
                if al[int(np.clip(y, 0, al.shape[0] - 1)), int(np.clip(x, 0, al.shape[1] - 1))] > 128: rand[i] = v; break
        rand = np.convolve(np.pad(rand, 12, 'edge'), np.ones(25) / 25, 'valid')
        y, x = np.mgrid[:Q.shape[0], :Q.shape[1]].astype('f'); u = (x - a[0]) * s[0] + (y - a[1]) * s[1]; v = (x - a[0]) * d[0] + (y - a[1]) * d[1]; g = np.interp(u, U, rand).astype('f') - 22; t = v - g  # t: Abstand vom sauberen Stoff nach außen
        hin = np.clip(t, 0, None); rauschen = 9 * np.sin(hin / 95 + u / 60) * np.clip(hin / 90, 0, 1)  # Falten laufen nicht schnurgerade
        kopie = cv2.remap(Q, (x - hin * d[0] + rauschen * s[0]).astype('f'), (y - hin * d[1] + rauschen * s[1]).astype('f'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT); nah = (u > -60) & (u < l + 60) & (t > 0); Q = np.where(nah[..., None], kopie, Q)
        nacht = np.clip(1 - hin / (lang * F * .62), .10, 1); Q[..., :3] *= nacht[..., None]; Q[..., 3] *= np.clip((lang * F - 60 - hin) / 260, 0, 1)
    p = Q.clip(0, 255).astype('u1'); ys, xs = np.nonzero(p[..., 3] > 20); y0, x0 = max(0, ys.min() - 6), max(0, xs.min() - 6); p = p[y0:ys.max() + 6, x0:xs.max() + 6]; cv2.imwrite(f'{NACH}/menschenfresser_{k}.png', p); print(k, p.shape, 'Nullpunkt', round((x0) / F, 1), round((y0 - oben) / F, 1))
