/** Der Mausekönig: 1 seine Augen gehen auf (unsere gemalten Augen), 2 harter Schnitt auf die zerbrochenen Nussknacker zu seinen Stiefeln, die Kamera steigt an ihm hoch, 3 er hebt die Maske an und lächelt, 4 ganze Figur: Auf seinen Schultern wacht ein Totenkopf nach dem anderen auf, dann der Name.
 *  Beide Bilder stammen vom Auftraggeber und bleiben unverändert (`tools/art/maus/bilder.py`), nur sein Auge ist unseres, und die Augen der Köpfe liegen anfangs im Dunkeln (Orte in Bildpunkten einer 768 breiten Vorlage). */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, feiner, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [255, 200, 60], KERN: RGB = [255, 244, 190], MOND: RGB = [120, 160, 190], NEBEL: RGB = [56, 74, 88], NACHT: RGB = [3, 4, 8], FARBE: [number, number, number] = [1, .78, .24];
export const MAUS_AUGEN = augenart({ iris: irisAus('#e8b424', '#fff2b0'), pupille: 'schlitz', form: { hoch: .60, schraeg: .16, wimpern: .35, braue: .95 }, haut: { licht: '#c9c2c6', schatten: '#4c4650', tief: '#0b0a10', glut: '#c89a2c' }, weiss: { oben: '#4a4640', unten: '#e8e4d6' }, haar: { dunkel: '#121216', bahn: '#24242a', hell: '#5c5c66', kante: '#d8cfa4' }, frisur: 'straehnen', schimmer: '#7a6424', licht: ['#fffbe6', '#ffd97a', '#d89a18'] });
/** Sein Auge unter der Maske: Iris und die Öffnung zwischen den Lidern. */
const AUGE = { x: 385.5, y: 474.5, R: 12.6, w: .25, m: [[359.5, 469], [370, 472], [375, 473], [385, 475], [398, 478.5], [410, 481.5], [417, 485], [424.5, 494], [410, 492.5], [390, 491.5], [378, 489.5], [370, 486], [365, 481]] as P[] };
/** Augen der Köpfe im Nahbild, und im Ganzbild je Kopf in der Reihenfolge, in der sie aufwachen. */
const NAH_KOEPFE: P[] = [[154, 711], [209, 687], [206, 897], [263, 891], [72, 1062], [16, 1064], [516, 736], [568, 882], [617, 887], [685, 988]], HAUPT: P = [411.3, 188];
const KOEPFE: P[][] = [[[346.7, 354.7], [368, 351.7]], [[489, 355.7], [507.3, 359.3]], [[327, 290], [347.7, 285.3]], [[544.7, 404]], [[282.7, 417.7], [261, 417.7]], [[468, 303], [488, 306]], [[231.7, 423]]];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
async function baue(): Promise<Einstellung[]> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_maus_nah']!), ladeBild(BILD['p_intro_maus_ganz']!)]); for (const b of [nah, ganz]) feiner.set(b, b.width / 768);
  const film = new Augenfilm(1920, 560, false, MAUS_AUGEN), faden = new Augenfilm(64, 64, true, MAUS_AUGEN), [streif, so] = blatt(1920, 560), puls = (t: number) => .88 + .12 * Math.sin(t * 2.1);
  // Unsere Iris, einmal gemalt, oben im Schatten der Maske
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', MAUS_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .4); v.addColorStop(0, 'rgba(30,18,4,.62)'); v.addColorStop(1, 'rgba(30,18,4,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); }
  const auge = (g: Ctx, L: Lage, t: number, stark: number) => { const a = AUGE, [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); const v = g.createLinearGradient(...L.p(360, 470), ...L.p(424, 494)); v.addColorStop(0, '#8d8778'); v.addColorStop(1, '#d8d2c0'); g.fillStyle = v; g.fillRect(...L.p(350, 460), 90 * L.s, 44 * L.s); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore();
    schein(g, X, Y + R * .4, R * 3.4, LICHT, .42 * k * stark); schein(g, X, Y + R * .4, R * 1.0, KERN, .24 * k * stark, .7);
    g.save(); g.translate(X + R * .7, Y); faden.faeden(g, { zu: 0, x: -.95, y: 0, pup: 1, dreh: 0 }, t, 1, k * .6 * stark, FARBE, 0, 56, [{ x: 0, y: 0, s: 1, R: R * 1.15 }]); g.restore(); };
  /** Ein Augenpunkt im Bild: `an` 0 liegt er im Dunkeln, 1 glüht er wie gemalt, darüber heller. */
  const punkt = (g: Ctx, L: Lage, p: P, r: number, an: number) => { const [x, y] = L.p(...p), R = r * L.s; if (an < 1) { const v = g.createRadialGradient(x, y, 0, x, y, R * 1.7); v.addColorStop(0, `rgba(6,5,6,${.97 * (1 - an)})`); v.addColorStop(.55, `rgba(6,5,6,${.92 * (1 - an)})`); v.addColorStop(1, 'rgba(6,5,6,0)'); g.fillStyle = v; g.fillRect(x - R * 2, y - R * 2, R * 4, R * 4); } if (an > 0) { schein(g, x, y, R * 5, LICHT, .34 * an); schein(g, x, y, R * 1.3, KERN, .34 * an, .7); } };
  const dunst = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, NEBEL), staub = (g: Ctx, t: number, n: number, seed: number, k = .5) => glut(g, t, n, 2.0, seed, k, [170, 190, 210], '#eef4fa');
  const leer = (g: Ctx) => { g.fillStyle = '#020306'; g.fillRect(0, 0, W, H); };
  /** Nahaufnahme: Ist sie schmaler als der Schirm, laufen ihre Seiten in die Farben des Rands aus. */
  const setze = (g: Ctx, b: HTMLImageElement, L: Lage) => { leer(g); if (L.x <= 0 && L.x + 768 * L.s >= W) male(g, b, L); else { seiten(g, b, L, 90); breit(g, b, L, 90); } };
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); void t; } },
    // Die letzte Wache liegt zerschlagen da. Die Kamera gleitet über sie weg und an seinen Stiefeln hoch
    { s: 1.6, ein: 'schnitt', male(g, t, q) { const u = sanft(.10, 1, q), L = lage(372 + 14 * u, 1160 - 246 * u, W / 2, H / 2, 2.72 - .22 * u); setze(g, ganz, L); const [x, y] = L.p(610, 1010); schein(g, x, y, 620, MOND, .13); rand(g, .66, NACHT); dunst(g, t, H * .72, H * .46, .42, 44); staub(g, t, 14, 11); } },
    { s: 1.45, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), L = lage(398 - 12 * u, 470 + 96 * u, W / 2, H / 2 - 10 * u, 2.62 * Math.pow(1.6 / 2.62, u)); setze(g, nah, L); auge(g, L, t, .6 + .4 * sanft(.1, .5, q)); NAH_KOEPFE.forEach((p, i) => punkt(g, L, p, 10, .55 + .75 * sanft(.35 + .035 * i, .55 + .035 * i, q) * (.85 + .15 * Math.sin(t * (2 + .3 * i) + i)))); rand(g, .44, NACHT); dunst(g, t, H * .78, H * .42, .34, 40); staub(g, t, 12, 17); } },
    { s: 2.1, ein: 'dunkel', kurz: { s: 1.35, ab: .55 }, male(g, t, u) { const L = lage(384, 690, W * .69, H / 2, .81 + .02 * u); leer(g); seiten(g, ganz, L, 70); breit(g, ganz, L, 70);
      const [fx, fy] = L.p(614, 575); schein(g, fx, fy, 300, MOND, .20); KOEPFE.forEach((K, i) => { const an = sanft(.10 + .050 * i, .15 + .050 * i, u), auf = an * (1 + 1.4 * (1 - sanft(.15 + .050 * i, .30 + .050 * i, u))); for (const p of K) punkt(g, L, p, 7, auf * (.92 + .08 * Math.sin(t * (2.2 + .3 * i) + i * 2))); }); punkt(g, L, HAUPT, 9, 1 + .5 * sanft(.42, .55, u));
      seite(g, W * .56, .74, NACHT); rand(g, .3, NACHT); dunst(g, t, H * .74, H * .36, .46, 30); dunst(g, t + 5, H * .86, H * .26, .46, 48); staub(g, t, 18, 23);
      name(g, 'Der', 'Mausekönig', sanft(.42, .62, u), [255, 196, 70], '#f0ead6'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_MAUS: Intro = { id: 'maus', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
