import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ABSTAND, SCHWER, bildplan } from '../src/game/bildplan.ts';
import { raff } from '../src/core/pace.ts';
import type { Glied } from '../src/core/fusion.ts';

const G = (kind: string, o: Record<string, unknown> = {}): Glied => ({ kind, by: 'main', actor: 'main', mods: [], hits: [{ uid: 1, dmg: 10, dead: false }], ...o }) as unknown as Glied;
const takt = (n: number, s: number) => Array.from({ length: n }, (_, i) => .4 + i * s);

test('jede eigene Kette, die Schaden macht, bekommt ein Impact-Bild', () => {
  for (const k of ['schlag', 'blitz', 'platzen', 'feuerstoss', 'seuche', 'biss']) assert.equal(bildplan([G(k)], [.4], 1).size, 1, k);
  assert.equal(bildplan([G('schlag', { hits: [] })], [.4], 1).size, 0);
  assert.equal(bildplan([G('angriff', { by: 'gegner' })], [.4], 1).size, 0);
});
test('Zündpunkt, langes Finale und Sieg zeigen die volle Folge', () => {
  assert.equal(bildplan([G('schlag'), G('blitz'), G('platzen', { zuend: 'henker' })], takt(3, 1), 1).get(2), 'gross');
  assert.equal(bildplan(Array.from({ length: 6 }, () => G('blitz')), takt(6, .3), 1).get(5), 'gross');
  assert.equal(bildplan([G('schlag')], [.4], 1, 0).get(0), 'gross');
});
test('zwischen zwei Bildern ist die Welt wieder zu sehen, auch bei höherem Tempo', () => {
  for (const tempo of [1, 2, 4]) { const t = takt(12, .2), Z = [...bildplan(Array.from({ length: 12 }, () => G('blitz')), t, tempo).keys()].map(i => t[i]!).sort((a, b) => a - b); for (let i = 1; i < Z.length; i++) assert.ok(Z[i]! - Z[i - 1]! >= .4 * tempo - 1e-9); }
  assert.ok(ABSTAND > SCHWER * 2);
});
test('kurze Pausen laufen echt, lange laufen ab der zweiten Sekunde schneller', () => { assert.equal(raff(.5), 1); assert.ok(raff(3) < .6); });
