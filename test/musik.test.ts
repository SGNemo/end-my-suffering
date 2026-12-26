import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
(globalThis as { __DATEIEN__?: object }).__DATEIEN__ = {};
const { AUFTAKTE, STUECKE, OHNE_STUECK, bossMusik, einstieg, kampfMusik, ort } = await import('../src/game/musik.ts');
/** Spieldauer einer mp3 mit fester Bitrate aus ihrer Größe. */
const dauer = (n: string) => { const b = readFileSync(new URL(`../assets/musik_${n}.mp3`, import.meta.url)); return b.length * 8 / 128000; };
test('Jede Musikdatei ist so lang, wie die Schleife im Spiel erwartet', () => {
  for (const [n, s] of Object.entries(STUECKE)) { const d = dauer(n); assert.ok(d >= s.ab + s.lang + .5 && d < s.ab + s.lang + .75, `${n}: Datei ${d.toFixed(2)} s, Schleife ${s.lang} s`); for (const e of s.ein) assert.ok(e < s.ab + s.lang); }
});
test('Kämpfe beginnen reihum an verschiedenen Stellen', () => {
  const a = STUECKE.kampf.ein.map(() => einstieg('kampf')); assert.deepEqual(a, [...STUECKE.kampf.ein]); assert.equal(einstieg('kampf'), a[0]);
});
test('Der Anfang läuft nur einmal, danach dreht sich die Schleife', () => {
  const { ab, lang } = STUECKE.kampf; assert.equal(ort('kampf', 5), 5); assert.ok(Math.abs(ort('kampf', ab + lang + 1) - ab - 1) < 1e-6); assert.ok(Math.abs(ort('kampf', ab + 3 * lang + 1) - ab - 1) < 1e-6);
});
test('Bosse ohne eigenes Stück bekommen das allgemeine', () => { assert.equal(bossMusik('koenigin'), 'koenigin'); assert.equal(bossMusik('faenger'), 'faenger'); assert.equal(bossMusik('gloeckner'), 'boss'); });
/** Ihre Stücke liefert der Auftraggeber noch, bis dahin läuft das allgemeine. Kommt eins, meldet der Test, dass der Eintrag hier weg muss. */
const OHNE = ['gloeckner', 'marionette', 'frost', 'heinrich', 'geist', 'nixe', 'maus'];
test('Jeder fertige Boss außer dem Glöckner und den noch offenen hat ein eigenes Stück unter seinem Namen', async () => { const { BOSSE } = await import('../src/core/map.ts'); for (const [b, e] of Object.entries(BOSSE)) if ('bereit' in e) assert.equal(bossMusik(b), OHNE.includes(b) || OHNE_STUECK.includes(b) ? 'boss' : b); });
test('Jeder Ort hat Kampfmusik, eigene oder die allgemeine', () => { assert.equal(kampfMusik('wald'), 'kampf'); assert.equal(kampfMusik('hoehle'), 'kampf'); for (const o of ['schloss', 'stadt', 'lebkuchen']) assert.equal(kampfMusik(o), `kampf_${o}`); });
test('Zu jedem Auftakt gibt es eine kurze Datei', () => { for (const n of AUFTAKTE) { const d = dauer(`auftakt_${n}`); assert.ok(d > 4 && d < 8, `${n}: ${d.toFixed(1)} s`); } });
