"""Legt die Nahaufnahme des Auftraggebers unverändert fürs Intro ab (nur kleiner gepackt). Die Szene macht `auftritt.py`.
python3 bilder.py <nahaufnahme.jpg> ../../../assets"""
import sys
from PIL import Image

nah, aus = sys.argv[1:3]
Image.open(nah).convert('RGB').resize((1152, 2048), Image.LANCZOS).save(f'{aus}/p_intro_geist_nah.webp', quality=90, method=6)
