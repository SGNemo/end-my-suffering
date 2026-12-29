/** Ablauf eines Runs: Etappen, Angebote, Ereignisse, Belohnungen. Ohne Grafik. */
import { B, CARDS, eigene, LADEN, ZAEHNE, CARD_IDS, CHANCE, FINSTERNIS, MAX_TROOPS, NACH_KAMPF, START_CARDS, STUFEN, TROOPS, TROOP_IDS } from './data.ts';
import { BUILDS, gehoert, richtung } from './builds.ts';
import type { Art } from './gefaehrten.ts';
import type { CardId, Sig, Spielweise, Stufe, TroopId } from './data.ts';
import { BOSSE, BOSS_COL, STAGES, auslosen, buildMap, etappe, felder, kampfgruppen } from './map.ts';
import type { ChefId, MapNode, Path } from './map.ts';
import { Combat } from './combat.ts';
import type { Setup } from './combat.ts';
import { Rng } from './rng.ts';
import { DAUER, EVENTS, HINTERHALT, gibtNochKarte } from './ereignisse.ts';
import type { Choice, Effect } from './ereignisse.ts';
import { hatLohn, herdWert, metaAxe, metaHp, offeneGefaehrten, openCards } from './herdfeuer.ts';
import type { Meta } from './herdfeuer.ts';
import { PLUS, RB, RELIKTE, RELIKTE_AN, RELIK_IDS } from './relikte.ts';
import type { RelikId } from './relikte.ts';

export * from './herdfeuer.ts';
export { BOSSE, BOSS_COL, DAUER, EVENTS, HINTERHALT, STAGES, gibtNochKarte, etappe, felder };
export type { ChefId, Choice, Effect, MapNode, Path };
export type { GameEvent, Runde } from './ereignisse.ts';

// ---------- Zusammenspiel ----------
/** Welche der eigenen Karten und Truppen spielen mit dieser Karte zusammen? */
export function synergy(on: Sig[], makes: Sig[], cards: CardId[], troops: TroopId[]): { cards: CardId[]; troops: TroopId[] } {
  const strong = (a: Sig[], b: Sig[]) => a.some(s => s !== 'treffer' && b.includes(s));
  const fits = (o: { on: Sig[]; makes: Sig[] }) => strong(on, o.makes) || strong(makes, o.on)
    // Zusätzliche Schläge zählen nur, wenn jemand auf Treffer wartet.
    || (makes.includes('treffer') && o.on.includes('treffer')) || (on.includes('treffer') && o.makes.includes('treffer'));
  return { cards: cards.filter(c => fits(CARDS[c])), troops: troops.filter(t => fits(TROOPS[t])) };
}
export function cardSynergy(id: CardId, r: { cards: CardId[]; troops: { id: TroopId }[] }): { cards: CardId[]; troops: TroopId[] } {
  const c = CARDS[id]; return synergy(c.on, c.makes, r.cards.filter(x => x !== id), r.troops.map(t => t.id));
}
/** Hat die Karte überhaupt etwas, worauf sie reagieren kann? */
export function works(id: CardId, cards: CardId[], troops: TroopId[]): boolean {
  if (CARDS[id].eigen) return true; // Worauf sie wartet, bringt der Held selbst mit.
  const need = CARDS[id].on.filter(s => s !== 'treffer' && s !== 'tod');
  const made = new Set<Sig>([...cards.filter(c => c !== id).flatMap(c => CARDS[c].makes), ...troops.flatMap(t => TROOPS[t].makes)]);
  // Adern und Henker erzeugen Blutung nur aus Blutung.
  return need.every(s => made.has(s));
}

// ---------- Etappen ----------
export interface Run {
  seed: number; rng: Rng; hp: number; maxHp: number; cards: CardId[]; /** Gefährten, höchstens `MAX_TROOPS`. Sie können nicht sterben, nur ausgetauscht werden. `passiv` und `aktiv`: ausgebaut. */ troops: { id: TroopId; passiv?: boolean; aktiv?: boolean }[];
  stage: number; glut: number; seen: Set<string>; pool: TroopId[]; longest: number; kills: number; done: boolean; won: boolean; killer: string;
  pity: Set<CardId>; axt: number; open: Set<CardId>;
  /** Lag schon eine epische oder bessere Karte auf dem Tisch? */
  epic: boolean;
  /** Karte, gegangener Weg (Feldnummern). `stage` ist die Spalte. */
  map: MapNode[]; way: number[]; /** Etappe, ab 0. `stage` zählt über alle Etappen weiter. */ akt: number;
  /** Die Bosse dieses Runs der Reihe nach, einer je Etappe. */ route: ChefId[]; /** Der lange Weg mit allen Bossen. */ lang: boolean;
  /** Währung im Run: Zähne aus Kämpfen, ausgegeben im Shop. */
  zaehne: number;
  /** Glück des Rußgängers: Münzwurf vor jedem Kampf, bessere Chancen in Ereignissen. */ glueck?: boolean; /** Eigene Regel des Helden. */ spiel?: Spielweise;
  /** Die Zahnfee ist besiegt: Am nächsten Lagerfeuer liegt ihr Geschenk. */ geschenk?: boolean;
  /** Schon besuchte Ereignisse. Sie kommen erst wieder, wenn alle dran waren. */ gesehen?: string[];
  /** So viele Kartenwahlen zeigen noch fünf Karten. */ blick?: number;
  /** Pakt aus einem Ereignis: Der nächste Kampf ohne Boss ist schwerer und zahlt doppelt. */ pakt?: boolean;
  /** Was aus Ereignissen länger nachwirkt: Zähne nach jedem Sieg, klebendes Pech, teurer Shop, der Kegelbruder für einen Kampf, Karten, die den nächsten Kampf verschlafen. */ zins?: number; pech?: boolean; teuer?: boolean; begleiter?: boolean; schlaeft?: CardId[];
  /** Gefundene Relikte und verbesserte Karten, beides nur für diesen Run. */ relikte?: RelikId[]; besser?: CardId[];
  /** Stufe der Finsternis (`FINSTERNIS`). */ finster?: number; /** So viel mehr heilt ein Lagerfeuer, vom Herdfeuer. */ schlaf?: number;
}
export interface Startwahl { lang?: boolean; /** Nur die Münze, ohne die übrige Spielweise (Tests). */ glueck?: boolean; /** Eigene Regel des Helden. */ spiel?: Spielweise; /** Stufe der Finsternis, 0: der normale Weg. */ finster?: number; /** Fester Weg, für Tests und Simulation. */ route?: ChefId[]; }
export function startRun(m: Meta, seed: number, o: Startwahl = {}): Run {
  const route = o.route ?? auslosen(seed, o.lang, false, m.einkaeufe), hp = metaHp(m), pool = offeneGefaehrten(m);
  return { seed, rng: new Rng(seed), hp, maxHp: hp, cards: [], troops: [], stage: 0, glut: 0, seen: new Set(), pool, longest: 0, kills: 0, done: false, won: false, killer: '', pity: new Set(), axt: metaAxe(m), open: new Set([...openCards(m), ...eigene(o.spiel)]), epic: false, map: buildMap(seed, pool, m.unlocked, EVENTS.map(e => e.id), route[0]), way: [], akt: 0, route, lang: !!o.lang, zaehne: herdWert(m, 'beutel'), ...(o.glueck || o.spiel === 'glueck' ? { glueck: true } : {}), ...(o.spiel ? { spiel: o.spiel } : {}), ...(o.finster ? { finster: o.finster } : {}), blick: herdWert(m, 'weitblick'), schlaf: herdWert(m, 'rast') / 100 };
}
/** Der Boss am Ende der laufenden Etappe. */
export const chef = (r: Run): ChefId => r.route[r.akt]!;
/** Stationen des ganzen Wegs. */
export const stationen = (r: Run): number => r.route.reduce((a, c) => a + felder(c), 0);
/** Zu welcher Station des normalen Wegs die laufende passt. Der lange Weg streckt die ersten drei Etappen über sieben. */
const passend = (r: Run): number => r.lang ? (chef(r) === 'tod' ? 3 : Math.min(2, Math.floor(r.akt * 3 / Math.max(1, r.route.length - 1)))) * STAGES + r.stage - r.akt * STAGES : r.stage;
/** Gegnerstärke. Auf dem langen Weg steigt sie je Etappe langsamer, dafür über die normale dritte Etappe hinaus weiter. Kommt ein Boss dazu, verteilt sich derselbe Anstieg auf mehr Etappen. */
function grundkraft(r: Run): { hp: number; dmg: number; eile?: number } {
  const s = passend(r), hp = B.tierHp[s]!, dmg = B.tierDmg[s]!; if (!r.lang) return { hp, dmg };
  const col = r.stage - r.akt * STAGES, tod = chef(r) === 'tod', dehnt = 7 / Math.max(7, r.route.length - 1), x = (tod ? r.akt - 1 : r.akt) * B.langweg.tempo * dehnt, a = Math.min(1, Math.floor(x)), k = x - a, o = tod ? BOSS_COL : col;
  const f = (l: number[]) => l[a * STAGES + o]! * (l[(a + 1) * STAGES + o]! / l[a * STAGES + o]!) ** k, mehr = (l: number[]) => Math.max(1, f(l) / l[2 * STAGES + o]!), w = B.langweg.wucht ** Math.max(0, r.akt * dehnt - 2), eile = B.langweg.eile ** Math.max(0, r.akt * dehnt - 1);
  return tod ? { hp: hp * Math.max(1, mehr(B.tierHp) * B.langweg.tod), dmg: dmg * mehr(B.tierDmg) * w, eile } : { hp: f(B.tierHp), dmg: f(B.tierDmg) * w, eile };
}
export function kraft(r: Run): { hp: number; dmg: number; eile?: number } {
  const k = grundkraft(r), f = r.finster ?? 0, boss = f >= 5 && r.stage - r.akt * STAGES === felder(chef(r)) - 1; if (!f) return k;
  return { hp: k.hp * FINSTERNIS.hp, dmg: k.dmg * (f >= 2 ? FINSTERNIS.dmg : 1) * (boss ? FINSTERNIS.bossDmg : 1), ...(k.eile || boss ? { eile: (k.eile ?? 1) * (boss ? FINSTERNIS.bossEile : 1) } : {}) };
}
/** Drei Karten zum Anfang, dazu eine, die nur diesem Helden gehört. */
export function startOffer(r: Run): CardId[] {
  const e = r.rng.shuffle(eigene(r.spiel).filter(c => CARDS[c].stufe === 'common' && !r.cards.includes(c))).slice(0, 1); return r.rng.shuffle([...e, ...r.rng.shuffle(START_CARDS.filter(c => r.open.has(c) && !r.cards.includes(c))).slice(0, 3)]);
}
/** Was man am Anfang eines Runs der Reihe nach wählt. Mehr als Karte und Gefährte gibt es als Lohn der Finsternis. */
export const startSchritte = (m: Meta): ('karte' | 'episch' | 'gefaehrte')[] => ['karte', ...(hatLohn(m, 1) ? ['karte' as const] : []), ...(hatLohn(m, 4) ? ['episch' as const] : []), 'gefaehrte', ...(hatLohn(m, 3) ? ['gefaehrte' as const] : [])];
/** Lohn der Finsternis, den man nicht wählt: Die erste Karte ist verbessert, „Zweites Leben“ ist dabei. Nach den Startschritten aufrufen. */
export function startLohn(r: Run, m: Meta): void { if (hatLohn(m, 2) && r.cards[0]) verbessere(r, r.cards[0]); if (hatLohn(m, 5) && !r.cards.includes('zweites')) r.cards.push('zweites'); }

/** So oft liegt eine eigene Karte des Helden in der Auswahl. */ export const EIGEN = .5;
/** Erst die Seltenheit würfeln, dann eine Karte daraus, mit score die am besten passende. Schon gezeigte Karten kommen zuletzt. */
function draw(r: Run, from: CardId[], score?: (c: CardId) => number): CardId | undefined {
  const k = Math.min(1, r.stage / BOSS_COL), st = (Object.keys(CHANCE) as Stufe[]).map(s => ({ s, c: from.filter(c => CARDS[c].stufe === s) })).filter(x => x.c.length);
  let w = r.rng.next() * st.reduce((a, x) => a + CHANCE[x.s][0] + (CHANCE[x.s][1] - CHANCE[x.s][0]) * k, 0);
  for (const x of st) { w -= CHANCE[x.s][0] + (CHANCE[x.s][1] - CHANCE[x.s][0]) * k; if (w <= 0 || x === st.at(-1)) { const neu = x.c.filter(c => !r.pity.has(c)), l = neu.length ? neu : x.c; return score ? l.map(c => ({ c, v: score(c) + r.rng.next() * 1.5 })).sort((a, b) => b.v - a.v)[0]!.c : l[0]; } }
  return undefined;
}
/** Drei Karten: eine gehört zum Build, auf den der Run hinausläuft (sonst passt sie zur Kette), eine öffnet einen anderen Weg, eine ist zufällig. Ab Etappe 4 liegt einmal sicher ein passender Build-Unlocker dabei. */
export function offer(r: Run, fest?: number): CardId[] {
  const n = fest ?? Math.max(traegt(r, 'blatt') ? RB.karten : 3, r.blick ? 5 : 3); if (r.blick && !fest) r.blick--;
  const ids = r.troops.map(t => t.id), free = r.rng.shuffle(CARD_IDS.filter(c => r.open.has(c) && !CARDS[c].eigen && !r.cards.includes(c)));
  const live = free.filter(c => works(c, r.cards, ids));
  const score = (c: CardId) => { const s = cardSynergy(c, r); return s.cards.length + s.troops.length; }, some = (c: CardId) => Math.min(2, score(c));
  const out: CardId[] = [], rest = (l: CardId[]) => l.filter(c => !out.includes(c));
  const add = (c?: CardId) => { if (c && !out.includes(c)) out.push(c); };
  // Hat der Run eine Richtung, liegt immer eine Karte ihres Builds dabei. Die anderen bleiben frei gemischt.
  const ziel = richtung(r.cards, ids, r.spiel), bau = ziel ? live.filter(c => gehoert(ziel, c) && score(c) > 0) : [];
  const fit = live.filter(c => score(c) > 0), epic = r.stage >= 3 && !r.epic ? fit.filter(c => CARDS[c].stufe === 'epic') : [], sure = epic.filter(c => bau.includes(c)).length ? epic.filter(c => bau.includes(c)) : epic;
  add(draw(r, sure.length ? sure : bau.length ? bau : fit, some));
  add(draw(r, rest(live).filter(c => score(c) <= 1)));
  while (out.length < n) { const c = draw(r, rest(live)) ?? draw(r, rest(free)); if (!c) break; add(c); }
  // In etwa jeder zweiten Wahl liegt eine Karte dazu, die nur dieser Held findet. Sie nimmt keiner anderen den Platz, höchstens fünf insgesamt.
  const eig = eigene(r.spiel).filter(c => !r.cards.includes(c)); if (eig.length && r.rng.chance(EIGEN)) { if (out.length >= 5) out.pop(); add(draw(r, r.rng.shuffle(eig), some)); }
  for (const c of out) { r.pity.add(c); if (STUFEN[CARDS[c].stufe].rang >= 2) r.epic = true; }
  return r.rng.shuffle(out);
}
// ---------- Relikte und Verbesserungen ----------
export const traegt = (r: Run, id: RelikId): boolean => !!r.relikte?.includes(id);
/** Relikte zur Wahl: keins doppelt, nur solche, die etwas zu tun haben, und höchstens eins mit Haken. */
export function reliktOffer(r: Run, n = 3): RelikId[] {
  const da = new Set<Sig>([...r.cards.flatMap(c => CARDS[c].makes), ...r.troops.flatMap(t => TROOPS[t.id].makes)]), out: RelikId[] = [];
  for (const id of r.rng.shuffle(RELIK_IDS.filter(x => !traegt(r, x)))) { const x = RELIKTE[id]; if (out.length < n && (!x.braucht || da.has(x.braucht)) && !(x.haken && out.some(o => RELIKTE[o].haken))) out.push(id); }
  return out;
}
export function nimmRelikt(r: Run, id: RelikId): void {
  if (traegt(r, id)) return; (r.relikte ??= []).push(id); if (id === 'herz') { r.maxHp = Math.max(20, Math.round(r.maxHp * (1 - RB.herz))); r.hp = Math.min(r.hp, r.maxHp); }
}
/** Karten, die sich noch verbessern lassen. Jede geht nur einmal. */
export const verbesserbar = (r: Run): CardId[] => r.cards.filter(c => !r.besser?.includes(c));
export function verbessere(r: Run, id: CardId): void { if (r.cards.includes(id) && !r.besser?.includes(id)) (r.besser ??= []).push(id); }

/** Drei Karten ab einer Seltenheit (Rang wie in `STUFEN`). Ist so hoch nichts mehr frei, füllt die nächstniedrigere auf. */
export function offerAb(r: Run, rang: number): CardId[] {
  const ids = r.troops.map(t => t.id), free = r.rng.shuffle(CARD_IDS.filter(c => r.open.has(c) && !r.cards.includes(c))), wert = (c: CardId) => +works(c, r.cards, ids), out: CardId[] = [];
  const gut = free.filter(c => STUFEN[CARDS[c].stufe].rang >= rang).sort((a, b) => wert(b) - wert(a)); let k: CardId | undefined;
  // Erst würfelt die Seltenheit, was sofort wirkt, geht vor.
  while (out.length < 3 && (k = draw(r, gut.filter(c => !out.includes(c) && wert(c) > 0)) ?? draw(r, gut.filter(c => !out.includes(c))))) out.push(k);
  for (let s = rang - 1; s >= 0 && out.length < 3; s--) out.push(...free.filter(c => STUFEN[CARDS[c].stufe].rang === s).sort((a, b) => wert(b) - wert(a)).slice(0, 3 - out.length));
  for (const c of out) { r.pity.add(c); if (STUFEN[CARDS[c].stufe].rang >= 2) r.epic = true; } return out;
}
/** Arten, die man sich wünschen kann. */
export const FAMILIEN = ['blutung', 'blitz', 'feuer', 'gift', 'schild', 'treffer'] as const;
export type Familie = typeof FAMILIEN[number];
/** Woraus man sich im Brunnen etwas wünschen kann: Arten mit mindestens drei freien Karten. */
export const wuensche = (r: Run): Familie[] => FAMILIEN.filter(f => CARD_IDS.filter(c => CARDS[c].farbe === f && r.open.has(c) && !r.cards.includes(c)).length >= 3);
export function wunschOffer(r: Run, f: Familie): CardId[] {
  const l = CARD_IDS.filter(c => CARDS[c].farbe === f && r.open.has(c) && !r.cards.includes(c)), ids = r.troops.map(t => t.id), wirkt = l.filter(c => works(c, r.cards, ids)), out: CardId[] = []; let k: CardId | undefined;
  while (out.length < 3 && (k = draw(r, wirkt.filter(c => !out.includes(c))) ?? draw(r, l.filter(c => !out.includes(c))))) out.push(k);
  for (const c of out) { r.pity.add(c); if (STUFEN[CARDS[c].stufe].rang >= 2) r.epic = true; } return out;
}
/** Ein Kampf mitten im Ereignis oder ein Hinterhalt: Gegner der Etappe, passend zur Spalte. */
export const ereignisKampf = (r: Run, n: MapNode): Path => ({ kind: 'kampf', enemies: n.enemies.length ? n.enemies : r.rng.pick(kampfgruppen(chef(r), n.col)) });
/** Eine eigene Karte weggeben, zum Beispiel um sie einzutauschen. */
export function gibKarte(r: Run, id: CardId): void { const i = r.cards.indexOf(id); if (i >= 0) r.cards.splice(i, 1); if (r.besser) r.besser = r.besser.filter(c => c !== id); r.pity.add(id); }
/** Was man für eine Karte im Tausch bekommt: drei Karten, mindestens eine Stufe seltener. */
/** Was aus zwei versponnenen Karten wird: drei zur Wahl, eine Stufe seltener als die bessere der beiden. Sie kommt verbessert. */
export const spinnOffer = (r: Run, a: CardId, b: CardId): CardId[] => offerAb(r, Math.min(4, Math.max(STUFEN[CARDS[a].stufe].rang, STUFEN[CARDS[b].stufe].rang) + 1));
export const tauschOffer = (r: Run, id: CardId): CardId[] => offerAb(r, Math.min(4, STUFEN[CARDS[id].stufe].rang + 1));
/** Fähigkeiten, die sich noch ausbauen lassen. Jede geht einmal. */
export const ausbaubar = (r: Run): { id: TroopId; art: Art }[] => r.troops.flatMap(t => (['passiv', 'aktiv'] as const).filter(a => !t[a]).map(art => ({ id: t.id, art })));
export function ausbauen(r: Run, id: TroopId, art: Art): void { const t = r.troops.find(x => x.id === id); if (t) t[art] = true; }
export function troopOffer(r: Run): TroopId[] {
  return r.rng.shuffle(r.pool.filter(t => !r.troops.some(x => x.id === t))).slice(0, 3);
}
/** Kein Platz mehr: Wer jetzt dazukommt, wird gegen einen anderen getauscht, oder einer der drei wird besser. */
export const voll = (r: Run): boolean => r.troops.length >= MAX_TROOPS;
export function addTroop(r: Run, id: TroopId): void {
  if (r.troops.length < MAX_TROOPS && !r.troops.some(t => t.id === id)) r.troops.push({ id });
}

/** Die Felder, die man jetzt betreten kann. */
export function paths(r: Run): MapNode[] {
  const at = r.way.at(-1); return at === undefined ? r.map.filter(n => n.col === 0) : r.map[at]!.next.map(i => r.map[i]!);
}
/** Ein Feld betreten. */
export function enter(r: Run, n: MapNode): void { r.way.push(n.id); r.stage = r.akt * STAGES + n.col; if (n.event) (r.gesehen ??= []).push(n.event); }
/** Gilt der Pakt in diesem Kampf? Bei Bossen nie, dann wartet er auf den nächsten. */
export const paktGilt = (r: Run, p: { kind: Path['kind'] }): boolean => !!r.pakt && p.kind !== 'boss';
export function setup(r: Run, p: Path): Setup {
  const k = kraft(r), pakt = paktGilt(r, p) ? B.pakt : { hp: 1, dmg: 1 };
  return { hp: traegt(r, 'kranz') ? Math.max(1, Math.round(r.hp - r.maxHp * RB.kranzPreis)) : r.hp, maxHp: r.maxHp, ...(r.relikte && { relikte: r.relikte }), ...(r.besser && { besser: r.besser }), cards: r.schlaeft ? r.cards.filter(c => !r.schlaeft!.includes(c)) : r.cards, ...(r.begleiter && { begleiter: true }), troops: r.troops, enemies: p.enemies, tier: r.stage, seed: r.rng.int(2 ** 31), boss: p.kind === 'boss', axt: r.axt, kraft: { ...k, hp: k.hp * pakt.hp, dmg: k.dmg * pakt.dmg }, zaehne: r.zaehne, ...(r.spiel && { spiel: r.spiel }), ...(r.glueck ? { muenze: r.rng.chance(r.cards.includes('gezinkt') ? B.muenze.gezinkt * (r.besser?.includes('gezinkt') ? PLUS.gezinkt.mal : 1) : B.glueck.kopf) ? 'kopf' as const : 'zahl' as const } : {}) };
}
/** Chance einer Wahl im Ereignis. Was ohnehin sicher ist, bleibt sicher. */
export const chance = (r: Run, w: { chance: number }): number => {
  const mehr = (r.glueck ? B.glueck.ereignis : 0) + (traegt(r, 'wuerfel') ? RB.chance : 0); return mehr && w.chance < 1 ? Math.max(w.chance, Math.min(B.glueck.hoechstens, w.chance + mehr)) : w.chance;
};
/** Was fehlt für diese Wahl? Leer, wenn sie möglich ist. */
export function fehlt(r: Run, w: Choice): string {
  if (w.preis && r.zaehne < w.preis) return `Dafür brauchst du ${w.preis} Zähne.`;
  const alle = [...w.win, ...w.lose];
  if (alle.some(e => e.t === 'truppeWeg') && !r.troops.length) return 'Dafür brauchst du einen Gefährten.';
  if (alle.some(e => e.t === 'weg' || e.t === 'tausch' || e.t === 'zurueck') && r.cards.length < 2) return 'Dafür brauchst du mindestens zwei Karten.';
  if (alle.some(e => e.t === 'verspinnen') && r.cards.length < 3) return 'Dafür brauchst du mindestens drei Karten.';
  if (alle.some(e => e.t === 'pech') && r.pech) return 'An dir klebt schon Pech.';
  if (alle.some(e => e.t === 'teuer') && r.teuer) return 'Einen Pelz hast du schon.';
  if (alle.some(e => e.t === 'begleiter') && r.begleiter) return 'Er begleitet dich schon.';
  if (alle.some(e => e.t === 'wunsch') && !wuensche(r).length) return 'Es ist nichts mehr zu wünschen übrig.';
  if (alle.some(e => e.t === 'zaehneMal') && r.zaehne < 6) return 'Dafür brauchst du mindestens 6 Zähne.';
  if (alle.some(e => e.t === 'besser') && !verbesserbar(r).length) return 'Alle deine Karten sind schon verbessert.';
  return r.pakt && alle.some(e => e.t === 'pakt') ? 'Eine Herausforderung wartet schon auf dich.' : '';
}
export const fight = (r: Run, p: Path): Combat => new Combat(setup(r, p));

/** Zähne für einen gewonnenen Kampf. */
export const lohn = (n: { kind: Path['kind']; col: number }, akt = 0): number => (ZAEHNE[akt * STAGES + n.col] ?? 0) + (n.kind === 'besonders' ? LADEN.besonders : 0);
/** Was ein Sieg in diesem Run wirklich bringt, mit Pakt und Relikten. */
export const verdienst = (r: Run, n: { kind: Path['kind']; col: number }, akt = 0): number => Math.round(lohn(n, akt) * (paktGilt(r, n) ? 2 : 1) * (traegt(r, 'beutel') ? RB.zaehne : 1)) + (r.zins ?? 0);
export type Ware = { t: 'card'; id: CardId; preis: number } | { t: 'troop'; id: TroopId; preis: number } | { t: 'heal'; preis: number } | { t: 'tausch'; preis: number } | { t: 'besser'; preis: number } | { t: 'ausbau'; preis: number } | { t: 'relikt'; id: RelikId; preis: number };
/** Was im Shop liegt: vier Karten, Heilung, ein Kartentausch, eine Verbesserung und ein Gefährte. Ist kein Platz mehr, kauft man mit ihm die Wahl: austauschen oder einen eigenen verbessern. Jedes nur einmal. */
export function waren(r: Run): Ware[] {
  const k = ((r.finster ?? 0) >= 4 ? FINSTERNIS.laden : 1) * (r.teuer ? DAUER.teuer : 1); return auslage(r).map(w => ({ ...w, preis: Math.round(w.preis * k) }));
}
function auslage(r: Run): Ware[] {
  const epic = r.epic, out: Ware[] = offer(r, LADEN.karten).map(id => ({ t: 'card', id, preis: LADEN.karte[CARDS[id].stufe] })); r.epic = epic;
  if (RELIKTE_AN) for (const id of reliktOffer(r, LADEN.relikte)) out.push({ t: 'relikt', id, preis: RELIKTE[id].haken ? LADEN.haken : LADEN.relikt });
  out.push({ t: 'heal', preis: LADEN.heilung }); const t = troopOffer(r)[0]; if (t) out.push({ t: 'troop', id: t, preis: voll(r) ? LADEN.besser : LADEN.truppe }); else if (ausbaubar(r).length) out.push({ t: 'ausbau', preis: LADEN.besser });
  if (r.cards.length > 1) out.push({ t: 'tausch', preis: LADEN.tausch }); if (verbesserbar(r).length) out.push({ t: 'besser', preis: LADEN.besser }); return out;
}
/** Kauft eine Ware und zählt den Einkauf dauerhaft in `m` mit. Beim Tausch, beim Verbessern und bei einem Gefährten ohne freien Platz wählt danach die Person (`gibKarte`, `tauschOffer`, `verbessere`). */
export function kaufen(r: Run, w: Ware, m: Meta): boolean {
  if (r.zaehne < w.preis) return false; r.zaehne -= w.preis; m.einkaeufe = (m.einkaeufe ?? 0) + 1;
  if (w.t === 'card') { r.cards.push(w.id); if (STUFEN[CARDS[w.id].stufe].rang >= 2) r.epic = true; } else if (w.t === 'troop') addTroop(r, w.id); else if (w.t === 'relikt') nimmRelikt(r, w.id); else if (w.t === 'heal') applyEffect(r, { t: 'heal', pct: LADEN.heilt });
  return true;
}

const GLUT = [5, 6, 7, 8, 9, 10, 11, 0, 28, 2, 2, 2, 2, 2, 3, 3, 0, 10, 2, 2, 2, 2, 3, 3, 3, 0, 14, 3, 3, 3, 0, 20];
/** Ergebnis eines Kampfs in den Run übernehmen. */
export function settle(r: Run, p: Path, c: Combat, m: Meta): { unlocked: TroopId | null; joins: TroopId | null; /** Wer mitkommen wollte, ist schon dabei: Dafür wird er besser. */ lernt: TroopId | null; /** Es gibt einen Fund (Relikt oder verbesserte Karte, siehe `RELIKTE_AN`): nach einem Boss, einem besonderen Gegner oder einem erfüllten Pakt. */ relikt: boolean; /** So viel Leben kam nach dem Kampf dazu. */ geheilt: number } {
  r.longest = Math.max(r.longest, c.longest.length); r.kills += c.enemies.filter(e => e.hp <= 0).length;
  if (c.revived) gibKarte(r, 'zweites');
  const ruhe = (traegt(r, 'laterne') ? RB.ruhe : 1) * (r.pech ? DAUER.pechHeilt : 1); delete r.begleiter; delete r.schlaeft; if (p.kind === 'boss') delete r.pech;
  if (c.over !== 'sieg') { r.hp = 0; r.done = true; r.killer = c.killer; return { unlocked: null, joins: null, lernt: null, relikt: false, geheilt: 0 }; }
  r.hp = Math.min(r.maxHp, Math.round(c.hp + r.maxHp * NACH_KAMPF * ruhe)); r.glut += GLUT[passend(r)]!; const pakt = paktGilt(r, p); r.zaehne += verdienst(r, { kind: p.kind, col: passend(r) }) + c.schatz; if (pakt) delete r.pakt;
  let unlocked: TroopId | null = null;
  if (p.kind === 'besonders' && p.reward) {
    r.glut += 4;
    if (!m.unlocked.includes(p.reward)) { m.unlocked.push(p.reward); r.pool.push(p.reward); unlocked = p.reward; }
  }
  // Ist die Truppe voll, entscheidet der Spieler (swapTroop oder ausbauen).
  let joins: TroopId | null = null;
  if (p.reward && !r.troops.some(t => t.id === p.reward)) { addTroop(r, p.reward); joins = p.reward; }
  const lernt = p.reward && !joins && ausbaubar(r).some(a => a.id === p.reward) ? p.reward : null;
  if (p.kind === 'boss') { if (!m.chefs.includes(chef(r))) m.chefs.push(chef(r)); if (chef(r) === 'zahnfee') r.geschenk = true; if (r.akt === r.route.length - 1) { r.done = true; r.won = true; } else weiter(r, m); }
  return { unlocked, joins, lernt, relikt: !r.done && (pakt || p.kind === 'boss' || p.kind === 'besonders'), geheilt: r.hp - Math.round(c.hp) };
}
/** Ereignisse, die noch nicht dran waren. Reichen sie nicht für eine Karte, beginnt es von vorn. */
function neueEvents(r: Run): string[] {
  const neu = EVENTS.map(e => e.id).filter(e => !r.gesehen?.includes(e)); if (neu.length >= 5) return neu; r.gesehen = []; return EVENTS.map(e => e.id);
}
/** Nach einem Boss: neue Etappe mit eigener Karte und wieder volles Leben. */
export function weiter(r: Run, m: Meta): void {
  r.akt++; r.way = []; r.map = buildMap(r.seed, r.pool, m.unlocked, neueEvents(r), chef(r), r.akt); r.hp = r.maxHp;
}
/** `id` kommt an die Stelle von `out` und übernimmt dessen Ausbau, sonst lohnte sich ein Tausch nur am Anfang. */
export function swapTroop(r: Run, out: TroopId, id: TroopId): void { if (!r.troops.some(t => t.id === id)) r.troops = r.troops.map(t => t.id === out ? { ...t, id } : t); }
/** Alles, was ohne weitere Wahl geht. Karten und Truppen (`card`, `tausch`, `weg`, `besser`, `relikt`, `truppe`, `truppeWeg`) wählt danach die Person. */
export function applyEffect(r: Run, e: Effect): void {
  if (e.t === 'heal') r.hp = Math.min(r.maxHp, Math.round(r.hp + r.maxHp * e.pct));
  else if (e.t === 'hurt') r.hp = Math.max(1, Math.round(r.hp - r.maxHp * e.pct));
  else if (e.t === 'maxHp') { r.maxHp = Math.max(20, r.maxHp + e.n); r.hp = Math.min(r.maxHp, Math.max(1, r.hp + Math.max(0, e.n))); }
  else if (e.t === 'zaehne') r.zaehne = Math.max(0, r.zaehne + e.n);
  else if (e.t === 'zaehneMal') r.zaehne = Math.round(r.zaehne * e.k);
  else if (e.t === 'blick') r.blick = (r.blick ?? 0) + e.n;
  else if (e.t === 'zurueck') { r.hp = r.maxHp; const c = r.cards.at(-1); if (c) gibKarte(r, c); }
  else if (e.t === 'pakt') r.pakt = true;
  else if (e.t === 'zins') r.zins = (r.zins ?? 0) + e.n; else if (e.t === 'pech') r.pech = true; else if (e.t === 'teuer') r.teuer = true; else if (e.t === 'begleiter') r.begleiter = true;
  else if (e.t === 'schlaeft') { const wach = r.cards.filter(c => !r.schlaeft?.includes(c)); if (wach.length > 1) (r.schlaeft ??= []).push(r.rng.pick(wach)); }
}
/** Geschenk der besiegten Zahnfee: drei epische Karten zur Wahl, zuerst freigeschaltete. Leer, wenn keins wartet. `nimmGeschenk` nimmt eine davon. */
export function geschenk(r: Run): CardId[] {
  if (!r.geschenk) return []; const l = r.rng.shuffle(CARD_IDS.filter(c => CARDS[c].stufe === 'epic' && (!CARDS[c].eigen || CARDS[c].eigen === r.spiel) && !r.cards.includes(c)));
  return [...l.filter(c => r.open.has(c)), ...l.filter(c => !r.open.has(c))].slice(0, 3);
}
export function nimmGeschenk(r: Run, id: CardId): void { delete r.geschenk; r.cards.push(id); r.epic = true; }
/** So viel vom Höchstleben heilt ein Lagerfeuer. */
export const rast = (r: Run): number => .5 + (r.schlaf ?? 0) - ((r.finster ?? 0) >= 3 ? FINSTERNIS.rast : 0);
export const campHeal = (r: Run): void => { r.hp = Math.min(r.maxHp, Math.round(r.hp + r.maxHp * rast(r))); };

/** Run beenden: Glut gibt es immer, auch nach einer Niederlage. Liefert die neu freigeschalteten Karten. */
export function finishRun(r: Run, m: Meta): CardId[] {
  const before = new Set(openCards(m));
  if (r.finster) r.glut = Math.round(r.glut * (1 + FINSTERNIS.glut * r.finster)); if (r.won) m.finster = Math.max(m.finster, r.finster ?? 0);
  m.runs++; m.kills += r.kills; m.glut += r.glut; if (r.akt > 0) m.wins++; if (r.won) { m.voll = (m.voll ?? 0) + 1; if (chef(r) === 'tod') m.tod = (m.tod ?? 0) + 1; }
  m.best = Math.max(m.best, r.won ? stationen(r) : r.stage); m.bestChain = Math.max(m.bestChain, r.longest);
  return openCards(m).filter(c => !before.has(c));
}

// ---------- Weiterspielen ----------
/** Hochzählen, wenn sich `Run` ändert: Gespeicherte Runs aus älteren Fassungen fallen dann weg, statt den Start zu stören. */
const RUN_FASSUNG = 1;
/** Ein angefangener Run als Text. Gespeichert wird immer auf der Karte, zwischen zwei Feldern. */
export function packe(r: Run): string {
  return JSON.stringify({ ...r, fassung: RUN_FASSUNG, rng: r.rng.s, seen: [...r.seen], pity: [...r.pity], open: [...r.open] });
}
/** Liest einen gespeicherten Run. Passt er nicht mehr zum Spiel (Boss oder Karte gibt es nicht mehr), kommt null. */
export function entpacke(t: string | undefined): Run | null {
  if (!t) return null;
  try {
    const { fassung, ...o } = JSON.parse(t) as Omit<Run, 'rng' | 'seen' | 'pity' | 'open'> & { fassung: number; rng: number; seen: string[]; pity: CardId[]; open: CardId[] };
    if (fassung !== RUN_FASSUNG || o.done || !o.route.every(c => c in BOSSE) || !o.cards.every(c => c in CARDS) || !o.troops.every(x => x.id in TROOPS) || !o.map.length || o.relikte?.some(x => !(x in RELIKTE))) return null;
    const rng = new Rng(0); rng.s = o.rng; return { ...o, rng, seen: new Set(o.seen), pity: new Set(o.pity), open: new Set(o.open) };
  } catch { return null; }
}
