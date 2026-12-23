"""Macht aus den zwei Bildern des Auftraggebers die Vorlagen fürs Intro. Nichts wird nachgezeichnet, nur das Licht wird abgestimmt: aus dem hellen Cyan der Kanten wird Tiefblau, damit er dunkler wirkt als der Totengräber.
python3 bilder.py <nahaufnahme.png> <ganz.png> ../../../assets"""
import sys
import numpy as np
from PIL import Image


def tief(pfad):
    a = np.asarray(Image.open(pfad).convert('RGB')).astype(float) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    w = np.clip((b - r - .04) / .22, 0, 1); w = w * w * (3 - 2 * w)
    cyan = np.clip((g - r * .6 - b * .35) / .3, 0, 1) * w
    aus = np.stack([r * (1 - .25 * w), g * (1 - .16 * w - .44 * cyan), b * (1 - .04 * w - .12 * cyan)], -1)
    return Image.fromarray((np.clip(aus, 0, 1) * 255 + .5).astype('uint8'))


nah, ganz, aus = sys.argv[1:4]
tief(nah).save(f'{aus}/p_intro_blaubart_nah.webp', quality=93, method=6)
tief(ganz).save(f'{aus}/p_intro_blaubart_ganz.webp', quality=93, method=6)
