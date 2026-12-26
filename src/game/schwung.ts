/** Zwischenphasen der Helden: Ein neues Blatt wird nicht hart hingestellt, der Körper reißt in wenigen Bildern hinein, schwingt über und setzt sich.
 *  Jeder Teil hat seine eigene Feder: erst die Hüfte, dann Brust und Kopf, zuletzt freie Hand und Waffe. Beim Einschlag (hart) steht die Haltung sofort und schwingt von dort weiter.
 *  Hier steht nur die Bewegung, die Haltungen selbst kommen weiter aus haltung.ts. */
import { flach, rund, FELDER, type Pose } from './haltung.ts';

/** Feder je Teil: Schnelle (1/s), Dämpfung (1 = ohne Überschwingen). */
const FEDER: Partial<Record<keyof Pose, [number, number]>> = {
  x: [46, 1], y: [44, .85], h: [46, .72], hr: [42, .70], cr: [35, .60], kr: [27, .58], fr: [58, 1], frr: [50, 1], fl: [58, 1], flr: [50, 1],
  g: [40, .66], az: [36, .60], el: [36, .56], ro: [40, .8], l: [30, .56], lf: [90, 1], sep: [50, 1], rutsch: [44, 1], er: [36, 1], elb: [36, 1], faust: [30, 1], wut: [20, 1],
};
const WINKEL = new Set<keyof Pose>(['x', 'y', 'az', 'el', 'ro']);
/** Füße gehen nie in den Boden, Werte zwischen 0 und 1 bleiben dort. */
const FUSS = new Set<keyof Pose>(['fr', 'fl']), EINS = new Set<keyof Pose>(['lf', 'faust', 'wut']);
const PLAN = FELDER.flatMap(([k, n]) => Array.from({ length: n }, (_, i) => ({ w: FEDER[k]![0], d: FEDER[k]![1], dreh: WINKEL.has(k), fuss: FUSS.has(k) && i === 1, eins: EINS.has(k), hand: k === 'g' || k === 'l' })));

/** Ort im Feld, Höhe, Tiefe im Boden. */ export type Ort = [number, number, number, number];
export class Schwung {
  private a: number[] | null = null; private v: number[] = []; private o: Ort | null = null; private ov = [0, 0, 0, 0];
  /** Vergisst alles, das nächste Bild steht sofort. */ frei(): void { this.a = null; this.o = null; }
  /** tempo: 1 normal, darunter schwer und träge. hart: sofort in der Haltung stehen, mit dem Schwung aus der letzten. */
  mit(p: Pose, dt: number, tempo: number, hart = false): Pose {
    const z = flach(p); if (!this.a) { this.a = z; this.v = z.map(() => 0); return p; }
    const a = this.a, v = this.v; for (let i = 0; i < z.length; i++) if (PLAN[i]!.dreh) z[i]! += 360 * Math.round((a[i]! - z[i]!) / 360);
    // Dreht er sich um mehr als eine Vierteldrehung, wäre jede Zwischenphase ein Bild von hinten durch die Brust: hart umsetzen
    const um = Math.abs(z[1]! - a[1]!) > 80 || Math.abs(z[0]! - a[0]!) > 80;
    if (hart || um) { for (let i = 0; i < z.length; i++) { const w = z[i]! - a[i]!, g = PLAN[i]!.hand ? .8 : 60; v[i] = um ? 0 : Math.max(-g, Math.min(g, w)) * 6; a[i] = z[i]!; } return p; }
    const n = Math.max(1, Math.ceil(dt * 120)), h = Math.min(dt, .1) / n;
    for (let s = 0; s < n; s++) for (let i = 0; i < z.length; i++) { const P = PLAN[i]!, w = P.w * tempo; v[i]! += (w * w * (z[i]! - a[i]!) - 2 * P.d * w * v[i]!) * h; a[i]! += v[i]! * h; }
    for (let i = 0; i < z.length; i++) { const P = PLAN[i]!; if (P.fuss && a[i]! < 0) { a[i] = 0; v[i] = 0; } if (P.eins) a[i] = Math.max(0, Math.min(1, a[i]!)); }
    return rund(a);
  }
  /** Dasselbe für Weg, Höhe und Tiefe im Boden, ohne Überschwingen. */
  ort(q: Ort, dt: number, hart: boolean): Ort {
    const o = this.o; if (!o || hart) { this.o = [...q]; this.ov = [0, 0, 0, 0]; return q; }
    const n = Math.max(1, Math.ceil(dt * 120)), h = Math.min(dt, .1) / n, w = 38; for (let s = 0; s < n; s++) for (let i = 0; i < 4; i++) { this.ov[i]! += (w * w * (q[i]! - o[i]!) - 2 * w * this.ov[i]!) * h; o[i]! += this.ov[i]! * h; } return [...o];
  }
}
