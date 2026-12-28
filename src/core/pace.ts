/**
 * Der Takt einer Kette. Gilt für Darstellung und Simulation. Geplant werden die Einschläge, nicht die Anfänge: Ein Schritt mit Anlauf
 * (Schlag, Biss) beginnt früher, damit er auf seinen Schlag genau trifft. Was ein Treffer auslöst, zündet auf dem Treffer.
 */
import type { Impulse, Step, StepKind } from './combat.ts';
import { fuse } from './fusion.ts';
import type { Glied } from './fusion.ts';
import { chefTakt } from './chef/index.ts';

const LEAD: Record<StepKind, number> = {
  schlag: .72, biss: .46, blitz: .42, blutung: .28, platzen: .5, sprung: .42, takt: .3, heilung: .3, schild: .3,
  ladung: .2, scherben: .45, angriff: .64, ruf: .9,
  feuer: .3, feuertakt: .28, feuerstoss: .6,
  gift: .28, gifttakt: .28, seuche: .55, gnade: .5, strahl: .4, welle: .7,
  riss: .45, bruch: 1.5, spiegel: 1.2, zurueck: .7,
  lied: 1.7, ton: .35, befreit: 1.3, verklungen: .8, chef: .9, gross: 1.1, schere: .9, glut: .5, rachen: .55, trommel: .7, tinte: .6,
};
/** So lange braucht das Spiegelbild der Königin aus dem Spiegel bis zum Helden. */ const DOPPEL = .8;
const einzeln = (s: Step): number => s.kind === 'angriff' && s.spiegelt ? 1.3 : s.by === 'gegner' && s.phase ? 1.8 : s.kind === 'chef' ? chefTakt(s.was)[0] : LEAD[s.kind] + (s.kind === 'blitz' ? .1 * Math.min(4, s.hits.length - 1) : 0);
/** Eine Fusion dauert so lange wie ihr längster Teil, mit etwas Zugabe, damit sie wirken kann. */
export const lead = (s: Glied): number => s.parts ? Math.max(...s.parts.map(einzeln)) + .12 * (s.parts.length - 1) : einzeln(s);
/** Sekunden vom Beginn eines Schritts bis zum Einschlag, bei Tempo 1. */
const VOR: Partial<Record<StepKind, number>> = { schlag: .46, gnade: .46, biss: .22, blitz: .06, blutung: .04, sprung: .22, platzen: .1, scherben: .24, seuche: .14, feuerstoss: .06, welle: .3, strahl: .1, angriff: .3, ruf: .2, riss: .1, bruch: .35, spiegel: .3, zurueck: .3, lied: .7, ton: .1, befreit: .3, verklungen: .2, gross: .4, schere: .42, glut: .2, rachen: .3, trommel: .34, tinte: .1 };
/** Zweiter Hieb des Helden in derselben Kette: Er steht schon am Gegner. */
const NOCHMAL = .22, /** Kritischer Hieb am Anfang einer Kette: erst lauern, dann durchziehen. */ KRIT = .84, /** Mit den aufschlagenden Augen davor. */ KRIT_AUGE = 1.06, KRIT_KURZ = .52, WUCHT: StepKind[] = ['schlag', 'biss', 'gnade'], HIEB: StepKind[] = ['schlag', 'gnade'];
/** Lange Ketten ziehen an: bis zum vorletzten Glied werden die Abstände immer kürzer, der letzte Treffer bekommt seine Pause. */
const zug = (i: number, n: number): number => n < 5 || i === n - 1 ? 1 : 1 - .5 * Math.min(1, (i - 1) / Math.max(1, n - 3));
/** Zweimal dasselbe hintereinander: So weit liegen die Einschläge mindestens auseinander, damit jeder einzeln zu sehen ist. */
const ECHT: Partial<Record<StepKind, number>> = { blitz: .17, schlag: .26 };
export const flott = (rate: number): number => Math.min(2.1, Math.max(.75, 1 / rate));
export interface Plan { /** Beginn jedes Glieds. */ start: number[]; /** Einschlag jedes Glieds. */ treffer: number[]; ende: number; }
/** nah: Der erste kritische Hieb zeigt eine Nahaufnahme und braucht dafür länger. */
export function plan(G: Glied[], rate: number, nah: boolean | 'auge' = true): Plan {
  const start: number[] = [], treffer: number[] = []; let hieb = -1, letzte = 0;
  G.forEach((g, i) => {
    const vor0 = g.kind === 'chef' ? chefTakt(g.was)[1] : VOR[g.kind] ?? .05, held = HIEB.includes(g.kind) && (g.actor === 'main' || g.kind === 'gnade'), vor = g.spiegelt && g.kind === 'angriff' ? DOPPEL / flott(rate) : (held && hieb >= 0 ? NOCHMAL : held && g.krit && g.kind === 'schlag' ? nah === 'auge' ? KRIT_AUGE : nah ? KRIT : KRIT_KURZ : g.kind === 'schlag' && !held ? .3 : vor0) / (WUCHT.includes(g.kind) || g.kind === 'angriff' ? held && g.krit ? Math.max(1, flott(rate)) : flott(rate) : 1);
    if (!i) { start.push(0); treffer.push(vor); } else {
      const p = G[i - 1]!, takt = g.by === 'gegner' ? .5 : held ? .34 : WUCHT.includes(p.kind) || p.kind === 'angriff' ? .05 : ({ platzen: .34, feuerstoss: .34, seuche: .32, welle: .36, blitz: .27, scherben: .26 } as Partial<Record<StepKind, number>>)[g.kind] ?? .2;
      const breit = WUCHT.includes(p.kind) ? 0 : Math.min(.3, .06 * (p.hits.length - 1)) + (p.fusion ? .1 : 0), s = Math.max(treffer[i - 1]! + Math.max((takt + breit) * rate * zug(i, G.length), g.kind === p.kind && g.by !== 'gegner' ? ECHT[g.kind] ?? 0 : 0) - vor, start[i - 1]!, held ? hieb + .1 : 0); start.push(s); treffer.push(s + vor);
    }
    if (held) hieb = treffer[i]!; letzte = Math.max(letzte, treffer[i]! + Math.max(.2, lead(g) - vor) * rate);
  });
  return { start, treffer, ende: letzte };
}
/** Eine Kette gilt als bekannt, wenn dieselben Glieder schon einmal zusammen liefen. */
export const signature = (imp: Impulse): string => [...new Set(imp.steps.map(s => s.by))].sort().join('+');

/** Tempo einer Kette: neue Ketten laufen voll, bekannte zügig, lange bekannte höchstens rund zwei Sekunden. */
export function tempo(imp: Impulse, seen: Set<string>): { rate: number; isNew: boolean } {
  const g = fuse(imp.steps), n = imp.steps.length, sig = signature(imp), isNew = n >= 3 && !seen.has(sig);
  const sum = plan(g, 1).ende;
  // Neue Kette: gedehnt, aber nie länger als gut fünf Sekunden.
  if (isNew) return { rate: Math.min(1.5, 5.2 / sum), isNew };
  return { rate: Math.min(1, 1.9 / sum), isNew };
}
export function duration(imp: Impulse, seen: Set<string>): number {
  const { rate } = tempo(imp, seen);
  return plan(fuse(imp.steps), rate).ende;
}
/** Wartezeit der Kampfuhr läuft auf dem Bildschirm gerafft. */
export const WAIT = 1;
/** Passiert länger nichts, läuft der Rest der Pause schneller: Bildschirmsekunden für eine Sekunde der Kampfuhr, `el` Sekunden nach Beginn der Pause. Nur Anzeige, die Regeln merken davon nichts. */
export const raff = (el: number): number => el < 1.2 ? 1 : .4;
