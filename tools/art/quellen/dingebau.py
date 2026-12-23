"""Fügt die Bilder aus dinge.py zusammen: python dingebau.py <bilder> ../../../assets  → p_noten.webp (2 Formen × 7 Winkel), p_scherben.webp (3 × 5), p_muenze, p_zahn, p_herz.webp (1 × 5), je Zeile eine Form."""
import sys
from PIL import Image
q, z = sys.argv[1:3]
for name, s, n in (('noten', 7, 2), ('scherben', 5, 3), ('muenze', 5, 1), ('zahn', 5, 1), ('herz', 5, 1)):
    # Das Silber der Noten bekommt einen Stich Grünspan
    faerbe = lambda b: Image.merge('RGBA', [k.point(lambda v, f=f: int(v*f)) for k, f in zip(b.split(), (.50, .86, .66, 1))]) if name == 'noten' else b
    B = Image.new('RGBA', (s*320, n*290)); [B.paste(faerbe(Image.open(f'{q}/{name}_{i:02d}.png').convert('RGBA')), (i % s*320, i//s*290)) for i in range(s*n)]; B.save(f'{z}/p_{name}.webp', quality=88, method=6)
