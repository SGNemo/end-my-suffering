"""Legt fertig gemischte Geräusche aus der eigenen Ton-KI (Projekt sound-ki auf dem Rechner des Auftraggebers) je Boss auf ein Blatt: assets/ton_<name>.mp3.
Aufruf: python fertig.py <ordner mit den fertigen Mischungen> <assets>. Braucht numpy, scipy, soundfile, av.
FERTIG: Blatt, je Geräusch (Nummer und Fassung der Mischung, Lautheit der lautesten Zehntelsekunde in dB, Einschlag in Sekunden). Ausgegeben werden die Zeilen für AUFNAHMEN in src/game/aufnahmen.ts.
Anders als toene.py wird hier nichts mehr entrauscht oder geschnitten, nur angeglichen."""
import glob, sys
import av, numpy as np, soundfile as sf
from scipy.signal import butter, resample_poly, sosfiltfilt
SR = 44100
FERTIG = {
    'nixe': {'haken': ('T1-a', -9, .5), 'ruck': ('T3-b', -12, .1), 'woge': ('T4-a', -11, .9), 'bricht': ('T5-c', -10, .45), 'unter': ('T7-b', -12, .15), 'ende': ('T8-c', -14, 0)},
    'marionette': {'faden': ('T9-a', -14, .08), 'zieht': ('T10-b', -19, .6), 'sturz': ('T12-a', -11, .15), 'straff': ('T13-a', -11, .9), 'arm': ('T14-a', -10, .35), 'ende': ('T15-a', -15, 0)},
    'frost': {'friert': ('T16-a', -13, 1.15), 'funke': ('T17-b', -18, .06), 'spitzen': ('T20-a', -10, .9), 'sturz': ('T22-c', -9, .5), 'stab': ('T23-a', -12, .1), 'ende': ('T24-c', -16, .5)},
    'hans': {'sack': ('T25-b', -14, 0), 'salve': ('T27-b', -10, .08), 'rollt': ('T30-b', -10, 1.25), 'krallen': ('T31-c', -11, .1), 'bricht': ('T32-c', -12, .08), 'wachsen': ('T33-b', -14, 1.1), 'ende': ('T34-a', -16, 0)},
    'heinrich': {'rollt': ('T36-b', -14, 0), 'faengt': ('T38-c', -13, .1), 'band': ('T39-a', -9, .65), 'glueht': ('T40-b', -20, 0), 'herz': ('T41-b', -12, 0)},
    'geist': {'sog': ('T43-c', -13, 1.05), 'korken': ('T44-b', -12, .06), 'glas': ('T45-b', -11, .08), 'zerspringt': ('T46-a', -9, .06), 'plopp': ('T47-a', -11, .06), 'woge': ('T48-b', -11, 0), 'waechst': ('T49-b', -15, 0)},
    'teufel': {'dreizack': ('T50-c', -9, .1), 'riss': ('T51-c', -15, 0), 'haar': ('T52-a', -13, .65), 'flammen': ('T53-a', -11, 0), 'papier': ('T54-a', -15, 0), 'ende': ('T55-c', -16, 0)},
    'kater': {'kerbe': ('T56-a', -17, .1), 'quer': ('T57-a', -16, 0), 'verlischt': ('T58-c', -20, .1), 'stich': ('T59-a', -11, .32), 'drei': ('T60-c', -11, .6), 'satz': ('T61-a', -14, 1.0), 'rechnung': ('T62-b', -10, 1.05), 'verloren': ('T63-a', -10, .85), 'tot': ('T65-b', -13, .1), 'ende': ('T67-c', -15, .15)},
    'maus': {'saebel': ('T68-a', -12, .2), 'flut': ('T70-a', -13, 0), 'satt': ('T71-a', -17, .1), 'krone': ('T73-c', -13, .08)},
    'einhorn': {'baum': ('T80-c', -9, .08), 'speer': ('T82-b', -12, .08)},
    'froschkoenig': {'rollt': ('T193-b', -14, 0), 'trifft': ('T196-a', -10, .08), 'taucht': ('T198-a', -17, .15), 'greift': ('T199-a', -10, .1)},
    'treffer': {'ausholen': ('T174-b', -19, .5), 'gift': ('T163-a', -16, 0), 'gifttakt': ('T164-a', -20, .2), 'blut': ('T162-a', -14, .08), 'machthieb': ('T168-a', -9, .45), 'schild': ('T169-c', -14, .06), 'heil': ('T170-a', -17, 0), 'strahl': ('T171-a', -11, .45), 'hieb': ('T177-b', -11, .12), 'platzen': ('T176-a', -10, .08), 'klick': ('T161-a', -27, .12),
                'henker': ('T87-a', -9, .42), 'licht': ('T94-a', -10, .65), 'aderlass': ('T95-a', -10, .75), 'echo': ('T100-c', -12, .5), 'schwarm': ('T101-c', -13, 0), 'boss': ('T110-a', -10, .1)},
    'helden': {'schere_zu': ('T258-a', -9, .42), 'naht': ('T259-c', -14, 0), 'schere_hieb': ('T260-a', -15, .1), 'schere_krit': ('T263-c', -9, .12), 'kerze_aus': ('T266-a', -22, .12), 'prinz_auftritt': ('T112-c', -16, .95), 'prinz_sieg': ('T113-c', -14, .5), 'grab_auftritt': ('T115-b', -13, .5), 'grab_fall': ('T117-c', -13, .1), 'muenze': ('T119-c', -16, .08), 'besen': ('T120-c', -12, .3), 'russ_sieg': ('T122-b', -15, .75), 'russ_fall': ('T123-a', -14, .15)},
    'geschichte': {'riss': ('T104-c', -14, 0), 'zurueck': ('T106-a', -13, 2.25), 'seite': ('T107-a', -20, 0)},
    'ereignis': {'brunnen': ('T145-a', -15, .15), 'suppe': ('T147-c', -17, 0), 'grab': ('T151-a', -16, 0), 'ritter': ('T153-b', -15, .1), 'markt': ('T154-c', -17, 0), 'beichte': ('T155-b', -16, 0), 'karren': ('T156-c', -16, 2.7), 'kerze': ('T157-b', -17, 0), 'uhrmacher': ('T159-a', -17, 2.4)},
    'tod': {'docht': ('T125-a', -20, 0)},
    'hexe': {'lebkuchen': ('T127-a', -12, .15), 'biss': ('T129-b', -13, .1), 'schluck': ('T130-a', -14, 0), 'tuer': ('T131-b', -16, .95), 'ofen': ('T132-c', -11, 1.45)},
    'rumpel': {'zupf': ('T135-a', -15, .05), 'spinnrad': ('T137-b', -17, 0)},
    'wolf': {'knurrt': ('T139-a', -14, 0)},
    'irrlicht': {'licht': ('T143-b', -18, .15)},
    'schwestern': {'nadel': ('T204-c', -12, .38), 'spannt': ('T207-b', -17, 0), 'waechst': ('T209-a', -16, 1.1)},
}
quelle, ziel = sys.argv[1:3]
laut = lambda x: np.sqrt(np.convolve(np.pad(x * x, SR // 10), np.ones(SR // 10) / (SR // 10), 'valid').max())
def lade(k):
    nr, v = k.split('-'); [f] = glob.glob(f'{quelle}/{nr}-*-{v}.wav'); x, sr = sf.read(f); assert sr == 48000 and x.ndim == 1
    x = sosfiltfilt(butter(2, 32, 'high', fs=SR, output='sos'), resample_poly(x, 147, 160)); an = np.flatnonzero(np.abs(x) > .003 * np.abs(x).max())[-1]; x = x[:min(len(x), an + SR // 20)]
    u = min(SR // 20, len(x) // 4); x[-u:] *= np.linspace(1, 0, u); return x
def mp3(datei, y):
    with av.open(datei, 'w', format='mp3') as c:
        s = c.add_stream('libmp3lame', rate=SR, layout='mono'); s.bit_rate = 112_000; f = av.AudioFrame.from_ndarray(y.astype(np.float32)[None], format='fltp', layout='mono'); f.sample_rate = SR
        for p in av.AudioResampler(format=s.format, layout='mono', rate=SR, frame_size=1152).resample(f): c.mux(s.encode(p))
        c.mux(s.encode(None))
for name, T in FERTIG.items():
    blatt, tab = [np.zeros(int(.05 * SR))], []
    for ton, (k, db, schlag) in T.items():
        x = lade(k); x = x * 10 ** (db / 20) / laut(x); x = np.where(np.abs(x) > .7, np.sign(x) * (.7 + .27 * np.tanh((np.abs(x) - .7) / .27)), x)
        tab.append(f'{ton}: [[{round(sum(map(len, blatt)) / SR, 3)}, {round(len(x) / SR, 3)}, {schlag}]]'); blatt += [x, np.zeros(int(.12 * SR))]
    y = np.concatenate(blatt); mp3(f'{ziel}/ton_{name}.mp3', y); print(f"  {name}: {{ {', '.join(tab)} }},")
