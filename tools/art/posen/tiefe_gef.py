"""Räumliche Tiefe zu den gezeichneten Posen der Gefährten, wie `tiefe.py` für die Bosse (`relief.ts` baut daraus den Körper).
python3 tiefe_gef.py <id,…|alle> <modell.onnx>     schreibt assets/p_pose_<id>_z.webp (halbe Größe, hell = nah, oben die Zeichnung, darunter was hinter ihren vorderen Teilen liegt), _h.webp (dessen Farbe) und in posen.json je Pose `achse` und die Tiefe der Lichtstellen.
Zu starten nach `einbauen.py`/`alle.sh`, sonst fehlt die Tiefe der neuen Posen. Modell: siehe tiefe.py."""
import sys, os
ORT = os.path.dirname(os.path.abspath(__file__)); quelle = open(ORT + '/tiefe.py').read().split('\nfor n in (')[0]; exec(quelle, globals()) # nur die Bausteine, nicht der Lauf über die Bosse
J = R + 'src/game/gefaehrten/posen.json'; ALLE = json.load(open(J))
for n in (list(ALLE) if sys.argv[1] == 'alle' else sys.argv[1].split(',')):
    B = ALLE[n]; C = cv2.imread(R + f'assets/p_pose_{n}.webp', -1); C = C if C.shape[2] == 4 else cv2.cvtColor(C, cv2.COLOR_BGR2BGRA); Z = [np.zeros(C.shape[:2], 'f') for _ in range(2)]; HC = np.zeros_like(C); f = B['fein']; hoch = B['posen']['ruhe']['r'][3]
    for k, q in B['posen'].items():
        x, y, w, h = q['r']; p = C[y:y + h, x:x + w]; T = tiefe(p); _, _, HC[y:y + h, x:x + w], t2 = schaele(p, T, hoch); Z[0][y:y + h, x:x + w] = T; Z[1][y:y + h, x:x + w] = t2
        a = p[..., 3] > 128; b = slice(int(h * .2), max(int(h * .2) + 4, int(h * .85))); X = np.broadcast_to(np.arange(w)[None], a.shape); m = a[b] & (np.abs(X[b] - q['fuss'][0]) < w * .3); m = m if m.any() else a[b]
        q['achse'] = [int(np.median(X[b][m])), round(float(np.median(T[b][m])), 3)]
        q['licht'] = [[*v[:3], round(float(np.median(T[max(0, int(v[1]) - 3):int(v[1]) + 4, max(0, int(v[0]) - 3):int(v[0]) + 4])), 3)] for v in q['licht']]
    halb = lambda q: cv2.resize(q, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); cv2.imwrite(R + f'assets/p_pose_{n}_h.webp', halb(HC), [cv2.IMWRITE_WEBP_QUALITY, 72]); z = np.vstack([q[::2, ::2] for q in Z]); cv2.imwrite(R + f'assets/p_pose_{n}_z.webp', (z.clip(0, 1) * 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 88]); print(n, C.shape, flush=True)
json.dump(ALLE, open(J, 'w'), separators=(',', ':'))
