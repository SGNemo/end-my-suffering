/** Hans mein Igel: 1 ganz nah an seinem Kleid entlang, im Dunkeln glüht ein Stachel nach dem anderen an der Kante auf, 2 harter Schnitt auf seine Augen, 3 langsam zurück, bis er dich über die Hand hinweg ansieht, 4 kurz die ganze Figur auf dem Ast, geduckt, 5 der Dornenwald: Erst sieht man nur Laternen und Augen, dann beginnt er zu spielen und Hinter ihm glimmt der Wald auf, die Glut läuft einmal durch alle Stacheln, dann der Name.
 *  Die drei Bilder stammen vom Auftraggeber und bleiben unverändert, nur die Augen sind unsere (Orte in AUGEN, in Bildpunkten einer 768 breiten Vorlage). Die glühenden Kanten sind eine eigene Ebene aus dem Orange der Vorlage. */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, feiner, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [255, 104, 26], KERN: RGB = [255, 214, 140], NEBEL: RGB = [92, 58, 44], KALT: RGB = [40, 46, 66], NACHT: RGB = [5, 4, 7], FARBE: [number, number, number] = [1, .46, .10];
export const HANS_AUGEN = augenart({ iris: irisAus('#ff6a1c', '#ffd050'), pupille: 'oval', form: { hoch: .74, schraeg: .16, wimpern: .55, braue: 1.2 }, haut: { licht: '#d6cac4', schatten: '#7c6a70', tief: '#141014', glut: '#ff7a2c' }, weiss: { oben: '#6a5c66', unten: '#f4eeec' }, haar: { dunkel: '#060608', bahn: '#121217', hell: '#3a3a46', kante: '#ff8a4a' }, frisur: 'straehnen', schimmer: '#a0481c', licht: ['#fff0d2', '#ff9a40', '#ff5a10'] });
/** Iris (Mitte, Halbmesser, Seite, Neigung) und die Öffnung zwischen den Lidern. */
interface Auge { x: number; y: number; R: number; s: 1 | -1; w: number; m: P[] }
const AUGEN: Auge[] = [{ x: 437.5, y: 560.4, R: 16.2, s: 1, w: -.10, m: [[409.5, 578], [411, 573], [415, 568.5], [421, 565.6], [437, 561.2], [453, 557.6], [462.6, 556.4], [462.4, 568], [457, 574.6], [449, 579], [437, 581], [420, 580.8]] }];
const AUGEN_GANZ: Auge[] = [
  { x: 258.4, y: 384.4, R: 6, s: -1, w: .12, m: [[246.5, 383], [252, 383.2], [258, 384], [264, 386.2], [268, 388.8], [264, 390.4], [258, 391.2], [252, 390.2], [248.4, 387]] },
  { x: 308.8, y: 377.2, R: 6, s: 1, w: -.25, m: [[295, 385.8], [297, 382.6], [302, 379.8], [309, 376.8], [315, 375], [317, 375.4], [316.4, 380.4], [313, 383.8], [306, 386], [299, 386.6]] }];
const AUGEN_WALD: Auge[] = [   // Bildpunkte einer 2048 breiten Vorlage
  { x: 1233.6, y: 250.4, R: 4.3, s: -1, w: .16, m: [[1226, 249.6], [1230, 248.5], [1236, 248.2], [1239.6, 251], [1236, 253], [1231.4, 253.8], [1228, 252.4]] },
  { x: 1266.6, y: 239.8, R: 5.2, s: 1, w: -.3, m: [[1257.6, 245.6], [1261.6, 240.8], [1268, 236.8], [1272, 236], [1273, 239], [1270, 243], [1265, 245], [1260, 246.2]] }];
/** Die drei Laternen im Dornenwald: Ort der Flamme und Größe. */
const LATERNEN = [[489, 388, 1.25], [976, 333, .8], [1719, 266, .95]] as const;
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
/** Nur die orangen Kanten der Stacheln, scharf und als weicher Schein. `x0` bis `x1`: Dort wandert die Glut gerade durch (Bildpunkte der Vorlage). */
function kanten(b: HTMLImageElement, breite = 768, wo?: (x: number, y: number) => number): { dunkel: (g: Ctx, L: Lage, k: number) => void; glueht: (g: Ctx, L: Lage, k: number, mitte?: number, weit?: number) => void } {
  const Q = 1, w = breite * Q, h = Math.round(breite * b.height / b.width), [c, o] = blatt(w, h), [d, p] = blatt(w, h); o.drawImage(b, 0, 0, w, h); const D = o.getImageData(0, 0, w, h), a = D.data, E = p.createImageData(w, h), e = E.data;
  for (let i = 0; i < a.length; i += 4) { const k = sanft(46, 120, a[i]! - a[i + 2]!) * sanft(110, 190, a[i]!) * sanft(8, 40, a[i]! - a[i + 1]!) * (wo ? wo(i / 4 % w, Math.floor(i / 4 / w)) : 1); a[i + 3] = 255 * k; e[i] = 12; e[i + 1] = 9; e[i + 2] = 12; e[i + 3] = 235 * Math.min(1, k * 1.6); }
  o.putImageData(D, 0, 0); p.putImageData(E, 0, 0); const [q, v] = blatt(w, h); v.filter = 'blur(9px)'; v.drawImage(c, 0, 0); v.filter = 'none'; v.globalCompositeOperation = 'lighter'; v.drawImage(c, 0, 0); const [z, y] = blatt(w, h);
  const setz = (g: Ctx, L: Lage, B: HTMLCanvasElement) => { const [X, Y] = L.p(0, 0); g.drawImage(B, X, Y, breite * L.s, h * L.s); };
  return { dunkel: (g, L, k) => { if (k <= 0) return; g.save(); g.globalAlpha = Math.min(1, k); setz(g, L, d); g.restore(); },
    glueht: (g, L, k, mitte, weit = 160) => { if (k <= 0) return; let B = q; if (mitte !== undefined) { y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, w, h); y.drawImage(q, 0, 0); y.globalCompositeOperation = 'destination-in'; const m = y.createLinearGradient(mitte - weit, 0, mitte + weit, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.5, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = m; y.fillRect(0, 0, w, h); B = z; } g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, k); setz(g, L, B); g.restore(); } };
}
async function baue(): Promise<Einstellung[]> {
  const [nah, ganz, wald] = await Promise.all([ladeBild(BILD['p_intro_hans_nah']!), ladeBild(BILD['p_intro_hans_ganz']!), ladeBild(BILD['p_intro_hans_auftritt']!)]); feiner.set(wald, wald.width / 2048); for (const b of [nah, ganz]) feiner.set(b, b.width / 768);
  const film = new Augenfilm(1920, 560, false, HANS_AUGEN), faden = new Augenfilm(64, 64, true, HANS_AUGEN), [streif, so] = blatt(1920, 560), kn = kanten(nah), kg = kanten(ganz), /* nur das Stachelkleid, nicht der glimmende Wald davor */ kw = kanten(wald, 2048, (x, y) => sanft(1180, 1215, x) * sanft(1660, 1620, x) * sanft(840, 780, y) * (y > 230 ? sanft(1330, 1400, x) : 1)), puls = (t: number) => .88 + .12 * Math.sin(t * 2.7);
  // Unsere Iris, einmal gemalt, oben im Schatten des Lids
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', HANS_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .4); v.addColorStop(0, 'rgba(36,10,2,.62)'); v.addColorStop(1, 'rgba(36,10,2,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); }
  const augen = (g: Ctx, L: Lage, t: number, A: Auge[], stark: number) => { for (const a of A) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore();
    schein(g, X, Y, R * 3.6, LICHT, .40 * k * stark); schein(g, X, Y, R * 1.1, KERN, .20 * k * stark, .7);
    g.save(); g.translate(X + a.s * R * .7, Y); faden.faeden(g, { zu: 0, x: -a.s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, k * .7 * stark, FARBE, 0, 56, [{ x: 0, y: 0, s: a.s, R: R * 1.15 }]); g.restore(); } };
  const funken = (g: Ctx, t: number, n: number, seed: number, k = .7) => glut(g, t, n, 3.0, seed, k, [255, 120, 40], '#ffdca8');
  const leer = (g: Ctx) => { g.fillStyle = '#050407'; g.fillRect(0, 0, W, H); };
  /** Nahaufnahme: Ist sie schmaler als der Schirm, laufen ihre Seiten in die Farben des Rands aus. */
  const setze = (g: Ctx, L: Lage) => { leer(g); if (L.x <= 0 && L.x + 768 * L.s >= W) male(g, nah, L); else { seiten(g, nah, L, 90); breit(g, nah, L, 90); } };
  return [
    { s: 1.25, ein: 'dunkel', male(g, t, u) { const L = lage(300 + 60 * u, 250 + 20 * u, W / 2, H / 2, 3.1 - .12 * u); setze(g, L); kn.dunkel(g, L, 1); g.fillStyle = 'rgba(4,3,7,.40)'; g.fillRect(0, 0, W, H); const z = 40 + 640 * sanft(.02, .98, u); kn.glueht(g, L, 1, z, 170); kn.glueht(g, L, .34 * sanft(.1, 1, u)); rand(g, .72, NACHT); nebel(g, t, H * .74, H * .46, .34, 38, KALT); funken(g, t, 8, 31, .5); } },
    { s: 1.0, ein: 'schnitt', male(g, t, u) { void t; const an = sanft(.0, .5, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); } },
    { s: 1.45, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 3.0 * Math.pow(1.42 / 3.0, u), L = lage(432 - 60 * u, 560 - 40 * u, W / 2, H / 2 - 20 * u, s); setze(g, L); kn.glueht(g, L, .22 * puls(t)); augen(g, L, t, AUGEN, .6 + .4 * sanft(.2, .7, q)); rand(g, .46, NACHT); nebel(g, t, H * .74, H * .46, .4, 42, NEBEL); funken(g, t, 12, 17); } },
    { s: 1.25, ein: 'dunkel', male(g, t, u) { const z = .86 + .022 * u, L = lage(390, 610, W * .5, H / 2 + 10, z), auf = sanft(.02, .5, u), fl = (.94 + .06 * Math.sin(t * 5.1)) * (.35 + .65 * auf); leer(g); seiten(g, ganz, L, 70); breit(g, ganz, L, 70);
      // Hinter ihm glimmt der Wald auf, wie von einem Meiler
      const [fx, fy] = L.p(180, 800), [hx, hy] = L.p(640, 830); schein(g, fx, fy, 420, LICHT, .26 * fl); schein(g, hx, hy, 340, LICHT, .24 * fl); kg.dunkel(g, L, .8 * (1 - auf)); kg.glueht(g, L, .30 * auf * puls(t)); const w = (u - .15) / .8; if (w > 0 && w < 1.2) kg.glueht(g, L, 1, 60 + 700 * w, 130); augen(g, L, t, AUGEN_GANZ, .85);
      rand(g, .3, NACHT); nebel(g, t, H * .74, H * .38, .5, 34, NEBEL); nebel(g, t + 5, H * .86, H * .28, .5, 54, KALT); funken(g, t, 18, 23, .8 * (.4 + .6 * auf)); } },
    { s: 2.5, ein: 'weich', kurz: { s: 1.5, ab: .45 }, male(g, t, u) { const z = .965 + .035 * sanft(0, 1, u), L = lage(1090, 560, W * .53, H * .49, z), auf = sanft(.10, .52, u); leer(g); male(g, wald, L);
      // Bevor er spielt, ist es Nacht: nur Laternen und Augen
      g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(20,16,30,${.88 * (1 - auf)})`; g.fillRect(0, 0, W, H); g.restore();
      LATERNEN.forEach(([x, y, k], i) => { const [X, Y] = L.p(x, y), f = (.84 + .10 * Math.sin(t * 7.3 + i * 2.1) + .06 * Math.sin(t * 17.9 + i * 5)) * sanft(.0, .10, u - .03 * i); schein(g, X, Y, 230 * k * z, [255, 168, 78], .42 * f); schein(g, X, Y, 46 * k * z, KERN, .70 * f, .8); });
      // Der Wald glüht im Takt seines Atems auf, die Glut läuft einmal durchs ganze Kleid
      const atem = .82 + .18 * Math.sin(t * 3.1), [fx, fy] = L.p(1085, 470); schein(g, fx, fy, 520, LICHT, .26 * auf * atem); kw.glueht(g, L, .34 * auf * puls(t)); const w = (u - .24) / .42; if (w > 0 && w < 1.25) kw.glueht(g, L, 1, 1180 + 460 * w, 130); augen(g, L, t, AUGEN_WALD, 1);
      seite(g, W * .46, .5, NACHT); rand(g, .34, NACHT); nebel(g, t, H * .78, H * .34, .42, 34, NEBEL); nebel(g, t + 5, H * .88, H * .26, .45, 54, KALT); funken(g, t, 20, 23, .75 * (.3 + .7 * auf)); name(g, '', 'Hans mein Igel', sanft(.42, .62, u), [255, 120, 40], '#f4e6d8'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_HANS: Intro = { id: 'hans', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
