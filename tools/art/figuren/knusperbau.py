"""Packt den Ofen der Knusperhexe: python knusperbau.py ../../../assets
Ergebnis: hfig_* und atlas.json (hfig). ofen_0 bis ofen_3 zunehmend gesprungen, ofen_a1/a2 Tuer geht auf, ofen_4 geborsten. Die Hexe selbst zeichnet das Spiel live (bossblatt.ts)."""
import knusper as K, schlossbau as S
from kit import rotm
S.FIG = {'ofen': (248, 1.15)}
def one(n):
    yaw, sc = S.FIG[n]; o = {}
    for k, a in K.BILDER.items(): m, P = K.ofen(*a); m.finish(); o[f'ofen_{k}'] = S.bild(m, P, m.done, yaw, sc)
    m, P = K.ofen(1); m.finish(); v, nn = m.pose(P); q = v@rotm(0, 0, yaw).T; x, y = q[:, 0]*S.PPU, -(q[:, 1]*S.SE+q[:, 2]*S.CE)*S.PPU; s = 344/max(S.np.ptp(x), S.np.ptp(y)); x, y = x*s, y*s
    F = S.frame(v, nn, m.done, yaw, int(S.np.ptp(x))+16, int(S.np.ptp(y))+16, -x.min()+8, -y.min()+8, SS=2, scale=s, key=S.KEY, inkw=2., sp=7.); im = S.look(F, (-.5, .55), (.95, .62, .7), 0); ol = S.np.clip(F['S']*2, 0, 1); return n, o, S.np.dstack([(im/S.np.maximum(ol, .05)[..., None])[..., ::-1], ol])
S.one = one
if __name__ == '__main__': S.bau('h', 'knusper')
