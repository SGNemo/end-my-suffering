"""Schneidet Geräusche aus der Ton-KI für das Spiel zu und legt sie je Boss auf ein Blatt: ton_<name>.mp3.
Aufruf: python3 toene.py <name> <ordner mit den originalen> <assets>. Braucht ffmpeg, numpy, scipy.
Je Geräusch die Fassungen: (Datei, von, bis, Schlag, Hochpass Hz, Zerfall je Sekunde). Schlag: Zeitpunkt des Einschlags im Original, er liegt im Spiel genau auf dem Treffer.
Alle Fassungen eines Geräuschs werden gleich laut (lauteste Zehntelsekunde = ZIEL). Ausgegeben wird die Tabelle für AUFNAHMEN in src/game/aufnahmen.ts."""
import sys, subprocess, numpy as np
from scipy.signal import butter, sosfiltfilt
SR = 44100
OHNE_ENTRAUSCHEN = {'sandmann'}
WEICH = {'sand': .3, 'auge': .6}  # so lange blendet ein Geräusch ein, das mitten in der Aufnahme beginnt, sonst 6 ms
TOENE = {
    # Sand ist selbst Rauschen: ohne Entrauschen, nur das Brummen darunter kommt weg. plopp: der trockene Schlag aus lid3, im Spiel höher abgespielt.
    'sandmann': {
        'sand': (-20, [('sand1', .9, 3.3, .9, 350, 0), ('sand2', 1.5, 3.2, 1.5, 350, 0), ('sand4', .7, 2.8, .7, 350, 0)]),
        'lid': (-10, [('lid4', .02, .95, .575, 35, 0), ('lid3', .02, .85, .30, 35, 0), ('lid2', .02, .95, .40, 35, 0)]),
        'auge': (-15, [('auge1', 1.45, 2.45, 2.15, 300, 0), ('auge3', 1.45, 2.65, 2.15, 300, 0)]),
        'plopp': (-14, [('lid3', .295, .43, .31, 60, 0)]),
        'sackriss': (-8, [('sack3', .27, 1.14, .30, 70, 0), ('sack1', .33, 1.44, .35, 70, 0), ('sack4', .70, 1.44, .74, 70, 0)]),
    },
}
name, quelle, ziel = sys.argv[1:4]
def lade(n):
    import glob; f = [x for x in glob.glob(f'{quelle}/{n}.*')][0]
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, *([] if name in OHNE_ENTRAUSCHEN else ['-af', 'afftdn=nr=10:nf=-45']), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
blatt, tab = [np.zeros(int(.05*SR))], {}
for ton, (laut, F) in TOENE[name].items():
    tab[ton] = []
    for n, a, b, s, hp, z in F:
        x = sosfiltfilt(butter(2, hp, 'high', fs=SR, output='sos'), lade(n))[int(a*SR):int(b*SR)]; t = np.arange(len(x))/SR; aus = min(.35, (b-a)*.4)
        x = x*np.minimum(1, t/WEICH.get(ton, .006))*np.minimum(1, (t[-1]-t)/aus)**1.5*np.exp(-z*t); h = SR//10; e = np.sqrt(np.convolve(x*x, np.ones(h)/h, 'valid').max()); x *= 10**(laut/20)/e
        x = np.where(np.abs(x) > .7, np.sign(x)*(.7+.27*np.tanh((np.abs(x)-.7)/.27)), x)  # Spitzen weich fangen
        ab = sum(map(len, blatt))/SR; tab[ton].append([round(ab, 3), round(len(x)/SR, 3), round(s-a, 3)]); blatt += [x, np.zeros(int(.12*SR))]
y = np.concatenate(blatt).astype(np.float32)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', f'{ziel}/ton_{name}.mp3'], input=y.tobytes(), check=True)
print(f"  {name}: {{ "+', '.join(f"{k}: {v}" for k, v in tab.items())+" },"); print(f'{len(y)/SR:.1f} s')
