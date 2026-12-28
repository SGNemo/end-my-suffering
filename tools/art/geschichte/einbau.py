"""Setzt die fertigen Bilder der Geschichte ein: python3 einbau.py <ordner mit story_*.png> ../../../assets
Sie heißen wie im Bildpaket (story_1_welt_bricht.png …) und ersetzen den Platzhalter mit demselben Namen. Danach im Spiel ansehen und bei Bedarf
Lichter und Fahrt in src/game/geschichtstext.ts nachziehen: Dort stehen Orte im Bild (1920 × 1080), etwa die Glut der Feuerstelle."""
import re, sys
from pathlib import Path
from PIL import Image, ImageOps
SZENEN = {'szene_neue_bosse': '2_neue_bosse', 'szene_ende_lang': '5_ende_lang', 'ofenhueter_entwurf': 'ofenhueter',
          **{f'szene_{n}': n for n in ('weg_moor', 'weg_schloss', 'weg_hoehle', 'meute', 'meute_neu', 'rast', 'zeit_zurueck')},
          'szene_neue_bosse_3': '2_letzte_bosse', 'ende_prinz': 'ende_prinz', 'ende_totengraeber': 'ende_grab', 'ende_russgaenger': 'ende_russ', 'ende_schneider': 'ende_schneid', 'ende_rotkappe': 'ende_rot', 'ende_trommler': 'ende_tromm'}  # eigene Namen im Bildpaket
SZENEN |= {f'szene_{n}': n for n in ('akt1_titel', 'akt1_reh', 'akt1_fensterladen', 'akt1_brot', 'akt1_stummel', 'akt1_danach', 'akt2_titel', 'akt2_tafel', 'akt2_buch', 'akt2_spiegel', 'akt2_magd', 'akt2_danach', 'akt3_titel', 'akt3_schalter', 'akt3_schlafende', 'akt3_unterschrift', 'akt3_danach', 'finale_tee', 'finale_zwei_kerzen', 'finale_alter_und_tod')}  # src/game/akte.ts
def ofenhueter(b):
    """Nur das Gesicht aus dem Entwurfsblatt (rechte Hälfte), rechts im Bild, links läuft es ins Dunkel aus: Dort steht der Text."""
    h = b.crop((b.width // 2 + 4, 0, b.width, b.height)); h = h.resize((round(h.width * 1080 / h.height), 1080), Image.LANCZOS)
    m = Image.linear_gradient('L').rotate(90).resize((330, 1080)).point(lambda v: round(255 * (v / 255) ** 2 * (3 - 2 * v / 255))); maske = Image.new('L', h.size, 255); maske.paste(m, (0, 0)); maske.paste(ImageOps.mirror(m), (h.width - 330, 0))
    o = Image.new('RGB', (1920, 1080), (4, 3, 4)); o.paste(h, (800, 0), maske); return o
von, ziel = Path(sys.argv[1]), Path(sys.argv[2]); n = 0
for f in sorted(von.iterdir()):
    m = re.fullmatch(r'story_(\d_\w+?|titelbild)(_neu)?\.(png|jpe?g|webp)', f.name, re.I)
    s = f.stem if f.stem in SZENEN else re.sub(r'_\d$', '', f.stem)
    if not m and s not in SZENEN: continue  # szene_…_2 ist die neuere Fassung und kommt nach der ersten dran
    name = SZENEN.get(s) or m[1].lower(); titel = name == 'titelbild'  # steht hinter dem Hauptmenü (src/game/titelbild.ts) und lädt beim Start
    z = ziel / ('p_titelbild.webp' if titel else f'p_story_{name}.webp')
    if not titel and name not in SZENEN.values() and not z.exists(): print('kein Platz in der Geschichte:', f.name); continue
    b = Image.open(f).convert('RGB'); b = ofenhueter(b) if name == 'ofenhueter' else b; ImageOps.fit(b, (1920, 1080), Image.LANCZOS).save(z, quality=78 if name[:4] == 'ende' or name[:3] == 'akt' or name[:6] == 'finale' or name in ('2_letzte_bosse', 'meute_neu') else 88, method=6); print(f.name, b.size, '->', z.name); n += 1
print(n, 'Bilder eingesetzt')
