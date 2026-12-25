"""Legt die gerechneten Bilder als 8 × 8 Felder ab: python3 packen.py <ordner mit npz> <assets>
explosion, flamme, staub: R Glut (Wurzel), G Deckung, B Licht von links oben. spritzer: R, G Neigung, B Deckung."""
import sys, os, numpy as np, cv2
O, A = sys.argv[1:3]
for n, (w, h) in {'explosion': (256, 256), 'flamme': (200, 280), 'staub': (320, 160), 'spritzer': (384, 384)}.items():
    p = f'{O}/{n}.npz'
    if not os.path.exists(p): continue
    a = np.load(p)['a']; g = np.zeros((h*8, w*8, 3), np.uint8); top = np.percentile(a[..., 0], 99.95) if n != 'spritzer' else 1
    if n == 'flamme': a = a[:, a.shape[1]*3//10:].copy(); a[..., 0] = 1-np.exp(-a[..., 0]/np.percentile(a[..., 0][a[..., 0] > .02], 86)); a[..., 0] *= np.clip((np.arange(a.shape[1])[::-1]/a.shape[1]-.0)/.05, .25, 1)[None, :, None]; top = 1  # der Fuß überstrahlt sonst die Zungen
    for i, b in enumerate(a[:64]):
        if n != 'spritzer': d = np.maximum(b[..., 1], 1e-3); b = np.stack([np.sqrt(np.clip(b[..., 0]/max(top, 1e-3), 0, 1)), b[..., 1], np.where(b[..., 1] > .004, np.clip(b[..., 2]/d, 0, 1), .6)], -1)
        c = cv2.resize(b, (w, h), interpolation=cv2.INTER_CUBIC); rand = 1
        # Feldrand leer, sonst scheint das Nachbarfeld durch
        x = np.minimum(np.arange(w), np.arange(w)[::-1]); y = np.minimum(np.arange(h), np.arange(h)[::-1] if n == 'spritzer' or n == 'explosion' else np.full(h, 99)); m = np.clip((np.minimum(x[None], y[:, None])-1)/10, 0, 1)[..., None]
        if n == 'spritzer': c = np.concatenate([c[..., :2], c[..., 2:]*m], -1)
        else: c = np.concatenate([c[..., :2]*m, c[..., 2:]], -1)
        g[(i//8)*h:(i//8+1)*h, (i % 8)*w:(i % 8+1)*w] = np.clip(c, 0, 1)*255+.5
    cv2.imwrite(f'{A}/natur_{n}.webp', g[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 72 if n == 'spritzer' else 86]); print(n, g.shape, os.path.getsize(f'{A}/natur_{n}.webp')//1024, 'KB')
