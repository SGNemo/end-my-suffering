"""Schneidet Geräusche aus der Ton-KI für das Spiel zu und legt sie je Boss auf ein Blatt: ton_<name>.mp3.
Aufruf: python3 toene.py <name> <ordner mit den originalen> <assets>. Braucht ffmpeg, numpy, scipy.
Je Geräusch die Fassungen: (Datei, von, bis, Schlag, Hochpass Hz, Zerfall je Sekunde). Schlag: Zeitpunkt des Einschlags im Original, er liegt im Spiel genau auf dem Treffer.
Danach darf ein Zusatz stehen: teile (Stücke statt von/bis, weich verbunden, um Leerlauf herauszuschneiden; der Schlag liegt im letzten), anlauf (Leises vor dem Schlag bis so viele dB lauter), spitz (so viele dB leiser über 4 kHz).
Alle Fassungen eines Geräuschs werden gleich laut (lauteste Zehntelsekunde = ZIEL). Ausgegeben wird die Tabelle für AUFNAHMEN in src/game/aufnahmen.ts."""
import sys, subprocess, numpy as np
from scipy.signal import butter, sosfiltfilt
SR = 44100
OHNE_ENTRAUSCHEN = {'sandmann', 'kampf'}
WEICH = {'sand': .3, 'auge': .6, 'weht': .4, 'zerfall': .5, 'pfiff': .12, 'note': .05, 'feuer': .1}  # so lange blendet ein Geräusch ein, das mitten in der Aufnahme beginnt, sonst 6 ms
TOENE = {
    'fee': {
        'teller': (-15, [('a3', .195, .85, .21, 120, 0), ('a3', 1.28, 1.59, 1.30, 120, 0)]),
        'ihrTeller': (-13, [('a3', 2.115, 2.75, 2.13, 80, 0), ('a3', 7.115, 7.65, 7.13, 80, 0)]),
        'dreizehnter': (-11, [('b3', 2.42, 6.4, 2.45, 32, .75)]),
        'ranken': (-10, [('c3', 3.42, 4.62, 3.88, 60, 0), ('c2', 5.70, 6.85, 6.16, 60, 0), ('c1', 6.58, 7.60, 7.04, 90, 0)]),
        'blaetter': (-17, [('blaetter1', .12, 1.46, .30, 350, 0), ('blaetter3', .02, 1.46, .30, 350, 0)]),
        'schlaeft': (-14, [('schlaeft1', .04, 2.4, .54, 90, 0), ('schlaeft4', .12, 2.5, .52, 90, 0)]),
        'wacht': (-9, [('wacht2', 1.08, 2.7, 1.12, 60, 0), ('wacht4', 1.89, 3.4, 1.93, 60, 0), ('wacht1', 2.16, 3.4, 2.20, 60, 0)]),
    },
    'blaubart': {
        'schluessel': (-13, [('schluessel1', 4.02, 5.72, 4.98, 45, 0, {'anlauf': 13}), ('schluessel3', 3.95, 5.7, 4.87, 45, 0, {'anlauf': 16}), ('schluessel4', 3.93, 5.7, 4.775, 45, 0, {'anlauf': 8})]),
        'riegel': (-19, [('riegel1', .055, .44, .112, 160, 0, {'spitz': 7}), ('riegel2', .0, .44, .034, 160, 0, {'spitz': 7}), ('riegel3', .055, .44, .108, 160, 0, {'spitz': 7}), ('riegel4', .02, .47, .073, 160, 0, {'spitz': 7})]),
        'tuer': (-10, [('tuer1', 0, 0, 2.965, 35, 0, {'teile': [(.66, 1.16), (2.36, 4.5)], 'anlauf': 9}), ('tuer2', 0, 0, 3.055, 35, 0, {'teile': [(.36, .80), (2.36, 4.5)], 'anlauf': 7}), ('tuer4', 0, 0, 2.965, 35, 0, {'teile': [(.74, 1.20), (2.33, 4.4)], 'anlauf': 7})]),
        'absetzen': (-17, [('absetzen2', .08, .80, .098, 60, 0), ('absetzen3', .0, .75, .022, 60, 0), ('absetzen4', .0, .75, .022, 60, 0)]),
    },
    # Sand ist selbst Rauschen: ohne Entrauschen, nur das Brummen darunter kommt weg.
    'sandmann': {
        'sand': (-20, [('sand1', .9, 3.3, .9, 350, 0), ('sand2', 1.5, 3.2, 1.5, 350, 0), ('sand4', .7, 2.8, .7, 350, 0)]),
        'lid': (-15, [('lid4', .02, .95, .575, 70, 0), ('lid3', .02, .85, .30, 70, 0), ('lid2', .02, .95, .40, 70, 0)]),
        'weht': (-15, [('auge2', 1.40, 2.35, 1.90, 200, 0, {'spitz': 10}), ('auge4', 1.10, 2.05, 1.60, 200, 0, {'spitz': 10})]),
        'auge': (-15, [('auge1', 1.45, 2.45, 2.15, 300, 0), ('auge3', 1.45, 2.65, 2.15, 300, 0)]),
        'plopp': (-13, [('plopp2', .008, .30, .022, 90, 0), ('plopp3', .015, .36, .032, 90, 0), ('plopp1', .0, .28, .008, 90, 0)]),
        'sackriss': (-13, [('sack3', .27, 1.14, .30, 90, 1.5, {'spitz': 6}), ('sack1', .33, .97, .35, 90, 1.5, {'spitz': 6})]),
    },
    # Gemeinsame Kampfgeräusche, zweite Lieferung. Herkunft der Kurznamen: toene/geraeusche/kampf/herkunft.txt im Projektordner.
    'kampf': {
        'kritlang': (-7, [('krit2', .10, .98, .165, 50, 0), ('krit3', .11, 1.06, .175, 50, 0)]),  # tobt unter dem stehenden Bild weiter
        'kritkurz': (-7, [('krit1', .10, .66, .125, 50, 1), ('krit4', .10, .66, .125, 50, 1)]),
        'wucht': (-9, [('wucht2', 0, 1.7, .01, 45, 1.2), ('wucht1', 0, 1.7, .01, 45, 1.2), ('wucht4', 0, 1.7, .01, 45, 1.6)]),
        'schwung': (-18, [('schwung1', .04, .62, .20, 150, 0, {'spitz': 3}), ('schwung3', .0, .56, .14, 150, 0, {'spitz': 3}), ('schwung4', .06, .66, .22, 150, 0, {'spitz': 3}), ('schwung2', 0, .45, .05, 150, 0, {'spitz': 3})]),
        'autsch': (-11, [('autsch2', .02, .49, .045, 60, 0), ('autsch3', 0, .48, .005, 60, 0), ('autsch4', 0, .48, .02, 60, 0)]),
        'biss': (-14, [('biss2', .16, .34, .20, 80, 0), ('biss4', .24, .60, .275, 80, 0)]),
        'blitz': (-10, [('blitz2', 0, .49, .005, 90, 0), ('blitz1', 0, .49, .005, 90, 2), ('blitz4', 0, .49, .005, 90, 1.5)]),
        'arc': (-14, [('arc4', .02, .72, .045, 120, 1), ('arc2', .17, .80, .20, 120, 1), ('arc1', .10, .52, .12, 120, 2)]),
        'bluttakt': (-21, [('bluttakt1', .09, .36, .11, 90, 0), ('bluttakt2', .11, .38, .13, 90, 0), ('bluttakt3', .01, .28, .025, 90, 0), ('bluttakt4', .205, .48, .225, 90, 0)]),
        'platzen': (-12, [('platzen1', .10, .75, .12, 70, 1), ('platzen2', .235, .85, .255, 70, 1), ('platzen3', .02, .62, .04, 70, 1)]),
        'seuche': (-10, [('seuche2', 0, 1.9, .005, 55, .8), ('seuche1', 0, 1.9, .005, 55, .8), ('seuche4', 0, 1.9, .005, 55, 1)]),
        'feuer': (-13, [('feuer1', .25, 1.7, .55, 70, 0), ('feuer3', .20, 1.7, .52, 70, 0), ('feuer4', .10, 1.3, .36, 70, 0)]),
        'feuertakt': (-20, [('feuertakt2', 0, .45, .005, 90, 0), ('feuertakt3', 0, .42, .01, 90, 0), ('feuertakt4', 0, .42, .005, 90, 0)]),
        'scherben': (-15, [('scherben1', .01, 1.3, .025, 170, .5, {'spitz': 2}), ('scherben2', 0, 1.2, .015, 170, .5, {'spitz': 2}), ('scherben3', .005, 1.4, .02, 170, .5, {'spitz': 2}), ('scherben4', .04, 1.3, .055, 170, .5, {'spitz': 2})]),
        'zerfall': (-23, [('zerfall1', .9, 2.7, .9, 250, 0, {'spitz': 5}), ('zerfall3', .9, 2.6, .9, 250, 0, {'spitz': 5}), ('zerfall4', .9, 2.7, .9, 250, 0, {'spitz': 5})]),
        'glied': (-20, [('glied4', .015, .75, .03, 200, 0)]),  # nur eine Fassung: seine Tonhöhe steigt mit der Kette
        'note': (-13, [('floete1', .06, .93, .10, 200, 0)]),  # ein einzelner Ton, daraus spielt audio.ts das Lockmotiv
        'pfiff': (-19, [('pfiff2', 1.35, 1.88, 1.75, 300, 0, {'spitz': 4}), ('pfiff4', 1.30, 1.84, 1.72, 300, 0, {'spitz': 4})]),
        'hammer': (-15, [('hammer1', 0, .45, .005, 200, 0), ('hammer4', 0, .45, .005, 200, 0)]),
        'neu': (-20, [('neu3', 0, 2.2, .02, 150, 0), ('neu4', .04, 2.2, .075, 150, 0), ('neu2', .02, 2.4, .10, 150, 0)]),
        'sieg': (-16, [('sieg4', .01, 4.2, .04, 50, 0), ('sieg2', .06, 4.2, .095, 50, 0)]),
        'aus': (-18, [('aus4', 0, 3.8, .005, 60, 0), ('aus1', 0, 3.8, .02, 60, 0)]),
        'zange': (-11, [('zange1', .91, 1.33, .95, 60, 0), ('zange2', .585, 1.0, .625, 60, 0), ('zange3', .78, 1.2, .82, 60, 0), ('zange4', 1.035, 1.46, 1.075, 60, 0)]),
        'zaehne': (-17, [('zaehne2', 0, 1.2, .01, 200, 0, {'spitz': 3}), ('zaehne3', 0, 1.0, .01, 200, 0, {'spitz': 3}), ('zaehne4', 0, 1.2, .01, 200, 0, {'spitz': 3})]),
        'zahn': (-19, [('zaehne1', .94, 1.08, .955, 200, 0), ('zaehne4', .805, .94, .82, 200, 0), ('zaehne2', .635, .74, .65, 200, 0)]),
        'schloss': (-11, [('schloss2', 0, .36, .003, 45, 0), ('schloss4', 0, .32, .003, 45, 0), ('schloss1', 0, .34, .003, 45, 0)]),
        'absetzen': (-12, [('absetzen4', .02, .9, .09, 45, 0), ('absetzen2', .10, .95, .135, 45, 0), ('absetzen3', .02, .75, .065, 45, 0)]),
        'riegelfall': (-19, [('riegel2', .12, .40, .15, 160, 0, {'spitz': 5}), ('riegel4', 0, .28, .003, 160, 0, {'spitz': 5}), ('riegel1', 0, .24, .003, 160, 0, {'spitz': 5})]),
        'puff': (-20, [('puff3', 0, .20, .003, 200, 0), ('puff1', 0, .22, .003, 200, 0)]),
    },
}
name, quelle, ziel = sys.argv[1:4]
def lade(n):
    import glob; f = [x for x in glob.glob(f'{quelle}/{n}.*')][0]
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, *([] if name in OHNE_ENTRAUSCHEN else ['-af', 'afftdn=nr=10:nf=-45']), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)[0 if name in OHNE_ENTRAUSCHEN else round(.025*SR):]  # das Entrauschen verzögert um 25 ms
blatt, tab = [np.zeros(int(.05*SR))], {}
for ton, (laut, F) in TOENE[name].items():
    tab[ton] = []
    for n, a, b, s, hp, z, *mehr in F:
        m = mehr[0] if mehr else {}
        x = sosfiltfilt(butter(2, hp, 'high', fs=SR, output='sos'), lade(n)); T = m.get('teile', [(a, b)]); u = int(.09*SR); y = x[int(T[0][0]*SR):int(T[0][1]*SR)]
        for c, d in T[1:]: w = x[int(c*SR):int(d*SR)]; r = np.linspace(0, np.pi/2, u); y = np.concatenate([y[:-u], y[-u:]*np.cos(r)+w[:u]*np.sin(r), w[u:]])  # weich verbinden
        x = y; b = a+len(x)/SR; s = a+len(x)/SR-(T[-1][1]-s) if 'teile' in m else s
        if 'spitz' in m: x = x-sosfiltfilt(butter(1, 4000, 'high', fs=SR, output='sos'), x)*(1-10**(-m['spitz']/20))
        if 'anlauf' in m:  # nur Leises heben: Klicks im Anlauf bleiben 9 dB unter dem Schlag
            k = np.arange(len(x))/SR-(s-a); q = SR//100; hub = lambda v: np.sqrt(np.convolve(v*v, np.ones(q)/q, 'same')+1e-12); h = hub(x); w = np.convolve(np.minimum(10**(m['anlauf']/20), np.maximum(10**(-9/20)*h[k >= -.01].max()/h, .35)), np.ones(q)/q, 'same'); x = x*(1+(w-1)*np.clip(-(k+.012)/.02, 0, 1))
        t = np.arange(len(x))/SR; aus = min(.35, (b-a)*.4)
        x = x*np.minimum(1, t/WEICH.get(ton, .006))*np.minimum(1, (t[-1]-t)/aus)**1.5*np.exp(-z*t); h = SR//10; e = np.sqrt(np.convolve(x*x, np.ones(h)/h, 'valid').max()); x *= 10**(laut/20)/e
        x = np.where(np.abs(x) > .7, np.sign(x)*(.7+.27*np.tanh((np.abs(x)-.7)/.27)), x)  # Spitzen weich fangen
        ab = sum(map(len, blatt))/SR; tab[ton].append([round(ab, 3), round(len(x)/SR, 3), round(s-a, 3)]); blatt += [x, np.zeros(int(.12*SR))]
y = np.concatenate(blatt).astype(np.float32)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', f'{ziel}/ton_{name}.mp3'], input=y.tobytes(), check=True)
print(f"  {name}: {{ "+', '.join(f"{k}: {v}" for k, v in tab.items())+" },"); print(f'{len(y)/SR:.1f} s')
