/** Glöckner und Spiegelkönigin im Kampf: 3D-Modelle (`gloeckner3d.ts`, `koenigin3d.ts`, dort auch ihre Haltungen). Hier stehen Ablauf, Aura, Augenglut und Glasbruch.
 *  Nach links geht es zum Helden. */
import { HB } from './gl.ts';
import type { V3 } from './gl.ts';
import type { Bild } from './impact.ts';
import { K } from './shaders.ts';
import { Glasbruch } from './glasbruch.ts';
import { bewege } from './posen.ts';
import { datei } from './assets.ts';
import { G_POSEN, Gloeckner3D } from './gloeckner3d.ts';
import type { Held3D } from './held3d.ts';
import { K_POSEN, Koenigin3D, type KPose } from './koenigin3d.ts';
import { bogen } from './tusche.ts';
import type { Actor, Stage } from './stage.ts';

type P = [number, number]; type Box = { x: number; y: number; w: number; h: number };
/** Haltung eines 3D-Modells, dazu `wisch` (schleift diese andere Haltung hinter sich her) und `bogen` (Bahn der Handglocke). */ type Haltung = KPose;
/** orte: wovon seine Effekte ausgehen, auge: eigene Augen statt derer des Grundmodells. */ type Boss3D = Held3D & { orte(): Record<string, P>; auge?(): P[] };
/** Ein 3D-Modell mit dem, was der Ablauf unten braucht. */
class Modellfigur {
  private h: Boss3D | null = null; private neu: () => Boss3D; private t = 0;
  constructor(neu: () => Boss3D) { this.neu = neu; }
  async lade(): Promise<void> { const h = this.neu(); await h.lade(datei('held.glb')); this.h = h; }
  frei(): void { this.h?.frei(); this.h = null; }
  male(p: Haltung, x: number, y: number, dt: number, t: number, S: number, a: Box): HTMLCanvasElement { this.t = t; return this.h!.male(p, x, y, dt, t, S, a, (t + 1.3) % 6.7 < .13 ? 1 : 0); }
  wische(p: Haltung, alt: Haltung, x: number, y: number, t: number, S: number, a: Box): HTMLCanvasElement { this.t = t; return this.h!.wische(p, [mische(alt, p, .35), mische(alt, p, .7)], [], x, y, t, S, a, ['#000', '#000', '#000']); }
  ort(n: string, sonst: P): P { return this.h?.orte()[n] ?? sonst; }
  /** Ort in einer Haltung, die gerade nicht zu sehen ist. Vor dem Malen aufrufen. */
  in(p: Haltung, n: string, sonst: P): P { if (!this.h) return sonst; this.h.setze(p, this.t); this.h.scene.updateMatrixWorld(true); return this.ort(n, sonst); }
  augen(): P[] { return this.h?.auge?.() ?? this.h?.leuchten().augen ?? []; }
}
const stufe = (a: number, b: number, x: number): number => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Ein Blatt in der Zeit: steht bis `bis` (Sekunden). `weg`: wie weit am Weg zum Ziel (0 bis 1), `z` Höhe, `fliegt`: Weg und Höhe laufen über das ganze Blatt, sonst sitzt er sofort. */
export interface Takt { bis: number; b: string; weg?: number; z?: number; rot?: number; sq?: number; fliegt?: boolean; zittert?: number; /** Königin: zerspringt (von 0 bis 1) oder setzt sich zusammen. */ glas?: 'weg' | 'da' | /** Ende: Risse laufen über sie */ 'riss' | /** und die Scherben fliegen. */ 'flieg' }
export interface Akt { t0: number; T: Takt[]; nach: number }
type Name = 'gloeckner' | 'koenigin';
/** wild: zweite Phase (Glöckner) oder schutzlos (Königin). */
export interface Figur { p: Modellfigur; blatt: string; wild: number; seit: number; akt: Akt | null; spur: [number, number, number][][]; bruch: Glasbruch | null; bruchVon: string; name: string }
const macht = (n: Name): Figur => ({ p: new Modellfigur(() => n === 'koenigin' ? new Koenigin3D() : new Gloeckner3D()), blatt: '', wild: 0, seit: -9, akt: null, spur: [], bruch: null, bruchVon: '', name: '' });
export const FIGUR = { gloeckner: macht('gloeckner'), koenigin: macht('koenigin') };
const laedt: Partial<Record<Name, Promise<unknown>>> = {};
export const ladeFigur = async (n: Name): Promise<void> => { await (laedt[n] ??= FIGUR[n].p.lade()); };
export const raeumeFigur = (n: Name): void => { if (!laedt[n]) return; delete laedt[n]; FIGUR[n].blatt = ''; FIGUR[n].bruch = null; FIGUR[n].p.frei(); };
/** Vor jedem Kampf: alles auf Anfang. */
export const neu = (n: Name): void => { const F = FIGUR[n]; F.akt = null; F.wild = 0; F.seit = -9; F.blatt = ''; F.spur = []; F.bruchVon = ''; };
export const BLAETTER: Record<Name, Record<string, Haltung>> = { gloeckner: G_POSEN, koenigin: K_POSEN };
/** Womit sie steht, solange nichts geschieht: Er schnauft, in der zweiten Phase bebt er schon mit erhobener Glocke. Sie lauscht zum Spiegel, schutzlos zittert sie. */
function ruhe(n: Name, t: number, wild: boolean, ruhig: boolean): string {
  if (n === 'gloeckner') { const u = t % 5.2; return wild ? !ruhig && t % .5 < .17 ? 'bebt' : 'wacht' : u > 4.1 && u < 4.7 ? 'schnauft' : 'ruhe'; }
  return wild ? !ruhig && t % .7 < .17 ? 'bangt' : 'matt' : t % 8.4 > 6.6 ? 'lauscht' : 'steht';
}
const mische = (a: Haltung, b: Haltung, k: number): Haltung => { const o = { ...b } as Record<string, unknown>; for (const n of Object.keys(b) as (keyof Haltung)[]) { const u = a[n], v = b[n]; if (Array.isArray(v) && Array.isArray(u)) o[n] = v.map((q, i) => (u[i] as number) + ((q as number) - (u[i] as number)) * k); else if (typeof v === 'number' && typeof u === 'number') o[n] = u + (v - u) * k; } return o as unknown as Haltung; };
/** Ein Bild der Figur, wischt mit dem Blatt davor, wenn `neu` noch frisch ist. */
function bildVon(n: Name, name: string, wischt: boolean, x: number, y: number, t: number, S: number): HTMLCanvasElement {
  const T = BLAETTER[n], b = T[name]!, F = FIGUR[n].p, v = b.wisch && wischt ? T[b.wisch] : undefined; if (!v) return F.male(b, x, y, 1 / 12, t, S, HB);
  const A = b.bogen ? F.in(v, 'glocke', [120, -380]) : null, E = A && F.in(b, 'glocke', [-150, -20]), c = F.wische(b, v, x, y, t, S, HB); if (!A || !E) return c;
  // Bahn der Handglocke: vom Blatt davor in den Einschlag, um seine Schulter
  const M: P = [20, -190], w = (p: P) => Math.atan2(p[1] - M[1], p[0] - M[0]), r = (p: P) => Math.hypot(p[0] - M[0], p[1] - M[1]), a0 = w(A), a1 = w(E) > a0 ? w(E) - Math.PI * 2 : w(E), W: [P, P][] = [];
  for (let i = 0; i <= 18; i++) { const k = i / 18, a = a0 + (a1 - a0) * k, R = r(A) + (r(E) - r(A)) * k, o = (q: number): P => [(HB.x + M[0] + Math.cos(a) * R * q) * S, (HB.y + M[1] + Math.sin(a) * R * q) * S]; W.push([o(.88), o(1.14)]); }
  const g = c.getContext('2d')!; g.globalCompositeOperation = 'destination-over'; bogen(g, W, ['#1a1404', '#c99a1c', '#fffbd0'], true); g.globalCompositeOperation = 'source-over'; return c;
}
const LICHT: Record<Name, V3> = { gloeckner: [.80, 1, .16], koenigin: [1, .10, .16] };
const AURA: Record<Name, number[]> = { gloeckner: [.26, .10, .36, .42, .12, .56, .02, .06, .05], koenigin: [.62, .20, .78, .02, .10, .03, .05, .12, .09] };
/** Augen des gezeigten Blatts, ab dem Fuß. */ const augen: Record<Name, P[]> = { gloeckner: [], koenigin: [] };
/** Wann im Tod das Licht der Augen ausgeht. */ const AUS = { gloeckner: 1.35, koenigin: 1.0 };
/** Bildpunkt eines Orts der gezeigten Haltung auf dem Kampfplatz (`ort` in `boss.json`). */
export function ort(n: Name, a: Actor, name: string, sonst: P): P { const [x, y] = a.at(0), q = FIGUR[n].p.ort(name, sonst); return [x + q[0] * a.scale, y + q[1] * a.scale]; }
/** Spielt Blätter ab. (dx, dy): Weg bis zum Ziel auf dem Kampfplatz, Zeiten durch das Tempo geteilt. */
export function spiele(st: Stage, n: Name, a: Actor, T: Takt[], weg: P = [0, 0], nach = .3): void {
  FIGUR[n].akt = { t0: st.t, T, nach }; bewege(st, a, T, weg, nach);
}
/** Einschlagbild eines Bosses, nur bei einem starken Angriff (`stage.stark`), sonst geschieht hier nichts. Dann nach denselben Regeln wie bei allen (`darfVoll`): kurz, nie im ruhigen Modus, nie ab Tempo 4×. */
export function bossbild(st: Stage, x: number, y: number, c: V3, bild: Bild, winkel: number, /** 0: Kamera und Licht bleiben still (Gevatter Tod). */ ruck = 34): void { if (!st.stark) return; /* gewöhnliche Hiebe leuchten nur, siehe raumlicht.ts */ if (st.calm || st.tempo > 2.5 || !st.darfVoll(false)) return st.halt(.05); st.halt(.1); st.einschlag = { x, y, c, bild, winkel, t0: performance.now(), dur: 120 / Math.max(1, st.tempo * .7) }; if (ruck) { st.gegenlicht(x, y); st.kamera.ruck(st.t, winkel, ruck); } }
/** Was gerade zu sehen ist: ein Blatt oder nichts (Ruhe), dazu wie weit es schon in die Ruhe übergeht. */
function blattJetzt(F: Figur, t: number): { T: Takt; i: number; k: number; rein: number } | null {
  const A = F.akt; if (!A) return null; const q = t - A.t0, i = A.T.findIndex(x => q < x.bis), L = A.T.at(-1)!; if (i >= 0) { const ab = i ? A.T[i - 1]!.bis : 0; return { T: A.T[i]!, i, k: 0, rein: (q - ab) / (A.T[i]!.bis - ab) }; }
  if (q < L.bis + A.nach) return { T: L, i: A.T.length, k: (q - L.bis) / A.nach, rein: 1 }; F.akt = null; return null;
}
/** stirbt: läuft einmal, sobald die Figur besiegt ist, und spielt ihr Ende ab. */
export function figur(n: Name, stirbt: (st: Stage, a: Actor) => void): NonNullable<Actor['zeichner']> {
  const F = FIGUR[n], C = LICHT[n]; let tot = 0;
  return (st, a, x, y, sy, o, die, born) => {
    if (a.dead && !tot) { tot = 1; a.mods = []; stirbt(st, a); }
    const t = st.t, c = a.clip, m = a.scale, u = stufe(0, .8, t - F.seit), wild = F.seit < 0 ? 0 : F.wild ? u : 1 - u;
    if (c?.n === 't' && !F.akt && !a.dead) spiele(st, n, a, [{ bis: .11, b: 'treff1' }, { bis: .30, b: 'treff2' }], [0, 0], .26);
    const B = blattJetzt(F, t), tod = a.dead ? t - a.dead : -1, frisch = !!B && B.k === 0 && B.rein * (B.T.bis - (F.akt?.T[B.i - 1]?.bis ?? 0)) < .07;
    // Zwölf Bilder je Sekunde, jedes neue Blatt sofort: wirkt gezeichnet
    const name = B && B.k === 0 ? B.T.b : ruhe(n, t, F.wild > 0, st.calm), uhr = Math.floor(t * (B?.T.glas ? 24 : 12)), b = `${uhr}|${name}|${B ? B.i : ''}|${frisch}|${st.r.quality}`; let glas = 1;
    if (b !== F.blatt) {
      if (F.name !== name) { F.name = name; F.spur = []; /* neues Blatt, die Augen ziehen keine Linie quer durchs Gesicht */ }
      F.blatt = b; const S = Math.max(.7, 1.7 * st.r.quality); let bild = bildVon(n, name, frisch && st.tempo < 4, x, y, t, S);
      if (B?.T.glas) { F.bruch ??= new Glasbruch(); const g = B.T.glas, w = `${F.akt?.t0}|${g === 'flieg' ? B.i - 1 : B.i}`, s = S; if (F.bruchVon !== w) { F.bruchVon = w; F.bruch.nimm(bild, g === 'riss' ? 30 : 46, HB.x * s, (HB.y - (g === 'riss' ? 130 : 190)) * s, B.i + 1); } const k = g === 'da' ? 1 - B.rein : g === 'riss' ? Math.min(1, B.rein * (B.T.bis - (F.akt?.T[B.i - 1]?.bis ?? 0)) / .84) : B.rein; bild = g === 'riss' ? F.bruch.reisst(k, s) : g === 'flieg' ? F.bruch.fliegt(k * (B.T.bis - (F.akt?.T[B.i - 1]?.bis ?? 0)), s, .36, 1 - stufe(.5, 1, k)) : F.bruch.fliegt(.42 * k * k, s, 0, 1 - stufe(.55, 1, k)); }
      st.r.heroPic(HB.n + 2, bild); augen[n] = F.p.augen();
    }
    if (B?.T.glas) glas = B.T.glas === 'riss' ? 1 : B.T.glas === 'da' ? B.rein : 1 - B.rein;
    const k = (1 - die) * born * glas, puls = st.calm ? 1 : .88 + .12 * Math.sin(t * (2.6 + 3 * wild)), lebt = !a.dead || !!a.geht && tod < AUS[n]; if (a.dead && a.geht) die = Math.max(0, Math.min(1, (tod - a.geht + 1.1) / 1.05));
    if (n === 'koenigin' && tod > 0 && a.geht) die = 0;
    if (lebt) for (const [i, q] of augen[n].entries()) { const X = x + q[0] * m, Y = y + q[1] * m, g = n === 'gloeckner' ? 1 : .42; st.r.add.glow(X, Y, (30 + 14 * wild) * g, C, (.5 + .35 * wild) * puls * k, .8); st.r.add.glow(X, Y, 9 * g, [1, 1, .85], .5 * puls * k, .7);
      // Glut zieht aus den Augen nach hinten weg
      if (!st.calm) for (let j = 0; j < 9; j++) { const v = ((t * .55 + j / 9 + i * .4) % 1 + 1) % 1; st.r.add.glow(X + (8 + 34 * v) * g * (i ? 1 : .6), Y - 46 * v * g + 5 * Math.sin(v * 7 + t * 2 + i), (4 + 9 * v) * g, C, (.22 + .25 * wild) * (1 - v) * Math.min(1, v * 6) * k, 1.1); } }
    // In schnellen Bewegungen ziehen die Augen Linien hinter sich her
    if (lebt && !st.calm) { const S = augen[n].map(([u, v]): [number, number, number] => [x + u * m, y + v * m, t]); S.forEach((p, i) => { const L = F.spur[i] ??= [], z = L.at(-1); if (z && Math.hypot(z[0] - p[0], z[1] - p[1]) > 170) L.length = 0; if (!z || Math.hypot(z[0] - p[0], z[1] - p[1]) > 4) L.push(p); while (L.length && t - L[0]![2] > .1) L.shift(); for (let j = 1; j < L.length; j++) { const u = L[j - 1]!, v = L[j]!; if (Math.hypot(u[0] - v[0], u[1] - v[1]) < 7) continue; const al = (1 - (t - v[2]) / .1) ** 1.5 * k; st.r.lines.seg(K.LINE, u[0], u[1], v[0], v[1], 2.2 * al, 8, C, C, C, .5 * al); } }); }
    /* In der Mitte der Figur: So beleuchtet sie nur ihre Umgebung, nicht sich selbst flach */ st.r.lights.push({ x, y: y - 110, r: 440, s: (.26 + .22 * wild) * k * puls, c: C }); st.r.add.glow(x, y + 4, 220, C, (.10 + .06 * wild) * k, .16);
    st.r.sprites.push({ atlas: 'hero', f: String(HB.n + 2), x, y, z: sy, rot: o.rot, sq: o.sq, scale: m, flip: 1, al: a.al * born * (n === 'gloeckner' && a.dead ? (1 - die) ** 1.3 : 1), hi: Math.max(o.hi, n === 'gloeckner' ? .3 : .3), wh: o.wh, die, tint: o.tint, rim: C, left: false, ghost: 0, aura: a.dead ? .15 : ((n === 'gloeckner' ? .24 : .4) + .4 * wild) + (st.calm ? 0 : .05 * Math.sin(t * 3)), auraM: AURA[n] });
  };
}
