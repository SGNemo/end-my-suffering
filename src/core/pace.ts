/** Wie lange ein Schritt auf dem Bildschirm braucht, bis der nächste beginnt. Gilt für Darstellung und Simulation. */
import type { Impulse, Step, StepKind } from './combat.ts';
import { fuse } from './fusion.ts';
import type { Glied } from './fusion.ts';

const LEAD: Record<StepKind, number> = {
  schlag: .72, biss: .46, blitz: .42, blutung: .28, platzen: .5, sprung: .42, takt: .3, heilung: .3, schild: .3,
  ladung: .2, scherben: .45, angriff: .5, ruf: .9,
  feuer: .3, feuertakt: .28, feuerstoss: .6,
  gift: .28, gifttakt: .28, seuche: .55, gnade: .5, strahl: .4, welle: .7,
};
const einzeln = (s: Step): number => s.by === 'gegner' && s.phase ? 1.8 : LEAD[s.kind] + (s.kind === 'blitz' ? .1 * Math.min(4, s.hits.length - 1) : 0);
/** Eine Fusion dauert so lange wie ihr längster Teil, mit etwas Zugabe, damit sie wirken kann. */
export const lead = (s: Glied): number => s.parts ? Math.max(...s.parts.map(einzeln)) + .12 * (s.parts.length - 1) : einzeln(s);
/** Eine Kette gilt als bekannt, wenn dieselben Glieder schon einmal zusammen liefen. */
export const signature = (imp: Impulse): string => [...new Set(imp.steps.map(s => s.by))].sort().join('+');

/** Tempo einer Kette: neue Ketten laufen voll, bekannte zügig, lange bekannte höchstens rund zwei Sekunden. */
export function tempo(imp: Impulse, seen: Set<string>): { rate: number; isNew: boolean } {
  const g = fuse(imp.steps), n = imp.steps.length, sig = signature(imp), isNew = n >= 3 && !seen.has(sig);
  const sum = g.reduce((a, s) => a + lead(s), 0);
  // Neue Kette: gedehnt, aber nie länger als gut fünf Sekunden.
  if (isNew) return { rate: Math.min(1.35, 5.2 / sum), isNew };
  return { rate: Math.min(1, 1.9 / sum), isNew };
}
export function duration(imp: Impulse, seen: Set<string>): number {
  const { rate } = tempo(imp, seen);
  return fuse(imp.steps).reduce((a, s) => a + lead(s) * rate, 0);
}
/** Wartezeit der Kampfuhr läuft auf dem Bildschirm gerafft. */
export const WAIT = 1;
