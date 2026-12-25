/** Der Geist im Glas: 1 seine Augen gehen auf (unsere gemalten Augen), 2 harter Schnitt auf die Flasche am Boden, der Korken liegt daneben, die Kamera steigt mit dem Rauch nach oben, 3 er stützt das Kinn auf die Hand und sieht dich an, 4 ganze Figur über der Flasche, dann der Name.
 *  Beide Bilder stammen vom Auftraggeber und bleiben unverändert (`tools/art/geist/bilder.py`), nur die Augen sind unsere (Orte in AUGEN, in Bildpunkten einer 768 breiten Vorlage). */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, SCHRIFT, W, breit, feiner, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [138, 74, 255], KERN: RGB = [226, 204, 255], GLAS: RGB = [70, 210, 140], NEBEL: RGB = [82, 62, 128], NACHT: RGB = [4, 2, 10], FARBE: [number, number, number] = [.56, .30, 1];
export const GEIST_AUGEN = augenart({ iris: irisAus('#9a5cff', '#f0d8ff'), pupille: 'schlitz', form: { hoch: .66, schraeg: .12, wimpern: .55, braue: .9 }, haut: { licht: '#cfc6d6', schatten: '#5d5270', tief: '#120c1e', glut: '#7a48ff' }, weiss: { oben: '#4c4468', unten: '#e6e2f6' }, haar: { dunkel: '#050409', bahn: '#0f0d17', hell: '#2c2838', kante: '#9a78ff' }, frisur: 'straehnen', schimmer: '#5a34b0', licht: ['#f4ecff', '#b48cff', '#6a30ff'] });
/** Iris (Mitte, Halbmesser, Seite, Neigung) und die Öffnung zwischen den Lidern. */
interface Auge { x: number; y: number; R: number; s: 1 | -1; w: number; m: P[] }
const AUGEN: Auge[] = [
  { x: 270.4, y: 532.4, R: 14.2, s: -1, w: .04, m: [[238, 538], [250, 535.2], [262, 533.2], [275, 532.6], [285, 534.2], [291, 538.4], [285, 541], [275, 545], [265, 547.6], [255, 548.2], [247, 545.4], [241, 541]] },
  { x: 397.4, y: 498.8, R: 16, s: 1, w: -.2, m: [[362.4, 520], [370, 511.6], [381, 504.6], [392, 500.6], [405, 497], [415, 495], [425, 496.2], [420, 503], [411, 510], [400, 514.4], [385, 518], [370, 520.4]] }];
const AUGEN_GANZ: Auge[] = [
  { x: 369.4, y: 220.8, R: 4.6, s: -1, w: -.2, m: [[361, 224], [365, 221.4], [370, 219.6], [374, 219.8], [377, 220.6], [373, 222], [369, 224.2], [364, 224.9]] },
  { x: 405, y: 210.8, R: 5, s: 1, w: -.2, m: [[397, 215], [400, 211.6], [405, 209.6], [411, 209.4], [411, 211], [407, 213.6], [402, 215]] }];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
async function baue(): Promise<Einstellung[]> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_geist_nah']!), ladeBild(BILD['p_intro_geist_ganz']!)]); for (const b of [nah, ganz]) feiner.set(b, b.width / 768);
  const film = new Augenfilm(1920, 560, false, GEIST_AUGEN), faden = new Augenfilm(64, 64, true, GEIST_AUGEN), [streif, so] = blatt(1920, 560), puls = (t: number) => .86 + .14 * Math.sin(t * 2.3);
  // Unsere Iris, einmal gemalt, oben im Schatten des Lids
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', GEIST_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .4); v.addColorStop(0, 'rgba(22,8,52,.60)'); v.addColorStop(1, 'rgba(22,8,52,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); }
  const augen = (g: Ctx, L: Lage, t: number, A: Auge[], stark: number) => { for (const a of A) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore();
    schein(g, X, Y + R * .3, R * 3.2, LICHT, .46 * k * stark); schein(g, X, Y + R * .3, R * 1.0, KERN, .24 * k * stark, .7);
    g.save(); g.translate(X + a.s * R * .7, Y); faden.faeden(g, { zu: 0, x: -a.s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, k * .6 * stark, FARBE, 0, 56, [{ x: 0, y: 0, s: a.s, R: R * 1.15 }]); g.restore(); } };
  const dunst = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, NEBEL), funken = (g: Ctx, t: number, n: number, seed: number, k = .7) => glut(g, t, n, 2.6, seed, k, [150, 100, 255], '#efe6ff');
  const leer = (g: Ctx) => { g.fillStyle = '#030208'; g.fillRect(0, 0, W, H); };
  /** Nahaufnahme: Ist sie schmaler als der Schirm, laufen ihre Seiten in die Farben des Rands aus. */
  const setze = (g: Ctx, b: HTMLImageElement, L: Lage) => { leer(g); if (L.x <= 0 && L.x + 768 * L.s >= W) male(g, b, L); else { seiten(g, b, L, 90); breit(g, b, L, 90); } };
  /** Rauchfäden aus der Flasche: weiche Bahnen, die sich winden und nach oben breiter werden. */
  const [zart, zg] = blatt(W / 4, H / 4), faeden = (g: Ctx, L: Lage, t: number, k: number) => { zg.clearRect(0, 0, W / 4, H / 4); zg.save(); zg.scale(.25, .25); zg.globalCompositeOperation = 'lighter'; const o = L.p(384, 854)[1], u0 = L.p(384, 1184)[1];
    for (let i = 0; i < 5; i++) { const f = (q: number): P => L.p(384 + (Math.sin(q * 7 - t * 1.5 + i * 1.3) * 26 + (i - 2) * 9) * (.25 + 1.6 * q), 1184 - 330 * q), M = 30, an: P[] = [], ab: P[] = []; for (let j = 0; j <= M; j++) { const q = j / M, [x, y] = f(q), [X, Y] = f(q + .01), l = Math.hypot(X - x, Y - y) || 1, w = (2 + 15 * q) * L.s; an.push([x + (Y - y) / l * w, y - (X - x) / l * w]); ab.unshift([x - (Y - y) / l * w, y + (X - x) / l * w]); }
      const v = zg.createLinearGradient(0, u0, 0, o); for (const [q, a] of [[0, .5], [.35, 1], [.7, .6], [1, 0]] as const) v.addColorStop(q, `rgba(120,84,220,${.17 * k * a})`); zg.fillStyle = v; zg.beginPath(); for (const p of [...an, ...ab]) zg.lineTo(...p); zg.closePath(); zg.fill(); }
    zg.restore(); g.save(); g.globalCompositeOperation = 'lighter'; g.filter = 'blur(9px)'; g.drawImage(zart, 0, 0, W, H); g.restore(); };
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); void t; } },
    // Die Flasche steht offen da. Aus ihr kommt etwas, und die Kamera folgt ihm
    { s: 1.5, ein: 'schnitt', male(g, t, q) { const u = sanft(.12, 1, q), L = lage(388, 1196 - 220 * u, W / 2, H / 2 + 60, 3.1 - .55 * u); setze(g, ganz, L); const [x, y] = L.p(384, 1244), f = puls(t * 2); schein(g, x, y, 420, GLAS, .20 * f); schein(g, x, y - 90, 240, LICHT, .34 * f * sanft(0, .3, q)); faeden(g, L, t, .5 + .5 * sanft(0, .4, q)); rand(g, .7, NACHT); dunst(g, t, H * .74, H * .46, .42, 54); funken(g, t, 10, 11, .5); } },
    { s: 1.35, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), L = lage(352 + 20 * u, 520 + 60 * u, W / 2, H / 2 - 20 * u, 2.5 * Math.pow(1.5 / 2.5, u)); setze(g, nah, L); augen(g, L, t, AUGEN, .55 + .45 * sanft(.15, .6, q)); rand(g, .46, NACHT); dunst(g, t, H * .74, H * .46, .40, 46); funken(g, t, 12, 17, .5); } },
    { s: 2.0, ein: 'dunkel', kurz: { s: 1.35, ab: .5 }, male(g, t, u) { const L = lage(384, 700, W * .69, H / 2, .80 + .02 * u), auf = sanft(.08, .34, u); leer(g); seiten(g, ganz, L, 70); breit(g, ganz, L, 70);
      const [fx, fy] = L.p(384, 1244); schein(g, fx, fy, 170, GLAS, .22 * puls(t * 2)); schein(g, fx, fy - 150, 420, LICHT, .16 + .16 * auf); faeden(g, L, t, .9 * auf); augen(g, L, t, AUGEN_GANZ, .9);
      seite(g, W * .56, .74, NACHT); rand(g, .3, NACHT); dunst(g, t, H * .72, H * .38, .5, 36); dunst(g, t + 5, H * .84, H * .28, .5, 58); funken(g, t, 16, 23, .6 * (.4 + .6 * auf));
      const k = sanft(.40, .60, u); name(g, '', 'Der Geist', k, [140, 90, 255], '#ece4fb'); const m = sanft(.50, .70, u); if (m > 0) { g.save(); g.globalAlpha = m; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.shadowColor = 'rgba(70,210,140,.6)'; g.shadowBlur = 26; g.fillStyle = '#9fe6c4'; g.font = `62px ${SCHRIFT}`; g.fillText('im Glas', 150, 716); g.restore(); } } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_GEIST: Intro = { id: 'geist', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
