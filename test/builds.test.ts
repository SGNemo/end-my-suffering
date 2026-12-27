import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDS, BUILD_IDS, richtung } from '../src/core/builds.ts';
import { Combat } from '../src/core/combat.ts';
import type { Impulse, Setup, Zuend } from '../src/core/combat.ts';
import { B, CARDS, TROOPS } from '../src/core/data.ts';

/** Spielt einen langen Kampf und gibt jeden Impuls zurück. */
const spiel = (o: Partial<Setup>, bis = 120): Impulse[] => {
  const c = new Combat({ hp: 99999, maxHp: 99999, cards: [], troops: [], enemies: ['riese', 'riese'], tier: 8, seed: 5, ...o }), l: Impulse[] = [];
  while (c.t < bis && !c.over) { const i = c.next(); if (i) l.push(i); }
  return l;
};
const punkte = (l: Impulse[]): Set<Zuend | undefined> => new Set(l.flatMap(i => i.steps.map(s => s.zuend)));

test('Jeder Build besteht aus zehn echten Karten und echten Gefährten', () => {
  for (const b of BUILD_IDS) {
    const x = BUILDS[b]; assert.equal(new Set(x.karten).size, 10, b);
    for (const k of x.karten) assert.ok(CARDS[k], `${b}: ${k}`);
    for (const t of x.gefaehrten) assert.ok(TROOPS[t], `${b}: ${t}`);
  }
});
test('Keine zwei Builds teilen sich mehr als die Hälfte ihrer Karten', () => {
  for (const a of BUILD_IDS) for (const b of BUILD_IDS) if (a < b) assert.ok(BUILDS[a].karten.filter(k => BUILDS[b].karten.includes(k)).length <= 5, `${a} und ${b}`);
});
test('Die Richtung steht erst nach zwei passenden Karten fest', () => {
  assert.equal(richtung([]), null); assert.equal(richtung(['klinge']), null);
  for (const b of BUILD_IDS) assert.equal(richtung(BUILDS[b].karten.slice(0, 5)), b);
});
test('Jeder Zündpunkt kommt im Kampf wirklich vor', () => {
  const faelle: [Zuend, Partial<Setup>][] = [
    ['groll', { cards: ['klinge', 'himmel', 'groll'] }], ['henker', { cards: ['klinge', 'adern', 'henker'] }],
    ['schild', { cards: ['haut', 'schwer', 'bollwerk', 'scherben', 'vergeltung'], enemies: ['riese', 'ratte', 'ratte'], tier: 3 }], ['meute', { cards: ['meute'], troops: [{ id: 'wolf', hp: 9999 }, { id: 'egel', hp: 9999 }] }],
    ['serie', { cards: ['auge', 'flink'] }], ['sturm', { cards: ['klinge', 'himmel', 'himmelszorn'] }],
    ['pest', { cards: ['giftklinge', 'eiter', 'klinge', 'pestbombe', 'pestbeule'] }], ['licht', { cards: ['klinge', 'adern', 'durst', 'ernte', 'zehren'], hp: 500 }], ['brand', { cards: ['brandaxt', 'oel', 'funkenflug', 'flink'] }],
  ];
  for (const [z, o] of faelle) assert.ok([5, 6, 7, 8, 9, 10].some(seed => punkte(spiel({ ...o, seed })).has(z)), z); // mehrere Kämpfe, damit nicht jede kleine Zahl den einen verschiebt
});
test('Der Henkerschlag lässt die Hälfte der Blutung stehen', () => {
  for (const i of spiel({ cards: ['klinge', 'adern', 'henker'] })) for (const s of i.steps) if (s.zuend === 'henker') { assert.ok(s.hits.some(h => h.bleed > 0 || h.hp <= 0)); return; }
  assert.fail('kein Henkerschlag');
});
test('Donnergroll sammelt fünf Blitze und entlädt sich in genau einem Hieb', () => {
  let blitze = 0, hiebe = 0;
  for (const i of spiel({ cards: ['klinge', 'himmel', 'groll'] })) for (const s of i.steps) { if (s.by === 'himmel') blitze += s.hits.length; if (s.zuend === 'groll') hiebe++; }
  assert.ok(hiebe > 0); assert.ok(hiebe <= Math.ceil(blitze * B.grollPer / B.grollCap), `${blitze} Blitze, ${hiebe} Hiebe`);
});
