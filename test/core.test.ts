import assert from 'node:assert/strict';
import test from 'node:test';
import { Combat } from '../src/core/combat.ts';
import type { Impulse, Setup, Step } from '../src/core/combat.ts';
import { FUSIONEN, fuse } from '../src/core/fusion.ts';
import { B, CARDS, CARD_IDS, NACH_KAMPF, TROOP_IDS, TROOPS } from '../src/core/data.ts';
import type { CardId, EnemyId } from '../src/core/data.ts';
import * as R from '../src/core/run.ts';
import { Rng } from '../src/core/rng.ts';
import { playRun } from '../sim/player.ts';

const make = (o: Partial<Setup>) => new Combat({ hp: 100, maxHp: 100, cards: [], troops: [], enemies: ['ratte', 'ratte', 'ratte'], tier: 1, seed: 3, ...o });
const names = (i: Impulse | null) => i!.steps.map(s => s.by);

test('Klinge und Roter Himmel ergeben Axt, Blutung, Blitz', () => {
  const c = make({ cards: ['klinge', 'himmel'] });
  assert.deepEqual(names(c.click()), ['main', 'klinge', 'himmel']);
  const c2 = make({ cards: ['klinge', 'himmel'], troops: [{ id: 'priesterin' }] }), i = c2.click()!;
  assert.deepEqual(names(i), ['main', 'klinge', 'himmel', 'priesterin']);
  assert.deepEqual(i.steps.map(s => s.parent), [-1, 0, 1, 2]);
});
test('Blutung ist ohne Offene Adern bei fünf gedeckelt', () => {
  const run = (cards: CardId[]) => { const c = make({ cards, enemies: ['riese'], hp: 9999, maxHp: 9999 }); let m = 0; while (c.t < 40 && !c.over) { c.next(); m = Math.max(m, ...c.enemies.map(e => e.bleed)); } return m; };
  assert.equal(run(['klinge']), 5); assert.ok(run(['klinge', 'adern']) > 5);
});
test('Zähe Haut, Funkenpanzer: ein Treffer gegen den Main ruft einen Blitz', () => {
  const c = make({ cards: ['haut', 'funkenpanzer'], troops: [] }); let i = c.next();
  while (i && i.cause !== 'gegner') i = c.next();
  assert.deepEqual(names(i), ['gegner', 'haut', 'funkenpanzer']);
});
test('Steinkröte: Die ersten zwei Angriffe prallen ab, sie zählen trotzdem', () => {
  const c = make({ cards: ['vergeltung'], troops: [{ id: 'kroete' }], enemies: ['riese'], hp: 9999, maxHp: 9999 }); let guarded: string[] | null = null;
  while (!guarded && !c.over) { const i = c.next()!; if (i.steps[0]!.onMain?.guarded) guarded = names(i) as string[]; }
  assert.deepEqual(guarded!.slice(0, 2), ['gegner', 'vergeltung']);
});
test('Gift stapelt sich, tickt und verfliegt, mit Pestbeule nicht', () => {
  const gift = (cards: CardId[]) => { const c = make({ cards, enemies: ['riese'], hp: 9999, maxHp: 9999 }); c.click(); const n: number[] = []; while (n.length < 2) { const i = c.next()!; if (i.steps[0]?.kind === 'gifttakt') n.push(i.steps[0].hits[0]!.gift); } return n; };
  assert.equal(gift(['giftklinge'])[0], 2 * B.giftklinge - 1); assert.equal(gift(['giftklinge', 'pestbeule'])[0], 2 * B.giftklinge);
});
test('Feuer brennt drei Takte, wird heißer und geht dann hoch', () => {
  const lauf = (cards: CardId[]) => { const c = make({ cards, enemies: ['riese'], hp: 9999, maxHp: 9999 }); let n = 0; for (;;) { const i = c.next()!; if (i.steps[0]?.kind !== 'feuertakt') continue; n++; const b = i.steps.find(s => s.by === 'feuerstoss'); if (b) return { n, dmg: b.hits[0]!.dmg, rest: b.hits[0]!.brand }; } };
  const a = lauf(['fackel']), o = lauf(['fackel', 'oel']), k = lauf(['fackel', 'lunte']);
  assert.equal(a.n, 3); assert.equal(a.dmg, Math.round(B.feuerstoss * B.fackel)); assert.equal(a.rest, 0); assert.ok(o.dmg > a.dmg); assert.equal(k.n, 1);
});
test('Feuerstoß lässt Blutung platzen und springt über', () => {
  const c = make({ cards: ['klinge', 'fackel', 'kochblut', 'funkenflug'], enemies: ['riese', 'scheuche'], hp: 9999, maxHp: 9999 }); for (;;) { const i = c.next()!; if (i.steps.some(s => s.by === 'feuerstoss')) { const n = names(i); assert.ok(n.includes('kochblut') && n.includes('funkenflug')); break; } }
});
test('Neue Glieder lösen in der erwarteten Reihenfolge aus', () => {
  assert.deepEqual(names(make({ cards: ['klinge', 'eiter'] }).click()), ['main', 'klinge', 'eiter']);
  assert.deepEqual(names(make({ cards: ['klingentanz'] }).click()), ['main', 'klingentanz']);
  const c = make({ cards: ['doppel'], enemies: ['riese'], hp: 9999, maxHp: 9999 }), own: string[] = []; while (own.length < 3) { const i = c.next()!; if (i.cause === 'main') own.push(names(i).join()); }
  assert.deepEqual(own, ['main', 'main', 'main,doppel']);
  const t = make({ cards: ['leitwolf'], troops: [{ id: 'egel' }, { id: 'knecht' }], enemies: ['riese'] }); let i = t.next()!; while (!names(i).includes('egel')) i = t.next()!;
  assert.ok(names(i).includes('egel') && names(i).includes('knecht'));
});
test('Nachhall: jedes Glied höchstens zweimal, sonst einmal', () => {
  const n = (cards: CardId[]) => names(make({ cards, enemies: ['riese'] }).click()).filter(x => x === 'klinge').length;
  assert.equal(n(['klinge', 'klingentanz']), 1); assert.equal(n(['klinge', 'klingentanz', 'nachhall']), 2);
});
test('Zweites Leben rettet einmal und zerbricht', () => {
  const r = R.startRun(R.freshMeta(), 1); r.cards = ['zweites', 'klinge']; const c = make({ cards: r.cards, enemies: ['ratte'], hp: 1, tier: 0 }); let up = false;
  while (!c.over) { const i = c.next()!; if (i.steps.some(s => s.by === 'zweites')) { up = true; assert.ok(i.steps.every(s => s.main.hp > 0)); } }
  assert.ok(up); assert.equal(c.over, 'sieg'); R.settle(r, r.map[0]!, c, R.freshMeta()); assert.deepEqual(r.cards, ['klinge']);
});
test('Freischaltung: am Anfang nur gewöhnlich und selten, später alles', () => {
  const m = R.freshMeta(), st = () => new Set(R.openCards(m).map(c => CARDS[c].stufe)); assert.deepEqual([...st()].sort(), ['common', 'rare']);
  m.runs = 2; assert.ok(st().has('epic') && !st().has('legendary')); m.best = 8; assert.ok(st().has('legendary') && !st().has('mythic')); m.wins = 1; assert.ok(st().has('mythic'));
  m.runs = 99; assert.ok(R.openCards(m).length < CARD_IDS.length); m.builds = [...R.KAUF_BUILDS]; assert.equal(R.openCards(m).length, CARD_IDS.filter(c => !CARDS[c].eigen).length); assert.equal(R.nextUnlock(m), '');
  for (let s = 0; s < 200; s++) { const r = R.startRun(R.freshMeta(), s); r.cards.push(R.startOffer(r)[0]!); r.stage = s % 8; assert.ok(R.offer(r).every(c => r.open.has(c))); }
});
test('Keine Kette ist endlos, Werte bleiben gültig, mit allen Karten und jeder Truppe', () => {
  for (let s = 0; s < 400; s++) {
    const rng = new Rng(s), troops = rng.shuffle(TROOP_IDS).slice(0, 3).map(id => ({ id }));
    const boss = s % 4 === 0, c = make({ cards: CARD_IDS, troops, seed: s, tier: boss ? 8 : 5, boss, enemies: boss ? ['ratte', 'scheuche', 'ratte', 'ratte', 'gloeckner'] : ['riese', 'ratte', 'moorkroete', 'irrlichtG'] });
    let n = 0;
    while (!c.over && n++ < 2000) {
      const i = rng.chance(.1) && c.canClick() ? c.click()! : c.next()!;
      // Der letzte Schritt vor der Grenze darf noch zweigeteilt sein (Biss und Blutung), der Phasenwechsel kommt dazu.
      assert.ok(i.steps.length <= B.maxReactions + 8, `Kette mit ${i.steps.length} Gliedern`);
      assert.ok(c.alive().length <= 5); assert.ok(c.shield >= 0 && c.hp <= c.maxHp);
      i.steps.forEach((x, k) => { assert.equal(x.i, k); assert.ok(x.parent < k); });
    }
    assert.ok(c.over, 'Kampf endet');
  }
});
test('Gleicher Startwert, gleicher Run', () => {
  assert.deepEqual(playRun(R.freshMeta(), 42, { clicks: .5 }), playRun(R.freshMeta(), 42, { clicks: .5 }));
});
test('Angebot: drei verschiedene Karten, keine doppelt im Besitz, mindestens eine passt', () => {
  for (let s = 0; s < 300; s++) {
    const r = R.startRun(R.freshMeta(), s); r.cards.push(R.startOffer(r)[0]!);
    for (let k = 0; k < 6; k++) {
      const o = R.offer(r); assert.equal(new Set(o).size, 3); assert.ok(o.every(c => !r.cards.includes(c)));
      assert.ok(o.some(c => { const y = R.cardSynergy(c, r); return y.cards.length + y.troops.length > 0; })); r.cards.push(o[0]!);
    }
  }
});
test('Ein voller Run gibt sieben Etappen und sechs Karten', () => {
  const m = R.freshMeta(); Object.assign(m, { stufen: { leben: 6, hieb: 4 }, builds: ['brand', 'klingen'] }); m.unlocked = ['wolf', 'irrlicht']; let won = 0;
  for (let s = 0; s < 60; s++) { const l = playRun(structuredClone(m), s, { clicks: .6 }); if (l.glocke) { won++; assert.ok(l.cards.length >= 6); } }
  assert.ok(won > 10);
});

test('Map: jedes Feld führt zum Boss, Wege kreuzen sich nie, Gabelungen sind da', async () => {
  const { buildMap, BOSS_COL } = await import('../src/core/map.ts'); let forks = 0;
  for (let s = 1; s <= 400; s++) {
    const m = buildMap(s, ['egel', 'priesterin', 'knecht', 'kroete'], [], ['a', 'b', 'c', 'd', 'e']), reach = new Set<number>(m.filter(n => n.col === 0).map(n => n.id));
    for (const n of [...m].sort((a, b) => a.col - b.col)) {
      assert.ok(reach.has(n.id)); assert.ok(n.col === BOSS_COL ? n.next.length === 0 : n.next.length >= 1); if (n.next.length > 1) forks++;
      for (const i of n.next) { assert.equal(m[i]!.col, n.col + 1); reach.add(i); if (n.kind !== 'kampf') assert.notEqual(m[i]!.kind, n.kind); }
      for (const o of m) if (o !== n && o.col === n.col && n.col < BOSS_COL - 2) for (const i of n.next) for (const j of o.next) assert.ok((o.row - n.row) * (m[j]!.row - m[i]!.row) >= 0, `Kreuzung ${s}`);
      if (n.kind === 'ereignis') assert.ok(n.event ? !n.enemies.length : n.raetsel && n.enemies.length); if (n.kind === 'kampf' || n.kind === 'boss') assert.ok(n.enemies.length);
    }
    assert.ok(m.filter(n => n.kind === 'ereignis').length >= 2); assert.equal(m.filter(n => n.kind === 'besonders').length, 2, `besonders ${s}`);
  }
  assert.ok(forks > 400 * 3, `Gabelungen ${forks / 400}`);
});
test('Fusionen zeigen dieselbe Kette: kein Schritt, kein Schaden und keine Wirkung geht verloren', () => {
  const arten = new Set<string>(), stand = (steps: Step[]) => { const m = new Map<number, number[]>(); for (const s of steps) for (const h of s.hits) { const o = m.get(h.uid); m.set(h.uid, [(o?.[0] ?? 0) + h.dmg, h.hp, h.bleed, h.gift, h.brand, h.zunder, o?.[6] || +h.dead]); } return [...m].sort((a, b) => a[0] - b[0]); };
  for (let k = 0; k < 400; k++) {
    const r = new Rng(k), c = make({ cards: CARD_IDS.filter(() => r.chance(.2)), troops: TROOP_IDS.filter(() => r.chance(.4)).slice(0, 3).map(id => ({ id, hp: 60 })), enemies: k % 2 ? ['ratte', 'ratte', 'ratte'] : ['riese', 'scheuche'], tier: 4, seed: k, hp: 300, maxHp: 300 });
    for (let n = 0; n < 100 && !c.over; n++) {
      const i = c.next(); if (!i) break; if (!i.steps.length) continue; const vorher = JSON.stringify(i.steps), g = fuse(i.steps), teile = g.flatMap(s => s.parts ?? [s]);
      assert.equal(JSON.stringify(i.steps), vorher); assert.equal(teile.length, i.steps.length); assert.equal(new Set(teile).size, i.steps.length);
      assert.deepEqual(stand(g), stand(i.steps)); assert.deepEqual(g.at(-1)!.main, i.steps.at(-1)!.main);
      const da = new Set([-1]), tot = new Set<number>();
      for (const s of g) {
        const p = s.parts ?? [s]; for (const x of p) da.add(x.i); assert.ok(p.every(x => da.has(x.parent)), 'Folge vor ihrer Ursache');
        for (const h of s.hits) { assert.ok(!(h.dmg && tot.has(h.uid)), 'Treffer nach dem Tod'); if (h.dead) tot.add(h.uid); } if (s.fusion) arten.add(s.fusion);
      }
    }
  }
  assert.deepEqual([...arten].sort(), FUSIONEN.map(f => f.id).sort());
});
test('Gleiches verschmilzt nie: jeder Blitz und jeder Hieb trifft für sich', () => {
  const c = make({ cards: ['klingentanz', 'gewitter', 'donnerauge'], enemies: ['riese'], hp: 9999, maxHp: 9999 }); let zwei = 0;
  for (let n = 0; n < 60 && !c.over; n++) for (const s of fuse(c.next()!.steps)) if (s.parts) { zwei++; assert.notEqual(s.parts[0]!.kind, s.parts[1]!.kind); }
  assert.ok(zwei > 0);
});
test('Blitz und Feuer auf dasselbe Ziel laufen als Roter Blitz', () => {
  const c = make({ cards: ['gewitter', 'blitzbrand'], enemies: ['riese'], hp: 9999, maxHp: 9999 });
  for (;;) { const i = c.next()!, f = fuse(i.steps).find(s => s.fusion === 'roterblitz'); if (f) { assert.ok(f.hits[0]!.brand > 0 && f.hits[0]!.dmg > 0); assert.deepEqual(f.parts!.map(s => s.kind), ['blitz', 'feuer']); break; } }
});

test('Shop: auf jeder Map, bezahlt wird mit Zähnen aus Kämpfen, jede Ware nur mit genug Zähnen', async () => {
  const { buildMap } = await import('../src/core/map.ts');
  for (let s = 0; s < 400; s++) assert.ok(buildMap(s, ['egel', 'priesterin', 'knecht', 'kroete'], [], ['a', 'b', 'c', 'd', 'e']).some(n => n.kind === 'shop'), `Map ${s}`);
  const m = R.freshMeta(), r = R.startRun(m, 3), ws = R.waren(r); assert.deepEqual(ws.map(w => w.t), ['card', 'card', 'card', 'card', 'heal', 'troop']);
  assert.equal(R.kaufen(r, ws[0]!, m), false); assert.equal(r.cards.length, 0); r.zaehne = 200; r.hp = 10;
  for (const w of ws) assert.ok(R.kaufen(r, w, m)); assert.equal(r.zaehne, 200 - ws.reduce((a, w) => a + w.preis, 0)); assert.equal(r.cards.length, 4); assert.equal(r.troops.length, 1); assert.ok(r.hp > 10); assert.equal(r.relikte, undefined); assert.equal(m.einkaeufe, 6);
});

test('Köhler: ein Hieb bricht seine Kruste auf, die Glut brennt einmal je Kette zurück und bringt nie um, Gift und Blutung lassen sie zu', () => {
  const c = make({ cards: ['klinge', 'doppel'], enemies: ['koehler', 'koehler'], hp: 9999, maxHp: 9999 }); let mit = 0;
  while (!c.over && c.t < 60) { const i = c.next()!; const g = i.steps.filter(s => s.kind === 'glut'), wer = g.map(s => s.actor); assert.equal(new Set(wer).size, wer.length, 'höchstens einmal je Köhler');
    for (const s of g) { mit++; assert.ok(i.steps.some(x => x.i < s.i && ['schlag', 'biss'].includes(x.kind) && x.hits.some(h => h.uid === s.actor)), 'nur nach einem Hieb'); assert.ok(s.onMain!.dmg + s.onMain!.blocked > 0); }
    if (['takt', 'gift', 'feuer'].includes(i.cause) && !i.steps.some(x => x.kind === 'schlag')) assert.equal(g.length, 0); }
  assert.ok(mit > 5); const k = make({ enemies: ['koehler'], hp: 2, maxHp: 100 }); k.click(); k.click(); assert.ok(k.hp >= 1, 'die Glut bringt nicht um');
});

test('Torfmann: steht genau einmal wieder auf, solange noch ein anderer steht, als Letzter bleibt er liegen', () => {
  const c = make({ enemies: ['torfmann', 'riese'], hp: 9999, maxHp: 9999 }); let auf = 0; while (!c.over && c.t < 400) for (const s of c.next()!.steps) if (s.tinte === 'steht') { auf++; assert.ok(s.hits[0]!.hp > 0 && s.hits[0]!.hp < c.enemies[0]!.maxHp); assert.ok(c.enemies[1]!.hp > 0); }
  assert.equal(auf, 1); assert.equal(c.over, 'sieg');
  const d = make({ enemies: ['torfmann'], hp: 9999, maxHp: 9999 }); while (!d.over) for (const s of d.next()!.steps) assert.notEqual(s.kind, 'tinte');
});
test('Tintenhirsch: scharrt vor jedem Angriff, nur eine Kette ab drei Gliedern, die ihn trifft, nimmt ihm den Anlauf', () => {
  for (const cards of [[], ['klinge', 'gewitter', 'blitzbrand', 'doppel']] as const) {
    const c = make({ cards: [...cards], enemies: ['tintenhirsch'], hp: 9999, maxHp: 9999 }); c.enemies[0]!.hp = c.enemies[0]!.maxHp = 9999; let scharrt = false, st = 0, an = 0;
    while (!c.over && c.t < 200) { const i = c.next()!; for (const s of i.steps) {
      if (s.tinte === 'scharrt') { assert.ok(!scharrt); scharrt = true; } if (s.kind === 'angriff') { assert.ok(scharrt, 'nie ohne Anlauf'); scharrt = false; an++; }
      if (s.tinte === 'stolpert') { st++; scharrt = false; assert.ok(i.steps.filter(x => x.by !== 'gegner').length >= B.tinte.kette); } } }
    if (cards.length) assert.ok(st > 5); else { assert.equal(st, 0); assert.ok(an > 10); }
  }
});
test('Galgenrabe: hackt nie auf Gefährten, und härter, je weniger Leben du hast', () => {
  const schaden = (hp: number) => { const c = make({ enemies: ['galgenrabe', 'galgenrabe'], troops: [{ id: 'priesterin' }, { id: 'egel' }], hp, maxHp: 1000 }); let n = 0, d = 0; for (const e of c.enemies) e.hp = e.maxHp = 9999; while (n < 40) for (const s of c.next()!.steps) if (s.kind === 'angriff') { assert.equal(s.troop, undefined); n++; d += s.amount; c.hp = hp; } return d / n; };
  assert.ok(schaden(200) > schaden(1000) * 1.4);
});
test('Alraune: ihr Todesschrei reißt die Kette ab, als Letzte schreit sie nicht', () => {
  const lauf = (enemies: EnemyId[]) => { const c = make({ cards: ['klinge', 'gewitter', 'funke', 'ernte', 'rausch'], enemies, hp: 9999, maxHp: 9999 }); c.enemies[0]!.hp = 1; return { c, i: c.click()! }; };
  const a = lauf(['alraune', 'riese']); assert.equal(a.i.steps.at(-1)!.tinte, 'schrei'); assert.equal(a.i.steps.length, 2);
  const b = lauf(['ratte', 'riese']); assert.ok(b.i.steps.length > 2); const z = lauf(['alraune']); assert.ok(z.i.steps.every(s => s.tinte !== 'schrei')); assert.equal(z.c.over, 'sieg');
});
test('Weidenkerl: heilt sich erst, wenn ihn eine Weile nichts trifft, nie über sein Höchstleben', () => {
  const c = make({ enemies: ['weidenkerl'], hp: 9999, maxHp: 9999 }), w = c.enemies[0]!; let traf = 0, n = 0, zuletzt = 0;
  while (!c.over) { const i = c.next()!; for (const s of i.steps) { if (s.tinte === 'saugt') { n++; assert.ok(c.t - traf >= B.tinte.ruhe - 1e-6); assert.ok(s.amount > 0 && s.hits[0]!.hp <= w.maxHp); assert.ok(s.hits[0]!.hp > zuletzt); } if (s.hits.some(h => h.dmg > 0)) traf = c.t; zuletzt = s.hits[0]?.hp ?? zuletzt; } }
  assert.ok(n > 3); assert.equal(c.over, 'sieg', 'auch ohne Karten zu besiegen');
});

test('Herold: bläst bei jedem dritten Zug, danach trifft jeder andere genau einmal härter, allein schlägt er nur zu', () => {
  const c = make({ enemies: ['herold', 'riese'], hp: 9999, maxHp: 9999 }); for (const e of c.enemies) e.hp = e.maxHp = 99999; let mut = 0, horn = 0, angriff = 0;
  while (c.t < 120) for (const s of c.next()!.steps) { if (s.tinte === 'horn') { horn++; assert.ok(s.hits.every(h => c.enemy(h.uid).id === 'riese')); } if (s.kind === 'angriff' && s.actor === c.enemies[0]!.uid) { angriff++; assert.ok(!s.mut); } if (s.mut) mut++; }
  assert.ok(horn > 5 && mut > 3 && mut <= horn && angriff >= horn * 2 - 2); const d = make({ enemies: ['herold'], hp: 9999, maxHp: 9999 }); while (!d.over) for (const s of d.next()!.steps) assert.notEqual(s.kind, 'tinte');
});
test('Zofe: genau der erste Treffer jeder Kette zerspringt an der Maske, Blutung und Gift nicht', () => {
  const c = make({ cards: ['klinge', 'gewitter', 'blitzbrand', 'doppel'], enemies: ['zofe'], hp: 9999, maxHp: 9999 }); c.enemies[0]!.hp = c.enemies[0]!.maxHp = 99999; let n = 0, voll = 0;
  while (c.t < 60) { const i = c.next()!, h = i.steps.filter(s => s.by !== 'gegner').flatMap(s => s.hits).filter(x => x.dmg > 0); if (i.cause === 'takt') { assert.ok(h.every(x => !x.maske)); continue; } if (!h.length) continue; assert.equal(h.filter(x => x.maske).length, 1); assert.ok(h[0]!.maske); n++; voll += h.length - 1; } assert.ok(n > 5 && voll > 5);
});
test('Henker: trifft immer den Helden, jede Kerbe macht den nächsten Hieb härter, höchstens vier', () => {
  const c = make({ enemies: ['henker'], troops: [{ id: 'priesterin' }, { id: 'egel' }], hp: 99999, maxHp: 99999 }); c.enemies[0]!.hp = c.enemies[0]!.maxHp = 99999; const l: Step[] = []; while (l.length < 9) l.push(...c.next()!.steps.filter(s => s.kind === 'angriff'));
  assert.deepEqual(l.map(s => s.kerbe), [1, 2, 3, 4, 4, 4, 4, 4, 4]); assert.ok(l.every(s => !s.troop)); assert.ok(l[8]!.amount > l[0]!.amount * 1.4);
});
test('Hofgans: stirbt eine, werden die anderen einmal stärker', () => {
  const c = make({ enemies: ['hofgans', 'hofgans', 'riese'], hp: 9999, maxHp: 9999 }), vor = c.enemies[1]!.dmg; c.enemies[0]!.hp = 1; const i = c.click()!, w = i.steps.filter(s => s.tinte === 'wut'); assert.equal(w.length, 1); assert.deepEqual(w[0]!.hits.map(h => h.uid), [c.enemies[1]!.uid]); assert.ok(c.enemies[1]!.dmg > vor * 1.2);
});
test('Lehnstuhl: hält einen Gefährten, bis er oft genug getroffen ist oder fällt', () => {
  for (const hp of [99999, 60]) { const c = make({ enemies: ['lehnstuhl', 'riese'], troops: [{ id: 'priesterin' }], hp: 99999, maxHp: 99999 }), e = c.enemies[0]!; e.hp = e.maxHp = hp; let n = 0, los = 0;
    while (c.t < 120 && !c.over) for (const s of c.next()!.steps) { if (s.tinte === 'packt') { n++; assert.equal(s.wen, 'priesterin'); } if (s.tinte === 'laesst') { los++; assert.equal(los, n); } if (s.by === 'priesterin') assert.equal(n, los, 'wer festgehalten wird, hilft nicht'); }
    assert.ok(n && (los === n || !c.over)); if (e.hp <= 0) assert.ok(!c.troops[0]!.gelockt); }
});
test('Leibjäger: zielt vor jedem Schuss, genug Schaden lässt ihn verziehen, der Bolzen geht durch den Gefährten in den Helden', () => {
  for (const leben of [99999, 80]) { const c = make({ enemies: ['leibjaeger'], troops: [{ id: 'egel' }], hp: 99999, maxHp: 99999 }), e = c.enemies[0]!; e.maxHp = leben; e.hp = 99999; let zielt = false, schuss = 0, daneben = 0, auf = 0;
    while (c.t < 150) for (const s of c.next()!.steps) { if (s.tinte === 'zielt') { assert.ok(!zielt); zielt = true; } if (s.tinte === 'verzieht') { assert.ok(zielt); zielt = false; daneben++; } if (s.tinte === 'zurueck') { auf++; assert.ok(!c.troops[0]!.gelockt); } if (s.kind === 'angriff') { assert.ok(zielt && s.schuss && s.onMain!.dmg > 0 && !s.troop); zielt = false; schuss++; } }
    if (leben > 80) { assert.ok(schuss > 5 && auf > 3); assert.equal(daneben, 0); } else assert.ok(daneben > 3); }
});
test('Leerer Mantel: Hiebe gehen halb hindurch, Blitze nicht', () => {
  const lauf = (id: EnemyId) => { const c = make({ cards: ['gewitter'], enemies: [id], hp: 9999, maxHp: 9999 }); c.enemies[0]!.hp = c.enemies[0]!.maxHp = 99999; let hieb = 0, blitz = 0; for (let i = 0; i < 60; i++) for (const s of c.next()!.steps) for (const h of s.hits) if (s.kind === 'schlag') hieb += h.dmg; else if (s.kind === 'blitz') { blitz += h.dmg; assert.ok(!h.leer); } return { hieb, blitz }; };
  const a = lauf('leermantel'), b = lauf('ratte'); assert.ok(a.hieb < b.hieb * .6 && a.hieb > b.hieb * .4); assert.ok(a.blitz > 0 && b.blitz > 0);
});
test('Mundschenk: heilt nur Verletzte und nie über ihr Höchstleben, das Gift geht am Schild vorbei und tötet nie', () => {
  const c = make({ enemies: ['mundschenk', 'riese'], hp: 400, maxHp: 400 }); for (const e of c.enemies) e.hp = (e.maxHp = 9999) - 3000; let heil = 0, prost = 0;
  while (!c.over && c.t < 400) { c.shield = 5; for (const s of c.next()!.steps) { if (s.tinte === 'schenkt') { heil++; for (const h of s.hits) assert.ok(h.hp <= 9999 && c.enemy(h.uid).id === 'riese'); } if (s.tinte === 'prost') { prost++; assert.ok(s.main.hp >= 1); assert.equal(s.onMain!.blocked, 0); } } }
  assert.ok(heil > 2 && prost > 2);
});

test('Schreiber: was in der letzten Kette traf, trifft in der nächsten nur halb', () => {
  const c = make({ enemies: ['schreiber'], hp: 9999, maxHp: 9999 }), e = c.enemies[0]!; e.hp = e.maxHp = 99999; const l: boolean[] = [];
  while (c.t < 40) { const i = c.next()!; for (const h of i.steps.filter(s => s.by === 'main').flatMap(s => s.hits)) l.push(!!h.notiert); }
  assert.equal(l[0], false); assert.ok(l.length > 5 && l.slice(1).every(Boolean)); assert.deepEqual(e.notiz, ['main']);
});
test('Pfänder: nimmt den ganzen Schild, fängt damit Hiebe ab und gibt ihn bei einem kritischen Treffer zurück', () => {
  const c = make({ enemies: ['pfaender'], hp: 9999, maxHp: 9999 }), e = c.enemies[0]!; e.hp = e.maxHp = 9999; c.shield = 30; let n = 0;
  while (!n) for (const s of c.next()!.steps) if (s.tinte === 'pfaendet') { n = s.amount; assert.equal(s.main.shield, 0); assert.equal(s.hits[0]!.pfand, n); }
  assert.ok(n > 0); const hp = e.hp, vor = e.pfand!, h = c.click()!.steps[0]!.hits[0]!; assert.ok(h.blockt! > 0); assert.equal(e.pfand, vor - h.blockt!); assert.equal(hp - e.hp, h.dmg);
  const d = make({ enemies: ['pfaender'], hp: 9999, maxHp: 9999, relikte: ['nagel'] }), f = d.enemies[0]!; f.hp = f.maxHp = 9999; f.pfand = 12; const g = d.click()!.steps; assert.ok(g[0]!.krit); assert.equal(g.at(-1)!.tinte, 'gibt'); assert.equal(d.shield, 12); assert.equal(f.pfand, 0);
});
test('Siegelkäfer: jeder lebende macht Heilung kleiner, höchstens um den festen Anteil', () => {
  const heil = (n: number) => { const c = make({ enemies: ['riese', ...Array.from({ length: n }, () => 'siegelkaefer' as const)], hp: 10, maxHp: 9999 }); (c as unknown as { heal(b: string, p: number, n: number): void }).heal('main', -1, 100); return c.hp - 10; };
  assert.equal(heil(0), 100); assert.equal(heil(2), 60); assert.equal(heil(5), 20);
});
test('Leierkastenmann: dreht, bis er allein ist, dann schlägt er zu', () => {
  const c = make({ enemies: ['leierkastenmann', 'riese'], hp: 99999, maxHp: 99999 }), o = make({ enemies: ['waechter', 'riese'], hp: 99999, maxHp: 99999 }); const z = (c: Combat) => { for (const e of c.enemies) e.hp = e.maxHp = 99999; let n = 0; const r = c.enemies[1]!.uid; while (c.t < 200) for (const s of c.next()!.steps) if (s.kind === 'angriff' && s.actor === r) n++; return n; };
  const a = z(c), b = z(o); assert.ok(a > b * 1.25, `${a} ${b}`); const d = make({ enemies: ['leierkastenmann'], hp: 9999, maxHp: 9999 }); while (!d.over) for (const s of d.next()!.steps) assert.notEqual(s.kind, 'tinte');
});
test('Schuldtruhe: gibt beim Aufbrechen einmal Zähne, je schneller, desto mehr', () => {
  const beute = (t: number) => { const c = make({ enemies: ['schuldtruhe', 'riese'], hp: 99999, maxHp: 99999 }), e = c.enemies[0]!; e.hp = e.maxHp = 99999; while (c.t < t) c.next(); e.hp = 1; let n = 0; while (!n) for (const s of c.next()!.steps) if (s.tinte === 'offen') n = s.amount; while (!c.over) for (const s of c.next()!.steps) assert.notEqual(s.tinte, 'offen'); assert.equal(c.schatz, n); return n; };
  assert.ok(beute(0) > beute(18)); assert.equal(beute(99), B.tinte.rest);
});
test('Wäger: die Waage entscheidet nach dem Schaden, der nächste Hieb des Gewinners zählt doppelt', () => {
  for (const [leben, wer] of [[99999, 'wiegter'], [60, 'wiegtdu']] as const) {
    const c = make({ enemies: ['waeger'], hp: 500, maxHp: 500 }), e = c.enemies[0]!; e.maxHp = leben; e.hp = 99999; let w = 0, doppelt = 0;
    while (c.t < 60 && !c.over) { c.hp = 500; for (const s of c.next()!.steps) { if (s.tinte) { assert.equal(s.tinte, wer); w++; } if (s.gewogen) { doppelt++; assert.equal(s.kind === 'angriff', wer === 'wiegter'); } } }
    assert.ok(w > 2); assert.ok(doppelt >= w - 1 && doppelt <= w);
  }
});
test('Wachsmann: jeder Treffer macht ihn weicher, in Ruhe gelassen wird er wieder hart', () => {
  const c = make({ enemies: ['wachsmann'], hp: 9999, maxHp: 9999 }), e = c.enemies[0]!; e.hp = e.maxHp = 9999; for (let i = 0; i < 12; i++) { c.clickReady = 0; c.click(); } assert.equal(e.weich, B.tinte.weich);
  c.nextMain = c.t + 60; let hart = 0; while (c.t < 30 && !hart) for (const s of c.next()!.steps) if (s.tinte === 'hart') hart = c.t; assert.ok(hart >= B.tinte.haertet - 1e-6); assert.equal(e.weich, 0);
});
test('Aktenmotte: frisst nur an Karten, die schon getroffen haben, jede an einer anderen, und lässt sterbend los', () => {
  const c = make({ enemies: ['aktenmotte', 'aktenmotte', 'aktenmotte'], cards: ['gewitter', 'doppel', 'rausch'], hp: 99999, maxHp: 99999 }); for (const e of c.enemies) e.hp = e.maxHp = 9999; const k: string[] = []; let zernagt = 0;
  while (c.t < 60) for (const s of c.next()!.steps) { if (s.tinte === 'nagt') { assert.ok((c.damageBy[s.karten![0]!] ?? 0) > 0); k.push(s.karten![0]!); } for (const h of s.hits) if (h.zernagt) { zernagt++; assert.ok(k.includes(s.by)); } }
  assert.ok(k.length > 0 && zernagt > 0); assert.equal(new Set(k).size, k.length); for (const e of c.enemies) if (e.karte) e.hp = 0; const vor = c.t; while (c.t < vor + 20 && !c.over) for (const s of c.next()!.steps) if (s.tinte !== 'nagt') for (const h of s.hits) assert.ok(!h.zernagt || c.enemies.some(e => e.hp > 0 && e.karte === s.by));
});

test('Heilung: ein gewonnener Kampf gibt ein wenig Leben zurück, nie über das Höchstleben, ein Boss alles', () => {
  const m = R.freshMeta(), nach = (kind: 'kampf' | 'boss', hp: number) => { const r = R.startRun(m, 4, { route: ['gloeckner', 'koenigin', 'rumpel', 'tod'] }), c = R.fight(r, { kind, enemies: [kind === 'boss' ? 'gloeckner' : 'ratte'] }); c.hp = hp; c.over = 'sieg'; const s = R.settle(r, { kind, enemies: [] }, c, m); return { r, s }; };
  const a = nach('kampf', 20); assert.equal(a.r.hp, Math.round(20 + a.r.maxHp * NACH_KAMPF)); assert.equal(a.s.geheilt, a.r.hp - 20);
  const b = nach('kampf', a.r.maxHp - 1); assert.equal(b.r.hp, b.r.maxHp); assert.equal(b.s.geheilt, 1);
  const c = nach('boss', 5); assert.equal(c.r.hp, c.r.maxHp); assert.equal(c.s.geheilt, c.r.maxHp - 5);
});
