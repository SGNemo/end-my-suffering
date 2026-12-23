/** Die Knusperhexe: 1 Augen glimmen auf (unsere gemalten Augen in Rosa, alt und schwer), 2 harter Schnitt auf die Hand mit dem Lebkuchenmann, 3 langsam nach außen, 4 Häuschen mit Namen.
 *  Beide Bilder stammen von der Person und bleiben unverändert, nur die Augen sind unsere (Orte in AUGEN, in Bildpunkten der Vorlage). Fenster und Ofen pulsieren als eigene Ebene, gerechnet aus der Vorlage. */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, glut, ladeBild, lage, name, nebel, rand, sanft, schein, seite } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number]; type Feld = readonly [number, number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [255, 60, 150], KERN: RGB = [255, 190, 228], NEBEL: RGB = [196, 74, 132], NACHT: RGB = [6, 2, 9], FARBE: [number, number, number] = [1, .35, .72];
/** Iris in der Nahaufnahme (Mitte, Halbmesser, Seite, Neigung, Drehung der Lichtfäden) und die Öffnung zwischen den Lidern. */
const AUGEN: { x: number; y: number; R: number; s: 1 | -1; w: number; f: number; m: P[] }[] = [
  { x: 237, y: 465, R: 19, s: -1, w: -.42, f: -.85, m: [[218, 469], [226, 459], [238, 453], [249, 452], [255.5, 457], [255, 460], [242, 471], [224, 481.5], [219, 478]] },
  { x: 405, y: 363, R: 21, s: 1, w: -.32, f: -.10, m: [[379, 370], [391, 358], [404, 352.5], [416, 351], [425, 351.5], [427, 359.5], [408, 369], [390, 375.5], [382, 377]] }];
/** Neigung des Kopfs: Linie vom inneren zum äußeren Augenwinkel. Die Lichtfäden beginnen darauf am Rand der Iris. */
const NEIGUNG = -.54;
const AUGEN_GANZ = [[365.6, 515, -1], [409.4, 514.4, 1]] as const;
/** Leuchtende Flächen der Vorlagen: x, y, Breite, Höhe. */
const FENSTER_NAH: Feld[] = [[536, 505, 180, 160], [225, 640, 140, 165]], FENSTER: Feld[] = [[184, 405, 418, 432]], OFEN: Feld[] = [[168, 934, 94, 126], [504, 934, 108, 126]];
export const HEXE_AUGEN = augenart({ iris: irisAus('#ff3fa6', '#9a4dff'), pupille: 'oval', falten: 1, form: { hoch: 1.12, schraeg: -.42, wimpern: .3, braue: .38 }, haut: { licht: '#c08d98', schatten: '#5b414c', tief: '#1e1220', glut: '#ff5a9c' }, weiss: { oben: '#5a3450', unten: '#ffd9ea' }, haar: { dunkel: '#2c2833', bahn: '#5d5866', hell: '#a39cab', kante: '#ff9cc8' }, frisur: 'keine', schimmer: '#c23a78', licht: ['#ffe6f4', '#ff86c6', '#ff2f8e'] });
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
/** Nur die leuchtenden Bildpunkte innerhalb der Felder, damit das Pulsieren nie auf der Figur liegt. */
function leuchtet(b: HTMLImageElement, F: Feld[]): (g: Ctx, L: Lage, k: number) => void {
  const T = F.map(([x, y, w, h]) => { const [c, o] = blatt(w, h); o.drawImage(b, -x, -y); const d = o.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { const X = i / 4 % w, Y = Math.floor(i / 4 / w), saum = Math.min(1, Math.min(X, w - 1 - X, Y, h - 1 - Y) / 10); a[i + 3] = 255 * saum * sanft(150, 225, a[i]!); } o.putImageData(d, 0, 0); const [q, v] = blatt(w + 80, h + 80); v.filter = 'blur(16px)'; v.drawImage(c, 40, 40); return [c, q] as const; });
  return (g, L, k) => { g.save(); g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; F.forEach(([x, y, w, h], i) => { const [X, Y] = L.p(x, y), z = L.s, [c, q] = T[i]!; g.globalAlpha = .38 * k; g.drawImage(c, X, Y, w * z, h * z); g.globalAlpha = .34 * k; g.drawImage(q, X - 40 * z, Y - 40 * z, (w + 80) * z, (h + 80) * z); }); g.restore(); };
}
/** Himmel der Nahaufnahme neben dem Hochformat: oben Nacht, unten rosa Dunst. */
function himmel(g: Ctx): void { const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#08081c'); v.addColorStop(.45, '#1c0c2c'); v.addColorStop(.8, '#3a0f33'); v.addColorStop(1, '#2a0a24'); g.fillStyle = v; g.fillRect(0, 0, W, H); }

async function baue(): Promise<Einstellung[]> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_hexe_nah']!), ladeBild(BILD['p_intro_hexe_ganz']!)]), film = new Augenfilm(1920, 560, false, HEXE_AUGEN), faden = new Augenfilm(64, 64, true, HEXE_AUGEN), [streif, so] = blatt(1920, 560);
  const fensterNah = leuchtet(nah, FENSTER_NAH), fenster = leuchtet(ganz, FENSTER), ofen = leuchtet(ganz, OFEN), puls = (t: number) => .8 + .2 * Math.sin(t * 4.2), glueht = (t: number, v = 0) => .5 + .38 * Math.sin(t * 5 + v) + .12 * Math.sin(t * 13 + v * 2);
  // Unsere Iris, einmal gemalt, oben im Schatten des Lids
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', HEXE_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .3); v.addColorStop(0, 'rgba(30,2,24,.5)'); v.addColorStop(.6, 'rgba(30,2,24,.1)'); v.addColorStop(1, 'rgba(30,2,24,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); ig.fillStyle = '#fff'; for (const [x, y, r] of [[-.42, -.12, .14], [.42, .26, .09]] as const) { ig.beginPath(); ig.ellipse(x * RI, y * RI, r * RI, r * 1.25 * RI, .3, 0, TAU); ig.fill(); } }
  const faeden = (g: Ctx, X: number, Y: number, s: 1 | -1, R: number, t: number, k: number, w = 0, nah = 0) => { g.save(); g.translate(X, Y); g.rotate(w); faden.faeden(g, { zu: 0, x: -s * nah, y: 0, pup: 1, dreh: 0 }, t, 1, k, FARBE, 0, 56, [{ x: 0, y: 0, s, R }]); g.restore(); };
  const augen = (g: Ctx, L: Lage, t: number) => { for (const a of AUGEN) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore(); schein(g, X, Y, R * 3.2, LICHT, .36 * k); schein(g, X, Y + R * .1, R * 1.2, KERN, .34 * k, .7); faeden(g, X + a.s * Math.cos(NEIGUNG) * R * .7, Y + a.s * Math.sin(NEIGUNG) * R * .7, a.s, R * 1.15, t, k, a.f, .95); } };
  const dunst = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, NEBEL), funken = (g: Ctx, t: number, n: number, seed: number, k = .7) => glut(g, t, n, 4, seed, k, LICHT, '#ffd6ea');
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      g.save(); g.beginPath(); g.rect(0, oben, W, unten - oben); g.clip(); dunst(g, t, H * .44, H * .32, .22 * an, 60); g.restore();
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); funken(g, t, 7, 5, an * .5); } },
    { s: .75, ein: 'schnitt', male(g, t, u) { const L = lage(318, 990, W / 2, H / 2, 1.9 - .04 * u), [X, Y] = L.p(431, 1050), k = 1 - sanft(0, .7, u); himmel(g); breit(g, nah, L, 260);
      // Der eine Akzent: Licht springt auf den Lebkuchen und klingt ab
      schein(g, X, Y, 420, [255, 120, 170], .20 + .45 * k); schein(g, X, Y - 150, 200, [255, 214, 190], .5 * k); rand(g, .7, NACHT); dunst(g, t, H * .60, H * .60, .5, 70); funken(g, t, 14, 11); } },
    { s: .95, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 1.5 - .6 * u, L = lage(384, 440 + 168 * u, W / 2, H / 2, s); himmel(g); breit(g, nah, L, 190 * s); fensterNah(g, L, glueht(t) * .55); augen(g, L, t); rand(g, .7, NACHT); dunst(g, t, H * .52, H * .64, .6, 60); dunst(g, t + 7, H * .30, H * .5, .2, 34); funken(g, t, 20, 17); } },
    { s: 1.4, ein: 'dunkel', male(g, t, u) { const z = .855 + .02 * u, L = lage(384, 0, W * .665, 0, z), k = puls(t); g.fillStyle = '#04030a'; g.fillRect(0, 0, W, H); breit(g, ganz, L, 60); fenster(g, L, glueht(t) * .65); ofen(g, L, glueht(t, 1.7) * .8);
      for (const [x, y, s] of AUGEN_GANZ) { const [X, Y] = L.p(x, y), R = 7.2 * z; g.save(); g.beginPath(); g.ellipse(X, Y, 9.2 * z, 5.2 * z, 0, 0, TAU); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(iris, X - R * 1.5, Y - R * 1.5, R * 3, R * 3); g.restore(); schein(g, X, Y, R * 4, LICHT, .45 * k); schein(g, X, Y, R * 1.1, KERN, .35 * k, .75); faeden(g, X, Y, s, R * 1.3, t, .85 * k, 0, .95); }
      seite(g, W * .56, .5, NACHT); rand(g, .4, NACHT); dunst(g, t, H * .60, H * .58, .55, 46); dunst(g, t + 5, H * .76, H * .38, .6, 80); funken(g, t, 22, 23); name(g, 'Die', 'Knusperhexe', sanft(.10, .42, u), [255, 80, 160], '#fbe4ee'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_HEXE: Intro = { id: 'hexe', lade: () => fertig ??= baue() };
