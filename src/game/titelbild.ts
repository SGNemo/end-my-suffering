/** Bild hinter dem Hauptmenü: Helden auf dem Felsen, Bosse im Himmel, links Platz für die Knöpfe. Das Bild stammt vom Auftraggeber (story_titelbild,
 *  eingesetzt mit tools/art/geschichte/einbau.py) und bleibt unverändert, hier kommen nur Licht, Nebel und Funken dazu. Orte in Punkten von 1920 × 1080. */
import { BILD } from './assets.ts';
import { H, W, glut, ladeBild, nebel, schein } from './intro.ts';
import type { Ctx } from './intro.ts';
type Licht = { x: number; y: number; r: number; f: readonly [number, number, number]; k: number; /** Flackern je Sekunde: Kerzen schnell, Augen kaum. */ v: number };
const KERZE = [255, 160, 60] as const;
const LICHTER: Licht[] = [
  ...[[1121, 495], [1131, 500], [1138, 487], [1147, 500], [1158, 491], [1168, 498]].map(([x, y]) => ({ x: x!, y: y!, r: 20, f: KERZE, k: .5, v: 9 })), { x: 1145, y: 495, r: 150, f: KERZE, k: .26, v: 5 },
  // Augen von Gevatter Tod und Glöckner, der Spiegel der Königin, die Flöte
  ...[[1308, 177], [1331, 169]].map(([x, y]) => ({ x: x!, y: y!, r: 26, f: [215, 230, 255] as const, k: .5, v: .5 })), ...[[1016, 290], [1039, 286]].map(([x, y]) => ({ x: x!, y: y!, r: 24, f: [235, 230, 90] as const, k: .5, v: .8 })),
  { x: 1690, y: 175, r: 150, f: [255, 50, 70], k: .2, v: .7 }, { x: 1775, y: 330, r: 120, f: [60, 255, 140], k: .13, v: .9 }];
let bild: Promise<HTMLCanvasElement> | undefined;
const hol = (): Promise<HTMLCanvasElement> => bild ??= ladeBild(BILD['p_titelbild']!).then(b => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d')!.drawImage(b, 0, 0, W, H); return c; });
export async function titelMenue(): Promise<(g: Ctx, t: number) => void> {
  const b = await hol();
  return (g, t) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(b, 0, 0);
    LICHTER.forEach((l, i) => schein(g, l.x, l.y, l.r, l.f, l.k * (.78 + .14 * Math.sin(t * l.v + i * 2.1) + .08 * Math.sin(t * l.v * 2.3 + i * 4.7))));
    nebel(g, t, H * .5, H * .4, .22, 22); glut(g, t * .6, 14, 5, 31);
  };
}
