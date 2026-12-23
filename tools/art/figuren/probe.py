import sys, time; from zeichner import *; import figuren as F
KL = V(.05, -.62, .78); KL /= np.linalg.norm(KL)
def shots(m, poses, yaw, W, H, ax, ay, scale=1.): m.finish(); return [frame(*m.pose(p), m.done, yaw, W, H, ax, ay, scale=scale, key=KL if abs(yaw) < 90 else KEY) for p in poses]

BL = {'ratte': (212, 230, 220, 120, 180), 'wolf': (-20, 280, 220, 130, 170), 'egel': (-42, 220, 200, 110, 160), 'priesterin': (-34, 260, 340, 90, 300), 'knecht': (-34, 260, 300, 110, 250), 'kroete': (-28, 260, 230, 120, 180), 'irrlicht': (-45, 230, 280, 110, 250), 'scheuche': (207, 280, 280, 150, 240), 'moorkroete': (208, 280, 230, 150, 180), 'riese': (208, 400, 430, 220, 370), 'irrlichtG': (225, 250, 300, 130, 270), 'gloeckner': (216, 420, 440, 220, 380)}
if __name__ == '__main__':
    out, n, *mode = sys.argv[1:]; a = BL[n]; m = (F.ratte(int(mode[1]) if len(mode) > 1 else 0) if n == 'ratte' else getattr(F, n)()).finish(); r, an, tr, tod = getattr(F, (dict(moorkroete='kroete', irrlichtG='irrlicht').get(n, n))+'_b')(); print(len(m.done['f']))
    if mode and mode[0] == '1': sheet(shots(m, [r(0)], a[0], *a[1:]), out, 1, 4)
    else:
        P = [r(i/4) for i in range(4)]+[an(i/8) for i in range(1, 8)]+[tr(0), tr(.6)]+[tod(i/4) for i in range(5)]; fs = shots(m, P, a[0], *a[1:]); im = [look(F_, None if i % 2 else (-.75, .5)) for i, F_ in enumerate(fs)]; im += [im[0]*0]*(18-len(im)); o = np.vstack([np.hstack(im[i:i+6]) for i in range(0, 18, 6)]); cv2.imwrite(out, (o[..., ::-1]*255).astype(np.uint8))
