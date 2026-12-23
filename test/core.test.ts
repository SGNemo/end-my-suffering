import assert from 'node:assert/strict';
import test from 'node:test';
import { Combat } from '../src/core/combat.ts';
import type { Impulse, Setup } from '../src/core/combat.ts';
import { B, CARD_IDS, TROOP_IDS, TROOPS } from '../src/core/data.ts';
import type { CardId } from '../src/core/data.ts';
import * as R from '../src/core/run.ts';
import { Rng } from '../src/core/rng.ts';
import { playRun } from '../sim/player.ts';

const make = (o: Partial<Setup>) => new Combat({ hp: 100, maxHp: 100, cards: [], troops: [], enemies: ['ratte', 'ratte', 'ratte'], tier: 1, seed: 3, ...o });
const names = (i: Impulse | null) => i!.steps.map(s => s.by);

test('Klinge und Roter Himmel ergeben Axt, Blutung, Blitz', () => {
  const c = make({ cards: ['klinge', 'himmel'] });
  assert.deepEqual(names(c.click()), ['main', 'klinge', 'himmel']);
  const c2 = make({ cards: ['klinge', 'himmel'], troops: [{ id: 'priesterin', hp: 30 }] }), i = c2.click()!;
  assert.deepEqual(names(i), ['main', 'klinge', 'himmel', 'priesterin']);
  assert.deepEqual(i.steps.map(s => s.parent), [-1, 0, 1, 2]);
});
test('Blutung ist ohne Offene Adern bei fünf gedeckelt', () => {
  const run = (cards: CardId[]) => { const c = make({ cards, enemies: ['riese'], hp: 9999, maxHp: 9999 }); let m = 0; while (c.t < 40 && !c.over) { c.next(); m = Math.max(m, ...c.enemies.map(e => e.bleed)); } return m; };
  assert.equal(run(['klinge']), 5); assert.ok(run(['klinge', 'adern']) > 5);
});
test('Zähe Haut, Funkenpanzer: ein Treffer gegen den Main ruft einen Blitz', () => {
  const c = make({ cards: ['haut', 'funkenpanzer'], troops: [] }); let i = c.next();
  while (i && i.cause !== 'gegner') i = c.next();
  assert.deepEqual(names(i), ['gegner', 'haut', 'funkenpanzer']);
});
test('Steinkröte fängt jeden dritten Treffer ab, er zählt trotzdem', () => {
  const c = make({ cards: ['vergeltung'], troops: [{ id: 'kroete', hp: 90 }], enemies: ['riese'], hp: 9999, maxHp: 9999 }); let guarded: string[] | null = null;
  while (!guarded && !c.over) { const i = c.next()!; if (i.steps[0]!.onMain?.guarded) guarded = names(i) as string[]; }
  assert.deepEqual(guarded!.slice(0, 2), ['gegner', 'vergeltung']);
});
test('Keine Kette ist endlos, Werte bleiben gültig, mit allen Karten und jeder Truppe', () => {
  for (let s = 0; s < 400; s++) {
    const rng = new Rng(s), troops = rng.shuffle(TROOP_IDS).slice(0, 3).map(id => ({ id, hp: TROOPS[id].hp }));
    const boss = s % 4 === 0, c = make({ cards: CARD_IDS, troops, seed: s, tier: boss ? 8 : 5, boss, enemies: boss ? ['ratte', 'scheuche', 'ratte', 'ratte', 'gloeckner'] : ['riese', 'ratte', 'moorkroete', 'irrlichtG'] });
    let n = 0;
    while (!c.over && n++ < 2000) {
      const i = rng.chance(.1) && c.canClick() ? c.click()! : c.next()!;
      // Der letzte Schritt vor der Grenze darf noch zweigeteilt sein (Biss und Blutung), der Phasenwechsel kommt dazu.
      assert.ok(i.steps.length <= B.maxReactions + 8, `Kette mit ${i.steps.length} Gliedern`);
      assert.ok(c.alive().length <= 5); assert.ok(c.shield >= 0 && c.hp <= c.maxHp);
      i.steps.forEach((x, k) => { assert.equal(x.i, k); assert.ok(x.parent < k); });
    }
    assert.ok(c.over, 'Kampf endet');
  }
});
test('Gleicher Startwert, gleicher Run', () => {
  assert.deepEqual(playRun(R.freshMeta(), 42, { clicks: .5 }), playRun(R.freshMeta(), 42, { clicks: .5 }));
});
test('Angebot: drei verschiedene Karten, keine doppelt im Besitz, mindestens eine passt', () => {
  for (let s = 0; s < 300; s++) {
    const r = R.startRun(R.freshMeta(), s); r.cards.push(R.startOffer(r)[0]!);
    for (let k = 0; k < 6; k++) {
      const o = R.offer(r); assert.equal(new Set(o).size, 3); assert.ok(o.every(c => !r.cards.includes(c)));
      assert.ok(o.some(c => { const y = R.cardSynergy(c, r); return y.cards.length + y.troops.length > 0; })); r.cards.push(o[0]!);
    }
  }
});
test('Ein voller Run gibt sieben Etappen und sechs Karten', () => {
  const m = R.freshMeta(); m.hearth = 3; m.unlocked = ['wolf', 'irrlicht']; let won = 0;
  for (let s = 0; s < 60; s++) { const l = playRun(structuredClone(m), s, { clicks: .6 }); if (l.won) { won++; assert.ok(l.cards.length >= 6); } }
  assert.ok(won > 10);
});

test('Map: jedes Feld führt zum Boss, Wege kreuzen sich nie, Gabelungen sind da', async () => {
  const { buildMap, BOSS_COL } = await import('../src/core/map.ts'); let forks = 0;
  for (let s = 1; s <= 400; s++) {
    const m = buildMap(s, ['egel', 'priesterin', 'knecht', 'kroete'], [], ['a', 'b', 'c', 'd', 'e']), reach = new Set<number>(m.filter(n => n.col === 0).map(n => n.id));
    for (const n of [...m].sort((a, b) => a.col - b.col)) {
      assert.ok(reach.has(n.id)); assert.ok(n.col === BOSS_COL ? n.next.length === 0 : n.next.length >= 1); if (n.next.length > 1) forks++;
      for (const i of n.next) { assert.equal(m[i]!.col, n.col + 1); reach.add(i); if (n.kind !== 'kampf') assert.notEqual(m[i]!.kind, n.kind); }
      for (const o of m) if (o !== n && o.col === n.col && n.col < BOSS_COL - 2) for (const i of n.next) for (const j of o.next) assert.ok((o.row - n.row) * (m[j]!.row - m[i]!.row) >= 0, `Kreuzung ${s}`);
      if (n.kind === 'ereignis') assert.ok(n.event); if (n.kind === 'kampf' || n.kind === 'boss') assert.ok(n.enemies.length);
    }
    assert.ok(m.filter(n => n.kind === 'ereignis').length >= 2); assert.equal(m.filter(n => n.kind === 'besonders').length, 2, `besonders ${s}`);
  }
  assert.ok(forks > 400 * 3, `Gabelungen ${forks / 400}`);
});
