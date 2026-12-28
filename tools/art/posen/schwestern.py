"""Trennt die Blätter der Schwestern in zwei Figuren, damit sich im Kampf jede für sich bewegt: python3 schwestern.py <ordner mit schwestern_*.jpg> <ziel>, danach boss.py schnee|rosenrot <ziel> und tiefe.py.
Je Pose die Kante zwischen beiden als Linienzug in Bildpunkten des Blatts. Was hinter der anderen lag, bekommt nur den Ton des Kleids und seine Kante (`voll`), sonst wird nichts gemalt."""
import cv2, sys, numpy as np
Q, Z = sys.argv[1:3]
def flaeche(s, P): m = np.zeros((s[0] * 2, s[1] * 2), 'u1'); cv2.fillPoly(m, [np.int32(np.float32(P) * 2)], 255, cv2.LINE_AA); return cv2.resize(m, (s[1], s[0]), interpolation=cv2.INTER_AREA).astype('f') / 255
HELL, HELL2, DUNKEL, DUNKEL2 = (221, 216, 214), (176, 164, 160), (34, 28, 26), (48, 42, 38)
# blatt, Bereich (x0, x1), weiss: alles, was der weißen gehört, dazu was bei jeder verdeckt war
P = {
 'k1': ('kampf', (60, 1230), [(0, 0), (728, 0), (728, 700), (730, 760), (735, 790), (732, 812), (730, 870), (716, 930), (703, 1010), (702, 1060), (704, 1083), (748, 1190), (736, 1205), (720, 1212), (728, 1240), (746, 1290), (747, 1530), (0, 1530)], [], [],
        [([(701, 1080), (750, 1190), (722, 1211), (684, 1200)], DUNKEL, [[(703, 1080), (684, 1199), (722, 1209)]])]),
 'a1': ('angriff', (50, 1200), [(0, 0), (706, 0), (706, 330), (704, 380), (700, 460), (700, 640), (706, 900), (704, 1000), (690, 1100), (666, 1272), (688, 1285), (719, 1281), (722, 1310), (705, 1340), (705, 1530), (0, 1530)], [],
        [([(703, 995), (690, 1100), (665, 1272), (665, 1300), (722, 1294)], HELL2, [[(702, 990), (712, 1140), (722, 1292), (690, 1298)]])], []),
 'a2': ('angriff', (1140, 2670), [(0, 600), (1985, 600), (1990, 640), (2040, 640), (2062, 662), (2077, 676), (2084, 664), (2099, 697), (2101, 677), (2113, 684), (2121, 699), (2134, 688), (2152, 712), (2132, 727), (2145, 742), (2200, 795), (2192, 830), (2155, 870), (2147, 930), (2158, 1000), (2165, 1070), (2230, 1130), (2310, 1190), (2310, 1530), (0, 1530)], [(2026, 699), (2045, 704), (2050, 719), (2062, 723), (2065, 731), (2081, 747), (2078, 756), (2030, 752)], [],
        [([(2033, 703), (2060, 665), (2100, 640), (2128, 686), (2086, 747), (2040, 746)], DUNKEL2, [[(2034, 730), (2036, 704), (2084, 652)], [(2040, 744), (2086, 745), (2127, 688)]])]),
 'r1': ('reaktion', (40, 1360), [(0, 0), (780, 0), (783, 230), (786, 300), (779, 345), (795, 376), (825, 428), (843, 480), (866, 515), (885, 565), (886, 650), (905, 662), (905, 710), (882, 765), (850, 850), (830, 850), (790, 805), (805, 750), (800, 660), (822, 640), (828, 592), (815, 555), (795, 518), (768, 495), (730, 567), (722, 608), (735, 613), (757, 665), (746, 690), (741, 785), (735, 850), (719, 915), (706, 976), (708, 1040), (722, 1074), (771, 1163), (764, 1190), (730, 1200), (722, 1215), (726, 1290), (728, 1530), (0, 1530)], [],
        [([(797, 520), (826, 494), (850, 492), (884, 562), (882, 588), (829, 592)], HELL, [[(793, 513), (816, 555), (829, 594)], [(842, 478), (866, 515), (884, 567), (884, 600)]])],
        [([(792, 378), (826, 428), (906, 640), (906, 715), (850, 852), (770, 852), (762, 780), (790, 660), (812, 600), (724, 608), (722, 567), (764, 470)], DUNKEL2, [[(788, 380), (762, 470), (723, 567), (723, 607), (795, 600)], [(812, 600), (776, 706), (760, 800)]]), ([(724, 1066), (775, 1163), (766, 1226), (703, 1200)], DUNKEL, [[(724, 1068), (704, 1198), (764, 1226)]])]),
 'r2': ('reaktion', (1390, 2660), [(0, 0), (2060, 0), (2050, 460), (2037, 500), (2036, 540), (2040, 585), (2052, 612), (2056, 650), (2050, 800), (2058, 900), (2035, 960), (2030, 1040), (2027, 1060), (2022, 1075), (2018, 1100), (2016, 1130), (2024, 1155), (2033, 1170), (2032, 1235), (2030, 1300), (2095, 1312), (2098, 1400), (2130, 1425), (2145, 1470), (2145, 1530), (0, 1530)], [], [], []),
 'k2': ('kampf', (1200, 2660), [(2720, 0), (2150, 0), (2150, 480), (2100, 540), (2078, 580), (2085, 610), (2130, 648), (2150, 668), (2190, 684), (2198, 700), (2212, 706), (2222, 722), (2230, 745), (2225, 765), (2165, 776), (2150, 767), (2145, 742), (2085, 740), (2060, 800), (2085, 888), (2101, 940), (2119, 980), (2146, 1005), (2157, 1025), (2212, 1060), (2241, 1084), (2261, 1105), (2259, 1130), (2242, 1165), (2241, 1185), (2234, 1196), (2242, 1204), (2272, 1250), (2288, 1290), (2323, 1362), (2323, 1530), (2720, 1530)], None, [], []),
 # Blatt „moment“: m1 tanzen beide Hand in Hand, m2 Rücken an Rücken, von der Ranke gebunden. Beide berühren sich nur an einer senkrechten Kante.
 'm1': ('moment', (0, 1500), [(0, 0), (834, 0), (834, 1530), (0, 1530)], [], [], []),
 'm2': ('moment', (1500, 2700), [(0, 0), (2084, 0), (2084, 400), (2086, 470), (2087, 640), (2088, 770), (2089, 900), (2083, 950), (2071, 1040), (2064, 1100), (2053, 1200), (2048, 1248), (2070, 1262), (2104, 1266), (2104, 1300), (2090, 1310), (2090, 1530), (0, 1530)], [], [], []),
 # Blatt „ablauf“ (eigene Dateien <wer>_ablauf.jpg): l1 schreiten beide Seite an Seite, l2 reißt die Ranke ihre Hände nach dem Hieb hoch
 'l1': ('ablauf', (60, 1260), [(0, 0), (715, 0), (716, 600), (718, 740), (722, 795), (720, 900), (714, 1000), (707, 1036), (698, 1075), (681, 1120), (679, 1141), (700, 1155), (712, 1165), (716, 1175), (720, 1530), (0, 1530)], [],
        [([(704, 1030), (722, 1085), (724, 1150), (712, 1167), (676, 1141), (678, 1118)], HELL2, [[(708, 1030), (722, 1085), (725, 1150), (712, 1167)]])], []),
 'l2': ('ablauf', (1340, 2688), [(2720, 0), (2052, 0), (2052, 255), (2060, 265), (2052, 278), (2046, 300), (2046, 700), (2048, 860), (2060, 895), (2075, 935), (2092, 973), (2118, 995), (2128, 1014), (2185, 1045), (2215, 1070), (2231, 1095), (2231, 1110), (2212, 1145), (2212, 1165), (2204, 1180), (2212, 1197), (2225, 1230), (2245, 1250), (2288, 1340), (2290, 1530), (2720, 1530)], [],
        [([(2056, 876), (2028, 940), (1996, 1040), (1980, 1130), (2002, 1162), (2050, 1188), (2104, 1190), (2160, 1206), (2216, 1199), (2204, 1180), (2214, 1145), (2235, 1098), (2187, 1042), (2130, 1008), (2094, 968)], HELL, [[(2056, 876), (2042, 906), (2028, 940), (2010, 990), (1996, 1040), (1984, 1096), (1980, 1130), (2002, 1162), (2024, 1178), (2050, 1188), (2078, 1187), (2104, 1190), (2132, 1201), (2160, 1206), (2190, 1204), (2216, 1199)]]),
         ([(2056, 890), (2036, 960), (2012, 1060), (2010, 1165), (1984, 1132), (2000, 1040), (2030, 945)], HELL2, []), ([(2078, 945), (2060, 1060), (2064, 1186), (2110, 1188), (2094, 1080)], HELL2, []), ([(2150, 1024), (2150, 1110), (2172, 1202), (2212, 1196), (2200, 1180), (2212, 1145), (2234, 1100), (2187, 1044)], HELL2, [])], []),
 # Blatt „ruhe“: t1 lehnen beide mit geschlossenen Augen Schulter an Schulter, ihr Schwert liegt vor dem schwarzen Rock, t2 drohen beide
 't1': ('ruhe', (330, 1090), [(0, 0), (728, 0), (728, 440), (727, 800), (724, 860), (716, 910), (720, 980), (780, 1022), (838, 1084), (775, 1056), (728, 1022), (736, 1100), (742, 1200), (738, 1244), (722, 1250), (722, 1530), (0, 1530)], [],
        [], [([(730, 984), (785, 1020), (846, 1088), (775, 1064), (732, 1034)], DUNKEL2, [])]),
 't2': ('ruhe', (1140, 2570), [(0, 0), (2055, 0), (2055, 470), (2060, 530), (2048, 556), (2030, 600), (2022, 650), (2022, 760), (2018, 790), (2016, 860), (2034, 872), (2040, 950), (2034, 1040), (2021, 1062), (2019, 1090), (1984, 1140), (1944, 1200), (1994, 1226), (1990, 1244), (1960, 1252), (1940, 1330), (1920, 1400), (1920, 1530), (0, 1530)], [],
        [([(2034, 920), (2048, 965), (2064, 1020), (2078, 1080), (2088, 1140), (2094, 1190), (2096, 1226), (2070, 1236), (2040, 1240), (2010, 1246), (1980, 1250), (1938, 1200), (1984, 1130), (2016, 1060)], HELL2, [[(2036, 920), (2048, 965), (2064, 1020), (2078, 1080), (2088, 1140), (2094, 1190), (2096, 1226), (2070, 1236), (2040, 1240), (2010, 1246)]])], []),
}
def haut(b): return (b[..., 2] - b[..., 0] > 22) & (b.max(2) > 125)
def genau(b, w, grund, licht):
    """Der Linienzug ist nur ungefähr: In einem Streifen darum entscheidet die Zeichnung selbst, wo die Weiße aufhört. Ihre Tuschekante gehört zu ihr."""
    h = w > .5; k9 = cv2.getStructuringElement(2, (25, 25)); innen, aussen = cv2.erode(h.astype('u1'), k9), cv2.erode((~h).astype('u1'), k9); M = np.zeros(h.shape, 'i4'); M[innen > 0] = 1; M[aussen > 0] = 2
    g = cv2.watershed(cv2.GaussianBlur(b, (0, 0), 1).clip(0, 255).astype('u1'), M); g = np.where(g < 1, 2, g) == 1; dunkel = b.max(2) < 95
    for x0, y0, x1, y1 in licht:  # Hand und Ranke vor dem schwarzen Kleid: nur, was hell oder braun ist
        q = b[y0:y1, x0:x1]; h = ((q.max(2) > 100) | (q[..., 2] - q[..., 0] > 14)).astype('u1'); g[y0:y1, x0:x1] &= cv2.morphologyEx(cv2.morphologyEx(h, cv2.MORPH_OPEN, np.ones((3, 3), 'u1')), cv2.MORPH_CLOSE, np.ones((7, 7), 'u1')) > 0
    kern = g & (np.abs(b - grund).max(2) > 16) & ~dunkel; kern = cv2.morphologyEx(kern.astype('u1'), cv2.MORPH_OPEN, np.ones((5, 5), 'u1')) if not licht else kern.astype('u1'); g &= ~dunkel | (cv2.dilate(kern, cv2.getStructuringElement(2, (15, 15))) > 0) | (cv2.erode(w, np.ones((41, 41))) > .5)
    return cv2.GaussianBlur((g | (cv2.dilate(kern, cv2.getStructuringElement(2, (13, 13))) > 0) & dunkel).astype('f'), (0, 0), .7), cv2.GaussianBlur((~cv2.dilate(g.astype('u1'), np.ones((5, 5))).astype(bool)).astype('f'), (0, 0), .7)
teile = {'schnee': [], 'rosenrot': []}
for n, (blatt, (x0, x1), weiss, aus, vw, vs) in P.items():
    if (b := cv2.imread(f'{Q}/schwestern_{blatt}.jpg')) is None: continue
    b = b.astype('f'); grund = np.median(b[:20].reshape(-1, 3), 0); w = flaeche(b.shape, weiss)
    if n == 'r1': i = flaeche(b.shape, [(205, 1075), (262, 1140), (300, 1150), (352, 1165), (345, 1215), (322, 1222), (262, 1180), (245, 1150), (215, 1110)])[..., None] * (np.abs(b - grund).max(2, keepdims=True) < 20); b = b * (1 - i) + np.float32([158, 146, 143]) * i  # Innenseite des Rocks ist so grau wie der Grund
    if n == 't2': i = flaeche(b.shape, [(2050, 1258), (2078, 1266), (2126, 1272), (2126, 1290), (2154, 1350), (2154, 1396), (2052, 1396), (2060, 1330)])[..., None]; b = b * (1 - i) + grund * i  # ihr zweiter Stiefel steckt hinter dem schwarzen Rock und gehörte sonst der Falschen
    if n == 'k2': w = np.maximum(w, flaeche(b.shape, [(1895, 1258), (1990, 1258), (1990, 1360), (1895, 1360)]))  # der andere Stiefel der weißen
    elif aus: w = w * (1 - flaeche(b.shape, aus))
    if n == 'a2': w = w * (1 - flaeche(b.shape, [(1100, 800), (1200, 800), (1200, 1012), (1100, 1012)]))  # Sichel aus der Nachbarpose
    mw, ms = genau(b, w, grund, [(785, 640, 915, 860)] if n == 'r1' else [])
    if blatt == 'ruhe':  # Neben der Naht steht sonst ein Streifen der anderen: dunkel an der Weißen, hell an der Schwarzen
        nah = cv2.dilate(cv2.morphologyEx((w > .5).astype('u1'), cv2.MORPH_GRADIENT, np.ones((3, 3), 'u1')), np.ones((33, 33), 'u1')) > 0; hell = (b.max(2) > 105) & (b[..., 2] - b[..., 0] < 12) & (np.arange(b.shape[0])[:, None] < 1225); fleisch = cv2.dilate((mw * (b.max(2) > 105)).astype('f'), cv2.getStructuringElement(2, (7, 7)))
        mw = np.where(nah & (b.max(2) < 95), mw * fleisch, mw); ms = np.where(nah, ms * (1 - cv2.dilate(hell.astype('f'), np.ones((3, 3)))), ms); mw, ms = (cv2.GaussianBlur(z.astype('f'), (0, 0), .7) for z in (mw, ms))
    for wer, m, v in ('schnee', mw, vw), ('rosenrot', ms, vs):
        if n == 'k2' and wer == 'schnee': continue
        o = b * m[..., None] + grund * (1 - m[..., None])
        for q in v:
            f = flaeche(b.shape, q[0]); l = np.zeros(b.shape[:2], 'u1'); cv2.polylines(l, [np.int32(np.float32(L) * 8) for L in q[2]], False, 255, 6, cv2.LINE_AA, 3); l = l.astype('f') / 255
            if wer == 'schnee' and n == 'r1': loch = f
            else: eigen = m * (np.abs(b - grund).max(2) > 14); eigen = cv2.erode(eigen.astype('f'), np.ones((9, 9))); eigen = cv2.dilate(eigen, np.ones((3, 3))); loch = f * (1 - eigen); l = l * (1 - eigen)
            if wer == 'rosenrot': loch = np.maximum(loch, cv2.dilate(((cv2.dilate(f, np.ones((21, 21))) > .5) & (np.abs(o - grund).max(2) > 14) & (o.max(2) > 66)).astype('f'), np.ones((5, 5))) * (cv2.dilate(f, np.ones((21, 21))) > .5) * (np.abs(o - grund).max(2) > 14)); l = np.minimum(l, 1 - cv2.erode(m, np.ones((5, 5))) * (o.max(2) < 60))
            ring = np.maximum(cv2.dilate(loch, np.ones((3, 3))) - loch, 0) * (np.abs(o - grund).max(2) < 14); basis = o * (1 - ring[..., None]) + np.float32(q[1]) * ring[..., None]  # zum Freien hin den Grundton des Stoffs statt Grau
            y, x = np.where(loch > .02); S = np.s_[max(0, y.min() - 12):y.max() + 13, max(0, x.min() - 12):x.max() + 13]; k = o.copy(); k[S] = cv2.inpaint(basis[S].clip(0, 255).astype('u1'), (loch[S] > .02).astype('u1'), 4, cv2.INPAINT_TELEA); a = .5 if wer == 'rosenrot' else 0; k = a * k + (1 - a) * np.float32(q[1])
            loch = cv2.GaussianBlur(loch, (0, 0), .7)[..., None]; o = o * (1 - loch) + k * loch; o = o * (1 - l[..., None]) + np.float32([20, 17, 17]) * l[..., None]
        if wer == 'rosenrot' and n in ('r1', 'a2'):  # ihre Hand liegt ganz oben
            K = np.s_[490:585, 780:874] if n == 'r1' else np.s_[624:688, 2080:2150]; h = cv2.morphologyEx(haut(b[K]).astype('u1'), cv2.MORPH_OPEN, np.ones((5, 5), 'u1')); h = cv2.GaussianBlur(cv2.dilate(cv2.morphologyEx(h, cv2.MORPH_CLOSE, np.ones((9, 9), 'u1')), np.ones((9, 9))).astype('f'), (0, 0), .8)[..., None]; o[K] = o[K] * (1 - h) + b[K] * h
        o = o[:, x0:x1]; voll_ = (np.abs(o - grund).max(2) > 22).astype('u1'); z, L, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(voll_, np.ones((3, 3)))); gross = st[:, 4] > 3500; gross[0] = False; g = cv2.dilate(gross[L].astype('u1'), np.ones((3, 3)))[..., None] > 0
        teile[wer].append((n, np.where(g, o, grund), grund))
for wer, blatt, L in [(w, b, l) for w, T in teile.items() for b in ('kampf', 'ablauf', 'ruhe') if (l := [t for t in T if (P[t[0]][0] if P[t[0]][0] in ('ablauf', 'ruhe') else 'kampf') == b])]:
    grund = L[0][2]; aus = [np.full((L[0][1].shape[0], 120, 3), grund, 'f')]
    for n, o, _ in L:
        y, x = np.where(cv2.morphologyEx((np.abs(o - grund).max(2) > 25).astype('u1'), cv2.MORPH_OPEN, np.ones((3, 3), 'u1'))); aus += [o[:, max(0, x.min() - 8):x.max() + 9], np.full((L[0][1].shape[0], 160, 3), grund, 'f')]
    b = np.concatenate(aus, 1).clip(0, 255).astype('u1'); cv2.imwrite(f'{Z}/{wer}_{blatt}.jpg', b, [cv2.IMWRITE_JPEG_QUALITY, 98]); print(wer, [n for n, _, _ in L], b.shape)
