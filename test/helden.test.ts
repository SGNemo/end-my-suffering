import assert from 'node:assert/strict';
import test from 'node:test';
import { Combat } from '../src/core/combat.ts';
import type { Setup, Step } from '../src/core/combat.ts';
import { B, CARDS, CARD_IDS, START_CARDS, eigene } from '../src/core/data.ts';
import type { CardId, Spielweise } from '../src/core/data.ts';
import { BUILDS, BUILD_IDS, gehoert } from '../src/core/builds.ts';
import * as R from '../src/core/run.ts';

const ALLE: Spielweise[] = ['kerzen', 'glueck', 'tote', 'faden', 'pelz', 'takt'];
const spiel = (o: Partial<Setup>, bis = 120): { l: Step[][]; c: Combat } => {
  const c = new Combat({ hp: 99999, maxHp: 99999, cards: [], troops: [], enemies: ['riese', 'riese'], tier: 8, seed: 5, ...o }), l: Step[][] = [];
  while (c.t < bis && !c.over) { const i = c.next(); if (i) l.push(i.steps); }
  return { l, c };
};
const alle = (o: Partial<Setup>, bis?: number): Step[] => spiel(o, bis).l.flat();

test('Jeder Held hat fünf eigene Karten: zwei gewöhnliche, zwei seltene, eine epische', () => {
  for (const s of ALLE) assert.deepEqual(eigene(s).map(c => CARDS[c].stufe).sort(), ['common', 'common', 'epic', 'rare', 'rare'], s);
  for (const c of CARD_IDS) if (CARDS[c].eigen) assert.equal(BUILD_IDS.filter(b => gehoert(b, c)).length, 1, c);
});
test('Jeder Build hat genau einen Helden, dessen Karten dazu gehören', () => {
  for (const b of BUILD_IDS) assert.equal(new Set(BUILDS[b].eigen.map(c => CARDS[c].eigen)).size, 1, b);
});
test('Eigene Karten findet nur ihr Held, ab der ersten Wahl und etwa in jeder zweiten', () => {
  for (const s of [undefined, ...ALLE]) {
    let mit = 0, n = 0;
    for (let i = 0; i < 300; i++) {
      const r = R.startRun(R.freshMeta(), i * 31 + 7, { ...(s && { spiel: s }) }), erste = R.startOffer(r); assert.equal(erste.length, s ? 4 : 3); assert.equal(new Set(erste).size, erste.length);
      assert.equal(erste.filter(c => CARDS[c].eigen).length, s ? 1 : 0); assert.ok(erste.every(c => CARDS[c].eigen === s || START_CARDS.includes(c)));
      r.cards.push(erste.find(c => !CARDS[c].eigen)!); const o = R.offer(r); assert.equal(o.filter(c => !CARDS[c].eigen).length, 3); assert.ok(o.every(c => !CARDS[c].eigen || CARDS[c].eigen === s)); n++; if (o.some(c => CARDS[c].eigen)) mit++;
    }
    assert.ok(s ? Math.abs(mit / n - .5) < .1 : mit === 0, `${s}: ${mit / n}`);
  }
});
test('Kerzenprinz: fünf Hiebe zünden die Krone, dann brennen alle Gegner', () => {
  const l = alle({ spiel: 'kerzen' }, 300), k = l.filter(s => s.by === 'krone'); assert.ok(k.length > 1); assert.equal(k[0]!.hits.length, 2); assert.ok(k[0]!.hits.every(h => h.brand >= B.kerzen.hitze));
  assert.ok(l.every(s => s.main.kerzen! >= 0 && s.main.kerzen! <= B.kerzen.zahl)); assert.equal(alle({}, 300).filter(s => s.by === 'krone').length, 0);
});
test('Kerzenprinz: ein Treffer löscht eine Kerze, ein Schild schützt sie', () => {
  let geloescht = 0;
  for (const steps of spiel({ spiel: 'kerzen' }).l) { const a = steps[0]!; if (a.kind === 'angriff' && a.onMain?.dmg && a.main.kerzen === 0) geloescht++; }
  assert.ok(geloescht > 0);
  const c = new Combat({ hp: 999, maxHp: 999, cards: [], troops: [], enemies: ['ratte'], tier: 0, seed: 1, spiel: 'kerzen' }); c.kerzen = 3; c.shield = 40; c.enemies[0]!.hp = 1e6; c.nextMain = Infinity; c.next(); assert.equal(c.kerzen, 3); c.shield = 0; c.next(); assert.equal(c.kerzen, 2);
});
test('Totengräber: der erste Besiegte bleibt und schlägt bis zum Ende mit, mit der Karte die ersten drei', () => {
  const o = { spiel: 'tote' as const, enemies: ['ratte', 'ratte', 'ratte', 'ratte', 'riese'] as const, tier: 0, kraft: { hp: 1, dmg: 1 } };
  for (const [cards, n] of [[[], 1], [['keinerliegt'], 3]] as [CardId[], number][]) {
    const { l, c } = spiel({ ...o, enemies: [...o.enemies], cards }, 400), s = l.flat(); assert.equal(s.filter(x => x.steigt).length, n); assert.deepEqual(c.diener, Array(n).fill('ratte'));
    for (let i = 0; i < n; i++) assert.ok(s.filter(x => x.diener === i && !x.steigt && x.hits.length).length > 0, `Platz ${i}`);
  }
});
test('Totengräber: bei einem Boss genügt ein Fünftel seines Lebens', () => {
  const l = alle({ spiel: 'tote', enemies: ['frost'], boss: true, cards: ['klinge'], kraft: { hp: .3, dmg: 1 } }, 600), i = l.findIndex(s => s.steigt); assert.ok(i >= 0); assert.deepEqual(l[i]!.tote, [null]); assert.ok(l.slice(i).some(s => s.diener === 0 && !s.steigt));
});
test('Totengräber: jeder Gefallene schlägt einmal zu, der dritte öffnet das Massengrab', () => {
  const l = alle({ spiel: 'tote', enemies: ['ratte', 'ratte', 'ratte', 'ratte', 'riese'], tier: 0, cards: ['massengrab'] }, 400), t = l.filter(s => s.by === 'toter' && (s.diener === undefined || s.steigt));
  assert.equal(t.length, 4); assert.ok(t.every(s => s.tote![0] === 'ratte')); assert.equal(l.filter(s => s.by === 'massengrab').length, 1);
});
test('Schneider: zehn Stiche, dann trifft die Schere alle Angenähten, und sie bluten weiter', () => {
  const l = alle({ spiel: 'faden', cards: ['klinge'] }), s = l.filter(x => x.kind === 'schere'); assert.ok(s.length > 1); assert.ok(s[0]!.hits.length === 2 && s[0]!.hits.every(h => h.bleed > 0 || h.dead)); assert.ok(l.every(x => x.main.stiche! < B.faden.stiche + 5));
  assert.ok(alle({ spiel: 'faden', cards: ['klinge', 'meisterschere'] }).filter(x => x.kind === 'schere').length > s.length);
});
test('Rußgänger: Kopf öfter mit der gezinkten Münze, bei Zahl trifft Kehrseite härter', () => {
  const r = R.startRun(R.freshMeta(), 9, { spiel: 'glueck' }); r.cards.push('gezinkt'); let k = 0; for (let i = 0; i < 2000; i++) if (R.setup(r, { kind: 'kampf', enemies: ['ratte'] }).muenze === 'kopf') k++; assert.ok(Math.abs(k / 2000 - B.muenze.gezinkt) < .04);
  const hieb = (cards: CardId[]) => alle({ muenze: 'zahl', cards }, 5).find(s => s.by === 'main')!.hits[0]!.dmg; assert.ok(hieb(['kehrseite']) > hieb([]));
  const w = alle({ muenze: 'zahl', cards: ['doppeltnichts'] }).filter(s => s.by === 'main'); w.forEach((s, i) => assert.equal(!!s.wurf, (i + 1) % B.muenze.wurf === 0));
});
test('Mit allen Karten bleibt jede Kette endlich und die Regeln laufen durch', () => {
  for (const s of ALLE) for (const muenze of ['kopf', 'zahl'] as const) { const { l } = spiel({ spiel: s, muenze, cards: [...eigene(s), 'klinge', 'auge', 'funkenflug', 'nachhall', 'giftklinge', 'leitwolf', 'klingentanz'], troops: [{ id: 'wolf' }, { id: 'egel' }] }, 60); assert.ok(l.every(k => k.length <= B.maxReactions + 25), s); }
});
test('Die Spielweise bleibt beim Weiterspielen erhalten', () => { for (const s of ALLE) assert.equal(R.entpacke(R.packe(R.startRun(R.freshMeta(), 3, { spiel: s })))!.spiel, s); });
test('Rotkappe: Das achte Glied weckt den Wolf, er beißt bei jedem vierten zu und geht nach einer kürzeren Kette', () => {
  const cards: CardId[] = ['klinge', 'gewitter', 'giftklinge', 'doppel', 'eiter', 'wunde', 'himmel'], { l } = spiel({ spiel: 'pelz', cards }, 200); let an = 0, ab = 0, wolf = false;
  for (const k of l) {
    const eigen = k.filter(s => s.by !== 'gegner'), i = eigen.findIndex(s => s.pelz === 'an'), b = eigen.filter(s => s.kind === 'rachen');
    if (i >= 0) { assert.equal(wolf, false); assert.ok(i >= B.pelz.ab - 1); assert.equal(eigen[i]!.zuend, 'wolf'); an++; wolf = true; }
    if (!wolf) assert.equal(b.length, 0); else assert.ok(b.length <= eigen.length / B.pelz.takt + 1);
    if (k.some(s => s.pelz === 'ab')) { assert.ok(wolf); assert.ok(eigen.length < B.pelz.ab); ab++; wolf = false; }
    if (k.length) assert.equal(k.at(-1)!.main.wolf, wolf);
  }
  assert.ok(an > 1 && ab > 0);
});
test('Rotkappe: Als Wolf heilt sie sich nicht, der Korb heilt beim Absetzen, mit der Wolfsstunde bleibt sie Wolf', () => {
  const cards: CardId[] = ['klinge', 'gewitter', 'giftklinge', 'doppel', 'eiter', 'wunde', 'himmel', 'durst'], o = { spiel: 'pelz' as const, hp: 9000 };
  const a = alle({ ...o, cards: [...cards, 'korb'] }, 200), korb = a.filter(s => s.by === 'korb'); assert.ok(korb.length > 0 && korb.every(s => s.pelz === 'ab' && s.amount === B.pelz.korb)); assert.ok(a.filter(s => s.kind === 'heilung').every(s => !s.main.wolf));
  const w = alle({ ...o, cards: [...cards, 'wolfsstunde'] }, 200), i = w.findIndex(s => s.pelz === 'an'); assert.ok(i >= 0); assert.ok(w.slice(i).every(s => s.main.wolf && s.pelz !== 'ab'));
  const g = alle({ ...o, cards: [...cards, 'grossezaehne', 'reisszahn'] }, 200); assert.ok(g.some(s => s.by === 'grossezaehne' && s.kind === 'rachen')); assert.ok(g.filter(s => s.kind === 'rachen').some(s => s.hits.length === 2));
});
test('Trommler: Jeder vierte Hieb spielt das stärkste Glied der letzten Kette doppelt so stark noch einmal', () => {
  const { l } = spiel({ spiel: 'takt', cards: ['gewitter', 'klinge'], enemies: ['riese'] }, 300); let zahl = 0, trommeln = 0, letzte: Step[] = [];
  for (const k of l) {
    const hieb = k.find(s => s.by === 'main'), t = k.filter(s => s.kind === 'trommel'); if (!hieb) { assert.equal(t.length, 0); continue; }
    zahl++; assert.equal(hieb.main.takt, zahl % B.takt.ab); assert.equal(t.length, zahl % B.takt.ab === 0 ? 1 : 0);
    if (t[0]) {
      trommeln++; const stark = letzte.filter(s => s.hits.some(h => h.dmg)).sort((a, b) => b.amount - a.amount)[0]!; assert.equal(t[0].echo!.length, 1);
      assert.ok(t[0].amount >= stark.amount * B.takt.mal - 9, `${t[0].amount} aus ${stark.amount}`); assert.ok(letzte.some(s => s.kind === t[0]!.echo![0]!.kind && s.by === t[0]!.echo![0]!.by));
    }
    letzte = k.filter(s => s.by !== 'gegner' && s.kind !== 'trommel');
  }
  assert.ok(trommeln > 5); assert.equal(alle({ cards: ['gewitter'] }, 300).filter(s => s.kind === 'trommel').length, 0);
});
test('Trommler: seine Karten wirken beim Trommelschlag', () => {
  const o = { spiel: 'takt' as const, troops: [{ id: 'knecht' as const }] }, mit = (c: CardId, x: Partial<Setup> = {}) => spiel({ ...o, ...x, cards: ['gewitter', c] }, 240).l.filter(k => k.some(s => s.kind === 'trommel'));
  for (const k of mit('donnerfell')) assert.equal(k.filter(s => s.by === 'donnerfell' && s.kind === 'blitz').length, 1);
  for (const k of mit('gleichschritt')) assert.ok(k.some(s => s.actor === 'knecht' && s.mods.includes('gleichschritt')));
  const g = mit('generalmarsch').flatMap(k => k.filter(s => s.by === 'generalmarsch')); assert.ok(g.length > 1 && g.every(s => s.zuend === 'marsch' && s.echo!.length > 1));
  const dauer = (c: CardId[]) => { const r = spiel({ ...o, cards: c, kraft: { hp: 999, dmg: 0 } }).c; return r.t / r.swings; }; assert.ok(dauer(['trommelwirbel']) < dauer([]) * .85);
  const z = spiel({ ...o, cards: ['zugabe'], enemies: Array.from({ length: 5 }, () => 'ratte' as const), tier: 0 }, 240).l.flat(); assert.ok(alle({ ...o, cards: ['zugabe'], enemies: ['ritter', 'ritter', 'ritter'], tier: 2 }, 400).concat(z).filter(s => s.mods.includes('zugabe')).length > 0);
});
