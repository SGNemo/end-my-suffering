import { freshMeta } from '../core/run.ts';
import type { Meta } from '../core/run.ts';
export interface Settings { vol: number; musik: number; calm: boolean; speed: number; quality: 'auto' | 'hoch' | 'niedrig'; hints: string[]; /** Figuren, deren volles Intro schon lief. */ intros: string[]; /** Zuletzt gespielter Held (helden.ts). */ held: string; /** Anzeige zum Testen (leistung.ts). */ leistung: boolean; /** Zuletzt gewählte Stufe der Finsternis. */ finster: number; }
export interface Save { meta: Meta; set: Settings; /** Angefangener Run (`packe` in run.ts). */ run?: string; /** Wer ihn spielt (helden.ts). */ runHeld?: string; }
/** Spielstand seit dem neuen Herdfeuer. Der alte (`ALT`) bleibt unberührt liegen, übernommen werden daraus nur die Einstellungen. */
const KEY = 'end-my-suffering/2', ALT = 'end-my-suffering/1';
export const freshSettings = (): Settings => ({ vol: .6, musik: .6, calm: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, speed: 1, quality: 'auto', hints: [], intros: [], held: 'prinz', leistung: false, finster: 0 });
/** Wählbare Tempi im Kampf. */
export const SPEEDS = [1, 2, 4, 8];
const fix = (s: Settings): Settings => ({ ...s, speed: SPEEDS.includes(s.speed) ? s.speed : s.speed > 1 ? 2 : 1 });
const lies = (key: string): Partial<Save> | null => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<Save> | null; } catch { return null; /* ohne Speicher spielbar */ } };
/** Liegt noch ein Spielstand von vor dem neuen Herdfeuer da? */
export const altDa = (): boolean => !!lies(ALT)?.meta;
export function load(): Save {
  const s = lies(KEY); if (s?.meta?.v === 2) return { meta: { ...freshMeta(), ...s.meta }, set: fix({ ...freshSettings(), ...s.set }), ...(s.run && { run: s.run, runHeld: s.runHeld }) };
  return { meta: freshMeta(), set: fix({ ...freshSettings(), ...lies(ALT)?.set, held: 'prinz' }) }; // Der Prinz ist als Einziger von Anfang an frei
}
export function store(s: Save): boolean { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
