/** Was ist eine Karte wert? Sie liegt von Anfang an dabei, der Spieler sucht einen ihrer Builds. Abstand zum selben Run ohne sie: erster Boss, voller Sieg, Station. `node sim/karten.ts 200 [karte,…]`, ohne Angabe die eigenen Karten der Helden und einige zum Vergleich. */
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { CARDS, CARD_IDS } from '../src/core/data.ts';
import type { CardId, Spielweise } from '../src/core/data.ts';
import { BUILDS, BUILD_IDS, gehoert } from '../src/core/builds.ts';
import type { BuildId } from '../src/core/builds.ts';
import { auslosen } from '../src/core/map.ts';
import { KAUF_BUILDS, freshMeta } from '../src/core/run.ts';
import type { Meta } from '../src/core/run.ts';
import { playRun } from './player.ts';
const N = Number(process.argv[2] ?? 200), liste = process.argv[3]?.split(',') as CardId[] | undefined, VERGLEICH: CardId[] = ['auge', 'schleif', 'klinge', 'haut', 'groll', 'schnitt', 'meute', 'trommel', 'eiter', 'oel', 'henker', 'lunte', 'klingentanz', 'leitwolf', 'aderlass'];
const karten = liste ?? [...CARD_IDS.filter(c => CARDS[c].eigen), ...VERGLEICH];
const meta = (): Meta => ({ ...freshMeta(), stufen: { leben: 5, hieb: 4 }, builds: [...KAUF_BUILDS], runs: 20, best: 9, unlocked: ['wolf', 'irrlicht'] });
type Werte = [number, number, number];
const lauf = (b: BuildId, spiel: Spielweise | undefined, extra: CardId[]): Werte => {
  const l = Array.from({ length: N }, (_, i) => playRun(meta(), i * 7919 + 3, { clicks: .6, extra, want: { cards: BUILDS[b].karten, troops: BUILDS[b].gefaehrten.slice(0, 3) }, start: { route: auslosen(i * 7919 + 3), ...(spiel && { spiel }) } }));
  return [l.filter(r => r.glocke).length / N * 100, l.filter(r => r.won).length / N * 100, l.reduce((a, r) => a + r.stage, 0) / N];
};
if (!isMainThread) { for (const c of workerData as CardId[]) { const b = BUILD_IDS.find(x => gehoert(x, c)) ?? 'gewitter', s = CARDS[c].eigen, o = lauf(b, s, []), m = lauf(b, s, [c]); parentPort!.postMessage([c, b, m.map((v, i) => v - o[i]!)]); } process.exit(0); }
const W = Math.min(karten.length, availableParallelism()), z: [CardId, BuildId, Werte][] = [];
await Promise.all(Array.from({ length: W }, (_, i) => new Promise<void>((ok, no) => { const w = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2), workerData: karten.filter((_, k) => k % W === i) }); w.on('message', m => z.push(m)); w.on('error', no); w.on('exit', () => ok()); })));
const pm = (x: number) => (x > 0 ? '+' : '') + x.toFixed(0);
for (const [c, b, w] of karten.map(c => z.find(x => x[0] === c)!)) console.log(`${(CARDS[c].eigen ?? '').padEnd(7)} ${c.padEnd(14)} ${CARDS[c].stufe.padEnd(7)} ${b.padEnd(10)} ${pm(w[0]).padStart(4)} ${pm(w[1]).padStart(4)} ${pm(w[2] * 10).padStart(4)}`);
