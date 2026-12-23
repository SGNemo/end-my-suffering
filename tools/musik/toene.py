"""Schneidet Geräusche aus der Ton-KI für das Spiel zu und legt sie je Boss auf ein Blatt: ton_<name>.mp3.
Aufruf: python3 toene.py <name> <ordner mit den originalen> <assets>. Braucht ffmpeg, numpy, scipy.
Je Geräusch die Fassungen: (Datei, von, bis, Schlag, Hochpass Hz, Zerfall je Sekunde). Schlag: Zeitpunkt des Einschlags im Original, er liegt im Spiel genau auf dem Treffer.
Alle Fassungen eines Geräuschs werden gleich laut (lauteste Zehntelsekunde = ZIEL). Ausgegeben wird die Tabelle für AUFNAHMEN in src/game/aufnahmen.ts."""
import sys, subprocess, numpy as np
from scipy.signal import butter, sosfiltfilt
SR = 44100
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
}
name, quelle, ziel = sys.argv[1:4]
def lade(n):
    import glob; f = [x for x in glob.glob(f'{quelle}/{n}.*')][0]
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', 'afftdn=nr=10:nf=-45', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)[round(.025*SR):]  # das Entrauschen verzögert um 25 ms
blatt, tab = [np.zeros(int(.05*SR))], {}
for ton, (laut, F) in TOENE[name].items():
    tab[ton] = []
    for n, a, b, s, hp, z in F:
        x = sosfiltfilt(butter(2, hp, 'high', fs=SR, output='sos'), lade(n))[int(a*SR):int(b*SR)]; t = np.arange(len(x))/SR; aus = min(.35, (b-a)*.4)
        x = x*np.minimum(1, t/.006)*np.minimum(1, (t[-1]-t)/aus)**1.5*np.exp(-z*t); h = SR//10; e = np.sqrt(np.convolve(x*x, np.ones(h)/h, 'valid').max()); x *= 10**(laut/20)/e
        x = np.where(np.abs(x) > .7, np.sign(x)*(.7+.27*np.tanh((np.abs(x)-.7)/.27)), x)  # Spitzen weich fangen
        ab = sum(map(len, blatt))/SR; tab[ton].append([round(ab, 3), round(len(x)/SR, 3), round(s-a, 3)]); blatt += [x, np.zeros(int(.12*SR))]
y = np.concatenate(blatt).astype(np.float32)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', f'{ziel}/ton_{name}.mp3'], input=y.tobytes(), check=True)
print(f"  {name}: {{ "+', '.join(f"{k}: {v}" for k, v in tab.items())+" },"); print(f'{len(y)/SR:.1f} s')
