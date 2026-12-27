"""Bilder des Auftraggebers fürs Intro der Frau des Fischers: die Nahaufnahme unverändert, die Szene im Bootsschuppen mit Tiefenkarte (`auftritt.ts`: R Entfernung, G was weht), damit die Kamera hineinfahren kann und die Netze im Wind hängen.
python3 bilder.py <ilsebill_nah.jpg> <ilsebill_auftritt.jpg> <depth_anything_v2_vits.onnx> ../../../assets"""
import sys, cv2, numpy as np, onnxruntime as ort
nah, szene, modell, aus = sys.argv[1:5]; Q = cv2.IMWRITE_WEBP_QUALITY; p = f'{aus}/p_intro_ilsebill'
cv2.imwrite(p + '_nah.webp', cv2.resize(cv2.imread(nah), (1152, 2048), interpolation=cv2.INTER_AREA), [Q, 88])
b = cv2.resize(cv2.imread(szene), (2000, 1125), interpolation=cv2.INTER_AREA); cv2.imwrite(p + '_ort.webp', b, [Q, 84])
x = cv2.resize(b, (518, 518), interpolation=cv2.INTER_CUBIC)[..., ::-1].astype('f') / 255; x = ((x - (.485, .456, .406)) / (.229, .224, .225)).astype('f').transpose(2, 0, 1)[None]
s = ort.InferenceSession(modell, providers=['CPUExecutionProvider']); z = np.squeeze(s.run(None, {s.get_inputs()[0].name: x})[0]); z = cv2.resize((z - z.min()) / (z.max() - z.min()), (2000, 1125), interpolation=cv2.INTER_CUBIC)
g = np.zeros((1125, 2000), 'f'); K = 2000 / 1400  # Orte in Bildpunkten bei 1400 Breite: Punkte entlang des Stoffs, Halbmesser, Stärke
for P, r, k in (([(150, 170), (200, 330), (300, 350)], 44, .7), ([(330, 330), (440, 340), (490, 300)], 38, .8), ([(560, 230), (610, 320), (690, 290)], 40, .9), ([(610, 70), (650, 60)], 26, .8), ([(1150, 190), (1220, 260), (1320, 190)], 40, .8), ([(1110, 380), (1290, 380)], 34, .5), ([(925, 420), (950, 520)], 24, .45), ([(790, 520), (850, 535)], 22, .3), ([(962, 215), (964, 240)], 7, .5)):
    for a, c in zip(P, P[1:]): cv2.line(g, tuple(int(v * K) for v in a), tuple(int(v * K) for v in c), k, int(r * K))
g = cv2.GaussianBlur(g, (0, 0), 16); cv2.imwrite(p + '_karte.webp', cv2.resize((np.dstack([z * 0, g, cv2.GaussianBlur(z, (0, 0), 3)]) * 255).clip(0, 255).astype('u1'), (640, 360), interpolation=cv2.INTER_AREA), [Q, 88])
