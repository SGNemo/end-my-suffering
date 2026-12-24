/** Kamera im Kampf: Sie geht mit dem Schlag mit und fällt danach langsam zurück. Alle Zeiten in Spielsekunden, während eines Stillstands steht also auch sie. */
export interface Lage { x: number; y: number; z: number; dx: number; dy: number; }
interface Fahrt { t0: number; x: number; y: number; k: number; rein: number; halt: number; aus: number; }
interface Ruck { t0: number; x: number; y: number; }
const MITTE = { x: 1060, y: 600 }, /** Näher geht sie nie heran, darüber wird das Bild weich. */ NAH = .27;
export class Kamera {
  private F: Fahrt[] = []; private R: Ruck[] = [];
  leer(): void { this.F = []; this.R = []; }
  /** Geht auf einen Punkt zu: k = .1 heißt 10 % näher. */
  fahrt(t0: number, x: number, y: number, k: number, rein: number, halt: number, aus: number): void { this.F.push({ t0, x, y, k, rein, halt, aus }); if (this.F.length > 8) this.F.shift(); }
  /** Stoß in Schlagrichtung, federt einmal über und steht. weit in Bildpunkten. */
  ruck(t0: number, winkel: number, weit: number): void { this.R.push({ t0, x: Math.cos(winkel) * weit, y: Math.sin(winkel) * weit * .7 }); if (this.R.length > 5) this.R.shift(); }
  lage(t: number): Lage {
    this.F = this.F.filter(f => t < f.t0 + f.rein + f.halt + f.aus); this.R = this.R.filter(r => t < r.t0 + .7);
    let k = 0, x = MITTE.x * .004, y = MITTE.y * .004, g = .004, dx = 0, dy = 0;
    for (const f of this.F) { const q = t - f.t0; if (q < 0) continue; const w = f.k * (q < f.rein ? (q / f.rein) ** 3 : q < f.rein + f.halt ? 1 : (1 - (q - f.rein - f.halt) / f.aus) ** 2.6); k += w; x += f.x * w; y += f.y * w; g += w; }
    for (const r of this.R) { const q = t - r.t0; if (q < 0) continue; const w = Math.exp(-q * 9) * Math.cos(q * 13); dx -= r.x * w; dy -= r.y * w; }
    const z = 1 + Math.min(NAH, k), c = { x: x / g, y: y / g }, mitte = Math.min(1, k / .25) * .45, grenz = (v: number, a: number, b: number) => Math.max(-a, Math.min(b, v));
    // Das Ziel rückt etwas zur Bildmitte, der Rand des Bilds bleibt dabei außerhalb. Ein paar Punkte Überstand fängt der Zeichner ab.
    return { ...c, z, dx: grenz(dx + (960 - c.x) * mitte, (1920 - c.x) * (z - 1) + 12, c.x * (z - 1) + 12), dy: grenz(dy + (540 - c.y) * mitte, (1080 - c.y) * (z - 1) + 8, c.y * (z - 1) + 8) };
  }
}
