/** Was über alle Runs bleibt: Glut, gekaufte Stufen und Builds, Taten, Finsternis. Zahlen stehen in data.ts. */
import { BASE_TROOPS, B, BUILD_PREIS, CARDS, CARD_IDS, EWIG, FINSTERNIS, HERD, STUFEN, TROOP_IDS } from './data.ts';
import type { CardId, StufenId, TroopId } from './data.ts';
import type { BuildId } from './builds.ts';
import { CHEF_IDS } from './map.ts';
import type { ChefId } from './map.ts';

export interface Meta { v: 2; glut: number; /** Gekaufte Stufen am Herdfeuer. */ stufen: Partial<Record<StufenId, number>>; /** Freigekaufte Builds. */ builds: BuildId[]; unlocked: TroopId[]; runs: number; wins: number; best: number; bestChain: number;
  /** Besiegte Gegner und verschiedene besiegte Bosse. */ kills: number; chefs: ChefId[];
  /** Gekaufte Stufen der ewigen Glut. */ ewig?: number;
  /** Höchste geschaffte Finsternis. */ finster: number;
  /** `wins` zählt Runs, in denen der erste Boss fiel, `voll` Runs mit allen Bossen. */ voll?: number;
  /** Siege über Gevatter Tod. Der erste schaltet den langen Weg frei. */ tod?: number;
  /** Gekaufte Waren bei der Zahnfee, über alle Runs. */ einkaeufe?: number; }
export const freshMeta = (): Meta => ({ v: 2, glut: 0, stufen: {}, builds: [], unlocked: [], runs: 0, wins: 0, best: 0, bestChain: 0, kills: 0, chefs: [], finster: 0 });
/** Fortschritt, bei dem alles offen ist: Helden, Gefährten, Builds, Karten, alle Stufen, langer Weg und jede Finsternis (Schalter „Alles freischalten“ in den Einstellungen). */
export const allesFrei = (): Meta => ({ ...freshMeta(), glut: 9999, stufen: Object.fromEntries((Object.keys(HERD) as StufenId[]).map(id => [id, HERD[id].kosten.length])), builds: [...KAUF_BUILDS], unlocked: [...TROOP_IDS], runs: 99, wins: 99, best: 99, bestChain: 99, kills: 999, chefs: [...CHEF_IDS], finster: FINSTERNIS.stufen.length, voll: 1, tod: 1, einkaeufe: 99 });

// ---------- Stufen ----------
export const stufe = (m: Meta, id: StufenId): number => m.stufen[id] ?? 0;
/** Summe aller gekauften Stufen. */
export const herdWert = (m: Meta, id: StufenId): number => HERD[id].wert.slice(0, stufe(m, id)).reduce((a, x) => a + x, 0);
export const metaHp = (m: Meta): number => B.mainHp + herdWert(m, 'leben') + EWIG.leben * (m.ewig ?? 0);
export const metaAxe = (m: Meta): number => herdWert(m, 'hieb');
/** Preis der nächsten Stufe, null, wenn alle gekauft sind. */
export const stufenPreis = (m: Meta, id: StufenId): number | null => HERD[id].kosten[stufe(m, id)] ?? null;
export function kaufeStufe(m: Meta, id: StufenId): boolean {
  const k = stufenPreis(m, id); if (k === null || m.glut < k) return false; m.glut -= k; m.stufen[id] = stufe(m, id) + 1; return true;
}
/** Preis der ewigen Glut, null, solange es noch etwas anderes zu kaufen gibt. */
export const ewigPreis = (m: Meta): number | null => herdGlanz(m) < 1 ? null : EWIG.kosten + EWIG.mehr * (m.ewig ?? 0);
export function kaufeEwig(m: Meta): boolean { const k = ewigPreis(m); if (k === null || m.glut < k) return false; m.glut -= k; m.ewig = (m.ewig ?? 0) + 1; return true; }
/** Wie hell das Herdfeuer brennt, 0 bis 1. */
export const herdGlanz = (m: Meta): number => { const ids = Object.keys(HERD) as StufenId[]; return (ids.reduce((a, i) => a + stufe(m, i), 0) + m.builds.length) / (ids.reduce((a, i) => a + HERD[i].kosten.length, 0) + BUILD_PREIS.length); };

// ---------- Builds ----------
/** Diese Karten bringt ein Build mit, wenn man ihn freikauft. Alle übrigen Karten sind von Anfang an dabei: Gewitter, Henker, Gewitterrüstung und Meute. */
export const GEKAUFT = {
  klingen: ['auge', 'schleif', 'doppel', 'fahrt', 'schnitt', 'klingentanz', 'scharfrichter', 'wirbel'],
  brand: ['brandaxt', 'fackel', 'oel', 'funkenflug', 'kochblut', 'blitzbrand', 'stichflamme', 'lunte', 'phoenix'],
  seuche: ['giftklinge', 'krallen', 'eiter', 'sporen', 'giftblitz', 'pestbeule', 'pestbombe'],
  donner: ['groll', 'donnerauge', 'schwung', 'crescendo'],
  blutpanzer: ['durst', 'ueberfluss', 'zehren', 'zweites'],
} as const satisfies Partial<Record<BuildId, CardId[]>>;
export type KaufBuild = keyof typeof GEKAUFT;
export const KAUF_BUILDS = Object.keys(GEKAUFT) as KaufBuild[];
const HEIM = new Map<CardId, KaufBuild>(KAUF_BUILDS.flatMap(b => GEKAUFT[b].map(c => [c, b] as const)));
/** Zu welchem Build, den man kaufen muss, gehört die Karte? */
export const heim = (id: CardId): KaufBuild | undefined => HEIM.get(id);
export const buildPreis = (m: Meta): number | null => BUILD_PREIS[m.builds.length] ?? null;
export function kaufeBuild(m: Meta, b: KaufBuild): boolean {
  const k = buildPreis(m); if (k === null || m.glut < k || m.builds.includes(b)) return false; m.glut -= k; m.builds.push(b); return true;
}

/** Welche Karten können überhaupt auftauchen? Ihr Build muss frei sein, seltene brauchen dazu etwas Erfahrung (`ab`). */
export function cardOpen(m: Meta, id: CardId): boolean {
  const a = CARDS[id].ab, h = heim(id); return !CARDS[id].eigen && (!h || m.builds.includes(h)) && (!a || m.runs >= (a.runs ?? Infinity) || m.best >= (a.etappe ?? Infinity) || m.wins >= (a.siege ?? Infinity));
}
export const openCards = (m: Meta): CardId[] => CARD_IDS.filter(c => cardOpen(m, c));

// ---------- Taten ----------
/** Etwas, das man dafür tun muss. `stand` sagt, wie weit man ist. */
export interface Tat { text: string; ziel: number; stand: (m: Meta) => number; }
export const geschafft = (m: Meta, t: Tat): boolean => t.stand(m) >= t.ziel;
export const TATEN: Partial<Record<TroopId, Tat>> = {
  wolf: { text: 'Besiege den Wolfswelpen im Wald.', ziel: 1, stand: m => +m.unlocked.includes('wolf') },
  irrlicht: { text: 'Besiege den Moorfunken im Moor.', ziel: 1, stand: m => +m.unlocked.includes('irrlicht') },
  kraehe: { text: 'Besiege 60 Gegner.', ziel: 60, stand: m => m.kills },
  ranke: { text: 'Stehe vor dem ersten Boss.', ziel: 1, stand: m => +(m.best >= 8) },
  knochen: { text: 'Besiege drei verschiedene Bosse.', ziel: 3, stand: m => m.chefs.length },
  schwan: { text: 'Löse eine Kette mit 20 Gliedern aus.', ziel: 20, stand: m => m.bestChain },
  reh: { text: 'Kaufe zehnmal im Shop ein.', ziel: 10, stand: m => m.einkaeufe ?? 0 },
  falada: { text: 'Besiege fünf verschiedene Bosse.', ziel: 5, stand: m => m.chefs.length },
  zinn: { text: 'Besiege 140 Gegner.', ziel: 140, stand: m => m.kills },
  maeher: { text: 'Besiege dreimal den ersten Boss.', ziel: 3, stand: m => m.wins },
};
/** Gefährten, die einem begegnen können: die vier vom Anfang und wer durch eine Tat dazukam. */
export const offeneGefaehrten = (m: Meta): TroopId[] => TROOP_IDS.filter(t => BASE_TROOPS.includes(t) || !!TATEN[t] && geschafft(m, TATEN[t]));

// ---------- Finsternis ----------
export const langFrei = (m: Meta): boolean => !!m.tod;
/** Bis zu dieser Stufe darf man wählen, 0: nur der normale Weg. */
export const finsterFrei = (m: Meta): number => m.voll ? Math.min(FINSTERNIS.stufen.length, m.finster + 1) : 0;
/** Hat man den Lohn dieser Stufe (ab 1) schon? */
export const hatLohn = (m: Meta, n: number): boolean => m.finster >= n;

/** Karten, die als Nächstes von allein frei werden, und was dafür fehlt. */
export function nextUnlock(m: Meta): string {
  const zu = CARD_IDS.filter(c => !CARDS[c].eigen && !cardOpen(m, c) && (!heim(c) || m.builds.includes(heim(c)!))); if (!zu.length) return '';
  const left = Math.min(...zu.map(c => (CARDS[c].ab!.runs ?? Infinity) - m.runs)), n = zu.filter(c => CARDS[c].ab!.runs! - m.runs === left).length;
  if (zu.some(c => CARDS[c].ab!.etappe)) return 'Legendäre Karten, sobald du vor dem ersten Boss stehst.'; if (zu.some(c => STUFEN[CARDS[c].stufe].rang === 4) && left > 5) return 'Eine mythische Karte mit dem nächsten Sieg über den ersten Boss.';
  return `${n} neue ${n === 1 ? 'Karte' : 'Karten'} nach ${left === 1 ? 'dem nächsten Run' : `${left} weiteren Runs`}.`;
}
/** Was man gerade kaufen kann oder als Nächstes, das Billigste zuerst. */
export function angebot(m: Meta): { art: 'stufe' | 'build'; id: StufenId | KaufBuild; preis: number }[] {
  const s = (Object.keys(HERD) as StufenId[]).flatMap(id => { const preis = stufenPreis(m, id); return preis === null ? [] : [{ art: 'stufe' as const, id, preis }]; }), p = buildPreis(m);
  return [...s, ...(p === null ? [] : KAUF_BUILDS.filter(b => !m.builds.includes(b)).map(id => ({ art: 'build' as const, id, preis: p })))].sort((a, b) => a.preis - b.preis);
}
