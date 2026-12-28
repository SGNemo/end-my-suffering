/** Kamera im Kampf: In Ruhe steht sie etwas näher, treibt langsam und schwenkt weich zu dem, der gerade dran ist (`schaut`). Sie geht mit dem Schlag mit und fällt danach langsam zurück. Die Welt dahinter staffelt sich dabei (TIEFE in luft.ts). Alle Zeiten in Spielsekunden, während eines Stillstands steht also auch sie. */
export interface Lage { x: number; y: number; z: number; dx: number; dy: number; }
interface Fahrt { t0: number; x: number; y: number; k: number; rein: number; halt: number; aus: number; }
interface Ruck { t0: number; x: number; y: number; }
const /** Etwas links der Mitte: In Ruhe bleiben Gefährten und Feuer ganz im Bild. */ MITTE = { x: 880, y: 600 }, /** Näher geht sie nie heran, darüber wird das Bild weich. */ NAH = .29, /** So viel näher steht sie in Ruhe. */ GRUND = .085, /** Wie weit sie zu dem schwenkt, auf den sie schaut. */ SCHWENK = .27;
export class Kamera {
  private F: Fahrt[] = []; private R: Ruck[] = [];
  /** Wohin sie in Ruhe schaut. Zwei Stufen hintereinander, damit der Schwenk weich anläuft und weich endet. */ private ziel = MITTE.x; private a = MITTE.x; private b = MITTE.x; private zuletzt = 0; private nah = 0; private an = 1;
  leer(): void { this.F = []; this.R = []; this.ziel = this.a = this.b = MITTE.x; }
  /** Schaut zu einem Punkt des Felds, ohne Angabe zur Mitte. */ schaut(x: number = MITTE.x): void { this.ziel = x; }
  /** Erster Blick des Kampfs: nah bei den Gegnern, dann zieht sie auf, während der Held auftritt. */
  auftakt(t0: number, x: number, y: number): void { this.a = this.b = x; this.F.push({ t0: t0 - .01, x, y, k: .2, rein: .001, halt: .22, aus: 1.5 }); }
  /** Steht still und weit: ruhiger Modus und hohes Tempo. */ steht(still: boolean): void { this.an = still ? 0 : 1; }
  /** Geht auf einen Punkt zu: k = .1 heißt 10 % näher. */
  fahrt(t0: number, x: number, y: number, k: number, rein: number, halt: number, aus: number): void { this.F.push({ t0, x, y, k, rein, halt, aus }); if (this.F.length > 8) this.F.shift(); }
  /** Stoß in Schlagrichtung, federt einmal über und steht. weit in Bildpunkten. */
  ruck(t0: number, winkel: number, weit: number): void { this.R.push({ t0, x: Math.cos(winkel) * weit, y: Math.sin(winkel) * weit * .7 }); if (this.R.length > 5) this.R.shift(); }
  lage(t: number): Lage {
    this.F = this.F.filter(f => t < f.t0 + f.rein + f.halt + f.aus); this.R = this.R.filter(r => t < r.t0 + .7);
    const dt = Math.max(0, Math.min(.1, t - this.zuletzt)), e = 1 - Math.exp(-dt * 3.4); this.zuletzt = t; this.a += (this.ziel - this.a) * e; this.b += (this.a - this.b) * e; this.nah += ((GRUND + .013 * Math.sin(t * .23)) * this.an - this.nah) * (1 - Math.exp(-dt * 2));
    const X = this.b + 70 * Math.sin(t * .31), Y = MITTE.y + 14 * Math.sin(t * .19 + 1), k0 = Math.max(.004, this.nah);
    let k = this.nah, x = X * k0, y = Y * k0, g = k0, dx = (960 - X) * SCHWENK * this.an, dy = 0;
    for (const f of this.F) { const q = t - f.t0; if (q < 0) continue; const w = f.k * (q < f.rein ? (q / f.rein) ** 3 : q < f.rein + f.halt ? 1 : (1 - (q - f.rein - f.halt) / f.aus) ** 2.6); k += w; x += f.x * w; y += f.y * w; g += w; }
    for (const r of this.R) { const q = t - r.t0; if (q < 0) continue; const w = Math.exp(-q * 9) * Math.cos(q * 13); dx -= r.x * w; dy -= r.y * w; }
    const z = 1 + Math.min(NAH, k), c = { x: x / g, y: y / g }, mitte = Math.min(1, k / .25) * .45, grenz = (v: number, a: number, b: number) => Math.max(-a, Math.min(b, v));
    // Das Ziel rückt etwas zur Bildmitte, der Rand des Bilds bleibt dabei außerhalb. Ein paar Punkte Überstand fängt der Zeichner ab.
    return { ...c, z, dx: grenz(dx + (960 - c.x) * mitte, (1920 - c.x) * (z - 1) + 12, c.x * (z - 1) + 12), dy: grenz(dy + (540 - c.y) * mitte, (1080 - c.y) * (z - 1) + 8, c.y * (z - 1) + 8) };
  }
}
