/** Die sechs Lebenslichter im Kampf gegen Gevatter Tod: vorn in der Mitte eine Reihe Kerzen, unter jeder das Bild dessen, dem sie gehört.
 *  Kerzen und Bilder sind ein gemaltes Blatt, neu gemalt nur bei einer Änderung. Flammen und das Hütchen kommen jedes Bild dazu. Nur die Flammen flackern leicht. */
import * as N from './natur.ts';
import { TROOP_IDS } from '../core/data.ts';
import type { TroopId } from '../core/data.ts';
import { BILD } from './assets.ts';
import { HB } from './gl.ts';
import type { Stage } from './stage.ts';
type G = CanvasRenderingContext2D;
/** k: 1 brennt, 0 aus. Dazwischen wird gerade gelöscht oder angezündet. */
interface Licht { wen: TroopId | null; an: boolean; k: number; hoch: number; hut: number }
const ORT = [1010, 782] as const, ABSTAND = 92, DOCHT = 58, S = 2, blatt = (): [HTMLCanvasElement, G] => { const c = document.createElement('canvas'); c.width = HB.w * S; c.height = HB.h * S; const g = c.getContext('2d')!; return [c, g]; };
/** Kopf im Bild jeder Figur: Mitte als Anteil von Breite und Höhe, Radius als Anteil der Breite. */
const KOPF: Record<string, [number, number, number]> = { held: [.5, .6, .5], egel: [.72, .30, .33], priesterin: [.68, .33, .25], knecht: [.42, .17, .33], kroete: [.70, .38, .34], wolf: [.80, .42, .25], irrlicht: [.52, .44, .38], kraehe: [.55, .40, .30], knochen: [.55, .40, .32], ranke: [.50, .45, .40], schwan: [.55, .38, .34], reh: [.42, .38, .40], falada: [.55, .45, .42], zinn: [.60, .40, .36], maeher: [.42, .50, .40] };
const bilder = new Map<string, HTMLImageElement>();
/** heldbild: Auswahlbild des Helden, der gerade spielt. */
export async function ladeLichter(heldbild: string): Promise<void> { await Promise.all([heldbild, ...TROOP_IDS].map(async n => { const q = BILD[n === heldbild ? n : 'p_' + n]; if (bilder.has(n) || !q) return; const i = new Image(); i.src = q; await i.decode(); bilder.set(n, i); })); }

export class Lichter {
  reihe: Licht[]; private c: HTMLCanvasElement; private g: G; private stand = ''; private hutDa = false; private st: Stage; private lebt: (t: TroopId) => boolean;
  constructor(st: Stage, truppen: TroopId[], lebt: (t: TroopId) => boolean, n = 6) {
    this.st = st; this.lebt = lebt; [this.c, this.g] = blatt(); this.reihe = Array.from({ length: n }, (_, i) => ({ wen: truppen[i] ?? null, an: false, k: 0, hoch: .92 + .16 * (Math.abs(Math.sin(i * 7.3 + 1)) % 1), hut: 0 })); st.run(1e9, () => this.zeichne());
  }
  private ort(i: number): [number, number] { return [ORT[0] + (i - (this.reihe.length - 1) / 2) * ABSTAND, ORT[1]]; }
  /** Dochtspitze einer Kerze im Spielbild. */
  docht(i: number): [number, number] { const [x, y] = this.ort(i); return [x, y - 58 - DOCHT * this.reihe[i]!.hoch]; }
  /** Welche Kerze gemeint ist. Ohne `wen` eine des Helden: gelöscht wird von rechts, angezündet in umgekehrter Folge. */
  finde(wen: TroopId | undefined, an: boolean): number { if (wen) return this.reihe.findIndex(l => l.wen === wen); const L = this.reihe.map((l, i) => l.wen === null && l.an !== an ? i : -1).filter(i => i >= 0); return an ? L[0] ?? -1 : L.at(-1) ?? -1; }
  zuendeAn(i: number, delay = 0): void { const l = this.reihe[i]; if (!l) return; l.an = true; this.st.run(.5, (_, p) => { l.k = Math.max(l.k, p); }, delay); this.st.after(delay + .5, () => { if (l.an) l.k = 1; }); }
  /** Das Hütchen senkt sich, bei `vor` ist die Flamme weg, dann hebt es sich wieder. */
  loesche(i: number, vor: number): void { const l = this.reihe[i]; if (!l) return; l.an = false; this.st.run(vor + .9, q => { l.hut = q < vor ? .02 + .98 * (q / vor) ** 1.6 : q < vor + .4 ? 1 : Math.max(0, 1 - (q - vor - .4) / .5); if (!l.an) l.k = Math.min(l.k, q < vor * .8 ? 1 : Math.max(0, 1 - (q - vor * .8) / (vor * .2))); }); this.st.after(vor + .9, () => { l.hut = 0; if (!l.an) l.k = 0; }); }
  /** Anteil der brennenden Heldenkerzen, die Krone zeigt dasselbe. */
  held(): number { const L = this.reihe.filter(l => !l.wen); return L.filter(l => l.an).length / Math.max(1, L.length); }
  private zeichne(): void {
    const r = this.st.r, t = this.st.t; for (const l of this.reihe) if (l.wen && l.an && !this.lebt(l.wen)) { l.an = false; l.k = 0; }
    const stand = this.reihe.map(l => l.k > .5 ? 1 : 0).join(''); if (stand !== this.stand) { this.stand = stand; this.male(); r.heroPic(HB.n + 18, this.c); }
    r.sprites.push({ atlas: 'hero', f: String(HB.n + 18), x: ORT[0], y: ORT[1], z: ORT[1], rot: 0, sq: 1, scale: 1, flip: 1, al: 1, hi: 1, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [0, 0, 0], left: false, ghost: 0 });
    this.reihe.forEach((l, i) => { const [x, y] = this.docht(i);
      if (l.k > 0) { const f = this.st.calm ? 1 : .94 + .04 * Math.sin(t * 9 + i * 2.3) + .02 * Math.sin(t * 21 + i * 5.1), k = l.k * f, dx = this.st.calm ? 0 : .7 * Math.sin(t * 5 + i * 1.7); r.add.glow(x, y - 6, 62, [1, .56, .18], .34 * k, 1); N.feuer(this.st, x + dx, y + 3, 50 * l.k, { ruhig: true, breite: 17, saat: i * .16 + .05, amp: 1.15 * k }); r.lights.push({ x, y: y - 6, r: 170, s: .34 * k, c: [1, .62, .28] }); }
      if (l.hut > 0) { if (!this.hutDa) { this.hutDa = true; const [c, g] = blatt(); hut(g); r.heroPic(HB.n + 19, c); } r.sprites.push({ atlas: 'hero', f: String(HB.n + 19), x, y: y + 9 - 74 * (1 - l.hut), z: ORT[1] + 1, rot: 0, sq: 1, scale: 1, flip: 1, al: Math.min(1, l.hut * 5), hi: 1, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [0, 0, 0], left: false, ghost: 0 }); } });
  }
  private male(): void {
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); g.lineJoin = 'round';
    this.reihe.forEach((l, i) => { const an = l.k > .5, h = DOCHT * l.hoch - 7, x = HB.x + (i - (this.reihe.length - 1) / 2) * ABSTAND; g.setTransform(S, 0, 0, S, x * S, HB.y * S);
      // Bild im Messingring
      const R = 29, y = -R - 1; g.save(); g.beginPath(); g.arc(0, y, R, 0, 7); g.fillStyle = an ? '#2b2840' : '#0d0c14'; g.fill(); g.clip(); const b = bilder.get(l.wen ?? this.st.wer.bild); if (b) { const [kx, ky, kr] = KOPF[l.wen ?? 'held']!, s = R / (kr * b.width); g.filter = an ? 'brightness(1.25)' : 'grayscale(1) brightness(.38)'; g.drawImage(b, -kx * b.width * s, y - ky * b.height * s, b.width * s, b.height * s); g.filter = 'none'; } g.restore();
      g.lineWidth = 6; g.strokeStyle = '#08070c'; g.beginPath(); g.arc(0, y, R + .5, 0, 7); g.stroke(); g.lineWidth = 2.6; g.strokeStyle = an ? '#c99a4a' : '#4a4656'; g.stroke();
      // Kerze auf einem kleinen Teller, Wachs läuft an den Seiten herab
      const w = 10.5, u = -2 * R - 3; g.lineWidth = 2; g.strokeStyle = '#08070c'; g.fillStyle = an ? '#8a6a34' : '#35323f'; g.beginPath(); g.ellipse(0, u + 1, 18, 4.6, 0, 0, 7); g.fill(); g.stroke();
      const wachs = g.createLinearGradient(0, u - h, 0, u); wachs.addColorStop(0, an ? '#fff0cf' : '#6d6c80'); wachs.addColorStop(.35, an ? '#d9c9c0' : '#565569'); wachs.addColorStop(1, an ? '#7d7c9c' : '#3a3949'); g.fillStyle = wachs;
      g.beginPath(); g.moveTo(-w, u); g.lineTo(-w, u - h + 3); g.quadraticCurveTo(-w * .4, u - h - 2 + 3 * Math.sin(i * 3), 0, u - h + 1); g.quadraticCurveTo(w * .6, u - h - 3, w, u - h + 2); g.lineTo(w, u); g.quadraticCurveTo(0, u + 5, -w, u); g.fill(); g.stroke();
      g.save(); g.clip(); g.fillStyle = 'rgba(20,16,40,.42)'; g.fillRect(w * .28, u - h - 5, w, h + 12); g.restore(); g.lineWidth = 1.5;
      for (const [a, d] of [[-w + 2.5, .42], [-w * .2, .22], [w - 3, .34]] as const) { const D = h * (d + .12 * Math.sin(i * 5 + a)); g.beginPath(); g.moveTo(a - 2, u - h + 3); g.lineTo(a - 2, u - h + D); g.arc(a, u - h + D, 2, Math.PI, 0, true); g.lineTo(a + 2, u - h + 3); g.strokeStyle = 'rgba(12,9,22,.7)'; g.stroke(); }
      g.strokeStyle = an ? '#2a1408' : '#0c0b12'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, u - h + 1); g.quadraticCurveTo(1, u - h - 4, an ? 0 : 2.5, u - h - 8); g.stroke(); });
  }
}
/** Messinghütchen wie am Stab, Fußpunkt = Mitte der Öffnung. */
function hut(g: G): void {
  g.setTransform(S, 0, 0, S, HB.x * S, HB.y * S); g.lineJoin = 'round'; const form = (): void => { g.beginPath(); g.moveTo(-17, 0); g.lineTo(-17, -6); g.lineTo(-14, -8); g.quadraticCurveTo(-5, -20, -3, -44); g.quadraticCurveTo(0, -48, 3, -44); g.quadraticCurveTo(5, -20, 14, -8); g.lineTo(17, -6); g.lineTo(17, 0); g.quadraticCurveTo(0, 5, -17, 0); };
  g.strokeStyle = '#0a0705'; g.lineWidth = 4; g.beginPath(); g.arc(0, -52, 6, 0, 7); g.stroke(); g.strokeStyle = '#c99a4a'; g.lineWidth = 2; g.stroke();
  form(); g.fillStyle = '#d8a94e'; g.fill(); g.save(); g.clip(); g.fillStyle = '#6b4a1e'; g.beginPath(); g.moveTo(3, -50); g.quadraticCurveTo(3, -18, 6, 6); g.lineTo(20, 6); g.lineTo(20, -50); g.fill(); g.fillStyle = 'rgba(255,240,190,.75)'; g.beginPath(); g.moveTo(-3, -40); g.quadraticCurveTo(-4, -18, -11, -8); g.lineTo(-8, -8); g.quadraticCurveTo(-3, -18, -1.6, -40); g.fill(); g.restore();
  form(); g.strokeStyle = '#0a0705'; g.lineWidth = 2.4; g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-15, -7); g.quadraticCurveTo(0, -2, 15, -7); g.stroke();
}
