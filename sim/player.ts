/** Ein gedachter Spieler: wählt meist, was zu seiner Kette passt, klickt manchmal, macht auch Fehler. */
import { B, CARDS, STUFEN } from '../src/core/data.ts';
import type { CardId, TroopId } from '../src/core/data.ts';
import type { Combat } from '../src/core/combat.ts';
import { WAIT, duration, signature } from '../src/core/pace.ts';
import * as R from '../src/core/run.ts';
import { Rng } from '../src/core/rng.ts';

export interface Opts { clicks: number; start?: R.Startwahl; want?: { cards: CardId[]; troops: TroopId[] } | undefined; }
export interface FightLog { stage: number; kind: string; won: boolean; screen: number; sim: number; chain: number; hpLost: number; enemies: string; }
export interface RunLog { won: boolean; route: R.ChefId[]; /** Besiegte Bosse. */ bosse: number; /** Ersten Boss besiegt. */ glocke: boolean; stage: number; screen: number; cards: CardId[]; /** Alle je gewählten Karten, auch zerbrochene. */ picked: CardId[]; troops: TroopId[]; fights: FightLog[]; killer: string; }

export function playFight(c: Combat, seen: Set<string>, rng: Rng, clicks: number): { screen: number } {
  let screen = 0, guard = 0;
  while (!c.over && guard++ < 3000) {
    if (c.canClick() && rng.chance(clicks * .25)) {
      const i = c.click(); if (i) { screen += duration(i, seen); seen.add(signature(i)); } if (c.over) break;
    }
    const i = c.next(); if (!i) break;
    screen += i.dt * WAIT + duration(i, seen); seen.add(signature(i));
  }
  if (!c.over) { c.over = 'niederlage'; c.killer = 'Zeit'; }
  return { screen };
}

export function playRun(m: R.Meta, seed: number, o: Opts): RunLog {
  const r = R.startRun(m, seed, o.start), rng = new Rng(seed ^ 0x9e3779b9), fights: FightLog[] = [], picked: CardId[] = [];
  const val = (c: CardId): number => {
    if (o.want) return (o.want.cards.includes(c) ? 100 - o.want.cards.indexOf(c) : 0) + rng.next();
    const s = R.cardSynergy(c, r); return s.cards.length + s.troops.length + (R.works(c, r.cards, r.troops.map(t => t.id)) ? 1 : -2) + (CARDS[c].wenn ? 0 : 1) + STUFEN[CARDS[c].stufe].rang * .8 + rng.next() * 2.5;
  };
  const pickCard = (ids: CardId[]) => { const c = ids.slice().sort((a, b) => val(b) - val(a))[0]; if (c) { r.cards.push(c); picked.push(c); } };
  const tval = (t: TroopId): number => o.want ? (o.want.troops.includes(t) ? 50 : 0) + rng.next()
    : R.synergy(R_T(t).on, R_T(t).makes, r.cards, []).cards.length + rng.next() * 2.5;
  const pickTroop = () => { const t = R.troopOffer(r).sort((a, b) => tval(b) - tval(a))[0]; if (t) R.addTroop(r, t); };
  pickCard(R.startOffer(r));
  while (!r.done) {
    const low = r.hp / r.maxHp < .45, worth = (n: R.MapNode): number => (n.kind === 'feuer' ? low ? 5 : .5 : n.kind === 'shop' ? r.zaehne >= 22 ? 2.6 : r.zaehne >= 9 ? 1.2 : -1 : n.kind === 'ereignis' ? low ? 2.5 : 1.8 : n.kind === 'besonders' ? low ? -2 : m.unlocked.includes(n.reward!) ? 1.6 : 3 : low ? 0 : 1.5) + (n.reward && r.troops.length < 3 ? 1.5 : 0);
    const deep = (n: R.MapNode): number => worth(n) + (n.next.length ? .7 * Math.max(...n.next.map(i => worth(r.map[i]!))) : 0);
    const p = R.paths(r).map(n => ({ n, v: deep(n) + rng.next() * 3 })).sort((a, b) => b.v - a.v)[0]!.n; R.enter(r, p);
    if (p.kind === 'ereignis') {
      const ev = R.EVENTS.find(e => e.id === p.event)!, w = r.hp / r.maxHp > .5 ? ev.wahl[0]! : ev.wahl[1]!;
      for (const e of rng.chance(R.chance(r, w)) ? w.win : w.lose) { R.applyEffect(r, e); if (e.t === 'card') pickCard(R.offer(r)); }
      pickCard(R.offer(r));
    } else if (p.kind === 'shop') {
      const ws = R.waren(r), w = (x: R.Ware) => x.t === 'heal' ? r.hp / r.maxHp < .5 ? 9 : r.hp / r.maxHp < .75 ? 2 : -9 : x.t === 'troop' ? 4 + tval(x.id) * .5 : val(x.id);
      for (;;) { const k = ws.filter(x => x.preis <= r.zaehne && w(x) > 0).sort((a, b) => w(b) - w(a))[0]; if (!k) break; R.kaufen(r, k, m); ws.splice(ws.indexOf(k), 1); if (k.t === 'card') picked.push(k.id); }
    } else if (p.kind === 'feuer') {
      const g = R.geschenk(r).sort((a, b) => val(b) - val(a))[0]; if (g) { R.nimmGeschenk(r, g); picked.push(g); }
      if (r.hp / r.maxHp < .6 || (r.troops.length >= 3)) R.campHeal(r); else pickTroop();
    } else {
      const hp0 = r.hp, c = R.fight(r, p), { screen } = playFight(c, r.seen, rng, o.clicks), stage = r.stage;
      const joins = R.settle(r, p, c, m).joins;
      fights.push({ stage, kind: p.kind, won: c.over === 'sieg', screen, sim: c.t, chain: c.longest.length, hpLost: hp0 - Math.max(0, c.hp), enemies: p.enemies.join(',') });
      if (r.done) break;
      if (joins && !r.troops.some(t => t.id === joins)) { const w = r.troops.map(t => t.id).sort((a, b) => tval(a) - tval(b))[0]!; if (tval(joins) > tval(w)) R.swapTroop(r, w, joins); }
      pickCard(R.offer(r)); if (r.stage === 1) pickTroop();
    }
  }
  const stage = r.won ? R.stationen(r) : r.stage, bosse = r.akt + (r.won ? 1 : 0), glocke = r.akt > 0; R.finishRun(r, m);
  while (R.buyHearth(m)) { /* so früh wie möglich */ }
  return { won: r.won, route: r.route, bosse, glocke, stage, screen: fights.reduce((a, f) => a + f.screen, 0), cards: r.cards, picked, troops: r.troops.map(t => t.id), fights, killer: r.killer };
}
import { TROOPS } from '../src/core/data.ts';
const R_T = (t: TroopId) => TROOPS[t];
export { B, CARDS };
