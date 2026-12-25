"""Legt die zwei Bilder des Auftraggebers unverändert fürs Intro ab (nur kleiner gepackt).
python3 bilder.py <nahaufnahme.jpg> <ganz.jpg> ../../../assets"""
import sys
from PIL import Image

nah, ganz, aus = sys.argv[1:4]
for n, p in (('nah', nah), ('ganz', ganz)):
    Image.open(p).convert('RGB').resize((1152, 2048), Image.LANCZOS).save(f'{aus}/p_intro_heinrich_{n}.webp', quality=90, method=6)
