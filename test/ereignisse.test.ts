import assert from 'node:assert/strict';
import test from 'node:test';
import { B, CARDS, LADEN, STUFEN } from '../src/core/data.ts';
import { Combat } from '../src/core/combat.ts';
import type { Setup } from '../src/core/combat.ts';
import { PLUS, RB, RELIKTE, RELIK_IDS } from '../src/core/relikte.ts';
import { CARD_IDS } from '../src/core/data.ts';
import * as R from '../src/core/run.ts';

const reif = (): R.Meta => ({ ...R.freshMeta(), runs: 50, wins: 5, best: 30, builds: [...R.KAUF_BUILDS] });
const start = (m = reif(), seed = 5): R.Run => { const r = R.startRun(m, seed); r.cards.push(R.startOffer(r)[0]!, 'haut'); return r; };

test('Jedes Ereignis lässt immer eine Antwort zu, auch ohne Zähne, Truppe und Karten', () => {
  assert.equal(R.EVENTS.length, 21); assert.equal(new Set(R.EVENTS.map(e => e.id)).size, 21);
  const leer = R.startRun(R.freshMeta(), 1), voll = start(); voll.troops = [{ id: 'egel' }, { id: 'knecht' }, { id: 'kroete' }]; voll.pakt = true;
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
  const c = R.fight(r, p); c.over = 'sieg'; assert.equal(R.settle(r, p, c, reif()).relikt, true); assert.equal(r.zaehne, 2 * R.lohn({ kind: 'kampf', col: 0 })); assert.ok(!r.pakt);
});
test('Der Shop hat mehr Auswahl und behält alles, was man nicht kauft', () => {
  const r = start(), w = R.waren(r); assert.equal(w.filter(x => x.t === 'card').length, LADEN.karten); for (const t of ['heal', 'troop', 'tausch', 'besser']) assert.ok(w.some(x => x.t === t), t);
  r.zaehne = 100; const m = reif(), t = w.find(x => x.t === 'tausch')!; const hp = r.hp; assert.ok(R.kaufen(r, t, m)); assert.equal(r.zaehne, 100 - LADEN.tausch); assert.equal(r.hp, hp);
});

const kampf = (o: Partial<Setup>) => new Combat({ hp: 500, maxHp: 500, cards: [], troops: [], enemies: ['ratte', 'ratte', 'ratte'], tier: 1, seed: 3, ...o });
test('Jede Karte lässt sich genau einmal verbessern, und kein Kampf hängt sich dabei auf', () => {
  for (const c of CARD_IDS) { assert.ok(PLUS[c]?.text, c); assert.ok(PLUS[c].mal >= 1, c); }
  const r = start(); R.verbessere(r, 'haut'); R.verbessere(r, 'haut'); assert.deepEqual(r.besser, ['haut']); assert.ok(!R.verbesserbar(r).includes('haut')); R.gibKarte(r, 'haut'); assert.deepEqual(r.besser, []);
  for (let seed = 0; seed < 12; seed++) for (const relikte of [[...RELIK_IDS], RELIK_IDS.filter((_, i) => (i + seed) % 3 === 0)]) {
    const c = kampf({ cards: [...CARD_IDS], besser: [...CARD_IDS], relikte, seed, troops: [{ id: 'wolf' }, { id: 'knecht' }, { id: 'priesterin' }], enemies: ['riese', 'riese', 'ratte', 'ratte'], tier: 24, hp: 9999, maxHp: 9999 }); let n = 0, still = 0;
    while (!c.over && n++ < 4000) { const i = c.next()!; still = i.dt === 0 ? still + 1 : 0; assert.ok(still < 25, `Uhr steht, Startwert ${seed}`); assert.ok(i.steps.length <= 40); assert.ok(c.enemies.every(e => Number.isFinite(e.hp))); }
    assert.equal(c.over, 'sieg');
  }
});
test('Relikte ändern Regeln: Kerzenstummel, Sargnagel, Strohpuppe, Maske, Kinderschuh', () => {
  const zweite = (relikte?: typeof RELIK_IDS) => { const c = kampf({ axt: 215, ...(relikte && { relikte }) }); c.click(); return c.enemies.filter(e => e.hp <= 0).length; };
  assert.ok(zweite(['stummel']) > zweite()); assert.equal(kampf({ relikte: ['nagel'] }).click()!.steps[0]!.krit, true);
  const p = kampf({ relikte: ['puppe'], hp: 100, maxHp: 100, kraft: { hp: 50, dmg: 50 } }); let i = p.next(); while (i && i.cause !== 'gegner') i = p.next(); assert.equal(p.hp, 100); while (!p.over) p.next(); assert.equal(p.over, 'niederlage');
  const m = kampf({ relikte: ['maske'], cards: ['haut'] }); for (let k = 0; k < 20; k++) m.next(); assert.equal(m.shield, 0);
  assert.ok(kampf({ relikte: ['schuh'] }).mainEvery() < kampf({}).mainEvery());
});
test('Reliktwahl: nichts doppelt, höchstens ein Haken, nur Passendes, und Speichern behält alles', () => {
  for (let s = 1; s < 60; s++) { const r = start(reif(), s); R.nimmRelikt(r, 'uhr'); const l = R.reliktOffer(r); assert.equal(l.length, 3); assert.ok(!l.includes('uhr')); assert.ok(l.filter(x => RELIKTE[x].haken).length <= 1); assert.ok(!l.includes('zunder') || r.cards.includes('brandaxt') || r.cards.includes('fackel')); }
  const r = start(), max = r.maxHp; R.nimmRelikt(r, 'herz'); assert.equal(r.maxHp, Math.round(max * 2 / 3)); R.verbessere(r, 'haut'); const z = R.entpacke(R.packe(r))!; assert.deepEqual(z.relikte, ['herz']); assert.deepEqual(z.besser, ['haut']);
});

test('Jedes Ereignis belohnt anders: keine zwei haben dieselben Antworten', () => {
  const art = R.EVENTS.map(e => e.wahl.map(w => w.win.map(x => x.t === 'kampf' ? `kampf+${x.beute.map(b => b.t)}` : x.t).join('+')).sort().join(' | ')); assert.equal(new Set(art).size, art.length, art.join('\n'));
  // Was nur ein einziges Ereignis kann.
  const wo = (t: string) => R.EVENTS.filter(e => [e, ...Object.values(e.runden ?? {})].flatMap(x => x.wahl).some(w => [...w.win, ...w.lose].some(x => x.t === t))).map(e => e.id);
  for (const [t, id] of [['wunsch', 'brunnen'], ['zaehneMal', 'fuchs'], ['blick', 'galgen'], ['zurueck', 'uhrmacher'], ['truppeWeg', 'wiege'], ['pakt', 'kerze'], ['zins', 'esel'], ['pech', 'holle'], ['teuer', 'baer'], ['verspinnen', 'spinnerinnen'], ['begleiter', 'kegel'], ['schlaeft', 'sarg']] as const) assert.deepEqual(wo(t), [id], t);
});
test('Rätselfelder: höchstens ein Hinterhalt je Karte, aber oft genug einer', () => {
  let n = 0; for (let s = 0; s < 200; s++) { const h = start(reif(), s).map.filter(x => x.kind === 'ereignis' && !x.event); assert.ok(h.length <= 1); for (const x of h) assert.ok(x.raetsel && x.enemies.length); n += h.length; } assert.ok(n > 100 && n < 180, `${n}`);
});
test('Neue Wirkungen: Wunsch, fünf Karten, Uhr zurück, doppelte Zähne, Kampf im Ereignis', () => {
  const r = start(); for (const f of R.wuensche(r)) { const l = R.wunschOffer(r, f); assert.equal(l.length, 3); assert.ok(l.every(c => CARDS[c].farbe === f && !r.cards.includes(c))); }
  R.applyEffect(r, { t: 'blick', n: 2 }); assert.deepEqual([5, 5, 3], [R.offer(r).length, R.offer(r).length, R.offer(r).length]);
  r.zaehne = 11; R.applyEffect(r, { t: 'zaehneMal', k: 2 }); assert.equal(r.zaehne, 22);
  r.hp = 5; r.cards.push('klinge'); R.applyEffect(r, { t: 'zurueck' }); assert.equal(r.hp, r.maxHp); assert.ok(!r.cards.includes('klinge'));
  for (const n of r.map.filter(x => x.kind === 'ereignis')) { const p = R.ereignisKampf(r, n); assert.equal(p.kind, 'kampf'); assert.ok(p.enemies.length); }
  assert.ok(!R.gibtNochKarte([{ t: 'kampf', beute: [] }]) && R.gibtNochKarte([{ t: 'heal', pct: .1 }]));
});
test('Runden: jede führt weiter und endet, jede Antwort ist vollständig, die Kegelbahn lohnt sich nie blind', () => {
  let n = 0; for (const e of R.EVENTS) for (const [id, x] of Object.entries(e.runden ?? {})) {
    n++; assert.ok(x.text && x.stand > 0 && x.wahl.length >= 2, id); assert.ok(x.wahl.some(w => w.chance === 1 && !w.preis), `${id}: eine geht immer`);
    for (const w of x.wahl) { assert.ok(w.winText); assert.equal(w.chance < 1, w.lose.length > 0); assert.equal(w.chance < 1, !!w.loseText); }
    const woher = [e, ...Object.values(e.runden!)].flatMap(y => y.wahl).flatMap(w => [...w.win, ...w.lose]); assert.ok(woher.some(f => f.t === 'runde' && f.id === id), `${id} ist erreichbar`);
  }
  assert.equal(n, 4); for (const e of R.EVENTS) for (const w of [e, ...Object.values(e.runden ?? {})].flatMap(y => y.wahl)) for (const f of [...w.win, ...w.lose]) if (f.t === 'runde') assert.ok(e.runden?.[f.id], f.id);
});
test('Was nachwirkt: Zins, Pech, teurer Shop, schlafende Karte und Kegelbruder für genau einen Kampf', () => {
  const r = start(), p = r.map.find(n => n.kind === 'kampf')!, boss = r.map.find(n => n.kind === 'boss')!, grund = R.lohn({ kind: 'kampf', col: 0 }), preis = R.waren(r)[0]!.preis;
  R.applyEffect(r, { t: 'zins', n: 3 }); assert.equal(R.verdienst(r, { kind: 'kampf', col: 0 }, r.akt), grund + 3); const teuer = start(); R.applyEffect(teuer, { t: 'teuer' }); assert.ok(R.waren(teuer)[0]!.preis > preis); R.applyEffect(r, { t: 'teuer' }); assert.ok(R.fehlt(r, { text: '', chance: 1, win: [{ t: 'teuer' }], lose: [], winText: '', loseText: '' }));
  r.cards = ['klinge', 'haut', 'durst']; R.applyEffect(r, { t: 'schlaeft' }); R.applyEffect(r, { t: 'begleiter' }); R.applyEffect(r, { t: 'pech' }); assert.equal(R.setup(r, p).cards.length, 2); assert.equal(R.setup(r, p).begleiter, true); assert.deepEqual(R.entpacke(R.packe(r))!.schlaeft, r.schlaeft);
  r.hp = 20; const c = R.fight(r, p); c.over = 'sieg'; c.hp = 20; const heil = R.settle(r, p, c, reif()).geheilt; assert.ok(heil > 0 && heil < r.maxHp * .1); assert.equal(R.setup(r, p).cards.length, 3); assert.ok(!R.setup(r, p).begleiter && r.pech);
  const b = R.fight(r, boss); b.over = 'sieg'; R.settle(r, boss, b, reif()); assert.ok(!r.pech && r.zins === 3 && r.teuer);
  assert.ok(R.spinnOffer(r, 'klinge', 'haut').every(x => STUFEN[CARDS[x].stufe].rang > Math.max(STUFEN[CARDS.klinge.stufe].rang, STUFEN[CARDS.haut.stufe].rang)));
  const k = kampf({ begleiter: true, hp: 9999, maxHp: 9999, enemies: ['riese', 'riese'], tier: 20 }); let wurf = 0, hieb = 0; for (let i = 0; i < 60; i++) for (const s of k.next()?.steps ?? []) { if (s.by === 'kegel') { wurf++; assert.equal(s.hits.length, 2); } else if (s.by === 'main') hieb++; } assert.ok(wurf > 2 && wurf <= Math.ceil(hieb / B.kegel.takt), `${wurf} von ${hieb}`);
});
