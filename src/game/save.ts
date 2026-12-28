import { allesFrei, freshMeta } from '../core/run.ts';
import type { Meta } from '../core/run.ts';
export interface Settings { vol: number; musik: number; calm: boolean; speed: number; quality: 'auto' | 'hoch' | 'niedrig'; hints: string[]; /** Figuren, deren volles Intro schon lief. */ intros: string[]; /** Zuletzt gespielter Held (helden.ts). */ held: string; /** Anzeige zum Testen (leistung.ts). */ leistung: boolean; /** Zuletzt gewählte Stufe der Finsternis. */ finster: number; }
export interface Save { meta: Meta; set: Settings; /** Angefangener Run (`packe` in run.ts). */ run?: string; /** Wer ihn spielt (helden.ts). */ runHeld?: string; /** Nur beim Testen mit allem freigeschaltet: der echte Fortschritt. */ echt?: Teil; }
/** Spielstand seit dem neuen Herdfeuer. Der alte (`ALT`) bleibt unberührt liegen, übernommen werden daraus nur die Einstellungen. */
const KEY = 'end-my-suffering/2', ALT = 'end-my-suffering/1', TEST = 'end-my-suffering/test';
export const freshSettings = (): Settings => ({ vol: .6, musik: .6, calm: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, speed: 1, quality: 'auto', hints: [], intros: [], held: 'prinz', leistung: false, finster: 0 });
/** Wählbare Tempi im Kampf. */
export const SPEEDS = [1, 2, 4, 8];
const fix = (s: Settings): Settings => ({ ...s, speed: SPEEDS.includes(s.speed) ? s.speed : s.speed > 1 ? 2 : 1 });
const lies = (key: string): Partial<Save> | null => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<Save> | null; } catch { return null; /* ohne Speicher spielbar */ } };
/** Liegt noch ein Spielstand von vor dem neuen Herdfeuer da? */
export const altDa = (): boolean => !!lies(ALT)?.meta;
/** Beim Testen mit allem freigeschaltet liegt der echte Fortschritt hier und wird weiter unter `KEY` gespeichert, der Teststand getrennt unter `TEST`. */
type Teil = Pick<Save, 'meta' | 'run' | 'runHeld'> & Pick<Settings, 'held' | 'finster'>;
const teil = (s: Save): Teil => ({ meta: s.meta, ...(s.run && { run: s.run, runHeld: s.runHeld }), held: s.set.held, finster: s.set.finster });
const setze = (s: Save, t: Teil): void => { s.meta = t.meta; delete s.run; delete s.runHeld; if (t.run) { s.run = t.run; s.runHeld = t.runHeld; } s.set.held = t.held; s.set.finster = t.finster; };
/** „Alles freischalten“ an oder aus. Aus holt den echten Fortschritt samt angefangenem Run unverändert zurück. */
export function testen(s: Save, an: boolean): void {
  if (an === !!s.echt) return;
  if (an) { s.echt = teil(s); setze(s, { meta: allesFrei(), held: s.set.held, finster: 0 }); } else { setze(s, s.echt!); delete s.echt; }
}
function lade(): Save {
  const s = lies(KEY); if (s?.meta?.v === 2) return { meta: { ...freshMeta(), ...s.meta }, set: fix({ ...freshSettings(), ...s.set }), ...(s.run && { run: s.run, runHeld: s.runHeld }) };
  return { meta: freshMeta(), set: fix({ ...freshSettings(), ...lies(ALT)?.set, held: 'prinz' }) }; // Der Prinz ist als Einziger von Anfang an frei
}
export function load(): Save {
  const s = lade(), t = lies(TEST) as Partial<Teil> | null; if (t?.meta?.v === 2) { s.echt = teil(s); setze(s, { ...t, meta: { ...freshMeta(), ...t.meta }, held: t.held ?? s.set.held, finster: t.finster ?? 0 }); } return s;
}
export function store(s: Save): boolean {
  try {
    const { echt: e, ...jetzt } = s; if (!e) { localStorage.setItem(KEY, JSON.stringify(jetzt)); localStorage.removeItem(TEST); return true; }
    localStorage.setItem(KEY, JSON.stringify({ meta: e.meta, set: { ...s.set, held: e.held, finster: e.finster }, run: e.run, runHeld: e.runHeld })); localStorage.setItem(TEST, JSON.stringify(teil(s))); return true;
  } catch { return false; }
}
