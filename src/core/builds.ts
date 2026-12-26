/**
 * Die neun Builds. Jeder hat einen eigenen Rhythmus und einen Zündpunkt (`Zuend` in `combat.ts`), auf den man hinspielt.
 * Karten dürfen zu mehreren gehören. `run.ts` legt danach passende Karten in die Auswahl, `sim/builds.ts` misst sie.
 */
import { CARDS, STUFEN } from './data.ts';
import type { CardId, TroopId } from './data.ts';

export type BuildId = 'gewitter' | 'donner' | 'henker' | 'blutpanzer' | 'ruestung' | 'meute' | 'klingen' | 'brand' | 'seuche';
export interface Build { name: string; /** Die sechs wichtigsten zuerst, danach was sonst gut passt. */ karten: CardId[]; gefaehrten: TroopId[]; }
export const BUILDS: Record<BuildId, Build> = {
  gewitter: { name: 'Gewitter', karten: ['klinge', 'himmel', 'wunde', 'funke', 'himmelszorn', 'gewitter', 'sturmauge', 'ansteckung', 'blitzbrand', 'crescendo'], gefaehrten: ['priesterin', 'egel', 'irrlicht', 'maeher', 'falada'] },
  donner: { name: 'Donnerschlag', karten: ['groll', 'gewitter', 'funke', 'donnerauge', 'sturmauge', 'schwung', 'rausch', 'scharfrichter', 'auge', 'klingentanz'], gefaehrten: ['priesterin', 'knecht', 'irrlicht', 'falada', 'zinn'] },
  henker: { name: 'Henker', karten: ['henker', 'klinge', 'adern', 'aderlass', 'durst', 'vergeltung', 'schnitt', 'rausch', 'blutmond', 'doppel'], gefaehrten: ['egel', 'knecht', 'wolf', 'maeher', 'falada'] },
  blutpanzer: { name: 'Blutpanzer', karten: ['durst', 'klinge', 'zehren', 'ueberfluss', 'scherben', 'adern', 'ernte', 'aderlass', 'bollwerk', 'phoenix'], gefaehrten: ['egel', 'ranke', 'knecht', 'schwan'] },
  ruestung: { name: 'Gewitterrüstung', karten: ['funkenpanzer', 'haut', 'scherben', 'schwer', 'bollwerk', 'vergeltung', 'groll', 'fell', 'ueberfluss', 'wirbel'], gefaehrten: ['kroete', 'priesterin', 'ranke', 'schwan'] },
  meute: { name: 'Meute', karten: ['meute', 'trommel', 'leitwolf', 'rausch', 'funke', 'klinge', 'flink', 'ernte', 'ansteckung', 'fahrt'], gefaehrten: ['wolf', 'egel', 'knecht', 'irrlicht', 'reh'] },
  klingen: { name: 'Klingen', karten: ['auge', 'flink', 'schnitt', 'scharfrichter', 'schleif', 'fahrt', 'doppel', 'klingentanz', 'donnerauge', 'wirbel'], gefaehrten: ['knecht', 'wolf', 'egel', 'reh', 'zinn'] },
  brand: { name: 'Brand', karten: ['brandaxt', 'oel', 'funkenflug', 'lunte', 'fackel', 'kochblut', 'flink', 'phoenix', 'blitzbrand', 'stichflamme'], gefaehrten: ['knochen', 'egel', 'wolf'] },
  seuche: { name: 'Seuche', karten: ['giftklinge', 'eiter', 'pestbombe', 'sporen', 'klinge', 'krallen', 'pestbeule', 'giftblitz', 'flink', 'stichflamme'], gefaehrten: ['kraehe', 'egel', 'knecht'] },
};
export const BUILD_IDS = Object.keys(BUILDS) as BuildId[];

/** Auf welchen Build laufen diese Karten hinaus? Null, solange noch alles offen ist. Epische Karten und höher zählen doppelt. */
export function richtung(cards: CardId[], troops: TroopId[] = []): BuildId | null {
  const wert = (b: BuildId): number => { const x = BUILDS[b]; return cards.reduce((a, c) => { const i = x.karten.indexOf(c); return i < 0 ? a : a + (STUFEN[CARDS[c].stufe].rang >= 2 ? 2 : 1) * (i < 6 ? 1 : .6); }, 0) + .4 * troops.filter(t => x.gefaehrten.includes(t)).length; };
  const l = BUILD_IDS.map(b => ({ b, w: wert(b) })).sort((a, b) => b.w - a.w)[0]!; return l.w >= 2 ? l.b : null;
}
