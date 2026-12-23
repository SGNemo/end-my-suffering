import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { test } from 'node:test';
import { AUFNAHMEN, fassungen } from '../src/game/aufnahmen.ts';

test('Aufnahmen: jedes Blatt ist da, Fassungen überlappen nicht und der Einschlag liegt darin', () => {
  for (const [b, T] of Object.entries(AUFNAHMEN)) {
    const lang = statSync(new URL(`../assets/ton_${b}.mp3`, import.meta.url)).size * 8 / 112_000; let ende = 0;
    for (const n of Object.keys(T)) for (const [ab, l, schlag] of fassungen(`${b}.${n}`)!) { assert.ok(ab >= ende, `${b}.${n} beginnt vor dem Ende der letzten Fassung`); ende = ab + l; assert.ok(ende <= lang + .1, `${b}.${n} reicht über das Blatt hinaus`); assert.ok(schlag < l); }
  }
});
