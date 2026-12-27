"""Setzt fertige Kartenfotos des Auftraggebers ein: python3 kartenfotos.py <ordner> <assets> karte[=datei][:größe[:nach oben]] …
   Volle Breite, oben bündig, unten läuft das Bild ins Schwarze, damit die Schrift lesbar bleibt."""
import sys, numpy as np; from PIL import Image
W, H = 640, 912
for w in sys.argv[3:]:
    t = w.split(':'); k, _, d = t[0].partition('='); g = float(t[1]) if len(t) > 1 else 1; o = float(t[2]) if len(t) > 2 else 0
    b = Image.open(f'{sys.argv[1]}/karte_{d or k}.jpg').convert('RGB'); b = b.resize((round(W * g), round(W * g * b.height / b.width)), Image.LANCZOS)
    z = Image.new('RGB', (W, H)); z.paste(b, ((W - b.width) // 2, round(o * H))); a = np.asarray(z, np.float32) / 255
    v = np.clip((1 - np.arange(H) / H) / .34, 0, 1); a = a * (v * v * (3 - 2 * v))[:, None, None]
    if g < 1: u = np.arange(W) / W; r = np.clip((np.minimum(u, 1 - u) - (1 - g) / 2) / .1, 0, 1); a *= (r * r * (3 - 2 * r))[None, :, None]
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f'{sys.argv[2]}/karte_{k}.webp', quality=88, method=6); print(k)
