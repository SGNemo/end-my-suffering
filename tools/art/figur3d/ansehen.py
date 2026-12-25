"""Zeigt ein abgewickeltes Bild auf grünem Grund: python3 -I ansehen.py <webp> <png>"""
import sys
from PIL import Image
a = Image.open(sys.argv[1]).convert('RGBA'); b = Image.new('RGB', a.size, (0, 130, 60)); b.paste(a, (0, 0), a); b.point(lambda v: min(255, int((v / 255) ** .7 * 255))).save(sys.argv[2]); print(a.size)
