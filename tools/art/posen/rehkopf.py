"""Rehbrüderchen: In der Ruhe schaut es auf dem Blatt über die Schulter nach links, Gefährten schauen aber immer nach rechts zum Gegner.
python3 rehkopf.py <reh_kampf.jpg> <ziel.png>     spiegelt nur den Kopf über dem Halsband an der Mitte des Halses, sonst bleibt alles, wie es ist."""
import cv2, sys, numpy as np
b = cv2.imread(sys.argv[1]).astype('f'); NAHT, WEICH, L, R = 648, 10, 520, 1100  # Höhe der Naht dicht über dem Halsband, Breite der Blende, Kasten um Kopf und Geweih
def hals(y):  # linker und rechter Rand des Halses in dieser Zeile
    z = np.where(np.abs(b[y, 700:960] - b[20, 20]).max(1) > 30)[0]; return 700 + z.min(), 700 + z.max()
l, r = hals(NAHT); m = (l + r) / 2; X, Y = np.meshgrid(np.arange(b.shape[1], dtype='f'), np.arange(b.shape[0], dtype='f'))
s = cv2.remap(b, (2 * m - X).astype("f"), Y, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); k = np.clip((NAHT + WEICH - Y) / (2 * WEICH), 0, 1) * ((X > L) & (X < R)); cv2.imwrite(sys.argv[2], (b * (1 - k[..., None]) + s * k[..., None]).clip(0, 255)); print('Hals', l, r)
