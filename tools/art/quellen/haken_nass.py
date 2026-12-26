"""Macht den gerechneten Haken im Kampf lesbar: nasser Stahl mit heller Kante von links oben, Rost bleibt in den Mulden. Einmal nach haken.py: python3 -I haken_nass.py <assets>"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as D, gaussian_filter as G
p = sys.argv[1]+'/p_nixe_haken.webp'; i = Image.open(p).convert('RGBA'); W, H = i.size; a = np.asarray(i.resize((W*4, H*4), 3)).astype(np.float32)/255; c, al = a[..., :3], a[..., 3]; m = al > .5; d = D(m); r = np.maximum(G(d*m, 14)*1.9, 6); h = np.sqrt(np.clip(1-(1-np.minimum(d/r, 1))**2, 0, 1))*r; h = G(h, 2.2); gy, gx = np.gradient(h); l = np.sqrt(gx*gx+gy*gy+.55); n = np.stack([-gx/l, -gy/l, .742/l], -1)
hell = np.clip(n@np.array([-.45, -.70, .55]), 0, 1); gl = np.clip(n@np.array([-.33, -.56, .76]), 0, 1)**9; gruen = np.clip(n@np.array([.62, .42, .30]), 0, 1)**3; lum = c.mean(-1, keepdims=True); rost = np.clip((c[..., :1]-c[..., 1:2])*9+.15, 0, 1); k = lum/max(float(np.median(lum[m])), .01)
stahl = np.array([.50, .58, .60])*k**.8; f = stahl*(1-.55*rost)+np.array([.55, .27, .13])*k*.55*rost; f = f*(.16+1.15*hell[..., None])+np.array([.86, 1, .98])*gl[..., None]*.75*np.clip(k, .5, 1.5)+np.array([.10, .55, .52])*gruen[..., None]*.5
o = np.concatenate([np.clip(f, 0, 1), al[..., None]], -1); Image.fromarray((o*255).astype(np.uint8), 'RGBA').resize((W, H), 1).save(p, quality=90, method=6)
