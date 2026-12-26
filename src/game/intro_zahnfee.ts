/** Die Zahnfee: 1 Augen glimmen auf (unsere gemalten Augen in Magenta, Pupille als Spirale), 2 harter Schnitt auf den Zahn in ihrer Hand, 3 langsam nach außen, dabei gehen die Augen auf ihren Flügeln nacheinander an, 4 ganze Figur mit Zange und Namen.
 *  Beide Bilder stammen von der Person und bleiben unverändert, nur die Augen sind unsere (Orte in AUGEN, in Bildpunkten der Vorlage). Das Licht der Flügelaugen ist eine eigene Ebene, gerechnet aus der Vorlage. */
import { BILD } from './assets.ts'; import { auftrittFrei, mitAuftritt } from './auftritte.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, glut, ladeBild, lage, male, nebel, rand, sanft, schein, seite } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number]; type Feld = readonly [number, number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [255, 30, 235], KERN: RGB = [255, 190, 250], NEBEL: RGB = [134, 74, 158], GRAU: RGB = [120, 112, 146], NACHT: RGB = [4, 2, 9], FARBE: [number, number, number] = [1, .22, .94];
export const FEE_AUGEN = augenart({ iris: irisAus('#ff1cec', '#6a3cff'), pupille: 'spirale', form: { hoch: 1.5, schraeg: -.10, wimpern: .55, braue: .45 }, haut: { licht: '#aaa0b2', schatten: '#5a5068', tief: '#150f20', glut: '#d23cc4' }, weiss: { oben: '#57507a', unten: '#ded6ee' }, haar: { dunkel: '#050409', bahn: '#0d0f1e', hell: '#262a48', kante: '#ff5cf0' }, frisur: 'straehnen', schimmer: '#a82a9c', licht: ['#ffe2fc', '#ff78f2', '#ff1cdc'] });
/** Iris in der Nahaufnahme (Mitte, Halbmesser, Seite) und die sichtbaren Flächen. Sie schaut von oben herab, das Unterlid schneidet die Iris. Links läuft eine Strähne daneben. */
const AUGEN: { x: number; y: number; R: number; s: 1 | -1; m: P[][] }[] = [
  { x: 283, y: 443, R: 14, s: -1, m: [[[258, 452], [262, 440], [270, 432], [280, 428], [292, 426], [303, 431], [308, 439], [303, 449], [295, 458], [284, 465], [272, 466], [262, 463]]] },
  { x: 393.5, y: 390, R: 14, s: 1, m: [[[372, 405], [374, 392], [381, 381], [392, 374], [404, 372], [416, 375], [422, 381], [423, 390], [418, 400], [408, 406], [394, 408], [380, 410]]] }];
/** Linie vom inneren zum äußeren Augenwinkel. */
const NEIGUNG = -.44;
const AUGEN_GANZ: { x: number; y: number; s: 1 | -1; m: P[] }[] = [
  { x: 361.2, y: 302.6, s: -1, m: [[349, 302], [354, 298], [361, 296], [367, 297], [371, 303], [367, 308], [360, 309], [353, 307]] },
  { x: 403.7, y: 296.6, s: 1, m: [[396, 301], [397, 296], [401, 291.5], [407, 291], [413, 294], [415, 298], [410, 302], [403, 303]] }];
/** Augen auf den Flügeln: x, y, Breite, Höhe. In dieser Reihenfolge gehen sie an. */
const FLUEGEL: Feld[] = [[28, 546, 92, 82], [650, 546, 92, 82], [26, 906, 78, 72], [662, 906, 78, 74]], FLUEGEL_GANZ: Feld[] = [[165, 305, 75, 62], [532, 305, 72, 62], [165, 545, 50, 42], [550, 545, 50, 42]];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
/** Nur das Magenta innerhalb der Felder. k: Stärke je Feld. */
function leuchtet(b: HTMLImageElement, F: Feld[]): (g: Ctx, L: Lage, k: (i: number) => number) => void {
  const T = F.map(([x, y, w, h]) => { const [c, o] = blatt(w, h); o.drawImage(b, -x, -y); const d = o.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { const X = i / 4 % w, Y = Math.floor(i / 4 / w), saum = Math.min(1, Math.min(X, w - 1 - X, Y, h - 1 - Y) / 6); a[i + 3] = 255 * saum * sanft(80, 170, a[i]! - a[i + 1]!); } o.putImageData(d, 0, 0); const [q, v] = blatt(w + 80, h + 80); v.filter = 'blur(14px)'; v.drawImage(c, 40, 40); return [c, q] as const; });
  return (g, L, k) => { g.save(); g.imageSmoothingQuality = 'high'; F.forEach(([x, y, w, h], i) => { const [X, Y] = L.p(x, y), z = L.s, [c, q] = T[i]!, a = k(i);
    // Unter 1 liegt das Auge im Dunkeln, darüber strahlt es
    if (a < 1) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = .86 * (1 - a); const r = Math.max(w, h) * z * .75, v = g.createRadialGradient(X + w * z / 2, Y + h * z / 2, r * .4, X + w * z / 2, Y + h * z / 2, r); v.addColorStop(0, '#0a0410'); v.addColorStop(1, 'rgba(10,4,16,0)'); g.fillStyle = v; g.fillRect(X + w * z / 2 - r, Y + h * z / 2 - r, 2 * r, 2 * r); }
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, .30 * a); g.drawImage(c, X, Y, w * z, h * z); g.globalAlpha = Math.min(1, .62 * a); g.drawImage(q, X - 40 * z, Y - 40 * z, (w + 80) * z, (h + 80) * z); }); g.restore(); };
}
/** Himmel neben dem Hochformat in den Randfarben der Vorlage. */
function himmel(g: Ctx, F: readonly (readonly [number, string])[]): void { const v = g.createLinearGradient(0, 0, 0, H); for (const [s, f] of F) v.addColorStop(s, f); g.fillStyle = v; g.fillRect(0, 0, W, H); }
const GANZ_H = [[0, '#070809'], [.4, '#0b0e11'], [.7, '#11181c'], [1, '#161e23']] as const;
/** Ganze Figur am rechten Bildrand: Rechts schneidet der Bildschirm, links verliert sich der Flügel im Dunkel, bevor die Vorlage endet. */
let ebene: [HTMLCanvasElement, Ctx] | undefined;
function links(g: Ctx, b: HTMLImageElement, L: Lage): void {
  const [c, o] = ebene ??= blatt(W, H), z = L.s; o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W, H); male(o, b, L); o.globalCompositeOperation = 'destination-out';
  const weg = (x0: number, y0: number, x1: number, y1: number) => { const v = o.createLinearGradient(...L.p(x0, y0), ...L.p(x1, y1)); v.addColorStop(0, '#000'); v.addColorStop(.3, 'rgba(0,0,0,.86)'); v.addColorStop(.65, 'rgba(0,0,0,.34)'); v.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = v; o.fillRect(L.x - 2, 0, 768 * z, H); };
  weg(0, 0, 150, 0); g.drawImage(c, 0, 0);
}

async function baue(): Promise<Einstellung[]> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_zahnfee_nah']!), ladeBild(BILD['p_intro_zahnfee_ganz']!)]), film = new Augenfilm(1920, 560, false, FEE_AUGEN), faden = new Augenfilm(64, 64, true, FEE_AUGEN), [streif, so] = blatt(1920, 560);
  const fluegel = leuchtet(nah, FLUEGEL), fluegelGanz = leuchtet(ganz, FLUEGEL_GANZ), puls = (t: number) => .8 + .2 * Math.sin(t * 4.2);
  // Unsere Iris, einmal gemalt, oben im Schatten des Lids
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', FEE_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .3); v.addColorStop(0, 'rgba(24,2,34,.5)'); v.addColorStop(1, 'rgba(24,2,34,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); ig.fillStyle = '#fff'; for (const [x, y, r] of [[-.46, -.34, .13], [.46, .36, .08]] as const) { ig.beginPath(); ig.ellipse(x * RI, y * RI, r * RI, r * 1.25 * RI, .3, 0, TAU); ig.fill(); } }
  const faeden = (g: Ctx, X: number, Y: number, s: 1 | -1, R: number, t: number, k: number, w: number) => { g.save(); g.translate(X, Y); g.rotate(w); faden.faeden(g, { zu: 0, x: -s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, k, FARBE, 0, 56, [{ x: 0, y: 0, s, R }]); g.restore(); };
  const setze = (g: Ctx, L: Lage, m: P[][], X: number, Y: number, R: number, w: number) => { g.save(); g.beginPath(); for (const f of m) { f.forEach(([x, y], i) => i ? g.lineTo(...L.p(x, y)) : g.moveTo(...L.p(x, y))); g.closePath(); } g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore(); };
  const augen = (g: Ctx, L: Lage, t: number) => { for (const a of AUGEN) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); setze(g, L, a.m, X, Y, R, NEIGUNG); schein(g, X, Y, R * 3.4, LICHT, .34 * k); schein(g, X, Y, R * 1.1, KERN, .22 * k, .7); faeden(g, X + a.s * Math.cos(NEIGUNG) * R * .7, Y + a.s * Math.sin(NEIGUNG) * R * .7, a.s, R * 1.15, t, k, NEIGUNG); } };
  const dunst = (g: Ctx, t: number, y: number, h: number, k: number, v: number, f = NEBEL) => nebel(g, t, y, h, k, v, f), staub = (g: Ctx, t: number, n: number, seed: number, k = .6) => glut(g, t, n, 3.4, seed, k, LICHT, '#ffe0fb');
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); staub(g, t, 7, 5, an * .5); } },
    { s: .75, ein: 'schnitt', male(g, t, u) { const L = lage(384, 860, W / 2, H / 2, 2.58 - .06 * u), [X, Y] = L.p(384, 832), k = 1 - sanft(0, .7, u); male(g, nah, L);
      // Der eine Akzent: Licht springt auf den Zahn und klingt ab
      schein(g, X, Y, 430, LICHT, .10 + .34 * k); schein(g, X, Y, 210, [244, 236, 255], .10 + .42 * k); rand(g, .72, NACHT); dunst(g, t, H * .62, H * .58, .42, 60); staub(g, t, 12, 11); } },
    { s: 1.05, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 3.35 - .83 * u, L = lage(338 + 46 * u, 420 + 56 * u, W / 2, H / 2, s); male(g, nah, L);
      fluegel(g, L, i => { const an = sanft(.22 + i * .13, .34 + i * .13, q); return an * (.85 + .15 * Math.sin(t * 4.2 + i)) + .5 * an * (1 - sanft(.34 + i * .13, .62 + i * .13, q)); }); augen(g, L, t); rand(g, .5, NACHT); dunst(g, t, H * .74, H * .46, .4, 50); staub(g, t, 18, 17); } },
    { s: 1.05, ein: 'dunkel', male(g, t, u) { const z = 1.34 - .03 * u, L = lage(768, 52, W + 6, 0, z), k = puls(t); himmel(g, GANZ_H); links(g, ganz, L); fluegelGanz(g, L, i => 1 + .18 * Math.sin(t * 3.1 + i * 1.3));
      const [zx, zy] = L.p(186, 112); schein(g, zx, zy, 250, LICHT, .16 + .05 * Math.sin(t * 3));
      for (const a of AUGEN_GANZ) { const [X, Y] = L.p(a.x, a.y), R = 5.4 * z; setze(g, L, [a.m], X, Y, R, -.10); schein(g, X, Y, R * 4, LICHT, .42 * k); schein(g, X, Y, R * 1.1, KERN, .28 * k, .75); faeden(g, X, Y, a.s, R * 1.3, t, .8 * k, -.10); }
      seite(g, W * .5, .5, NACHT); rand(g, .3, NACHT); dunst(g, t, H * .62, H * .56, .42, 40, GRAU); dunst(g, t + 5, H * .74, H * .42, .5, 70); staub(g, t, 20, 23); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_ZAHNFEE: Intro = { id: 'zahnfee', lade: () => fertig ??= mitAuftritt(baue(), 'zahnfee', FEE_AUGEN), frei: () => { auftrittFrei('zahnfee'); fertig = undefined; } };
