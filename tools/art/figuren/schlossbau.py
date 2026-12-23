"""Packt alles fuers Scherbenschloss in eigene Atlanten: python schlossbau.py ../../../assets [nur,diese|umg|auftritt]
Ergebnis: sfig_{c,s,t,l,x,y} (Gegner, Koenigin, Spiegel), sumg_* (Kulissen), boden_schloss_*, p_*.webp und atlas.json (sfig, sumg)."""
import sys, json, os, pickle, time; from multiprocessing import Pool; from zeichner import *; import schloss as F, schlossraum as U, bauen as B
# Name: Drehung, Groesse
FIG = {'apfel': (212, 1.05), 'kerze': (212, 1.02), 'ritter': (212, 1.02), 'koenigin': (212, 1.25), 'spiegel': (239, 1.15)}
def bild(m, P, d, yaw, sc):
    v, nn = m.pose(P); q = v@rotm(0, 0, yaw).T*sc; x = q[:, 0]*PPU; y = -(q[:, 1]*SE+q[:, 2]*CE)*PPU; ax, ay = int(-x.min())+9, int(-y.min())+9; W, H = int(x.max())+ax+10, int(y.max())+ay+10; return frame(v, nn, d, yaw, W+W % 2, H+H % 2, ax, ay, scale=sc, key=KEY), ax, ay
def one(n):
    if n == 'umg': return n, None, None
    yaw, sc = FIG[n]
    if n == 'spiegel':
        o = {}
        for k in range(8): m = F.spiegel(k).finish(); o[f'spiegel_{k}'] = bild(m, {}, m.done, yaw, sc)
        return n, o, None
    m = getattr(F, n)().finish(); G = dict(zip('ratd', getattr(F, n+'_b')())); o = {f'{n}_{c}{i}': bild(m, G[c](t), m.done, yaw, sc) for c, ts in B.CLIPS.items() for i, t in enumerate(ts)}
    v, nn = m.pose(G['r'](0)); q = v@rotm(0, 0, yaw).T; x, y = q[:, 0]*PPU, -(q[:, 1]*SE+q[:, 2]*CE)*PPU; s = 344/max(np.ptp(x), np.ptp(y)); x, y = x*s, y*s; Fr = frame(v, nn, m.done, yaw, int(np.ptp(x))+16, int(np.ptp(y))+16, -x.min()+8, -y.min()+8, SS=2, scale=s, key=KEY, inkw=2., sp=7.)
    im = look(Fr, (-.5, .55), (.95, .82, .62), 0); ol, a = np.clip(Fr['S']*2, 0, 1), np.clip(Fr['S']*2-1, 0, 1); rim = np.clip(ol-cv2.erode(ol, np.ones((3, 3))), 0, 1)[..., None]; im = im*(1-rim)+np.array([.86, .83, .78])*rim; return n, o, np.dstack([(im/np.maximum(ol, .05)[..., None])[..., ::-1], ol])
def ding(n):
    r = U.DINGE[n](); m, P = r if isinstance(r, tuple) else (r, {}); m.finish(); v, nn = m.pose(P); x, y = v[:, 0]*PPU, -(v[:, 1]*SE+v[:, 2]*CE)*PPU; ax, ay = int(-x.min())+9, int(-y.min())+9; W, H = int(x.max())+ax+10, int(y.max())+ay+10; return n, (frame(v, nn, m.done, 0, W+W % 2, H+H % 2, ax, ay, SS=3, sp=5.2), ax, ay)
def auftritt(out):
    """Grosses Bild der Koenigin fuer ihren Auftritt, einmal im Licht, einmal als Stich. Die Stile der Scherben rechnet auftritt.ts daraus."""
    m = F.koenigin().finish(); G = dict(zip('ratd', F.koenigin_b())); v, nn = m.pose(G['r'](0)); q = v@rotm(0, 0, 205).T; s, W, H = 6.2, 1500, 1080; x, y = q[:, 0]*PPU*s, -(q[:, 1]*SE+q[:, 2]*CE)*PPU*s; top = y.min(); cx = np.median(x[y < top+.30*np.ptp(y)])
    Fr = frame(v, nn, m.done, 205, W, H, W/2-cx, 40-top, SS=2, scale=s, key=KEY, inkw=2.6, sp=9.); al = np.clip(Fr['S']*2-1, 0, 1)[..., None]
    for n, i in (('farbe', look(Fr, (-.6, .5), (.95, .8, .9))), ('stich', look(Fr))): cv2.imwrite(f'{out}/p_auftritt_{n}.webp', (np.dstack([np.clip(i, 0, 1)[..., ::-1], al])*255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84])
def bau(pre='s', ort='schloss', platte=None):
    """pre: Anfangsbuchstabe der Atlanten, ort: Name des Bodens. stadtbau.py nutzt denselben Ablauf."""
    out, t0 = sys.argv[1], time.time(); os.makedirs('/tmp/fig', exist_ok=True); nur = sys.argv[2].split(',') if len(sys.argv) > 2 else [*FIG, 'umg', *(['auftritt'] if pre == 's' else [])]; half = lambda a: cv2.resize(a, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); sv = lambda n, a, q: cv2.imwrite(f'{out}/{n}.webp', (np.clip(a, 0, 1)*255+.5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
    if 'auftritt' in nur: auftritt(out)
    def weg(pre, it, width, q, hl):
        A, meta, H = B.pack(it, width); sv(pre+'_c', half(B.fill(A['rgb'], A['S']))[..., ::-1], q[0]); sv(pre+'_s', A['S'], q[1]); sv(pre+'_t', A['T'], q[2]); sv(pre+'_l', half(A['sh']) if hl else A['sh'], 60); sv(pre+'_x', half(A['nx']), q[3]); sv(pre+'_y', half(A['ny']), q[3]); j = json.load(open(f'{out}/atlas.json')); j[pre] = {'w': width, 'h': H, 'f': meta}; json.dump(j, open(f'{out}/atlas.json', 'w'), separators=(',', ':')); print(pre, width, H, len(meta), round(time.time()-t0), 's')
    with Pool(4) as p:
        if set(nur) & set(FIG):
            for n, o, por in p.imap_unordered(one, [n for n in FIG if n in nur]):
                pickle.dump(o, open(f'/tmp/fig/{pre}_{n}.pkl', 'wb')); print(n, round(time.time()-t0), flush=True)
                if por is not None: cv2.imwrite(f'{out}/p_{n}.webp', (np.clip(por, 0, 1)*255+.5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86])
            weg(pre+'fig', [kv for n in FIG for kv in pickle.load(open(f'/tmp/fig/{pre}_{n}.pkl', 'rb')).items()], 1024 if pre == 'h' else 4096, (88, 70, 62, 72), False)
        if 'umg' in nur:
            weg(pre+'umg', p.map(ding, list(U.DINGE), chunksize=1), 2048, (84, 62, 58, 64), True)
        if 'umg' in nur and ort:
            m = (platte or U.boden_schloss)(4).finish(); v, nn = m.pose({}); F_ = frame(v, nn, m.done, 0, 1920, 1080, 960, 540+1.3*CE*PPU, SS=2, sp=6.4, inkw=1.)
            sv(f'boden_{ort}_c', half(F_['rgb'])[..., ::-1], 78); sv(f'boden_{ort}_t', F_['T'], 42); sv(f'boden_{ort}_l', half(F_['sh']), 60); sv(f'boden_{ort}_x', half(F_['nx']), 55); sv(f'boden_{ort}_y', half(F_['ny']), 55); cv2.imwrite('/tmp/bd.png', (look(F_, (-.5, .5), (.6, .7, 1))[..., ::-1]*255).astype(np.uint8))
    print({f: round(os.path.getsize(f'{out}/{f}')/1e3) for f in sorted(os.listdir(out)) if f.startswith((pre+'umg', pre+'fig', f'boden_{ort}'))}, round(time.time()-t0), 's')
if __name__ == '__main__': bau()
