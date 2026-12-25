"""Passen die gespeicherten Wege zur Bewegung? python3 wegtest.py ritter … : Fehler gegen das nächste Bild ohne Schieben,
falsch herum und so, wie FS_GEG schiebt. Die letzte Zahl muss klar die kleinste sein. Prüft je Haltung vier Bilder."""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS = None
R = __file__.rsplit('/tools/', 1)[0] + '/assets/' if '/tools/' in __file__ else '../../../assets/'
G = json.load(open(R + 'gegner.json'))
for n in sys.argv[1:]:
    g = G[n]
    C = Image.open(R + f'geg_{n}_c.webp').convert('RGBA')
    W = Image.open(R + f'geg_{n}_v.webp').convert('RGB')

    def bild(f, P=1200):
        x, y, w, h, ax, ay = [int(q) for q in g['f'][f][:6]]
        w -= w % 4; h -= h % 4
        o = np.zeros((P, P), np.float32); v = np.zeros((P, P, 2), np.float32)
        X, Y = P // 2 - ax, int(P * .8) - ay
        a = np.asarray(C.crop((x, y, x + w, y + h)), np.float32) / 255
        k = np.asarray(W.crop((x // 4, y // 4, (x + w) // 4, (y + h) // 4)), np.float32)[..., :2] / 127.5 - 1
        o[Y:Y + h, X:X + w] = a[..., 3] * a[..., :3].mean(-1)
        v[Y:Y + h, X:X + w] = np.kron(k * abs(k) * g['v'], np.ones((4, 4, 1), np.float32))
        return o[::2, ::2], v[::2, ::2] / 2

    yy, xx = np.mgrid[:600, :600]
    for z, N in g['zu'].items():
        r = []
        for i in np.linspace(0, N - 2, min(4, N - 1)).astype(int):
            a, v = bild(f'{z}{i}'); b, _ = bild(f'{z}{i + 1}'); e = []
            for s in (0, 1, -1):
                m = v
                for _ in range(3):
                    m = np.stack([nd.map_coordinates(v[..., c], [yy - s * m[..., 1], xx - s * m[..., 0]], order=0) for c in (0, 1)], -1)
                e.append(abs(nd.map_coordinates(a, [yy - s * m[..., 1], xx - s * m[..., 0]], order=1) - b).sum() / 1000)
            r.append('%.1f/%.1f/%.1f' % tuple(e))
        print(n, z, 'nichts/falsch/richtig', ' '.join(r), flush=True)
