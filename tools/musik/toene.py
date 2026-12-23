"""Schneidet Geräusche aus der Ton-KI für das Spiel zu und legt sie je Boss auf ein Blatt: ton_<name>.mp3.
Aufruf: python3 toene.py <name> <ordner mit den originalen> <assets>. Braucht ffmpeg, numpy, scipy.
Je Geräusch die Fassungen: (Datei, von, bis, Schlag, Hochpass Hz, Zerfall je Sekunde). Schlag: Zeitpunkt des Einschlags im Original, er liegt im Spiel genau auf dem Treffer.
Danach darf ein Zusatz stehen: teile (Stücke statt von/bis, weich verbunden, um Leerlauf herauszuschneiden; der Schlag liegt im letzten), anlauf (Leises vor dem Schlag bis so viele dB lauter), spitz (so viele dB leiser über 4 kHz).
Alle Fassungen eines Geräuschs werden gleich laut (lauteste Zehntelsekunde = ZIEL). Ausgegeben wird die Tabelle für AUFNAHMEN in src/game/aufnahmen.ts."""
import sys, subprocess, numpy as np
from scipy.signal import butter, sosfiltfilt
SR = 44100
OHNE_ENTRAUSCHEN = {'sandmann'}
WEICH = {'sand': .3, 'auge': .6, 'weht': .4}  # so lange blendet ein Geräusch ein, das mitten in der Aufnahme beginnt, sonst 6 ms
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
