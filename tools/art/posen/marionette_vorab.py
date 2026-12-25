"""Die Marionette als plastischer Körper, solange ihre Posenblätter fehlen: Die eine Haltung `k1` (hängt an den Fäden) wird aus der ganzen Figur des Auftraggebers geschnitten. Nichts wird nachgezeichnet, nur die gemalten Fäden über dem Körper fallen weg, denn im Spiel hängen dort echte, die reißen können (die Ringe bleiben).
python3 marionette_vorab.py <marionette_ganz.jpg> <isnet-anime.onnx>   danach tiefe.py marionette <depth_anything_v2_vits.onnx>
Sind `marionette_kampf.jpg` und die anderen Blätter da, ersetzt sie `boss.py marionette <ordner>` (Angaben in boss.json je Pose neu eintragen)."""
import sys
import cv2, numpy as np, onnxruntime as ort
import boss

X0, Y0, X1, Y1 = 340, 500, 1260, 2600  # Ausschnitt mit der Figur, darin gelten alle Orte

def maske(c, modell):
    h, w = c.shape[:2]; g = max(h, w); q = np.zeros((g, g, 3), 'u1'); q[:h, :w] = np.clip((c / 255.) ** .6 * 255, 0, 255); s = ort.InferenceSession(modell)
    x = cv2.resize(q, (1024, 1024), interpolation=cv2.INTER_AREA)[..., ::-1].astype('f') / 255 - np.array([.485, .456, .406], 'f'); m = s.run(None, {s.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype('f')})[0][0, 0].astype('f')
    return cv2.resize((m - m.min()) / (m.max() - m.min()), (g, g), interpolation=cv2.INTER_CUBIC)[:h, :w].clip(0, 1)

def schneiden(bild, modell):
    c = cv2.imread(bild)[Y0:Y1, X0:X1]; m = maske(c, modell); a = boss.st(.45, .85, m)
    # Der linke Frackschoß ist fast so dunkel wie der Grund
    a = np.maximum(a, cv2.GaussianBlur(cv2.fillPoly(np.zeros(a.shape, 'u1'), [np.array([[270, 950], [236, 1000], [150, 1136], [112, 1280], [128, 1480], [132, 1365], [236, 1255], [246, 1140]])], 255, cv2.LINE_AA).astype('f'), (0, 0), 1.2) / 255)
    k = cv2.morphologyEx((a > .5).astype('u1'), cv2.MORPH_OPEN, np.ones((9, 9), 'u1')); n, L, S, _ = cv2.connectedComponentsWithStats(k); k = (L == 1 + S[1:, 4].argmax()).astype('u1'); a = a * cv2.dilate(k, np.ones((7, 7), 'u1'))
    # Gemalte Fäden: helle, dünne Linien genau auf ihrer Bahn
    g = cv2.cvtColor(c, cv2.COLOR_BGR2GRAY); hut = cv2.morphologyEx(g, cv2.MORPH_TOPHAT, np.ones((1, 25), 'u1')); bahn = np.zeros_like(g)
    for (x, y), (u, v) in (((197, 340), (248, 1212)), ((640, 320), (575, 1275)), ((797, 600), (798, 780)), ((840, 520), (800, 780)), ((93, 740), (97, 888)), ((60, 780), (94, 890))): cv2.line(bahn, (x, y), (u, v), 255, 17)
    weg = cv2.dilate(((hut > 14) & (bahn > 0)).astype('u1'), np.ones((5, 5), 'u1')); c = cv2.inpaint(c, weg, 5, cv2.INPAINT_TELEA)
    return np.dstack([c, a * 255]).clip(0, 255).astype('u1')

if __name__ == '__main__':
    p = schneiden(sys.argv[1], sys.argv[2]); boss.blaetter = lambda n, o: {'k1': p}; boss.bauen('marionette', '')
