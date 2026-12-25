/** Der Teufel: 1 seine Augen glimmen rot auf (unsere gemalten Augen), 2 harter Schnitt auf die drei goldenen Haare, sie glühen eins nach dem anderen auf, 3 langsam zurück, bis er dich ansieht, 4 ganze Figur im Sessel: Hinter ihm lodert der Kamin auf, die Haare glühen, dann der Name.
 *  Beide Bilder stammen vom Auftraggeber und bleiben unverändert, nur die Augen sind unsere (Orte in AUGEN, in Bildpunkten einer 768 breiten Vorlage). Das Leuchten der Haare ist eine eigene Ebene aus dem Gold der Vorlage. */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, SCHRIFT, W, breit, feiner, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [255, 44, 14], KERN: RGB = [255, 190, 130], GOLD: RGB = [255, 196, 60], NEBEL: RGB = [128, 34, 26], NACHT: RGB = [8, 2, 2], FARBE: [number, number, number] = [1, .20, .06];
export const TEUFEL_AUGEN = augenart({ iris: irisAus('#ff2c0c', '#ffb040'), pupille: 'oval', form: { hoch: .72, schraeg: .10, wimpern: .35, braue: 1.15 }, haut: { licht: '#d8c6bc', schatten: '#6c5450', tief: '#1a0c0c', glut: '#ff4a20' }, weiss: { oben: '#5c4a50', unten: '#f6ecea' }, haar: { dunkel: '#08070a', bahn: '#15131a', hell: '#38323c', kante: '#ffcf52' }, frisur: 'straehnen', schimmer: '#a02410', licht: ['#ffe6cc', '#ff6a34', '#ff2408'] });
/** Iris (Mitte, Halbmesser, Seite, Neigung) und die Öffnung zwischen den Lidern. */
interface Auge { x: number; y: number; R: number; s: 1 | -1; w: number; m: P[] }
const AUGEN: Auge[] = [
  { x: 249.5, y: 544.5, R: 12, s: -1, w: .2, m: [[216.5, 531], [226, 534.5], [236, 538], [248, 541.5], [257, 545], [261.5, 550], [261, 557], [252, 556.6], [241, 554.5], [231, 550.5], [222.5, 542.5]] },
  { x: 385, y: 560, R: 17.6, s: 1, w: .04, m: [[340.5, 564], [347, 557.6], [367, 558.6], [385, 559.6], [403, 561.6], [414, 563.2], [408, 570], [400, 575.4], [388, 577.8], [372, 576], [355, 572], [342, 569]] }];
const AUGEN_GANZ: Auge[] = [
  { x: 420, y: 481.4, R: 4.8, s: -1, w: -.1, m: [[409, 483], [413, 481.4], [418, 480], [424, 480], [424.4, 482], [420, 484.4], [414, 486.4], [411, 485]] },
  { x: 458.6, y: 465.4, R: 5.6, s: 1, w: -.35, m: [[444, 471.6], [450, 466.8], [457, 463.6], [463, 461.4], [466, 460.4], [463, 465], [460, 469], [455, 471.4], [449, 472.4]] }];
/** Die drei Haare: vorn, oben, hinten. Mitte des Lichts und die Fläche, in der ihr Gold liegt (x0, y0, x1, y1). */
const HAAR: { l: P; f: [number, number, number, number] }[] = [{ l: [190, 440], f: [120, 362, 282, 590] }, { l: [308, 290], f: [274, 225, 380, 362] }, { l: [575, 450], f: [470, 370, 680, 560] }];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
/** Gold der Vorlage je Haar als eigene Ebene: `aus` legt es dunkel, `an` ist sein Leuchten, scharf und weich. */
function gold(b: HTMLImageElement): { aus: (g: Ctx, L: Lage, i: number, k: number) => void; an: (g: Ctx, L: Lage, i: number, k: number) => void } {
  const Q = feiner.get(b) ?? 1, T = HAAR.map(({ f }) => {
    const [x, y, x1, y1] = f, w = Math.round((x1 - x) * Q), h = Math.round((y1 - y) * Q), [c, o] = blatt(w, h), [d, p] = blatt(w, h); o.drawImage(b, -x * Q, -y * Q); const D = o.getImageData(0, 0, w, h), a = D.data, E = p.createImageData(w, h), e = E.data;
    for (let i = 0; i < a.length; i += 4) { const X = i / 4 % w, Y = Math.floor(i / 4 / w), saum = Math.min(1, Math.min(X, w - X, Y, h - Y) / 34), G = Math.min(a[i]!, a[i + 1]! * 1.25), k = saum * sanft(42, 96, G - a[i + 2]!) * sanft(40, 120, a[i + 1]!); a[i + 3] = 255 * k; e[i] = 20; e[i + 1] = 14; e[i + 2] = 12; e[i + 3] = 225 * k; }
    o.putImageData(D, 0, 0); p.putImageData(E, 0, 0); const [q, v] = blatt(w, h); v.filter = 'blur(13px)'; v.drawImage(c, 0, 0); return { x, y, w: (x1 - x), h: (y1 - y), c, d, q };
  });
  const setz = (g: Ctx, L: Lage, i: number, c: HTMLCanvasElement) => { const t = T[i]!, [X, Y] = L.p(t.x, t.y); g.drawImage(c, X, Y, t.w * L.s, t.h * L.s); };
  return { aus: (g, L, i, k) => { if (k <= 0) return; g.save(); g.globalAlpha = Math.min(1, k); setz(g, L, i, T[i]!.d); g.restore(); },
    an: (g, L, i, k) => { if (k <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, k * .55); setz(g, L, i, T[i]!.c); g.globalAlpha = Math.min(1, k); setz(g, L, i, T[i]!.q); g.restore(); } };
}
async function baue(): Promise<Einstellung[]> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_teufel_nah']!), ladeBild(BILD['p_intro_teufel_ganz']!)]); for (const b of [nah, ganz]) feiner.set(b, b.width / 768);
  const film = new Augenfilm(1920, 560, false, TEUFEL_AUGEN), faden = new Augenfilm(64, 64, true, TEUFEL_AUGEN), [streif, so] = blatt(1920, 560), haar = gold(nah), puls = (t: number) => .86 + .14 * Math.sin(t * 3.1);
  // Unsere Iris, einmal gemalt, oben im Schatten des Lids
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', TEUFEL_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .4); v.addColorStop(0, 'rgba(40,4,2,.62)'); v.addColorStop(1, 'rgba(40,4,2,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); }
  const augen = (g: Ctx, L: Lage, t: number, A: Auge[], stark: number) => { for (const a of A) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore();
    schein(g, X, Y, R * 3.4, LICHT, .42 * k * stark); schein(g, X, Y, R * 1.1, KERN, .22 * k * stark, .7);
    g.save(); g.translate(X + a.s * R * .7, Y); faden.faeden(g, { zu: 0, x: -a.s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, k * .7 * stark, FARBE, 0, 56, [{ x: 0, y: 0, s: a.s, R: R * 1.15 }]); g.restore(); } };
  const dunst = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, NEBEL), funken = (g: Ctx, t: number, n: number, seed: number, k = .7) => glut(g, t, n, 3.4, seed, k, [255, 96, 30], '#ffd49a');
  const leer = (g: Ctx) => { g.fillStyle = '#060202'; g.fillRect(0, 0, W, H); };
  /** Nahaufnahme: Ist sie schmaler als der Schirm, laufen ihre Seiten in die Farben des Rands aus. */
  const setze = (g: Ctx, L: Lage) => { leer(g); if (L.x <= 0 && L.x + 768 * L.s >= W) male(g, nah, L); else { seiten(g, nah, L, 90); breit(g, nah, L, 90); } };
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); } },
    { s: 1.15, ein: 'schnitt', male(g, t, u) { const L = lage(400, 408 - 6 * u, W / 2, H / 2, 2.86 - .10 * u), bl = (i: number) => sanft(.06 + i * .26, .13 + i * .26, u), nach = (i: number) => bl(i) * (1 - sanft(.13 + i * .26, .48 + i * .26, u)); setze(g, L);
      g.fillStyle = 'rgba(4,1,2,.42)'; g.fillRect(0, 0, W, H); HAAR.forEach((h, i) => { haar.aus(g, L, i, 1 - bl(i)); haar.an(g, L, i, .34 * bl(i) + .8 * nach(i)); const [X, Y] = L.p(...h.l); schein(g, X, Y, 520, GOLD, .12 * bl(i) + .42 * nach(i)); }); rand(g, .7, NACHT); dunst(g, t, H * .66, H * .5, .3, 50); funken(g, t, 8, 11, .5); } },
    { s: 1.35, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 2.7 * Math.pow(1.34 / 2.7, u), L = lage(384 + 14 * (1 - u), 420 + 44 * u, W / 2, H / 2 - 30 * u, s); setze(g, L); HAAR.forEach((_, i) => haar.an(g, L, i, .30 * puls(t + i))); augen(g, L, t, AUGEN, .55 + .45 * sanft(.2, .7, q)); rand(g, .46, NACHT); dunst(g, t, H * .72, H * .48, .4, 46); funken(g, t, 14, 17); } },
    { s: 2.0, ein: 'dunkel', kurz: { s: 1.35, ab: .5 }, male(g, t, u) { const z = .92 + .02 * u, L = lage(384, 740, W * .69, H / 2 + 6, z), auf = sanft(.10, .34, u), fl = (1 + .10 * Math.sin(t * 17) + .07 * Math.sin(t * 29 + 1)) * (.35 + .65 * auf); leer(g); seiten(g, ganz, L, 70); breit(g, ganz, L, 70);
      // Der Kamin hinter ihm lodert auf und wirft sein Licht in den Raum
      const [fx, fy] = L.p(268, 668); schein(g, fx, fy, 250, [255, 88, 22], .55 * fl); schein(g, fx, fy - 30, 620, LICHT, .30 * fl); const [hx, hy] = L.p(432, 410); schein(g, hx, hy, 120, GOLD, .22 * sanft(.24, .5, u) * puls(t)); augen(g, L, t, AUGEN_GANZ, .85);
      seite(g, W * .56, .74, NACHT); rand(g, .3, NACHT); dunst(g, t, H * .72, H * .38, .5, 36); dunst(g, t + 5, H * .84, H * .28, .5, 58); funken(g, t, 20, 23, .8 * (.4 + .6 * auf));
      const k = sanft(.40, .60, u); name(g, '', 'Der Teufel', k, [255, 70, 30], '#f7e4d6'); const m = sanft(.50, .70, u); if (m > 0) { g.save(); g.globalAlpha = m; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.shadowColor = 'rgba(255,180,50,.6)'; g.shadowBlur = 26; g.fillStyle = '#ffd777'; g.font = `62px ${SCHRIFT}`; g.fillText('mit den drei goldenen Haaren', 150, 716); g.restore(); } } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_TEUFEL: Intro = { id: 'teufel', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
