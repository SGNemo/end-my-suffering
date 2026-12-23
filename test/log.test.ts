import test from 'node:test';
import assert from 'node:assert/strict';
import { Combat } from '../src/core/combat.ts';
import { fuse } from '../src/core/fusion.ts';
import { Buch } from '../src/game/log.ts';

test('Das Kampf-Log trennt eigene und erlittene Treffer und verliert keinen Schaden', () => {
  const buch = new Buch(); let ketten = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const c = new Combat({ hp: 150, maxHp: 150, cards: ['klinge', 'himmel', 'haut', 'krallen', 'durst', 'brandaxt'], troops: [{ id: 'wolf', hp: 30 }, { id: 'priesterin', hp: 30 }], enemies: ['ratte', 'scheuche', 'moorkroete'], tier: 3, seed });
    buch.kampf(`Kampf ${seed}`, c.enemies); let aus = 0, ein = 0;
    for (let i = c.next(); i && !c.over; i = c.next()) { const G = fuse(i.steps); buch.impuls(G, false); for (const g of G) { const z = buch.glied(g); assert.equal(z.seite, g.by === 'gegner' ? 'ein' : 'aus'); aus += g.hits.reduce((a, h) => a + h.dmg, 0); ein += (g.onMain?.dmg ?? 0) + (g.troop?.dmg ?? 0); } }
    const k = buch.kaempfe.at(-1)!, summe = (s: string) => k.zeilen.filter(z => z.seite === s).reduce((a, z) => a + z.dmg, 0);
    assert.ok(aus > 0 && ein > 0); assert.equal(summe('aus'), aus); assert.equal(summe('ein'), ein); assert.equal(k.aus, aus); assert.equal(k.ein, ein);
    ketten += k.zeilen.filter(z => z.links.length > 2).length; assert.ok(k.zeilen.every(z => !/undefined|Gegner/.test(z.text)));
  }
  assert.equal(buch.kaempfe.length, 6); assert.ok(ketten > 0); buch.leer(); assert.equal(buch.kaempfe.length, 0);
});
