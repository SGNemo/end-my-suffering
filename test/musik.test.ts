import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
(globalThis as { __DATEIEN__?: object }).__DATEIEN__ = {};
const { STUECKE, einstieg } = await import('../src/game/musik.ts');
/** Spieldauer einer mp3 mit fester Bitrate aus ihrer Größe. */
const dauer = (n: string) => { const b = readFileSync(new URL(`../assets/musik_${n}.mp3`, import.meta.url)); return b.length * 8 / 160000; };
test('Jede Musikdatei ist so lang, wie die Schleife im Spiel erwartet', () => {
  for (const [n, s] of Object.entries(STUECKE)) { const d = dauer(n); assert.ok(d >= s.lang + .5 && d < s.lang + .75, `${n}: Datei ${d.toFixed(2)} s, Schleife ${s.lang} s`); for (const e of s.ein) assert.ok(e < s.lang); }
});
test('Kämpfe beginnen reihum an verschiedenen Stellen', () => {
  const a = STUECKE.kampf.ein.map(() => einstieg('kampf')); assert.deepEqual(a, [...STUECKE.kampf.ein]); assert.equal(einstieg('kampf'), a[0]);
});
