import assert from 'node:assert/strict';
import { test } from 'node:test';
import { B } from '../src/core/data.ts';
import type { CardId, EnemyId, TroopId } from '../src/core/data.ts';
import { Combat } from '../src/core/combat.ts';
import type { Setup, Step } from '../src/core/combat.ts';
import { CHEFS, chefText } from '../src/core/chef/index.ts';
import { auslosen, buildMap } from '../src/core/map.ts';
import * as R from '../src/core/run.ts';
import { playRun } from '../sim/player.ts';

const STARK: CardId[] = ['klinge', 'himmel', 'wunde', 'groll', 'funke', 'gewitter', 'schwung', 'haut', 'durst', 'adern', 'ansteckung', 'doppel', 'flink'];
const DREI: { id: TroopId; hp: number }[] = [{ id: 'priesterin', hp: 30 }, { id: 'wolf', hp: 38 }, { id: 'knecht', hp: 40 }];
const make = (id: EnemyId, o: Partial<Setup> = {}) => { const c = new Combat({ hp: 99999, maxHp: 99999, cards: STARK, troops: DREI, enemies: [id], tier: 26, seed: 3, boss: true, zaehne: 30, ...o }); return c; };
const zaeh = (c: Combat) => { const b = c.enemies[0]!; b.hp = b.maxHp = 1e6; return c; };
const lauf = (c: Combat, n: number, f: (s: Step[]) => void) => { for (let k = 0; k < n && !c.over; k++) f(c.next()!.steps); };
const arten = (c: Combat, n = 400) => { const m = new Map<string, Step[]>(); lauf(c, n, S => { for (const s of S) if (s.kind === 'chef') m.set(s.was!, [...m.get(s.was!) ?? [], s]); }); return m; };

test('Jeder eigene Schritt hat Takt und Text, mit und ohne Truppen', () => {
  for (const id of Object.keys(CHEFS) as EnemyId[]) for (const troops of [DREI, []]) { const m = arten(zaeh(make(id, { troops, cards: [...STARK, 'schnitt'] }))); assert.ok(m.size >= 2, `${id}: ${[...m.keys()]}`); for (const [w, S] of m) { assert.ok(CHEFS[id]!.takt![w], w); for (const s of S) assert.ok(chefText(s).length > 3 && !/undefined|NaN/.test(chefText(s)), chefText(s)); } }
});
test('Schritte heißen bei jedem Boss anders', () => { const n = Object.values(CHEFS).flatMap(c => Object.keys(c!.takt!)); assert.equal(new Set(n).size, n.length); });
test('Wolf: Die Naht reißt Stich für Stich, geht auf und wird wieder geleckt', () => {
  const c = zaeh(make('altwolf')); let alt: number = B.wolfchef.stiche, offen = 0, zu = 0; lauf(c, 400, S => { for (const s of S) { if (s.was === 'naht') { assert.ok(s.wert! < alt && s.wert! >= alt - B.wolfchef.jeKette); alt = s.wert!; } if (s.was === 'offen') { assert.equal(alt, 0); offen++; } if (s.was === 'leckt') { alt = B.wolfchef.stiche; zu++; } } }); assert.ok(offen > 1 && zu > 0);
});
test('Irrlicht: Köder gehen an, breite Ketten zeigen das echte, Truppen fallen auf Köder herein', () => {
  const c = zaeh(make('dasirrlicht')), b = c.enemies[0]!; let echt = 0, auf = 0; lauf(c, 500, S => { for (const s of S) { if (s.was === 'echt') { echt++; } if (s.was === 'lichter') auf++; } assert.ok(c.alive().filter(e => e.id === 'koeder').length <= B.irrchef.koeder); assert.equal(new Set(c.alive().map(e => e.slot)).size, c.alive().length); }); assert.ok(echt > 1 && auf > 1);
  const d = make('dasirrlicht', { cards: ['schleif'], troops: [{ id: 'knecht', hp: 999 }] }); d.enemies[0]!.hp = 1e6; let koeder = 0; lauf(d, 12, S => { for (const s of S) if (s.by === 'knecht') koeder += s.hits.some(h => h.uid !== b.uid) ? 1 : 0; }); assert.ok(koeder > 0);
});
test('Hexe: Mästen macht stärker, aufgebrochen kommt die Truppe stark zurück, sonst ist sie weg', () => {
  const c = zaeh(make('hexe', { kraft: { hp: 3, dmg: 1 } })); let frei = 0; lauf(c, 500, S => { for (const s of S) if (s.was === 'ofenfrei' && s.wen) { const x = c.troops.find(t => t.id === s.wen)!; frei++; assert.ok(!x.gelockt && x.stark! > 0 && x.hp > 0); } assert.ok(c.troops.filter(t => t.gelockt).length <= 1); }); assert.ok(frei > 0);
  const d = zaeh(make('hexe', { cards: ['schleif'], tier: 26, kraft: { hp: 500, dmg: 1 } })); const m = arten(d, 300); assert.ok(m.get('frisst')!.some(s => s.wen && d.troops.find(t => t.id === s.wen)!.hp <= 0)); assert.ok(!d.alive().some(e => e.id === 'ofen') || d.alive().filter(e => e.id === 'ofen').length === 1);
});
test('Rumpelstilzchen: Zähne gehen nie verloren, Krits reißen den Faden, Gold heilt', () => {
  const c = make('rumpel', { cards: ['schleif', 'auge'] }), b = c.enemies[0]!; b.maxHp = 1e6; b.hp = 5e5; let beute = 0; const w = new Set<string>(); lauf(c, 500, S => { for (const s of S) { if (s.was) w.add(s.was); if (s.was === 'klau') beute = s.wert!; if (s.was === 'fadenriss') { assert.ok(S.some(x => x.krit)); beute = 0; } if (s.was === 'gold') { assert.ok(s.amount > 0); assert.equal(s.hits[0]!.hp, b.hp); } } assert.ok(c.zaehne >= 0 && c.zaehne + beute <= 30); }); assert.deepEqual([...w].sort(), ['fadenriss', 'gold', 'klau']);
  const r = R.startRun(R.freshMeta(), 4, { route: ['gloeckner', 'koenigin', 'rumpel', 'tod'] }); r.zaehne = 20; r.akt = 2; r.stage = 26; const k = R.fight(r, { kind: 'boss', enemies: ['rumpel'] }); k.zaehne = 3; k.over = 'sieg'; R.settle(r, { kind: 'boss', enemies: ['rumpel'] }, k, R.freshMeta()); assert.ok(r.zaehne > 20);
});
test('Tod: immer sechs Lichter, die letzte Kerze bleibt, je Viertel geht eins wieder an', () => {
  for (const troops of [DREI, DREI.slice(0, 1), []]) {
    const c = zaeh(make('tod', { troops, cards: ['schleif'], kraft: { hp: 1, dmg: .1 } })); let zahl = 6; const m = new Map<string, number>(); lauf(c, 160, S => { for (const s of S) if (s.kind === 'chef') { m.set(s.was!, (m.get(s.was!) ?? 0) + 1); if (s.was === 'sechs') assert.equal(s.wert, 6); if (s.was === 'loescht') assert.ok(s.wert! < zahl); zahl = s.wert!; assert.ok(zahl >= 1); assert.equal(s.main.max, c.maxHp); } assert.ok(c.hp <= c.maxHp); }); assert.ok(m.get('finster')! > 0); assert.equal(zahl, 1); assert.ok(c.maxHp >= 99999 * .49);
    c.enemies[0]!.hp = 7e5; let an = 0; lauf(c, 60, S => { an += S.filter(s => s.was === 'licht').length; }); assert.equal(an, 1);
  }
});
test('Auslosen: je Etappe ein Boss, der Tod am Ende, der lange Weg nimmt alle', () => {
  const da = new Set<string>(); for (let s = 0; s < 200; s++) { const w = auslosen(s, false, true); assert.equal(w.length, 4); assert.equal(w[3], 'tod'); w.forEach((c, i) => { da.add(c); assert.equal(R.etappe(c).stufe, i); }); } assert.equal(da.size, 8);
  const l = auslosen(5, true, true); assert.equal(new Set(l).size, 8); assert.equal(l.at(-1), 'tod');
  for (let s = 0; s < 200; s++) { const m = buildMap(s, ['egel', 'knecht'], [], ['a', 'b'], 'tod', 3); assert.equal(Math.max(...m.map(n => n.col)), 4); assert.ok(m.some(n => n.kind === 'shop')); assert.equal(m.filter(n => n.kind === 'boss').length, 1); for (const n of m) if (n.kind === 'kampf') assert.ok(n.enemies.length); }
});
test('Kurzer und langer Weg laufen durch, nur ein Sieg über den Tod macht den langen frei', () => {
  for (const lang of [false, true]) for (let k = 0; k < 6; k++) { const m = R.freshMeta(); m.hearth = 4; const route = auslosen(k, lang, true), l = playRun(m, k * 7919 + 1, { clicks: .8, start: { lang, route } }); assert.equal(R.langFrei(m), l.won); if (l.won) assert.equal(l.bosse, route.length); }
});
test('Ein gespeicherter Run geht genauso weiter', () => {
  const r = R.startRun(R.freshMeta(), 77); r.cards.push(R.startOffer(r)[0]!); R.enter(r, R.paths(r)[0]!); const a = R.entpacke(R.packe(r))!; assert.deepEqual(R.paths(a), R.paths(r)); assert.deepEqual(R.offer(a), R.offer(r)); assert.equal(a.rng.next(), r.rng.next()); assert.equal(R.packe(a), R.packe(r));
  assert.equal(R.entpacke('kaputt'), null); { const { fassung: _, ...alt } = JSON.parse(R.packe(r)); assert.equal(R.entpacke(JSON.stringify(alt)), null); } assert.equal(R.entpacke(undefined), null);
});
