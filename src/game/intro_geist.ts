/** Der Geist im Glas: 1 seine Augen gehen auf (unsere gemalten Augen), 2 harter Schnitt auf die Flasche in der Gruft, der Korken liegt daneben, die Kamera steigt mit dem Rauch, der zu ihm wird, 3 er stützt das Kinn auf die Hand und sieht dich an, 4 er schwebt über der Flasche, in den Regalen antworten die anderen Seelen, dann der Name.
 *  Die Bilder stammen vom Auftraggeber und bleiben unverändert (`tools/art/geist/bilder.py`, die Szene zerlegt `auftritt.py` in Gruft und Figur), nur die Augen sind unsere (Orte in AUGEN, in Bildpunkten einer 768 breiten Vorlage; alles aus der Szene in Punkten einer 2000 breiten). */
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
/** In der Szene sind die Augen winzig und leuchten schon: Sie bekommen nur unser Glühen. */
const AUGEN_SZENE: [number, number, 1 | -1][] = [[1230, 207, -1], [1262.5, 190, 1]];
/** Ausschnitt der Figur, der Flaschenhals und die Seelen in den Regalen. */
const ECKE: P = [1030, 0], HALS: P = [1350, 930], FLASCHE: P = [1350, 1010], SEELEN: P[] = [[671, 748], [1032, 772], [1226, 793], [1597, 840], [1862, 708]];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
async function baue(): Promise<Einstellung[]> {
  const [nah, gruft, steigt] = await Promise.all((['nah', 'gruft', 'steigt'] as const).map(n => ladeBild(BILD['p_intro_geist_' + n]!))) as [HTMLImageElement, HTMLImageElement, HTMLImageElement]; feiner.set(nah, nah.width / 768); feiner.set(gruft, gruft.width / 2000);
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
  /** Er schwebt: Der Körper treibt, Haar und Rauch wehen, unten hängt der Rauch fest im Flaschenhals. `auf` 0 bis 1: Er quillt heraus. */
  const [weht, wg] = blatt(steigt.width, steigt.height), schwebt = (g: Ctx, L: Lage, t: number, auf: number) => { if (auf <= 0) return; const F = gruft.width / 2000, B = steigt.width, T = steigt.height; wg.clearRect(0, 0, B, T);
    for (let y = 0; y < T; y += 3) { const v = y / F, fest = Math.min(1, Math.max(0, (925 - v) / 260)), rauch = Math.max(0, Math.min(1, (v - 640) / 130)) * fest, haar = Math.max(0, 1 - v / 170), n = Math.min(3, T - y); wg.drawImage(steigt, 0, y, B, n, F * (6 * fest * Math.sin(t * .95) + 7 * rauch * Math.sin(v * .022 - t * 2.6) + 4 * haar * Math.sin(v * .035 + t * 2.1)), y, B, n); }
    const k = .72 + .28 * auf, s = L.s * k, [hx, hy] = L.p(...HALS); g.save(); g.globalAlpha = Math.min(1, auf * 1.6); g.imageSmoothingQuality = 'high'; g.drawImage(weht, hx + (ECKE[0] - HALS[0]) * s, hy + (ECKE[1] - HALS[1]) * s * (1 + .006 * Math.sin(t * 1.25)), B / F * s, T / F * s); g.restore(); };
  const glueht = (g: Ctx, L: Lage, t: number, k: number) => { const d = 6 * Math.sin(t * .95); for (const [x, y, s] of AUGEN_SZENE) { const [X, Y] = L.p(x + d, y), R = 5 * L.s, q = puls(t) * k; schein(g, X, Y, R * 5, LICHT, .5 * q); schein(g, X, Y, R * 1.6, KERN, .5 * q, .7); g.save(); g.translate(X + s * R * .7, Y); faden.faeden(g, { zu: 0, x: -s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, q * .6, FARBE, 0, 56, [{ x: 0, y: 0, s, R: R * 1.15 }]); g.restore(); } };
  /** Wer noch in einer Flasche sitzt, flackert, wenn er herauskommt. */
  const seelen = (g: Ctx, L: Lage, t: number, k: number) => SEELEN.forEach(([x, y], i) => { const [X, Y] = L.p(x, y), f = .7 + .3 * Math.sin(t * (3.1 + i * .7) + i * 2); schein(g, X, Y, 90 * L.s, LICHT, .42 * k * f); schein(g, X, Y, 20 * L.s, KERN, .6 * k * f, .7); });
  /** Rauchfäden aus der Flasche: weiche Bahnen, die sich winden und nach oben breiter werden. */
  const [zart, zg] = blatt(W / 4, H / 4), faeden = (g: Ctx, L: Lage, t: number, k: number) => { zg.clearRect(0, 0, W / 4, H / 4); zg.save(); zg.scale(.25, .25); zg.globalCompositeOperation = 'lighter'; const o = L.p(0, HALS[1] - 330)[1], u0 = L.p(...HALS)[1];
    for (let i = 0; i < 5; i++) { const f = (q: number): P => L.p(HALS[0] + (Math.sin(q * 7 - t * 1.5 + i * 1.3) * 26 + (i - 2) * 9) * (.15 + 1.6 * q), HALS[1] - 330 * q), M = 30, an: P[] = [], ab: P[] = []; for (let j = 0; j <= M; j++) { const q = j / M, [x, y] = f(q), [X, Y] = f(q + .01), l = Math.hypot(X - x, Y - y) || 1, w = (2 + 15 * q) * L.s; an.push([x + (Y - y) / l * w, y - (X - x) / l * w]); ab.unshift([x - (Y - y) / l * w, y + (X - x) / l * w]); }
      const v = zg.createLinearGradient(0, u0, 0, o); for (const [q, a] of [[0, .5], [.35, 1], [.7, .6], [1, 0]] as const) v.addColorStop(q, `rgba(120,84,220,${.17 * k * a})`); zg.fillStyle = v; zg.beginPath(); for (const p of [...an, ...ab]) zg.lineTo(...p); zg.closePath(); zg.fill(); }
    zg.restore(); g.save(); g.globalCompositeOperation = 'lighter'; g.filter = 'blur(9px)'; g.drawImage(zart, 0, 0, W, H); g.restore(); };
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); void t; } },
    // Die Flasche steht offen da. Aus ihr kommt etwas, und die Kamera folgt ihm
    { s: 1.9, ein: 'schnitt', male(g, t, q) { const u = sanft(.16, 1, q), auf = sanft(.10, .62, q), s = 2.5 * Math.pow(1.75 / 2.5, u), L = lage(1362 - 30 * u, Math.min(985 - 290 * u, 1123 - (H / 2 - 40) / s), W / 2, H / 2 + 40, s); leer(g); male(g, gruft, L); const [x, y] = L.p(...FLASCHE), f = puls(t * 2);
      seelen(g, L, t, .3 + .5 * auf); schein(g, x, y, 150 * L.s, GLAS, .22 * f); schein(g, x, y - 70 * L.s, 110 * L.s, LICHT, .34 * f * sanft(0, .3, q)); schwebt(g, L, t, auf); faeden(g, L, t, .5 + .5 * sanft(0, .4, q)); rand(g, .6, NACHT); dunst(g, t, H * .78, H * .42, .36, 54); funken(g, t, 12, 11, .6); } },
    { s: 1.35, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), L = lage(352 + 20 * u, 520 + 60 * u, W / 2, H / 2 - 20 * u, 2.5 * Math.pow(1.5 / 2.5, u)); setze(g, nah, L); augen(g, L, t, AUGEN, .55 + .45 * sanft(.15, .6, q)); rand(g, .46, NACHT); dunst(g, t, H * .74, H * .46, .40, 46); funken(g, t, 12, 17, .5); } },
    { s: 2.4, ein: 'dunkel', kurz: { s: 1.5, ab: .8 }, male(g, t, u) { const auf = sanft(.04, .36, u), L = lage(1000, 562, W / 2, H / 2, .968 + .03 * u); leer(g); male(g, gruft, L);
      const [fx, fy] = L.p(...FLASCHE), [kx, ky] = L.p(1320, 420); seelen(g, L, t, .35 + .75 * auf); schein(g, fx, fy, 150, GLAS, .22 * puls(t * 2)); schein(g, kx, ky, 620, LICHT, .10 + .16 * auf); schwebt(g, L, t, 1); faeden(g, L, t, .6 + .3 * auf); glueht(g, L, t, .55 + .45 * auf);
      seite(g, W * .5, .5, NACHT); rand(g, .3, NACHT); dunst(g, t, H * .80, H * .32, .36, 36); dunst(g, t + 5, H * .88, H * .22, .4, 58); funken(g, t, 18, 23, .6 * (.4 + .6 * auf));
      const k = sanft(.40, .60, u); name(g, '', 'Der Geist', k, [140, 90, 255], '#ece4fb'); const m = sanft(.50, .70, u); if (m > 0) { g.save(); g.globalAlpha = m; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.shadowColor = 'rgba(70,210,140,.6)'; g.shadowBlur = 26; g.fillStyle = '#9fe6c4'; g.font = `62px ${SCHRIFT}`; g.fillText('im Glas', 150, 716); g.restore(); } } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_GEIST: Intro = { id: 'geist', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
