"""Legt die gerenderten Schauplätze der Ereignisse als assets/p_ereignis_*.webp ab: python3 tools/art/ereignisse/packen.py <renderordner> assets [name …]
Fenster für die Map aus Aufnahmen ohne Schrift (tools/szenen.mjs <ordner> grab::bild …): python3 tools/art/ereignisse/packen.py <ordner> assets fenster"""
import glob, json, os, sys, numpy as np
from PIL import Image, ImageFilter
R, Z, nur = sys.argv[1], sys.argv[2], sys.argv[3:]
FENSTER = dict(grab=(330, 830, 500), beichte=(610, 232, 330), uhrmacher=(960, 560, 640), hochzeit=(300, 660, 600), brunnen=(958, 520, 600), riesenkind=(800, 600, 600), suppe=(860, 560, 760), fuchs=(960, 330, 560), galgen=(1610, 330, 640),
  schuster=(1180, 700, 560), wiege=(960, 760, 420), ritter=(1318, 300, 600), markt=(720, 520, 520), karren=(690, 305, 600), kerze=(960, 420, 720))  # Mitte und Breite im Bild
if nur == ['fenster']:
    AUF = dict(schuster=('nadel', 330, -50, -120, -32))  # Gegenstand davor: Breite, Lage, Drehung
    for n, (x, y, b) in FENSTER.items():
        a = Image.open(f'{R}/{n}__bild.png').convert('RGB').resize((1920, 1080)).crop((x - b // 2, y - b // 2, x + b // 2, y + b // 2)).resize((220, 220), Image.LANCZOS)
        if n in AUF: d, w, dx, dy, dreh = AUF[n]; q = Image.open(f'{Z}/p_ereignis_{d}.webp').convert('RGBA').rotate(dreh, Image.BICUBIC, True); q = q.resize((w, w * q.height // q.width), Image.LANCZOS); a = a.point(lambda v: min(255, int(v * 1.5))); a.paste(q, (dx, dy), q)
        a.save(f'{Z}/ort_klein_{n}.webp', quality=84, method=6)
    sys.exit()
B = dict(grab='ort_grab', gitter='ort_gitter', papier='ort_karte_f', **{n: 'sz_' + n for n in 'leder wand klinge kerze markt schild zettel nadel tafel galgenberg riese schacht zutat ruehrer dunkler rabe reiter kutscher'.split()}, hand='sz_greift',
  uhr='sz_meister_ohne', vorn='sz_meister_vorn', raeder='sz_meister_rad', riese2='sz_riese_wach', tief='sz_schacht_tief', tief2='sz_schacht_tief_augen', kessel='sz_suppe_leer', kuthut='sz_kutscher_hut', fuchs='sz_fuchs2', pfote='sz_fuchs2_pfote')
ENG = dict(schild=(560, 760), zettel=(580, 900), nadel=(620, 900), hand=(420, 560), pfote=(420, 760))  # freigestellt: auf das Motiv zugeschnitten, oben läuft das Seil aus dem Bild
for n, d in B.items():
    if nur and n not in nur: continue
    a = Image.open(f'{R}/{d}.png'); frei = n in ('gitter', 'papier', 'tafel', 'galgenberg', 'riese', 'riese2', 'tief', 'tief2', 'zutat', 'ruehrer', 'dunkler', 'rabe', 'reiter', 'kutscher', 'kuthut', 'vorn', 'raeder', *ENG); a = a.convert('RGBA' if frei else 'RGB')
    if n in ENG:
        x0, y0, x1, y1 = a.getchannel('A').point(lambda v: 255 * (v > 20)).getbbox(); w, h = ENG[n]; k = min(w / (x1 - x0), h / (y1 - y0)); m = (x0 + x1) / 2; b = Image.new('RGBA', (w, h)); t = a.crop((x0, y0, x1, y1)).resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS); b.paste(t, ((w - t.width) // 2, h - t.height if n not in ('nadel', 'pfote') else 0)); a = b
    elif a.size != (1920, 1080): a = a.resize((1920, 1080), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 45, 2))
    if n == 'dunkler': q = a.crop((0, 0, 960, 1080)); a.paste(q.transpose(Image.FLIP_LEFT_RIGHT), (960, 0))  # Hände auf beiden Seiten gleich
    a.save(f'{Z}/p_ereignis_{n}.webp', quality=86 if not frei else 88, method=6); print(n, a.size)
FL = {os.path.basename(f)[8:-5]: json.load(open(f)) for f in sorted(glob.glob(f'{R}/flammen_*.json'))}; json.dump({k: v for k, v in FL.items() if v and k not in ('kerze',)}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../src/game/szenenorte.json'), 'w'), separators=(',', ':'))
if os.path.exists(f'{R}/raeder.json'): json.dump(json.load(open(f'{R}/raeder.json')), open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../src/game/raeder.json'), 'w'), separators=(',', ':'))  # Uhrwerk: Zähne, Vorgänger, Winkel, Lage und Radius
for held, name in dict(russ='Rußgänger', grab='Totengräber', schneider='Schneider').items():  # Grab: nur der Ausschnitt mit dem Namen, Rand weich
    d = f'{R}/ort_grab_{name}.png'
    if (nur and 'stein' not in nur) or not os.path.exists(d): continue
    a = Image.open(d).convert('RGB').resize((1920, 1080), Image.LANCZOS).crop((461, 108, 1459, 378)); m = Image.new('L', a.size, 0); m.paste(255, (24, 24, a.width - 24, a.height - 24)); a.putalpha(m.filter(ImageFilter.GaussianBlur(10))); a.save(f'{Z}/p_ereignis_stein_{held}.webp', quality=86, method=6); print('stein', held)
