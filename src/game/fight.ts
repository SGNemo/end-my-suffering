/** Spielt einen Kampf auf der Bühne ab: holt Anstöße aus der Kampflogik und zeigt sie Glied für Glied. */
import { Combat } from '../core/combat.ts';
import type { EnemyState, Impulse, Source, Step } from '../core/combat.ts';
import { B, CARDS, ENEMIES, TROOPS } from '../core/data.ts';
import type { CardId, EnemyId, TroopId } from '../core/data.ts';
import { WAIT, lead, signature, tempo } from '../core/pace.ts';
import { sfx } from './audio.ts';
import { CARD_ICONS, COL, TROOP_ICON, icon } from './icons.ts';
import { Actor, ENEMY_POS, GOLD, ICE, LEAF, MIST, RED, Stage, TEAL, TROOP_POS, w2s } from './stage.ts';
import type { UI } from './ui.ts';

const LOOK: Record<EnemyId, { sprite: string; size: number; scale?: number; shadow?: number; flip?: number; float?: boolean }> = {
  ratte: { sprite: 'ratte0', size: 1.7, shadow: 42 }, scheuche: { sprite: 'scheuche', size: 2.6, shadow: 40 }, moorkroete: { sprite: 'moorkroete', size: 1.7, shadow: 66 },
  riese: { sprite: 'riese', size: 4.2, shadow: 92 }, wolfG: { sprite: 'wolf', size: 2.2, scale: 1.45, shadow: 76, flip: -1 }, irrlichtG: { sprite: 'irrlichtG', size: 2.8, shadow: 40, float: true }, gloeckner: { sprite: 'gloeckner', size: 4.4, shadow: 104 },
};
const T_LOOK: Record<TroopId, { sprite: string; size: number; shadow: number; float?: boolean }> = {
  egel: { sprite: 'egel', size: 1.2, shadow: 50 }, priesterin: { sprite: 'priesterin0', size: 2.4, shadow: 44 }, knecht: { sprite: 'knecht', size: 2.6, shadow: 52 }, kroete: { sprite: 'kroete', size: 1.6, shadow: 68 }, wolf: { sprite: 'wolf', size: 1.5, shadow: 54 }, irrlicht: { sprite: 'irrlicht', size: 2.2, shadow: 32, float: true },
};
export function placeTroops(st: Stage, troops: { id: TroopId }[]): void {
  troops.forEach((t, i) => { const p = TROOP_POS[i]!; if (!st.actors.has(t.id)) { const a = new Actor({ key: t.id, x: p[0], y: p[1], left: true, ...T_LOOK[t.id] }); a.born = st.t; st.actors.set(t.id, a); } });
}
const place = (slot: number, id: EnemyId, all: EnemyId[]): [number, number] => {
  if (id === 'gloeckner') return [9.9, .9]; if (all.includes('gloeckner') && slot === 3) return [8.3, -1.9]; if (all.includes('gloeckner') && slot === 1) return [5.6, 2.7]; if (id === 'riese') return [6.6, .4]; if (all.includes('riese') && slot === 1) return [4.5, -2.7]; if (id === 'wolfG') return [5.4, -.3]; if (id === 'irrlichtG') return [7.2, .3];
  return ENEMY_POS[slot]!;
};
const ek = (uid: number) => 'e' + uid;
export interface Label { name: string; icon: string; col: string; }
export function label(by: Source, s?: Step): Label {
  if (by === 'main') return { name: 'Axt', icon: 'axt', col: COL.treffer }; if (by === 'takt') return { name: 'Blutung', icon: 'tropfen', col: COL.blutung };
  if (by === 'gifttakt') return { name: 'Gift', icon: 'gift', col: COL.gift };
  if (by === 'feuertakt') return { name: 'Feuer', icon: 'feuer', col: COL.feuer }; if (by === 'feuerstoss') return { name: 'Feuerstoß', icon: 'feuer', col: COL.feuer };
  if (by === 'gegner') return s?.kind === 'ruf' ? { name: s.phase ? 'Zweite Phase' : 'Verstärkung', icon: 'schaedel', col: COL.tod } : s?.troop && !s.onMain ? { name: `Treffer: ${TROOPS[s.troop.id].name}`, icon: 'getroffen', col: '#b9672f' } : { name: s?.onMain?.guarded ? 'Abgefangen' : 'Du wirst getroffen', icon: 'getroffen', col: '#b9672f' };
  if (by in TROOPS) { const t = TROOPS[by as TroopId]; return { name: t.name, icon: TROOP_ICON[t.id], col: COL[t.farbe] }; }
  const c = CARDS[by as CardId]; return { name: c.name, icon: CARD_ICONS[c.id][1], col: COL[c.farbe] };
}

export class Fight {
  c: Combat; st: Stage; ui: UI; seen: Set<string>; all: EnemyId[]; wantClick = false; skip = false; clicks = 0; newChains = 0;
  hp = new Map<string, { hp: number; max: number; bleed: number; gift: number; brand: number; zunder: number; left: boolean }>(); mainHp: number; mainShield = 0; ended = false;
  sleep: (s: number) => Promise<void>; auto: () => boolean;
  constructor(c: Combat, st: Stage, ui: UI, seen: Set<string>, sleep: (s: number) => Promise<void>, auto: () => boolean) {
    this.c = c; this.st = st; this.ui = ui; this.seen = seen; this.sleep = sleep; this.auto = auto; this.all = c.enemies.map(e => e.id); this.mainHp = c.hp;
    placeTroops(st, c.troops); for (const t of c.troops) this.hp.set(t.id, { hp: t.hp, max: t.maxHp, bleed: 0, gift: 0, brand: 0, zunder: 0, left: true });
    for (const e of c.enemies) this.enter(e, .12 * e.slot);
  }
  private enter(e: EnemyState, delay: number): void {
    const [x, y] = place(e.slot, e.id, this.all), l = LOOK[e.id], a = new Actor({ key: ek(e.uid), x, y, left: false, ...l, sprite: e.id === 'ratte' ? `ratte${e.uid % 3}` : l.sprite });
    a.born = this.st.t + delay; this.st.actors.set(a.key, a); this.st.mod(a, .5, (p, _, o) => { o.x += 2.4 * (1 - p) ** 3; }, delay); this.hp.set(a.key, { hp: e.hp, max: e.maxHp, bleed: e.bleed, gift: e.gift, brand: e.brand, zunder: e.zunder, left: false });
  }
  click(): void { if (!this.ended) this.wantClick = true; }
  private actorOf(s: Step): Actor { return s.actor === null ? this.st.hero : typeof s.actor === 'number' ? this.st.actor(ek(s.actor)) : this.st.actor(s.actor); }

  async play(): Promise<void> {
    const c = this.c; await this.sleep(.9);
    while (!c.over) {
      if (this.skip) { const i = c.next(); if (!i) break; this.seen.add(signature(i)); continue; }
      const wait = Math.max(0, (c.peek() - c.t) * WAIT); let el = 0;
      while (el < wait && !this.skip && !(this.wantClick && c.canClickAt(c.t + el / WAIT))) { const d = Math.min(.05, wait - el); await this.sleep(d); el += d; this.st.ready = c.canClickAt(c.t + el / WAIT); }
      if (this.skip) continue;
      let imp: Impulse | null = null; const at = Math.min(c.peek(), c.t + el / WAIT);
      if (this.wantClick || (this.auto() && Math.random() < .3)) { if (c.canClickAt(at)) { imp = c.click(at); this.clicks++; } this.wantClick = false; }
      imp ??= c.next(); if (!imp) break; this.st.ready = c.canClick(); await this.show(imp);
    }
    this.ended = true; this.st.ready = false; this.st.dimTo = 0; await this.sleep(c.over === 'sieg' ? .7 : .3);
  }

  private async show(imp: Impulse): Promise<void> {
    const { rate, isNew } = tempo(imp, this.seen); this.seen.add(signature(imp)); const long = imp.steps.length >= 3; let sum = 0;
    this.ui.chainStart(isNew); if (isNew) { this.newChains++; sfx.neu(); }
    for (const s of imp.steps) {
      if (this.skip) break;
      this.ui.chainStep(label(s.by, s), s); this.step(s, rate, s.i); sum += s.hits.reduce((a, h) => a + h.dmg, 0);
      this.st.dimTo = long && s.kind === 'blitz' ? .8 : long ? .35 : 0; await this.sleep(lead(s) * rate);
    }
    if (this.skip) { this.st.dimTo = 0; return; }
    if (long && sum > 0 && (isNew || imp.steps.length >= 6)) this.ui.chainSum(sum, imp.steps.length);
    if (isNew) await this.sleep(.35); this.st.dimTo = 0;
  }

  private apply(s: Step, k: number): void {
    const h = s.hits[k]!, key = ek(h.uid), b = this.hp.get(key)!, a = this.st.actor(key); b.hp = h.hp; b.bleed = h.bleed; b.gift = h.gift; b.brand = h.brand; b.zunder = h.zunder;
    if (h.dmg) this.ui.pop(a.at(a.size + .35), s.krit ? `${h.dmg}!` : String(h.dmg), label(s.by, s), s.kind === 'schlag' && s.actor === 'main' && k === 0 || s.kind === 'platzen' || s.kind === 'feuerstoss' && k === 0 || !!s.krit);
    if (h.dead) { this.st.die(a, .12); sfx.tod(); }
  }
  private main(s: Step): void { this.mainHp = s.main.hp; this.mainShield = s.main.shield; this.st.shield = s.main.shield; this.st.charge = s.main.charge; }

  private step(s: Step, rate: number, n: number): void {
    const st = this.st, A = this.actorOf(s), T = s.hits.map(h => st.actor(ek(h.uid))), sp = Math.min(2.1, Math.max(.75, 1 / rate)), irr = s.by === 'irrlicht';
    if (irr) { const w = st.actor('irrlicht'); st.mod(w, .5, (p, _, o) => { o.z += .7 * Math.sin(p * 3.14); o.hi = 1; }); const p = w.at(1.6); st.flash(p[0], p[1], 170, [.45, .95, .82], 1.6, .4, 1.3); if (T[0]) st.stream(p, () => T[0]!.at(1.2), MIST, 14, .4); }
    const each = (delay: number, stag: number, f: (a: Actor, k: number) => void) => T.forEach((a, k) => st.after(delay + stag * k, () => { f(a, k); this.apply(s, k); }));
    switch (s.kind) {
      case 'schlag': {
        if (s.actor === 'main') {
          if (s.mods.length) this.ui.mods(s.mods.map(m => label(m))); const hit = st.strike(T[0]!, sp); sfx.schwung();
          st.after(Math.max(0, hit - .03), () => { st.slash(T[0]!, true, s.mods.includes('groll') ? STORM_ : s.mods.includes('schwer') ? TEAL : GOLD); });
          each(hit, .03, (a, k) => { if (k === 0) { st.impact(a, s.mods.length ? 1.3 : 1, true); sfx.hieb(true); } else st.impact(a, .5, false); st.flinch(a, k ? .8 : 1.5); st.blood(a, k ? 24 : 60); }); st.after(hit, () => this.main(s));
        } else { const hit = .3 / sp; st.lunge(A, T[0]!, hit, .34 / sp, 1.6); sfx.schwung(); each(hit, 0, a => { st.slash(a, false); st.impact(a, 1, true); sfx.hieb(true); st.flinch(a, 1.3); st.blood(a, 44); }); }
        break;
      }
      case 'biss': { const hit = .22 / sp; st.lunge(A, T[0]!, hit, .28 / sp, A.key === 'egel' ? 1.9 : 1.1); each(hit, 0, a => { st.slash(a, false, A.key === 'egel' ? RED : GOLD); st.impact(a, .6, false); sfx.hieb(false); st.flinch(a, .8); st.blood(a, 22); }); break; }
      case 'blitz': {
        if (s.by === 'priesterin') { st.priestCharge(A, .55 + .1 * T.length); st.arc(() => st.priestTip(A), T, .1, .3); each(.13, .1, a => { st.flinch(a, .5); }); T.forEach((_, k) => st.after(.13 + .1 * k, () => sfx.arc(n + k))); }
        else { const stag = Math.min(.14, .1 * Math.max(1, rate)); T.forEach((a, k) => st.skyBolt(a, .06 + stag * k)); each(.06, stag, a => { st.flinch(a, .7); }); T.forEach((_, k) => st.after(.06 + stag * k, () => sfx.blitz(n + k))); }
        break;
      }
      case 'blutung': case 'sprung': {
        if (s.kind === 'sprung') for (const a of T) st.stream(A.at(1), () => a.at(1), RED, 12, .32);
        each(s.kind === 'sprung' ? .22 : .04, .04, a => { const p = a.at(a.size * .5); st.flash(p[0], p[1], 120, [1, .12, .10], 1.1, .3, .8); st.sparks(p[0], p[1], 10, RED, { sp: [80, 420], life: [.2, .5] }); this.ui.bleedPulse(a.key); }); sfx.blut(n); break;
      }
      case 'platzen': each(.1, 0, a => { const p = a.at(a.size * .5); st.flash(p[0], p[1], 330, [1, .14, .10], 2.6, .45, 2.6); st.ring(p[0], p[1], 40, 300, [1, .2, .15], .45, .9, 1.5); st.blood(a, 120); st.blood(a, 60, -1); st.sparks(p[0], p[1], 50, RED, { sp: [300, 1400] }); st.flinch(a, 1.6); st.shake(18); sfx.platzen(); }); break;
      case 'takt': each(.05, .03, a => { const p = a.at(a.size * .45); st.flash(p[0], p[1], 90, [1, .10, .08], .8, .3, .5); st.sparks(p[0], p[1], 8, RED, { sp: [60, 300], life: [.2, .5] }); st.mod(a, .3, (q, _, o) => { o.tint = [.7, .03, .05, .45 * (1 - q)]; }); }); sfx.blut(0); break;
      case 'heilung': {
        const src = s.by === 'durst' ? [...this.hp].find(([k, b]) => !b.left && st.actors.has(k)) : null; if (src) st.stream(st.actor(src[0]).at(1), () => st.hero.at(1.4), LEAF, 16, .45); st.heal(st.hero, .08); sfx.heil(n);
        st.after(.15, () => { this.main(s); this.ui.pop(st.hero.at(3.3), `+${s.amount}`, { name: '', icon: 'herz', col: COL.heilung }, false); }); break;
      }
      case 'schild': { if (s.actor !== 'main' && s.actor !== null) { const w = A; st.mod(w, .4, (p, _, o) => { o.sq += .12 * Math.sin(p * 6.3); o.hi = 1; }); st.stream(w.at(1), () => st.hero.at(1.4), TEAL, 14, .3); } st.after(.1, () => { this.main(s); st.shieldUp(st.hero); sfx.schild(n); this.ui.pop(st.hero.at(3.3), `+${s.amount}`, { name: '', icon: 'schild', col: COL.schild }, false); }); break; }
      case 'ladung': { const p = st.hero.at(1.0); st.flash(p[0] + 30, p[1], 130, [1, .7, .2], 1.3, .35, 1); st.sparks(p[0] + 30, p[1], 14, GOLD, { sp: [60, 420] }); this.main(s); break; }
      case 'scherben': st.shards(irr ? st.actor('irrlicht') : st.hero, T); sfx.scherben(); each(.24, 0, a => st.flinch(a, .8)); break;
      case 'ruf': {
        const p = A.at(A.size * .7); if (A.sprite === 'gloeckner') { sfx.glocke(); for (let i = 0; i < 3; i++) st.ring(p[0] + 60, p[1], 60, 620, [1, .75, .3], .9, .9, .9, i * .16); st.mod(A, .9, (q, _, o) => { o.rot += .1 * Math.sin(q * 19) * (1 - q); o.hi = 1; }); st.shake(8); } else st.flash(p[0], p[1], 260, [.5, 1, .35], 1.6, .5, 1.6);
        if (s.phase) { this.ui.banner('Zweite Phase', 'Jetzt kämpft er selbst. Seine Glocke schwächt Hiebe, Blutung und Gift.'); const x0 = A.x; st.run(1.2, (_, q) => { A.x = x0 - 2.2 * q * q * (3 - 2 * q); }); }
        for (const e of s.spawned ?? []) this.enter(e, .2); break;
      }
      // Schlichte Fassung der neuen Schritte, damit alles lesbar ist. Bild und Ton dürfen hier gern größer werden.
      case 'gift': if (typeof s.actor === 'number') for (const a of T) st.stream(A.at(1), () => a.at(1), VENOM, 10, .3); each(typeof s.actor === 'number' ? .2 : .04, .04, a => { const p = a.at(a.size * .5); st.flash(p[0], p[1], 120, [.55, .2, 1], 1, .3, .7); st.sparks(p[0], p[1], 10, VENOM, { sp: [60, 320], life: [.3, .6] }); this.ui.bleedPulse(a.key, 'gift'); }); sfx.blut(n); break;
      case 'gifttakt': each(.05, .03, a => { const p = a.at(a.size * .45); st.flash(p[0], p[1], 90, [.5, .16, 1], .8, .3, .5); st.sparks(p[0], p[1], 8, VENOM, { sp: [50, 240], life: [.2, .5] }); st.mod(a, .3, (q, _, o) => { o.tint = [.36, .08, .7, .45 * (1 - q)]; }); }); sfx.blut(0); break;
      case 'feuer': if (typeof s.actor === 'number') for (const a of T) st.stream(A.at(1), () => a.at(1), GOLD, 12, .3); each(typeof s.actor === 'number' ? .2 : .04, .04, a => { const p = a.at(a.size * .5); st.flash(p[0], p[1], 170, [1, .45, .1], 1.5, .4, 1.2); st.sparks(p[0], p[1], 18, GOLD, { sp: [80, 520], life: [.3, .7] }); this.ui.bleedPulse(a.key, 'feuer'); }); sfx.blut(n); break;
      case 'feuertakt': each(.05, .03, a => { const p = a.at(a.size * .45); st.flash(p[0], p[1], 130, [1, .4, .08], 1.2, .4, .9); st.sparks(p[0], p[1], 10, GOLD, { sp: [60, 380], life: [.3, .6] }); st.mod(a, .3, (q, _, o) => { o.tint = [1, .35, .05, .45 * (1 - q)]; }); }); sfx.blut(0); break;
      case 'feuerstoss': { const p = A.at(A.size * .5); st.flash(p[0], p[1], 460, [1, .5, .14], 3, .55, 2.8); st.ring(p[0], p[1], 40, 460, [1, .5, .15], .45, .9, 1.6); st.sparks(p[0], p[1], 80, GOLD, { sp: [300, 1700] }); st.shake(18); sfx.platzen(); each(.08, .05, (a, k) => { st.flinch(a, k ? .9 : 1.6); }); break; }
      case 'seuche': { const p = A.at(A.size * .5); st.flash(p[0], p[1], 360, [.55, .2, 1], 2.2, .5, 2); st.ring(p[0], p[1], 40, 700, [.6, .3, 1], .5, .9, 1.5); st.sparks(p[0], p[1], 50, VENOM, { sp: [300, 1300] }); st.shake(12); sfx.platzen(); each(.14, .04, a => st.flinch(a, 1)); break; }
      case 'gnade': { const hit = st.strike(T[0]!, sp); sfx.schwung(); each(hit, 0, a => { st.slash(a, true, GOLD); st.impact(a, 1.4, true); st.blood(a, 90); st.shake(16); sfx.hieb(true); }); break; }
      case 'strahl': st.stream(st.hero.at(1.6), () => T[0]!.at(1.2), LEAF, 22, .28); each(.26, 0, a => { const p = a.at(a.size * .5); st.flash(p[0], p[1], 240, [.5, 1, .35], 1.8, .4, 1.6); st.flinch(a, .8); }); sfx.heil(n); break;
      case 'welle': { const p = st.hero.at(2.4); sfx.glocke(); for (let i = 0; i < 2; i++) st.ring(p[0], p[1], 60, 1500, [1, .72, .3], .8, .9, 1.2, i * .14); st.shake(8); each(.3, .05, a => { st.impact(a, .8, false); st.flinch(a, 1); }); break; }
      case 'angriff': this.attack(s, A, sp); break;
    }
    if (!['schlag', 'heilung', 'schild', 'ladung', 'angriff'].includes(s.kind)) this.main(s);
  }

  private attack(s: Step, A: Actor, sp: number): void {
    const st = this.st, tgt = s.troop ? st.actor(s.troop.id) : st.hero, big = A.size > 3, hit = (big ? .36 : .26) / sp, far = A.sprite === 'irrlichtG' || A.sprite === 'gloeckner';
    if (far) st.jab(A, hit, .5); else if (big) { st.lunge(A, tgt, hit, .4 / sp, .5); } else st.lunge(A, tgt, hit, .32 / sp, .8);
    if (A.sprite === 'gloeckner') { const p = A.at(3); sfx.glocke(); st.ring(p[0], p[1], 40, 1100, [1, .72, .3], .7, .8, 1.2); } else if (far) st.stream(A.at(1.5), () => tgt.at(1.3), LEAF, 18, hit + .12);
    if (s.onMain?.guarded) { const p = st.hero; st.mod(tgt, .7, (_, q, o) => { const k = Math.min(1, q / .12) * (1 - Math.min(1, Math.max(0, (q - .35) / .3))); o.x += (p.x + 1.3 - tgt.x) * k; o.y += (p.y - .2 - tgt.y) * k; o.z += .8 * 4 * k * (1 - k); o.hi = 1; }); }
    st.after(hit, () => {
      const [x, y] = tgt.at(tgt.size * .5), om = s.onMain; sfx.autsch(); st.shake(big ? 14 : 7); st.flash(x, y, 150, om?.blocked ? [.2, .95, .9] : [1, .42, .22], 1.3, .3, 1.1); st.sparks(x, y, big ? 34 : 16, om?.blocked ? TEAL : GOLD, { sp: [160, 800], ang: [2.2, 4.2] }); st.flinch(tgt, big ? 1.1 : .6);
      if (s.troop) { const b = this.hp.get(s.troop.id)!; b.hp = s.troop.hp; this.ui.pop(tgt.at(tgt.size + .3), String(s.troop.dmg), { name: '', icon: '', col: '#ff9a6a' }, false); if (s.troop.hp <= 0) { st.die(tgt, .1); this.ui.banner(`${TROOPS[s.troop.id].name} fällt`, 'Dieses Glied fehlt jetzt in deiner Kette.'); } }
      if (om && !om.guarded) { if (om.dmg) this.ui.pop(st.hero.at(3.3), `−${om.dmg}`, { name: '', icon: '', col: '#ff6a4a' }, big); else this.ui.pop(st.hero.at(3.3), 'Schild', { name: '', icon: 'schild', col: COL.schild }, false); if (om.broke) { sfx.scherben(); const p = st.hero.at(1.4); st.sparks(p[0], p[1], 40, TEAL, { sp: [200, 900] }); } if (om.dmg) { st.blood(st.hero, big ? 30 : 12, -1); this.ui.hurt(om.dmg / this.c.maxHp); } }
      this.main(s); if (this.mainHp <= 0) { st.heroAlive = false; st.run(.6, (_, p) => { st.heroDown = Math.max(st.heroDown, p); }); st.dimTo = 1; }
    });
  }

  /** Lebensleisten für die Anzeige. */
  bars(): { key: string; x: number; y: number; w: number; p: number; sh: number; bleed: number; gift: number; brand: number; zunder: number; left: boolean; boss: boolean }[] {
    const out = [], st = this.st, h = w2s(-5, -.3);
    out.push({ key: 'main', x: h[0], y: h[1] + 40, w: 150, p: this.mainHp / this.c.maxHp, sh: this.mainShield / this.c.shieldCap(), bleed: 0, gift: 0, brand: 0, zunder: 0, left: true, boss: false });
    for (const [k, b] of this.hp) { const a = st.actors.get(k); if (!a || b.hp <= 0) continue; const [x, y] = w2s(a.x, a.y), big = a.size > 3; out.push({ key: k, x, y: y + (big ? 34 : 20), w: big ? 190 : b.left ? 84 : 96, p: b.hp / b.max, sh: 0, bleed: b.bleed, gift: b.gift, brand: b.brand, zunder: b.zunder, left: b.left, boss: a.sprite === 'gloeckner' }); }
    return out;
  }
}
const VENOM: typeof GOLD = [[.93, .8, 1], [.66, .3, 1], [.3, .06, .62]];
const STORM_: typeof GOLD = [[1, 1, .92], [1, .84, .30], [.95, .50, .08]];
export { ENEMIES, ICE };
