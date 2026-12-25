import type { V3 } from './gl.ts';
/** Luft je Kampfplatz: Dunst in fünf Schichten zwischen den Dingen, Mondstrahlen und wie hell der Mond in Ruhe scheint. Gerechnet in FS_PLATZ mit der Entfernung aus `platz_<ort>_w` (tools/art/platz/tiefe.py). */
export interface Luft {
  /** Wie hell das stehende Mondlicht ist (1 = wie gerechnet) und seine Tönung. */ mond: number; ton: V3;
  /** Farbe des Dunsts, wie dicht, wie hoch er steht (Meter), wie schnell er zieht (Bildpunkte je Sekunde). */ dunst: V3; dicht: number; hoch: number; zug: number;
  /** Mondstrahlen durch Kronen und Wolken: Farbe, Neigung auf dem Bild, Mitte und halbe Breite in Bildpunkten. */ strahl?: V3; neig?: number; mitte?: number; breit?: number;
  /** Strahlen aus Fenstern: oben x, y, unten x, y, halbe Breite, Entfernung oben und unten (y der Szene). */ fenster?: [number, number, number, number, number, number, number][]; fensterLicht?: V3;
}
const L = (l: Luft): Luft => l;
export const LUFT: Record<string, Luft> = {
  wald: L({ mond: 5.6, ton: [.86, .98, 1.16], dunst: [.046, .064, .097], dicht: .42, hoch: 2.6, zug: 9, strahl: [.410, .536, .737], neig: .41, mitte: 1230, breit: 620 }),
  moor: L({ mond: 5.2, ton: [.84, 1.02, 1.08], dunst: [.038, .069, .076], dicht: .50, hoch: 2.1, zug: 12, strahl: [.240, .408, .456], neig: .28, mitte: 1330, breit: 560 }),
  stadt: L({ mond: 3.4, ton: [.88, 1.02, 1.08], dunst: [.024, .060, .050], dicht: .42, hoch: 3, zug: 7, strahl: [.088, .182, .172], neig: -.38, mitte: 900, breit: 700 }),
  lebkuchen: L({ mond: 5, ton: [.98, .94, 1.16], dunst: [.057, .038, .068], dicht: .40, hoch: 2.4, zug: 8, strahl: [.210, .186, .345], neig: .34, mitte: 900, breit: 560 }),
  dach: L({ mond: 2.4, ton: [.88, 1, 1.12], dunst: [.032, .047, .072], dicht: .40, hoch: 3.4, zug: 16, strahl: [.112, .154, .230], neig: -.12, mitte: 760, breit: 520 }),
  schloss: L({ mond: 2.6, ton: [.96, .97, 1.12], dunst: [.025, .023, .047], dicht: .30, hoch: 5, zug: 3, fensterLicht: [.078, .075, .156], fenster: [[1000, 130, 900, 560, 150, 13, 2], [1330, 130, 1210, 560, 110, 13, 2], [690, 130, 590, 560, 110, 13, 2]] }),
  gang: L({ mond: 2.6, ton: [.94, .98, 1.12], dunst: [.022, .022, .040], dicht: .30, hoch: 5, zug: 3, fensterLicht: [.090, .120, .217], fenster: [[354, 150, 540, 620, 105, 12, 1]] }),
  schlaf: L({ mond: 1.35, ton: [1.04, 1, .96], dunst: [.040, .019, .009], dicht: .30, hoch: 6, zug: 0, fensterLicht: [.135, .058, .020], fenster: [[378, 150, 215, 640, 100, 11, 0], [809, 150, 646, 640, 105, 11, 0], [1123, 150, 960, 640, 100, 11, 0], [1468, 150, 1305, 640, 95, 11, 0], [1843, 150, 1680, 640, 90, 11, 0]] }),
  hoehle: L({ mond: 1.7, ton: [1, .98, .96], dunst: [.031, .018, .008], dicht: .26, hoch: 5, zug: 0 }),
};
