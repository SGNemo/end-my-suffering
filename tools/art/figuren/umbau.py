"""Packt die Kulissen und Boeden: python umbau.py ../../../assets [ohne]  -> umg_{c,s,t,l,x,y}, boden_{wald,moor}_{c,t,l,x,y}, atlas.json (umg). 'ohne' laesst die Boeden stehen."""
import sys, json, os; from multiprocessing import Pool; import umgebung as U; from zeichner import *; from bauen import pack, fill; import bodenbau
G = {'baum0': 1, 'baum1': 1, 'baum2': 1, 'baum3': 1, 'karren': 1.12}
def go(n):
    r = U.SACHEN[n](); m, P = r if isinstance(r, tuple) else (r, {}); m.finish(); v, nn = m.pose(P); s = G.get(n, 1); x, y = v[:, 0]*PPU*s, -(v[:, 1]*SE+v[:, 2]*CE)*PPU*s; ax, ay = int(-x.min())+9, int(-y.min())+9; W, H = int(x.max())+ax+10, int(y.max())+ay+10
    return n, (frame(v, nn, m.done, 0, W+W % 2, H+H % 2, ax, ay, SS=3, sp=5.2, scale=s), ax, ay)
if __name__ == '__main__':
    out = sys.argv[1]; half = lambda a: cv2.resize(a, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); sv = lambda n, a, q: cv2.imwrite(f'{out}/{n}.webp', (np.clip(a, 0, 1)*255+.5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
    with Pool(4) as p: it = p.map(go, list(U.SACHEN), chunksize=1); bo = [] if 'ohne' in sys.argv else p.map(bodenbau.go, [('wald', 5, False), ('moor', 9, True)], chunksize=1)
    A, meta, H = pack(it, 2048); print('Kulissen', H)
    sv('umg_c', half(fill(A['rgb'], A['S']))[..., ::-1], 82); sv('umg_s', A['S'], 62); sv('umg_t', A['T'], 55); sv('umg_l', half(A['sh']), 60); sv('umg_x', half(A['nx']), 62); sv('umg_y', half(A['ny']), 62)
    for n, F in bo: sv(f'boden_{n}_c', half(F['rgb'])[..., ::-1], 72); sv(f'boden_{n}_t', F['T'], 42); sv(f'boden_{n}_l', half(F['sh']), 60); sv(f'boden_{n}_x', half(F['nx']), 55); sv(f'boden_{n}_y', half(F['ny']), 55)
    j = json.load(open(f'{out}/atlas.json')); j['umg'] = {'w': 2048, 'h': H, 'f': meta}; json.dump(j, open(f'{out}/atlas.json', 'w'), separators=(',', ':'))
    print({f: round(os.path.getsize(f'{out}/{f}')/1e3) for f in sorted(os.listdir(out)) if f.startswith(('umg', 'boden'))})
