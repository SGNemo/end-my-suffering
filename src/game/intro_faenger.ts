/** Der Rattenfänger: 1 Augen glimmen auf (unsere gemalten Augen in seinem Grün), 2 harter Schnitt auf Grinsen und Flöte (sie klingt in seiner Musik, die allein mit ihr beginnt), 3 langsam nach außen, 4 Gasse mit Namen.
 *  Beide Bilder stammen von der Person und bleiben unverändert, nur die Augen sind unsere (Orte in AUGEN, in Bildpunkten der Vorlage). */
import { BILD } from './assets.ts'; import { auftrittFrei, mitAuftritt } from './auftritte.ts';
import { augenart, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { F_AUGEN } from './faenger3d.ts';
import { H, W, breit, glut, ladeBild, lage, male, nebel, rand, sanft, schein, seite } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [40, 230, 130], KERN: RGB = [170, 255, 205], NEBEL: RGB = [70, 150, 112], NACHT: RGB = [1, 5, 5], FARBE: [number, number, number] = [.25, 1, .6];
/** Iris in der Nahaufnahme (Mitte, Halbmesser, Seite) und die Öffnung zwischen den Lidern. */
const AUGEN: { x: number; y: number; R: number; s: 1 | -1; m: P[] }[] = [{ x: 302.9, y: 386.6, R: 24.6, s: -1, m: [[277, 382.6], [329, 400.8], [329, 413], [277, 413]] }, { x: 503.4, y: 411.8, R: 24.6, s: 1, m: [[477, 419.6], [529, 414.4], [529, 438], [477, 438]] }];
const AUGEN_GANZ = [[374, 168.6, -1], [409, 151.6, 1]] as const, FLOETE: readonly [P, P] = [[365, 590], [128, 1185]];
const ART = augenart({ ...F_AUGEN, form: { hoch: .86, schraeg: .18, wimpern: 1, braue: .9 }, haut: { licht: '#8d7d77', schatten: '#4c4443', tief: '#0d1414', glut: '#2f9c68' }, weiss: { oben: '#33525c', unten: '#cfeee8' }, haar: { dunkel: '#182226', bahn: '#4e6068', hell: '#a3b6ba', kante: '#5ff0a8' }, schimmer: '#2f9c68', licht: ['#d8ffe8', '#5fffb0', '#1fae6c'] });
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };
/** Häuser der Gasse als dunkle, unscharfe Ebene neben dem Hochformat: nur die Häuserränder der Vorlage, abwechselnd gespiegelt. */
function haeuser(ganz: HTMLImageElement, unscharf: number, hell: number): HTMLCanvasElement {
  const [c, g] = blatt(W + 400, H), f = 2.55; g.filter = `blur(${unscharf}px) brightness(${hell})`; let x = -60;
  for (let i = 0; x < c.width; i++) { const [q, b] = i % 4 < 2 ? [0, 186] as const : [584, 184] as const, w = b * f; g.save(); if (i % 2) { g.translate(2 * x + w, 0); g.scale(-1, 1); } g.drawImage(ganz, q, 330, b, H / f, x, 0, w + 2, H); g.restore(); x += w; }
  return c;
}
async function baue(): Promise<Einstellung[]> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_faenger_nah']!), ladeBild(BILD['p_intro_faenger_ganz']!)]), film = new Augenfilm(1920, 400, false, ART), faden = new Augenfilm(64, 64, true, ART), [streif, so] = blatt(1920, 400), fern = haeuser(ganz, 20, .5), gasse = haeuser(ganz, 12, .62), puls = (t: number) => .8 + .2 * Math.sin(t * 4.2);
  // Unsere Iris, einmal gemalt, oben im Schatten des Lids. So klein flimmern die Ringe der Großaufnahme, darum hier nur zwei weiche
  const RI = 48, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', { ...ART, pupille: 'oval' }); ig.save(); ig.globalAlpha = .5; ig.strokeStyle = '#04231a'; ig.lineWidth = 2.4; for (const r of [.5, .72]) { ig.beginPath(); ig.arc(0, 0, RI * r, 0, TAU); ig.stroke(); } ig.restore(); { const v = ig.createLinearGradient(0, -RI, 0, RI * .5); v.addColorStop(0, 'rgba(1,14,10,.8)'); v.addColorStop(.6, 'rgba(1,14,10,.2)'); v.addColorStop(1, 'rgba(1,14,10,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); ig.fillStyle = '#fff'; for (const [x, y, r] of [[-.36, .10, .13], [.42, .44, .10]] as const) { ig.beginPath(); ig.ellipse(x * RI, y * RI, r * RI, r * 1.25 * RI, .3, 0, TAU); ig.fill(); } }
  const faeden = (g: Ctx, X: number, Y: number, s: 1 | -1, R: number, t: number, k: number) => { g.save(); faden.faeden(g, { zu: 0, x: 0, y: 0, pup: 1, dreh: 0 }, t, 1, k, FARBE, 0, 56, [{ x: X, y: Y, s, R }]); g.restore(); };
  const augen = (g: Ctx, L: Lage, t: number) => { for (const a of AUGEN) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(iris, X - R * 1.5, Y - R * 1.5, R * 3, R * 3); g.restore(); schein(g, X, Y + R * .3, R * 3, LICHT, .36 * k); schein(g, X, Y + R * .4, R * 1.1, KERN, .28 * k, .7); faeden(g, X, Y + R * .3, a.s, R * 1.1, t, .85 * k); } };
  const dunst = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, NEBEL), funken = (g: Ctx, t: number, n: number, seed: number, k = .7) => glut(g, t, n, 4, seed, k, LICHT, '#c9ffe0');
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 200 * z, unten = H / 2 + 200 * z; so.clearRect(0, 0, 1920, 400); film.zeichne(so, .34 + .40 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 400 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      g.save(); g.beginPath(); g.rect(0, oben, W, unten - oben); g.clip(); dunst(g, t, H * .42, H * .34, .22 * an, 60); g.restore();
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 90); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 90), W, 90); } rand(g, .85, NACHT); funken(g, t, 7, 5, an * .5); } },
    { s: .75, ein: 'schnitt', male(g, t, u) { const L = lage(330, 868, W / 2, H / 2, 1.52 - .03 * u); g.drawImage(fern, -186, 0); breit(g, nah, L, 210);
      // Ein Lichtpunkt läuft einmal die Flöte hinunter
      const q = sanft(0, .62, u), [a, b] = FLOETE, [X, Y] = L.p(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q), k = Math.sin(Math.PI * Math.min(1, .12 + q * .88)); g.save(); g.translate(X, Y); g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); g.scale(4.2, 1); schein(g, 0, 0, 46, [190, 255, 225], k, .9); g.restore(); schein(g, X, Y, 330, [90, 240, 160], .5 * k);
      rand(g, .6, NACHT); dunst(g, t, H * .56, H * .62, .55, 70); funken(g, t, 14, 11); } },
    { s: .95, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 1.5 - .6 * u, L = lage(384, 470 + 142 * u, W / 2, H / 2, s); g.drawImage(fern, -180 + 60 * u, 0); breit(g, nah, L, 150 * s); augen(g, L, t); rand(g, .75, NACHT); dunst(g, t, H * .50, H * .66, .75, 60); dunst(g, t + 7, H * .30, H * .5, .3, 34); funken(g, t, 20, 17); } },
    { s: 1.05, ein: 'dunkel', male(g, t, u) { const z = .855 + .02 * u, L = lage(384, 0, W * .665, 0, z), k = puls(t); g.drawImage(gasse, -140 - 24 * u, 0); breit(g, ganz, L, 170);
      for (const [x, y, s] of AUGEN_GANZ) { const [X, Y] = L.p(x, y), R = 9 * z; schein(g, X, Y, R * 3.4, LICHT, .5 * k); schein(g, X, Y, R * 1.1, KERN, .5 * k, .75); faeden(g, X, Y, s, R * 1.3, t, .85 * k); }
      seite(g, W * .60, .86, NACHT); rand(g, .45, NACHT); dunst(g, t, H * .56, H * .62, .7, 46); dunst(g, t + 5, H * .74, H * .4, .6, 80); funken(g, t, 22, 23); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_FAENGER: Intro = { id: 'faenger', lade: () => fertig ??= mitAuftritt(baue(), 'faenger', ART), frei: () => { auftrittFrei('faenger'); fertig = undefined; } };
