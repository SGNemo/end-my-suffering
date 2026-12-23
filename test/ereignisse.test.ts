import assert from 'node:assert/strict';
import test from 'node:test';
import { B, CARDS, LADEN, STUFEN } from '../src/core/data.ts';
import * as R from '../src/core/run.ts';

const reif = (): R.Meta => ({ ...R.freshMeta(), runs: 50, wins: 5, best: 30 });
const start = (m = reif(), seed = 5): R.Run => { const r = R.startRun(m, seed); r.cards.push(R.startOffer(r)[0]!, 'haut'); return r; };

test('Jedes Ereignis lässt immer eine Antwort zu, auch ohne Zähne, Truppe und Karten', () => {
  assert.equal(R.EVENTS.length, 15); assert.equal(new Set(R.EVENTS.map(e => e.id)).size, 15);
  const leer = R.startRun(R.freshMeta(), 1), voll = start(); voll.troops = [{ id: 'egel', hp: 1 }, { id: 'knecht', hp: 1 }, { id: 'kroete', hp: 1 }]; voll.pakt = true;
  for (const e of R.EVENTS) {
    assert.ok(e.wahl.length >= 3 && e.wahl.length <= 4, e.id);
    for (const r of [leer, voll]) assert.ok(e.wahl.some(w => !R.fehlt(r, w)), e.id);
    for (const w of e.wahl) { assert.ok(w.winText); assert.equal(w.chance < 1, w.lose.length > 0, `${e.id}: ${w.text}`); assert.equal(w.chance < 1, !!w.loseText, e.id); }
  }
});
test('Tausch gibt seltenere Karten, auch wenn noch wenig freigeschaltet ist', () => {
  for (let s = 1; s < 40; s++) {
    const r = start(reif(), s); for (const c of R.tauschOffer(r, 'haut')) assert.ok(STUFEN[CARDS[c].stufe].rang >= 1, c);
    const neu = start(R.freshMeta(), s), l = R.offerAb(neu, 2); assert.equal(l.length, 3); assert.equal(new Set(l).size, 3); assert.ok(l.every(c => !neu.cards.includes(c) && neu.open.has(c)));
  }
  const r = start(); R.gibKarte(r, 'haut'); assert.ok(!r.cards.includes('haut'));
});
test('Pakt: nächster Kampf schwerer, doppelt Zähne, Bosse zählen nicht', () => {
  const r = start(), p = r.map.find(n => n.kind === 'kampf')!, boss = r.map.find(n => n.kind === 'boss')!, vorher = R.setup(r, p).kraft!; R.applyEffect(r, { t: 'pakt' });
  assert.ok(Math.abs(R.setup(r, p).kraft!.hp / vorher.hp - B.pakt.hp) < 1e-9); assert.equal(R.setup(r, boss).kraft!.hp, vorher.hp);
  const c = R.fight(r, p); c.over = 'sieg'; assert.equal(R.settle(r, p, c, reif()).pakt, true); assert.equal(r.zaehne, 2 * R.lohn({ kind: 'kampf', col: 0 })); assert.ok(!r.pakt);
});
test('Der Shop hat mehr Auswahl und behält alles, was man nicht kauft', () => {
  const r = start(), w = R.waren(r); assert.equal(w.filter(x => x.t === 'card').length, LADEN.karten); for (const t of ['heal', 'troop', 'tausch']) assert.ok(w.some(x => x.t === t), t);
  r.zaehne = 100; const m = reif(), t = w.find(x => x.t === 'tausch')!; const hp = r.hp; assert.ok(R.kaufen(r, t, m)); assert.equal(r.zaehne, 100 - LADEN.tausch); assert.equal(r.hp, hp);
});
