import assert from 'node:assert/strict';
import { test } from 'node:test';
import { B } from '../src/core/data.ts';
import { Combat } from '../src/core/combat.ts';
import * as R from '../src/core/run.ts';

const kampf = { kind: 'kampf' as const, enemies: ['ratte' as const] };
test('Münzwurf: nur mit Glück, etwa so oft Kopf wie angegeben, bei Kopf mehr Krits, bei Zahl kein Nachteil', () => {
  const ohne = R.startRun(R.freshMeta(), 7), mit = R.startRun(R.freshMeta(), 7, { glueck: true }); let kopf = 0; const n = 2000;
  assert.equal(R.fight(ohne, kampf).muenze, undefined);
  for (let i = 0; i < n; i++) { const c = R.fight(mit, kampf); if (c.muenze === 'kopf') { kopf++; assert.equal(c.critChance(), B.glueck.krit); } else { assert.equal(c.muenze, 'zahl'); assert.equal(c.critChance(), 0); } }
  assert.ok(Math.abs(kopf / n - B.glueck.kopf) < .04, `${kopf / n}`);
});
test('Bei Kopf treffen Schläge wirklich kritisch', () => {
  const krits = (muenze: 'kopf' | 'zahl') => { const c = new Combat({ hp: 9999, maxHp: 9999, cards: [], troops: [], enemies: ['ratte'], tier: 0, seed: 3, muenze }); let k = 0; c.enemies[0]!.hp = 1e6; for (let i = 0; i < 400; i++) for (const s of c.next()?.steps ?? []) if (s.krit) k++; return k; };
  assert.equal(krits('zahl'), 0); assert.ok(krits('kopf') > 5);
});
test('Ereignisse: Chancen steigen, Sicheres bleibt sicher, nie über der Grenze', () => {
  const ohne = R.startRun(R.freshMeta(), 1), mit = R.startRun(R.freshMeta(), 1, { glueck: true });
  for (const e of R.EVENTS) for (const w of e.wahl) { const c = R.chance(mit, w); assert.equal(R.chance(ohne, w), w.chance); assert.ok(w.chance === 1 ? c === 1 : c > w.chance && c <= B.glueck.hoechstens, `${e.id} ${w.chance} ${c}`); }
});
test('Das Glück bleibt beim Weiterspielen erhalten, der Wurf auch', () => {
  const r = R.startRun(R.freshMeta(), 21, { glueck: true }), a = R.entpacke(R.packe(r))!; assert.equal(a.glueck, true); assert.equal(R.fight(a, kampf).muenze, R.fight(r, kampf).muenze);
});
