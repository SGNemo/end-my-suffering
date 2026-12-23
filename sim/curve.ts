/** Schwierigkeitskurve: Wie weit kommt ein Spielstand nach 0, 5, 20, 50 Runs? */
import { CARD_IDS } from '../src/core/data.ts';
import { STAGES, freshMeta } from '../src/core/run.ts';
import type { Meta } from '../src/core/run.ts';
import { playRun } from './player.ts';
import type { RunLog } from './player.ts';

const SAVES = Number(process.argv[2] ?? 400), clicks = Number(process.argv[3] ?? .6), marks = [0, 5, 20, 50];
const pct = (x: number) => `${(100 * x).toFixed(1).padStart(5)} %`, avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const at = new Map<number, RunLog[]>(marks.map(m => [m, []])), metas = new Map<number, Meta[]>(marks.map(m => [m, []]));
for (let s = 0; s < SAVES; s++) {
  const m = freshMeta();
  for (let n = 0; n <= 50; n++) {
    if (at.has(n)) for (let k = 0; k < 8; k++) at.get(n)!.push(playRun(structuredClone(m), s * 7919 + n * 104729 + k * 15485863 + 5, { clicks }));
    if (at.has(n)) metas.get(n)!.push(structuredClone(m));
    playRun(m, s * 7919 + n * 104729 + 1, { clicks });
  }
}
console.log('Runs vorher | Siege   | Etappe Ø | Bildschirmzeit Ø (Sieg) | Herdfeuer Ø | Wolf/Irrlicht frei');
for (const n of marks) {
  const a = at.get(n)!, w = a.filter(r => r.won), ms = metas.get(n)!;
  console.log(`${String(n).padStart(11)} | ${pct(w.length / a.length)} | ${avg(a.map(r => r.stage)).toFixed(2).padStart(8)} | ${(avg(a.map(r => r.screen)) / 60).toFixed(1)} min (${(avg(w.map(r => r.screen)) / 60).toFixed(1)}) | ${avg(ms.map(m => m.hearth)).toFixed(2)} | ${avg(ms.map(m => m.unlocked.length)).toFixed(2)}`);
}
const all = [...at.values()].flat();
console.log('\nKämpfe: Etappe | gewonnen | Bildschirm s | Kampfuhr s | längste Kette | Leben verloren');
for (let s = 0; s < STAGES; s++) {
  const f = all.flatMap(r => r.fights).filter(x => x.stage === s); if (!f.length) continue;
  console.log(`${s + 1} | ${pct(avg(f.map(x => +x.won)))} | ${avg(f.map(x => x.screen)).toFixed(0)} | ${avg(f.map(x => x.sim)).toFixed(0)} | ${avg(f.map(x => x.chain)).toFixed(1)} | ${avg(f.map(x => x.hpLost)).toFixed(0)}`);
}
if (process.argv.includes('--enc')) {
  const g = Map.groupBy(all.flatMap(r => r.fights), x => `${x.stage + 1} ${x.enemies}`);
  for (const [k, f] of [...g].sort()) console.log(k, pct(avg(f.map(x => +x.won))), avg(f.map(x => x.screen)).toFixed(0) + 's', '-' + avg(f.map(x => x.hpLost)).toFixed(0));
}
console.log('\nKarte: Siegquote mit Karte (nur Runs bis zum Boss) | Anteil an Siegen');
const boss = all.filter(r => r.stage >= STAGES - 1), wins = all.filter(r => r.won);
for (const c of CARD_IDS.map(c => ({ c, b: boss.filter(r => r.cards.includes(c)) })).sort((a, b) => avg(b.b.map(r => +r.won)) - avg(a.b.map(r => +r.won))))
  console.log(`${c.c.padEnd(13)} ${pct(avg(c.b.map(r => +r.won)))} | ${pct(wins.filter(r => r.cards.includes(c.c)).length / Math.max(1, wins.length))}`);
