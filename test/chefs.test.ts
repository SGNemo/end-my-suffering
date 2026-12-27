import assert from 'node:assert/strict';
import { test } from 'node:test';
import { B, CARDS } from '../src/core/data.ts';
import type { CardId, EnemyId, TroopId } from '../src/core/data.ts';
import { Combat } from '../src/core/combat.ts';
import type { Setup, Step } from '../src/core/combat.ts';
import { CHEFS, chefText } from '../src/core/chef/index.ts';
import { HAARE } from '../src/core/chef/teufel.ts';
import { auslosen, BOSSE, buildMap } from '../src/core/map.ts';
import * as R from '../src/core/run.ts';
import { playRun } from '../sim/player.ts';

const STARK: CardId[] = ['klinge', 'himmel', 'wunde', 'groll', 'funke', 'gewitter', 'schwung', 'haut', 'durst', 'adern', 'ansteckung', 'doppel', 'flink'];
const DREI: { id: TroopId; hp: number }[] = [{ id: 'priesterin', hp: 30 }, { id: 'wolf', hp: 38 }, { id: 'knecht', hp: 40 }];
const make = (id: EnemyId, o: Partial<Setup> = {}) => { const c = new Combat({ hp: 99999, maxHp: 99999, cards: STARK, troops: DREI, enemies: [id], tier: 26, seed: 3, boss: true, zaehne: 30, ...o }); return c; };
const zaeh = (c: Combat, hp = 1e6) => { const b = c.enemies[0]!; b.hp = b.maxHp = hp; return c; };
const lauf = (c: Combat, n: number, f: (s: Step[]) => void) => { for (let k = 0; k < n && !c.over; k++) f(c.next()!.steps); };
const arten = (c: Combat, n = 400) => { const m = new Map<string, Step[]>(); lauf(c, n, S => { for (const s of S) if (s.kind === 'chef') m.set(s.was!, [...m.get(s.was!) ?? [], s]); }); return m; };

test('Jeder eigene Schritt hat Takt und Text, mit und ohne Truppen', () => {
  for (const id of Object.keys(CHEFS) as EnemyId[]) for (const troops of [DREI, []]) { const m = arten(zaeh(make(id, { troops, cards: [...STARK, 'schnitt'] }), id === 'heinrich' ? 4e4 : 1e6)); /* Heinrichs Eisen misst den Schaden an seinem Leben */ assert.ok(m.size >= 2, `${id}: ${[...m.keys()]}`); for (const [w, S] of m) { assert.ok(CHEFS[id]!.takt![w], w); for (const s of S) assert.ok(chefText(s).length > 3 && !/undefined|NaN/.test(chefText(s)), chefText(s)); } }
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
  const da = new Set<string>(); for (let s = 0; s < 200; s++) { const w = auslosen(s, false, true); assert.equal(w.length, 4); assert.equal(w[3], 'tod'); w.forEach((c, i) => { da.add(c); assert.equal(R.etappe(c).stufe, i); }); } const n = Object.keys(BOSSE).length; assert.equal(da.size, n);
  const l = auslosen(5, true, true); assert.equal(new Set(l).size, n); assert.equal(l.at(-1), 'tod');
  for (let s = 0; s < 200; s++) { const m = buildMap(s, ['egel', 'knecht'], [], ['a', 'b'], 'tod', 3); assert.equal(Math.max(...m.map(n => n.col)), 4); assert.ok(m.some(n => n.kind === 'shop')); assert.equal(m.filter(n => n.kind === 'boss').length, 1); for (const n of m) if (n.kind === 'kampf') assert.ok(n.enemies.length); }
});
test('Kurzer und langer Weg laufen durch, nur ein Sieg über den Tod macht den langen frei', () => {
  for (const lang of [false, true]) for (let k = 0; k < 6; k++) { const m = R.freshMeta(); Object.assign(m, { stufen: { leben: 10, hieb: 8 }, builds: [...R.KAUF_BUILDS] }); const route = auslosen(k, lang, true), l = playRun(m, k * 7919 + 1, { clicks: .8, start: { lang, route } }); assert.equal(R.langFrei(m), l.won); if (l.won) assert.equal(l.bosse, route.length); }
});
test('Ein gespeicherter Run geht genauso weiter', () => {
  const r = R.startRun(R.freshMeta(), 77); r.cards.push(R.startOffer(r)[0]!); R.enter(r, R.paths(r)[0]!); const a = R.entpacke(R.packe(r))!; assert.deepEqual(R.paths(a), R.paths(r)); assert.deepEqual(R.offer(a), R.offer(r)); assert.equal(a.rng.next(), r.rng.next()); assert.equal(R.packe(a), R.packe(r));
  assert.equal(R.entpacke('kaputt'), null); { const { fassung: _, ...alt } = JSON.parse(R.packe(r)); assert.equal(R.entpacke(JSON.stringify(alt)), null); } assert.equal(R.entpacke(undefined), null);
});

test('Zahnfee: höchstens drei Karten und ein Drittel hängen am Halsband, beim Riss kommen alle an ihren Platz zurück und zünden', () => {
  for (const cards of [STARK, STARK.slice(0, 6), ['glocke', 'klinge', 'auge', 'flink']] as CardId[][]) {
    const c = zaeh(make('zahnfee', { cards })), max = Math.min(3, Math.max(1, Math.floor(cards.length / 3))); let zangen = 0, risse = 0;
    lauf(c, 500, S => { for (const s of S) {
      if (s.was === 'zange') { zangen++; assert.ok(s.karten!.length <= max); assert.ok(!c.has(s.karten!.at(-1)!) || S.some(x => x.was === 'perlen')); }
      if (s.was === 'perlen') { risse++; assert.equal(s.wert, s.karten!.length); assert.deepEqual(c.cards, cards); for (const k of s.karten!) if (k !== 'henker') assert.ok(S.some(x => x.i > s.i && x.by === k), k); }
    } });
    assert.ok(zangen && risse > 1, `${zangen} ${risse}`);
  }
  const eine = zaeh(make('zahnfee', { cards: ['klinge'] })); assert.ok(!arten(eine).size, 'die einzige Karte bleibt');
});
test('Zahnfee: Klicks zerren stärker am Halsband als eigene Hiebe', () => {
  const c = zaeh(make('zahnfee', { cards: ['klinge', 'auge', 'flink', 'fell', 'haut', 'schleif'] })); let vor = 0;
  for (let k = 0; k < 200 && !vor; k++) for (const s of c.next()!.steps) if (s.was === 'zange') vor = s.wert!;
  c.clickReady = 0; const s = c.click()!.steps.find(x => x.was === 'locker')!; assert.equal(vor - s.wert!, B.zahnfee.klick); assert.ok(s.krit && B.zahnfee.klick > B.zahnfee.hieb);
});
test('Zahnfee: Boss erst nach fünf Einkäufen, getarnt auf der Karte, danach liegt ein Geschenk am Feuer', () => {
  const oft = (n: number, alle = false) => Array.from({ length: 200 }, (_, s) => auslosen(s, false, alle, n)).filter(w => w.includes('zahnfee')).length;
  const etwa = 200 / Object.values(BOSSE).filter(e => e.stufe === 2).length * .6; // gerechter Anteil unter den Bossen der dritten Etappe, mit Luft
  assert.equal(oft(0), 0); assert.equal(oft(4), 0); assert.ok(oft(0, true) > etwa); if ((R.etappe('zahnfee')).bereit) assert.ok(oft(5) > etwa);
  assert.equal(buildMap(3, ['egel'], [], ['a'], 'zahnfee', 2).find(n => n.kind === 'boss')!.tarnung, 'shop'); assert.ok(!buildMap(3, ['egel'], [], ['a'], 'rumpel', 2).some(n => n.tarnung));
  const m = R.freshMeta(), r = R.startRun(m, 4, { route: ['gloeckner', 'koenigin', 'zahnfee', 'tod'] }), p = { kind: 'boss' as const, enemies: ['zahnfee' as const] }; r.akt = 2; r.stage = 26; assert.deepEqual(R.geschenk(r), []);
  const k = R.fight(r, p); k.over = 'sieg'; R.settle(r, p, k, m); const q = R.entpacke(R.packe(r))!, g = R.geschenk(q);
  assert.equal(g.length, 3); assert.ok(g.every(c => CARDS[c].stufe === 'epic')); R.nimmGeschenk(q, g[0]!); assert.ok(q.cards.includes(g[0]!)); assert.deepEqual(R.geschenk(q), []);
});

test('Sandmann: jedem höchstens ein Auge, wem eins fehlt, der trifft genau jedes zweite Mal', () => {
  const c = zaeh(make('sandmann')); let sack: string[] = [], weg = 0, heim = 0; const fehl = new Map<string, boolean>();
  lauf(c, 700, S => { const s0 = S[0]; if (!s0) return; if (s0.parent < 0 && fehl.has(s0.by) && (s0.by !== 'irrlicht')) { const soll = !fehl.get(s0.by); assert.equal(!!s0.daneben, soll, s0.by); fehl.set(s0.by, soll); if (soll) { assert.equal(s0.hits.length, 0); assert.ok(S.every(s => s.by === 'gegner' || s === s0)); } } else assert.ok(!s0.daneben);
    for (const s of S) { if (s.was === 'augeweg') { weg++; const w = s.wen ?? 'main'; assert.ok(!sack.includes(w)); assert.equal(s.augen!.at(-1), w); fehl.set(w, false); } if (s.was === 'augeheim') { heim++; assert.equal(sack[0], s.wen ?? 'main'); fehl.delete(s.wen ?? 'main'); } if (s.was === 'sackriss') { assert.deepEqual(s.augen, sack); fehl.clear(); sack = []; } else if (s.augen) { sack = s.augen; assert.equal(s.wert, sack.length); } } });
  assert.ok(weg > 5 && heim > 0, `${weg} ${heim}`); const k = zaeh(make('sandmann', { troops: [{ id: 'kroete', hp: 60 }] })); lauf(k, 200, S => { for (const s of S) assert.notEqual(s.wen, 'kroete'); });
});
test('Sandmann: der Sack reißt nach dem Schaden der ganzen Kette, danach ist er geblendet', () => {
  for (const [ax, reisst] of [[0, false], [20000, true]] as const) {
    const c = make('sandmann', { cards: [], troops: [], axt: ax }), b = c.enemies[0]!; b.maxHp = b.hp = 1e5; let da = false, ging = false;
    for (let k = 0; k < 60 && !ging && !c.over; k++) for (const s of c.next()!.steps) { if (s.was === 'augeweg') da = true; if (s.was === 'sackriss') { ging = true; assert.equal(s.wert, 1); assert.ok(b.next >= c.t + B.sandmann.blind - 1e-6); } }
    assert.ok(da); assert.equal(ging, reisst);
  }
});

test('Väterchen Frost: höchstens zwei Karten im Eis, was sie getan hätten, hängt als Zapfen, beim Eissturz kommen alle zurück', () => {
  for (const cards of [STARK, ['klinge', 'himmel', 'wunde'] as CardId[]]) {
    const c = zaeh(make('frost', { cards })), max = Math.min(B.frost.karten, Math.max(1, Math.floor(cards.length / 3))); let eis = 0, zapfen = 0, sturz = 0, hieb = 0;
    lauf(c, 700, S => { for (const s of S) if (s.kind === 'chef') {
      assert.ok(s.eis!.length <= max && s.karten!.length <= B.frost.zapfen);
      if (s.was === 'einfrieren') { eis += B.frost.eis; assert.equal(s.wert, eis); zapfen = s.karten!.length; }
      if (s.was === 'erstarrt') { assert.ok(s.eis!.includes(s.karten!.at(-1)!), 'nur eingefrorene Karten erstarren'); assert.equal(s.karten!.length, ++zapfen); }
      if (s.was === 'tauen') { assert.ok(s.wert! < eis && s.wert! >= eis - B.frost.jeKette); eis = s.wert!; }
      if (s.was === 'zapfenhieb') { hieb++; assert.ok(s.beute); zapfen--; }
      if (s.was === 'eissturz') { sturz++; if (zapfen) assert.ok(s.hits.length); for (const k of s.eis!) assert.ok(c.cards.includes(k)); assert.deepEqual([...c.cards].sort(), [...cards].sort()); eis = zapfen = 0; }
    } });
    assert.ok(sturz > 1, `Eisstürze ${sturz}`); if (cards === STARK) assert.ok(hieb > 1);
  }
  const eine = zaeh(make('frost', { cards: ['klinge'] })); assert.ok(!arten(eine).size, 'die einzige Karte friert nie ein');
});
test('Fee: jede Kette deckt genau einen Teller, der dreizehnte bringt Fluch oder Rückfall, danach ist abgeräumt', () => {
  for (const cards of [STARK, STARK.slice(0, 5)]) {
    const c = zaeh(make('fee', { cards })), max = Math.max(1, Math.floor(cards.length / 3)); let voll = 0, je = B.fee.je, fluch = 0, rueck = 0;
    lauf(c, 1500, S => { assert.ok(S.filter(s => s.was === 'teller').length <= 1);
      for (const s of S) {
        if (s.was === 'teller') { assert.ok(S.filter(x => x.i < s.i && x.by !== 'gegner').length > 1); assert.equal(s.wert, ++voll); }
        if (s.was === 'gedeck') { voll = Math.min(13, voll + je); assert.equal(s.wert, voll); }
        if (s.was === 'fluch') { fluch++; assert.equal(voll, 13); assert.ok(s.karten!.length <= max && s.karten!.every(k => !c.has(k))); }
        if (s.was === 'rueckfall') { rueck++; assert.equal(voll, 13); assert.deepEqual(c.cards, cards); assert.equal(s.wert, s.karten!.length); }
        if (s.was === 'abraeumen') { voll = 0; assert.ok(s.wert! >= je); je = s.wert!; }
      } assert.ok(voll < 13); });
    assert.ok(fluch && rueck, `${fluch} ${rueck}`);
  }
});
test('Fee: es schläft die Karte ein, die am meisten Schaden gemacht hat', () => {
  const c = zaeh(make('fee', { cards: ['gewitter', 'klinge', 'haut', 'flink'], troops: [] })); c.enemies[0]!.dmg = .1; let k: CardId | undefined, best: CardId | undefined;
  for (let n = 0; n < 900 && !k; n++) { best = c.cards.filter(x => CARDS[x].wenn).sort((a, b) => (c.damageBy[b] ?? 0) - (c.damageBy[a] ?? 0))[0]; k = c.next()!.steps.find(s => s.was === 'fluch' && s.wert)?.karten!.at(-1); } assert.ok(k); assert.equal(k, best);
});

test('Blaubart: jede Karte und Truppe öffnet je Tür nur einen Riegel, hinter den ersten zwei Türen helfen Schatten', () => {
  for (const o of [{}, { cards: ['klinge', 'wunde'] as CardId[], troops: [] }, { cards: ['flink', 'rausch'] as CardId[], troops: [] }]) {
    const c = zaeh(make('blaubart', o)); let riegel = 0, offen = 0, schatten = 0; const war = new Set<string>();
    lauf(c, 400, S => { assert.ok(S.filter(s => s.was === 'schatten').length <= Math.min(2, offen)); assert.ok(S.filter(s => s.was === 'riegel').length <= 2); for (const s of S) {
      if (s.was === 'tuerzu') { riegel = s.wert!; war.clear(); assert.ok(riegel >= 1 && riegel <= Math.min(5, Math.max(1, c.cards.length + c.troops.length))); }
      if (s.was === 'riegel') { const w = s.wen ?? s.karten?.[0]; if (w) { assert.ok(!war.has(w), w); war.add(w); } assert.equal(s.wert, --riegel); }
      if (s.was === 'tuer') { assert.equal(riegel, 0); assert.equal(s.wert, ++offen); }
      if (s.was === 'schatten') { schatten++; assert.ok(s.hits[0]!.dmg > 0 && s.wert! <= 2); }
    } });
    assert.equal(offen, 3); if (o.cards?.[0] !== 'flink') assert.ok(schatten > 5);
  }
});
test('Ein verlorenes Fünftel eines Bosses zählt wie ein Tod, jedes nur einmal', () => {
  for (const id of ['altwolf', 'gloeckner', 'koenigin'] as EnemyId[]) {
    const c = new Combat({ hp: 99999, maxHp: 99999, cards: ['ernte', 'ansteckung', 'klinge', 'schleif', 'flink'], troops: [], enemies: [id], tier: 8, seed: 3, boss: true }), uid = c.enemies[0]!.uid;
    let ernten = 0, tote = 0, tief = 1; const max = c.enemies[0]!.maxHp;
    lauf(c, 900, S => { for (const s of S) { if (s.by === 'ernte') ernten++; for (const h of s.hits) { if (h.dead) tote++; else if (h.uid === uid) tief = Math.min(tief, h.hp / max); } } });
    const teile = Math.min(B.kerben - 1, Math.floor((1 - tief) * B.kerben + 1e-9)); assert.ok(teile >= 2, `${id}: ${teile}`); assert.ok(ernten > 0 && ernten <= teile + tote, `${id}: ${ernten} Ernten, ${teile} Fünftel, ${tote} Tote`);
  }
});

test('Marionette: je Kette fällt höchstens ein Faden, die Hände knüpfen nach, ohne Fäden liegt sie schutzlos', () => {
  const c = zaeh(make('marionette')), b = c.enemies[0]!; let n: number = B.marionette.faeden, ab = 0, knoten = 0, stuerze = 0, liegt = false;
  lauf(c, 900, S => { assert.ok(S.filter(s => s.was === 'fadenab').length <= 1); for (const s of S) {
    if (s.was === 'fadenab') { assert.ok(!liegt); assert.equal(s.wert, --n); ab++; assert.ok(S.filter(q => q.by !== 'gegner' && q.kind !== 'chef').length >= B.marionette.mindestens); }
    if (s.was === 'knoten') { assert.equal(s.wert, ++n); assert.ok(n <= B.marionette.faeden); knoten++; }
    if (s.was === 'sturz') { assert.equal(n, 0); liegt = true; stuerze++; }
    if (s.was === 'aufzug') { assert.ok(liegt); liegt = false; n = B.marionette.faeden; assert.equal(s.wert, n); assert.equal(s.von, stuerze + 1); }
    if (liegt) assert.notEqual(s.by === 'gegner' && s.kind !== 'chef' ? b.id : '', b.id);
  } }); assert.ok(ab > 10 && knoten > 0 && stuerze > 1, `${ab} ${knoten} ${stuerze}`);
});
test('Marionette: auch eine schwache Hand mit kurzen Ketten schneidet Fäden durch', () => { const c = zaeh(make('marionette', { cards: ['klinge', 'funke', 'haut'] })); let ab = 0; lauf(c, 700, S => { ab += S.filter(s => s.was === 'fadenab').length; }); assert.ok(ab > 0); });
test('Teufel: reihum glüht ein Haar, eine starke Kette reißt genau dieses aus, die Kraft kommt nie wieder', () => {
  for (const o of [{}, { cards: ['klinge', 'wunde'] as CardId[], troops: [], axt: 400 }]) {
    const c = make('teufel', o), b = c.enemies[0]!; let glut = 0, haare = 3, flammen = 0, kahl = 0; const weg = new Set<number>();
    for (let k = 0; k < 1500 && !c.over && !kahl; k++) { const S = c.next()!.steps; b.hp = b.maxHp; assert.ok(S.filter(s => s.was === 'haarriss').length <= 1); for (const s of S) {
      const h = HAARE.indexOf(s.was as typeof HAARE[number]) + 1; if (h) { assert.equal(s.tuer, h); assert.ok(!weg.has(h)); glut = h; }
      if (s.was === 'flamme') { flammen++; assert.equal(glut, 1); assert.equal(S[S.indexOf(s) + 1]?.kind, 'angriff'); }
      if (s.was === 'haarriss') { assert.equal(s.tuer, glut); weg.add(glut); glut = 0; assert.equal(s.von, --haare); assert.ok(b.next >= c.t + B.teufel.baff - 1e-6); }
      if (s.was === 'kahl') { kahl++; assert.equal(haare, 0); }
    } }
    assert.equal(kahl, 1); assert.ok(flammen > 0);
  }
});
test('Teufel: Hochmut dämpft, der Zins heilt höchstens einen Teil des Schadens', () => {
  const c = make('teufel', { cards: ['schleif'], troops: [] }), b = c.enemies[0]!; b.maxHp = 1e6; b.hp = 5e5; let glut = '', summe = 0, zins = 0; const hieb: Record<string, number[]> = {};
  lauf(c, 400, S => { for (const s of S) { if (HAARE.includes(s.was as 'zins')) { glut = s.was!; summe = 0; } for (const h of s.hits) if (s.by === 'main') { (hieb[glut] ??= []).push(h.dmg); summe += h.dmg; } if (s.was === 'zinsen') { zins++; assert.equal(glut, 'zins'); assert.ok(s.amount > 0 && s.amount <= summe * B.teufel.zins + 1); glut = ''; } } });
  const m = (k: string) => hieb[k]!.reduce((a, x) => a + x, 0) / hieb[k]!.length; assert.ok(zins > 3); assert.ok(m('hochmut') < m('hoellenfeuer') * (B.teufel.zu + .1));
});
test('Heinrich: Eisen fängt Schaden auf, sein Hieb gibt ihn zurück oder ein Band springt und alles trifft ihn', () => {
  for (const cards of [STARK, ['klinge', 'funke', 'haut'] as CardId[]]) {
    const c = make('heinrich', { cards }), b = c.enemies[0]!; let n: number = B.heinrich.baender, last = 0, brueche = 0, glut = 0, frei = false; b.hp = b.maxHp = cards === STARK ? 40000 : 6000; const hieb = b.dmg;
    lauf(c, 1500, S => { assert.ok(S.filter(s => s.was === 'bandbruch').length <= 1); S.forEach((s, i) => {
      if (s.kind === 'chef') assert.ok(s.wert! >= 0 && s.wert! <= 100);
      if (s.was === 'eisenglut') { glut++; assert.equal(s.von, n); assert.ok(s.wert! < 100); }
      if (s.was === 'radlast') { last++; assert.ok(n > 0 && s.wert! >= B.heinrich.spuerbar); assert.equal(S[i + 1]?.kind, 'angriff'); }
      if (s.was === 'bandbruch') { brueche++; assert.equal(s.von, --n); assert.ok(s.amount > 0); assert.ok(b.next >= c.t + B.heinrich.baff - 1e-6 || b.hp <= 0); }
      if (s.was === 'herzbruch') { assert.equal(n, 0); assert.ok(!frei); frei = true; } if (s.was === 'herzschlag') { assert.ok(frei); assert.ok(s.amount > 0); }
    }); }); assert.ok(glut > 0 && brueche > 0 && last > 0, `${glut} ${brueche} ${last}`); assert.ok(b.dmg === hieb || frei, 'sein Grundschaden bleibt, bis das Herz bricht');
  }
});
test('Heinrich: Auch wenn niemand mehr zuschlägt, bricht sein Herz ohne Bänder von selbst zu Ende', () => {
  const c = make('heinrich', { cards: ['klinge'], troops: [] }), b = c.enemies[0]!; b.hp = b.maxHp = 4000; let los = false, eigen = 0; lauf(c, 4000, S => { for (const s of S) { if (s.was === 'herzbruch') los = true; if (los && s.was === 'herzschlag') eigen += s.amount; } }); assert.ok(eigen > 0); assert.equal(c.over, 'sieg');
});
test('Geist im Glas: Er wächst, Schaden drückt ihn klein, die Flasche hält ihn genau so oft, wie sie soll', () => {
  let ein = 0, hin = 0, woge = 0; for (const seed of [3, 4, 5]) for (const cards of [STARK, ['klinge', 'funke'] as CardId[]]) {
    const c = make('geist', { seed, cards }), b = c.enemies[0]!; /* er heilt hier ständig, damit der Kampf lang genug läuft */ let gross = 0, drin = false, mal = 0, kaputt = false;
    lauf(c, 1500, S => { b.hp = b.maxHp; for (const s of S) {
      if (s.was === 'waechst') { assert.ok(!drin && !kaputt); assert.ok(s.wert! > gross && s.wert! <= 5); gross = s.wert!; }
      if (s.was === 'schrumpft') { assert.ok(!drin); assert.ok(s.wert! >= 1); gross = s.wert!; }
      if (s.was === 'eingesaugt') { assert.ok(!drin && !kaputt); drin = true; ein++; assert.equal(s.wert, ++mal); assert.ok(mal <= B.geist.haelt); }
      if (s.was === 'entkorkt' || s.was === 'zersprungen') { assert.ok(drin); drin = false; gross = s.tuer!; assert.equal(s.was === 'zersprungen', mal === B.geist.haelt); if (s.was === 'zersprungen') { kaputt = true; hin++; } }
      if (s.was === 'woge') { assert.ok(!drin); assert.equal(gross, 5); woge++; }
      if (s.kind === 'angriff') assert.ok(!drin, 'in der Flasche greift er nicht an');
    } });
  } assert.ok(ein > 3 && hin > 0 && woge > 0, `${ein} ${hin} ${woge}`);
});
test('Hans: jeder Stachel steckt irgendwo, Ketten reißen sie heraus, ganz kahl ist er schutzlos, dann wächst alles nach', () => {
  for (const o of [{}, { cards: ['klinge', 'funke', 'haut'] as CardId[] }]) {
    const c = zaeh(make('hans', o)), b = c.enemies[0]!, H = B.hans; let nackt = 0, kleid = 0, reiss = 0, salven = 0, liegt = false, dmg = b.dmg; const summe = (s: { stacheln?: object }) => Object.values(s.stacheln ?? {}).reduce((a: number, n) => a + (n as number), 0);
    lauf(c, 900, S => { let weg = 0; for (const [i, s] of S.entries()) {
      if (s.kind === 'chef' && s.stacheln) { const n = summe(s); assert.ok(n <= H.kleid && Object.values(s.stacheln).every(x => x >= 0)); if (c.troops.every(t => t.hp > 0) && !liegt) assert.ok(n > 0); }
      if (s.was === 'gespickt') { assert.ok(!liegt); assert.ok(s.wert! >= 1 && s.wert! <= H.salve); assert.ok((s.stacheln![s.wen ?? 'main'] ?? 0) >= s.wert!); }
      if (s.was === 'salve') { salven++; assert.equal(S[i + 1]?.kind, 'angriff'); }
      if (s.was === 'rausgerissen') { reiss++; weg += s.wert!; assert.ok(s.hits[0]!.dmg > 0); }
      if (s.was === 'igelnackt') { nackt++; assert.equal(summe(s), 0); liegt = true; dmg = b.dmg; }
      if (s.was === 'stachelkleid') { kleid++; assert.equal(s.stacheln!.er, H.kleid); assert.ok(b.dmg > dmg); liegt = false; }
      if (liegt) assert.ok(!(s.kind === 'angriff' && s.by === 'gegner'));
    } assert.ok(weg <= H.jeKette); });
    assert.ok(reiss > 10 && salven > 2 && nackt > 1 && kleid >= nackt - 1, `${reiss} ${salven} ${nackt} ${kleid}`);
  }
});
test('Nixe: Ketten ziehen sie an Land, wer nicht zieht, geht unter, und beides löst den Haken', () => {
  const c = zaeh(make('nixe')), b = c.enemies[0]!; let wo = -1, land = 0; lauf(c, 500, S => { for (const s of S) { if (s.kind !== 'chef') continue; assert.ok(s.wert! >= 0 && s.wert! <= 100);
    if (s.was === 'hakenwurf') { assert.equal(wo, -1, 'nie zwei Haken'); wo = s.wert!; assert.equal(wo, B.nixe.anfang); }
    if (s.was === 'zugruck') { assert.ok(s.wert! > wo); wo = s.wert!; } if (s.was === 'gegenzug') { assert.ok(s.wert! < wo && s.wert! >= wo - B.nixe.jeKette - 1); wo = s.wert!; }
    if (s.was === 'anland') { assert.equal(s.wert, 0); assert.equal(s.von, ++land); wo = -1; assert.ok(b.next >= c.t + B.nixe.liegt - 1e-6); } if (s.was === 'untergang') { assert.equal(s.wert, 100); wo = -1; } } }); assert.ok(land > 0);
  const d = make('nixe', { cards: ['schleif'], troops: [] }), e = d.enemies[0]!; e.maxHp = 1e6; e.hp = 5e5; const m = arten(d, 300); assert.ok(!m.has('anland') && m.get('untergang')!.some(s => s.amount! > 0));
});
test('Kater: er wettet auf deine längste Kette, mitgehalten macht ihn schutzlos, und tot gestellt hat er sich genau einmal', () => {
  let gewonnen = 0, kassiert = 0, auf = 0, erwischt = 0;
  for (const cards of [STARK, STARK.slice(0, 5), ['schleif']] as CardId[][]) for (let seed = 0; seed < 4; seed++) {
    const c = zaeh(make('kater', { seed, cards })), b = c.enemies[0]!, K = B.kater; if (seed < 2) b.hp = b.maxHp = 6000; let steht = 0, offen = 0, tot = 0;
    lauf(c, 400, S => { for (const s of S) {
      if (s.was === 'wette') { assert.equal(steht, 0); steht = offen = s.wert!; assert.equal(s.von, steht); assert.ok(steht >= K.mindestens && steht <= K.meistens); }
      if (s.was === 'mitgehalten') { assert.ok(s.wert! < offen && s.wert! > 0); offen = s.wert!; }
      if (s.was === 'verspielt') { assert.equal(s.von, steht); assert.ok(S.filter(x => x.by !== 'gegner' && x.i < s.i).length >= steht); assert.ok(s.hits[0]!.dmg > 0); steht = 0; gewonnen++; }
      if (s.was === 'kassiert') { assert.equal(s.wert, offen); assert.ok(S.some(x => x.i > s.i && x.kind === 'angriff')); steht = 0; kassiert++; }
      if (s.was === 'totgestellt') { assert.equal(++tot, 1); steht = 0; assert.ok(b.hp > 0 && b.hp <= Math.ceil(b.maxHp * K.rest) + 1); }
      if (s.was === 'aufgesprungen') { assert.equal(tot, 1); assert.ok(s.amount > 0); auf++; }
    } });
    if (c.over === 'sieg') { assert.equal(tot, 1); erwischt++; }
  }
  assert.ok(gewonnen && kassiert && auf && erwischt, `${gewonnen} ${kassiert} ${auf} ${erwischt}`);
});
test('Mausekönig: wache Köpfe fressen Glieder und schlafen ein, schlafen alle, kniet er schutzlos, danach fehlt ein Kopf', () => {
  const M = B.maus; for (const o of [{}, { cards: ['klinge', 'funke', 'haut', 'doppel'] as CardId[] }]) {
    const c = zaeh(make('maus', o)), b = c.enemies[0]!; let wach: number = M.koepfe, leben: number = M.koepfe, kniet = false, mal = 0, rudel = 0, geweckt = 0, dmg = b.dmg;
    lauf(c, 1500, S => { for (const [i, s] of S.entries()) {
      if (s.kind === 'chef') { assert.ok(s.wert! >= 0 && s.wert! <= s.von! && s.von! <= M.koepfe); }
      if (s.was === 'satt') { assert.ok(!kniet && s.tuer! >= 1 && s.tuer! <= M.jeKette); assert.equal(s.wert, wach -= s.tuer!); }
      if (s.was === 'erwacht') { geweckt++; assert.ok(!kniet && s.tuer! >= 1); assert.equal(s.wert, wach += s.tuer!); assert.ok(wach <= leben); }
      if (s.was === 'rudel') { rudel++; assert.ok(wach >= M.rudelAb); assert.equal(S[i + 1]?.kind, 'angriff'); }
      if (s.was === 'entthront') { assert.equal(wach, 0); kniet = true; dmg = b.dmg; }
      if (s.was === 'gekroent') { assert.ok(kniet); kniet = false; mal++; assert.equal(s.von, leben = Math.max(M.bleiben, leben - 1)); assert.equal(s.wert, wach = leben); assert.ok(b.dmg > dmg); }
      if (kniet) assert.notEqual(s.kind, 'angriff');
    } });
    assert.ok((mal > 0 || o.cards) /* vier Karten machen nicht alle auf einmal satt */ && rudel > 2 && geweckt > 2, `${mal} ${rudel} ${geweckt}`);
  }
});
test('Mausekönig: Ein Glied trifft einen wachen Kopf kaum, ohne Krone trifft es am härtesten', () => {
  const c = zaeh(make('maus', { troops: [], cards: ['klinge'] })), M = B.maus; let kniet = false; const frisst: number[] = [], knie: number[] = [];
  lauf(c, 900, S => { for (const s of S) { if (s.was === 'entthront') kniet = true; if (s.was === 'gekroent') kniet = false; if (s.kind === 'schlag' && !s.krit && s.hits[0]) (kniet ? knie : frisst).push(s.hits[0].dmg); } });
  if (knie.length) assert.ok(Math.min(...knie) > Math.min(...frisst) * M.auf / M.bissen * .7); assert.ok(frisst.length > 20);
});
test('Einhorn: Ketten drängen es in die Birken, solange es steckt sitzt jeder Speer tiefer, ohne Birken rennt es nur vorbei', () => {
  for (const o of [{}, { cards: ['klinge', 'funke', 'haut'] as CardId[] }]) {
    const c = zaeh(make('einhorn', o)), b = c.enemies[0]!, E = B.einhorn; let birken: number = E.birken, tief = 0, rennt = false, steckt = false, vorbei = 0; const dmg = b.dmg;
    lauf(c, 1200, S => { for (const [i, s] of S.entries()) {
      if (steckt) assert.ok(!(s.kind === 'angriff' && s.by === 'gegner'), 'festgerannt greift es nicht an'); if (s.kind !== 'chef') continue; assert.ok(s.wert! >= 0 && s.wert! <= 100);
      if (s.was === 'anlauf') { assert.ok(!rennt && !steckt); assert.equal(s.wert, 0); rennt = true; }
      if (s.was === 'abgedraengt') assert.ok(rennt && s.wert! < 100);
      if (s.was === 'sturmlauf') { assert.ok(rennt); rennt = false; assert.equal(S[i + 1]?.kind, 'angriff'); }
      if (s.was === 'verrannt') { assert.ok(rennt && birken > 0); rennt = false; steckt = true; }
      if (s.was === 'speertief') { assert.ok(steckt); assert.equal(s.tuer, ++tief); assert.ok(tief <= E.speere && s.hits[0]!.dmg > 0); }
      if (s.was === 'losgerissen') { assert.ok(steckt); steckt = false; assert.equal(s.von, --birken); }
      if (s.was === 'vorbei') { assert.ok(rennt && !birken); rennt = false; vorbei++; }
    } }); assert.ok(birken === 0 && tief === E.speere && vorbei > 0 && b.dmg > dmg, `${birken} ${tief} ${vorbei}`);
  }
});
test('Tänzerin: sie wird mit jeder Drehung schneller, fällt nur auf der Spitze, und je schneller, desto tiefer', () => {
  let faelle = 0, reigen = 0; const tiefe = new Map<number, number>();
  for (const cards of [STARK, STARK.slice(0, 5), ['schleif']] as CardId[][]) for (let seed = 0; seed < 4; seed++) {
    const c = zaeh(make('taenzerin', { seed, cards }), 1e6), T = B.taenzerin; let v = 0, steht = false, fehlt = 0, liegt = false, n = 0;
    lauf(c, 400, S => { if (liegt) assert.ok(!S.some(s => s.kind === 'angriff')); for (const s of S) {
      if (s.was === 'aufspitze') { assert.ok(!steht && !liegt); steht = true; fehlt = s.wert!; assert.ok(fehlt >= T.mindestens); }
      if (s.was === 'dreht') { assert.ok(steht); steht = false; assert.equal(s.von, Math.min(T.max, v + 1)); v = s.von!; }
      if (s.was === 'strauchelt') { assert.ok(steht && s.wert! > 0 && s.wert! < fehlt); fehlt = s.wert!; }
      if (s.was === 'gestuerzt') { assert.ok(steht); assert.equal(s.wert, v); assert.equal(s.tuer, ++n); tiefe.set(v, s.hits[0]!.dmg); steht = false; liegt = true; v = 0; faelle++; }
      if (s.was === 'hochgerissen') { assert.ok(liegt); liegt = false; v = s.von!; assert.equal(v, Math.min(T.max, n)); }
      if (s.was === 'wirbeltanz') { assert.equal(v, T.max); assert.ok(S.filter(x => x.i > s.i && x.kind === 'angriff').length >= 1); reigen++; }
    } });
  }
  const T = [...tiefe].sort((a, b) => a[0] - b[0]); assert.ok(T.length > 2 && T.every((x, i) => !i || x[1] > T[i - 1]![1]), JSON.stringify(T)); assert.ok(faelle && reigen, `${faelle} ${reigen}`);
});
test('Schwestern: Lange Ketten erzwingen den Tausch, beim dritten reißt die Ranke, getrennt schlagen sie nicht und stecken am meisten ein', () => {
  const W = B.schwestern; for (const o of [{}, { cards: ['klinge', 'funke', 'haut'] as CardId[] }]) {
    const c = zaeh(make('schwestern', o)), b = c.enemies[0]!; let vorn = 0, wickel = 0, halt: number = W.kette, los = false, riss = 0, getauscht = 0, reigen = 0, wankt = 0, dmg = b.dmg;
    lauf(c, 900, S => { for (const [i, s] of S.entries()) {
      if (los) assert.ok(!(s.kind === 'angriff' && s.by === 'gegner'), 'getrennt greifen sie nicht an'); if (s.kind !== 'chef') continue;
      if (s.was === 'wankt') { wankt++; assert.equal(s.wert, --halt); assert.ok(halt >= W.mindestens); assert.equal(s.von, vorn); }
      if (s.was === 'getauscht' || s.was === 'rankeriss') { assert.ok(!los); assert.equal(s.von, vorn = 1 - vorn); assert.equal(s.tuer, ++wickel); assert.ok(S.filter(x => x.by !== 'gegner' && x.kind !== 'chef' && x.i < s.i).length >= halt); halt = W.kette; if (s.was === 'getauscht') { getauscht++; assert.ok(wickel < W.wickel); } else { riss++; assert.equal(wickel, W.wickel); los = true; dmg = b.dmg; } }
      if (s.was === 'reigen') { reigen++; assert.ok(!los); assert.equal(s.von, vorn = 1 - vorn); assert.equal(s.tuer, wickel = Math.max(0, wickel - 1)); assert.equal(s.wert, halt = Math.min(W.kette, halt + W.faengt)); assert.equal(S.slice(i + 1).filter(x => x.kind === 'angriff' && x.by === 'gegner').length, 2); }
      if (s.was === 'verbunden') { assert.ok(los); los = false; assert.equal(s.von, vorn = 1 - vorn); assert.equal(s.tuer, wickel = 0); halt = W.kette; assert.ok(b.dmg > dmg); }
    } }); assert.ok(wankt > 0 && getauscht > 0 && (o.cards ? reigen : riss) > 0 /* starke Ketten lassen ihnen keine Zeit für den Reigen */, `${riss} ${getauscht} ${reigen} ${wankt}`);
  }
  assert.ok(W.los > W.auf && W.auf > W.zu);
});
test('Froschkönig: Die Kugel wird nur schwerer, bis sie einen von beiden begräbt, deine Ketten stoßen sie zu ihm zurück', () => {
  let ihn = 0, dich = 0; const K = B.froschkoenig;
  for (const cards of [STARK, STARK.slice(0, 4), ['schleif']] as CardId[][]) for (let seed = 0; seed < 3; seed++) {
    const c = zaeh(make('froschkoenig', { seed, cards, troops: cards.length > 1 ? DREI : [] })), b = c.enemies[0]!, dmg = b.dmg; let dort = true, wert = 0, voll = false;
    lauf(c, 500, S => { for (const [i, s] of S.entries()) {
      if (s.kind !== 'chef') continue; assert.ok(s.wert! >= wert && s.wert! <= 100, `${s.was} ${wert} ${s.wert}`); wert = s.wert!; assert.ok(s.von === 0 || s.von === 1);
      if (s.was === 'kugelzu') { assert.ok(dort && s.von === 0); dort = false; }
      if (s.was === 'kugelweg') { assert.ok(!dort && s.von === 1); assert.ok(S.some(x => x.by !== 'gegner' && x.kind !== 'chef' && x.i < s.i)); dort = true; voll = false; }
      if (s.was === 'kugelvoll') { assert.equal(s.von, 0); assert.equal(s.wert, 100); dort = false; voll = true; }
      if (s.was === 'kugelsturz') { assert.ok(dort && s.von === 1); assert.ok(s.hits[0]!.dmg > 0); assert.ok(b.next >= c.t + K.baff - 1e-6); wert = 0; ihn++; }
      if (s.was === 'kugelgrab') { assert.ok(voll); assert.equal(S[i + 1]?.kind, 'angriff'); dort = true; voll = false; wert = 0; dich++; }
    } assert.equal(b.dmg, dmg, 'seine Wucht ändert sich nur im Hieb'); });
  }
  assert.ok(ihn > 3 && dich > 0, `${ihn} ${dich}`);
});
test('Menschenfresser: erst die Hand, dann der Stiefel, dann das Gesicht, und wer zu langsam ist, wird gepackt oder überschritten', () => {
  let sturz = 0, schritt = 0, griff = 0; const K = B.menschenfresser;
  for (const cards of [STARK, STARK.slice(0, 4), ['schleif']] as CardId[][]) for (let seed = 0; seed < 3; seed++) {
    const c = zaeh(make('menschenfresser', { seed, cards, troops: cards.length > 1 ? DREI : [] })), b = c.enemies[0]!, dmg = b.dmg; let teil = 0, wert = 0;
    lauf(c, 500, S => { for (const [i, s] of S.entries()) {
      if (s.kind !== 'chef') continue; assert.ok(s.wert! >= 0 && s.wert! <= 100);
      if (s.was === 'teilweh') { assert.equal(s.von, teil); assert.ok(teil < 2 && s.wert! > wert); wert = s.wert!; continue; }
      if (s.was === 'handweg') { assert.ok(teil === 0 && s.von === 1); assert.ok(S.some(x => x.by !== 'gegner' && x.kind !== 'chef' && x.i < s.i)); }
      if (s.was === 'stiefelweg') { assert.ok(teil === 1 && s.von === 2); assert.ok(s.hits[0]!.dmg > 0); assert.ok(b.next >= c.t + K.baff - 1e-6); sturz++; }
      if (s.was === 'augezu') assert.ok(teil === 2 && s.von === 0);
      if (s.was === 'gepackt') { assert.ok(teil === 0 && s.von === 0); assert.equal(S[i + 1]?.kind, 'angriff'); griff++; continue; }
      if (s.was === 'siebenmeilen') { assert.ok(teil === 1 && s.von === 0); assert.equal(S[i + 1]?.kind, 'angriff'); schritt++; }
      teil = s.von!; wert = 0;
    } assert.equal(b.dmg, dmg, 'seine Wucht ändert sich nur im Hieb'); });
  }
  assert.ok(sturz > 3 && schritt > 0 && griff > 0, `${sturz} ${schritt} ${griff}`);
});
test('Frau des Fischers: Jede Kette füttert ihren Wunsch, drei Kronen machen sie am stärksten, der vierte Wunsch nimmt ihr alles', () => {
  const I = B.ilsebill; for (const o of [{}, { cards: ['klinge', 'funke', 'haut'] as CardId[] }]) {
    const c = zaeh(make('ilsebill', o)), b = c.enemies[0]!; let kronen = 1, liegt = false, faelle = 0, dmg = b.dmg;
    lauf(c, 900, S => { for (const s of S) {
      if (liegt && s.kind === 'angriff') assert.notEqual(s.by, 'gegner', 'ohne Krone schlägt sie nicht zu'); if (s.kind !== 'chef') continue; assert.ok(s.wert! >= 0 && s.wert! <= 100);
      if (s.was === 'giert') { assert.ok(!liegt && s.wert! >= I.stufe); assert.equal(s.von, kronen); }
      if (s.was === 'wunsch') { assert.ok(!liegt); assert.equal(s.von, ++kronen); assert.ok(kronen <= 3); assert.equal(s.wert, 0); }
      if (s.was === 'zuviel') { assert.equal(kronen, 3); assert.equal(s.tuer, ++faelle); assert.ok(s.hits[0]!.dmg > 0); kronen = 0; liegt = true; }
      if (s.was === 'vonvorn') { assert.ok(liegt); liegt = false; kronen = 1; assert.ok(b.dmg > dmg); dmg = b.dmg; }
    } });
    assert.ok(faelle > 1, `${faelle}`);
  }
});
test('Machandelvogel: Jede neue Art von Glied entzündet je Strophe eine Feder, sechs lassen ihn abstürzen, sonst fällt der Mühlstein', () => {
  const M = B.machandel; let sterne = 0, stuerze = 0;
  for (const o of [{}, { troops: [], cards: [] as CardId[] }]) {
    const c = zaeh(make('machandel', o)), b = c.enemies[0]!; let strophe = 0, brennt = 0, frei = 0, neu = 0; const dmg = b.dmg;
    lauf(c, 1500, S => { for (const [i, s] of S.entries()) {
      if (c.t < frei - 1e-6 && s.kind !== 'chef') assert.ok(!(s.kind === 'angriff' && s.by === 'gegner'), 'am Boden greift er nicht an'); if (s.kind !== 'chef') continue; assert.ok(s.von! >= 0 && s.von! <= M.federn);
      if (s.was === 'strophe') { assert.equal(s.wert, strophe + 1); strophe++; neu = 0; assert.equal(s.von, brennt); }
      if (s.was === 'federbrand') { assert.ok(strophe > 0 && s.wert! > 0); neu += s.wert!; assert.ok(neu <= M.jeStrophe); assert.equal(s.von, brennt += s.wert!); }
      if (s.was === 'absturz') { assert.ok(strophe > 0 && s.hits[0]!.dmg > 0); stuerze++; strophe = brennt = 0; frei = c.t + M.liegt; }
      if (s.was === 'muehlstein') { assert.equal(strophe, M.strophen); sterne++; strophe = 0; brennt = s.von!; assert.ok(brennt <= M.restMax); assert.equal(S[i + 1]?.kind, 'angriff'); assert.equal(S[i + 2]?.kind, 'angriff'); }
    } }); assert.equal(b.dmg, dmg);
  }
  assert.ok(sterne > 0 && stuerze > 3, `${sterne} ${stuerze}`);
});
