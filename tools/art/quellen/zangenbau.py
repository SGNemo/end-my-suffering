"""Legt die Bilder aus zange.py auf ein Blatt (5 x 3 Felder zu 640 x 580). Aufruf: python3 zangenbau.py <renderordner> <ausgabe.webp>"""
import sys; from PIL import Image
L = [f'zange{i}' for i in range(5)]+['glied']+[f'zahn{i}' for i in range(4)]+[f'motte{i}' for i in range(4)]; o = Image.new('RGBA', (3200, 1740))
for k, n in enumerate(L): o.paste(Image.open(f'{sys.argv[1]}/{n}.png').convert('RGBA'), (k % 5*640, k//5*580))
o.save(sys.argv[2], quality=88, method=6)
