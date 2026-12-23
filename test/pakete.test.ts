import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { BOSSE } from '../src/core/map.ts';
import { ORTPAKETE, PAKETE, paketVon } from '../src/game/pakete.ts';
const dateien = readdirSync(new URL('../assets', import.meta.url)).filter(f => f.endsWith('.webp'));
test('jeder Schauplatz und jeder Boss findet seine Bilder', () => {
  for (const [id, b] of Object.entries(BOSSE)) { assert.ok(ORTPAKETE[b.ort], b.ort); for (const p of ORTPAKETE[b.ort]!) assert.ok(PAKETE[p], p); assert.ok(PAKETE[id], id); }
});
test('jedes Paket hat Dateien, und keine Datei gehört in zwei', () => {
  for (const p of Object.keys(PAKETE)) assert.ok(dateien.some(f => paketVon(f) === p), p);
  for (const f of dateien) assert.ok(Object.values(PAKETE).filter(a => a.some(x => f.startsWith(x))).length < 2, f);
});
