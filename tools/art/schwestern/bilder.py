"""Legt die Bilder des Auftraggebers fürs Intro ab: gefesselte Hände (Ausschnitt aus dem Ganzbild), Nahaufnahme und Szene am Gartentor unverändert, dazu das kleine Gesicht für Menüs.
python3 bilder.py <ordner mit schwestern_ganz|nah|auftritt.jpg> ../../../assets <isnet-anime.onnx>   (Modell: Releases von danielgatis/rembg)"""
import sys, numpy as np
from PIL import Image
ein, aus = sys.argv[1:3]; auf = lambda n: Image.open(f'{ein}/schwestern_{n}.jpg').convert('RGB'); L = Image.LANCZOS
g = auf('ganz'); k = g.width / 768
g.crop([round(q * k) for q in (232, 640, 532, 808)]).save(f'{aus}/p_intro_schwestern_hand.webp', quality=86, method=6)  # Kasten in 768 breiten Bildpunkten, gleich in intro_schwestern.ts
n = auf('nah'); n.resize((1152, 2048), L).crop((0, 60, 1152, 1740)).save(f'{aus}/p_intro_schwestern_nah.webp', quality=84, method=6)  # oben fehlen 60 Bildpunkte, unten nur Kleid
auf('auftritt').resize((2048, 1152), L).save(f'{aus}/p_intro_schwestern_auftritt.webp', quality=82, method=6)
# Das kleine Gesicht steht frei wie bei den anderen Bossen
import onnxruntime as ort
netz = ort.InferenceSession(sys.argv[3], providers=['CPUExecutionProvider']); b = n.resize((1024, round(1024 * n.height / n.width)), L).crop((0, 60, 1024, 1084)); st = lambda a, e, x: (lambda q: q * q * (3 - 2 * q))(np.clip((x - a) / (e - a), 0, 1)); m = 0
for ga in (1, .5): t = np.asarray(b) / 255.; t = (t ** ga - (.485, .456, .406)).astype('f'); r = netz.run(None, {netz.get_inputs()[0].name: t.transpose(2, 0, 1)[None]})[0][0, 0]; m = np.maximum(m, (r - r.min()) / (r.max() - r.min()))
kl = b.resize((360, 360), L); a = np.asarray(Image.fromarray(np.uint8(st(.25, .75, m) * 255)).resize((360, 360), L)) / 255.; y = np.arange(360)[:, None]; a = a * (1 - st(300, 356, y))
Image.fromarray(np.dstack([np.asarray(kl), np.uint8(a * 255)]), 'RGBA').save(f'{aus}/p_schwestern.webp', quality=82, method=6)
