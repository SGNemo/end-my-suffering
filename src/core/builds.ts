/**
 * Die zehn Builds. Jeder hat einen eigenen Rhythmus und einen Zündpunkt (`Zuend` in `combat.ts`), auf den man hinspielt.
 * Karten dürfen zu mehreren gehören. `run.ts` legt danach passende Karten in die Auswahl, `sim/builds.ts` misst sie.
 */
import { CARDS, STUFEN } from './data.ts';
import type { CardId, Spielweise, TroopId } from './data.ts';

export type BuildId = 'gewitter' | 'donner' | 'henker' | 'blutpanzer' | 'ruestung' | 'meute' | 'klingen' | 'brand' | 'seuche' | 'jagd';
export interface Build { name: string; /** Die sechs wichtigsten zuerst, danach was sonst gut passt. */ karten: CardId[]; gefaehrten: TroopId[]; /** Eigene Karten der Helden, die hierher gehören. */ eigen: CardId[]; /** Nur bei dieser Spielweise läuft ein Run darauf hinaus. */ nur?: Spielweise; }
export const BUILDS: Record<BuildId, Build> = {
  gewitter: { name: 'Gewitter', karten: ['klinge', 'himmel', 'wunde', 'funke', 'himmelszorn', 'gewitter', 'sturmauge', 'ansteckung', 'blitzbrand', 'crescendo'], gefaehrten: ['priesterin', 'egel', 'irrlicht', 'maeher', 'falada'], eigen: ['donnerfell', 'trommelwirbel'] },
  donner: { name: 'Donnerschlag', karten: ['groll', 'gewitter', 'funke', 'donnerauge', 'sturmauge', 'schwung', 'rausch', 'scharfrichter', 'auge', 'klingentanz'], gefaehrten: ['priesterin', 'knecht', 'irrlicht', 'falada', 'zinn'], eigen: ['generalmarsch', 'zugabe', 'gleichschritt'] },
  henker: { name: 'Henker', karten: ['henker', 'klinge', 'adern', 'aderlass', 'durst', 'vergeltung', 'schnitt', 'rausch', 'blutmond', 'doppel'], gefaehrten: ['egel', 'knecht', 'wolf', 'maeher', 'falada'], eigen: ['feinenadel', 'doppelnaht', 'meisterschere', 'kupferfaden'] },
  blutpanzer: { name: 'Blutpanzer', karten: ['durst', 'klinge', 'zehren', 'ueberfluss', 'scherben', 'adern', 'ernte', 'aderlass', 'bollwerk', 'phoenix'], gefaehrten: ['egel', 'ranke', 'knecht', 'schwan'], eigen: ['flickwerk'] },
  ruestung: { name: 'Gewitterrüstung', karten: ['funkenpanzer', 'haut', 'scherben', 'schwer', 'bollwerk', 'vergeltung', 'groll', 'fell', 'ueberfluss', 'wirbel'], gefaehrten: ['kroete', 'priesterin', 'ranke', 'schwan'], eigen: ['laternenglas'] },
  meute: { name: 'Meute', karten: ['meute', 'trommel', 'leitwolf', 'rausch', 'funke', 'klinge', 'flink', 'ernte', 'ansteckung', 'fahrt'], gefaehrten: ['wolf', 'egel', 'knecht', 'irrlicht', 'reh'], eigen: ['frischeerde', 'massengrab', 'keinerliegt'] },
  klingen: { name: 'Klingen', karten: ['auge', 'flink', 'schnitt', 'scharfrichter', 'schleif', 'fahrt', 'doppel', 'klingentanz', 'donnerauge', 'wirbel'], gefaehrten: ['knecht', 'wolf', 'egel', 'reh', 'zinn'], eigen: ['gezinkt', 'kehrseite', 'straehne', 'doppeltnichts', 'russgewitter'] },
  brand: { name: 'Brand', karten: ['brandaxt', 'oel', 'funkenflug', 'lunte', 'fackel', 'kochblut', 'flink', 'phoenix', 'blitzbrand', 'stichflamme'], gefaehrten: ['knochen', 'egel', 'wolf'], eigen: ['wachsklinge', 'heisswachs', 'dochtschere', 'ewigeslicht'] },
  seuche: { name: 'Seuche', karten: ['giftklinge', 'eiter', 'pestbombe', 'sporen', 'klinge', 'krallen', 'pestbeule', 'giftblitz', 'flink', 'stichflamme'], gefaehrten: ['kraehe', 'egel', 'knecht'], eigen: ['leichengift', 'faulboden'] },
  jagd: { name: 'Jagd', karten: ['klinge', 'gewitter', 'giftklinge', 'doppel', 'rausch', 'eiter', 'fahrt', 'vergeltung', 'klingentanz', 'crescendo'], gefaehrten: ['priesterin', 'wolf', 'knecht', 'falada', 'reh'], eigen: ['vomweg', 'grossezaehne', 'wolfsstunde', 'reisszahn', 'korb'], nur: 'pelz' },
};
/** Gehört die Karte zu diesem Build, auch als eigene Karte eines Helden? */
export const gehoert = (b: BuildId, c: CardId): boolean => BUILDS[b].karten.includes(c) || BUILDS[b].eigen.includes(c);
export const BUILD_IDS = Object.keys(BUILDS) as BuildId[];

/** Auf welchen Build laufen diese Karten hinaus? Null, solange noch alles offen ist. Epische Karten und höher zählen doppelt. */
export function richtung(cards: CardId[], troops: TroopId[] = [], spiel?: Spielweise): BuildId | null {
  const wert = (b: BuildId): number => { const x = BUILDS[b]; return cards.reduce((a, c) => { const i = x.eigen.includes(c) ? 0 : x.karten.indexOf(c); return i < 0 ? a : a + (STUFEN[CARDS[c].stufe].rang >= 2 ? 2 : 1) * (i < 6 ? 1 : .6); }, 0) + .4 * troops.filter(t => x.gefaehrten.includes(t)).length; };
  const l = BUILD_IDS.filter(b => !BUILDS[b].nur || BUILDS[b].nur === spiel).map(b => ({ b, w: wert(b) })).sort((a, b) => b.w - a.w)[0]!; return l.w >= 2 ? l.b : null;
}
