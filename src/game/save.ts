import { freshMeta } from '../core/run.ts';
import type { Meta } from '../core/run.ts';
export interface Settings { vol: number; musik: number; calm: boolean; speed: number; quality: 'auto' | 'hoch' | 'niedrig'; hints: string[]; /** Figuren, deren volles Intro schon lief. */ intros: string[]; /** Zuletzt gespielter Held (helden.ts). */ held: string; /** Anzeige zum Testen (leistung.ts). */ leistung: boolean; }
export interface Save { meta: Meta; set: Settings; /** Angefangener Run (`packe` in run.ts). */ run?: string; /** Wer ihn spielt (helden.ts). */ runHeld?: string; }
const KEY = 'end-my-suffering/1';
export const freshSettings = (): Settings => ({ vol: .6, musik: .6, calm: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, speed: 1, quality: 'auto', hints: [], intros: [], held: 'prinz', leistung: false });
/** Wählbare Tempi im Kampf. */
export const SPEEDS = [1, 2, 4, 8];
const fix = (s: Settings): Settings => ({ ...s, speed: SPEEDS.includes(s.speed) ? s.speed : s.speed > 1 ? 2 : 1 });
export function load(): Save {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Save> | null; if (s?.meta?.v === 1) return { meta: { ...freshMeta(), ...s.meta }, set: fix({ ...freshSettings(), ...s.set }), ...(s.run && { run: s.run, runHeld: s.runHeld }) }; } catch { /* ohne Speicher spielbar */ }
  return { meta: freshMeta(), set: freshSettings() };
}
export function store(s: Save): boolean { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
