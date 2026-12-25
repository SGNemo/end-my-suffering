/** Der Kerzenprinz: 1 Augen glimmen auf (unsere gemalten Augen), 2 harter Schnitt auf die Krone, 3 langsam nach außen, 4 ganze Figur mit Namen.
 *  Beide Bilder stammen von der Person und bleiben unverändert, nur die Augen in der Nahaufnahme sind unsere (Orte in AUGEN, in Bildpunkten der Vorlage). */
import { BILD } from './assets.ts';
import { augenart } from './auge.ts';
import { AugenImBild, flammen, puls } from './augen_im_bild.ts';
import type { AugeImBild } from './augen_im_bild.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
const LICHT = [255, 150, 45] as const, KERN = [255, 208, 105] as const;
/** Flammen in der Vorlage: x, Fuß, Breite, Höhe. */
const FLAMMEN_NAH = [[213, 92, 34, 100], [392, 68, 34, 100], [525, 94, 24, 84], [593, 136, 34, 132]] as const, FLAMMEN_GANZ = [[320, 80, 13, 28], [350, 74, 13, 26], [384, 54, 16, 42], [421, 66, 14, 34], [448, 74, 12, 24]] as const;
/** Iris in der Nahaufnahme (Mitte, Halbmesser, Seite) und die Öffnung zwischen den Lidern. */
const AUGEN: AugeImBild[] = [{ x: 281.5, y: 668.5, R: 19.8, s: -1, m: [[259.5, 664.5], [303.5, 676.5], [303.5, 690], [259.5, 690]] }, { x: 495.4, y: 670, R: 20, s: 1, m: [[472.75, 677.25], [516.5, 666.5], [516.5, 691.25], [472.75, 691.25]] }];
const AUGEN_GANZ = [[361, 201, -1], [413, 196, 1]] as const;
export const PRINZ_AUGEN = augenart({ haut: { licht: '#a58792', schatten: '#5d4557', tief: '#1c1226', glut: '#d8643c' }, haar: { dunkel: '#120a22', bahn: '#24153f', hell: '#4c3480', kante: '#e6b4c4' }, schimmer: '#9a4a5c' }), ART = PRINZ_AUGEN;
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };

async function baue(): Promise<{ intro: Einstellung[]; menue: (g: Ctx, t: number) => void }> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_prinz_nah']!), ladeBild(BILD['p_intro_prinz_ganz']!)]), film = new Augenfilm(1920, 400, false, ART), [streif, so] = blatt(1920, 400);
  const feuerNah = flammen(nah, FLAMMEN_NAH), feuerGanz = flammen(ganz, FLAMMEN_GANZ), augenBild = new AugenImBild(ART), augen = (g: Ctx, L: Lage, t: number) => augenBild.male(g, L, AUGEN, t);
  // Hauptmenü: dieselbe Nahaufnahme links, rechts bleibt Platz für die Knöpfe. Das ruhende Bild wird einmal gerechnet
  let ruhend: HTMLCanvasElement | undefined; const ML = lage(384, 0, 478, -6, .96);
  const menue = (g: Ctx, t: number) => { if (!ruhend) { const [c, o] = blatt(W, H); seiten(o, nah, ML, 85); breit(o, nah, ML, 85); const v = o.createLinearGradient(0, 0, W, 0); v.addColorStop(.42, 'rgba(3,4,8,0)'); v.addColorStop(.60, 'rgba(3,4,8,.93)'); o.fillStyle = v; o.fillRect(0, 0, W, H); const u = o.createLinearGradient(0, H * .70, 0, H); u.addColorStop(0, 'rgba(3,4,8,0)'); u.addColorStop(1, 'rgba(3,4,8,.9)'); o.fillStyle = u; o.fillRect(0, 0, W, H); ruhend = c; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(ruhend, 0, 0); feuerNah(g, ML, t, .9); augen(g, ML, t); nebel(g, t, H * .62, H * .55, .30, 26); glut(g, t * .7, 16, 6, 31); };
  return { menue, intro: [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 200 * z, unten = H / 2 + 200 * z; so.clearRect(0, 0, 1920, 400); film.zeichne(so, .34 + .40 * Math.min(1, u), 1.6, [1, .6, .25], false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 400 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 90); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 90), W, 90); } rand(g, .85); nebel(g, t, H * .4, H * .4, .14 * an, 60); glut(g, t, 9, 5, 5, an * .7); } },
    { s: .6, ein: 'schnitt', male(g, t, u) { const L = lage(384, 212, W / 2, H / 2, 2.58 - .05 * u); male(g, nah, L); feuerNah(g, L, t, 1); rand(g, .6); nebel(g, t, H * .62, H * .6, .30, 70); glut(g, t, 22, 8, 11); } },
    { s: .95, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), L = lage(384, 640 - 89 * u, W / 2, H / 2, 1.7 - .72 * u); seiten(g, nah, L, 85); breit(g, nah, L, 85); feuerNah(g, L, t, .9); augen(g, L, t); rand(g, .7); nebel(g, t, H * .55, H * .62, .34, 60); glut(g, t, 26, 7, 17); } },
    { s: 1.4, ein: 'dunkel', male(g, t, u) { const z = 1.34 + .045 * u, L = lage(384, 0, W * .665, 16, z), k = puls(t); seiten(g, ganz, L, 150); breit(g, ganz, L, 150); const v = g.createLinearGradient(0, 14, 0, 36); v.addColorStop(0, '#020306'); v.addColorStop(1, 'rgba(2,3,6,0)'); g.fillStyle = v; g.fillRect(0, 0, W, 36); feuerGanz(g, L, t, .9);
      for (const [x, y, s] of AUGEN_GANZ) { const [X, Y] = L.p(x, y), R = 9 * z; schein(g, X, Y, R * 3.4, LICHT, .5 * k); schein(g, X, Y, R * 1.1, KERN, .5 * k, .75); augenBild.faeden(g, X, Y, s, R * 1.2, t, .8 * k); }
      seite(g); rand(g, .35); nebel(g, t, H * .60, H * .62, .34, 50); glut(g, t, 24, 7, 23); name(g, 'Der', 'Kerzenprinz', sanft(.10, .42, u)); } },
  ] };
}
let fertig: ReturnType<typeof baue> | undefined; const hol = () => fertig ??= baue();
export const INTRO_PRINZ: Intro = { id: 'prinz', lade: async () => (await hol()).intro, frei: () => { /* steht auch im Hauptmenü */ } };
/** Der Held groß im Hauptmenü, zeichnet die ganze Fläche. */
export const prinzMenue = async (): Promise<(g: Ctx, t: number) => void> => (await hol()).menue;
