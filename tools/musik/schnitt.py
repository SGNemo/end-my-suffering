"""Schneidet fertige Stücke (aus einer Musik-KI) zu nahtlosen Schleifen: python3 schnitt.py <stück> <quelle.mp3> <ordner>. Braucht ffmpeg und numpy.
Beide Stücke laufen genau 150 Schläge/min, ein Takt dauert 1,6 s. Das Stück spielt einmal von vorn, danach wiederholt sich ab .. ab + lang.
Quellen: Projektordner toene/musik/neu/. ab, lang und ein danach in STUECKE (src/game/musik.ts) eintragen."""
import re, subprocess, sys
import numpy as np
SR, RAND, LUFS = 44100, .25, -16.4
STUECKE = {
    # Takt 13 und Takt 105 sind dieselbe Stelle des Refrains: dort wird unhörbar umgeblendet, der Schluss fällt weg
    'kampf': dict(art='blende', ab=22., lang=147.2, naht=168.86),
    # Der Schlusston klingt noch aus, während das Stück einen Takt später wieder einsetzt
    'boss': dict(art='ausklang', ab=4., lang=145.6, naht=145.6),
}
def lies(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
def laut(f): return float(re.findall(r'I:\s+(-[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
def baue(n, quelle, ordner):
    s, x = STUECKE[n], lies(quelle); L, N, E = (round(v * SR) for v in (s['lang'], s['naht'], s['ab'] + s['lang'] + RAND + .1))
    y = np.zeros((E, 2)); y[:min(E, len(x))] = x[:E]
    if s['art'] == 'blende': w = np.clip((np.arange(E) - N) / (.03 * SR), 0, 1)[:, None]; z = np.zeros_like(y); z[L:] = x[:E - L]; y = y * np.cos(w * np.pi / 2) ** 2 + z * np.sin(w * np.pi / 2) ** 2
    else: y[L:] += x[:E - L]
    y *= 10 ** ((LUFS - laut(quelle)) / 20); a, b = round(s['ab'] * SR), round(s['ab'] * SR) + L; print(n, 'Spitze', round(float(np.abs(y).max()), 2), 'Naht: Abweichung', float(np.abs(y[a:a + 2000] - y[b:b + 2000]).max()))
    y = np.concatenate([np.zeros((round(RAND * SR), 2)), y]); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '160k', '-map_metadata', '-1', f'{ordner}/musik_{n}.mp3'], input=y.astype(np.float32).tobytes(), check=True)
baue(*sys.argv[1:4])
