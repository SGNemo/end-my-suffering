/** Die Karte eines Runs: verzweigte Wege von links nach rechts, alles vorab sichtbar. Ohne Grafik. */
import { BASE_TROOPS } from './data.ts';
import type { EnemyId, TroopId } from './data.ts';
import { Rng } from './rng.ts';

export type NodeKind = 'kampf' | 'ereignis' | 'besonders' | 'feuer' | 'shop' | 'boss';
export interface Path { kind: NodeKind; enemies: EnemyId[]; reward?: TroopId; event?: string; }
/** Ein Feld. `row` ist die Spur (0 oben bis 3 unten), `next` die Felder, zu denen Wege führen. */
export interface MapNode extends Path { id: number; col: number; row: number; next: number[]; }
export const STAGES = 9, AKTE = 3, GESAMT = STAGES * AKTE, ROWS = 4, FIRE_COL = STAGES - 2, BOSS_COL = STAGES - 1;

const FIGHTS: EnemyId[][][] = [
  [['ratte', 'ratte'], ['scheuche'], ['ratte', 'ratte']],
  [['ratte', 'ratte', 'ratte'], ['scheuche', 'ratte'], ['moorkroete', 'ratte']],
  [['ratte', 'ratte', 'ratte', 'ratte'], ['scheuche', 'scheuche'], ['moorkroete', 'ratte', 'ratte'], ['scheuche', 'ratte', 'ratte']],
  [['ratte', 'ratte', 'ratte', 'ratte', 'ratte'], ['riese'], ['moorkroete', 'scheuche'], ['moorkroete', 'moorkroete']],
  [['riese', 'ratte'], ['ratte', 'ratte', 'scheuche', 'scheuche'], ['moorkroete', 'moorkroete', 'ratte'], ['scheuche', 'moorkroete', 'ratte', 'ratte']],
];
/** Welche Kampfgruppe in welcher Spalte. */
const GROUP = [0, 1, 2, 2, 3, 4, 4];
const BOSS: EnemyId[] = ['ratte', 'scheuche', 'ratte', 'ratte', 'gloeckner'];
/** Zweite Etappe: das Scherbenschloss. */
const SCHLOSS: EnemyId[][][] = [
  [['apfel', 'apfel', 'apfel'], ['kerze', 'kerze'], ['kerze', 'apfel', 'apfel']],
  [['ritter', 'apfel'], ['kerze', 'apfel', 'apfel', 'apfel'], ['kerze', 'kerze', 'apfel']],
  [['ritter', 'kerze'], ['apfel', 'apfel', 'apfel', 'apfel', 'apfel'], ['kerze', 'kerze', 'apfel', 'apfel']],
  [['ritter', 'ritter'], ['ritter', 'kerze', 'apfel'], ['kerze', 'kerze', 'kerze']],
  [['ritter', 'ritter', 'apfel'], ['ritter', 'kerze', 'kerze'], ['ritter', 'apfel', 'apfel', 'apfel']],
];
/** Dritte Etappe: die stille Stadt. */
const STADT: EnemyId[][][] = [
  [['pfeifratte', 'pfeifratte', 'pfeifratte', 'pfeifratte'], ['waechter', 'pfeifratte'], ['waechter', 'pfeifratte', 'pfeifratte']],
  [['musikanten'], ['waechter', 'waechter'], ['waechter', 'pfeifratte', 'pfeifratte', 'pfeifratte']],
  [['musikanten', 'pfeifratte'], ['waechter', 'waechter', 'pfeifratte'], ['pfeifratte', 'pfeifratte', 'pfeifratte', 'pfeifratte', 'pfeifratte']],
  [['musikanten', 'waechter'], ['waechter', 'waechter', 'pfeifratte', 'pfeifratte'], ['musikanten', 'pfeifratte', 'pfeifratte']],
  [['musikanten', 'musikanten'], ['musikanten', 'waechter', 'pfeifratte'], ['waechter', 'waechter', 'waechter']],
];
/** Je Etappe: Kämpfe, Boss mit Gefolge. */
export const ETAPPEN = [
  { name: 'Wald und Moor', fights: FIGHTS, boss: BOSS, chef: 'gloeckner' },
  { name: 'Das Scherbenschloss', fights: SCHLOSS, boss: ['kerze', 'kerze', 'koenigin'], chef: 'koenigin' },
  { name: 'Die stille Stadt', fights: STADT, boss: ['pfeifratte', 'pfeifratte', 'faenger'], chef: 'faenger' },
] as const satisfies readonly { name: string; fights: EnemyId[][][]; boss: EnemyId[]; chef: EnemyId }[];

export function buildMap(seed: number, pool: TroopId[], unlocked: TroopId[], events: string[], akt = 0): MapNode[] {
  const E = ETAPPEN[akt]!, rng = new Rng(seed ^ 0x51ed270b ^ akt * 0x2f6e2b1), nodes: MapNode[] = [], grid = new Map<string, MapNode>();
  const at = (col: number, row: number): MapNode => {
    let n = grid.get(`${col},${row}`); if (!n) { n = { id: nodes.length, col, row, next: [], kind: 'kampf', enemies: [] }; nodes.push(n); grid.set(`${col},${row}`, n); } return n;
  };
  // Vier Wanderer laufen los und hinterlassen Wege. Wege kreuzen sich nie, sie treffen sich nur auf Feldern.
  const starts = rng.shuffle([0, 1, 2, 3]).slice(0, 3); starts.push(rng.pick(starts));
  for (const s of starts) {
    let row = s;
    for (let col = 0; col < FIRE_COL - 1; col++) {
      const from = at(col, row), ok = [-1, 0, 1].map(d => row + d).filter(t => t >= 0 && t < ROWS && !(t !== row && grid.get(`${col},${t}`)?.next.some(i => nodes[i]!.row === row)));
      const fresh = ok.filter(t => !from.next.some(i => nodes[i]!.row === t)), to = at(col + 1, rng.pick(fresh.length ? fresh : ok));
      if (!from.next.includes(to.id)) from.next.push(to.id); row = to.row;
    }
  }
  const last = nodes.filter(n => n.col === FIRE_COL - 1), mid = 1.5;
  const fire = at(FIRE_COL, mid), boss = at(BOSS_COL, mid); for (const n of last) n.next = [fire.id]; fire.next = [boss.id]; fire.kind = 'feuer'; boss.kind = 'boss'; boss.enemies = [...E.boss];

  // Felder füllen, Spalte für Spalte. Nach einem besonderen Feld kommt nie dasselbe noch einmal.
  const parents = (n: MapNode) => nodes.filter(p => p.next.includes(n.id)), siblings = (n: MapNode) => parents(n).flatMap(p => p.next.map(i => nodes[i]!)).filter(x => x !== n);
  const free = (n: MapNode, k: NodeKind) => n.kind === 'kampf' && ![...parents(n), ...n.next.map(i => nodes[i]!)].some(x => x.kind === k);
  const put = (k: NodeKind, from: number, to: number, set?: (n: MapNode) => void): boolean => {
    const c = rng.shuffle(nodes.filter(n => n.col >= from && n.col <= to && free(n, k))); if (!c.length) return false;
    // Geschwister sollen verschieden sein, damit eine Gabelung eine echte Wahl ist.
    const n = c.find(x => !siblings(x).some(y => y.kind === k)) ?? c[0]!; n.kind = k; set?.(n); return true;
  };
  const special = rng.shuffle(['wolf', 'irrlicht'] as TroopId[]).sort((a, b) => +unlocked.includes(a) - +unlocked.includes(b));
  if (!akt) special.forEach(t => put('besonders', 3, 5, n => { n.reward = t; n.enemies = t === 'wolf' ? ['wolfG', 'ratte'] : ['ratte', 'irrlichtG']; }));
  put('shop', 3, 4); put('shop', 5, FIRE_COL - 1);
  const ev = rng.shuffle(events), inner = nodes.filter(n => n.col >= 2 && n.col < FIRE_COL).length; let e = 0;
  put('ereignis', 2, 2, n => { n.event = ev[e++ % ev.length]!; });
  while (e < Math.min(ev.length, Math.round(inner * .36)) && put('ereignis', 2, FIRE_COL - 1, n => { n.event = ev[e++ % ev.length]!; }));
  put('feuer', 4, 5);
  for (const n of nodes) if (n.kind === 'kampf') n.enemies = rng.pick<EnemyId[]>(E.fights[GROUP[n.col]!]!);
  // In manchen Kämpfen wartet ein Gefährte, den man vorher schon sieht.
  const troops = rng.shuffle(pool.filter(t => BASE_TROOPS.includes(t)));
  for (const n of rng.shuffle(nodes.filter(x => x.kind === 'kampf' && x.col >= 3 && x.col < FIRE_COL)).slice(0, 2)) { const t = troops.pop(); if (t) n.reward = t; }
  return nodes;
}
