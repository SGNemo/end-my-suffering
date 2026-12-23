import assert from 'node:assert/strict';
import { test } from 'node:test';
import { B } from '../src/core/data.ts';
import type { CardId } from '../src/core/data.ts';
import { Combat } from '../src/core/combat.ts';
import type { Setup, Step } from '../src/core/combat.ts';
import * as R from '../src/core/run.ts';
import { auslosen, buildMap } from '../src/core/map.ts';

const STARK: CardId[] = ['klinge', 'himmel', 'wunde', 'groll', 'funke', 'gewitter', 'schwung', 'haut', 'durst', 'adern', 'ansteckung', 'doppel', 'flink'];
const make = (o: Partial<Setup> = {}) => { const c = new Combat({ hp: 99999, maxHp: 99999, cards: STARK, troops: [{ id: 'priesterin', hp: 30 }, { id: 'wolf', hp: 38 }], enemies: ['pfeifratte', 'pfeifratte', 'faenger'], tier: 26, seed: 3, ...o }); return c; };
const zaeh = (c: Combat) => { const f = c.enemies.find(e => e.id === 'faenger')!; f.hp = f.maxHp = 1e6; return c; };
const lauf = (c: Combat, n: number, f: (s: Step[], c: Combat) => void) => { for (let k = 0; k < n && !c.over; k++) f(c.next()!.steps, c); };

test('Das Lied lockt genau eine Truppe, und sie hilft dir so lange nicht', () => {
  let gelockt = 0; for (let seed = 1; seed < 15; seed++) { const c = zaeh(make({ seed })); lauf(c, 300, (S, c) => {
    const weg = c.troops.filter(t => t.gelockt); assert.ok(weg.length <= 1); if (S.some(s => s.kind === 'lied' && s.gelockt)) { gelockt++; assert.equal(weg.length, 1); }
    if (weg.length && !S.some(s => s.kind === 'lied')) assert.ok(!S.some(s => s.actor === weg[0]!.id && s.kind !== 'angriff'), 'gelockte Truppe kämpft nicht für dich'); }); } assert.ok(gelockt > 10);
});
test('Lange Ketten nehmen Töne weg, beim letzten kommt die Truppe zurück und er ist benommen', () => {
  let frei = 0; for (let seed = 1; seed < 15; seed++) { const c = zaeh(make({ seed })); let alt = 0; lauf(c, 400, (S, c) => {
    const l = S.find(s => s.kind === 'lied' && s.gelockt); if (l) { assert.equal(l.toene, B.lied.toene); alt = B.lied.toene; }
    const t = S.find(s => s.kind === 'ton'); if (t) { assert.ok(S.filter(s => s.by !== 'gegner').length >= B.lied.kette); assert.ok(t.toene! < alt && t.toene! >= alt - 2); alt = t.toene!; }
    const b = S.find(s => s.kind === 'befreit'); assert.equal(!!b, !!t && t.toene === 0); if (b) { frei++; assert.ok(!c.gelockt()); assert.ok(c.benommen > c.t); } }); } assert.ok(frei > 5);
});
test('Ohne lange Ketten verklingt das Lied, vorher greift die Truppe dich an', () => {
  let verrat = 0, aus = 0; for (let seed = 1; seed < 6; seed++) { const c = zaeh(make({ cards: ['schleif'], seed })); c.enemies.forEach(e => { e.hp = e.maxHp = 1e6; }); lauf(c, 400, S => { verrat += S.filter(s => s.kind === 'angriff' && s.gelockt).length; aus += S.filter(s => s.kind === 'verklungen').length; }); } assert.ok(verrat > 3 && aus > 1);
});
test('Ohne Truppen ruft das Lied Ratten, und stirbt er, ist der Kampf vorbei', () => {
  const c = zaeh(make({ troops: [] })); let ratten = 0; lauf(c, 300, S => { for (const s of S) if (s.kind === 'lied') { assert.ok(!s.gelockt); ratten += s.spawned?.length ?? 0; } }); assert.ok(ratten > 1);
  const d = make({ tier: 17, cards: [...STARK, 'henker'] }); lauf(d, 5000, () => {}); assert.equal(d.over, 'sieg'); assert.ok(d.enemies.every(e => e.hp <= 0));
});
test('Ohne fertige neue Bosse bleibt der Weg Glöckner, Königin, Rattenfänger oder ihre Etappenbrüder', () => {
  assert.equal(R.BOSSE.faenger.boss.at(-1), 'faenger'); assert.equal(buildMap(3, ['wolf'], [], ['a'], 'faenger', 2).find(n => n.kind === 'boss')!.enemies.at(-1), 'faenger');
  for (let s = 0; s < 50; s++) for (const c of auslosen(s)) assert.ok(R.etappe(c).bereit);
});
