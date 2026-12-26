/** Gevatter Tod, der Endboss: drei Bilder des Auftraggebers (Kerzenhöhle, Nahaufnahme mit der Glocke über einer Kerze, ganze Figur), nur zugeschnitten, bewegt und abgedunkelt.
 *  Er ist der ruhigste von allen: Kerzenflammen flackern leicht, sonst nichts. Keine Partikel, kein Nebel, kein Pulsieren; auch das weiße Licht aus seinen Augen zieht nur langsam. Der einzige harte Akzent ist der Schnitt auf die Glocke, unter der eine Kerze ausgeht.
 *  Einzig die Augen sind unsere (auge.ts, Pupille 'punkt'): schwarz mit einem weißen Lichtpunkt, im Streifen ganz gemalt, in den Bildern eingesetzt. */
import { BILD } from './assets.ts'; import { auftrittFrei, mitAuftritt } from './auftritte.ts';
import { Augenbild, RUHIG, augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { sfx } from './audio.ts';
import { H, W, breit, feiner, ladeBild, lage, male, rand, sanft, schein, seite, seiten, zf } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
/** Augen dieser Figur, überall in derselben Farbe. */
export const TOD_AUGEN = augenart({
  iris: { ...irisAus('#26303f', '#51637c'), lauf: ['#010103', '#020308', '#05080f', '#090e18', '#121b2a', '#23324a', '#48607f'], splitter: ['#010103', '#070b13'], strahl: ['#2b3a50', '#b9d0ea'], see: ['#3a5070', '#d6e6f6'], ring: '#5f7da0', himmel: '#1b2740' }, pupille: 'punkt', falten: .55,
  form: { hoch: .92, schraeg: -.34, wimpern: .12, braue: .4 }, haut: { licht: '#7a6670', schatten: '#40374a', tief: '#0e0c16', glut: '#8fa3bd' }, weiss: { oben: '#000002', unten: '#04060a' },
  haar: { dunkel: '#39445a', bahn: '#8394ac', hell: '#c8d6e6', kante: '#ffffff' }, frisur: 'wenig', schimmer: '#56657d', licht: ['#ffffff', '#dce9f8', '#6f8cb0'],
});
type P = [number, number]; type RGB = [number, number, number]; type Flamme = [number, number, number, number];
const TAU = Math.PI * 2, KALT: RGB = [190, 214, 240], NACHT: RGB = [2, 3, 7];
/** Flammen in den Vorlagen: x Mitte, Fuß, Breite, Höhe. Gefunden mit flammen.py (Projektordner bosse/intro-tod/quellen). */
const HOEHLE = '2255,427,4,10 2192,442,8,19 2233,461,5,10 986,561,6,7 1028,568,4,8 137,585,5,14 1756,602,5,6 2066,620,6,19 462,656,29,36 2109,634,6,13 2291,638,7,16 2084,640,5,16 2204,644,8,19 487,643,4,9 523,661,11,24 405,666,13,28 883,649,4,7 190,694,15,39 2433,672,6,10 546,700,11,26 1848,688,5,10 2375,730,14,33 411,711,3,9 199,710,5,6 982,711,4,5 1767,723,4,5 1216,724,4,5 1312,728,4,7 255,755,13,33 1667,731,5,7 1737,730,2,6 1705,736,6,8 1620,748,7,13 1546,753,4,5 1488,770,5,13 1524,774,4,5 1655,782,5,8 1464,796,7,16 1787,786,3,6 1625,791,3,7 1578,796,5,10 2260,816,12,25 1689,804,5,8 1480,806,5,9 1447,806,4,6 1546,811,5,10 1592,813,5,11 787,838,14,32 1560,813,4,5 1432,817,5,8 1314,821,4,7 2511,902,32,85 1515,831,7,13 2080,854,12,36 2199,831,6,8 1260,835,5,9 1053,838,4,10 1166,838,5,10 1493,837,5,8 1206,839,4,9 1677,840,5,9 729,865,14,32 1413,846,6,10 1187,847,5,9 541,878,16,37 1804,866,11,23 953,852,3,6 1144,854,4,5 1015,859,4,7 974,866,5,9 841,868,5,9 2135,891,11,29 807,901,15,38 1908,903,14,39 2005,904,13,33 1712,903,12,28 1776,907,11,30 1853,924,14,34 643,937,16,45 574,930,14,37 773,923,14,22 2257,943,13,33 501,958,17,41 2104,946,15,28 1714,933,5,13 298,1004,30,83 1908,927,5,6 2223,956,14,35 2039,948,10,24 1900,931,4,6 1500,940,5,10 1901,938,5,7 997,944,6,10 1037,957,10,22 1519,945,4,8 141,1012,30,73 1536,946,4,7 1205,953,6,11 572,950,3,5 1176,954,5,9 1227,960,6,12 990,966,7,14 1485,962,5,8 1054,976,7,20 1281,969,6,8 1073,972,2,7 1259,987,7,14 1121,997,11,20 1401,991,6,12 2390,1073,34,90 1294,1007,9,18 1363,1002,6,10 1012,1014,4,7 1422,1012,3,5 1390,1020,5,6 1543,1024,5,8 1095,1037,8,16 1502,1047,9,22 1051,1047,10,21 961,1050,9,20 1052,1057,4,5 1476,1080,10,16 988,1086,11,21 1089,1112,15,34 1441,1090,6,7 919,1108,13,23 399,1166,29,78 1872,1174,28,77 1559,1132,16,27 1664,1150,9,20 2148,1197,25,67 2391,1145,3,4 1961,1212,24,64 802,1215,25,63 228,1217,31,62 1659,1171,8,13 1898,1196,4,5 1785,1271,27,70 1129,1245,15,37 431,1216,4,6 1306,1252,13,27 876,1297,25,68 1618,1264,17,34 1181,1256,4,5 2020,1259,5,8 1859,1261,5,6 629,1314,16,42 1093,1300,13,27 712,1287,2,6 946,1342,22,54 1096,1313,5,6 1760,1319,7,11 900,1319,3,4 1756,1327,2,6 965,1380,12,14';
const NAH = '20.5,698.9,9.0,25.6 44.8,721.9,9.0,19.2 44.8,412.8,9.0,21.8 58.9,436.5,7.7,16.6 745.6,414.7,10.2,23.0 726.4,442.9,7.7,20.5 710.4,448.0,6.4,15.4 601.6,404.5,5.1,11.5 665.6,564.5,6.4,12.8 681.6,555.5,7.7,19.2 746.9,622.1,10.2,29.4 723.2,665.6,7.7,23.0';
const GANZ = '44.8,412.8,9.0,21.8 58.9,436.5,7.7,16.6 745.6,416.0,10.2,23.0 726.4,442.9,7.7,20.5 710.4,449.3,6.4,15.4 601.6,403.2,5.1,11.5 91.5,556.8,7.7,19.2 76.8,568.3,7.0,15.4 119.7,645.1,6.4,17.9 20.5,697.6,10.2,28.2 90.9,702.7,8.3,23.0 44.8,729.6,9.0,25.6 108.8,726.4,7.0,19.2 69.1,741.1,5.8,15.4 124.8,732.8,5.1,12.8 139.5,723.2,6.4,16.6 145.3,819.2,6.4,16.6 681.6,555.5,7.7,19.2 665.6,564.5,6.4,12.8 747.5,620.8,10.2,29.4 723.2,664.3,7.7,21.8 682.9,692.5,7.7,19.2 704.0,713.6,5.8,14.1 667.5,807.7,7.0,15.4 646.4,730.9,5.1,12.8 625.9,736.0,4.5,12.8 658.6,723.2,5.1,15.4 669.4,729.6,4.5,9.0 276.5,331.5,5.1,11.5';
const lies = (s: string): Flamme[] => s.split(' ').map(f => f.split(',').map(Number) as Flamme);
/** Die eine Kerze, mit der alles anfängt. */
const ERSTE: P = [1872, 1135];
/** Die Flamme, die er löscht: x, Fuß, Breite, Höhe. */
const LETZTE: Flamme = [100.5, 691, 20, 52];
/** Lidöffnungen in der Nahaufnahme, im Uhrzeigersinn, dazu Mitte und Größe des Auges. Der Kopf ist geneigt, w ist die Neigung. */
const AUGEN: { s: 1 | -1; x: number; y: number; R: number; w: number; m: P[] }[] = [
  { s: -1, x: 301, y: 434, R: 16, w: .18, m: [[264.5, 428.5], [275, 428.5], [290, 428], [305, 429.5], [318, 431], [325, 434.5], [327.5, 440], [321, 440.5], [312, 444], [300, 446], [288, 446], [280, 443], [273, 436]] },
  { s: 1, x: 406.5, y: 420, R: 16, w: -.30, m: [[372, 434], [380, 422], [390, 416.5], [402, 414], [417, 411], [421, 420], [424.5, 428], [416, 431], [408, 432.5], [395, 434], [382, 433.8]] },
];
/** Dieselben Augen in der ganzen Figur, dort reicht der Lichtpunkt: x, y, Halbmesser, Seite. */
const AUGEN_GANZ = [[354.5, 226, 2.3, -1], [395.5, 220.4, 2.3, 1]] as const;
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };
const weichRund = (g: Ctx, x: number, y: number, a: number, b: number, farbe: string, k: number) => { g.save(); g.translate(x, y); g.scale(a, b); const v = g.createRadialGradient(0, 0, 0, 0, 0, 1); v.addColorStop(0, `rgba(${farbe},${k})`); v.addColorStop(.55, `rgba(${farbe},${k * .8})`); v.addColorStop(1, `rgba(${farbe},0)`); g.fillStyle = v; g.fillRect(-1, -1, 2, 2); g.restore(); };

/** Alle Flammen einer Vorlage flackern leicht: die großen bewegen sich selbst, die kleinen werden nur etwas heller und dunkler. */
function flackern(b: HTMLImageElement, F: Flamme[], gross: number, farbe: RGB): (g: Ctx, L: Lage, t: number, k?: number) => void {
  const T = F.map(([x, y, w, h]) => { if (h < gross) return; const B = Math.ceil(w * 1.7), o = Math.floor(y - h * 1.12), hh = Math.ceil(h * 1.16), [c, q] = blatt(B, hh); const f = feiner.get(b) ?? 1; q.drawImage(b, (x - B / 2) * f, o * f, B * f, hh * f, 0, 0, B, hh); q.globalCompositeOperation = 'destination-in'; q.translate(B / 2, hh * .52); q.scale(B / 2, hh / 2); const v = q.createRadialGradient(0, 0, .1, 0, 0, 1); v.addColorStop(.55, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(-1, -1.1, 2, 2.2); return c; });
  return (g, L, t, k = 1) => F.forEach(([x, y, , h], i) => {
    const a = zf(i, 1) * 9, f = .5 + .5 * (.62 * Math.sin(t * (6 + 3 * zf(i, 2)) + a) + .38 * Math.sin(t * 15 + a * 3)), [X, Y] = L.p(x, y), z = L.s, c = T[i]; if (X < -200 || X > W + 200 || Y < -50 || Y > H + 300) return;
    if (c) { g.save(); g.globalCompositeOperation = 'lighten'; g.globalAlpha = .85 * k; g.translate(X, Y); g.transform(1, 0, .045 * Math.sin(t * 4.4 + a), .97 + .10 * f, 0, 0); g.drawImage(c, -c.width / 2 * z, -c.height * .965 * z, c.width * z, c.height * z); g.restore(); }
    schein(g, X, Y - h * .45 * z, h * (c ? 1.5 : 1.7) * z, farbe, (.12 + .30 * f) * k, .5);
  });
}

async function baue(): Promise<Einstellung[]> {
  const [hoehle, nah, ganz] = await Promise.all(['hoehle', 'nah', 'ganz'].map(n => ladeBild(BILD['p_intro_tod_' + n]!))) as [HTMLImageElement, HTMLImageElement, HTMLImageElement];
  for (const b of [nah, ganz]) feiner.set(b, b.width / 768);
  const F = lies(HOEHLE), feuerHoehle = flackern(hoehle, F, 26, [255, 170, 80]), feuerNah = flackern(nah, lies(NAH), 24, [255, 160, 70]), feuerGanz = flackern(ganz, lies(GANZ), 18, [255, 170, 70]), feuerLetzte = flackern(nah, [LETZTE], 24, [255, 176, 90]);

  // Höhle: jede Flamme deckt einen Kreis des Bildes auf. Gruppen nach Entfernung von der ersten Kerze, damit das Licht durch die Höhle wandert
  const N = 22, Q = 4, mw = Math.ceil(hoehle.width / Q), mh = Math.ceil(hoehle.height / Q), gruppen = Array.from({ length: N }, () => blatt(mw, mh)), [maske, mg] = blatt(mw, mh), [licht, lg] = blatt(W, H);
  F.forEach(([x, y, , h], i) => { const fern = Math.hypot((x - ERSTE[0]) / 2500, (y - ERSTE[1]) / 1500), n = Math.min(N - 1, Math.max(0, Math.floor((fern * .92 + (zf(i, 5) - .5) * .22) * N))), r = (60 + h * 3.4) / Q; if (Math.hypot(x - ERSTE[0], y - ERSTE[1]) < 45) return; weichRund(gruppen[n]![1], x / Q, (y + h * .5) / Q, r, r, '0,0,0', .95); });
  /** Bild der Höhle, so weit die Kerzen brennen. an: 0 nur die erste Kerze .. 1 alle. */
  const hoehlenbild = (g: Ctx, L: Lage, t: number, an: number) => {
    mg.globalCompositeOperation = 'source-over'; mg.globalAlpha = 1; mg.clearRect(0, 0, mw, mh); weichRund(mg, ERSTE[0] / Q, (ERSTE[1] - 6) / Q, 58 / Q, 100 / Q, '0,0,0', 1); weichRund(mg, (ERSTE[0] + 4) / Q, 1250 / Q, 46 / Q, 170 / Q, '0,0,0', .9);
    gruppen.forEach(([c], i) => { const k = sanft(i / N * .86, i / N * .86 + .14, an); if (k > 0) { mg.globalAlpha = k; mg.drawImage(c, 0, 0); } }); mg.globalAlpha = sanft(.35, 1, an); mg.fillStyle = '#000'; mg.fillRect(0, 0, mw, mh);
    lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, W, H); male(lg, hoehle, L); feuerHoehle(lg, L, t); lg.globalCompositeOperation = 'destination-in'; lg.imageSmoothingQuality = 'high'; lg.drawImage(maske, L.x, L.y, hoehle.width * L.s, hoehle.height * L.s); g.drawImage(licht, 0, 0);
  };
  /** Kamera: von der ersten Kerze gleichmäßig zurück auf die ganze Höhle. */
  const kamera = (u: number): Lage => { const klein = W / hoehle.width, s = 1.72 * (klein / 1.72) ** u, v = (1 / s - 1 / 1.72) / (1 / klein - 1 / 1.72), x = ERSTE[0] + (hoehle.width / 2 - ERSTE[0]) * v, y = 1190 + (hoehle.height / 2 - 1190) * v; return lage(x, y, W / 2, H / 2, s); };

  // Augen: der Streifen ganz gemalt, einmal gerechnet; er steht vollkommen still
  const SH = 440, [streif, so] = blatt(W, SH), [punkte, po] = blatt(W, SH), bild = new Augenbild(W, SH, false, TOD_AUGEN), blick = { ...RUHIG, zu: .0, y: .16 };
  so.save(); bild.stell(so); bild.gesicht(so, blick, .15); bild.haare(so, { t: 0, stark: 0, hebt: .25 }); so.restore(); { const E = W / bild.breit; so.save(); so.globalCompositeOperation = 'multiply'; for (const [i, a] of bild.augen.entries()) { const x = W / 2 + a.x * E, y = SH / 2 + a.y * E, v = so.createRadialGradient(x, y, a.R * E * 1.4, x, y, a.R * E * 5.2); v.addColorStop(0, '#fff'); v.addColorStop(1, '#0a0b12'); so.fillStyle = v; so.fillRect(i ? 0 : W / 2, 0, W / 2, SH); } so.restore();
    for (const a of bild.augen) { const x = W / 2 + a.x * E, y = SH / 2 + a.y * E; schein(po, x, y, a.R * E * 1.3, KALT, .5); po.fillStyle = '#fff'; po.beginPath(); po.arc(x + 1, y + .18 * a.R * E, a.R * E * .27, 0, TAU); po.fill(); } }
  // Licht aus den Augen wie beim Kerzenprinz, nur kalt weiß und sehr langsam. w: Neigung des Kopfs
  const faden = new Augenfilm(64, 64, true, TOD_AUGEN), aura = (g: Ctx, X: number, Y: number, s: 1 | -1, R: number, t: number, k: number, w = 0) => { g.save(); g.translate(X, Y); g.rotate(w); faden.faeden(g, { ...RUHIG, x: -s * .55 }, 3 + t * .22, 1, k, [.72, .86, 1], 0, 56, [{ x: 0, y: 0, s, R }]); g.restore(); };
  // Unsere Iris für die Nahaufnahme, der Punkt liegt darauf
  const RI = 90, [iris, ig] = blatt(RI * 2, RI * 2); ig.translate(RI, RI); malIris(ig, RI, 'alles', TOD_AUGEN);
  const augen = (g: Ctx, L: Lage, t: number) => { for (const a of AUGEN) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, form = () => { g.beginPath(); a.m.forEach((p, i) => { const n = a.m[(i + 1) % a.m.length]!, q = L.p((p[0] + n[0]) / 2, (p[1] + n[1]) / 2); if (i) g.quadraticCurveTo(...L.p(...p), ...q); else g.moveTo(...q); }); g.quadraticCurveTo(...L.p(...a.m[0]!), ...L.p((a.m[0]![0] + a.m[1]![0]) / 2, (a.m[0]![1] + a.m[1]![1]) / 2)); g.closePath(); };
    g.save(); form(); g.clip(); g.fillStyle = '#010104'; g.fillRect(X - 3 * R, Y - 3 * R, 6 * R, 6 * R); g.translate(X, Y); g.rotate(a.w); g.imageSmoothingQuality = 'high'; g.drawImage(iris, -R, -R, 2 * R, 2 * R); g.restore(); schein(g, X, Y, R * 1.5, KALT, .30); aura(g, X, Y, a.s, R * 1.15, t, .8, a.w); } };
  /** Neben der Nahaufnahme liegt seine Höhle, unscharf und dunkel, im kalten Blau der Vorlage. */
  const [fern, fg] = blatt(W + 80, H + 80); fg.filter = 'blur(6px) brightness(.42)'; fg.drawImage(hoehle, 0, 330, 2100, 2100 * (H + 80) / (W + 80), 0, 0, W + 80, H + 80); fg.filter = 'none'; fg.globalCompositeOperation = 'color'; fg.fillStyle = 'rgba(70,80,120,.45)'; fg.fillRect(0, 0, W + 80, H + 80);
  /** Unterhalb der Schultern versinkt alles neben dem Hochformat im Schwarz, so geht sein Mantel in die Dunkelheit über, statt am Bildrand zu enden. */
  const koerper = (g: Ctx, L: Lage) => { g.save(); g.filter = `blur(${Math.round(34 * L.s)}px)`; g.fillStyle = '#010104'; g.beginPath(); for (const [x, y] of [[384, 600], [90, 760], [-60, 900], [-190, 980], [-330, 1120], [-420, 1400], [1190, 1400], [1100, 1120], [980, 970], [840, 880], [690, 790]] as const) g.lineTo(...L.p(x, y)); g.fill(); g.restore(); };
  /** Das Kerzenmeer läuft unten links neben dem Hochformat weiter: nur der Streifen ohne Umhang, gespiegelt aneinander, zum Rand hin im Dunkeln. */
  const [meer, me] = blatt(768 * 2, 375), gf = ganz.width / 768, stueck = (x: number) => me.drawImage(ganz, 0, 905 * gf, 768 * gf, 375 * gf, x, 0, 768, 375); const SF = 116; stueck(768); for (let i = 0; i < 4; i++) { me.save(); me.translate(768 - SF * (i + (i % 2)), 0); me.scale(i % 2 ? 1 : -1, 1); me.drawImage(ganz, 0, 905 * gf, SF * gf, 375 * gf, 0, 0, SF, 375); me.restore(); } me.globalCompositeOperation = 'destination-in'; { const v = me.createLinearGradient(768 - SF * 4, 0, 768, 0); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, '#000'); me.fillStyle = v; me.fillRect(0, 0, meer.width, 375); } { const v = me.createLinearGradient(0, 0, 0, 40); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, '#000'); me.globalCompositeOperation = 'destination-in'; me.fillStyle = v; me.fillRect(0, 0, meer.width, 375); }
  /** Die gelöschte Kerze der Nahaufnahme. k: 0 brennt .. 1 aus. */
const aus = (g: Ctx, L: Lage, k: number) => { const [x, y] = L.p(100.5, 672), z = L.s; weichRund(g, x, y, 22 * z, 34 * z, '16,13,14', k); weichRund(g, x, y, 80 * z, 70 * z, '3,4,8', .62 * k); };
  return [
    { s: .8, ein: 'schnitt', male(g, t, u) { hoehlenbild(g, kamera(0), t, 0); const k = 1 - sanft(0, .45, u); g.fillStyle = `rgba(0,0,0,${k})`; g.fillRect(0, 0, W, H); } },
    // Gleiche Lage wie eben, darum kein sichtbarer Schnitt
    { s: 1.5, ein: 'schnitt', male(g, t, q) { const u = sanft(0, 1, Math.min(1, q)); hoehlenbild(g, kamera(u), t, Math.min(1, q * 1.08)); rand(g, .45 * u, NACHT); } },
    // Der einzige harte Akzent. Nach .65 s ist es schwarz und bleibt eine halbe Sekunde still
    { s: 1.15, ein: 'schnitt', ton: () => sfx.loeschen(1.1, .36), male(g, t, u) { const s = u * 1.15, L = lage(150, 690, W * .46, H / 2, 2.7 + .04 * u), k = sanft(.34, .6, s); seiten(g, nah, L, 40); breit(g, nah, L, 60); feuerLetzte(g, L, t, 1 - k); rand(g, .75, NACHT); aus(g, L, k); g.fillStyle = `rgba(0,0,0,${sanft(.44, .65, s)})`; g.fillRect(0, 0, W, H); } },
    // Erst nur die beiden Lichtpunkte, dann das Gesicht darum
    { s: .8, ein: 'schnitt', male(g, t, u) { const z = 1.02 + .02 * u, o = H / 2 - SH / 2 * z; g.globalAlpha = sanft(.05, .3, u); g.drawImage(punkte, W / 2 - W / 2 * z, o, W * z, SH * z); g.globalAlpha = sanft(.25, .8, u); g.drawImage(streif, W / 2 - W / 2 * z, o, W * z, SH * z); g.globalAlpha = 1; { const E = W / bild.breit * z; g.save(); g.beginPath(); g.rect(0, o, W, SH * z); g.clip(); for (const a of bild.augen) aura(g, W / 2 + a.x * E, H / 2 + (a.y + .16 * a.R) * E, a.s, a.R * E, t, .9 * sanft(.35, .9, u)); g.restore(); } for (const [a, b] of [[o - 1, 1], [H - o + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 80); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 80), W, 80); } rand(g, .8, [0, 0, 0]); } },
    { s: .85, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), L = lage(384 - 34 * (1 - u), 430 + 150 * u, W / 2, H / 2, 1.85 - .85 * u); g.drawImage(fern, -40, -40); koerper(g, L); breit(g, nah, L, 170 * L.s); feuerNah(g, L, t, .8); augen(g, L, t); aus(g, L, 1); rand(g, .7, NACHT); } },
    // Die Kamera fährt an ihm hoch, oben wird sie langsam und bleibt stehen
    { s: 2.0, ein: 'dunkel', ton: () => sfx.glocke(), male(g, t, u) { const z = 1.72, f = sanft(-.06, .62, Math.min(1, u)), L = lage(384, 1280 - H / z / 2 - (1280 - H / z) * f, W * .655, H / 2, z); seiten(g, ganz, L, 200); g.drawImage(meer, L.x - 768 * z, L.p(0, 905)[1], meer.width * z, 375 * z); breit(g, ganz, L, 200); feuerGanz(g, L, t); for (const [x, y, r, sg] of AUGEN_GANZ) { const [X, Y] = L.p(x, y); schein(g, X, Y, r * 4 * z, KALT, .5); g.fillStyle = '#fff'; g.beginPath(); g.arc(X, Y, r * z, 0, TAU); g.fill(); aura(g, X, Y, sg, 8 * z, t, .8, -.2); }
      seite(g, W * .5, .8 * f, NACHT); rand(g, .5, NACHT); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_TOD: Intro = { id: 'tod', lade: () => fertig ??= mitAuftritt(baue(), 'tod', TOD_AUGEN), frei: () => { auftrittFrei('tod'); fertig = undefined; } };
