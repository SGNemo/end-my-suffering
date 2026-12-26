/** Der Eiserne Heinrich: 1 seine Augen glimmen rot auf (unsere gemalten Augen), 2 harter Schnitt auf die Eisenbänder: Ein Herzschlag darunter, noch einer, bei jedem glüht ein Band mehr, 3 langsam hinauf zu seinem Gesicht, 4 ganze Figur auf dem dunklen Weg, hinter ihm die umgestürzte Kutsche, das Eisen glüht im Takt, dann der Name.
 *  Beide Bilder stammen vom Auftraggeber und bleiben unverändert (`tools/art/heinrich/bilder.py`), nur die Augen sind unsere. Die Glut im Eisen ist eine eigene Ebene aus dem Grau der Bänder. Alle Orte in Bildpunkten einer 768 breiten Vorlage. */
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
const AUGEN_GANZ: Auge[] = [
  { x: 345.2, y: 172.8, R: 4, s: -1, w: .1, m: [[336.2, 173.8], [340.8, 172.7], [349.2, 172.7], [350, 174.6], [346.7, 176.5], [340.8, 176.3]] },
  { x: 386, y: 167.6, R: 4.6, s: 1, w: -.15, m: [[375.4, 169.6], [381.6, 167.5], [390, 166.2], [396.6, 164.8], [394.2, 168.4], [389.2, 171.2], [381.6, 172.1], [376.6, 171.5]] }];
/** Die drei Bänder in der Nahaufnahme und im Ganzbild: Umriss des Eisens. */
const BAND: P[][] = [[[330, 789], [370, 790], [463, 801], [446, 901], [345, 881], [262, 874], [250, 850], [268, 800]], [[184, 1033], [300, 1035], [426, 1046], [422, 1146], [300, 1139], [178, 1131]], [[170, 1226], [220, 1233], [300, 1243], [421, 1247], [424, 1338], [300, 1334], [210, 1321], [163, 1309]]];
const BAND_GANZ: P[][] = [[[315, 322], [360, 325], [414, 324], [411, 361], [360, 360], [310, 357]], [[352, 416], [400, 419], [398, 456], [345, 453]], [[306, 492], [350, 495], [394, 494], [392, 532], [350, 531], [302, 528]]];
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
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_heinrich_nah']!), ladeBild(BILD['p_intro_heinrich_ganz']!)]); for (const b of [nah, ganz]) feiner.set(b, b.width / 768);
  const film = new Augenfilm(1920, 560, false, HEINRICH_AUGEN), faden = new Augenfilm(64, 64, true, HEINRICH_AUGEN), [streif, so] = blatt(1920, 560), an = eisen(nah, BAND), an2 = eisen(ganz, BAND_GANZ), puls = (t: number) => .88 + .12 * Math.sin(t * 3.1);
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
    { s: 2.0, ein: 'dunkel', kurz: { s: 1.35, ab: .5 }, male(g, t, u) { const z = .90 + .02 * u, L = lage(400, 700, W * .69, H / 2 + 6, z), auf = sanft(.10, .34, u), b = schlag((t * 1.0) % 1.05), fl = (1 + .08 * Math.sin(t * 13) + .05 * Math.sin(t * 27 + 1)) * (.3 + .7 * auf); leer(g); seiten(g, ganz, L, 70); breit(g, ganz, L, 70);
      // In der umgestürzten Kutsche glimmt es noch, das Rad neben ihm fängt den roten Schein
      const [kx, ky] = L.p(150, 720); schein(g, kx, ky, 330, [255, 96, 40], .20 * fl); const [rx, ry] = L.p(640, 1010); schein(g, rx, ry, 300, LICHT, .16 * auf + .12 * b); for (let i = 0; i < 3; i++) an2(g, L, i, (.36 + .55 * b) * auf); const [hx, hy] = L.p(356, 400); schein(g, hx, hy, 260, EISEN, (.10 + .22 * b) * auf); augen(g, L, t, AUGEN_GANZ, .85);
      seite(g, W * .56, .74, NACHT); rand(g, .3, NACHT); dunst(g, t, H * .72, H * .38, .55, 36); dunst(g, t + 5, H * .84, H * .28, .5, 58); funken(g, t, 16, 23, .7 * (.4 + .6 * auf)); name(g, 'Der Eiserne', 'Heinrich', sanft(.40, .60, u), [255, 48, 30], '#f3e2dc'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_HEINRICH: Intro = { id: 'heinrich', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
