import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CARD_IDS, FINSTERNIS, STUFEN_IDS, TROOP_IDS } from '../src/core/data.ts';
import * as R from '../src/core/run.ts';
(globalThis as { __DATEIEN__?: object }).__DATEIEN__ = {};
const { HELDEN, HELD_IDS } = await import('../src/game/helden.ts');
import type { HeldEintrag } from '../src/game/helden.ts';
import { load, store, testen } from '../src/game/save.ts';

test('Alles freischalten: nichts bleibt gesperrt', () => {
  const m = R.allesFrei(); for (const id of STUFEN_IDS) assert.equal(R.stufenPreis(m, id), null);
  assert.deepEqual(R.offeneGefaehrten(m), TROOP_IDS); assert.deepEqual(m.builds, R.KAUF_BUILDS); assert.deepEqual(R.openCards(m), CARD_IDS.filter(c => !CARDS[c].eigen));
  for (const id of HELD_IDS) { const t = (HELDEN[id] as HeldEintrag).tat; assert.ok(!t || R.geschafft(m, t), id); }
  assert.ok(R.langFrei(m)); assert.equal(R.finsterFrei(m), FINSTERNIS.stufen.length); assert.ok(R.startRun(m, 1).maxHp > 0);
});
test('Alles freischalten: der echte Fortschritt bleibt unberührt, auch nach einem Neustart', () => {
  const lager = new Map<string, string>(); Object.assign(globalThis, { localStorage: { getItem: (k: string) => lager.get(k) ?? null, setItem: (k: string, v: string) => void lager.set(k, v), removeItem: (k: string) => void lager.delete(k) } });
  let s = load(); s.meta.glut = 7; s.meta.runs = 3; s.run = 'echter run'; s.runHeld = 'prinz'; assert.ok(store(s)); const echt = JSON.parse(lager.get('end-my-suffering/2')!);
  testen(s, true); testen(s, true); assert.equal(s.run, undefined); s.meta.runs++; s.run = 'testrun'; s.runHeld = 'rot'; s.set.held = 'rot'; s.set.finster = 4; store(s);
  assert.deepEqual(JSON.parse(lager.get('end-my-suffering/2')!), echt);
  s = load(); assert.equal(s.meta.runs, 100); assert.equal(s.run, 'testrun'); assert.equal(s.set.held, 'rot'); assert.equal(s.set.finster, 4);
  testen(s, false); store(s); s = load(); assert.ok(!s.echt); assert.deepEqual(JSON.parse(JSON.stringify(s)), echt);
});
