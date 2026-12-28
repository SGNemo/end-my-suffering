"""Schneidet fertige Stücke (aus einer Musik-KI) zu nahtlosen Schleifen: python3 schnitt.py <stück|alle> <quellordner> <ausgabe>. Braucht ffmpeg und numpy.
Quellen: Projektordner toene/musik/neu/. Zeiten in Sekunden der Quelle, immer auf Taktgrenzen (Tempo und Anschläge messen).
teile: diese Abschnitte bleiben, alles dazwischen fällt weg (leise und schleppende Stellen, damit ein Kampf nie durchhängt). Am Ende springt das Stück unhörbar zu `ziel` zurück.
blende: beide Stellen klingen gleich oder beginnen mit einem Schlag, kurz überblenden. ausklang: der Schluss verklingt, während es bei `ziel` weitergeht. schneller: Tempo und Tonhöhe zusammen.
Ausgegeben werden ab und lang für STUECKE in src/game/musik.ts. AUFTAKT sind die kurzen Klänge zu den Intros der Helden, ihr Schlag liegt bei 1,05 s auf dem harten Schnitt."""
import re, subprocess, sys
import numpy as np
SR, RAND, LUFS, KBIT, SCHLAG, VOR = 44100, .25, -16.4, 128, 1.05, .012   # VOR: so weit vor der Eins wird geschnitten, damit kein Anschlag gekappt wird
STUECKE = {
    'walzer': dict(datei='Nocturne_Puppet.wav', art='ausklang', teile=[(0, 135.865)], ziel=.2, laut=-16.5),   # 138/min im Dreivierteltakt, 104 Takte
    'nachtbeat': dict(datei='Night_Shop.wav', art='blende', teile=[(0, 131.70)], ziel=14.635, laut=-16.4),   # 82/min, 40 Takte
    'kampf': dict(datei='Shattered_Porcelain_Knight.mp3', art='blende', teile=[(0, 168.86)], ziel=21.66),   # 150/min, 92 Takte
    'boss': dict(datei='Cathedral_of_Iron.mp3', art='ausklang', teile=[(0, 143.523)], ziel=0.075),   # 174/min, 104 Takte
    'kampf_schloss': dict(datei='Dance_of_the_Glass_Blade.mp3', art='ausklang', teile=[(0, 76.88), (83.28, 110.48), (123.28, 179.28)], ziel=6.48),   # 150/min
    'kampf_stadt': dict(datei='The_Quarrys_Last_Turn.mp3', art='ausklang', teile=[(0, 51.273), (57.673, 115.273), (128.073, 179.273)], ziel=0.073),   # 150/min
    'kampf_lebkuchen': dict(datei='Crown_of_Jagged_Steel.mp3', art='ausklang', teile=[(0, 51.28), (57.68, 76.88), (89.68, 177.68)], ziel=0.08),   # 150/min
    'kampf_winter': dict(datei='Frozen_Blade.flac', art='blende', teile=[(0, 128.027)], ziel=9.627),   # 150/min
    'kampf_dorn': dict(datei='Nightwood_Hunt.flac', art='ausklang', teile=[(1.1, 161.247)], ziel=20.447),   # 150/min
    'kampf_theater': dict(datei='Grand_Ruin.flac', art='blende', teile=[(0, 128.08)], ziel=6.48),   # 150/min
    'kampf_gruft': dict(datei='Shadowed_Shelves.flac', art='ausklang', teile=[(0, 121.66), (134.46, 185.66)], ziel=12.86),   # 150/min, der Einbruch bei 122 bis 134 s fehlt
    'kampf_hoelle': dict(datei='Relentless_Flame.flac', art='blende', teile=[(.5, 154.22), (160.62, 179.82)], ziel=26.22),   # 150/min, der Einbruch bei 154 bis 160 s fehlt, Takt 112 klingt wie Takt 16
    'abspann': dict(datei='New_Dawn.flac', art='ausklang', teile=[(.18, 104.2)], ziel=.229),   # 96/min, läuft bis zum Verklingen
    'ereignis': dict(datei='The_Midnight_Bargain.mp3', art='ausklang', teile=[(0, 116.973)], ziel=0.216),   # 74/min, 36 Takte
    'niederlage': dict(datei='Waltz_for_a_Broken_Shield.mp3', art='ausklang', teile=[(0, 117.478)], ziel=0.087),   # 92/min im Dreivierteltakt, läuft bis zum Verklingen
    'sieg': dict(datei='When_the_Candles_Burn_Low.mp3', art='ausklang', teile=[(0, 63.6)], ziel=.1),   # freies Tempo um 135/min, läuft bis zum Verklingen
    'koenigin': dict(datei='Shattered_Reflection.wav', art='ausklang', teile=[(9.665, 49.438), (64.524, 109.782), (131.726, 197.556)], ziel=15.151),   # 175/min; vor dem Einsatz der Band bleiben vier Takte
    'faenger': dict(datei='Pipe_of_Bones.wav', art='ausklang', teile=[(26.734, 42.386), (52.821, 94.56), (115.43, 198.908)], ziel=52.821),   # 184/min; vier Takte Flöte allein
    'altwolf': dict(datei='Gaunt_King.flac', art='ausklang', teile=[(0, 4.172), (13.172, 28.172), (64.172, 160.172)], ziel=64.172),   # 160/min
    'dasirrlicht': dict(datei='Crown_of_Frozen_Fire.mp3', art='blende', teile=[(5.712, 33.947), (67.83, 169.477)], ziel=11.359),   # 170/min, Takt 120 klingt wie Takt 8
    'hexe': dict(datei='Hags_Hearth.flac', art='ausklang', teile=[(0, 6.003), (36.003, 60.003), (84.003, 132.003), (156.003, 204.003)], ziel=36.003),   # 160/min
    'rumpel': dict(datei='Faustian_Wheel.flac', art='blende', teile=[(0, 5.408), (16.075, 112.075)], ziel=16.075),   # 180/min
    'sandmann': dict(datei='Midnight_Cradle.flac', art='ausklang', teile=[(19.837, 67.279), (89.604, 134.255), (156.581, 212.395)], ziel=22.628),   # 172/min; vom leisen Anfang bleiben zwei Takte
    'fee': dict(datei='The_Sleeping_Court.flac', art='blende', teile=[(14.147, 128.5)], ziel=38.147),   # 170/min, Takt 91 klingt wie Takt 27; der zweite Taktschlag nach dem Anfang (2,82 s) trifft ihren Namen im Intro
    'blaubart': dict(datei='Labyrinth_of_Iron.flac', art='blende', teile=[(19.92, 84.47), (108.47, 132.47)], ziel=36.47),   # 120/min, Abschnitte zu 12 s; der Einbruch bei 85 bis 96 s und der Anlauf danach fehlen, ein Schlag liegt 1,05 s nach dem Anfang
    'marionette': dict(datei='Marionette_Unbound.flac', art='ausklang', teile=[(0.6, 55.078), (109.478, 157.478), (167.078, 208.678)], ziel=3.878),   # 150/min, die wiederholte Strophe und der Einbruch bei 158 bis 167 s fehlen
    'frost': dict(datei='Winter_Spirit.flac', art='blende', teile=[(0, 131.227)], ziel=16.027),   # 150/min
    'nixe': dict(datei='Sunken_Lure.flac', art='ausklang', teile=[(0, 115.207)], ziel=16.007),   # 150/min
    'heinrich': dict(datei='Iron_Bands.flac', art='blende', teile=[(1.56, 116.797)], ziel=14.397),   # 150/min, die stumme Zeit am Anfang fehlt
    'hans': dict(datei='Hedgehog_Knight.flac', art='ausklang', teile=[(0, 108.028)], ziel=12.028),   # 160/min
    'geist': dict(datei='Spirit_Unleashed.flac', art='ausklang', teile=[(0, 44.194), (91.09, 168.332)], ziel=22.125),   # 174/min, der leisere Teil bei 44 bis 91 s fehlt
    'maus': dict(datei='Bone_Crown.flac', art='ausklang', teile=[(0, 128.029)], ziel=12.829),   # 150/min
    'kater': dict(datei='Mocking_Blade.flac', art='ausklang', teile=[(1.65, 129.881)], ziel=14.681),   # 150/min, die stumme Zeit am Anfang fehlt
    'einhorn': dict(datei='Cursed_Horn.flac', art='blende', teile=[(0.93, 124.702)], ziel=14.988),   # 175/min, der fast stumme Anfang fehlt
    'teufel': dict(datei='Fiends_Gambit.flac', art='blende', teile=[(0, 109.456)], ziel=10.79),   # 180/min, der Anfang mit seinen Pausen läuft nur einmal, die Schlussschläge fehlen
    'zahnfee': dict(datei='Tooth_Fairy.flac', art='blende', teile=[(0.17, 88.201)], ziel=11.401),   # 150/min
    # Für Bosse, die noch nicht im Spiel sind. Geschnitten liegen sie im Projektordner toene/musik/kommende-bosse/, die Dateien kommen erst mit dem Boss nach assets/.
    'froschkoenig': dict(datei='Crown_of_Stone.flac', art='blende', teile=[(.4, 136.08)], ziel=8.08),   # 150/min
    'schwestern': dict(datei='Grim_Sisters.flac', art='ausklang', teile=[(.35, 117.2)], ziel=8.4),   # 150/min
    'ilsebill': dict(datei='Avarice_Unbound.flac', art='ausklang', teile=[(.5, 90.567)], ziel=7.367),   # 150/min
    'menschenfresser': dict(datei='Giants_Wake.flac', art='ausklang', teile=[(0, 72.956)], ziel=.956),   # 160/min
    'taenzerin': dict(datei='Relentless_Pirouette.flac', art='ausklang', teile=[(.7, 141.593)], ziel=39.193),   # 150/min
    'machandel': dict(datei='Fairytale_Justice.flac', art='blende', teile=[(1.45, 103.513)], ziel=13.513),   # 160/min, die Schlussschläge fehlen
    'tod': dict(datei='Patient_Shadow.flac', art='ausklang', teile=[(0, 157.714)], ziel=6.857, laut=-17.5),   # 70/min, mit Absicht ruhig
}
AUFTAKT = {   # schlag: wo er in der Quelle liegt, ende: Länge, aus: Ausblenden
    'prinz': dict(datei='Crown_of_Flame.flac', schlag=7.93, ende=5.3, aus=1.3),
    'russ': dict(datei='Lucky_Shadow.flac', schlag=4.19, ende=6.5, aus=2.5),
    'grab': dict(datei='Weary_Gravedigger.flac', schlag=9.17, ende=6.5, aus=2.5),
    'schneid': dict(datei='The_Tailor.flac', schlag=5.37, ende=6.5, aus=2.5),
    'rot': dict(datei='Red_Hood.flac', schlag=4.81, ende=6.5, aus=2.5),
    'tromm': dict(datei='Final_March.flac', schlag=6.33, ende=7, aus=1.4),   # 120/min wie die Schläge im Bild, der letzte Schlag klingt aus
}
def lies(f, schneller=1): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-af', f'aresample={SR},asetrate={round(SR * schneller)},aresample={SR}', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
def laut(y): return float(re.findall(r'I:\s+(-[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=y.astype(np.float32).tobytes(), capture_output=True).stderr.decode())[-1])
def schreib(y, ziel):
    y = np.concatenate([np.zeros((round(RAND * SR), 2)), y]); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{KBIT}k', '-map_metadata', '-1', ziel], input=y.astype(np.float32).tobytes(), check=True)
def baue(n, quellen, ordner):
    s = STUECKE[n]; f = s.get('schneller', 1); x = lies(f"{quellen}/{s['datei']}", f); blende = s['art'] == 'blende'; t = lambda v: max(0, round((v / f - VOR) * SR)); teile = [(t(a), t(b)) for a, b in s['teile']]; K = round(.01 * SR)
    # Abschnitte aneinander, die Blende von 10 ms endet genau auf der Eins; hinter dem letzten läuft die Quelle weiter
    y = x[teile[0][0]:teile[0][1]].copy(); Z = 0; ziel = t(s['ziel']); r = np.sin(np.linspace(0, np.pi / 2, K))[:, None] ** 2
    for i, (a, b) in enumerate(teile):
        if i: y[-K:] = y[-K:] * (1 - r) + x[a - K:a] * r
        if a <= ziel < b: Z = (len(y) if i else 0) + ziel - a
        if i: y = np.concatenate([y, x[a:b]])
    L = len(y) - Z; N = len(y); roh = y; A = Z + round((.1 if blende else 4) * SR); E = A + L + round((RAND + .1) * SR)
    rest = x[teile[-1][1]:teile[-1][1] + E - N]; y = np.zeros((E, 2)); y[:N] = roh; y[N:N + len(rest)] = rest; z = np.zeros_like(y); z[N:] = roh[Z:Z + E - N]
    if blende: w = np.clip((np.arange(E) - N) / (.03 * SR), 0, 1)[:, None]; z[N - K:N] = 0; y = y * np.cos(w * np.pi / 2) ** 2 + z * np.sin(w * np.pi / 2) ** 2
    else: z[N:N + 220] *= np.linspace(0, 1, 220)[:, None]; y[A + L:] = 0; y += z
    y *= 10 ** ((s.get('laut', LUFS) - laut(roh)) / 20); print(f"  {n}: {{ ab: {A / SR:.6f}, lang: {L / SR:.6f} }},   Spitze {np.abs(y).max():.2f}, Naht {np.abs(y[A:A + 2000] - y[A + L:A + L + 2000]).max():.4f}", flush=True); schreib(y, f'{ordner}/musik_{n}.mp3')
def auftakt(n, quellen, ordner):
    s = AUFTAKT[n]; x = lies(f"{quellen}/{s['datei']}"); a = round((s['schlag'] - SCHLAG) * SR); y = x[a:a + round(s['ende'] * SR)].copy(); e = round(.03 * SR); y[:e] *= np.linspace(0, 1, e)[:, None]; k = round(s['aus'] * SR); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None] ** 2
    y *= min(10 ** ((-15 - laut(y)) / 20), .97 / np.abs(y).max()); print(f'  Auftakt {n}: Spitze {np.abs(y).max():.2f}', flush=True); schreib(y, f'{ordner}/musik_auftakt_{n}.mp3')
if __name__ == '__main__':
    for n in [*STUECKE, *AUFTAKT] if sys.argv[1] == 'alle' else [sys.argv[1]]: (baue if n in STUECKE else auftakt)(n, *sys.argv[2:4])
