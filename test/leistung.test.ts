import test from 'node:test'; import assert from 'node:assert/strict'; import { Messung, urteil } from '../src/game/leistung.ts';
test('Leistung: Mittel, langsamste Bilder und Ruckler je Lage getrennt', () => {
  const m = new Messung(); for (let i = 0; i < 990; i++) m.dazu(16, 'kette', 4); for (let i = 0; i < 10; i++) m.dazu(80, 'kette', 14); for (let i = 0; i < 100; i++) m.dazu(8, 'kampf', 2); m.dazuKarte(5, 'kette');
  const k = m.faecher.kette; assert.equal(k.ruckler, 10); assert.equal(k.laengstes, 80); assert.ok(Math.abs(k.bilder - 60.1) < .5, String(k.bilder)); assert.ok(k.langsam > 11 && k.langsam < 13, String(k.langsam)); assert.equal(m.faecher.kampf.ruckler, 0); assert.ok(m.jetzt > 120);
  const z = m.zeilen(); assert.equal(z.length, 2); assert.match(z[0]!, /^Lange Ketten: 60 Bilder\/s, langsamste 12, 10 Ruckler, längstes Bild 80 ms, Prozessor 4,1 ms, Grafikkarte 5,0 ms$/); assert.ok(!z[1]!.includes('Grafikkarte'));
});
test('Leistung: gleichmäßige Bilder sind nie langsamer als ihr Mittel, leere Messung bleibt still', () => {
  const m = new Messung(); assert.deepEqual(m.zeilen(), []); assert.equal(m.jetzt, 0); for (let i = 0; i < 200; i++) m.dazu(16.7, 'sonst', 1); const f = m.faecher.sonst; assert.ok(f.langsam <= f.bilder && f.langsam > 55); assert.equal(urteil(60), 'flüssig'); assert.equal(urteil(45), 'geht so'); assert.equal(urteil(20), 'ruckelt');
});
