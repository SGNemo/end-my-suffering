import { test } from 'node:test';
import assert from 'node:assert/strict';
import { B, CARDS, FINSTERNIS, HERD, STUFEN, STUFEN_IDS, type CardId } from '../src/core/data.ts';
import { BUILDS, BUILD_IDS } from '../src/core/builds.ts';
import * as R from '../src/core/run.ts';

const reich = (x: Partial<R.Meta> = {}): R.Meta => ({ ...R.freshMeta(), glut: 1e6, ...x });
const alles = (): R.Meta => { const m = reich(); for (const id of STUFEN_IDS) while (R.kaufeStufe(m, id)); for (const b of R.KAUF_BUILDS) assert.ok(R.kaufeBuild(m, b)); return m; };

test('Herdfeuer: Stufen kosten Glut, werden teurer und wirken sofort im nächsten Run', () => {
  const m = R.freshMeta(); assert.equal(R.kaufeStufe(m, 'leben'), false); assert.equal(R.metaHp(m), B.mainHp);
  m.glut = HERD.leben.kosten[0]!; assert.ok(R.kaufeStufe(m, 'leben')); assert.equal(m.glut, 0); assert.equal(R.startRun(m, 1).maxHp, B.mainHp + HERD.leben.wert[0]!);
  for (const id of STUFEN_IDS) { const h = HERD[id]; assert.equal(h.kosten.length, h.wert.length); assert.deepEqual([...h.kosten].sort((a, b) => a - b), h.kosten); }
  const v = alles(), r = R.startRun(v, 1); for (const id of STUFEN_IDS) assert.equal(R.stufenPreis(v, id), null); assert.equal(r.zaehne, R.herdWert(v, 'beutel')); assert.equal(r.blick, 3); assert.equal(R.rast(r), .75); assert.equal(R.herdGlanz(v), 1);
});
test('Herdfeuer: Erst wenn alles gekauft ist, nimmt es ewige Glut', () => {
  assert.equal(R.kaufeEwig(reich()), false); const m = alles(), hp = R.metaHp(m), k = R.ewigPreis(m)!; assert.ok(R.kaufeEwig(m)); assert.ok(R.metaHp(m) > hp); assert.ok(R.ewigPreis(m)! > k); assert.deepEqual(R.angebot(m), []);
});
test('Builds: vier gehören dir (dazu die Jagd der Rotkappe), die anderen fünf bringen ihre Karten erst nach dem Kauf', () => {
  const m = reich({ runs: 99, best: 27, wins: 9 }), vorher = R.openCards(m); assert.equal(BUILD_IDS.filter(b => !(b in R.GEKAUFT) && b !== 'jagd').length, 4); assert.ok(!('jagd' in R.GEKAUFT));
  for (const b of R.KAUF_BUILDS) for (const c of R.GEKAUFT[b]) { assert.ok(!vorher.includes(c)); assert.equal(R.heim(c), b); assert.ok(CARDS[c]); }
  assert.ok(R.kaufeBuild(m, 'brand')); assert.equal(R.kaufeBuild(m, 'brand'), false); for (const c of R.GEKAUFT.brand) assert.ok(R.openCards(m).includes(c)); assert.ok(!R.openCards(m).includes('auge'));
  const neu = R.openCards(R.freshMeta()); for (const b of BUILD_IDS) if (!(b in R.GEKAUFT)) assert.ok(BUILDS[b].karten.slice(0, 6).filter(c => neu.includes(c)).length >= 2, b); // damit geht es schon im ersten Run
});
test('Finsternis: erst nach dem ganzen Weg, eine Stufe nach der anderen, stärkere Gegner und mehr Glut', () => {
  assert.equal(R.finsterFrei(R.freshMeta()), 0); assert.equal(R.finsterFrei(reich({ voll: 1 })), 1); assert.equal(R.finsterFrei(reich({ voll: 1, finster: 2 })), 3); assert.equal(R.finsterFrei(reich({ voll: 9, finster: 5 })), FINSTERNIS.stufen.length);
  const m = reich({ voll: 1 }), a = R.startRun(m, 3), b = R.startRun(m, 3, { finster: 1 }), ort = a.map.find(n => n.kind === 'kampf')!, hp = (r: R.Run) => R.fight(r, ort).enemies.reduce((s, e) => s + e.maxHp, 0);
  assert.ok(Math.abs(hp(b) / hp(a) - FINSTERNIS.hp) < .05); assert.ok(R.rast(R.startRun(m, 3, { finster: 3 })) < R.rast(a));
  const w = (f: number) => { const r = R.startRun(m, 3, { finster: f }); r.zaehne = 0; return R.waren(r)[0]!.preis; }; assert.ok(w(4) > w(3));
  for (const r of [a, b]) { r.glut = 100; r.won = r.done = true; } R.finishRun(a, m); assert.equal(m.finster, 0); assert.equal(a.glut, 100); R.finishRun(b, m); assert.equal(m.finster, 1); assert.equal(b.glut, 125);
});
test('Finsternis: Der Lohn gilt ab dem nächsten Run', () => {
  const s = (finster: number) => R.startSchritte(reich({ voll: 1, finster })); assert.deepEqual(s(0), ['karte', 'gefaehrte']); assert.deepEqual(s(1), ['karte', 'karte', 'gefaehrte']); assert.deepEqual(s(4), ['karte', 'karte', 'episch', 'gefaehrte', 'gefaehrte']);
  const m = reich({ voll: 1, finster: 5, runs: 50, best: 27 }), r = R.startRun(m, 4); r.cards.push(R.startOffer(r)[0]!); assert.ok(!R.startOffer(r).includes(r.cards[0]!)); assert.ok(R.offerAb(r, 2).every((c: CardId) => STUFEN[CARDS[c].stufe].rang >= 1)); R.startLohn(r, m); assert.ok(r.cards.includes('zweites')); assert.deepEqual(r.besser, [r.cards[0]]);
});
test('Ein gespeicherter Run behält seine Finsternis', () => { const r = R.startRun(alles(), 7, { finster: 3 }), n = R.entpacke(R.packe(r))!; assert.equal(n.finster, 3); assert.equal(R.rast(n), R.rast(r)); });
