/** Rumpelstilzchen: 1 Augen glimmen auf (unsere gemalten Augen in Gelb), 2 harter Schnitt auf die Finger mit dem gespannten Goldfaden, 3 langsam nach außen, 4 am Spinnrad mit Namen.
 *  Beide Bilder stammen von der Person und bleiben unverändert, nur die Augen sind unsere (Orte in AUGEN, in Bildpunkten der Vorlage). Das Leuchten des Fadens ist aus der Vorlage gerechnet, die ziehenden Goldfäden sind eine eigene Ebene. */
import { sfx } from './audio.ts';
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, zf } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type Bild = HTMLImageElement; type RGB = readonly [number, number, number];
const ECKE: P = [30, 100], NABE: P = [391, 530]; // linke obere Ecke der zerlegten Bilder und Mitte des Rads in der Vorlage
const TAU = Math.PI * 2, LICHT: RGB = [255, 206, 30], KERN: RGB = [255, 246, 170], NEBEL: RGB = [150, 112, 34], NACHT: RGB = [5, 4, 3], FARBE: [number, number, number] = [1, .84, .16];
interface Auge { x: number; y: number; R: number; s: 1 | -1; /** Neigung der Iris. */ w: number; /** Linie zwischen den Augenwinkeln: darauf beginnen die Lichtfäden, am Rand der Iris. */ n: number; /** Drehung der Lichtfäden. */ f: number; /** Öffnung zwischen den Lidern. */ m: P[] }
const AUGEN: Auge[] = [
  { x: 282.7, y: 604.5, R: 16.5, s: -1, w: -.39, n: -.18, f: -.55, m: [[257.5, 613.7], [265.8, 610], [278.3, 605.8], [291.7, 604.3], [300.3, 605], [300.7, 608.3], [295.8, 615], [286.7, 620.8], [275, 625], [260, 626.2], [258, 625.8]] },
  { x: 433.3, y: 542, R: 15, s: 1, w: -.39, n: -.68, f: -.2, m: [[410, 562.5], [420, 550], [430.3, 540], [441.7, 533.3], [452.5, 525.8], [456.3, 525], [455.8, 532.5], [450.8, 541.7], [442.5, 550], [431.7, 555.8], [420, 560]] }];
const AUGEN_GANZ: Auge[] = [
  { x: 393.6, y: 441.5, R: 5.4, s: -1, w: -.6, n: -.5, f: -.8, m: [[389, 440.6], [393, 439.4], [397.4, 439], [396.6, 442.4], [393, 445.6], [390.6, 446.4], [390.4, 443.4]] },
  { x: 425.6, y: 407.2, R: 6, s: 1, w: -.6, n: -.9, f: -.3, m: [[420.6, 408.4], [424.6, 405.2], [430.4, 401.8], [431, 404.6], [429, 409.6], [425.6, 413], [422.4, 411.6]] }];
/** Der gespannte Faden und die herabhängenden Enden in der Nahaufnahme. */
const SPANN: P[][] = [[[250, 1090], [310, 1093], [370, 1084], [450, 1092], [530, 1101]], [[262, 1012], [300, 1044], [335, 1070], [370, 1084]]], HAENGT: P[][] = [[[265, 1040], [270, 1150], [272, 1280]], [[518, 1040], [508, 1130], [496, 1280]], [[16, 1010], [24, 1070], [43, 1100], [45, 1280]], [[768, 960], [720, 947], [698, 975], [694, 1130], [680, 1280]]];
export const RUMPEL_AUGEN = augenart({ iris: irisAus('#ffdc00', '#8a9a2a'), pupille: 'schlitz', falten: .55, form: { hoch: .86, schraeg: .12, wimpern: .35, braue: .7 }, haut: { licht: '#b08468', schatten: '#59402f', tief: '#20130f', glut: '#d8961e' }, weiss: { oben: '#4a4020', unten: '#e6dca8' }, haar: { dunkel: '#1d1808', bahn: '#4a3f17', hell: '#9a8436', kante: '#ffe487' }, frisur: 'straehnen', schimmer: '#a87a1c', licht: ['#fffbd0', '#ffe03c', '#ffae00'] });
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };

/** Leuchten entlang der Fäden in der Vorlage: nur ihre eigenen hellen Bildpunkte, einmal scharf, einmal weich. */
function fadenlicht(b: Bild, Z: P[][]): (g: Ctx, L: Lage, k: number) => void {
  const [c, o] = blatt(b.width, b.height), [, n] = blatt(b.width, b.height), [q, v] = blatt(b.width, b.height); n.lineWidth = 13; n.lineCap = n.lineJoin = 'round'; n.strokeStyle = '#fff'; for (const z of Z) { n.beginPath(); z.forEach(p => n.lineTo(...p)); n.stroke(); }
  o.drawImage(b, 0, 0); const d = o.getImageData(0, 0, b.width, b.height), a = d.data, M = n.getImageData(0, 0, b.width, b.height).data; for (let i = 0; i < a.length; i += 4) a[i + 3] = M[i + 3]! * sanft(165, 235, a[i]!) * sanft(110, 170, a[i + 1]!); o.putImageData(d, 0, 0); v.filter = 'blur(7px)'; v.drawImage(c, 0, 0); v.drawImage(c, 0, 0);
  return (g, L, k) => { g.save(); g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; for (const [e, s] of [[c, .7], [q, 1]] as const) { g.globalAlpha = Math.min(1, s * k); g.drawImage(e, L.x, L.y, b.width * L.s, b.height * L.s); } g.restore(); };
}
/** Goldfäden, die langsam als eigene Ebene durchs Bild ziehen: dünn, geschwungen, an den Enden auslaufend, ein Glanz wandert darauf entlang. frei: Stelle, die sie nicht verdecken (Mitte und Halbachsen). */
let ebene: [HTMLCanvasElement, Ctx] | undefined;
function goldfaeden(g: Ctx, t: number, n: number, seed: number, k: number, frei?: readonly [number, number, number, number]): void {
  const [c, o] = ebene ??= blatt(W, H); o.clearRect(0, 0, W, H); o.lineJoin = 'round';
  for (let i = 0; i < n; i++) { const r = (j: number) => zf(i + 1, seed + j), lang = 700 + 900 * r(0), x0 = ((r(1) * 1.3 + t * (.022 + .03 * r(2))) % 1.3 - .3) * (W + lang) - lang * .2, y0 = H * (.06 + .88 * (i + r(3)) / n), a = -.35 + .7 * r(4), hub = 60 + 130 * r(5), N = 60, glanz = (r(6) + t * .35) % 1.4 - .2, d = 1.6 + 1.2 * r(8), cs = Math.cos(a), sn = Math.sin(a);
    o.beginPath(); for (let j = 0; j <= N; j++) { const u = j / N; o.lineTo(x0 + cs * lang * u + 26 * Math.sin(u * 7 + t * .8 + i), y0 + sn * lang * u + hub * Math.sin(u * (3 + 3 * r(7)) + t * .7 + i * 2)); }
    for (const [w, f, al, gl] of [[d * 5, '255,170,20', .05, .12], [d, '255,206,70', .34, .5], [d * .45, '255,248,200', .15, .8]] as const) { const v = o.createLinearGradient(x0, y0, x0 + cs * lang, y0 + sn * lang); for (let j = 0; j <= 24; j++) { const u = j / 24; v.addColorStop(u, `rgba(${f},${(al + gl * Math.exp(-(((u - glanz) / .10) ** 2))) * Math.abs(Math.sin(Math.PI * u)) ** .8})`); } o.lineWidth = w; o.strokeStyle = v; o.stroke(); } }
  if (frei) { const [x, y, rx, ry] = frei; o.save(); o.globalCompositeOperation = 'destination-out'; o.translate(x, y); o.scale(rx, ry); const v = o.createRadialGradient(0, 0, 0, 0, 0, 1); v.addColorStop(0, '#000'); v.addColorStop(.72, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = v; o.fillRect(-1, -1, 2, 2); o.restore(); }
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; g.drawImage(c, 0, 0); g.restore();
}
/** Neben dem Hochformat: ruhiger Verlauf in den Farben der Vorlage. F: Höhe in der Vorlage und Farbe. */
function grund(g: Ctx, L: Lage, F: readonly (readonly [number, string])[]): void { const v = g.createLinearGradient(0, L.y, 0, L.y + 1280 * L.s); for (const [y, f] of F) v.addColorStop(y / 1280, f); g.fillStyle = v; g.fillRect(0, 0, W, H); }
const GRUND_NAH = [[0, '#0a0906'], [380, '#120d05'], [450, '#4a3408'], [580, '#6b4f0e'], [720, '#33240a'], [900, '#120d06'], [1280, '#080604']] as const, GRUND_GANZ = [[0, '#060706'], [640, '#080a08'], [800, '#1c1606'], [1000, '#1f1806'], [1280, '#0c0904']] as const;

/** Das Spinnrad dreht sich: Speichen und Griffe der Vorlage auf einer eigenen Ebene zwischen dem Rad ohne Speichen und Figur, Haaren und Fäden davor (zerlegt von rad.py). w: Winkel. */
function spinnrad(ganz: Bild, leer: Bild, speichen: Bild, vorn: Bild): (w: number) => HTMLCanvasElement {
  const [c, o] = blatt(ganz.width, ganz.height); o.imageSmoothingQuality = 'high';
  return w => { o.drawImage(ganz, 0, 0); o.drawImage(leer, ...ECKE); o.save(); o.translate(...NABE); o.rotate(w); o.translate(-NABE[0], -NABE[1]); o.drawImage(speichen, ...ECKE); o.restore(); o.drawImage(vorn, ...ECKE); return c; };
}
/** Vorlage rechts bündig, nur ihre linke Kante läuft weich aus. */
function links(g: Ctx, b: HTMLCanvasElement, L: Lage, saum: number): void { const [c, o] = ebene ??= blatt(W, H); o.clearRect(0, 0, W, H); o.imageSmoothingQuality = 'high'; o.drawImage(b, L.x, L.y, b.width * L.s, b.height * L.s); const v = o.createLinearGradient(L.x, 0, L.x + saum, 0); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(.5, 'rgba(0,0,0,.45)'); v.addColorStop(1, '#000'); o.save(); o.globalCompositeOperation = 'destination-in'; o.fillStyle = v; o.fillRect(0, 0, W, H); o.restore(); g.drawImage(c, 0, 0); }

async function baue(): Promise<Einstellung[]> {
  const [nah, ganz, leer, speichen, vorn] = await Promise.all(['nah', 'ganz', 'leer', 'speichen', 'vorn'].map(n => ladeBild(BILD['p_intro_rumpel_' + n]!))) as [Bild, Bild, Bild, Bild, Bild], rad = spinnrad(ganz, leer, speichen, vorn), film = new Augenfilm(1920, 560, false, RUMPEL_AUGEN), faden = new Augenfilm(64, 64, true, RUMPEL_AUGEN), [streif, so] = blatt(1920, 560);
  const spann = fadenlicht(nah, SPANN), haengt = fadenlicht(nah, HAENGT), puls = (t: number) => .8 + .2 * Math.sin(t * 4.2);
  // Unsere Iris, einmal gemalt, oben im Schatten des Lids
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', RUMPEL_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .3); v.addColorStop(0, 'rgba(30,16,2,.5)'); v.addColorStop(.6, 'rgba(30,16,2,.1)'); v.addColorStop(1, 'rgba(30,16,2,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); ig.fillStyle = '#fff'; for (const [x, y, r] of [[-.42, .16, .13], [.42, .36, .09]] as const) { ig.beginPath(); ig.ellipse(x * RI, y * RI, r * RI, r * 1.25 * RI, .3, 0, TAU); ig.fill(); } }
  const augen = (g: Ctx, L: Lage, t: number, A: Auge[], kf = 1) => { for (const a of A) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore(); schein(g, X, Y, R * 3.2, LICHT, .30 * k); schein(g, X, Y + R * .3, R * 1.1, KERN, .28 * k, .7);
    g.save(); g.translate(X + a.s * Math.cos(a.n) * R * .7, Y + a.s * Math.sin(a.n) * R * .7 + R * .15); g.rotate(a.f); faden.faeden(g, { zu: 0, x: -a.s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, k * kf, FARBE, 0, 56, [{ x: 0, y: 0, s: a.s, R: R * 1.15 }]); g.restore(); } };
  const dunst = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, NEBEL), funken = (g: Ctx, t: number, n: number, seed: number, k = .7) => glut(g, t, n, 4, seed, k, LICHT, '#fff2b8');
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); funken(g, t, 7, 5, an * .5); } },
    { s: .75, ein: 'schnitt', ton: sfx.zupf, male(g, t, u) { const L = lage(384, 1066, W / 2, H / 2, 2.62 - .08 * u), k = 1 - sanft(.08, .8, u); g.fillStyle = 'rgb(5,4,3)'; g.fillRect(0, 0, W, H); male(g, nah, L); g.fillStyle = `rgba(5,4,3,${.18 + .1 * (1 - k)})`; g.fillRect(0, 0, W, H);
      // Der eine Akzent: der gespannte Faden leuchtet auf und klingt ab
      haengt(g, L, .25 + .35 * k); spann(g, L, .35 + .9 * k); const [X, Y] = L.p(385, 1086); g.save(); g.translate(X, Y); g.scale(1, .34); g.translate(-X, -Y); schein(g, X, Y, 520, LICHT, .75 * k); g.restore(); rand(g, .75, NACHT); goldfaeden(g, t, 4, 31, .8); funken(g, t, 14, 11); } },
    { s: .95, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 1.55 - .6 * u, L = lage(384, 560 + 132 * u, W / 2, H / 2, s); grund(g, L, GRUND_NAH); breit(g, nah, L, 185 * s); spann(g, L, .22 * puls(t)); augen(g, L, t, AUGEN); rand(g, .8, NACHT); dunst(g, t, H * .56, H * .6, .4, 50); goldfaeden(g, t, 8, 47, .8, [W / 2 + 20, L.p(0, 540)[1], 300 * s, 470 * s]); funken(g, t, 20, 17); } },
    { s: 1.4, ein: 'dunkel', ton: sfx.spinnen, male(g, t, u) { const z = 1 + .02 * u, L = lage(768, 680, W, H / 2, z); grund(g, L, GRUND_GANZ); links(g, rad(.17 * u), L, 170); augen(g, L, t, AUGEN_GANZ, .9);
      seite(g, W * .60, .9, NACHT); rand(g, .5, NACHT); dunst(g, t, H * .66, H * .5, .4, 46); goldfaeden(g, t, 7, 63, .8, [L.p(520, 0)[0], L.p(0, 640)[1], 330 * z, 640 * z]); funken(g, t, 22, 23); name(g, '', 'Rumpelstilzchen', sanft(.10, .42, u), [255, 190, 30], '#fbf0cc'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_RUMPEL: Intro = { id: 'rumpel', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
