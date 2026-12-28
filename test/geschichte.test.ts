import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { BOSSE } from '../src/core/map.ts';
import { ANFANG, ENDE, GEFALLEN, meute, NIEDERLAGE, RUECKWAERTS, SIEG, SIEG_LANG, UNTERWEGS, type Seite } from '../src/game/geschichtstext.ts';
import { AKTE, aktName, DANACH, MITTE, offen, VOR_TOD } from '../src/game/akte.ts';
import { paketVon } from '../src/game/pakete.ts';
test('Jede Seite der Geschichte hat Text und Bild, das nicht schon beim Start lädt', () => {
  const S: Seite[] = [...ANFANG, ...SIEG, ...SIEG_LANG, ...NIEDERLAGE, ...Object.values(ENDE), ...Object.values(UNTERWEGS)]; for (const s of S) assert.ok(s.text.length > 20, s.bild);
  for (const b of [...S.flatMap(s => s.dann ? [s.bild, s.dann] : [s.bild]), ...RUECKWAERTS]) { const f = `p_story_${b}.webp`; assert.ok(existsSync(new URL(`../assets/${f}`, import.meta.url)), f); assert.equal(paketVon(f), 'geschichte'); }
});
test('Akte: Jede Szene hat Text und einen eigenen Namen, jedes Titelbild gibt es oder einen Ersatz dafür', () => {
  const S = [...Object.values(MITTE).flat(), ...Object.values(DANACH).flat(), ...VOR_TOD], datei = (b: string) => existsSync(new URL(`../assets/p_story_${b}.webp`, import.meta.url)); assert.equal(new Set(S.map(s => s.id)).size, S.length);
  for (const s of S) { assert.ok(s.seite.text.length > 20, s.id); assert.equal(paketVon(`p_story_${s.seite.bild}.webp`), 'geschichte'); if (s.nach?.startsWith('unterwegs-')) assert.ok(S.some(x => x.id === s.nach), s.id); }
  for (const a of Object.values(AKTE)) assert.ok(datei(a.titel.bild) || a.ersatz && datei(a.ersatz), a.name);
});
test('Akte: Es kommt nur, was neu ist, zum Ort passt und ein Bild hat; der Alte wird erst nach einer Niederlage verraten', () => {
  const alle = () => true, erste = (g: string[], ort: 'wald' | 'winter' = 'wald') => offen(MITTE[0], g, ort, alle)[0]?.id;
  assert.equal(erste([]), 'unterwegs-akt1_reh'); assert.equal(erste(['niederlage-tod']), 'unterwegs-akt1_stummel'); assert.ok(!offen(MITTE[0], [], 'winter', alle).some(s => s.id === 'unterwegs-steg')); assert.deepEqual(offen(MITTE[0], [], 'wald', () => false), []);
  assert.ok(!offen(MITTE[2], ['niederlage-tod'], 'stadt', alle).some(s => s.id === 'unterwegs-akt3_unterschrift'));
});
test('Akte: Der Name folgt dem Boss, der lange Weg zählt mit', () => { assert.equal(aktName(['frost', 'hexe', 'teufel', 'tod'], 1), 'Akt 2: Die Herren'); assert.equal(aktName(['frost', 'hans', 'hexe', 'tod'], 1), 'Akt 1: Das Land, Boss 2 von 2'); assert.equal(aktName(['frost', 'tod'], 1), 'Finale: Die letzte Kerze'); });
test('Drei Gefährten: Ist einer der fünf neuen dabei, sieht man sie auf der Brücke', () => { assert.equal(meute(['egel', 'wolf', 'kroete']), 'meute'); assert.equal(meute(['egel', 'reh', 'wolf']), 'meute_neu'); });
test('Für jeden Ort gibt es einen Satz zur Niederlage', () => { for (const b of Object.values(BOSSE)) assert.ok(GEFALLEN[b.ort], b.ort); });
