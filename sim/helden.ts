/** Welcher Build passt zu welchem Helden? Ganze Runs auf der Suche nach dem Build, je Held: Siege über den ersten Boss, dahinter die erreichte Station. `node sim/helden.ts 200 [kerzen,tote] [boss]` */
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { CARDS, STUFEN, eigene } from '../src/core/data.ts';
import type { Spielweise } from '../src/core/data.ts';
import { BUILDS, BUILD_IDS } from '../src/core/builds.ts';
import type { BuildId } from '../src/core/builds.ts';
import { auslosen } from '../src/core/map.ts';
import { KAUF_BUILDS, freshMeta } from '../src/core/run.ts';
import type { Meta } from '../src/core/run.ts';
import { playRun } from './player.ts';

const N = Number(process.argv[2] ?? 200), ALLE: (Spielweise | null)[] = [null, 'kerzen', 'glueck', 'tote', 'faden', 'pelz', 'takt'], HELDEN = process.argv[3] ? ALLE.filter(h => process.argv[3]!.split(',').includes(h ?? 'ohne')) : ALLE;
const meta = (): Meta => ({ ...freshMeta(), stufen: { leben: 5, hieb: 4 }, builds: [...KAUF_BUILDS], runs: 20, best: 9, unlocked: ['wolf', 'irrlicht'] });
interface Zelle { h: Spielweise | null; b: BuildId; erster: number; alle: number; weit: number }
function messe(h: Spielweise | null, b: BuildId): Zelle {
  const x = BUILDS[b], eigen = x.eigen.filter(c => eigene(h ?? undefined).includes(c)), epic = x.karten.find(c => STUFEN[CARDS[c].stufe].rang >= 2)!, rest = x.karten.filter(c => c !== epic), cards = [epic, ...rest.flatMap((c, i) => i && eigen[i - 1] ? [c, eigen[i - 1]!] : [c])];
  const l = Array.from({ length: N }, (_, i) => playRun(meta(), i * 7919 + 3, { clicks: .6, want: { cards, troops: x.gefaehrten.slice(0, 3) }, start: { route: auslosen(i * 7919 + 3), ...(h && { spiel: h }) } }));
  return { h, b, erster: l.filter(r => r.glocke).length / N, alle: l.filter(r => r.won).length / N, weit: l.reduce((a, r) => a + r.stage, 0) / N };
}
if (!isMainThread) { for (const [h, b] of workerData as [Spielweise | null, BuildId][]) parentPort!.postMessage(messe(h, b)); process.exit(0); }
const jobs = HELDEN.flatMap(h => BUILD_IDS.map(b => [h, b] as [Spielweise | null, BuildId])), W = Math.min(jobs.length, availableParallelism()), z: Zelle[] = [];
await Promise.all(Array.from({ length: W }, (_, i) => new Promise<void>((ok, no) => { const w = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2), workerData: jobs.filter((_, k) => k % W === i) }); w.on('message', (m: Zelle) => z.push(m)); w.on('error', no); w.on('exit', () => ok()); })));
const pct = (x: number) => `${(100 * x).toFixed(0)}`.padStart(3), eigenB = (h: Spielweise | null, b: BuildId) => BUILDS[b].eigen.some(c => CARDS[c].eigen === h) ? '*' : ' ';
console.log(`Erster Boss / voller Sieg / Station, * = Build dieses Helden, ${N} Runs je Feld\n${''.padEnd(12)}`, HELDEN.map(h => (h ?? 'ohne').padEnd(17)).join(''));
for (const b of BUILD_IDS) console.log(b.padEnd(12), HELDEN.map(h => { const q = z.find(x => x.h === h && x.b === b)!; return `${eigenB(h, b)}${pct(q.erster)} /${pct(q.alle)} /${q.weit.toFixed(1).padStart(5)}`.padEnd(17); }).join(''));
const m = (l: Zelle[], f: (x: Zelle) => number) => l.reduce((a, x) => a + f(x), 0) / Math.max(1, l.length);
for (const h of HELDEN) { const l = z.filter(x => x.h === h), e = l.filter(x => eigenB(h, x.b) === '*'), a = l.filter(x => eigenB(h, x.b) !== '*'); console.log((h ?? 'ohne').padEnd(8), `eigene Builds ${pct(m(e, x => x.erster))} /${pct(m(e, x => x.alle))}   andere ${pct(m(a, x => x.erster))} /${pct(m(a, x => x.alle))}`); }
