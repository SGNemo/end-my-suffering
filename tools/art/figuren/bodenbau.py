"""Bodenbilder: python bodenbau.py ../../../assets  -> boden_<ort>_{c,t,l,x,y}.webp"""
import sys, time; from multiprocessing import Pool; import umgebung as U; from zeichner import *
def go(a):
    n, seed, moor = a; m = U.boden(seed, moor).finish(); v, nn = m.pose({}); return n, frame(v, nn, m.done, 0, 1920, 1080, 960, 540+1.3*CE*PPU, SS=2, sp=6.4, inkw=1.)
if __name__ == '__main__':
    t = time.time()
    with Pool(2) as p:
        for n, F in p.imap(go, [('wald', 5, False), ('moor', 9, True)]): np.save(f'/tmp/fig/boden_{n}.npy', F, allow_pickle=True); cv2.imwrite(f'/tmp/b_{n}.png', (np.vstack([look(F), look(F, (-.5, .5))])[..., ::-1]*255).astype(np.uint8)); print(n, round(time.time()-t))
