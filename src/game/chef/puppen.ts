/** Die vergessenen Porzellanpuppen im Theater: Sie hängen neben der Marionette an ihren Fäden, zucken mit, wenn sie zuschlägt, und solange sie einen Faden verliert, stürzt auch von ihnen eine ab. Echt gerendert in sechs Gliedern (`tools/art/quellen/puppen.py`), hier an den Gelenken verbunden: Jede ist eine kleine Gliederkette, die wirklich fällt, schwingt und liegen bleibt. */
import { BILD } from '../assets.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import type { Zeichnung } from '../heldlicht.ts';
import { ladeBild } from '../intro.ts';
import * as N from '../natur.ts';
import { K } from '../shaders.ts';
import type { Stage } from '../stage.ts';

/** Erster Bildplatz, sechs Glieder: Kopf, Rumpf, Oberarm, Unterarm, Oberschenkel, Unterschenkel. */ const PLATZ = HB.n + 142;
/** Länge jedes Glieds in Punkten bei Größe 1. */ const LANG = [48, 55, 31, 40, 38, 46] as const;
/** Punkte: 0 Scheitel, 1 Hals, 2 Hüfte, dann je Seite Ellbogen, Hand, Knie, Fuß. */ const KNOTEN = 11, SCHULTER = 17, BECKEN = 9;
/** Wo sie hängen: x, Höhe des Scheitels, Größe, Boden, auf den sie fallen. In dieser Reihenfolge stürzen sie ab. */
const ORTE = [[1096, 150, 1.30, 566], [1738, 196, 1.42, 600], [912, 128, 1.04, 508], [1864, 112, 1.12, 545]] as const;
interface Puppe { x: number; oben: number; k: number; boden: number; px: Float64Array; py: Float64Array; ax: Float64Array; ay: Float64Array; /** Länge des Fadens am Scheitel, sein Ziel. */ l: number; ziel: number; ab: number; auf: number; /** Wie hoch die Hände gezogen sind. */ hebt: [number, number]; vh: [number, number]; will: [number, number]; bis: number; lag: boolean }
let bilder: HTMLImageElement | null = null;
export const ladePuppen = async (): Promise<void> => { bilder ??= await ladeBild(BILD['p_marionette_puppen']!); };

export class Puppen {
  private st: Stage; private P: Puppe[]; private rest = 0; private t = NaN;
  constructor(st: Stage) {
    this.st = st;
    if (bilder) for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = 320; c.height = 290; c.getContext('2d')!.drawImage(bilder, i % 3 * 320, Math.floor(i / 3) * 290, 320, 290, 0, 0, 320, 290); (c as Zeichnung).gemalt = true; st.r.heroPic(PLATZ + i, c); }
    this.P = ORTE.map(([x, oben, k, boden]) => {
      const y = [0, 48, 103, 78, 116, 78, 116, 140, 186, 140, 186], s = [0, 0, 0, -20, -22, 20, 22, -10, -11, 10, 11], py = Float64Array.from(y, v => oben + v * k), px = Float64Array.from(s, v => x + v * k);
      return { x, oben, k, boden, px, py, ax: px.slice(), ay: py.slice(), l: oben + 60, ziel: oben + 60, ab: -99, auf: -99, hebt: [0, 0], vh: [0, 0], will: [0, 0], bis: 0, lag: false };
    }); for (let i = 0; i < 180; i++) this.rechne(1 / 120, i / 120);
  }
  /** Alle zucken mit ihr: `seite` in Richtung ihres Schlags, die Arme fliegen hoch. */
  zuckt(kraft: number, seite: number, dauer = .5): void {
    if (this.st.calm) kraft *= .3; for (const [i, p] of this.P.entries()) { if (p.ab > p.auf) continue; this.st.after(.03 * i, () => { p.will = [(.6 + .4 * Math.sin(i * 2.3)) * Math.min(1, kraft), (.6 + .4 * Math.cos(i * 1.7)) * Math.min(1, kraft)]; p.bis = this.st.t + dauer; for (const j of [1, 2, 8, 10]) p.ax[j]! -= seite * kraft * (j > 2 ? 1.5 : .8); p.ay[0]! += kraft * .7; }); }
  }
  /** So viele hängen noch, die übrigen stürzen ab oder werden wieder hochgezogen. */
  haengt(n: number): void {
    const t = this.st.t; this.P.forEach((p, i) => { const soll = i >= this.P.length - n, ist = p.ab <= p.auf; if (soll === ist) return; if (soll) { p.auf = t + .08 * i; p.lag = false; p.l = Math.hypot(p.px[0]! - p.x, p.py[0]! + 60); } else { p.ab = t + .12; p.ax[4]! += 3; } });
  }
  private rechne(d: number, t: number): void {
    for (const p of this.P) {
      const { px: X, py: Y, ax: A, ay: B, k } = p, los = p.ab > p.auf && t >= p.ab, G = 2100 * d * d, D = los ? .996 : .988;
      for (let i = 0; i < KNOTEN; i++) { const x = X[i]!, y = Y[i]!, w = this.st.calm ? 0 : .010 * Math.sin(t * .8 + p.x * .01 + i * .1); X[i] = x + (x - A[i]!) * D + w * .1; Y[i] = y + (y - B[i]!) * D + G; A[i] = x; B[i] = y; }
      if (!los) p.l += (p.ziel - p.l) * Math.min(1, d * 5);
      for (const s of [0, 1] as const) { const w = t < p.bis ? p.will[s] : 0; p.vh[s] += ((w - p.hebt[s]) * 260 - p.vh[s] * 17) * d; p.hebt[s] += p.vh[s] * d; }
      const zieh = (a: number, b: number, l: number, wa = .5): void => { const x = X[b]! - X[a]!, y = Y[b]! - Y[a]!, q = Math.hypot(x, y) || 1, f = (q - l) / q; X[a]! += x * f * wa; Y[a]! += y * f * wa; X[b]! -= x * f * (1 - wa); Y[b]! -= y * f * (1 - wa); };
      /** Von einem Punkt am Rumpf aus: quer versetzt zur Achse Hals-Hüfte. */
      const an = (o: number, s: number, i: number, l: number): void => { const rx = X[2]! - X[1]!, ry = Y[2]! - Y[1]!, q = Math.hypot(rx, ry) || 1, sx = X[o]! + s * ry / q * -1, sy = Y[o]! + s * rx / q, x = X[i]! - sx, y = Y[i]! - sy, w = Math.hypot(x, y) || 1, f = (w - l) / w; X[i]! -= x * f * .75; Y[i]! -= y * f * .75; X[o]! += x * f * .25; Y[o]! += y * f * .25; };
      for (let n = 0; n < 7; n++) {
        if (!los) { const x = X[0]! - p.x, y = Y[0]! + 60, q = Math.hypot(x, y) || 1; if (q > p.l) { X[0]! -= x * (1 - p.l / q); Y[0]! -= y * (1 - p.l / q); }
          for (const s of [0, 1] as const) if (p.hebt[s] > .03) { const i = s ? 6 : 4, zx = X[1]! + (s ? 46 : -46) * k, zy = Y[1]! - 34 * k * p.hebt[s] + 60 * k * (1 - p.hebt[s]), f = .14 * Math.min(1, p.hebt[s]); X[i]! += (zx - X[i]!) * f; Y[i]! += (zy - Y[i]!) * f; } }
        zieh(0, 1, LANG[0] * k); zieh(1, 2, LANG[1] * k); an(1, -SCHULTER * -k, 3, LANG[2] * k); an(1, -SCHULTER * k, 5, LANG[2] * k); zieh(3, 4, LANG[3] * k, .35); zieh(5, 6, LANG[3] * k, .35); an(2, BECKEN * k, 7, LANG[4] * k); an(2, -BECKEN * k, 9, LANG[4] * k); zieh(7, 8, LANG[5] * k, .4); zieh(9, 10, LANG[5] * k, .4);
        // Kopf knickt nicht unter die Schultern
        const rx = X[1]! - X[2]!, ry = Y[1]! - Y[2]!, q = Math.hypot(rx, ry) || 1, tx = X[1]! + rx / q * LANG[0] * k, ty = Y[1]! + ry / q * LANG[0] * k; const bx = (tx - X[0]!) * .02, by = (ty - Y[0]!) * .02; X[0]! += bx; Y[0]! += by; X[1]! -= 2 * bx; Y[1]! -= 2 * by; X[2]! += bx; Y[2]! += by; /* Kräfte heben sich auf, sonst fliegt eine liegende Puppe davon */
        if (los) for (let i = 0; i < KNOTEN; i++) { const b = p.boden - (i === 0 ? 14 : 7) * k + (i % 3) * 3; if (Y[i]! > b) { Y[i] = b; A[i] = X[i]! - (X[i]! - A[i]!) * .72; if (B[i]! < b) B[i] = b + Math.min(2.4, (b - B[i]!) * .22); } }
      }
      if (los && !p.lag && Y[2]! > p.boden - 26 * k) { p.lag = true; const x = X[2]!, st = this.st; st.after(0, () => { N.staub(st, x, p.boden, { r: 95 * k, al: .5, farbe: [.40, .36, .30] }); N.splitter(st, x, p.boden - 10, p.boden, 7, { farbe: [[.34, .32, .27], [.90, .87, .78]], kraft: .55, r: [3, 8] }); st.shake(3); }); }
    }
  }
  /** Rechnet weiter und zeichnet. `hell`: wie stark man sie sieht, 0 bis 1. */
  male(hell = 1): void {
    const st = this.st, t = st.t; if (!bilder || hell < .02) return; if (Number.isNaN(this.t)) this.t = t; this.rest = Math.min(.1, this.rest + Math.max(0, t - this.t)); this.t = t; const d = 1 / 120; while (this.rest >= d) { this.rechne(d, t - this.rest); this.rest -= d; }
    for (const p of this.P) {
      const { px: X, py: Y, k } = p, los = p.ab > p.auf && t >= p.ab, qa = t - p.ab, tief = los && qa > .5 ? p.boden - 60 : -520, rx = X[2]! - X[1]!, ry = Y[2]! - Y[1]!, q = Math.hypot(rx, ry) || 1, nx = -ry / q, ny = rx / q; let o = 0;
      const glied = (b: number, x0: number, y0: number, x1: number, y1: number, flip = 1): void => {
        const l = Math.hypot(x1 - x0, y1 - y0), rot = Math.atan2(-(x1 - x0), y1 - y0), scale = (LANG[b]! * k * 290 / 240) / HB.h, u = 170 * scale; if (l < 1) return;
        st.r.sprites.push({ atlas: 'hero', f: String(PLATZ + b), x: (x0 + x1) / 2 - Math.sin(rot) * u, y: (y0 + y1) / 2 + Math.cos(rot) * u, z: tief + .1 * o++, rot, sq: 1, scale, flip, al: hell, hi: .42, wh: 0, die: 0, tint: [.02, .05, .05, .30], rim: [.05, .16, .13], left: false, ghost: 0, bleibt: true });
      };
      for (const [s, a, b] of [[-1, 9, 10], [1, 7, 8]] as const) { glied(5, X[a]!, Y[a]!, X[b]!, Y[b]!, -s); glied(4, X[2]! + nx * s * BECKEN * k, Y[2]! + ny * s * BECKEN * k, X[a]!, Y[a]!, s); }
      for (const [s, a, b] of [[-1, 5, 6], [1, 3, 4]] as const) { glied(3, X[a]!, Y[a]!, X[b]!, Y[b]!, s); if (s < 0) glied(2, X[1]! + nx * s * SCHULTER * k, Y[1]! + ny * s * SCHULTER * k + 4 * k, X[a]!, Y[a]!, s); }
      glied(1, X[1]!, Y[1]!, X[2]!, Y[2]!); for (const [s, a] of [[-1, 5], [1, 3]] as const) glied(2, X[1]! + nx * s * SCHULTER * k, Y[1]! + ny * s * SCHULTER * k + 4 * k, X[a]!, Y[a]!, s); glied(0, X[0]!, Y[0]!, X[1]!, Y[1]! + 5 * k);
      // Fäden: am Scheitel straff, an den Händen locker. Gerissen schnellt der Rest nach oben
      const G: V3 = [.56, .72, .66], G2: V3 = [.12, .22, .19], faden = (x0: number, y0: number, x1: number, y1: number, hang: number, amp: number): void => { const n = hang > 3 ? 7 : 1; for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, f = (w: number): [number, number] => [x0 + (x1 - x0) * w, y0 + (y1 - y0) * w + hang * 4 * w * (1 - w)], a = f(u), b = f(v); st.r.lines.seg(K.LINE, a[0], a[1], b[0], b[1], .7, 2.4, G, G, G2, amp * hell); } };
      if (!los) { faden(p.x, -60, X[0]!, Y[0]!, 0, .30); for (const [i, s] of [[4, -1], [6, 1]] as const) faden(p.x + s * 40 * k, -60, X[i]!, Y[i]!, 0, .20); }
      else if (qa < .9) { const u = 1 - (1 - Math.min(1, qa / .9)) ** 3; faden(p.x, -60, p.x + 18 * Math.sin(qa * 16) * (1 - u), p.oben * (1 - u) - 60 * u, 4, .4 * (1 - u)); }
    }
  }
}
