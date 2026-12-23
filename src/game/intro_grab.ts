/** Der Totengräber: 1 Augen glimmen auf (unsere gemalten Augen), 2 harter Schnitt auf Schaufelblatt und Hand, 3 langsam nach außen, 4 auf dem Friedhof mit Namen.
 *  Beide Bilder stammen von der Person und bleiben unverändert, nur die Augen darin sind unsere, wie beim Kerzenprinzen. Orte (Augen, Schaufel) in Bildpunkten der Vorlage. */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type RGB = readonly [number, number, number]; type P = readonly [number, number]; const TAU = Math.PI * 2, LICHT: RGB = [30, 130, 255], KERN: RGB = [150, 225, 255], NEBEL: RGB = [44, 122, 200], STAHL: RGB = [170, 225, 255];
/** Iris in der Vorlage (Mitte, Halbmesser, Seite) und die Öffnung zwischen den Lidern. */
interface Auge { x: number; y: number; R: number; s: 1 | -1; m: P[] }
const AUGEN: Auge[] = [{ x: 303.7, y: 481, R: 17.6, s: -1, m: [[281.7, 477], [325, 482.3], [325, 496.5], [311.7, 497.5], [295, 494], [281.7, 488.5]] }, { x: 487.5, y: 481, R: 17.6, s: 1, m: [[468, 481.8], [486.7, 478.7], [508.5, 477], [508.5, 490], [493.3, 496.6], [480, 497.5], [468, 496]] }];
/** Im Friedhofsbild sitzt das Gesicht aus der Nahaufnahme, auf .3 verkleinert (gesicht.py bei den Quellen). */
const AUGEN_GANZ: Auge[] = AUGEN.map(a => { const p = (x: number, y: number): P => [387 + (x - 400) * .3, 334 + (y - 755) * .3], [x, y] = p(a.x, a.y); return { x, y, R: a.R * .3, s: a.s, m: a.m.map(q => p(...q)) }; });
const ART = augenart({ iris: irisAus('#1496ff', '#5a62ff'), haut: { licht: '#8f93a4', schatten: '#3c4258', tief: '#0d1120', glut: '#3f86d8' }, haar: { dunkel: '#141a26', bahn: '#39465a', hell: '#7f90a6', kante: '#d4e6f4' }, schimmer: '#3a6aa8', licht: ['#eefaff', '#62c4ff', '#1560ff'] });
/** Umriss des Schaufelblatts in der Nahaufnahme, darin läuft das Aufblitzen. */
const BLATT: P[] = [[768, 303], [712, 338], [668, 385], [640, 440], [614, 530], [596, 620], [578, 712], [640, 735], [618, 800], [684, 828], [708, 748], [768, 766]];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };

async function baue(): Promise<Einstellung[]> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_grab_nah']!), ladeBild(BILD['p_intro_grab_ganz']!)]), puls = (t: number) => .8 + .2 * Math.sin(t * 4.2);
  /** Weicher Schein neben dem Hochformat: nur die Helligkeit eines Randstreifens ab x, stark verwischt und nach außen dunkel. Spalte 0 liegt an der Bildkante. */
  const dunst = (b: HTMLImageElement, x: number, unscharf: number): HTMLCanvasElement => { const [d, du] = blatt(1200, 1280), [c, o] = blatt(1, 1280); o.drawImage(b, x, 0, 24, 1280, 0, 0, 1, 1280); du.filter = `blur(${unscharf}px)`; du.drawImage(c, -200, -100, 1600, 1480); du.filter = 'none'; const v = du.createLinearGradient(0, 0, 760, 0); v.addColorStop(0, 'rgba(0,3,10,.25)'); v.addColorStop(.5, 'rgba(0,3,10,.72)'); v.addColorStop(1, 'rgba(0,3,10,.96)'); du.fillStyle = v; du.fillRect(0, 0, 1200, 1280); return d; };
  /** Vorlage, deren Seitenkanten über links und rechts Bildpunkte weich auslaufen. */
  const saum = (b: HTMLImageElement, links: number, rechts: number): HTMLCanvasElement => { const [c, o] = blatt(b.width, b.height); o.drawImage(b, 0, 0); o.globalCompositeOperation = 'destination-out'; for (const [x, w] of [[0, links], [b.width, -rechts]] as const) if (w) { const v = o.createLinearGradient(x, 0, x + w, 0); v.addColorStop(0, '#000'); v.addColorStop(.35, 'rgba(0,0,0,.72)'); v.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = v; o.fillRect(Math.min(x, x + w), 0, Math.abs(w), b.height); } return c; };
  // Rechts schneidet der Bildrand der Nahaufnahme die Schaufel an, deshalb kommt der Schein dort auch vom linken Rand
  const DN = dunst(nah, 4, 46), DL = dunst(ganz, 60, 34), DR = dunst(ganz, 742, 34), nahWeich = saum(nah, 90, 110), nahLinks = saum(nah, 110, 0), ganzWeich = saum(ganz, 100, 52);
  const szene = (g: Ctx, l: HTMLCanvasElement, r: HTMLCanvasElement, b: HTMLCanvasElement, L: Lage) => { const s = L.s, h = b.height * s, ein = 120 * s; g.imageSmoothingQuality = 'high'; g.save(); g.translate(L.x + ein, 0); g.scale(-1, 1); g.drawImage(l, 0, L.y, l.width * s, h); g.restore(); g.drawImage(r, L.x + b.width * s - ein, L.y, r.width * s, h); g.drawImage(b, L.x, L.y, b.width * s, h); };
  const film = new Augenfilm(1920, 400, false, ART), faden = new Augenfilm(64, 64, true, ART), [streif, so] = blatt(1920, 400), BLAU = [.15, .55, 1] as const;
  // Unsere Iris, einmal gemalt, oben im Schatten des Lids
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', ART); { const v = ig.createLinearGradient(0, -RI, 0, RI * .5); v.addColorStop(0, 'rgba(3,6,26,.75)'); v.addColorStop(.6, 'rgba(3,6,26,.22)'); v.addColorStop(1, 'rgba(3,6,26,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); ig.fillStyle = '#fff'; for (const [x, y, r] of [[-.36, .10, .13], [.42, .44, .10]] as const) { ig.beginPath(); ig.ellipse(x * RI, y * RI, r * RI, r * 1.25 * RI, .3, 0, TAU); ig.fill(); } }
  const augen = (g: Ctx, O: Auge[], L: Lage, t: number) => { const k = puls(t); for (const a of O) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s; g.save(); g.beginPath(); for (const p of a.m) g.lineTo(...L.p(...p)); g.closePath(); g.clip(); g.drawImage(iris, X - R * 1.5, Y - R * 1.5, R * 3, R * 3); g.restore(); schein(g, X, Y + R * .2, R * 3.4, LICHT, .42 * k); schein(g, X, Y + R * .3, R * 1.1, KERN, .3 * k, .7); g.save(); faden.faeden(g, { zu: 0, x: 0, y: 0, pup: 1, dreh: 0 }, t, 1, .85 * k, BLAU, 0, 56, [{ x: X, y: Y, s: a.s, R: R * 1.15 }]); g.restore(); } };
  /** Blauer Bodennebel als eigene Ebene, unten am dichtesten. */
  const boden = (g: Ctx, t: number, k: number, hoch = .5) => { nebel(g, t, H * (1.02 - hoch), H * hoch * 1.2, .6 * k, 46, NEBEL); nebel(g, t + 7, H * (1.04 - hoch * .6), H * hoch * .8, .8 * k, 84, NEBEL); };
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 200 * z, unten = H / 2 + 200 * z; so.clearRect(0, 0, 1920, 400); film.zeichne(so, .34 + .40 * Math.min(1, u), 1.6, BLAU, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 400 * z); g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${120 + 90 * an},${125 + 90 * an},255)`; g.fillRect(0, 0, W, H); g.restore(); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 90); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 90), W, 90); } rand(g, .85, [0, 0, 0]); nebel(g, t, H * .46, H * .3, .16 * an, 60, NEBEL); } },
    { s: .65, ein: 'schnitt', male(g, t, u) { const s = 1.46 - .02 * u, L = lage(768, 1272, W, H, s); szene(g, DN, DN, nahLinks, L); // rechter Bildrand auf rechtem Bildschirmrand: das Blatt wird vom Bildschirm angeschnitten
      const v = g.createLinearGradient(L.x - 260, 0, L.p(560, 0)[0], 0); v.addColorStop(0, 'rgba(0,2,8,.96)'); v.addColorStop(.4, 'rgba(0,2,8,.84)'); v.addColorStop(.82, 'rgba(0,2,8,.6)'); v.addColorStop(1, 'rgba(0,2,8,0)'); g.save(); g.fillStyle = v; g.fillRect(0, 0, W, L.p(0, 1080)[1]); g.restore(); { const h = L.p(0, 1080)[1], q = g.createLinearGradient(L.x - 260, 0, L.p(470, 0)[0], 0); q.addColorStop(0, 'rgba(0,2,8,.96)'); q.addColorStop(1, 'rgba(0,2,8,0)'); g.fillStyle = q; g.fillRect(0, h, W, H - h); }
      // Der eine harte Akzent: ein Lichtband läuft einmal über das Blatt und verglimmt
      const k = Math.min(1, .6 + u * 5) * (1 - sanft(.2, .85, u)), [X, Y] = L.p(690, 640), q = L.p(560 + 330 * sanft(-.35, .6, u), 0)[0]; g.save(); g.beginPath(); for (const p of BLATT) g.lineTo(...L.p(...p)); g.closePath(); g.clip(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = k; const w = g.createLinearGradient(q - 170, 0, q + 170, 90); w.addColorStop(0, 'rgba(150,190,215,.35)'); w.addColorStop(.5, 'rgba(255,255,255,1)'); w.addColorStop(1, 'rgba(150,190,215,.35)'); g.fillStyle = w; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'screen'; g.globalAlpha = .42 * k; g.fillRect(0, 0, W, H); g.restore();
      schein(g, X, Y, 460 * s, STAHL, .22 * k, .5); boden(g, t, .42, .34); } },
    { s: .95, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 1.5 - .655 * u, L = lage(384, 520 + 120 * u, W / 2, H / 2, s); szene(g, DN, DN, nahWeich, L); augen(g, AUGEN, L, t); rand(g, .75); boden(g, t, .8, .5); glut(g, t, 9, 4, 17, .45, LICHT, '#bfe2ff'); } },
    { s: 1.35, ein: 'dunkel', male(g, t, u) { const z = .845 + .02 * u, L = lage(384, 1280, W * .665, H, z); szene(g, DL, DR, ganzWeich, L); augen(g, AUGEN_GANZ, L, t); seite(g, W * .58, .8); rand(g, .45); boden(g, t, .85, .42); glut(g, t, 10, 4, 23, .45, LICHT, '#bfe2ff'); name(g, 'Der', 'Totengräber', sanft(.10, .42, u), [50, 150, 255], '#e6f0f8'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_GRAB: Intro = { id: 'grab', lade: () => fertig ??= baue() };
