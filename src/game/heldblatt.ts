/** Probe: Held als plastischer Körper aus den gezeichneten Kampfposen des Auftraggebers (`bossblatt.ts`) statt auf dem 3D-Grundmodell. Abläufe, Zeiten und Effekte bleiben, wie sie sind:
 *  Jede Haltung, die `stage.ts` verlangt, wird der nächstliegenden Zeichnung zugeordnet. Nahaufnahmen, Röntgen- und Lebkuchenbild nutzen weiter das Grundmodell. */
import { Blattfigur, type Blattpose } from './bossblatt.ts';
import { Graeber3D } from './graeber3d.ts';
import { FELDER, WAFFEN, flach, haltung, type Pose } from './haltung.ts';
import type { Zeichnung } from './heldlicht.ts';

/** Wie schwer jeder Wert beim Vergleich zählt: Strecken in Metern, Winkel in Grad. Gewicht und Waffe entscheiden, die Drehung zum Betrachter kaum. */
const MASS = FELDER.flatMap(([k, n]) => Array<number>(n).fill(({ x: .02, y: .008, h: 7, hr: .012, cr: .016, kr: .004, fr: 2, frr: .003, fl: 2, flr: .003, g: 3, az: .006, el: .010, ro: 0, l: .6, lf: .4, sep: .5, er: .1, elb: .1, faust: .1, wut: .2 } as Record<string, number>)[k] ?? 0));
const gerade = (z: Pose): Pose => z.y < 0 ? { ...z, y: -z.y } : z;
const G = WAFFEN.schaufel, H = (h: number, t: number) => haltung(G, h, t);
const AUS: Blattpose = { b: 'k2', lehn: -.07, sy: .975 }, SCHWUNG: Blattpose = { b: 'k2', lehn: .05, sy: 1.03 }, ZIEHT: Blattpose = { b: 'k2', lehn: .16 }, RENNT: Blattpose = { b: 'r4', lehn: .17, sy: .97 };
const STICH: Blattpose = { b: 'k3', lehn: .10, sx: 1.04 }, NACH: Blattpose = { b: 'k3', lehn: .04, sy: .97 }, BODEN: Blattpose = { b: 'k4', lehn: .12, sy: .97, kipp: 4 }, STECKT: Blattpose = { b: 'k4', lehn: .06 }, KNIET: Blattpose = { b: 'r2' };
const MUSTER: [Pose, Blattpose][] = [
  [G.ruhe, { b: 'k1' }], [G.kunst[1]![1], { b: 'k4', lehn: -.03, sy: 1.02 }], [G.kunst[2]![1], { b: 'k4', lehn: .05 }], ...G.kunst.slice(3, -1).map(([, z]): [Pose, Blattpose] => [z, { b: 'k3', lehn: -.10, kipp: -4 }]),
  ...[0, 1, 2, 3, 4].flatMap((h): [Pose, Blattpose][] => [[H(h, 1.13), AUS], [H(h, 1.36), RENNT], [H(h, 1.5), SCHWUNG], [H(h, 1.62), ZIEHT], ...(h === 1 ? [[H(h, 1.74), STICH], [H(h, 1.9), NACH], [H(h, 2.28), NACH]] : h === 2 ? [[H(h, 1.74), { b: 'k2', lehn: .08, sy: 1.05 }], [H(h, 1.9), SCHWUNG], [H(h, 2.28), NACH]] : [[H(h, 1.74), BODEN], [H(h, 1.9), BODEN], [H(h, 2.28), STECKT]]) as [Pose, Blattpose][]]),
  [G.krit[0]!, AUS], [G.krit[1]!, { b: 'k3', lehn: .16, sx: 1.08 }], [G.krit[2]!, STECKT],
  [G.treff[0]!, { b: 'r1' }], [G.treff[1]!, { b: 'r1', lehn: .08, sy: .97 }], [G.treff[2]!, { b: 'r1', lehn: -.16 }], [G.treff[3]!, KNIET], [G.treff[4]!, { ...KNIET, sy: 1.03, lehn: .04 }], [G.treff[5]!, { b: 'k3', lehn: -.12, kipp: -3 }],
  [G.zurueck[0]!, STECKT], [G.zurueck[1]!, { b: 'k4', sy: .94 }], [G.zurueck[2]!, { b: 'k2' }], [G.zurueck[3]!, SCHWUNG], [G.zurueck[4]!, { b: 'r4' }], [G.zurueck[5]!, { b: 'k1', sy: .97 }],
];
const ZAHLEN = MUSTER.map(([z, b]): [number[], Blattpose] => [flach(gerade(z)), b]);
/** alt: Was gerade steht, bleibt im Zweifel stehen, sonst flackert er zwischen zwei Zeichnungen. */
function naechste(z: Pose, alt: Blattpose | null): Blattpose { const a = flach(gerade(z)); let d = Infinity, b = ZAHLEN[0]![1]; for (const [m, q] of ZAHLEN) { let s = 0; for (let i = 0; i < m.length; i++) s += ((a[i]! - m[i]!) * MASS[i]!) ** 2; if (q === alt) s *= .7; if (s < d) { d = s; b = q; } } return b; }

export class GraeberBlatt extends Graeber3D {
  private F = new Blattfigur('grab'); private steht: Blattpose | null = null;
  override async lade(buf: ArrayBuffer): Promise<void> { await Promise.all([super.lade(buf), this.F.lade()]); }
  override male(p: Pose, x: number, y: number, dt: number, t: number, S: number, a: { w: number; h: number; x: number; y: number }): HTMLCanvasElement { const b = this.steht = naechste(p, this.steht), c = this.F.male(p.y < 0 ? { ...b, um: true } : b, x, y, dt, t, S, a) as Zeichnung; c.gemalt = false; return c; }
  override leuchten(): ReturnType<Graeber3D['leuchten']> { const [x0, y0] = this.F.ort('blatt', [0, -80]), [x1, y1] = this.F.ort('spitze', [30, -60]); return { kerzen: [], augen: this.F.augen(), schneide: Array.from({ length: 9 }, (_, i) => [x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8, 1]) }; }
  override knochen(n: string): [number, number] { return n === 'head' ? this.kopf() : /Hand|Arm/.test(n) ? this.F.ort('blatt', [0, -90]) : /Foot|Leg/.test(n) ? [0, -20] : [0, -110]; }
  override kopf(): [number, number] { const [u, v] = this.F.augen()[0] ?? [10, -130]; return [u, v - 6]; }
  override frei(): void { super.frei(); this.F.frei(); }
}
