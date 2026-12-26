/** Vergleicht gedachte Builds bei gleichem Spielstand: feste Karten und Truppen gegen kleine Gruppen und alle ersten Bosse, danach ganze Runs. */
import type { CardId, EnemyId, TroopId } from '../src/core/data.ts';
import { CARDS, STUFEN, TROOPS } from '../src/core/data.ts';
import { BUILDS, BUILD_IDS } from '../src/core/builds.ts';
import { Combat } from '../src/core/combat.ts';
import { Rng } from '../src/core/rng.ts';
import { BOSSE, CHEF_IDS, STAGES, auslosen } from '../src/core/map.ts';
import { KAUF_BUILDS, freshMeta, metaAxe, metaHp } from '../src/core/run.ts';
import type { Meta } from '../src/core/run.ts';
import { playFight, playRun } from './player.ts';

/** Die ersten sechs Karten je Build ohne Episches (`ohne`), und dieselben mit seiner epischen Karte (`mit`). */
const DECKS = BUILD_IDS.map(id => { const x = BUILDS[id], ep = (c: CardId) => STUFEN[CARDS[c].stufe].rang >= 2; return { name: x.name, karten: x.karten, cards: x.karten.filter(c => !ep(c)).slice(0, 6), epic: x.karten.find(ep)!, troops: x.gefaehrten.slice(0, 3) }; });
const N = Number(process.argv[2] ?? 300), meta = (): Meta => ({ ...freshMeta(), stufen: { leben: 5, hieb: 4 }, builds: [...KAUF_BUILDS], runs: 20, best: 9, unlocked: ['wolf', 'irrlicht'] }), hp = Number(process.argv[3] ?? metaHp(meta())), axt = metaAxe(meta());
const FOES: Record<string, EnemyId[]> = { Schwarm: ['ratte', 'ratte', 'ratte', 'ratte', 'ratte'], Riese: ['riese', 'ratte'], Nass: ['moorkroete', 'moorkroete', 'ratte'], Stroh: ['ratte', 'ratte', 'scheuche', 'scheuche'] };
const CHEFS = CHEF_IDS.filter(c => BOSSE[c].stufe === 0), pct = (x: number) => `${(100 * x).toFixed(0)}%`.padStart(5);
/** Feste Karten gegen eine Gruppe: Siege, Restleben, Sekunden auf dem Bildschirm. */
function fest(b: { troops: TroopId[] }, cards: CardId[], enemies: EnemyId[], boss: boolean): [number, number, number] {
  let w = 0, left = 0, s = 0; const rng = new Rng(7), seen = new Set<string>();
  for (let i = 0; i < N; i++) {
    const c = new Combat({ hp, maxHp: hp, cards, troops: b.troops.map(id => ({ id, hp: TROOPS[id].hp })), enemies: [...enemies], tier: boss ? STAGES - 1 : 5, seed: i * 7 + 1, boss, axt });
    s += playFight(c, seen, rng, .6).screen; if (c.over === 'sieg') { w++; left += c.hp / hp; }
  }
  return [w / N, left / Math.max(1, w), s / N];
}
console.log(`Feste Karten (Leben ${hp}, Axt +${axt}): Siege\nBuild`.padEnd(17), Object.keys(FOES).join(' '), '| ohne Unlocker:', CHEFS.join(' '), '| mit:', CHEFS.join(' '), '| Sekunden ohne, mit');
for (const b of DECKS) {
  const klein = Object.values(FOES).map(e => pct(fest(b, b.cards, e, false)[0])), [ohne, mit] = [b.cards, [...b.cards, b.epic]].map(k => CHEFS.map(c => fest(b, k, BOSSE[c].boss, true)));
  const schnitt = (l: number[][], k: number) => l.reduce((a, x) => a + x[k]!, 0) / l.length;
  console.log(b.name.padEnd(17), klein.join(''), ' |', ohne!.map(x => pct(x[0])).join(''), ' Ø', pct(schnitt(ohne!, 0)), ' |', mit!.map(x => pct(x[0])).join(''), ' Ø', pct(schnitt(mit!, 0)), ' |', schnitt(ohne!, 2).toFixed(0), schnitt(mit!, 2).toFixed(0));
}
/** Ganze Runs, in denen der Spieler den Build sucht und sonst nimmt, was passt. So stark fühlt er sich im Spiel an. */
console.log(`\nGanze Runs auf der Suche nach dem Build: Siege über den ersten Boss | alle Bosse | Karten des Builds beim ersten Boss`);
for (const b of DECKS) {
  const l = Array.from({ length: N * 2 }, (_, i) => playRun(meta(), i * 7919 + 3, { clicks: .6, want: { cards: [b.epic, ...b.karten.filter(c => c !== b.epic)], troops: b.troops }, start: { route: auslosen(i * 7919 + 3) } }));
  const teil = l.map(r => r.picked.slice(0, 8).filter(c => b.karten.includes(c)).length);
  console.log(b.name.padEnd(17), pct(l.filter(r => r.glocke).length / l.length), pct(l.filter(r => r.won).length / l.length), (teil.reduce((a, x) => a + x, 0) / l.length).toFixed(1));
}
