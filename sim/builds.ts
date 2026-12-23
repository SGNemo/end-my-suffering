/** Vergleicht die sechs gedachten Builds bei gleichem Spielstand: feste Karten und Truppen, Lagerfeuer, dann Boss. */
import type { CardId, TroopId } from '../src/core/data.ts';
import { TROOPS } from '../src/core/data.ts';
import { Combat } from '../src/core/combat.ts';
import { Rng } from '../src/core/rng.ts';
import { playFight } from './player.ts';

export const BUILDS: Record<string, { cards: CardId[]; troops: TroopId[] }> = {
  Gewitter: { cards: ['klinge', 'himmel', 'wunde', 'ansteckung', 'funke', 'groll'], troops: ['priesterin', 'wolf', 'egel'] },
  Henker: { cards: ['klinge', 'adern', 'henker', 'vergeltung', 'durst', 'rausch'], troops: ['egel', 'knecht', 'wolf'] },
  Blutpanzer: { cards: ['klinge', 'durst', 'ueberfluss', 'scherben', 'vergeltung', 'haut'], troops: ['egel', 'kroete', 'knecht'] },
  Rudel: { cards: ['rausch', 'klinge', 'ansteckung', 'funke', 'adern', 'ernte'], troops: ['wolf', 'irrlicht', 'egel'] },
  Gewitterruestung: { cards: ['haut', 'funkenpanzer', 'schwer', 'groll', 'vergeltung', 'scherben'], troops: ['kroete', 'priesterin', 'wolf'] },
  Donnerschlag: { cards: ['gewitter', 'groll', 'ernte', 'ueberfluss', 'funkenpanzer', 'rausch'], troops: ['priesterin', 'irrlicht', 'wolf'] },
  // Neu: ohne Elemente und mit Gift
  Klingen: { cards: ['auge', 'schleif', 'flink', 'schnitt', 'fahrt', 'doppel'], troops: ['egel', 'knecht', 'wolf'] },
  Brand: { cards: ['brandaxt', 'oel', 'funkenflug', 'klinge', 'kochblut', 'flink'], troops: ['egel', 'priesterin', 'wolf'] },
  Seuche: { cards: ['giftklinge', 'krallen', 'sporen', 'klinge', 'eiter', 'vergeltung'], troops: ['egel', 'knecht', 'kroete'] },
};
/** Dieselben Builds, dazu der passende Build-Unlocker. */
const EPIC: Record<string, CardId> = { Gewitter: 'sturmauge', Henker: 'aderlass', Blutpanzer: 'zehren', Rudel: 'leitwolf', Gewitterruestung: 'bollwerk', Donnerschlag: 'sturmauge', Klingen: 'scharfrichter', Seuche: 'pestbeule', Brand: 'lunte' };
const N = Number(process.argv[2] ?? 600), hp = Number(process.argv[3] ?? 230);
const FOES = { Schwarm: ['ratte', 'ratte', 'ratte', 'ratte', 'ratte'], Riese: ['riese', 'ratte'], Nass: ['moorkroete', 'moorkroete', 'ratte'], Stroh: ['ratte', 'ratte', 'scheuche', 'scheuche'], BOSS: ['ratte', 'scheuche', 'ratte', 'ratte', 'gloeckner'] } as const;
console.log('Build'.padEnd(17), ...Object.keys(FOES).map(k => k.padStart(14)), 'BOSS + Episch'.padStart(14), '   (Siege, Restleben, Sekunden)');
for (const [name, b] of Object.entries(BUILDS)) {
  const row: string[] = [], epic = [...b.cards, EPIC[name]!];
  for (const [f, en, cards] of [...Object.entries(FOES).map(([k, v]) => [k, v, b.cards] as const), ['BOSS', FOES.BOSS, epic] as const]) {
    let w = 0, left = 0, s = 0; const rng = new Rng(7), seen = new Set<string>();
    for (let i = 0; i < N; i++) {
      const c = new Combat({ hp, maxHp: hp, cards, troops: b.troops.map(id => ({ id, hp: TROOPS[id].hp })), enemies: [...en], tier: f === 'BOSS' ? 8 : 5, seed: i * 7 + 1, boss: f === 'BOSS', axt: 3 });
      s += playFight(c, seen, rng, .6).screen; if (c.over === 'sieg') { w++; left += c.hp / hp; }
    }
    row.push(`${(100 * w / N).toFixed(0)}% ${(100 * left / Math.max(1, w)).toFixed(0)} ${(s / N).toFixed(0)}s`.padStart(14));
  }
  console.log(name.padEnd(17), ...row);
}
