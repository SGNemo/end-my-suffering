import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { BOSSE } from '../src/core/map.ts';
import { ANFANG, GEFALLEN, NIEDERLAGE, SIEG } from '../src/game/geschichtstext.ts';
import { paketVon } from '../src/game/pakete.ts';
test('Jede Seite der Geschichte hat Text und Bild, das nicht schon beim Start lädt', () => {
  for (const s of [...ANFANG, ...SIEG, ...NIEDERLAGE]) { const f = `p_story_${s.bild}.webp`; assert.ok(s.text.length > 20, s.bild); assert.ok(existsSync(new URL(`../assets/${f}`, import.meta.url)), f); assert.equal(paketVon(f), 'geschichte'); }
});
test('Für jeden Ort gibt es einen Satz zur Niederlage', () => { for (const b of Object.values(BOSSE)) assert.ok(GEFALLEN[b.ort], b.ort); });
