"""Theaterbild fürs Intro der Marionette: nur verkleinert, dazu eine Maske, was sich darin für sich bewegt (R die Figur samt etwas Luft, G die Sitzreihen vorn).
python3 marionette_auftritt.py <marionette_auftritt.jpg> <isnet.onnx> <assets>
Dahinter (`_h`) ist der Saal ohne Sitze, damit keine doppelten Kanten stehen, wenn sie sich verschieben: nur weitergemalt, was ringsum liegt."""
import cv2, sys, numpy as np, onnxruntime as ort
b = cv2.imread(sys.argv[1]); b = cv2.resize(b, (1920, 1080), interpolation=cv2.INTER_AREA); cv2.imwrite(sys.argv[3] + '/p_intro_marionette_auftritt.webp', b, [cv2.IMWRITE_WEBP_QUALITY, 88])
# Figur: Umriss aus dem Freistellmodell, nur in ihrem Kasten
x0, y0, x1, y1 = 1000, 170, 1400, 860; q = cv2.cvtColor(b[y0:y1, x0:x1], cv2.COLOR_BGR2RGB); s = ort.InferenceSession(sys.argv[2]); e = s.get_inputs()[0]
a = np.asarray(s.run(None, {e.name: (cv2.resize(q, (1024, 1024)).astype('f') / 255 - .5).transpose(2, 0, 1)[None]})[0]).squeeze(); a = (a - a.min()) / (a.max() - a.min())
F = np.zeros((1080, 1920), 'f'); F[y0:y1, x0:x1] = cv2.resize(a, (x1 - x0, y1 - y0)) > .4; F[790:, :1130] = F[790:, 1250:] = 0  # der helle Fleck auf den Dielen gehört nicht zu ihr
weich = lambda m, r, w: cv2.GaussianBlur(cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)), (0, 0), w)
# Sitze: in Punkten der 1500 breiten Ansicht
G = np.zeros((1080, 1920), 'f')
for P in ([(0, 530), (70, 530), (125, 555), (140, 535), (200, 522), (320, 522), (380, 550), (400, 630), (440, 632), (470, 660), (500, 632), (610, 630), (645, 660), (665, 675), (770, 672), (785, 700), (825, 750), (825, 844), (0, 844)], [(1115, 755), (1165, 750), (1170, 690), (1200, 665), (1310, 668), (1330, 690), (1370, 630), (1430, 618), (1500, 618), (1500, 844), (1115, 844)]): cv2.fillPoly(G, [np.round(np.array(P) * 1.28).astype(int)], 1)
m = np.dstack([np.zeros_like(F), weich(G, 2, 2.5), weich(F, 20, 10)]); cv2.imwrite(sys.argv[3] + '/p_intro_marionette_auftritt_m.webp', cv2.resize((m * 255).astype('u1'), (960, 540), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 80])
H = cv2.inpaint(cv2.resize(b, (960, 540), interpolation=cv2.INTER_AREA), (cv2.resize(weich(G, 8, 1), (960, 540)) > .1).astype('u1'), 4, cv2.INPAINT_TELEA); H = cv2.resize(cv2.GaussianBlur(H, (0, 0), 1.5), (1920, 1080), interpolation=cv2.INTER_CUBIC); w = weich(G, 9, 3)[..., None]
cv2.imwrite(sys.argv[3] + '/p_intro_marionette_auftritt_h.webp', (b * (1 - w) + H * w).clip(0, 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 86])
