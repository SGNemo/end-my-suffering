import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { BOSSE } from '../src/core/map.ts';
import { ANFANG, GEFALLEN, NIEDERLAGE, RUECKWAERTS, SIEG, SIEG_LANG } from '../src/game/geschichtstext.ts';
import { paketVon } from '../src/game/pakete.ts';
test('Jede Seite der Geschichte hat Text und Bild, das nicht schon beim Start lädt', () => {
  const S = [...ANFANG, ...SIEG, ...SIEG_LANG, ...NIEDERLAGE]; for (const s of S) assert.ok(s.text.length > 20, s.bild);
  for (const b of [...S.flatMap(s => s.dann ? [s.bild, s.dann] : [s.bild]), ...RUECKWAERTS]) { const f = `p_story_${b}.webp`; assert.ok(existsSync(new URL(`../assets/${f}`, import.meta.url)), f); assert.equal(paketVon(f), 'geschichte'); }
});
test('Für jeden Ort gibt es einen Satz zur Niederlage', () => { for (const b of Object.values(BOSSE)) assert.ok(GEFALLEN[b.ort], b.ort); });
