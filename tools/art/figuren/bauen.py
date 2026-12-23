"""Zeichnet alle Figuren in allen Bewegungen und packt sie: python bauen.py ../../../assets [nur,diese]
Ergebnis: fig_c (Farbe), fig_s (Umriss), fig_t (Gravur), fig_l (Licht), fig_x/fig_y (Richtung, halbe Groesse), p_*.webp und atlas.json."""
import sys, json, os, pickle, time; from multiprocessing import Pool; from zeichner import *; import figuren as F
KL = V(.05, -.62, .78); KL /= np.linalg.norm(KL); T = 'links'; G = 'rechts'
# Name: Modell, Bewegung, Drehung, Groesse, Seite
FIG = {'egel': ('egel', 'egel', -42, .95, T), 'wolf': ('wolf', 'wolf', -20, .88, T), 'priesterin': ('priesterin', 'priesterin', -34, .98, T), 'knecht': ('knecht', 'knecht', -34, 1.02, T), 'kroete': ('kroete', 'kroete', -28, .95, T), 'irrlicht': ('irrlicht', 'irrlicht', -45, .86, T),
       'ratte0': ('ratte0', 'ratte', 212, .96, G), 'ratte1': ('ratte1', 'ratte', 208, .96, G), 'ratte2': ('ratte2', 'ratte', 215, .96, G), 'scheuche': ('scheuche', 'scheuche', 207, 1.0, G), 'moorkroete': ('moorkroete', 'kroete', 208, .98, G), 'riese': ('riese', 'riese', 208, .92, G), 'wolfG': ('wolf', 'wolf', 200, 1.32, G), 'irrlichtG': ('irrlichtG', 'irrlicht', 225, 1.16, G), 'gloeckner': ('gloeckner', 'gloeckner', 216, 1.03, G)}
CLIPS = {'r': [i/10 for i in range(10)], 'a': [.12, .24, .36, .47, .6, .73, .87], 't': [0, .55], 'd': [.14, .28, .42, .6, .8, 1]}
def model(n): return (F.ratte(int(n[-1])) if n.startswith('ratte') else getattr(F, n)()).finish()
def one(n):
    mn, bn, yaw, sc, side = FIG[n]; m = model(mn); B = dict(zip('ratd', getattr(F, bn+'_b')())); key = KL if side == T else KEY; out = {}; d = m.done; R = rotm(0, 0, yaw)
    for c, ts in CLIPS.items():
        for i, t in enumerate(ts):
            v, nn = m.pose(B[c](t)); q = v@R.T*sc; x = q[:, 0]*PPU; y = -(q[:, 1]*SE+q[:, 2]*CE)*PPU; ax, ay = int(-x.min())+9, int(-y.min())+9; W, H = int(x.max())+ax+10, int(y.max())+ay+10
            Fr = frame(v, nn, d, yaw, W+W % 2, H+H % 2, ax, ay, scale=sc, key=key); out[f'{n}_{c}{i}'] = (Fr, ax, ay)
    # Portraet: groesser gezeichnet, von vorn beleuchtet
    v, nn = m.pose(B['r'](0)); q = v@rotm(0, 0, yaw).T; x, y = q[:, 0]*PPU, -(q[:, 1]*SE+q[:, 2]*CE)*PPU; s = 344/max(np.ptp(x), np.ptp(y)); x, y = x*s, y*s; ax, ay = -x.min()+8, -y.min()+8; Fr = frame(v, nn, d, yaw, int(np.ptp(x))+16, int(np.ptp(y))+16, ax, ay, SS=2, scale=s, key=key, inkw=2., sp=7.)
    im = look(Fr, (.5 if side == T else -.5, .55), (.95, .82, .62), 0); ol = np.clip(Fr['S']*2, 0, 1); a_ = np.clip(Fr['S']*2-1, 0, 1); rim = np.clip(ol-cv2.erode(ol, np.ones((3, 3))), 0, 1)[..., None]; im = im*(1-rim)+np.array([.86, .83, .78])*rim; im = im/np.maximum(ol, .05)[..., None]
    return n, out, np.dstack([im[..., ::-1], ol])
def pack(items, width):
    box = []
    for nm, (Fr, ax, ay) in items: ys, xs = np.where(Fr['S'] > .01); x0, x1, y0, y1 = (xs.min()-1)//2*2, xs.max()+2, (ys.min()-1)//2*2, ys.max()+2; x0, y0 = max(0, x0), max(0, y0); box.append((nm, {k: q[y0:y1, x0:x1] for k, q in Fr.items()}, ax-x0, ay-y0))
    # Regale nach Hoehe, Luecken neben kleineren Bildern werden mit aufgefuellt (Skyline)
    box.sort(key=lambda b: (-b[1]['S'].shape[0], b[0])); sky = np.zeros(width//2, int); meta = {}; pl = []
    for nm, Fr, ax, ay in box:
        h, w = Fr['S'].shape; w2 = (w+5)//2; c = np.lib.stride_tricks.sliding_window_view(sky, w2).max(1); x = int(c.argmin()); y = int(c[x]); sky[x:x+w2] = y+(h+5)//2*2; meta[nm] = [int(q) for q in (x*2, y, w, h, ax, ay)]; pl.append((Fr, x*2, y))
    H = int(sky.max()+1)//2*2; A = {}
    for k, bg in (('rgb', 0), ('S', 0), ('T', .8), ('sh', 0), ('nx', .5), ('ny', .5)):
        a = np.full((H, width)+((3,) if k == 'rgb' else ()), bg, f32)
        for Fr, x, y in pl: q = Fr[k]; q = np.where(Fr['S'] > .01, q, bg) if k != 'rgb' else q; a[y:y+q.shape[0], x:x+q.shape[1]] = q
        A[k] = a
    return A, meta, H
def fill(rgb, S):  # Farbe ueber den Rand ziehen, damit nichts Dunkles einblutet
    m = (S > .75).astype(f32)[..., None]; o = rgb*m; w = m.copy()
    for r in (2, 5): b, bw = cv2.GaussianBlur(o, (0, 0), r), cv2.GaussianBlur(w, (0, 0), r)[..., None]; o = np.where(w > .5, o, b/np.maximum(bw, 1e-4)); w = np.maximum(w, (bw > .02))
    return o
if __name__ == '__main__':
    out, t0 = sys.argv[1], time.time(); os.makedirs('/tmp/fig', exist_ok=True); sel = [n for n in sys.argv[2].split(',') if n in FIG] if len(sys.argv) > 2 else list(FIG)
    with Pool(4) as p:
        for n, fr, por in p.imap_unordered(one, sorted(sel, key=lambda n: -FIG[n][3])):
            pickle.dump(fr, open(f'/tmp/fig/{n}.pkl', 'wb')); im = np.zeros((360, por.shape[1], 4), f32); im[-por.shape[0]:] = por[-360:]; pn = {'ratte0': 'ratte'}.get(n, n)
            if n not in ('ratte1', 'ratte2', 'wolfG'): cv2.imwrite(f'{out}/p_{pn}.webp', (np.clip(por, 0, 1)*255+.5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86])
            print(n, round(time.time()-t0), 's', flush=True)
    it = [(k, v) for n in FIG for k, v in pickle.load(open(f'/tmp/fig/{n}.pkl', 'rb')).items()]; A, meta, H = pack(it, 4096); print('Atlas', 4096, H, len(meta), 'Bilder')
    sv = lambda n, a, q: cv2.imwrite(f'{out}/fig_{n}.webp', (np.clip(a, 0, 1)*255+.5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]); half = lambda a: cv2.resize(a, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)
    sv('c', half(fill(A['rgb'], A['S']))[..., ::-1], 88); sv('s', A['S'], 70); sv('t', A['T'], 62); sv('l', A['sh'], 60); sv('x', half(A['nx']), 72); sv('y', half(A['ny']), 72)
    j = json.load(open(f'{out}/atlas.json')); j['fig'] = {'w': 4096, 'h': H, 'f': meta}; json.dump(j, open(f'{out}/atlas.json', 'w'), separators=(',', ':')); print({k: round(os.path.getsize(f'{out}/fig_{k}.webp')/1e6, 2) for k in 'cstlxy'}, round(time.time()-t0), 's')
