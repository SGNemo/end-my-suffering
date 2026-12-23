/** Ablauf eines Runs: Etappen, Angebote, Ereignisse, Belohnungen. Ohne Grafik. */
import { BASE_TROOPS, B, CARDS, LADEN, ZAEHNE, CARD_IDS, CHANCE, HEARTH, MAX_TROOPS, START_CARDS, STUFEN, TROOPS } from './data.ts';
import type { CardId, Sig, Stufe, TroopId } from './data.ts';
import { AKTE, BOSS_COL, ETAPPEN, GESAMT, STAGES, buildMap } from './map.ts';
import type { MapNode, Path } from './map.ts';
import { Combat } from './combat.ts';
import type { Setup } from './combat.ts';
import { Rng } from './rng.ts';

export { AKTE, BOSS_COL, ETAPPEN, GESAMT, STAGES };
export type { MapNode, Path };

// ---------- Dauerhafter Fortschritt ----------
export interface Meta { v: 1; glut: number; hearth: number; unlocked: TroopId[]; runs: number; wins: number; best: number; bestChain: number;
  /** `wins` zählt besiegte Glöckner (schaltet frei), `voll` Runs mit allen Bossen. */ voll?: number; }
export const freshMeta = (): Meta => ({ v: 1, glut: 0, hearth: 0, unlocked: [], runs: 0, wins: 0, best: 0, bestChain: 0 });
export const metaHp = (m: Meta): number => B.mainHp + HEARTH.slice(0, m.hearth).reduce((a, h) => a + h.hp, 0);
export const metaAxe = (m: Meta): number => HEARTH.slice(0, m.hearth).reduce((a, h) => a + h.axt, 0);
export function buyHearth(m: Meta): boolean {
  const h = HEARTH[m.hearth]; if (!h || m.glut < h.cost) return false;
  m.glut -= h.cost; m.hearth++; return true;
}

/** Welche Karten können überhaupt auftauchen? Ergibt sich nur aus dem Fortschritt, braucht keinen eigenen Speicher. */
export function cardOpen(m: Meta, id: CardId): boolean {
  const a = CARDS[id].ab; return !a || m.runs >= (a.runs ?? Infinity) || m.best >= (a.etappe ?? Infinity) || m.wins >= (a.siege ?? Infinity);
}
export const openCards = (m: Meta): CardId[] => CARD_IDS.filter(c => cardOpen(m, c));
/** Karten, die als Nächstes frei werden, und was dafür fehlt. */
export function nextUnlock(m: Meta): { n: number; text: string } | null {
  const zu = CARD_IDS.filter(c => !cardOpen(m, c)); if (!zu.length) return null;
  const left = Math.min(...zu.map(c => (CARDS[c].ab!.runs ?? Infinity) - m.runs)), n = zu.filter(c => CARDS[c].ab!.runs! - m.runs === left).length;
  const text = zu.some(c => CARDS[c].ab!.etappe) ? 'Legendäre Karten, sobald du vor dem Glöckner stehst.' : zu.some(c => STUFEN[CARDS[c].stufe].rang === 4) && left > 5 ? 'Eine mythische Karte mit dem nächsten Sieg über den Glöckner.' : '';
  return { n, text: text || `${n} neue ${n === 1 ? 'Karte' : 'Karten'} nach ${left === 1 ? 'dem nächsten Run' : `${left} weiteren Runs`}.` };
}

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
  const need = CARDS[id].on.filter(s => s !== 'treffer' && s !== 'tod');
  const made = new Set<Sig>([...cards.filter(c => c !== id).flatMap(c => CARDS[c].makes), ...troops.flatMap(t => TROOPS[t].makes)]);
  // Adern und Henker erzeugen Blutung nur aus Blutung.
  return need.every(s => made.has(s));
}

// ---------- Ereignisse ----------
export type Effect =
  | { t: 'heal'; pct: number } | { t: 'hurt'; pct: number } | { t: 'maxHp'; n: number } | { t: 'card' } | { t: 'glut'; n: number } | { t: 'troopHeal' } | { t: 'nothing' };
export interface Choice { text: string; chance: number; win: Effect[]; lose: Effect[]; winText: string; loseText: string; }
export interface GameEvent { id: string; titel: string; text: string; wahl: Choice[]; }
export const EVENTS: GameEvent[] = [
  { id: 'brunnen', titel: 'Der Wunschbrunnen', text: 'Auf seinen Augen liegen zwei Münzen. „Noch eine, und du darfst dir etwas wünschen. Umtausch ausgeschlossen.“', wahl: [
    { text: 'Münze werfen', chance: .6, win: [{ t: 'heal', pct: .45 }], lose: [{ t: 'hurt', pct: .12 }], winText: 'Das Wasser wird warm. Du trinkst, und er sieht dir dabei zu.', loseText: 'Seine Hand schließt sich um dein Gelenk. Sie lässt lange nicht los.' },
    { text: 'Nur kurz trinken', chance: 1, win: [{ t: 'heal', pct: .15 }], lose: [], winText: 'Es schmeckt nach Eisen und altem Moos.', loseText: '' } ] },
  { id: 'riesenkind', titel: 'Das schlafende Riesenkind', text: 'Sein Gesicht ist aus Porzellan und hat Sprünge bekommen. Unter seinen Fingern glimmt etwas.', wahl: [
    { text: 'Unter die Finger greifen', chance: .5, win: [{ t: 'card' }], lose: [{ t: 'hurt', pct: .22 }], winText: 'Du ziehst eine zusätzliche Karte heraus. Ein Lid zuckt, mehr nicht.', loseText: 'Die Hand schließt sich im Schlaf. Du hörst deine Rippen.' },
    { text: 'Zudecken und weitergehen', chance: 1, win: [{ t: 'glut', n: 8 }], lose: [], winText: 'Unter der Decke lag noch etwas warme Glut. Du steckst sie ein.', loseText: '' } ] },
  { id: 'suppe', titel: 'Suppe bei der Hexe', text: '„Iss, Kind. Ist fast nichts Lebendiges mehr drin.“ Der Löffel rührt sich von selbst.', wahl: [
    { text: 'Den Teller leeren', chance: .7, win: [{ t: 'maxHp', n: 20 }], lose: [{ t: 'maxHp', n: -10 }], winText: 'Etwas in dir wächst. Du fragst nicht, was.', loseText: 'Etwas darin hat zurückgegessen.' },
    { text: 'Höflich nippen', chance: 1, win: [{ t: 'troopHeal' }, { t: 'heal', pct: .08 }], lose: [], winText: 'Deine Truppe leert den Rest. Niemand spricht dabei.', loseText: '' } ] },
  { id: 'fuchs', titel: 'Der Fuchs mit den Karten', text: '„Eine Runde? Ich betrüge nie. Also, selten. Also, nicht oft genug.“', wahl: [
    { text: 'Um eine Karte spielen', chance: .6, win: [{ t: 'card' }], lose: [{ t: 'hurt', pct: .18 }], winText: 'Er schiebt dir eine zusätzliche Karte hin. Seine Augen lächeln nicht mit.', loseText: 'Er gewinnt. Der Einsatz war offenbar ein Stück von dir.' },
    { text: 'Ihn bezahlen lassen', chance: .85, win: [{ t: 'glut', n: 12 }], lose: [{ t: 'nothing' }], winText: 'Er legt Glut auf den Tisch, damit du niemandem davon erzählst.', loseText: 'Die Kerze geht aus. Als du Licht hast, ist der Stuhl leer.' } ] },
  { id: 'galgen', titel: 'Der höfliche Galgenvogel', text: 'Ein Rabe verbeugt sich. „Ein Tropfen Blut gegen guten Rat. Sehr fairer Kurs heute.“', wahl: [
    { text: 'Blut geben', chance: 1, win: [{ t: 'hurt', pct: .2 }, { t: 'card' }], lose: [], winText: 'Der Rat ist eine zusätzliche Karte. Der Tropfen war ein großer Tropfen.', loseText: '' },
    { text: 'Handeln', chance: .4, win: [{ t: 'card' }], lose: [{ t: 'hurt', pct: .12 }], winText: '„Umsonst? Na gut. Aber sagen Sie es nicht dem Galgen.“', loseText: 'Er hackt. Höflich, aber gründlich.' } ] },
];

// ---------- Etappen ----------
export interface Run {
  seed: number; rng: Rng; hp: number; maxHp: number; cards: CardId[]; troops: { id: TroopId; hp: number }[];
  stage: number; glut: number; seen: Set<string>; pool: TroopId[]; longest: number; kills: number; done: boolean; won: boolean; killer: string;
  pity: Set<CardId>; axt: number; open: Set<CardId>;
  /** Lag schon eine epische oder bessere Karte auf dem Tisch? */
  epic: boolean;
  /** Karte, gegangener Weg (Feldnummern). `stage` ist die Spalte. */
  map: MapNode[]; way: number[]; /** Etappe, ab 0. `stage` zählt über alle Etappen weiter. */ akt: number;
  /** Währung im Run: Zähne aus Kämpfen, ausgegeben im Shop. */
  zaehne: number;
}
export function startRun(m: Meta, seed: number): Run {
  const hp = metaHp(m), pool = [...BASE_TROOPS, ...m.unlocked];
  return { seed, rng: new Rng(seed), hp, maxHp: hp, cards: [], troops: [], stage: 0, glut: 0, seen: new Set(), pool, longest: 0, kills: 0, done: false, won: false, killer: '', pity: new Set(), axt: metaAxe(m), open: new Set(openCards(m)), epic: false, map: buildMap(seed, pool, m.unlocked, EVENTS.map(e => e.id)), way: [], akt: 0, zaehne: 0 };
}
export const startOffer = (r: Run): CardId[] => r.rng.shuffle(START_CARDS.filter(c => r.open.has(c))).slice(0, 3);

/** Erst die Seltenheit würfeln, dann eine Karte daraus, mit score die am besten passende. Schon gezeigte Karten kommen zuletzt. */
function draw(r: Run, from: CardId[], score?: (c: CardId) => number): CardId | undefined {
  const k = Math.min(1, r.stage / BOSS_COL), st = (Object.keys(CHANCE) as Stufe[]).map(s => ({ s, c: from.filter(c => CARDS[c].stufe === s) })).filter(x => x.c.length);
  let w = r.rng.next() * st.reduce((a, x) => a + CHANCE[x.s][0] + (CHANCE[x.s][1] - CHANCE[x.s][0]) * k, 0);
  for (const x of st) { w -= CHANCE[x.s][0] + (CHANCE[x.s][1] - CHANCE[x.s][0]) * k; if (w <= 0 || x === st.at(-1)) { const neu = x.c.filter(c => !r.pity.has(c)), l = neu.length ? neu : x.c; return score ? l.map(c => ({ c, v: score(c) + r.rng.next() * 1.5 })).sort((a, b) => b.v - a.v)[0]!.c : l[0]; } }
  return undefined;
}
/** Drei Karten: eine passt zur Kette, eine öffnet einen anderen Weg, eine ist zufällig. Ab Etappe 4 liegt einmal sicher ein passender Build-Unlocker dabei. */
export function offer(r: Run): CardId[] {
  const ids = r.troops.map(t => t.id), free = r.rng.shuffle(CARD_IDS.filter(c => r.open.has(c) && !r.cards.includes(c)));
  const live = free.filter(c => works(c, r.cards, ids));
  const score = (c: CardId) => { const s = cardSynergy(c, r); return s.cards.length + s.troops.length; }, some = (c: CardId) => Math.min(2, score(c));
  const out: CardId[] = [], rest = (l: CardId[]) => l.filter(c => !out.includes(c));
  const add = (c?: CardId) => { if (c && !out.includes(c)) out.push(c); };
  const fit = live.filter(c => score(c) > 0), sure = r.stage >= 3 && !r.epic ? fit.filter(c => CARDS[c].stufe === 'epic') : [];
  add(draw(r, sure.length ? sure : fit, some));
  add(draw(r, rest(live).filter(c => score(c) <= 1)));
  while (out.length < 3) { const c = draw(r, rest(live)) ?? draw(r, rest(free)); if (!c) break; add(c); }
  for (const c of out) { r.pity.add(c); if (STUFEN[CARDS[c].stufe].rang >= 2) r.epic = true; }
  return r.rng.shuffle(out);
}
export function troopOffer(r: Run): TroopId[] {
  return r.rng.shuffle(r.pool.filter(t => !r.troops.some(x => x.id === t))).slice(0, 3);
}
export function addTroop(r: Run, id: TroopId): void {
  if (r.troops.length < MAX_TROOPS && !r.troops.some(t => t.id === id)) r.troops.push({ id, hp: TROOPS[id].hp });
}

/** Die Felder, die man jetzt betreten kann. */
export function paths(r: Run): MapNode[] {
  const at = r.way.at(-1); return at === undefined ? r.map.filter(n => n.col === 0) : r.map[at]!.next.map(i => r.map[i]!);
}
/** Ein Feld betreten. */
export function enter(r: Run, n: MapNode): void { r.way.push(n.id); r.stage = r.akt * STAGES + n.col; }
export function setup(r: Run, p: Path): Setup {
  return { hp: r.hp, maxHp: r.maxHp, cards: r.cards, troops: r.troops, enemies: p.enemies, tier: r.stage, seed: r.rng.int(2 ** 31), boss: p.kind === 'boss', axt: r.axt };
}
export const fight = (r: Run, p: Path): Combat => new Combat(setup(r, p));

/** Zähne für einen gewonnenen Kampf. */
export const lohn = (n: { kind: Path['kind']; col: number }, akt = 0): number => (ZAEHNE[akt * STAGES + n.col] ?? 0) + (n.kind === 'besonders' ? LADEN.besonders : 0);
export type Ware = { t: 'card'; id: CardId; preis: number } | { t: 'troop'; id: TroopId; preis: number } | { t: 'heal'; preis: number };
/** Was im Shop liegt: zwei Karten, Heilung und, wenn Platz ist, eine Truppe. Jedes nur einmal. */
export function waren(r: Run): Ware[] {
  const epic = r.epic, out: Ware[] = offer(r).slice(0, 2).map(id => ({ t: 'card', id, preis: LADEN.karte[CARDS[id].stufe] })); r.epic = epic;
  out.push({ t: 'heal', preis: LADEN.heilung }); const t = r.troops.length < MAX_TROOPS ? troopOffer(r)[0] : undefined; if (t) out.push({ t: 'troop', id: t, preis: LADEN.truppe }); return out;
}
export function kaufen(r: Run, w: Ware): boolean {
  if (r.zaehne < w.preis) return false; r.zaehne -= w.preis;
  if (w.t === 'card') { r.cards.push(w.id); if (STUFEN[CARDS[w.id].stufe].rang >= 2) r.epic = true; } else if (w.t === 'troop') addTroop(r, w.id); else { applyEffect(r, { t: 'heal', pct: LADEN.heilt }); applyEffect(r, { t: 'troopHeal' }); }
  return true;
}

const GLUT = [4, 5, 5, 6, 7, 7, 8, 0, 25, 1, 1, 1, 2, 2, 2, 2, 0, 10, 2, 2, 2, 2, 3, 3, 3, 0, 14];
/** Ergebnis eines Kampfs in den Run übernehmen. */
export function settle(r: Run, p: Path, c: Combat, m: Meta): { fell: TroopId[]; unlocked: TroopId | null; joins: TroopId | null } {
  r.longest = Math.max(r.longest, c.longest.length); r.kills += c.enemies.filter(e => e.hp <= 0).length;
  if (c.revived) r.cards = r.cards.filter(x => x !== 'zweites');
  const fell = c.troops.filter(t => t.hp <= 0).map(t => t.id);
  r.troops = c.troops.filter(t => t.hp > 0).map(t => ({ id: t.id, hp: Math.min(t.maxHp, Math.round(t.hp + t.maxHp * .4)) }));
  if (c.over !== 'sieg') { r.hp = 0; r.done = true; r.killer = c.killer; return { fell, unlocked: null, joins: null }; }
  r.hp = Math.min(r.maxHp, Math.round(c.hp + r.maxHp * .1)); r.glut += GLUT[r.stage]!; r.zaehne += lohn({ kind: p.kind, col: r.stage });
  let unlocked: TroopId | null = null;
  if (p.kind === 'besonders' && p.reward) {
    r.glut += 4;
    if (!m.unlocked.includes(p.reward)) { m.unlocked.push(p.reward); r.pool.push(p.reward); unlocked = p.reward; }
  }
  // Wer schon dabei ist, wird nur geheilt. Ist die Truppe voll, entscheidet der Spieler (swapTroop).
  let joins: TroopId | null = null; const have = r.troops.find(t => t.id === p.reward);
  if (have) have.hp = TROOPS[have.id].hp; else if (p.reward) { if (r.troops.length < MAX_TROOPS) addTroop(r, p.reward); joins = p.reward; }
  if (p.kind === 'boss') { if (r.akt === AKTE - 1) { r.done = true; r.won = true; } else weiter(r, m); }
  return { fell, unlocked, joins };
}
/** Nach einem Boss: neue Etappe mit eigener Karte. Eine Nacht Ruhe gibt es dazu. */
function weiter(r: Run, m: Meta): void {
  r.akt++; r.way = []; r.map = buildMap(r.seed, r.pool, m.unlocked, EVENTS.map(e => e.id), r.akt); r.hp = Math.max(r.hp, Math.round(r.maxHp * .8)); for (const t of r.troops) t.hp = TROOPS[t.id].hp;
}
export function swapTroop(r: Run, out: TroopId, id: TroopId): void { r.troops = r.troops.filter(t => t.id !== out); addTroop(r, id); }
export function applyEffect(r: Run, e: Effect): void {
  if (e.t === 'heal') r.hp = Math.min(r.maxHp, Math.round(r.hp + r.maxHp * e.pct));
  else if (e.t === 'hurt') r.hp = Math.max(1, Math.round(r.hp - r.maxHp * e.pct));
  else if (e.t === 'maxHp') { r.maxHp += e.n; r.hp = Math.min(r.maxHp, Math.max(1, r.hp + Math.max(0, e.n))); }
  else if (e.t === 'glut') r.glut += e.n;
  else if (e.t === 'troopHeal') for (const t of r.troops) t.hp = TROOPS[t.id].hp;
}
export const campHeal = (r: Run): void => { r.hp = Math.min(r.maxHp, Math.round(r.hp + r.maxHp * .5)); for (const t of r.troops) t.hp = TROOPS[t.id].hp; };

/** Run beenden: Glut gibt es immer, auch nach einer Niederlage. Liefert die neu freigeschalteten Karten. */
export function finishRun(r: Run, m: Meta): CardId[] {
  const before = new Set(openCards(m));
  m.runs++; m.glut += r.glut; if (r.akt > 0) m.wins++; if (r.won) m.voll = (m.voll ?? 0) + 1;
  m.best = Math.max(m.best, r.won ? GESAMT : r.stage); m.bestChain = Math.max(m.bestChain, r.longest);
  return openCards(m).filter(c => !before.has(c));
}
