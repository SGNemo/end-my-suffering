"""Macht aus den Rohbildern von heldenkarten.py fertige Karten: python3 heldenkarten_fertig.py <roh> <assets> karte:saat[:größe[:nach oben]] …
   Der Gegenstand rückt nach oben, der Grund wird schwarz, unten bleibt Platz für die Schrift."""
import sys, numpy as np; from PIL import Image
W, H = 640, 912
for w in sys.argv[3:]:
    k, s, g, o = (w.split(':') + ['.86', '0'])[:4] if w.count(':') < 3 else w.split(':'); g, o = float(g), float(o)
    b = Image.open(f'{sys.argv[1]}/{k}_{s}.png').convert('RGB').resize((round(W * g), round(H * g)), Image.LANCZOS); a = np.asarray(b, np.float32) / 255
    rand = np.median(np.concatenate([a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)]), 0); a = np.clip((a - rand * .9) / (1 - rand * .9), 0, 1)  # Grund auf Schwarz
    yy, xx = np.mgrid[0:b.height, 0:b.width]; u, v = xx / b.width, yy / b.height; weich = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    m = weich(np.minimum(u, 1 - u) / .10) * weich(v / .05 + (.6 if g >= 1 else 0)) * weich((1 - v) / .30); a *= m[..., None]
    z = np.zeros((H, W, 3), np.float32); x0, y0 = (W - b.width) // 2, round(o * H); q0, q1 = max(0, -y0), min(b.height, H - y0); p0, p1 = max(0, -x0), min(b.width, W - x0)
    z[y0 + q0:y0 + q1, x0 + p0:x0 + p1] = a[q0:q1, p0:p1]
    n = np.random.default_rng(1).normal(0, .0035, (H, W, 1)); Image.fromarray((np.clip(z * 1.06 + n, 0, 1) * 255).astype(np.uint8)).save(f'{sys.argv[2]}/karte_{k}.webp', quality=86, method=6); print(k)
