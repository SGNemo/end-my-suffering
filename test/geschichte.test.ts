import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { BOSSE } from '../src/core/map.ts';
import { ANFANG, ENDE, GEFALLEN, meute, NIEDERLAGE, RUECKWAERTS, SIEG, SIEG_LANG, UNTERWEGS, unterwegs, type Seite } from '../src/game/geschichtstext.ts';
import { paketVon } from '../src/game/pakete.ts';
test('Jede Seite der Geschichte hat Text und Bild, das nicht schon beim Start lädt', () => {
  const S: Seite[] = [...ANFANG, ...SIEG, ...SIEG_LANG, ...NIEDERLAGE, ...Object.values(ENDE), ...Object.values(UNTERWEGS)]; for (const s of S) assert.ok(s.text.length > 20, s.bild);
  for (const b of [...S.flatMap(s => s.dann ? [s.bild, s.dann] : [s.bild]), ...RUECKWAERTS]) { const f = `p_story_${b}.webp`; assert.ok(existsSync(new URL(`../assets/${f}`, import.meta.url)), f); assert.equal(paketVon(f), 'geschichte'); }
});
test('Unterwegs: vor dem Tod kommt die Höhle, vor dem Schloss das Tor, sonst erst der Steg, dann die Rast', () => {
  assert.deepEqual([unterwegs(3, 'hoehle', true), unterwegs(1, 'schloss', false), unterwegs(1, 'lebkuchen', false), unterwegs(2, 'stadt', false)], ['hoehle', 'schloss', 'steg', 'rast']);
});
test('Drei Gefährten: Ist einer der fünf neuen dabei, sieht man sie auf der Brücke', () => { assert.equal(meute(['egel', 'wolf', 'kroete']), 'meute'); assert.equal(meute(['egel', 'reh', 'wolf']), 'meute_neu'); });
test('Für jeden Ort gibt es einen Satz zur Niederlage', () => { for (const b of Object.values(BOSSE)) assert.ok(GEFALLEN[b.ort], b.ort); });
