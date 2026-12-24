import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plan } from '../src/core/pace.ts';
import type { Glied } from '../src/core/fusion.ts';

const g = (kind: string, actor: string | null = null): Glied => ({ kind, actor, by: 'main', hits: [{}], mods: [] }) as unknown as Glied;

test('Was ein Schlag auslöst, zündet auf dem Schlag', () => {
  for (const rate of [.5, 1, 1.5]) for (const k of ['blitz', 'feuer', 'gift', 'blutung', 'heilung']) {
    const p = plan([g('schlag', 'main'), g(k)], rate); assert.ok(p.treffer[1]! - p.treffer[0]! <= .1, `${k} kommt ${p.treffer[1]! - p.treffer[0]!} s nach dem Schlag`);
  }
});
test('Einschläge und Anfänge bleiben in der Reihenfolge der Kette', () => {
  const p = plan([g('schlag', 'main'), g('blitz'), g('schlag', 'main'), g('feuerstoss'), g('welle'), g('blutung'), g('biss', 'wolf'), g('blitz')], 1);
  for (let i = 1; i < p.start.length; i++) { assert.ok(p.start[i]! >= p.start[i - 1]!); assert.ok(p.treffer[i]! >= p.treffer[i - 1]!); }
  assert.ok(p.ende > p.treffer.at(-1)!);
});
test('Ein kritischer Hieb am Anfang holt länger aus, mitten in der Kette nicht', () => {
  const k = { ...g('schlag', 'main'), krit: true } as Glied, vor = (G: Glied[], i: number) => { const p = plan(G, 1); return p.treffer[i]! - p.start[i]!; };
  assert.ok(vor([k], 0) > vor([g('schlag', 'main')], 0) + .3); assert.ok(plan([k], 1, false).treffer[0]! < .6); assert.ok(vor([g('schlag', 'main'), k], 1) < .3); assert.ok(plan([k], 1.5).treffer[0]! <= .95); assert.ok(plan([k], 1, 'auge').treffer[0]! <= 1.1);
});
test('Lange Ketten ziehen an, gleiche Treffer bleiben einzeln sichtbar', () => {
  const G = Array.from({ length: 9 }, () => g('blitz')), p = plan(G, 1), d = p.treffer.slice(1).map((t, i) => t - p.treffer[i]!);
  assert.ok(d[6]! < d[0]!); assert.ok(d[7]! > d[6]!); assert.ok(Math.min(...plan(G, .2).treffer.slice(1).map((t, i) => t - plan(G, .2).treffer[i]!)) >= .169);
});
