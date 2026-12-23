"""Schneidet fertige Stücke (aus einer Musik-KI) zu nahtlosen Schleifen: python3 schnitt.py <stück|alle> <quellordner> <ausgabe>. Braucht ffmpeg und numpy.
Quellen: Projektordner toene/musik/neu/. Zeiten in Sekunden der Quelle. Das Stück beginnt bei `start`, bei `naht` springt es unhörbar zu `ziel` zurück.
`naht` und `ziel` liegen beide auf einer Taktgrenze (Tempo und Anschläge messen). Ausgegeben werden ab und lang für STUECKE in src/game/musik.ts.
blende: beide Stellen klingen gleich, kurz überblenden. ausklang: der Schluss verklingt, während es bei `ziel` weitergeht."""
import re, subprocess, sys
import numpy as np
SR, RAND, LUFS, KBIT = 44100, .25, -16.4, 128
STUECKE = {
    'walzer': dict(datei='Nocturne_Puppet.wav', art='ausklang', start=0, naht=135.865, ziel=.2, laut=-16.5),   # 138/min im Dreivierteltakt, 104 Takte
    'nachtbeat': dict(datei='Night_Shop.wav', art='blende', start=0, naht=131.70, ziel=14.635, laut=-16.4),   # 82/min, 40 Takte
    'kampf': dict(datei='Shattered_Porcelain_Knight.mp3', art='blende', start=0, naht=168.86, ziel=21.66),   # 150/min, 92 Takte
    'boss': dict(datei='Requiem_for_the_Unfallen.mp3', art='ausklang', start=0, naht=145.6, ziel=0),   # 150/min, 91 Takte
    'koenigin': dict(datei='Shattered_Reflection.wav', art='ausklang', start=9.645, naht=197.557, ziel=15.151),   # 175/min, 133 Takte; vor dem Einsatz der Band bleiben vier Takte
    'faenger': dict(datei='Pipe_of_Bones.wav', art='ausklang', start=21.25, naht=199.55, ziel=21.25),   # 184/min; die Flöte allein vor der Band ist gekürzt
}
def lies(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
def laut(f): return float(re.findall(r'I:\s+(-[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
def baue(n, quellen, ordner):
    s = STUECKE[n]; q = f"{quellen}/{s['datei']}"; x = lies(q); blende = s['art'] == 'blende'; v, N, Z = (round(s[k] * SR) for k in ('start', 'naht', 'ziel')); L = N - Z
    # ab liegt hinter der Naht: nach 0,1 s Blende, sonst nach vier Sekunden Ausklang
    A = Z + round((.1 if blende else 4) * SR); E = A + L + round((RAND + .1) * SR); y = np.zeros((E, 2)); y[:min(E, len(x))] = x[:E]; z = np.zeros_like(y); z[L:] = x[:E - L]
    if blende: w = np.clip((np.arange(E) - N) / (.03 * SR), 0, 1)[:, None]; y = y * np.cos(w * np.pi / 2) ** 2 + z * np.sin(w * np.pi / 2) ** 2
    else: z[:N] = 0; z[N:N + 220] *= np.linspace(0, 1, 220)[:, None]; y += z
    y = y[v:] * 10 ** ((s.get('laut', LUFS) - laut(q)) / 20); a = A - v; print(f"{n}: ab: {a / SR:.6f}, lang: {L / SR:.6f}, Spitze {np.abs(y).max():.2f}, Naht {np.abs(y[a:a + 2000] - y[a + L:a + L + 2000]).max():.4f}")
    y = np.concatenate([np.zeros((round(RAND * SR), 2)), y]); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{KBIT}k', '-map_metadata', '-1', f'{ordner}/musik_{n}.mp3'], input=y.astype(np.float32).tobytes(), check=True)
for n in STUECKE if sys.argv[1] == 'alle' else [sys.argv[1]]: baue(n, *sys.argv[2:4])
