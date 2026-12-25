/** Der Totengräber: 1 Augen glimmen auf (unsere gemalten Augen), 2 harter Schnitt auf Schaufelblatt und Hand, 3 langsam nach außen, 4 auf dem Friedhof mit Namen.
 *  Beide Bilder stammen von der Person und bleiben unverändert, nur die Augen darin sind unsere, wie beim Kerzenprinzen. Orte (Augen, Schaufel) in Bildpunkten der Vorlage. */
import { BILD } from './assets.ts';
import { malIris } from './auge.ts';
import { ART_GRAB } from './graeber3d.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type RGB = readonly [number, number, number]; type P = readonly [number, number]; const TAU = Math.PI * 2, LICHT: RGB = [30, 130, 255], KERN: RGB = [150, 225, 255], NEBEL: RGB = [44, 122, 200], STAHL: RGB = [170, 225, 255];
/** Iris in der Vorlage (Mitte, Halbmesser, Seite) und die Öffnung zwischen den Lidern. */
interface Auge { x: number; y: number; R: number; s: 1 | -1; m: P[] }
export const AUGEN: Auge[] = [{ x: 307.3, y: 355.4, R: 12.2, s: -1, m: [[295.0, 354.7], [307.5, 355.8], [320.0, 358.3], [320.0, 368.3], [307.5, 369.0], [297.5, 365.8]] }, { x: 431.5, y: 355, R: 12.2, s: 1, m: [[419.2, 357.8], [430.8, 355.0], [444.2, 353.7], [444.2, 365.8], [431.7, 369.0], [419.2, 367.5]] }];
const AUGEN_GANZ: Auge[] = [{ x: 355.8, y: 187, R: 5.6, s: -1, m: [[350.0, 185.4], [355.8, 186.4], [362.1, 188.1], [362.1, 192.9], [355.8, 193.9], [351.2, 190.8]] }, { x: 410.7, y: 186.8, R: 5.6, s: 1, m: [[405.7, 187.8], [410.4, 186.4], [415.8, 185.8], [415.8, 192.1], [410.4, 193.9], [405.0, 191.8]] }];
/** Umriss des Schaufelblatts in der Nahaufnahme, darin läuft das Aufblitzen. */
const BLATT: P[] = [[655, 220], [688, 262], [706, 330], [703, 392], [682, 470], [651, 559], [583, 537], [572, 586], [520, 573], [533, 527], [493, 514], [508, 420], [537, 330], [588, 268]];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };

async function baue(): Promise<Einstellung[]> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_grab_nah']!), ladeBild(BILD['p_intro_grab_ganz']!)]), puls = (t: number) => .8 + .2 * Math.sin(t * 4.2);
  /** Weicher Schein neben dem Hochformat: nur die Helligkeit eines Randstreifens ab x, stark verwischt und nach außen dunkel. Spalte 0 liegt an der Bildkante. */
  const dunst = (b: HTMLImageElement, x: number, unscharf: number): HTMLCanvasElement => { const [d, du] = blatt(1200, 1280), [c, o] = blatt(1, 1280); o.drawImage(b, x, 0, 24, 1280, 0, 0, 1, 1280); du.filter = `blur(${unscharf}px)`; du.drawImage(c, -200, -100, 1600, 1480); du.filter = 'none'; const v = du.createLinearGradient(0, 0, 760, 0); v.addColorStop(0, 'rgba(0,3,10,.25)'); v.addColorStop(.5, 'rgba(0,3,10,.72)'); v.addColorStop(1, 'rgba(0,3,10,.96)'); du.fillStyle = v; du.fillRect(0, 0, 1200, 1280); return d; };
  /** Vorlage, deren Seitenkanten über links und rechts Bildpunkte weich auslaufen. */
  const saum = (b: HTMLImageElement, links: number, rechts: number): HTMLCanvasElement => { const [c, o] = blatt(b.width, b.height); o.drawImage(b, 0, 0); o.globalCompositeOperation = 'destination-out'; for (const [x, w] of [[0, links], [b.width, -rechts]] as const) if (w) { const v = o.createLinearGradient(x, 0, x + w, 0); v.addColorStop(0, '#000'); v.addColorStop(.35, 'rgba(0,0,0,.72)'); v.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = v; o.fillRect(Math.min(x, x + w), 0, Math.abs(w), b.height); } return c; };
  const DN = dunst(nah, 4, 46), DL = dunst(ganz, 60, 34), DR = dunst(ganz, 742, 34), nahWeich = saum(nah, 90, 110), ganzWeich = saum(ganz, 100, 52);
  const szene = (g: Ctx, l: HTMLCanvasElement, r: HTMLCanvasElement, b: HTMLCanvasElement, L: Lage) => { const s = L.s, h = b.height * s, ein = 120 * s; g.imageSmoothingQuality = 'high'; g.save(); g.translate(L.x + ein, 0); g.scale(-1, 1); g.drawImage(l, 0, L.y, l.width * s, h); g.restore(); g.drawImage(r, L.x + b.width * s - ein, L.y, r.width * s, h); g.drawImage(b, L.x, L.y, b.width * s, h); };
  const film = new Augenfilm(1920, 400, false, ART_GRAB), faden = new Augenfilm(64, 64, true, ART_GRAB), [streif, so] = blatt(1920, 400), BLAU = [.15, .55, 1] as const;
  // Unsere Iris, einmal gemalt, oben im Schatten des Lids
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', ART_GRAB); { const v = ig.createLinearGradient(0, -RI, 0, RI * .5); v.addColorStop(0, 'rgba(3,6,26,.75)'); v.addColorStop(.6, 'rgba(3,6,26,.22)'); v.addColorStop(1, 'rgba(3,6,26,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); ig.fillStyle = '#fff'; for (const [x, y, r] of [[-.36, .10, .13], [.42, .44, .10]] as const) { ig.beginPath(); ig.ellipse(x * RI, y * RI, r * RI, r * 1.25 * RI, .3, 0, TAU); ig.fill(); } }
  const augen = (g: Ctx, O: Auge[], L: Lage, t: number) => { const k = puls(t); for (const a of O) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s; g.save(); g.beginPath(); for (const p of a.m) g.lineTo(...L.p(...p)); g.closePath(); g.clip(); g.drawImage(iris, X - R * 1.5, Y - R * 1.5, R * 3, R * 3); g.restore(); schein(g, X, Y + R * .2, R * 3.4, LICHT, .42 * k); schein(g, X, Y + R * .3, R * 1.1, KERN, .3 * k, .7); g.save(); faden.faeden(g, { zu: 0, x: 0, y: 0, pup: 1, dreh: 0 }, t, 1, .85 * k, BLAU, 0, 56, [{ x: X, y: Y, s: a.s, R: R * 1.15 }]); g.restore(); } };
  /** Blauer Bodennebel als eigene Ebene, unten am dichtesten. */
  const boden = (g: Ctx, t: number, k: number, hoch = .5) => { nebel(g, t, H * (1.02 - hoch), H * hoch * 1.2, .6 * k, 46, NEBEL); nebel(g, t + 7, H * (1.04 - hoch * .6), H * hoch * .8, .8 * k, 84, NEBEL); };
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 200 * z, unten = H / 2 + 200 * z; so.clearRect(0, 0, 1920, 400); film.zeichne(so, .34 + .40 * Math.min(1, u), 1.6, BLAU, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 400 * z); g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${120 + 90 * an},${125 + 90 * an},255)`; g.fillRect(0, 0, W, H); g.restore(); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 90); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 90), W, 90); } rand(g, .85, [0, 0, 0]); nebel(g, t, H * .46, H * .3, .16 * an, 60, NEBEL); } },
    { s: .65, ein: 'schnitt', male(g, t, u) { const s = 1.45 - .02 * u, L = lage(590, 590, W * .62, H / 2, s); szene(g, DN, DN, nahWeich, L); // Schaufel und Faust rechts der Mitte, das Gesicht versinkt entlang des Stiels im Dunkeln
      const [ax, ay] = L.p(600, 395), v = g.createLinearGradient(ax - 101 * s, ay - 29 * s, ax - 385 * s, ay - 110 * s); v.addColorStop(0, 'rgba(0,2,8,0)'); v.addColorStop(.42, 'rgba(0,2,8,.84)'); v.addColorStop(1, 'rgba(0,2,8,.96)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      // Der eine harte Akzent: ein Lichtband läuft einmal über das Blatt und verglimmt
      const k = Math.min(1, .6 + u * 5) * (1 - sanft(.2, .85, u)), [X, Y] = L.p(612, 380), q = L.p(490 + 330 * sanft(-.35, .6, u), 0)[0]; g.save(); g.beginPath(); for (const p of BLATT) g.lineTo(...L.p(...p)); g.closePath(); g.clip(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = k; const w = g.createLinearGradient(q - 170, 0, q + 170, 90); w.addColorStop(0, 'rgba(150,190,215,.35)'); w.addColorStop(.5, 'rgba(255,255,255,1)'); w.addColorStop(1, 'rgba(150,190,215,.35)'); g.fillStyle = w; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'screen'; g.globalAlpha = .42 * k; g.fillRect(0, 0, W, H); g.restore();
      schein(g, X, Y, 460 * s, STAHL, .22 * k, .5); boden(g, t, .42, .34); } },
    { s: .95, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 1.5 - .655 * u, L = lage(384, 420 + 220 * u, W / 2, H / 2, s); szene(g, DN, DN, nahWeich, L); augen(g, AUGEN, L, t); rand(g, .75); boden(g, t, .8, .5); glut(g, t, 9, 4, 17, .45, LICHT, '#bfe2ff'); } },
    { s: 1.35, ein: 'dunkel', male(g, t, u) { const z = .845 + .02 * u, L = lage(384, 1280, W * .665, H, z); szene(g, DL, DR, ganzWeich, L); augen(g, AUGEN_GANZ, L, t); seite(g, W * .58, .8); rand(g, .45); boden(g, t, .85, .42); glut(g, t, 10, 4, 23, .45, LICHT, '#bfe2ff'); name(g, 'Der', 'Totengräber', sanft(.10, .42, u), [50, 150, 255], '#e6f0f8'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_GRAB: Intro = { id: 'grab', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
