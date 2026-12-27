/** Intro des Menschenfressers: 1 seine Augen im Streifen, 2 das Auge hinter dem eingedrückten Fenster, bis man den ganzen Rahmen sieht, 3 von der Kirche in seiner Hand hinauf bis zum Gesicht, 4 die Gasse: Er setzt den Stiefel auf, und in dem einen hellen Fenster löscht jemand das Licht, dann der Name.
 *  Alle Bilder stammen vom Auftraggeber und bleiben unverändert (`tools/art/menschenfresser/bilder.py` rechnet nur das Fensterlicht heraus), nur die Iris im Streifen und in der Nahaufnahme ist unsere. Orte in Bildpunkten einer 768 breiten Vorlage, in der Szene 1920 breit. */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, feiner, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [255, 164, 44], KERN: RGB = [255, 236, 176], NEBEL: RGB = [70, 80, 100], NACHT: RGB = [3, 4, 7], FARBE: [number, number, number] = [1, .62, .16];
export const FRESSER_AUGEN = augenart({ iris: irisAus('#f2a11c', '#ffe08a'), pupille: 'punkt', form: { hoch: .56, schraeg: .13, wimpern: .24, braue: 1.35 }, haut: { licht: '#d3c4bb', schatten: '#756561', tief: '#120d0f', glut: '#ffb04a' }, weiss: { oben: '#6b6560', unten: '#ece4d8' }, haar: { dunkel: '#08080a', bahn: '#121216', hell: '#2c2c34', kante: '#f0a850' }, frisur: 'straehnen', schimmer: '#6a4418', licht: ['#fff4d8', '#ffc860', '#e89020'] });
/** Unsere Iris im Bild: Mitte, Halbmesser und was zwischen Lid und Haarsträhne von ihr zu sehen ist. */
const AUGE = { x: 412, y: 561, R: 40, w: -.12, m: [[374, 576], [386, 570], [400, 564], [425, 552.5], [449, 544.5], [454, 549], [452, 572], [447, 583], [438, 592], [426, 598], [414, 600], [401, 599], [389, 594.5], [380, 586]] as P[] };
/** Seine Augen im Ganzbild, nur glühende Schlitze. */ const SCHLITZE: P[] = [[206, 269], [251, 240]];
/** Ausschnitt mit dem gelöschten Licht, wie in `bilder.py`. */ const DX = 420, DY = 560;
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };
async function baue(): Promise<Einstellung[]> {
  const [nah, ganz, szene, dunkel] = await Promise.all(['nah', 'ganz', 'auftritt', 'dunkel'].map(n => ladeBild(BILD[`p_intro_menschenfresser_${n}`]!))) as [HTMLImageElement, HTMLImageElement, HTMLImageElement, HTMLImageElement]; feiner.set(nah, nah.width / 768); feiner.set(ganz, ganz.width / 768); feiner.set(szene, szene.width / 1920);
  const film = new Augenfilm(1920, 560, false, FRESSER_AUGEN), [streif, so] = blatt(1920, 560), puls = (t: number) => .90 + .10 * Math.sin(t * 1.9);
  const RI = 150, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', FRESSER_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .5); v.addColorStop(0, 'rgba(40,16,0,.72)'); v.addColorStop(1, 'rgba(40,16,0,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); }
  const auge = (g: Ctx, L: Lage, t: number, stark: number) => { const A = AUGE, sx = Math.sin(t * 1.3) > .2 ? -2.2 : .8, [X, Y] = L.p(A.x + sx, A.y), R = A.R * L.s; g.save(); g.beginPath(); for (const [x, y] of A.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(A.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore(); schein(g, X, Y + R * .3, R * 3, LICHT, .30 * puls(t) * stark); schein(g, X, Y + R * .3, R * 1.1, KERN, .16 * puls(t) * stark, .7); };
  const dunst = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, NEBEL), staub = (g: Ctx, t: number, n: number, seed: number, k = .5) => glut(g, t, n, 2.2, seed, k, [170, 160, 150], '#efe6da'), leer = (g: Ctx) => { g.fillStyle = '#030406'; g.fillRect(0, 0, W, H); };
  const setze = (g: Ctx, b: HTMLImageElement, L: Lage) => { leer(g); if (L.x <= 0 && L.x + 768 * L.s >= W) male(g, b, L); else { seiten(g, b, L, 90); breit(g, b, L, 90); } };
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { void t; const auf = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - auf)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); } },
    { s: 1.7, ein: 'schnitt', male(g, t, q) { const u = sanft(.10, 1, q), s = 4.6 * Math.pow(1.22 / 4.6, u), L = lage(412 - 26 * u, 575 + 62 * u, W / 2, H / 2, s); setze(g, nah, L); auge(g, L, t, .7 + .3 * sanft(0, .3, q)); rand(g, .5, NACHT); dunst(g, t, H * .80, H * .40, .26, 30); staub(g, t, 10, 17); } },
    { s: 1.7, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 2.7 * Math.pow(1.75 / 2.7, u), L = lage(190 + 80 * u, 950 - 640 * u, W / 2 - 40 * (1 - u), H / 2, s); setze(g, ganz, L); const k = sanft(.45, .85, q); for (const [x, y] of SCHLITZE) { const [X, Y] = L.p(x, y); schein(g, X, Y, 70 * s, LICHT, .30 * k * puls(t)); schein(g, X, Y, 16 * s, KERN, .55 * k * puls(t), .7); }
      rand(g, .44, NACHT); dunst(g, t, H * .74, H * .46, .36 * (1 - .5 * u), 26); staub(g, t, 9, 29); } },
    { s: 3.1, ein: 'schnitt', kurz: { s: 1.6, ab: .85 }, male(g, t, u) {
      // Der Stiefel ist eben aufgesetzt: Die Gasse bebt noch, Staub fällt. Dann geht im Fenster das Licht aus
      const z = u * 3.1, b = 26 * Math.exp(-z * 4.2), wx = b * Math.sin(z * 47), wy = b * 1.3 * Math.cos(z * 39), v = sanft(0, 1, .05 + .85 * u), L = lage(960 + wx, 560 + wy, 960 - 10 * v, 560 - 8 * v, 1.03 + .035 * v), aus = z > .95 ? z < 1.02 ? .55 : z < 1.10 ? .2 : 1 : 0, fl = 1 - aus; leer(g); male(g, szene, L); const [x, y] = L.p(DX, DY); g.globalAlpha = aus; g.drawImage(dunkel, x, y, dunkel.width / 1.15 * L.s, dunkel.height / 1.15 * L.s); g.globalAlpha = 1;
      const [fx, fy] = L.p(660, 700); schein(g, fx, fy, 330, LICHT, .20 * fl * (.92 + .08 * Math.sin(t * 9))); g.fillStyle = `rgba(3,4,8,${.55 * (1 - sanft(0, .10, u)) + .10 * aus})`; g.fillRect(0, 0, W, H);
      seite(g, W * .44, .50, NACHT); rand(g, .46, NACHT); dunst(g, t * (1 + 2 * Math.exp(-z)), H * .84, H * .34, .30 + .40 * Math.exp(-z * 1.4), 60); dunst(g, t + 5, H * .26, H * .34, .26, 18); staub(g, t, 22, 23, .7); name(g, 'Der', 'Menschenfresser', sanft(.44, .62, u), [240, 170, 90], '#f6ead8'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_MENSCHENFRESSER: Intro = { id: 'menschenfresser', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
