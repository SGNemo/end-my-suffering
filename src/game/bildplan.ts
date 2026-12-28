/**
 * Welche Treffer einer Kette ein Impact-Bild bekommen, steht fest, bevor sie läuft. Sonst nähme das erste kleine Glied dem großen Moment den Platz weg.
 * `gross`: volle Folge mit vier Blättern, `schwer`: zwei Blätter. Alles andere zeigt nur dann ein Bild, wenn weit genug davor und danach keins geplant ist (`darfVoll` in stage.ts).
 */
import type { Glied } from '../core/fusion.ts';
import type { StepKind } from '../core/combat.ts';

export type Stufe = 'gross' | 'schwer';
/** So lange stehen die Blätter, in echten Sekunden bei Tempo 1. Kürzer als etwa .12 übersieht man sie. */
export const SCHWER = .15, GROSS = .32;
/** Echte Sekunden zwischen zwei Bildern einer Kette, danach muss die Welt wieder zu sehen sein. */
export const ABSTAND = .62;
/** Wie viel ein Glied hermacht. Was hier fehlt, bekommt kein eigenes Bild. */
const WERT: Partial<Record<StepKind, number>> = { schere: 9, rachen: 7, trommel: 7, platzen: 8, feuerstoss: 8, seuche: 8, gnade: 7, welle: 5, schlag: 5, blitz: 4, biss: 4, scherben: 4, strahl: 3 };
const wert = (g: Glied): number => g.by === 'gegner' || !g.hits.some(h => h.dmg > 0) ? 0 : Math.max(...(g.parts ?? [g]).map(p => WERT[p.kind] ?? 0)) + (g.fusion ? 2 : 0) + (g.hits.some(h => h.dead) ? 3 : 0) + (g.kind === 'schlag' && g.actor !== 'main' ? -2 : 0);
const zuend = (g: Glied): boolean => (g.parts ?? [g]).some(p => p.zuend) && g.hits.some(h => h.dmg > 0);
/** treffer: Einschlag jedes Glieds in Spielsekunden, `sieg`: das Glied, das den Kampf gewinnt, sonst -1. */
export function bildplan(G: Glied[], treffer: number[], tempo: number, sieg = -1): Map<number, Stufe> {
  const M = new Map<number, Stufe>(), frei = (i: number, s: number) => [...M.keys()].every(k => Math.abs(treffer[k]! - treffer[i]!) >= s * tempo), nimm = (i: number, s: Stufe, d: number) => { if (i >= 0 && !M.has(i) && frei(i, d)) M.set(i, s); };
  const letzter = G.findLastIndex(g => g.by !== 'gegner' && g.hits.some(h => h.dmg > 0));
  nimm(sieg, 'gross', 0); G.forEach((g, i) => { if (zuend(g)) nimm(i, 'gross', ABSTAND); });
  G.forEach((g, i) => { if (g.krit && (g.kind === 'schlag' && g.actor === 'main' || g.kind === 'gnade')) nimm(i, 'schwer', ABSTAND); }); // bringt seine eigene Folge mit, hier nur der Platz dafür
  if (G.length >= 4) nimm(letzter, 'gross', G.length >= 5 ? .4 : ABSTAND);
  // Ab Tempo 4× nur noch die ganz großen Momente
  if (tempo < 4) G.map((g, i) => ({ i, w: wert(g) })).filter(x => x.w > 0).sort((a, b) => b.w - a.w || a.i - b.i).forEach(x => nimm(x.i, 'schwer', ABSTAND));
  return M;
}
