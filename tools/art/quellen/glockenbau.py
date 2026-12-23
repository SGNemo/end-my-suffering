"""Fügt die Bilder aus glocke.py zusammen: python glockenbau.py <bilder> ../../../assets  → p_glocke.webp (5 × 5 Winkel) und p_kette.webp"""
import sys
from PIL import Image
q, z = sys.argv[1:3]; B = Image.new('RGBA', (5*640, 5*580))
for i in range(25): B.paste(Image.open(f'{q}/g_{i:02d}.png').convert('RGBA'), (i % 5*640, i//5*580))
B.save(f'{z}/p_glocke.webp', quality=84, method=6); Image.open(f'{q}/kette.png').convert('RGBA').save(f'{z}/p_kette.webp', quality=86, method=6)
