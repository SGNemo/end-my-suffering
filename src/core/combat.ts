/**
 * Kampflogik ohne Grafik. Der Kampf besteht aus Anstößen (Impulse): ein normaler Angriff, ein Treffer
 * gegen den Main, der Takt der Blutung oder ein Klick. Jeder Anstoß löst eine Kette von Schritten aus.
 * Die Darstellung spielt die Schritte nur ab, die Simulation zählt sie nur.
 */
import { B, CARDS, ENEMIES, TROOPS } from './data.ts';
import type { CardId, EnemyId, TroopId } from './data.ts';
import { Rng } from './rng.ts';

export type Source = 'main' | 'takt' | 'gegner' | CardId | TroopId;
export type StepKind =
  | 'schlag' | 'biss' | 'blitz' | 'blutung' | 'platzen' | 'sprung' | 'takt' | 'heilung' | 'schild'
  | 'ladung' | 'scherben' | 'angriff' | 'ruf';

export interface EnemyState {
  uid: number; id: EnemyId; slot: number; hp: number; maxHp: number; dmg: number;
  bleed: number; hits: number; next: number; safe: boolean; armor: number;
}
export interface TroopState { id: TroopId; hp: number; maxHp: number; next: number; }

/** Wirkung auf eine Figur, mit den Werten NACH dem Schritt. */
export interface Hit { uid: number; dmg: number; hp: number; bleed: number; dead: boolean; }
export interface Step {
  i: number; parent: number; kind: StepKind; by: Source;
  /** Wer sich dabei bewegt. */
  actor: 'main' | TroopId | number | null;
  hits: Hit[];
  /** Karten, die in diesen Schlag hineinwirken (Donnergroll, Schwerer Schild, Offene Adern). */
  mods: CardId[];
  amount: number;
  main: { hp: number; shield: number; charge: number };
  troop?: { id: TroopId; dmg: number; hp: number };
  onMain?: { dmg: number; blocked: number; broke: boolean; guarded: boolean };
  spawned?: EnemyState[];
  phase?: number;
}
export interface Impulse { dt: number; t: number; cause: 'main' | 'klick' | 'trupp' | 'gegner' | 'takt' | 'ruf'; steps: Step[]; }

export interface Setup {
  hp: number; maxHp: number; cards: CardId[]; troops: { id: TroopId; hp: number }[];
  enemies: EnemyId[]; tier: number; seed: number; boss?: boolean; axt?: number;
}
interface Ev {
  step: Step; hits: number[]; bleeds: number[]; bolts: number[]; deaths: { uid: number; slot: number; bleed: number }[];
  heal: number; over: number; shield: number; broke: boolean; mainHitBy: number | null; bleedDmg: number;
}

export class Combat {
  t = 0; hp: number; maxHp: number; shield = 0; charge = 0;
  enemies: EnemyState[] = []; troops: TroopState[] = [];
  cards: CardId[]; rng: Rng; tier: number; boss: boolean; phase = 1; axt: number;
  nextMain = 1.2; nextTick = B.bleedTick; nextCall = Infinity; clickReady = 0;
  totalHits = 0; onMainCount = 0; lastCard: CardId | null = null;
  over: 'sieg' | 'niederlage' | null = null;
  killer = ''; longest: Step[] = []; damageBy: Partial<Record<Source, number>> = {}; triggers: Partial<Record<Source, number>> = {};
  private uid = 1; private steps: Step[] = []; private queue: Ev[] = []; private used = new Set<string>();

  constructor(s: Setup) {
    this.hp = s.hp; this.maxHp = s.maxHp; this.cards = s.cards.slice(); this.rng = new Rng(s.seed);
    this.tier = s.tier; this.boss = !!s.boss; this.axt = s.axt ?? 0;
    for (const x of s.troops) {
      const d = TROOPS[x.id];
      this.troops.push({ id: x.id, hp: x.hp, maxHp: d.hp, next: d.every ? d.every * this.rng.range(.35, .8) : Infinity });
    }
    s.enemies.forEach((id, i) => this.spawn(id, i));
    if (this.boss) for (const e of this.enemies) if (e.id === 'gloeckner') { e.safe = true; e.armor = 0; }
    if (s.enemies.includes('irrlichtG')) this.nextCall = 6;
  }

  has(c: CardId): boolean { return this.cards.includes(c); }
  alive(): EnemyState[] { return this.enemies.filter(e => e.hp > 0); }
  targets(): EnemyState[] { return this.alive().filter(e => !e.safe).sort((a, b) => a.slot - b.slot); }
  enemy(uid: number): EnemyState { return this.enemies.find(e => e.uid === uid)!; }
  troop(id: TroopId): TroopState | undefined { return this.troops.find(x => x.id === id && x.hp > 0); }

  private spawn(id: EnemyId, slot: number, weak = 1): EnemyState {
    const d = ENEMIES[id], k = B.tierHp[this.tier]!, hp = Math.round(d.hp * k * weak);
    const e: EnemyState = { uid: this.uid++, id, slot, hp, maxHp: hp, dmg: d.dmg * B.tierDmg[this.tier]!, bleed: 0, hits: 0,
      next: this.t + d.every * this.rng.range(.6, 1.05) + .4 * slot, safe: false, armor: d.armor ?? 0 };
    this.enemies.push(e);
    return e;
  }

  // ---------- Ablauf ----------
  /** Wann passiert das Nächste? */
  peek(): number {
    let t = Math.min(this.nextMain, this.nextCall);
    if (this.alive().some(e => e.bleed > 0)) t = Math.min(t, this.nextTick);
    for (const x of this.troops) if (x.hp > 0) t = Math.min(t, x.next);
    for (const e of this.alive()) t = Math.min(t, e.next);
    return Math.max(t, this.t);
  }
  canClickAt(t: number): boolean { return !this.over && t >= this.clickReady; }
  canClick(): boolean { return this.canClickAt(this.t); }

  /** Freiwilliger Eingriff: sofort ein Extraschlag. */
  click(at = this.t): Impulse | null {
    this.t = Math.max(this.t, at);
    if (!this.canClick()) return null;
    this.clickReady = this.t + B.clickEvery;
    return this.run('klick', 0, () => this.mainStrike('main', -1));
  }

  next(): Impulse | null {
    if (this.over) return null;
    const at = this.peek(), dt = at - this.t; this.t = at;
    if (this.nextCall <= at) return this.run('ruf', dt, () => this.call());
    if (this.nextTick <= at && this.alive().some(e => e.bleed > 0)) {
      this.nextTick = at + B.bleedTick;
      return this.run('takt', dt, () => this.tick());
    }
    if (this.nextMain <= at) { this.nextMain = at + B.mainEvery; return this.run('main', dt, () => this.mainStrike('main', -1)); }
    for (const x of this.troops) if (x.hp > 0 && x.next <= at) {
      x.next = at + TROOPS[x.id].every;
      return this.run('trupp', dt, () => this.troopAct(x.id, -1, null));
    }
    const e = this.alive().find(q => q.next <= at)!;
    if (this.phase === 2 && e.id === 'gloeckner') e.dmg *= B.zorn; // Er wird wütender, Aussitzen lohnt nicht.
    e.next = at + ENEMIES[e.id].every * (this.phase === 2 && e.id === 'gloeckner' ? .82 : 1) * this.rng.range(.93, 1.07);
    return this.run('gegner', dt, () => this.attack(e));
  }

  private run(cause: Impulse['cause'], dt: number, start: () => void): Impulse {
    this.steps = []; this.queue = []; this.used.clear();
    const hadBleed = this.alive().some(e => e.bleed > 0);
    start();
    while (this.queue.length && this.steps.length < B.maxReactions && this.hp > 0) this.react(this.queue.shift()!);
    if (!hadBleed && this.alive().some(e => e.bleed > 0)) this.nextTick = this.t + B.bleedTick;
    const imp = { dt, t: this.t, cause, steps: this.steps };
    if (this.steps.length > this.longest.length) this.longest = this.steps;
    this.finish(imp);
    return imp;
  }

  private finish(imp: Impulse): void {
    if (this.hp <= 0) { this.over = 'niederlage'; return; }
    const g = this.enemies.find(e => e.id === 'gloeckner' && e.hp > 0);
    if (g && this.phase === 1 && !this.alive().some(e => e.uid !== g.uid)) {
      this.phase = 2; g.safe = false; g.armor = ENEMIES.gloeckner.armor!; this.nextCall = this.t + 7; g.next = this.t + 2.5;
      const ev = this.ev('ruf', 'gegner', g.uid, -1); ev.step.phase = 2; imp.steps.push(ev.step);
    }
    // Ein Anführer ohne Leben nimmt seine Helfer mit.
    if (this.enemies.some(e => e.hp <= 0 && (e.id === 'gloeckner' || e.id === 'irrlichtG' || e.id === 'wolfG'))) for (const e of this.enemies) e.hp = Math.min(e.hp, 0);
    if (!this.alive().length) this.over = 'sieg';
  }

  // ---------- Bausteine ----------
  private ev(kind: StepKind, by: Source, actor: Step['actor'], parent: number): Ev {
    const step: Step = { i: this.steps.length, parent, kind, by, actor, hits: [], mods: [], amount: 0, main: { hp: this.hp, shield: this.shield, charge: this.charge } };
    return { step, hits: [], bleeds: [], bolts: [], deaths: [], heal: 0, over: 0, shield: 0, broke: false, mainHitBy: null, bleedDmg: 0 };
  }
  private push(ev: Ev): void {
    ev.step.i = this.steps.length; ev.step.main = { hp: Math.max(0, this.hp), shield: this.shield, charge: this.charge };
    this.steps.push(ev.step); this.queue.push(ev);
    this.triggers[ev.step.by] = (this.triggers[ev.step.by] ?? 0) + 1;
    if (ev.step.by in CARDS && ev.step.by !== 'schwer') this.lastCard = ev.step.by as CardId;
  }
  private hurt(ev: Ev, e: EnemyState, dmg: number, physical: boolean): void {
    if (e.hp <= 0) return;
    if (physical) dmg = Math.max(1, dmg - e.armor);
    dmg = Math.max(1, Math.round(dmg));
    const real = Math.min(dmg, e.hp);
    this.damageBy[ev.step.by] = (this.damageBy[ev.step.by] ?? 0) + real;
    e.hp -= real;
    ev.step.hits.push({ uid: e.uid, dmg, hp: e.hp, bleed: e.bleed, dead: e.hp <= 0 });
    ev.step.amount += dmg;
    if (e.hp <= 0) ev.deaths.push({ uid: e.uid, slot: e.slot, bleed: e.bleed });
  }
  private strike(kind: StepKind, by: Source, actor: Step['actor'], parent: number, on: { e: EnemyState; dmg: number }[], mods: CardId[] = []): void {
    const ev = this.ev(kind, by, actor, parent); ev.step.mods = mods;
    for (const { e, dmg } of on) {
      if (e.hp <= 0) continue;
      e.hits++; this.totalHits++;
      if (e.hp > 0) ev.hits.push(e.uid);
      this.hurt(ev, e, dmg, true);
    }
    if (ev.step.hits.length) this.push(ev);
  }
  private mainStrike(by: Source, parent: number, focus?: EnemyState): void {
    const ts = this.targets(); if (!ts.length) return;
    const a = focus && focus.hp > 0 && !focus.safe ? focus : ts[0]!;
    const b = ts.filter(e => e !== a).sort((x, y) => Math.abs(x.slot - a.slot) - Math.abs(y.slot - a.slot))[0];
    let d = B.mainDmg + this.axt; const mods: CardId[] = [];
    if (this.charge > 0) { d += this.charge; this.charge = 0; mods.push('groll'); }
    if (this.has('schwer') && this.shield > 0) { d += this.shield * B.schwer; mods.push('schwer'); }
    this.strike('schlag', by, 'main', parent, b ? [{ e: a, dmg: d }, { e: b, dmg: d * B.cleave }] : [{ e: a, dmg: d }], mods);
  }
  private bolt(by: Source, actor: Step['actor'], parent: number, on: EnemyState[], dmg: number): void {
    const ev = this.ev('blitz', by, actor, parent);
    for (const e of on) {
      if (e.hp <= 0 || e.safe) continue;
      ev.bolts.push(e.uid); this.hurt(ev, e, dmg * (ENEMIES[e.id].boltRes ?? 1), false);
    }
    if (ev.step.hits.length) this.push(ev);
  }
  private bleed(kind: StepKind, by: Source, actor: Step['actor'], parent: number, on: { e: EnemyState; n: number }[]): void {
    const ev = this.ev(kind, by, actor, parent);
    for (const { e, n } of on) {
      if (e.hp <= 0 || e.safe) continue;
      const deep = this.has('adern') && e.bleed > 0;
      if (deep && !ev.step.mods.includes('adern')) ev.step.mods.push('adern');
      e.bleed = this.has('adern') ? e.bleed + n + (deep ? 1 : 0) : Math.max(e.bleed, Math.min(B.bleedCap, e.bleed + n));
      ev.bleeds.push(e.uid);
      ev.step.hits.push({ uid: e.uid, dmg: 0, hp: e.hp, bleed: e.bleed, dead: false });
    }
    if (ev.bleeds.length) this.push(ev);
  }
  private heal(by: Source, parent: number, n: number): void {
    n = Math.max(1, Math.round(n));
    const ev = this.ev('heilung', by, 'main', parent), real = Math.min(n, this.maxHp - this.hp);
    this.hp += real; ev.heal = n; ev.over = n - real; ev.step.amount = n; this.push(ev);
  }
  private gainShield(by: Source, actor: Step['actor'], parent: number, n: number): void {
    const ev = this.ev('schild', by, actor, parent); n = Math.max(1, Math.round(n));
    this.shield = Math.min(B.shieldCap, this.shield + n); ev.shield = n; ev.step.amount = n; this.push(ev);
  }
  private tick(): void {
    const ev = this.ev('takt', 'takt', null, -1);
    for (const e of this.alive()) if (e.bleed > 0) {
      const d = e.bleed * B.bleedDmg * (ENEMIES[e.id].bleedRes ?? 1);
      ev.bleedDmg += Math.min(d, e.hp); this.hurt(ev, e, d, false);
    }
    if (ev.step.hits.length) this.push(ev);
  }
  private call(): void {
    const free = [0, 1, 2, 3, 4].filter(s => !this.alive().some(e => e.slot === s)), rats = this.alive().filter(e => e.id === 'ratte').length;
    const g = this.alive().find(e => e.id === 'gloeckner' || e.id === 'irrlichtG');
    this.nextCall = this.t + (g?.id === 'irrlichtG' ? 7 : 7.5);
    if (!g || rats >= 2 || !free.length) return;
    const ev = this.ev('ruf', 'gegner', g.uid, -1);
    const e = this.spawn('ratte', free[0]!, .8); ev.step.spawned = [{ ...e }]; this.push(ev);
  }

  /** Eine Truppe handelt: von selbst (focus null) oder weil die Kette sie auslöst. */
  private troopAct(id: TroopId, parent: number, focus: EnemyState | null): void {
    const ts = this.targets(), e = focus ?? ts[0]; if (!e) return;
    if (id === 'egel') {
      this.strike('biss', 'egel', 'egel', parent, [{ e, dmg: B.egel }]);
      if (e.hp > 0) this.bleed('blutung', 'egel', null, this.steps.length - 1, [{ e, n: 1 }]);
    } else if (id === 'priesterin') this.bolt('priesterin', 'priesterin', parent, [focus ?? this.rng.pick(ts)], B.priestBolt);
    else if (id === 'knecht') this.strike('schlag', 'knecht', 'knecht', parent, [{ e, dmg: B.knecht }]);
    else if (id === 'wolf') this.strike('biss', 'wolf', 'wolf', parent, [{ e, dmg: B.wolf }]);
    else if (id === 'irrlicht') this.repeat(parent);
  }
  /** Das Irrlicht wiederholt die letzte Karte auf den vordersten Gegner. */
  private repeat(parent: number): void {
    const ts = this.targets(), e = ts[0], c = this.lastCard ?? this.cards[0]; if (!e || !c) return;
    const me = 'irrlicht' as const, last = c;
    if (c === 'klinge' || c === 'wunde' || c === 'adern' || c === 'ansteckung') this.bleed('blutung', me, me, parent, ts.slice(0, 2).map(q => ({ e: q, n: 1 })));
    else if (c === 'gewitter' || c === 'funke' || c === 'funkenpanzer' || c === 'groll') this.bolt(me, me, parent, [e], B.boltDmg);
    else if (c === 'himmel') this.bolt(me, me, parent, ts.some(q => q.bleed) ? ts.filter(q => q.bleed) : [e], B.himmel);
    else if (c === 'henker') { const q = ts.slice().sort((a, b) => b.bleed - a.bleed)[0]!; if (q.bleed) this.burst(me, parent, q); else this.bolt(me, me, parent, [e], B.boltDmg); }
    else if (c === 'durst' || c === 'ernte') this.heal(me, parent, B.ernte);
    else if (c === 'haut' || c === 'ueberfluss' || c === 'schwer') this.gainShield(me, me, parent, B.haut);
    else if (c === 'scherben') this.shards(me, parent);
    else this.mainStrike(me, parent);
    this.lastCard = last;
  }
  private burst(by: Source, parent: number, e: EnemyState): void {
    const ev = this.ev('platzen', by, by === 'irrlicht' ? 'irrlicht' : null, parent), d = e.bleed * B.burstPerStack * (ENEMIES[e.id].bleedRes ?? 1);
    e.bleed = 0; ev.bleedDmg = Math.min(d, e.hp); this.hurt(ev, e, d, false); this.push(ev);
  }
  private shards(by: Source, parent: number): void {
    const ev = this.ev('scherben', by, by === 'irrlicht' ? 'irrlicht' : 'main', parent);
    for (const e of this.targets()) this.hurt(ev, e, B.scherben, false);
    if (ev.step.hits.length) this.push(ev);
  }
  private attack(e: EnemyState): void {
    const ev = this.ev('angriff', 'gegner', e.uid, -1), living = this.troops.filter(x => x.hp > 0);
    const dmg = Math.max(1, Math.round(e.dmg * this.rng.range(.85, 1.15)));
    if (living.length && this.rng.chance(B.troopTarget)) {
      const x = this.rng.pick(living); x.hp = Math.max(0, x.hp - dmg);
      ev.step.troop = { id: x.id, dmg, hp: x.hp }; ev.step.amount = dmg; this.push(ev); return;
    }
    this.onMainCount++;
    const toad = this.troop('kroete');
    if (toad && this.onMainCount % 3 === 0) {
      toad.hp = Math.max(0, toad.hp - Math.ceil(dmg * .6));
      ev.step.troop = { id: 'kroete', dmg: Math.ceil(dmg * .6), hp: toad.hp }; ev.step.onMain = { dmg: 0, blocked: 0, broke: false, guarded: true };
    } else {
      const had = this.shield, blocked = Math.min(this.shield, dmg); this.shield -= blocked; this.hp -= dmg - blocked;
      ev.broke = had > 0 && this.shield === 0; ev.step.onMain = { dmg: dmg - blocked, blocked, broke: ev.broke, guarded: false };
      if (this.hp <= 0) this.killer = ENEMIES[e.id].name;
    }
    ev.step.amount = dmg; ev.mainHitBy = e.uid; this.push(ev);
  }

  // ---------- Kettenreaktionen ----------
  /** Einmal je Anstoß und Gegner (bzw. je Anstoß, wenn es den Main betrifft). */
  private once(k: Source, uid = 0): boolean {
    const key = `${k}:${uid}`; if (this.used.has(key)) return false; this.used.add(key); return true;
  }
  private fresh(k: Source, uids: number[]): EnemyState[] {
    return uids.map(u => this.enemy(u)).filter(e => e.hp > 0 && !e.safe && !this.used.has(`${k}:${e.uid}`));
  }
  private mark(k: Source, es: EnemyState[]): EnemyState[] { for (const e of es) this.used.add(`${k}:${e.uid}`); return es; }

  private react(ev: Ev): void {
    const p = ev.step.i;
    if (ev.hits.length) {
      let from = p;
      if (this.has('klinge')) {
        const on = this.mark('klinge', this.fresh('klinge', ev.hits));
        if (on.length) { this.bleed('blutung', 'klinge', null, p, on.map(e => ({ e, n: 1 }))); from = this.steps.length - 1; }
      }
      if (this.has('himmel') && ev.hits.some(u => this.enemy(u).bleed > 0)) {
        const on = this.mark('himmel', this.fresh('himmel', this.targets().filter(e => e.bleed > 0).map(e => e.uid)));
        if (on.length) this.bolt('himmel', null, from, on, B.himmel);
      }
      if (this.has('henker')) for (const u of ev.hits) {
        const e = this.enemy(u);
        if (e.hp > 0 && e.bleed > 0 && e.hits >= 5 && this.once('henker', u)) { e.hits = 0; this.burst('henker', p, e); }
      }
      if (this.has('gewitter') && this.totalHits >= 3) {
        this.totalHits %= 3;
        const e = this.fresh('gewitter', ev.hits)[0] ?? this.targets()[0];
        if (e && this.once('gewitter')) this.bolt('gewitter', null, p, [e], B.boltDmg);
      }
    }
    if (ev.bleeds.length && this.troop('knecht')) {
      const e = this.fresh('knecht', ev.bleeds).find(q => q.bleed >= 5);
      if (e && this.once('knecht')) this.troopAct('knecht', p, e);
    }
    if (ev.bolts.length) {
      if (this.troop('priesterin') && ev.step.by !== 'priesterin') {
        const on = this.mark('priesterin', this.fresh('priesterin', ev.bolts));
        if (on.length) this.bolt('priesterin', 'priesterin', p, on, B.priestBolt);
      }
      if (this.has('wunde')) {
        const on = this.mark('wunde', this.fresh('wunde', ev.bolts));
        if (on.length) this.bleed('blutung', 'wunde', null, p, on.map(e => ({ e, n: 1 })));
      }
      if (this.has('groll') && this.charge < B.grollCap && this.once('groll')) {
        const c = this.ev('ladung', 'groll', 'main', p), n = B.grollPer * ev.bolts.length;
        this.charge = Math.min(B.grollCap, this.charge + n); c.step.amount = n; this.push(c);
      }
    }
    if (ev.bleedDmg > 0 && this.has('durst') && this.once('durst')) this.heal('durst', p, ev.bleedDmg * B.durst);
    if (ev.heal > 0) {
      if (ev.over > 0 && this.has('ueberfluss') && this.once('ueberfluss')) this.gainShield('ueberfluss', 'main', p, ev.over * B.ueberfluss);
      if (this.troop('egel') && this.targets().length && this.once('egel')) this.troopAct('egel', p, null);
    }
    if (ev.mainHitBy !== null) {
      if (this.has('haut') && this.once('haut')) this.gainShield('haut', 'main', p, B.haut);
      if (this.has('vergeltung') && this.once('vergeltung')) this.mainStrike('vergeltung', p, this.enemy(ev.mainHitBy));
    }
    if (ev.shield > 0 && this.has('funkenpanzer') && this.targets().length && this.once('funkenpanzer'))
      this.bolt('funkenpanzer', null, p, [this.rng.pick(this.targets())], B.boltDmg);
    if (ev.broke) {
      if (this.has('scherben') && this.once('scherben')) this.shards('scherben', p);
      if (this.troop('kroete') && this.once('kroete')) this.gainShield('kroete', 'kroete', p, B.kroeteSchild);
    }
    for (const d of ev.deaths) {
      const near = this.targets().sort((a, b) => Math.abs(a.slot - d.slot) - Math.abs(b.slot - d.slot));
      if (this.has('ernte') && this.once('ernte')) this.heal('ernte', p, B.ernte);
      if (!near.length) continue;
      if (this.has('ansteckung') && d.bleed > 0) this.bleed('sprung', 'ansteckung', d.uid, p, near.slice(0, 2).map(e => ({ e, n: d.bleed })));
      if (this.has('funke')) { const e = this.fresh('funke', near.map(q => q.uid))[0]; if (e) { this.mark('funke', [e]); this.bolt('funke', d.uid, p, [e], B.funke); } }
      if (this.troop('wolf') && this.once('wolf')) this.troopAct('wolf', p, near[0]!);
      if (this.has('rausch') && this.once('rausch')) this.mainStrike('rausch', p);
      if (this.troop('irrlicht') && this.once('irrlicht')) this.repeat(p);
    }
  }
}
