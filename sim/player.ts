/** Ein gedachter Spieler: wählt meist, was zu seiner Kette passt, klickt manchmal, macht auch Fehler. */
import { B, CARDS, STUFEN } from '../src/core/data.ts';
import type { CardId, StufenId, TroopId } from '../src/core/data.ts';
import type { Combat } from '../src/core/combat.ts';
import { WAIT, duration, signature } from '../src/core/pace.ts';
import * as R from '../src/core/run.ts';
import { Rng } from '../src/core/rng.ts';

export interface Opts { clicks: number; /** Diese Karten liegen von Anfang an dabei, um ihren Wert zu messen. */ extra?: CardId[]; start?: R.Startwahl; want?: { cards: CardId[]; troops: TroopId[] } | undefined; }
export interface FightLog { stage: number; kind: string; won: boolean; screen: number; sim: number; momente: Partial<Record<TroopId, number>>; chain: number; hpLost: number; enemies: string; }
export interface RunLog { won: boolean; route: R.ChefId[]; /** Besiegte Bosse. */ bosse: number; /** Ersten Boss besiegt. */ glocke: boolean; stage: number; screen: number; cards: CardId[]; /** Alle je gewählten Karten, auch zerbrochene. */ picked: CardId[]; troops: TroopId[]; erster: TroopId; fights: FightLog[]; killer: string; }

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
  r.cards.push(...o.extra ?? []);
  const val = (c: CardId): number => {
    const plan = o.want?.cards.includes(c) ? 100 - o.want.cards.indexOf(c) : 0;
    const s = R.cardSynergy(c, r); return plan + s.cards.length + s.troops.length + (R.works(c, r.cards, r.troops.map(t => t.id)) ? 1 : -2) + (CARDS[c].wenn ? 0 : 1) + STUFEN[CARDS[c].stufe].rang * .8 + rng.next() * 2.5;
  };
  const pickCard = (ids: CardId[]) => { const c = ids.slice().sort((a, b) => val(b) - val(a))[0]; if (c) { r.cards.push(c); picked.push(c); } };
  const tval = (t: TroopId): number => o.want ? (o.want.troops.includes(t) ? 50 : 0) + rng.next()
    : R.synergy(R_T(t).on, R_T(t).makes, r.cards, []).cards.length + rng.next() * 2.5;
  const pickTroop = () => { const t = R.troopOffer(r).sort((a, b) => tval(b) - tval(a))[0]; if (t) dazu(t); else staerke(); };
  /** Ist die Truppe voll: austauschen, wenn der Neue klar besser passt, sonst einen eigenen verbessern. */
  const dazu = (t: TroopId): void => { if (!R.voll(r)) { R.addTroop(r, t); return; } const w = r.troops.map(x => ({ id: x.id, v: tval(x.id) })).sort((a, b) => a.v - b.v)[0]!; if (tval(t) > w.v + 1.5 || !R.ausbaubar(r).length && tval(t) > w.v) R.swapTroop(r, w.id, t); else staerke(); };
  const schwach = (): CardId => r.cards.slice().sort((a, b) => val(a) - val(b))[0]!, relikt = (): void => { if (!RELIKTE_AN) return bessere(); const l = R.reliktOffer(r).filter(x => x !== 'herz' || r.maxHp > 110); if (l.length) { R.nimmRelikt(r, rng.pick(l)); } };
  // Verbessert die Karte, die am meisten mitspielt.
  const bessere = (): void => { const k = R.verbesserbar(r).sort((a, b) => val(b) - val(a))[0]; if (k) R.verbessere(r, k); };
  const tausche = (): void => { const k = schwach(); R.gibKarte(r, k); pickCard(R.tauschOffer(r, k)); };
  /** Baut aus, was am besten zu den Karten passt. */
  const staerke = (): void => { const x = R.ausbaubar(r).map(q => ({ q, v: tval(q.id) + rng.next() * 2 })).sort((a, b) => b.v - a.v)[0]?.q; if (x) R.ausbauen(r, x.id, x.art); else bessere(); };
  for (const x of R.startSchritte(m)) x === 'gefaehrte' ? pickTroop() : pickCard(x === 'episch' ? R.offerAb(r, 2) : R.startOffer(r)); R.startLohn(r, m); const erster = r.troops[0]!.id;
  const kampf = (p: R.Path, beute: R.Effect[] = []): void => {
    const hp0 = r.hp, c = R.fight(r, p), { screen } = playFight(c, r.seen, rng, o.clicks), stage = r.stage;
    const { joins, lernt, relikt: fund } = R.settle(r, p, c, m);
    fights.push({ stage, kind: p.kind, won: c.over === 'sieg', screen, sim: c.t, chain: c.longest.length, hpLost: hp0 - Math.max(0, c.hp), enemies: p.enemies.join(','), momente: c.momente });
    if (r.done) return;
    if (joins && !r.troops.some(t => t.id === joins)) dazu(joins); if (lernt) R.ausbauen(r, lernt, R.ausbaubar(r).find(a => a.id === lernt)!.art);
    if (fund) { if (p.kind === 'boss') staerke(); else relikt(); }
    for (const e of beute) { R.applyEffect(r, e); if (e.t === 'card') pickCard(e.ab ? R.offerAb(r, e.ab) : R.offer(r)); else if (e.t === 'relikt') relikt(); else if (e.t === 'besser') bessere(); }
    pickCard(R.offer(r));
  };
  while (!r.done) {
    const low = r.hp / r.maxHp < .45, worth = (n: R.MapNode): number => (n.kind === 'feuer' ? (low ? 5 : .5) : n.kind === 'shop' ? r.zaehne >= 22 ? 2.6 : r.zaehne >= 9 ? 1.2 : -1 : n.kind === 'ereignis' ? low ? 2.5 : 1.8 : n.kind === 'besonders' ? low ? -2 : m.unlocked.includes(n.reward!) ? 1.6 : 3 : low ? 0 : 1.5) + (n.reward && r.troops.length < 3 ? 1.5 : 0);
    const deep = (n: R.MapNode): number => worth(n) + (n.next.length ? .7 * Math.max(...n.next.map(i => worth(r.map[i]!))) : 0);
    const p = R.paths(r).map(n => ({ n, v: deep(n) + rng.next() * 3 })).sort((a, b) => b.v - a.v)[0]!.n; R.enter(r, p);
    if (p.kind === 'ereignis' && !p.event) kampf(R.ereignisKampf(r, p), R.HINTERHALT.beute);
    else if (p.kind === 'ereignis') {
      // Gedachter Spieler: rechnet grob aus, was eine Antwort im Schnitt wert ist (10 Punkte sind etwa eine gewöhnliche Karte).
      const ev = R.EVENTS.find(e => e.id === p.event)!, voll = r.hp / r.maxHp, leben = (x: number) => x * (voll < .4 ? 60 : voll < .7 ? 35 : 15);
      const wert = (e: R.Effect): number => e.t === 'heal' ? leben(Math.min(e.pct, 1 - voll)) : e.t === 'hurt' ? voll - e.pct < .25 ? -30 : -leben(e.pct) * 1.4 : e.t === 'maxHp' ? e.n * .5 : e.t === 'zaehne' ? e.n * .5 : e.t === 'card' ? 10 + (e.ab ?? 0) * 3
        : e.t === 'tausch' ? 6 : e.t === 'besser' ? 8 : e.t === 'relikt' ? 15 : e.t === 'weg' ? -9 : e.t === 'truppe' ? 14 : e.t === 'truppeWeg' ? -13 : e.t === 'pakt' ? voll > .75 ? 14 : -10 : e.t === 'wunsch' ? 13 : e.t === 'blick' ? e.n * 3 : e.t === 'zaehneMal' ? r.zaehne * (e.k - 1) * .5 : e.t === 'zurueck' ? leben(1 - voll) - 9 : e.t === 'runde' ? Math.max(...ev.runden![e.id]!.wahl.map(v)) : e.t === 'zins' ? e.n * Math.max(1, 16 - r.stage) * .4 : e.t === 'pech' ? -9 : e.t === 'teuer' ? -5 : e.t === 'verspinnen' ? 11 : e.t === 'begleiter' ? 7 : e.t === 'schlaeft' ? -4 : e.t === 'kampf' ? (voll > .6 ? 8 : -22) + e.beute.reduce((x, b) => x + wert(b), 0) : 0;
      const summe = (l: R.Effect[]): number => l.reduce((x, e) => x + wert(e), R.gibtNochKarte(l) ? 10 : 0), v = (w: R.Choice): number => { const k = R.chance(r, w); return k * summe(w.win) + (1 - k) * summe(w.lose) - (w.preis ?? 0) * .5 + rng.next() * 5; };
      let folgen: R.Effect[] = [], wahl = ev.wahl;
      for (;;) { const w = wahl.filter(x => !R.fehlt(r, x)).map(x => ({ x, v: v(x) })).sort((x, y) => y.v - x.v)[0]!.x; r.zaehne -= w.preis ?? 0; folgen = rng.chance(R.chance(r, w)) ? w.win : w.lose; const x = folgen.find(e => e.t === 'runde'); if (x?.t !== 'runde') break; wahl = ev.runden![x.id]!.wahl; }
      const duell = folgen.find(e => e.t === 'kampf');
      for (const e of folgen) {
        R.applyEffect(r, e); if (e.t === 'card') pickCard(e.ab ? R.offerAb(r, e.ab) : R.offer(r)); else if (e.t === 'truppe') pickTroop(); else if (e.t === 'tausch') tausche(); else if (e.t === 'besser') bessere(); else if (e.t === 'relikt') relikt();
        else if (e.t === 'wunsch') { const l = R.wuensche(r), n = (f: R.Familie) => r.cards.filter(c => CARDS[c].farbe === f).length + rng.next(); const f = l.sort((a, b) => n(b) - n(a))[0]; if (f) pickCard(R.wunschOffer(r, f)); } else if (e.t === 'weg') R.gibKarte(r, schwach()); else if (e.t === 'verspinnen') { const a = schwach(); R.gibKarte(r, a); const b = schwach(); R.gibKarte(r, b); const n = picked.length; pickCard(R.spinnOffer(r, a, b)); if (picked.length > n) R.verbessere(r, picked.at(-1)!); } else if (e.t === 'truppeWeg') r.troops = r.troops.filter(t => t !== r.troops.slice().sort((x, y) => tval(x.id) - tval(y.id))[0]);
      }
      if (duell?.t === 'kampf') kampf(R.ereignisKampf(r, p), duell.beute); else if (R.gibtNochKarte(folgen)) pickCard(R.offer(r));
    } else if (p.kind === 'shop') {
      const ws = R.waren(r), w = (x: R.Ware) => x.t === 'heal' ? r.hp / r.maxHp < .5 ? 9 : r.hp / r.maxHp < .75 ? 2 : -9 : x.t === 'troop' ? 4 + tval(x.id) * .5 : x.t === 'tausch' ? r.cards.length > 3 ? 2 : -1 : x.t === 'besser' || x.t === 'ausbau' ? 4 : x.t === 'relikt' ? x.id === 'herz' ? -1 : 6 : val(x.id);
      for (;;) { const k = ws.filter(x => x.preis <= r.zaehne && w(x) > 0).sort((a, b) => w(b) - w(a))[0]; if (!k) break; R.kaufen(r, k, m); ws.splice(ws.indexOf(k), 1); if (k.t === 'card') picked.push(k.id); else if (k.t === 'tausch') tausche(); else if (k.t === 'besser') bessere(); else if (k.t === 'ausbau') staerke(); else if (k.t === 'troop' && !r.troops.some(t => t.id === k.id)) dazu(k.id); }
    } else if (p.kind === 'feuer') {
      const g = R.geschenk(r).sort((a, b) => val(b) - val(a))[0]; if (g) { R.nimmGeschenk(r, g); picked.push(g); }
      if (r.hp / r.maxHp < .6 || r.troops.length >= 3 && !R.ausbaubar(r).length && !R.verbesserbar(r).length) R.campHeal(r); else if (r.troops.length < 3) pickTroop(); else if (rng.next() < .5) staerke(); else bessere();
    } else {
      kampf(p);
    }
  }
  const stage = r.won ? R.stationen(r) : r.stage, bosse = r.akt + (r.won ? 1 : 0), glocke = r.akt > 0; R.finishRun(r, m);
  kaufeAlles(m, rng);
  return { won: r.won, route: r.route, bosse, glocke, stage, screen: fights.reduce((a, f) => a + f.screen, 0), cards: r.cards, picked, troops: r.troops.map(t => t.id), erster,  fights, killer: r.killer };
}
/** Gedachter Käufer: nimmt immer das Billigste, bei gleichem Preis irgendeins. */
export function kaufeAlles(m: R.Meta, rng: Rng): void {
  for (;;) { const l = R.angebot(m), p = l[0]?.preis; if (p === undefined) { if (!R.kaufeEwig(m)) return; continue; } if (p > m.glut) return; const w = rng.pick(l.filter(x => x.preis === p)); if (w.art === 'stufe') R.kaufeStufe(m, w.id as StufenId); else R.kaufeBuild(m, w.id as R.KaufBuild); }
}
import { TROOPS } from '../src/core/data.ts';
import { RELIKTE_AN } from '../src/core/relikte.ts';
import type { RelikId } from '../src/core/relikte.ts';
const R_T = (t: TroopId) => TROOPS[t];
export { B, CARDS };
