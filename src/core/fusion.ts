/**
 * Fusionen: Passende Glieder einer Kette laufen auf dem Bildschirm als ein stärkerer Angriff.
 * Der Kampf ist da schon fertig gerechnet. Hier ändert sich nur, was zusammen gezeigt wird: Schaden und
 * Wirkungen sind die Summe der Teile, alle Folgen der Teile kommen weiter danach.
 */
import type { Hit, Step } from './combat.ts';

export type FusionId = 'roterblitz' | 'pestblitz' | 'blutfeuer' | 'pestfeuer' | 'flammenhieb' | 'donnerhieb' | 'blitzsturm' | 'hiebserie';
/** Ein Glied, wie es gezeigt wird. Mit `fusion` stehen in `parts` die ursprünglichen Schritte. */
export interface Glied extends Step { fusion?: FusionId; parts?: Step[]; }

const axt = (s: Step) => s.kind === 'schlag' && s.actor === 'main', blitz = (s: Step) => s.kind === 'blitz', feuer = (s: Step) => s.kind === 'feuer';
const gift = (s: Step) => s.kind === 'gift' || s.kind === 'gifttakt', stich = (s: Step) => s.by === 'stichflamme', stoss = (s: Step) => s.kind === 'feuerstoss' && !stich(s);
export interface Fusion { id: FusionId; name: string; a: (s: Step) => boolean; b: (s: Step) => boolean; max: number; }
/** Reihenfolge ist Vorrang: erst Element mit Element, dann Axt mit Element, dann Gleiches mit Gleichem. */
export const FUSIONEN: Fusion[] = [
  { id: 'roterblitz', name: 'Roter Blitz', a: blitz, b: feuer, max: 2 },
  { id: 'pestblitz', name: 'Pestblitz', a: blitz, b: gift, max: 2 },
  { id: 'blutfeuer', name: 'Blutfeuer', a: stoss, b: s => s.by === 'kochblut', max: 2 },
  { id: 'pestfeuer', name: 'Pestfeuer', a: feuer, b: stich, max: 2 },
  { id: 'flammenhieb', name: 'Flammenhieb', a: axt, b: feuer, max: 2 },
  { id: 'donnerhieb', name: 'Donnerhieb', a: axt, b: blitz, max: 2 },
  { id: 'blitzsturm', name: 'Blitzsturm', a: blitz, b: blitz, max: 3 },
  { id: 'hiebserie', name: 'Hiebserie', a: axt, b: axt, max: 3 },
];
export const FUSION = Object.fromEntries(FUSIONEN.map(f => [f.id, f])) as Record<FusionId, Fusion>;

const WERTE = ['hp', 'bleed', 'gift', 'brand', 'zunder'] as const, MAIN = ['hp', 'shield', 'charge'] as const;
const NUR_ZUSTAND = new Set(['blutung', 'sprung', 'gift', 'feuer']);
const hit = (s: Step, uid: number): Hit | undefined => s.hits.findLast(h => h.uid === uid);
const teilt = (a: Step, b: Step): boolean => a.hits.some(h => hit(b, h.uid));

/** Darf b vor c gezeigt werden, obwohl es danach passiert ist? Nur wenn dabei nichts Falsches zu sehen ist. */
function vorbei(steps: Step[], b: Step, c: Step): boolean {
  if (c.spawned || c.kind === 'ruf') return false;
  if (axt(b) && MAIN.some(k => c.main[k] !== steps[c.i - 1]?.main[k])) return false; // Der Hieb verbraucht vielleicht gerade diese Ladung.
  return c.hits.every(h => {
    const q = hit(b, h.uid); if (!q) return true;
    // Gleiches Ziel: c darf nur Zustände auftragen, b darf nicht töten und keine Zustände verbrauchen.
    return NUR_ZUSTAND.has(c.kind) && !q.dead && !['feuerstoss', 'platzen', 'gifttakt'].includes(b.kind)
      && steps.slice(0, c.i).some(s => hit(s, h.uid));
  });
}

const fertig = new WeakMap<Step[], { n: number; g: Glied[] }>();
/** Glieder einer Kette für den Bildschirm. Gemerkt, weil Tempo und Darstellung beide danach fragen. */
export function fuse(steps: Step[]): Glied[] {
  let m = fertig.get(steps); if (!m || m.n !== steps.length) fertig.set(steps, m = { n: steps.length, g: verschmelze(steps) });
  return m.g;
}
function verschmelze(steps: Step[]): Glied[] {
  const zu = new Map<number, { f: Fusion; parts: Step[] }>(), weg = new Set<number>();
  for (const f of FUSIONEN) for (const s of steps) {
    if (weg.has(s.i) || zu.has(s.i) || !(f.a(s) || f.b(s))) continue;
    const parts = [s];
    for (const b of steps) {
      if (b.i <= s.i || parts.length >= f.max || weg.has(b.i) || zu.has(b.i)) continue;
      if (!(f.a(s) && f.b(b) || f.b(s) && f.a(b) && b.parent === s.parent)) continue;
      const verwandt = parts.some(p => b.parent === p.i) || (b.parent === s.parent && b.parent >= 0);
      if (!verwandt || !teilt(s, b)) continue;
      if (steps.slice(s.i + 1, b.i).every(c => parts.includes(c) || (weg.has(c.i) && [...zu].some(([k, z]) => k < s.i && z.parts.includes(c))) || vorbei(steps, b, c))) parts.push(b);
    }
    if (parts.length > 1) { zu.set(s.i, { f, parts }); for (const p of parts.slice(1)) weg.add(p.i); }
  }
  if (!zu.size) return steps;
  return werte(steps, steps.filter(s => !weg.has(s.i)).map(s => zu.get(s.i) ?? { parts: [s] }));
}

/** Werte nach jedem Glied neu bestimmen, weil manche Schritte jetzt früher zu sehen sind. */
function werte(steps: Step[], g: { f?: Fusion; parts: Step[] }[]): Glied[] {
  type W = Record<string, number>;
  const alt = new Map<number, W>(), diff = new Map<Hit, W>(), jetzt = new Map<number, W>(), mdiff = new Map<Step, W>();
  steps.forEach((s, i) => {
    const v = i ? steps[i - 1]!.main : s.main; mdiff.set(s, Object.fromEntries(MAIN.map(k => [k, s.main[k] - v[k]])));
    for (const h of s.hits) { const a = alt.get(h.uid); if (a) diff.set(h, Object.fromEntries(WERTE.map(k => [k, h[k] - a[k]!]))); alt.set(h.uid, h as unknown as W); }
  });
  const main = { ...steps[0]!.main };
  return g.map(({ f, parts }) => {
    const hits: Hit[] = [];
    for (const p of parts) {
      for (const k of MAIN) main[k] += mdiff.get(p)![k]!;
      for (const h of p.hits) {
        const d = diff.get(h), v = jetzt.get(h.uid), w: W = d && v ? Object.fromEntries(WERTE.map(k => [k, v[k]! + d[k]!])) : Object.fromEntries(WERTE.map(k => [k, h[k]]));
        jetzt.set(h.uid, w); const old = f && hits.find(q => q.uid === h.uid), n = { ...h, ...w } as Hit;
        if (old) Object.assign(old, n, { dmg: old.dmg + h.dmg, dead: old.dead || h.dead }); else hits.push(n);
      }
    }
    // Der Hauptteil gibt Art und Täter vor, sein Ziel steht vorn.
    const kopf = f ? parts.find(f.a)! : parts[0]!, ziel = hits.findIndex(h => h.uid === kopf.hits[0]?.uid);
    if (ziel > 0) hits.unshift(...hits.splice(ziel, 1));
    const s: Glied = { ...kopf, i: parts[0]!.i, parent: parts[0]!.parent, hits, main: { ...main } };
    if (f) { s.fusion = f.id; s.parts = parts; s.amount = parts.reduce((a, p) => a + p.amount, 0); s.mods = [...new Set(parts.flatMap(p => p.mods))]; if (parts.some(p => p.krit)) s.krit = true; }
    return s;
  });
}
