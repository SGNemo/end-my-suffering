/** Schwierigkeitskurve: Wie weit kommt ein Spielstand nach 0, 5, 20, 50 Runs? */
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { CARDS, CARD_IDS, TROOP_IDS } from '../src/core/data.ts';
import type { Spielweise } from '../src/core/data.ts';
import { BOSSE, finsterFrei, freshMeta, herdGlanz, openCards } from '../src/core/run.ts';
import type { ChefId } from '../src/core/run.ts';
import { auslosen } from '../src/core/map.ts';
import type { Meta } from '../src/core/run.ts';
import { playRun } from './player.ts';
import type { RunLog } from './player.ts';

/** Schalter: `lang` misst den langen Weg, `finster=3` misst auf dieser Stufe der Finsternis, `held=kerzen` (glueck, tote, faden, ohne) spielt die gemessenen Runs immer mit diesem Helden, sonst nimmt der Spieler reihum einen, der schon frei ist, `alle` lost auch Bosse aus, die noch nicht fertig sind, `boss=altwolf,tod` nimmt diese immer, wenn ihre Etappe kommt. */
const lang = process.argv.includes('lang'), alle = process.argv.includes('alle'), held = process.argv.find(a => a.startsWith('held='))?.slice(5), fest = process.argv.find(a => a.startsWith('boss='))?.slice(5).split(',') as ChefId[] | undefined;
const weg = (seed: number, l = lang): ChefId[] => { const r = auslosen(seed, l, alle); for (const c of fest ?? []) { const i = r.findIndex(x => BOSSE[x].stufe === BOSSE[c].stufe); if (i >= 0) r[i] = c; else r.push(c); } return r; };
/** Welche Spielweise dieser Run hat. Bedingungen wie `tat` in `src/game/helden.ts`. */
const spiel = (m: Meta, seed: number, wahl?: string): Spielweise | undefined => { if (wahl) return wahl === 'ohne' ? undefined : wahl as Spielweise; const frei: Spielweise[] = ['kerzen', ...m.wins >= 1 ? ['tote' as const] : [], ...m.bestChain >= 16 ? ['glueck' as const] : [], ...m.chefs.length >= 2 ? ['faden' as const] : []]; return frei[(seed >>> 0) % frei.length]; };
const finster = Number(process.argv.find(a => a.startsWith('finster='))?.slice(8) ?? 0);
const SAVES = Number(process.argv[2] ?? 400), clicks = Number(process.argv[3] ?? .6), marks = [0, 5, 20, 50];
const pct = (x: number) => `${(100 * x).toFixed(1).padStart(5)} %`, avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
/** Spielstände von..bis durchspielen. Läuft in mehreren Arbeitern gleichzeitig, das Ergebnis hängt nur vom Startwert ab. */
function part(from: number, to: number): { n: number; runs: RunLog[]; metas: Meta[] }[] {
  const out = marks.map(n => ({ n, runs: [] as RunLog[], metas: [] as Meta[] }));
  for (let s = from; s < to; s++) {
    const m = freshMeta();
    for (let n = 0; n <= 50; n++) {
      const o = out.find(x => x.n === n);
      if (o) { for (let k = 0; k < 8; k++) o.runs.push(playRun(structuredClone(m), s * 7919 + n * 104729 + k * 15485863 + 5, { clicks, start: { lang, spiel: spiel(m, s + n + k, held), finster, route: weg(s * 7919 + n * 104729 + k * 15485863 + 5) } })); o.metas.push(structuredClone(m)); }
      playRun(m, s * 7919 + n * 104729 + 1, { clicks, start: { spiel: spiel(m, s + n), finster: finsterFrei(m), route: weg(s * 7919 + n * 104729 + 1, false) } });
    }
  }
  return out;
}
if (!isMainThread) { const [f, t] = workerData as [number, number]; parentPort!.postMessage(part(f, t)); process.exit(0); }
const W = Math.min(SAVES, availableParallelism());
const parts = await Promise.all(Array.from({ length: W }, (_, i) => new Promise<ReturnType<typeof part>>((ok, no) => {
  const w = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2), workerData: [Math.floor(SAVES * i / W), Math.floor(SAVES * (i + 1) / W)] }); w.on('message', ok); w.on('error', no);
})));
const at = new Map<number, RunLog[]>(marks.map((n, i) => [n, parts.flatMap(p => p[i]!.runs)])), metas = new Map<number, Meta[]>(marks.map((n, i) => [n, parts.flatMap(p => p[i]!.metas)]));
console.log('Runs vorher | 1. Boss | 2. Boss | 3. Boss | alle Bosse | Station Ø | Bildschirmzeit Ø (Sieg) | Herdfeuer % | Karten | Wolf/Irrlicht frei');
for (const n of marks) {
  const a = at.get(n)!, w = a.filter(r => r.won), ms = metas.get(n)!;
  console.log(`${String(n).padStart(11)} | ${pct(avg(a.map(r => +r.glocke)))}  | ${pct(avg(a.map(r => +(r.bosse >= 2))))} | ${pct(avg(a.map(r => +(r.bosse >= 3))))} | ${pct(w.length / a.length)}    | ${avg(a.map(r => r.stage)).toFixed(2).padStart(8)} | ${(avg(a.map(r => r.screen)) / 60).toFixed(1)} min (${(avg(w.map(r => r.screen)) / 60).toFixed(1)}) | ${avg(ms.map(m => 100 * herdGlanz(m))).toFixed(2)} | ${avg(ms.map(m => openCards(m).length)).toFixed(1)} | ${avg(ms.map(m => m.unlocked.length)).toFixed(2)}`);
}
const all = [...at.values()].flat();
console.log('\nBosse nach 20 und 50 Runs: gewonnen, wenn man vor ihnen steht | so oft erreicht | Bildschirm s | Leben verloren');
for (const c of Object.keys(BOSSE)) { const f = [...at.get(20)!, ...at.get(50)!].flatMap(r => r.fights).filter(x => x.kind === 'boss' && x.enemies.endsWith(c)); if (f.length) console.log(`${c.padEnd(12)} ${pct(avg(f.map(x => +x.won)))} | ${String(f.length).padStart(5)} | ${avg(f.map(x => x.screen)).toFixed(0)} | ${avg(f.map(x => x.hpLost)).toFixed(0)}`); }
const GESAMT = Math.max(...all.map(r => r.stage)) + 1;
console.log('\nKämpfe: Station | gewonnen | Bildschirm s | Kampfuhr s | längste Kette | Leben verloren');
for (let s = 0; s < GESAMT; s++) {
  const f = all.flatMap(r => r.fights).filter(x => x.stage === s); if (!f.length) continue;
  console.log(`${s + 1} | ${pct(avg(f.map(x => +x.won)))} | ${avg(f.map(x => x.screen)).toFixed(0)} | ${avg(f.map(x => x.sim)).toFixed(0)} | ${avg(f.map(x => x.chain)).toFixed(1)} | ${avg(f.map(x => x.hpLost)).toFixed(0)}`);
}
if (process.argv.includes('--enc')) {
  const g = Map.groupBy(all.flatMap(r => r.fights), x => `${x.stage + 1} ${x.enemies}`);
  for (const [k, f] of [...g].sort()) console.log(k, pct(avg(f.map(x => +x.won))), avg(f.map(x => x.screen)).toFixed(0) + 's', '-' + avg(f.map(x => x.hpLost)).toFixed(0));
}
console.log('\nKarte (nach 20 und 50 Runs, nur Runs bis zum ersten Boss): Siege über ihn mit Karte | Abstand zum Schnitt | so oft dabei');
const late = [...at.get(20)!, ...at.get(50)!], boss = late.filter(r => r.fights.some(f => f.kind === 'boss')), base = avg(boss.map(r => +r.glocke));
console.log(`Schnitt ${pct(base)}`);
for (const { c, b, w } of CARD_IDS.map(c => { const b = boss.filter(r => r.picked.includes(c)); return { c, b, w: avg(b.map(r => +r.glocke)) }; }).sort((a, b) => b.w - a.w))
  console.log(`${c.padEnd(13)} ${CARDS[c].stufe.padEnd(9)} ${pct(w)} | ${((w - base) * 100).toFixed(0).padStart(4)} | ${pct(b.length / boss.length)}`);
// Der erste Gefährte ist fast zufällig, deshalb sind diese Zahlen vergleichbar. Die Ohnmachten zeigen, ob einer zu oft fehlt.
console.log('\nErster Gefährte (nach 20 und 50 Runs, vorher sind nicht alle frei): Siege über den ersten Boss | alle Bosse | so oft dabei | große Momente je Kampf | Ohnmachten je Run');
for (const t of TROOP_IDS) { const b = late.filter(r => r.erster === t), k = b.flatMap(r => r.fights); if (b.length) console.log(`${t.padEnd(10)} ${pct(avg(b.map(r => +r.glocke)))} | ${pct(avg(b.map(r => +r.won)))} | ${b.length} | ${avg(k.map(f => f.momente[t] ?? 0)).toFixed(2)} | ${avg(b.map(r => r.fights.reduce((a, f) => a + +f.fell.includes(t), 0))).toFixed(2)}`); }
