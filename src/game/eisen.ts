/** Gemeinsame Bausteine der Anzeige: Gesichter im Medaillon und die geschmiedeten Teile für web/eisen.css (gebaut mit tools/art/ui). */
import type { Spielweise } from '../core/data.ts';
import G from './gesichter.json' with { type: 'json' };
import { BILD } from './assets.ts';

const lage = (i: number, sp: number, ze: number): string => `${(i % sp) / (sp - 1) * 100}% ${Math.floor(i / sp) / (ze - 1) * 100}%`;
/** Teile als Variablen, damit jede Fläche sie über CSS nutzen kann: var(--ui-ring), -fassung, -balken, -glied, -kette, -schild, -klinge, -gesichter, -zeichen, -rahmen. */
export function schmiede(): void {
  const s = document.querySelector<HTMLElement>('#spiel')!.style; for (const n of ['ring', 'fassung', 'balken', 'glied', 'kette', 'schild', 'klinge', 'gesichter', 'zeichen']) s.setProperty(`--ui-${n}`, `url(${BILD['ui_' + n] ?? ''})`);
  s.setProperty('--ui-rahmen', `url(${BILD.rahmen_common ?? ''})`);
}
const ANDERS: Record<string, string> = { altwolf: 'wolf', dasirrlicht: 'irrlicht' };
/** Welcher Held zu welcher Spielweise gehört. */
export const TRAEGERBILD: Record<Spielweise, string> = { kerzen: 'prinz', glueck: 'russ', tote: 'grab', faden: 'schneid', pelz: 'rot', takt: 'tromm' };
/** Gesicht eines Helden oder Bosses im Reif. */
export const gesicht = (wer: string, cls = ''): string => { const i = G.namen.indexOf(ANDERS[wer] ?? wer); return i < 0 ? '' : `<span class="gesicht ${cls}"><i style="background-position:${lage(i, G.spalten, G.zeilen)}"></i></span>`; };
/** Lebensleiste im Eisen: Schild, Nachlauf, Leben, Zustände, Zahl. Dieselbe Reihenfolge wie bei den kleinen Leisten im Feld. */
export const balken = (p: number, zahl: string, innen = ''): string => `<span class="balken"><i class="lag" style="width:${p * 100}%"></i><i class="hp" style="width:${p * 100}%"></i><i class="sh"></i>${innen}<b class="num">${zahl}</b></span>`;
