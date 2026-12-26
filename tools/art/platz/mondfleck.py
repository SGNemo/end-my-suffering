"""Dämpft das Spiegelbild des Monds im stillen Teich, sonst zieht der graue Fleck den Blick vom Kampf weg. Einmal nach jedem Rechnen des Orts: python3 -I mondfleck.py <assets>"""
import sys, numpy as np
from PIL import Image
p = sys.argv[1]+'/platz_teich_m.webp'; a = np.asarray(Image.open(p).convert('RGB')).astype(np.float32); H, W = a.shape[:2]; Y, X = np.mgrid[0:H, 0:W]; m = np.clip((Y/H-.42)/.06, 0, 1); v = a.max(-1)
z = np.where(v > 70, 70+(v-70)*.42, v); k = 1-m*(1-z/np.maximum(v, 1)); b = a*k[..., None]; blau = (np.clip((v-70)/90, 0, 1)*m)[..., None]; b = b*(1-blau*np.array([.30, .06, 0])); Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).save(p, quality=86, method=6); print(v.max(), b.max())
