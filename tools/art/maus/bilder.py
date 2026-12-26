"""Legt die drei Bilder des Auftraggebers unverändert fürs Intro ab (nur kleiner gepackt).
python3 bilder.py <nahaufnahme.jpg> <ganz.jpg> <auftritt.jpg> ../../../assets"""
import sys
from PIL import Image

nah, ganz, auftritt, aus = sys.argv[1:5]
for n, p in (('nah', nah), ('ganz', ganz)):
    Image.open(p).convert('RGB').resize((1152, 2048), Image.LANCZOS).save(f'{aus}/p_intro_maus_{n}.webp', quality=90, method=6)
Image.open(auftritt).convert('RGB').resize((2400, 1350), Image.LANCZOS).save(f'{aus}/p_intro_maus_auftritt.webp', quality=86, method=6)
