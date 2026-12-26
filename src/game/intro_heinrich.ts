/** Der Eiserne Heinrich: 1 seine Augen glimmen rot auf (unsere gemalten Augen), 2 harter Schnitt auf die Eisenbänder: Ein Herzschlag darunter, noch einer, bei jedem glüht ein Band mehr, 3 langsam hinauf zu seinem Gesicht, 4 der Hohlweg: Hinter ihm liegt die umgestürzte Kutsche, ihre Laternen flackern noch, er kommt mit dem zerbrochenen Rad näher, das Eisen glüht im Takt, dann der Name.
 *  Beide Bilder stammen vom Auftraggeber und bleiben unverändert (`tools/art/heinrich/bilder.py`), nur die Augen sind unsere. Die Glut im Eisen ist eine eigene Ebene aus dem Grau der Bänder. Alle Orte in Bildpunkten einer 768 breiten Vorlage, in der Szene 1920 breit. */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, feiner, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [255, 34, 22], KERN: RGB = [255, 176, 140], EISEN: RGB = [255, 92, 34], NEBEL: RGB = [118, 30, 34], NACHT: RGB = [5, 2, 4], FARBE: [number, number, number] = [1, .14, .09];
export const HEINRICH_AUGEN = augenart({ iris: irisAus('#ff1e14', '#ff8a5a'), pupille: 'punkt', form: { hoch: .62, schraeg: .13, wimpern: .30, braue: 1.25 }, haut: { licht: '#d6c6be', schatten: '#7c6a68', tief: '#1c0c0e', glut: '#ff3a26' }, weiss: { oben: '#6a6274', unten: '#efe8ea' }, haar: { dunkel: '#0a0a0d', bahn: '#17171c', hell: '#3c3c46', kante: '#ff5a48' }, frisur: 'straehnen', schimmer: '#8c1c18', licht: ['#ffe0d4', '#ff4a34', '#ff1810'] });
interface Auge { x: number; y: number; R: number; s: 1 | -1; w: number; m: P[] }
const AUGEN: Auge[] = [
  { x: 270, y: 360, R: 10.6, s: -1, w: .1, m: [[242, 361.7], [251.6, 360.6], [261.6, 360], [276.6, 360.8], [283.4, 363], [282.4, 366.8], [276.6, 370.4], [266.6, 373], [256.6, 372.4], [248.4, 368.2]] },
  { x: 383, y: 339.6, R: 14.4, s: 1, w: -.12, m: [[348.4, 350.8], [356.6, 345.8], [368.4, 341.6], [383.4, 338.6], [396.6, 337.4], [408.4, 336.6], [405, 343.4], [396.6, 350], [383.4, 353.6], [366.6, 355.8], [351.6, 356.6]] }];
const AUGEN_WEG: Auge[] = [
  { x: 1281.4, y: 149.6, R: 4.2, s: -1, w: .12, m: [[1270.4, 147.6], [1275, 148.2], [1282, 149], [1288, 150.6], [1290.6, 152], [1287, 154], [1280, 154.4], [1275.4, 153]] },
  { x: 1321.2, y: 149.2, R: 4.2, s: 1, w: -.12, m: [[1312, 151.6], [1317, 149.4], [1323, 148.2], [1329, 147.4], [1332, 147.2], [1329, 151], [1324, 153.8], [1316, 153.8]] }];
/** Er selbst mit seinem Rad liegt als eigener Ausschnitt über der Szene (linke obere Ecke). */
const VORN: P = [1010, 40];
/** Die drei Bänder in der Nahaufnahme und in der Szene: Umriss des Eisens. */
const BAND: P[][] = [[[330, 789], [370, 790], [463, 801], [446, 901], [345, 881], [262, 874], [250, 850], [268, 800]], [[184, 1033], [300, 1035], [426, 1046], [422, 1146], [300, 1139], [178, 1131]], [[170, 1226], [220, 1233], [300, 1243], [421, 1247], [424, 1338], [300, 1334], [210, 1321], [163, 1309]]];
const BAND_WEG: P[][] = [[[1302, 276.5], [1348, 278], [1349, 305.5], [1315, 303.5], [1316.5, 287], [1303, 281]], [[1256.5, 350], [1351, 350.5], [1352, 378], [1256.5, 379]], [[1254, 405.5], [1354, 406.5], [1357, 433], [1250, 434]]];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
/** Glut im Eisen: das Grau der Vorlage innerhalb eines Bands, umgefärbt. Handschuh und Tuschelinien bleiben schwarz. */
function eisen(b: HTMLImageElement, B: P[][]): (g: Ctx, L: Lage, i: number, k: number) => void {
  const Q = feiner.get(b) ?? 1, T = B.map(m => {
    const X = m.map(p => p[0]), Y = m.map(p => p[1]), x = Math.min(...X) - 30, y = Math.min(...Y) - 30, w = Math.max(...X) + 30 - x, h = Math.max(...Y) + 30 - y, [c, o] = blatt(Math.round(w * Q), Math.round(h * Q)); o.save(); o.beginPath(); for (const [u, v] of m) o.lineTo((u - x) * Q, (v - y) * Q); o.closePath(); o.clip(); o.drawImage(b, -x * Q, -y * Q); o.restore();
    const D = o.getImageData(0, 0, c.width, c.height), a = D.data; for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const r = a[i]!, u = a[i + 1]!, v = a[i + 2]!, l = (r + u + v) / 3, haut = sanft(26, 50, r - v), k = sanft(38, 78, l) * (1 - haut); a[i] = 255; a[i + 1] = Math.min(230, 26 + l * .95); a[i + 2] = Math.min(150, 4 + Math.max(0, l - 90) * .8); a[i + 3] = a[i + 3]! * k * Math.min(1, .35 + l / 170); }
    o.putImageData(D, 0, 0); const [q, v] = blatt(Math.round(w), Math.round(h)); v.filter = 'blur(11px)'; v.drawImage(c, 0, 0, w, h); return { x, y, w, h, c, q };
  });
  return (g, L, i, k) => { if (k <= 0) return; const t = T[i]!, [X, Y] = L.p(t.x, t.y); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, k * .85); g.drawImage(t.c, X, Y, t.w * L.s, t.h * L.s); g.globalAlpha = Math.min(1, k * .7); g.drawImage(t.q, X, Y, t.w * L.s, t.h * L.s); g.restore(); };
}
/** Herzschlag: zwei Stöße, dann Ruhe. `q` Sekunden seit dem ersten. */
const schlag = (q: number): number => (q < 0 ? 0 : Math.exp(-q * 7) * Math.min(1, q * 40)) + (q < .2 ? 0 : .7 * Math.exp(-(q - .2) * 6) * Math.min(1, (q - .2) * 40));
async function baue(): Promise<Einstellung[]> {
  const [nah, weg, vorn] = await Promise.all(['nah', 'auftritt', 'vorn'].map(n => ladeBild(BILD[`p_intro_heinrich_${n}`]!))) as [HTMLImageElement, HTMLImageElement, HTMLImageElement]; feiner.set(nah, nah.width / 768); for (const b of [weg, vorn]) feiner.set(b, weg.width / 1920);
  const film = new Augenfilm(1920, 560, false, HEINRICH_AUGEN), faden = new Augenfilm(64, 64, true, HEINRICH_AUGEN), [streif, so] = blatt(1920, 560), an = eisen(nah, BAND), an2 = eisen(weg, BAND_WEG), puls = (t: number) => .88 + .12 * Math.sin(t * 3.1);
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', HEINRICH_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .4); v.addColorStop(0, 'rgba(40,2,4,.62)'); v.addColorStop(1, 'rgba(40,2,4,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); }
  const augen = (g: Ctx, L: Lage, t: number, A: Auge[], stark: number) => { for (const a of A) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore();
    schein(g, X, Y, R * 3.4, LICHT, .42 * k * stark); schein(g, X, Y, R * 1.1, KERN, .22 * k * stark, .7);
    g.save(); g.translate(X + a.s * R * .7, Y); faden.faeden(g, { zu: 0, x: -a.s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, k * .6 * stark, FARBE, 0, 56, [{ x: 0, y: 0, s: a.s, R: R * 1.15 }]); g.restore(); } };
  const dunst = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, NEBEL), funken = (g: Ctx, t: number, n: number, seed: number, k = .7) => glut(g, t, n, 3, seed, k, [255, 74, 34], '#ffc8a0');
  const leer = (g: Ctx) => { g.fillStyle = '#040204'; g.fillRect(0, 0, W, H); };
  const setze = (g: Ctx, L: Lage) => { leer(g); if (L.x <= 0 && L.x + 768 * L.s >= W) male(g, nah, L); else { seiten(g, nah, L, 90); breit(g, nah, L, 90); } };
  const M: P[] = [[395, 846], [300, 1088], [295, 1284]];
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const auf = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; void t; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - auf)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); } },
    // Drei Herzschläge, mit jedem glüht das nächste Band auf und bleibt warm. Der Brustkorb hebt das Bild bei jedem ein wenig
    { s: 1.35, ein: 'schnitt', male(g, t, u) { const q = u * 1.35, S = [.06, .46, .86].map(a => schlag(q - a)), alle = S[0]! + S[1]! + S[2]!, L = lage(318, 1066 - 34 * u, W / 2, H / 2, 2.55 - .10 * u + .035 * alle); setze(g, L); g.fillStyle = `rgba(3,1,2,${.50 - .22 * Math.min(1, alle)})`; g.fillRect(0, 0, W, H);
      [2, 1, 0].forEach((b, i) => { const seit = q - [.06, .46, .86][i]!, warm = seit > 0 ? .34 * sanft(0, .12, seit) : 0, [X, Y] = L.p(...M[b]!); an(g, L, b, warm + 1.0 * S[i]!); schein(g, X, Y, 620, LICHT, .10 * +(seit > 0) + .40 * S[i]!); }); const [hx, hy] = L.p(352, 965); schein(g, hx, hy, 330, LICHT, .30 * Math.min(1, alle)); rand(g, .7, NACHT); dunst(g, t, H * .68, H * .5, .28, 46); funken(g, t, 8, 11, .5); } },
    { s: 1.25, ein: 'weich', male(g, t, w) { const u = sanft(0, 1, w), s = 2.45 * Math.pow(1.42 / 2.45, u), L = lage(318 + 40 * u, 1032 - 560 * u, W / 2, H / 2 - 20 * u, s), b = schlag((t * 1.0) % 1.05); setze(g, L); for (let i = 0; i < 3; i++) an(g, L, i, .30 + .5 * b); augen(g, L, t, AUGEN, .5 + .5 * sanft(.3, .8, w)); rand(g, .46, NACHT); dunst(g, t, H * .74, H * .46, .4, 42); funken(g, t, 12, 17); } },
    { s: 2.5, ein: 'dunkel', kurz: { s: 1.5, ab: .7 }, male(g, t, u) { const auf = sanft(.02, .30, u), b = schlag((t * 1.0) % 1.05), v = sanft(0, 1, .15 + u * .7), L = lage(1290, 420, 1290 - 10 * v, 420, 1.008 + .015 * v);
      // Er steht fester als der Weg hinter ihm: Sein Ausschnitt wächst stärker, die Füße bleiben, wo sie sind. Mit jedem Schritt senkt er sich ein wenig
      const [fx, fy] = L.p(1265, 1035), F = lage(1265, 1035, fx, fy + 3 * Math.sin(t * 5.6), L.s * (1.004 + .034 * v)), docht = (i: number) => .74 + .16 * Math.sin(t * 11 + i * 2.1) + .10 * Math.sin(t * 27 + i * 4.7);
      leer(g); male(g, weg, L); for (const [i, x, y, r, k] of [[0, 1050, 436, 190, .42], [1, 1055, 593, 210, .46]] as const) { const [X, Y] = L.p(x, y), d = docht(i); schein(g, X, Y, r, [255, 150, 62], k * d); schein(g, X, Y, 34, [255, 226, 170], .6 * d, .8); }
      for (const [i, x, y] of [[0, 700, 870], [1, 560, 980]] as const) { const [X, Y] = L.p(x, y); g.save(); g.translate(X, Y); g.scale(1, .22); schein(g, 0, 0, 170, [255, 140, 60], .26 * docht(i)); g.restore(); }
      dunst(g, t, H * .44, H * .34, .34, 26); male(g, vorn, { ...F, x: F.p(...VORN)[0], y: F.p(...VORN)[1] });
      for (let i = 0; i < 3; i++) an2(g, F, i, (.40 + .60 * b) * auf); const [hx, hy] = F.p(1300, 350); schein(g, hx, hy, 230, EISEN, (.08 + .24 * b) * auf); augen(g, F, t, AUGEN_WEG, .8 * auf);
      seite(g, W * .52, .66, NACHT); rand(g, .5, NACHT); dunst(g, t, H * .76, H * .36, .42, 44); dunst(g, t + 5, H * .86, H * .26, .4, 70); funken(g, t, 14, 23, .6 * auf); name(g, 'Der Eiserne', 'Heinrich', sanft(.36, .56, u), [255, 48, 30], '#f3e2dc'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_HEINRICH: Intro = { id: 'heinrich', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
