import { freshMeta } from '../core/run.ts';
import type { Meta } from '../core/run.ts';
export interface Settings { vol: number; calm: boolean; speed: number; quality: 'auto' | 'hoch' | 'niedrig'; hints: string[]; }
export interface Save { meta: Meta; set: Settings; }
const KEY = 'end-my-suffering/1';
export const freshSettings = (): Settings => ({ vol: .6, calm: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, speed: 1, quality: 'auto', hints: [] });
export function load(): Save {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Save> | null; if (s?.meta?.v === 1) return { meta: { ...freshMeta(), ...s.meta }, set: { ...freshSettings(), ...s.set } }; } catch { /* ohne Speicher spielbar */ }
  return { meta: freshMeta(), set: freshSettings() };
}
export function store(s: Save): boolean { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
