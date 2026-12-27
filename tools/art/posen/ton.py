"""Gleicht den Farbton später gelieferter Posen an die Ruhepose an, damit das Kleid beim Wechsel der Pose nicht plötzlich blauer oder heller wird.
python3 ton.py [boss,…]           nur messen: Farbstich und Helligkeit der dunklen Flächen je Pose gegen k1
python3 ton.py <boss> <pose,…>    angleichen (mit `haut` dahinter auch die Haut), genau einmal je Lieferung, nach boss.py und tiefe.py (ändert p_blatt_<boss>.webp und _h)
Nur das Dunkle (Stoff, Haar) ändert sich, Gold und Rot bleiben."""
import cv2, glob, json, os, sys
import numpy as np
R = os.path.dirname(os.path.abspath(__file__)) + '/../../../'
def teil(C, r, k=1): x, y, w, h = [int(round(q * k)) for q in r[:4]]; return C[y:y + h, x:x + w]
def stoff(a):
    q = a[..., :3].astype('f'); hell = q.mean(-1); return (a[..., 3] > 200) & (hell > 14) & (hell < 110) & (q.max(-1) - q.min(-1) < 34)
def masse(a): q = a[stoff(a)][:, :3].astype('f'); return q.mean(0), np.percentile(q.mean(1), [10, 25, 50, 75, 90])
def licht(a): q = a[..., :3].astype('f'); m = (a[..., 3] > 200) & (q.mean(-1) > 150) & (q.max(-1) - q.min(-1) < 60); c = q[m].mean(0); return c - c.mean()
def lade(n): return cv2.imread(R + f'assets/p_blatt_{n}.webp', -1), json.load(open(R + f'src/game/blatt/{n}.json'))['posen']
def rect(p): return p.get('r') if 'r' in p else p['rect']
if len(sys.argv) < 3:
    for n in sys.argv[1].split(',') if len(sys.argv) > 1 else sorted(os.path.basename(f)[:-5] for f in glob.glob(R + 'src/game/blatt/*.json')):
        try: C, P = lade(n); b, _ = masse(teil(C, rect(P['k1'])))
        except Exception: continue
        for k, p in P.items():
            m, _ = masse(teil(C, rect(p))); s = (m[0] - m[2]) - (b[0] - b[2]); h = m.mean() - b.mean()
            if abs(s) > 4 or abs(h) > 9: print(f'{n:15}{k:4} blau {s:+5.1f}  hell {h:+5.1f}')
    sys.exit()
n = sys.argv[1]; C, P = lade(n); H = cv2.imread(R + f'assets/p_blatt_{n}_h.webp', -1); b, bq = masse(teil(C, rect(P['k1'])))
for k in sys.argv[2].split(','):
    r = rect(P[k]); m, mq = masse(teil(C, r)); stich = (b - b.mean()) - (m - m.mean()); haut = licht(teil(C, rect(P['k1']))) - licht(teil(C, r)) if 'haut' in sys.argv[3:] else None
    for B, f in ((C, 1), (H, H.shape[1] / C.shape[1])):
        a = teil(B, r, f); q = a[..., :3].astype('f'); hell = q.mean(-1); bunt = q.max(-1) - q.min(-1)
        w = np.clip((130 - hell) / 40, 0, 1) * np.clip((46 - bunt) / 14, 0, 1); w = cv2.GaussianBlur(w, (0, 0), 1.2 * f)[..., None]
        neu = np.interp(hell, [0, *mq, mq[-1] + 60], [0, *bq, mq[-1] + 60]); neu = np.maximum(neu, hell * .75)
        z = np.clip(q * (neu / np.maximum(hell, 1))[..., None] + stich * np.clip(hell / 45, 0, 1.3)[..., None], 0, 255); z = q + (z - q) * w
        if haut is not None: z = np.clip(z + haut * np.clip((hell - 110) / 50, 0, 1)[..., None], 0, 255)
        a[..., :3] = z
    print(n, k, 'Stich', stich.round(1), 'hell', mq.round(), '->', bq.round())
cv2.imwrite(R + f'assets/p_blatt_{n}.webp', C, [cv2.IMWRITE_WEBP_QUALITY, 92]); cv2.imwrite(R + f'assets/p_blatt_{n}_h.webp', H, [cv2.IMWRITE_WEBP_QUALITY, 92])
