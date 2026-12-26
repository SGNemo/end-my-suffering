/** Rumpelstilzchen: 1 Augen glimmen auf (unsere gemalten Augen in Gelb), 2 harter Schnitt auf die Finger mit dem gespannten Goldfaden, 3 langsam nach außen, 4 am Spinnrad mit Namen (Querformat, ein Glanz läuft durch die Fäden).
 *  Beide Bilder stammen von der Person und bleiben unverändert, nur die Augen sind unsere (Orte in AUGEN, in Bildpunkten der Vorlage). Das Leuchten des Fadens ist aus der Vorlage gerechnet, die ziehenden Goldfäden sind eine eigene Ebene. */
import { sfx } from './audio.ts';
import { BILD } from './assets.ts'; import { auftrittFrei, mitAuftritt } from './auftritte.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, glut, ladeBild, lage, male, nebel, rand, sanft, schein, seite, zf } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type Bild = HTMLImageElement; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [255, 206, 30], KERN: RGB = [255, 246, 170], NEBEL: RGB = [150, 112, 34], NACHT: RGB = [5, 4, 3], FARBE: [number, number, number] = [1, .84, .16];
interface Auge { x: number; y: number; R: number; s: 1 | -1; /** Neigung der Iris. */ w: number; /** Linie zwischen den Augenwinkeln: darauf beginnen die Lichtfäden, am Rand der Iris. */ n: number; /** Drehung der Lichtfäden. */ f: number; /** Öffnung zwischen den Lidern. */ m: P[] }
const AUGEN: Auge[] = [
  { x: 282.4, y: 609.5, R: 16.5, s: -1, w: -.39, n: -.18, f: -.55, m: [[257.5, 613.7], [265.8, 610], [278.3, 605.8], [291.7, 604.3], [300.3, 605], [300.7, 608.3], [295.8, 615], [286.7, 620.8], [275, 625], [260, 626.2], [258, 625.8]] },
  { x: 433.3, y: 542, R: 15, s: 1, w: -.39, n: -.68, f: -.2, m: [[410, 562.5], [420, 550], [430.3, 540], [441.7, 533.3], [452.5, 525.8], [456.3, 525], [455.8, 532.5], [450.8, 541.7], [442.5, 550], [431.7, 555.8], [420, 560]] }];
const AUGEN_GANZ: Auge[] = [ // Querformat, 1920 breit
  { x: 1138, y: 270.5, R: 7, s: -1, w: -.3, n: -.2, f: -.5, m: [[1123, 270], [1132, 265], [1143, 262], [1149, 264], [1147, 272], [1140, 279], [1131, 279]] },
  { x: 1181, y: 237, R: 9, s: 1, w: -.5, n: -.6, f: -.2, m: [[1166, 247], [1172, 236], [1181, 229], [1191, 226], [1192, 234], [1186, 244], [1176, 249]] }];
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

/** Die Goldfäden der Vorlage selbst: nur ihre hellen Bildpunkte, ein Glanz läuft von links nach rechts durch sie hindurch. */
function goldlauf(b: Bild): (g: Ctx, L: Lage, t: number, k: number) => void {
  const [c, o] = blatt(960, 540), [e, m] = blatt(960, 540); o.drawImage(b, 0, 0, 960, 540); const d = o.getImageData(0, 0, 960, 540), a = d.data; for (let i = 0; i < a.length; i += 4) a[i + 3] = 255 * sanft(205, 245, a[i]!) * sanft(150, 195, a[i + 1]!) * (1 - sanft(150, 215, a[i + 2]!)); o.putImageData(d, 0, 0);
  return (g, L, t, k) => { const x = (t * 560) % 1500 - 270; m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, 960, 540); m.drawImage(c, 0, 0); m.filter = 'blur(3px)'; m.globalCompositeOperation = 'lighter'; m.drawImage(c, 0, 0); m.filter = 'none'; const v = m.createLinearGradient(x - 260, 0, x + 260, 90); for (const [q, w] of [[0, .22], [.4, .5], [.5, 1], [.6, .5], [1, .22]] as const) v.addColorStop(q, `rgba(0,0,0,${w})`); m.globalCompositeOperation = 'destination-in'; m.fillStyle = v; m.fillRect(0, 0, 960, 540); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; g.drawImage(e, L.x, L.y, 1920 * L.s, 1080 * L.s); g.restore(); };
}

async function baue(): Promise<Einstellung[]> {
  const [nah, ganz] = await Promise.all(['nah', 'ganz'].map(n => ladeBild(BILD['p_intro_rumpel_' + n]!))) as [Bild, Bild], film = new Augenfilm(1920, 560, false, RUMPEL_AUGEN), faden = new Augenfilm(64, 64, true, RUMPEL_AUGEN), [streif, so] = blatt(1920, 560);
  const lauf = goldlauf(ganz), spann = fadenlicht(nah, SPANN), haengt = fadenlicht(nah, HAENGT), puls = (t: number) => .8 + .2 * Math.sin(t * 4.2);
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
    { s: 1.05, ein: 'dunkel', ton: sfx.spinnen, male(g, t, u) { const L = lage(1190, 400, W * .70, H * .40, 1.10 + .035 * u), k = puls(t); g.fillStyle = 'rgb(5,4,3)'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(ganz, Math.min(0, L.x), L.y, 1920 * L.s, 1080 * L.s);
      lauf(g, L, t, .85); augen(g, L, t, AUGEN_GANZ, .9); { const [X, Y] = L.p(1080, 800); schein(g, X, Y, 420, LICHT, .13 * k); }
      seite(g, W * .52, .88, NACHT); rand(g, .55, NACHT); dunst(g, t, H * .70, H * .46, .34, 46); goldfaeden(g, t, 7, 63, .8, [L.p(1190, 0)[0], L.p(0, 520)[1], 360, 640]); funken(g, t, 26, 23); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_RUMPEL: Intro = { id: 'rumpel', lade: () => fertig ??= mitAuftritt(baue(), 'rumpel', RUMPEL_AUGEN), frei: () => { auftrittFrei('rumpel'); fertig = undefined; } };
