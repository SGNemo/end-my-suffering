/** Zweite Etappe: Scherbenschloss und Spiegelkönigin. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Combat } from '../src/core/combat.ts';
import type { Impulse, Setup, Step } from '../src/core/combat.ts';
import { B } from '../src/core/data.ts';
import type { CardId } from '../src/core/data.ts';
import * as R from '../src/core/run.ts';
import { fuse } from '../src/core/fusion.ts';
import { Buch } from '../src/game/log.ts';
import { playRun } from '../sim/player.ts';

const STARK: CardId[] = ['klinge', 'himmel', 'wunde', 'gewitter', 'adern', 'durst', 'haut', 'funkenpanzer'];
const make = (o: Partial<Setup> = {}) => new Combat({ hp: 9999, maxHp: 9999, cards: STARK, troops: [{ id: 'priesterin', hp: 9999 }], enemies: ['kerze', 'kerze', 'koenigin'], tier: 17, seed: 3, ...o });
const alle = (c: Combat, max = 4000): Impulse[] => { const I: Impulse[] = []; while (!c.over && I.length < max) { const i = c.next(); if (!i) break; I.push(i); } return I; };
const schritte = (I: Impulse[]): Step[] => I.flatMap(i => i.steps);

test('Spiegel: Risse wachsen nur durch lange Ketten, der letzte zerbricht ihn', () => {
  for (let seed = 1; seed < 12; seed++) {
    let alt = 0; for (const i of alle(make({ seed }))) {
      const eigene = i.steps.filter(s => s.by !== 'gegner').length, riss = i.steps.filter(s => s.kind === 'riss'), bruch = i.steps.filter(s => s.kind === 'bruch');
      if (riss.length) { assert.ok(eigene >= B.spiegel.kette); assert.ok(riss[0]!.risse! > alt && riss[0]!.risse! <= alt + 2); }
      assert.equal(bruch.length > 0, riss.some(s => s.risse === B.spiegel.risse), 'Bruch genau beim letzten Riss'); if (bruch.length) assert.ok(bruch[0]!.hits.length > 0, 'Scherben treffen');
      for (const s of i.steps) if (s.risse !== undefined) alt = s.kind === 'bruch' ? 0 : s.risse;
    }
  }
});
test('Kurze Ketten zerbrechen den Spiegel nie, besiegen kann man sie trotzdem', () => {
  const c = make({ cards: [], troops: [], hp: 1e6, maxHp: 1e6 }), S = schritte(alle(c)); assert.ok(!S.some(s => s.kind === 'riss' || s.kind === 'bruch')); assert.equal(c.over, 'sieg');
});
test('Der Spiegel wird wieder ganz, danach schlägt sie härter zu', () => {
  let gesehen = 0; for (let seed = 1; seed < 40 && gesehen < 3; seed++) { const c = make({ seed, tier: 17 }); const q = c.enemies.find(e => e.id === 'koenigin')!; q.hp = q.maxHp = 1e6; const d0 = q.dmg; let n = 0; while (n++ < 1500 && !c.over) { const offen = c.offen, i = c.next()!; if (offen) assert.ok(!i.steps.some(s => s.actor === q.uid && s.kind === 'angriff'), 'offen greift sie nicht an'); if (i.steps.some(s => s.kind === 'spiegel')) { assert.equal(c.risse, 0); assert.ok(q.dmg > d0); assert.ok(!c.offen); gesehen++; break; } } }
  assert.ok(gesehen >= 3);
});
test('Sie spiegelt nur Karten, die du hast, und Heilung heilt sie nie über ihr Leben', () => {
  let n = 0; for (let seed = 1; seed < 20; seed++) for (const s of schritte(alle(make({ seed })))) if (s.spiegelt) { n++; assert.ok(STARK.includes(s.spiegelt)); assert.ok(s.kind === 'angriff' || s.kind === 'zurueck'); } assert.ok(n > 5);
});
test('Stirbt die Königin, ist der Kampf vorbei', () => { const c = make(); alle(c); assert.equal(c.over, 'sieg'); assert.ok(c.enemies.every(e => e.hp <= 0)); });
test('Etappen: nach dem ersten Boss neue Karte mit dem nächsten am Ende, Sieg erst nach ihr', () => {
  let schloss = 0, voll = 0; for (let k = 0; k < 60; k++) { const m = R.freshMeta(); Object.assign(m, { stufen: { leben: 10, hieb: 8 }, builds: [...R.KAUF_BUILDS] }); const l = playRun(m, k * 7919 + 1, { clicks: .8 }); if (l.glocke) { schloss++; assert.equal(m.wins, 1); } if (l.stage >= 2 * R.STAGES) voll++; if (l.won) { assert.ok(l.glocke); assert.equal(m.voll, 1); assert.equal(m.best, l.stage); } else assert.ok(!m.voll); }
  assert.ok(schloss > 5 && voll > 0 && voll < schloss);
  const r = R.startRun(R.freshMeta(), 5), boss = r.map.find(n => n.kind === 'boss')!; assert.equal(boss.enemies!.at(-1), R.chef(r)); assert.equal(R.etappe(R.chef(r)).stufe, 0);
});
test('Log: Risse und Scherben stehen bei „Du teilst aus“, der Spiegelangriff bei „Du steckst ein“', () => {
  const c = make({ hp: 9999 }), b = new Buch(); b.kampf('Test', c.enemies); let scherben = 0;
  for (const i of alle(c)) { const G = fuse(i.steps); b.impuls(G, false); for (const g of G) { const z = b.glied(g); if (g.kind === 'bruch' || g.kind === 'riss') { assert.equal(z.seite, 'aus'); scherben++; } if (g.kind === 'angriff' || g.kind === 'spiegel' || g.kind === 'zurueck') assert.equal(z.seite, 'ein'); if (g.spiegelt && g.kind === 'angriff') assert.match(z.text, /Spiegelbild/); } }
  assert.ok(scherben > 0);
});
