import test from 'node:test';
import assert from 'node:assert/strict';
import { Combat } from '../src/core/combat.ts';
import type { Impulse, Setup } from '../src/core/combat.ts';
import { B, TROOPS, TROOP_IDS } from '../src/core/data.ts';
import type { TroopId } from '../src/core/data.ts';
import { G, GEFAEHRTEN } from '../src/core/gefaehrten.ts';
import * as R from '../src/core/run.ts';

const kampf = (ids: TroopId[], o: Partial<Setup> = {}) => new Combat({ hp: 99999, maxHp: 99999, cards: ['klinge', 'gewitter', 'haut'], troops: ids.map(id => ({ id })), enemies: ['riese', 'riese', 'riese'], tier: 5, seed: 3, kraft: { hp: 200, dmg: .1 }, ...o });
const lauf = (c: Combat, t: number, f: (i: Impulse) => void) => { while (c.t < t && !c.over) { const i = c.next(); if (!i) break; f(i); } };

test('Kein Gefährte handelt nach der Uhr, jeder hat seinen großen Moment am Ende einer eigenen Kette', () => {
  for (const id of TROOP_IDS) {
    const c = kampf([id, id === 'wolf' ? 'knecht' : 'wolf']); let gross = 0;
    lauf(c, 240, i => {
      if (!i.steps.length) return; assert.ok(i.steps[0]!.by === 'gegner' || !(i.steps[0]!.by in TROOPS));
      const g = i.steps.filter(s => s.kind === 'gross'); assert.ok(g.length <= 1); if (!g[0]) return;
      assert.notEqual(i.steps[0]!.by, 'gegner'); assert.equal(g[0].ladung![g[0].by as TroopId], 0); if (g[0].by === id) gross++;
      for (const s of i.steps) for (const v of Object.values(s.ladung ?? {})) assert.ok(v >= 0 && v <= 1);
    });
    assert.ok(gross >= 2, id);
  }
});
test('Großes Maul: drei Angriffe tun nicht weh und kommen sofort zurück', () => {
  const c = kampf(['kroete']); c.troops[0]!.ladung = 99; let an = false, weg = 0;
  lauf(c, 60, i => { if (an && weg < 3 && i.steps[0]!.onMain) { weg++; assert.equal(i.steps[0]!.onMain!.dmg, 0); assert.ok(i.steps.some(s => s.by === 'kroete' && s.kind === 'strahl' && s.hits[0]!.dmg > 0)); } if (i.steps.some(s => s.kind === 'gross')) an = true; });
  assert.equal(weg, 3);
});
test('Kopf ab: tötet normale Gegner, Bosse nur hart getroffen', () => {
  for (const boss of [false, true]) {
    const c = kampf(['knecht'], { cards: [], enemies: [boss ? 'altwolf' : 'riese'], boss }); c.troops[0]!.ladung = 99; let s; while (!s) s = c.next()!.steps.find(x => x.kind === 'gross'); assert.equal(s.hits[0]!.dead, !boss);
  }
});
test('Niemand fällt: Angriffe werden abgefangen, alle stehen bis zum Ende', () => {
  const c = kampf(['egel', 'priesterin', 'wolf'], { cards: [], kraft: { hp: 5000, dmg: 50 } }); let ab = 0;
  lauf(c, 300, i => { for (const s of i.steps) if (s.troop) { ab++; assert.ok(!s.onMain); } }); assert.ok(ab > 10); assert.ok(c.troops.every(t => !t.gelockt));
});
test('Volle Truppe: tauschen übernimmt Platz und Ausbau, oder einer wird besser', () => {
  const r = R.startRun(R.freshMeta(), 7); r.troops = []; for (const id of ['egel', 'knecht', 'wolf'] as const) { assert.ok(!R.voll(r)); R.addTroop(r, id); } assert.ok(R.voll(r));
  R.addTroop(r, 'kroete'); assert.equal(r.troops.length, 3); assert.equal(R.ausbaubar(r).length, 6); R.ausbauen(r, 'knecht', 'aktiv');
  R.swapTroop(r, 'knecht', 'kroete'); assert.deepEqual(r.troops.map(t => t.id), ['egel', 'kroete', 'wolf']); assert.ok(r.troops[1]!.aktiv); assert.equal(R.ausbaubar(r).length, 5);
  R.swapTroop(r, 'egel', 'wolf'); assert.deepEqual(r.troops.map(t => t.id), ['egel', 'kroete', 'wolf']);
});
test('Jeder Gefährte hat eine eigene Regel und einen eigenen großen Moment', () => {
  assert.equal(new Set(TROOP_IDS.map(id => GEFAEHRTEN[id].regel)).size, TROOP_IDS.length); assert.equal(new Set(TROOP_IDS.map(id => GEFAEHRTEN[id].aktiv.name)).size, TROOP_IDS.length);
});
test('Krähenhexe: Gift trifft manchmal kritisch, der Schwarm verdoppelt es auf allen', () => {
  const c = kampf(['kraehe']); let krit = 0, ticks = 0, schwarm = 0; const vorher = new Map<number, number>();
  lauf(c, 200, i => { for (const s of i.steps) { for (const h of s.hits) if (h.krit) krit++; if (s.kind === 'gross') { schwarm++; assert.equal(s.hits.length, c.enemies.filter(e => e.hp > 0).length); for (const h of s.hits) assert.ok(h.gift >= Math.min(B.giftCap, Math.max(G.schwarm, 2 * (vorher.get(h.uid) ?? 0)))); } for (const h of s.hits) vorher.set(h.uid, h.gift); } if (i.steps.some(s => s.kind === 'gift')) ticks++; });
  assert.ok(krit > 0 && ticks > krit / 9 && schwarm > 0);
});
test('Knochenritter: wer ihn trifft, fängt Feuer, ausgebaut stärker', () => {
  const heiss = [false, true].map(passiv => {
    const c = new Combat({ hp: 99999, maxHp: 99999, cards: ['klinge'], troops: [{ id: 'knochen', passiv }], enemies: ['riese', 'riese', 'riese'], tier: 5, seed: 3, kraft: { hp: 200, dmg: 9 } }); let n = 0, erst = 0;
    lauf(c, 200, i => { for (const s of i.steps) if (s.troop?.id === 'knochen') { n++; const f = i.steps.find(x => x.by === 'knochen' && x.kind === 'feuer'); assert.ok(f && s.passiv?.includes('knochen')); erst ||= f.hits[0]!.brand; } });
    assert.ok(n > 3); return erst;
  });
  assert.ok(heiss[1]! > heiss[0]!);
});
test('Dornenhecke: jeder Gegner lässt einen Angriff aus', () => {
  const c = kampf(['ranke']); c.troops[0]!.ladung = 99; let vorher: number[] = [], nachher: number[] | null = null;
  while (!nachher) { vorher = c.enemies.map(e => e.next); const i = c.next()!; if (i.steps.some(s => s.kind === 'gross')) nachher = c.enemies.map(e => e.next); }
  nachher.forEach((n, i) => assert.ok(n > vorher[i]! + 1));
});
test('Neue Gefährten kommen durch Taten dazu, und jede steht dabei', () => {
  const da = (x: Partial<R.Meta>) => R.offeneGefaehrten({ ...R.freshMeta(), ...x }), neu = da({}); assert.equal(neu.length, 4);
  assert.ok(!da({ kills: 59 }).includes('kraehe') && da({ kills: 60 }).includes('kraehe')); assert.ok(da({ best: 8 }).includes('ranke')); assert.ok(da({ chefs: ['hexe', 'tod', 'altwolf'] }).includes('knochen')); assert.ok(da({ unlocked: ['wolf'] }).includes('wolf'));
  for (const t of TROOP_IDS) if (!neu.includes(t)) assert.equal(TROOPS[t].unlock, R.TATEN[t]!.text, t);
});
const bis = (c: Combat, f: (i: Impulse) => boolean): Impulse => { for (;;) { const i = c.next()!; if (f(i)) return i; } };
test('Schwanenbruder: was der Schild abfängt, fliegt zurück', () => {
  const c = kampf(['schwan']); c.shield = 45; const i = bis(c, x => (x.steps[0]!.onMain?.blocked ?? 0) > 0), s = i.steps.find(x => x.by === 'schwan' && x.kind === 'strahl')!; assert.equal(s.hits[0]!.uid, i.steps[0]!.by === 'gegner' ? i.steps[0]!.actor : -1); assert.ok(s.hits[0]!.dmg > 0);
});
test('Rehbrüderchen: nimmt nie Schaden, die Quelle halbiert den Abstand von drei Schlägen', () => {
  const c = kampf(['reh'], { cards: [] }), t: number[] = []; let an = -1, weich = 0;
  lauf(c, 200, i => { if (i.steps[0]!.troop?.id === 'reh') { weich++; assert.equal(i.steps[0]!.troop.dmg, 0); assert.ok(!i.steps[0]!.onMain); } if (i.cause === 'main') t.push(i.t); if (an < 0 && i.steps.some(s => s.kind === 'gross')) an = t.length; });
  assert.ok(weich > 5); const d = t.slice(1).map((x, i) => x - t[i]!); assert.ok(d.slice(an - 1, an - 1 + G.quelle).every(x => Math.abs(x - B.mainEvery / 2) < .01)); assert.ok(Math.abs(d[an - 1 + G.quelle]! - B.mainEvery) < .01);
});
test('Falada: der Vorderste steckt mehr ein, die Wahrheit gilt vier Schläge', () => {
  const erste = (ids: TroopId[]) => kampf(ids, { cards: [] }).next()!.steps[0]!.hits.map(h => h.dmg), a = erste([]), b = erste(['falada']); assert.ok(b[0]! > a[0]!); assert.equal(b[1], a[1]);
  const c = kampf(['falada'], { cards: [] }), z: boolean[] = []; c.troops[0]!.ladung = 99; lauf(c, 40, i => { if (i.cause === 'main') z.push(!!i.steps[0]!.passiv?.includes('falada')); }); assert.deepEqual(z.slice(0, 7), [false, true, true, true, true, false, false]);
});
test('Zinnsoldat: kein Angriff kostet mehr als seine Grenze, sein Schuss ist kritisch', () => {
  for (const passiv of [false, true]) { const c = new Combat({ hp: 9999, maxHp: 9999, cards: [], troops: [{ id: 'zinn', passiv }], enemies: ['riese'], tier: 5, seed: 3, kraft: { hp: 200, dmg: 500 } }); assert.equal(bis(c, i => !!i.steps[0]!.onMain).steps[0]!.onMain!.dmg, Math.round(9999 * (passiv ? G.standhaftPlus : G.standhaft))); }
  const c = kampf(['zinn']); assert.ok(bis(c, i => i.steps.some(s => s.kind === 'gross')).steps.find(s => s.kind === 'gross')!.krit);
});
test('Sensenscheuche: die Ernte fällt Schwache, Bosse nicht', () => {
  for (const boss of [false, true]) { const c = kampf(['maeher'], { cards: [], enemies: [boss ? 'altwolf' : 'riese'], boss }), e = c.enemies[0]!; c.troops[0]!.ladung = 99; e.hp = Math.round(e.maxHp * G.reif); const s = bis(c, i => i.steps.some(x => x.kind === 'gross')).steps.find(x => x.kind === 'gross')!; assert.equal(s.hits[0]!.dead, !boss); }
});
